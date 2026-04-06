import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { assertUserWithinDailyQuota } from '@/lib/auto-video/cost'
import { readStudioProject, patchStudioProject } from '@/lib/studio/store'
import { generateFrameVideo, sanitizeVeoDurationSeconds } from '@/lib/studio/video-generator'
import { VideoGenerationError } from '@/lib/studio/types'
import { readJsonBody } from '@/lib/api/read-json-body'

export const runtime = 'nodejs'

function fail(stage: VideoGenerationError['stage'], code: string, message: string, status: number) {
  return NextResponse.json({ error: { stage, code, message } }, { status })
}

/**
 * POST /api/studio/frame-video
 * 启动 Veo3 异步视频生成
 *
 * Body: { projectId: string, frameId: string }
 * 立即返回，后台生成；客户端轮询 GET /api/studio/projects/[id] 检查 videoStatus
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return fail('startup', 'UNAUTHORIZED', '未登录', 401)

  const parsedBody = await readJsonBody(request)
  if (!parsedBody.ok) return fail('startup', 'INVALID_REQUEST', parsedBody.error, 400)
  const body = parsedBody.data
  const { projectId, frameId } = body as { projectId?: string; frameId?: string }

  if (!projectId || !frameId) {
    return fail('startup', 'INVALID_REQUEST', '缺少 projectId 或 frameId', 400)
  }

  const project = await readStudioProject(projectId)
  if (!project) return fail('startup', 'PROJECT_NOT_FOUND', '项目不存在', 404)
  if (project.userId !== user.id) return fail('startup', 'FORBIDDEN', '无权限', 403)

  const frame = project.keyframes.find((f) => f.id === frameId)
  if (!frame) return fail('startup', 'FRAME_NOT_FOUND', '关键帧不存在', 404)

  if (frame.videoStatus === 'generating') {
    return NextResponse.json({ message: '视频正在生成中，请稍候' }, { status: 202 })
  }

  if (!process.env.GEMINI_API_KEY) {
    return fail('startup', 'MISSING_API_KEY', '未配置 GEMINI_API_KEY，无法调用 Veo 模型', 500)
  }

  // 限额检查（Veo 按秒计费，4s 约 $0.32）
  const durationSeconds = sanitizeVeoDurationSeconds(frame.durationSeconds)
  try {
    await assertUserWithinDailyQuota({
      userId: user.id,
      stage: 'studio',
      operation: 'studio_veo_video',
      model: 'veo-3.1-fast-generate-preview',
      durationSeconds,
    })
  } catch (err: any) {
    if (err?.code === 'quota_exceeded_daily') {
      return fail('startup', 'QUOTA_EXCEEDED_DAILY', err.message, 429)
    }
    throw err
  }

  // 设置生成中状态（先写入磁盘，确保客户端轮询能看到状态变化）
  await patchStudioProject(projectId, {
    keyframes: project.keyframes.map((f) =>
      f.id === frameId
        ? {
            ...f,
            videoStatus: 'generating',
            videoError: undefined,
            videoGenerationMode: undefined,
          }
        : f
    ),
  })

  // 后台异步生成（不阻塞请求），传入 userId 用于成本记录
  generateFrameVideo(projectId, frameId, user.id).catch((err) => {
    console.error(`[api/studio/frame-video] projectId=${projectId} frameId=${frameId}`, err?.message)
  })

  return NextResponse.json({ success: true, message: '视频生成已开始（约60–120秒）' })
}

/**
 * DELETE /api/studio/frame-video
 * 清除关键帧的视频（重置为无视频状态）
 */
export async function DELETE(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return fail('startup', 'UNAUTHORIZED', '未登录', 401)

  const { searchParams } = new URL(request.url)
  const projectId = searchParams.get('projectId')
  const frameId = searchParams.get('frameId')

  if (!projectId || !frameId) {
    return fail('startup', 'INVALID_REQUEST', '缺少参数', 400)
  }

  const project = await readStudioProject(projectId)
  if (!project) return fail('startup', 'PROJECT_NOT_FOUND', '项目不存在', 404)
  if (project.userId !== user.id) return fail('startup', 'FORBIDDEN', '无权限', 403)

  await patchStudioProject(projectId, {
    keyframes: project.keyframes.map((f) =>
      f.id === frameId
        ? {
            ...f,
            videoSrc: undefined,
            videoStatus: undefined,
            videoError: undefined,
            videoGenerationMode: undefined,
          }
        : f
    ),
  })

  return NextResponse.json({ success: true })
}
