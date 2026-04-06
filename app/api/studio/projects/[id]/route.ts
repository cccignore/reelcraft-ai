import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import {
  readStudioProject,
  patchStudioProject,
  deleteStudioProject,
  newKeyframe,
} from '@/lib/studio/store'
import { StudioKeyframe } from '@/lib/studio/types'
import { isDataUri } from '@/lib/studio/image-store'
import { readJsonBody } from '@/lib/api/read-json-body'

/** 清理关键帧中的 data URI（不应出现在 API 响应或存储中） */
function stripDataUris(keyframes: StudioKeyframe[]): StudioKeyframe[] {
  return keyframes.map((kf) =>
    isDataUri(kf.imageSrc)
      ? { ...kf, imageSrc: undefined, imageMimeType: undefined }
      : kf
  )
}

const ALLOWED_KEYFRAME_PATCH_FIELDS = new Set<string>([
  'title',
  'text',
  'imagePrompt',
  'imageSrc',
  'imageMimeType',
  'videoSrc',
  'videoStatus',
  'videoError',
  'videoGenerationMode',
  'durationSeconds',
  'startFrame',
  'durationFrames',
  'trackId',
  'layer',
  'transition',
  'sourceRefs',
  'eventFacts',
  'generating',
  'motionEffects',
  'layers',
])

function sanitizeKeyframePatch(input: unknown): Partial<StudioKeyframe> | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return null
  }

  const rawPatch = input as Record<string, unknown>
  const sanitized: Partial<StudioKeyframe> = {}

  for (const key of Object.keys(rawPatch)) {
    if (!ALLOWED_KEYFRAME_PATCH_FIELDS.has(key)) {
      return null
    }

    if (key === 'imageSrc' && isDataUri(typeof rawPatch.imageSrc === 'string' ? rawPatch.imageSrc : undefined)) {
      sanitized.imageSrc = undefined
      sanitized.imageMimeType = undefined
      continue
    }

    ;(sanitized as Record<string, unknown>)[key] = rawPatch[key]
  }

  return sanitized
}

export const runtime = 'nodejs'

/** GET /api/studio/projects/[id] — 获取项目详情 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const { id } = await params
  const project = await readStudioProject(id)
  if (!project) return NextResponse.json({ error: '项目不存在' }, { status: 404 })
  if (project.userId !== user.id) return NextResponse.json({ error: '无权限' }, { status: 403 })

  // 清理：去掉 generating UI 状态，以及任何残留的 data URI
  const sanitized = {
    ...project,
    keyframes: stripDataUris(
      project.keyframes.map(({ generating: _g, ...rest }) => rest)
    ),
  }
  return NextResponse.json({ project: sanitized })
}

/** PATCH /api/studio/projects/[id] — 更新项目（标题、关键帧、设置等） */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const { id } = await params
  const project = await readStudioProject(id)
  if (!project) return NextResponse.json({ error: '项目不存在' }, { status: 404 })
  if (project.userId !== user.id) return NextResponse.json({ error: '无权限' }, { status: 403 })

  const parsedBody = await readJsonBody(request)
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400 })
  }
  const body = parsedBody.data

  // 支持特殊操作
  if (body.action === 'add_keyframe') {
    const newFrame = newKeyframe(project.keyframes.length)
    const keyframes = [...project.keyframes, newFrame]
    const updated = await patchStudioProject(id, { keyframes })
    return NextResponse.json({ project: updated })
  }

  if (body.action === 'remove_keyframe' && body.frameId) {
    const keyframes = project.keyframes
      .filter((f) => f.id !== body.frameId)
      .map((f, i) => ({ ...f, order: i }))
    const updated = await patchStudioProject(id, { keyframes })
    return NextResponse.json({ project: updated })
  }

  if (body.action === 'update_keyframe') {
    if (typeof body.frameId !== 'string' || !body.frameId.trim()) {
      return NextResponse.json({ error: 'frameId 不能为空' }, { status: 400 })
    }
    if (!body.patch) {
      return NextResponse.json({ error: 'patch 不能为空' }, { status: 400 })
    }

    const sanitizedPatch = sanitizeKeyframePatch(body.patch)
    if (!sanitizedPatch) {
      return NextResponse.json({ error: 'patch 包含非法字段或格式错误' }, { status: 400 })
    }

    const keyframes = project.keyframes.map((f: StudioKeyframe) =>
      f.id === body.frameId ? { ...f, ...sanitizedPatch } : f
    )
    const updated = await patchStudioProject(id, { keyframes })
    return NextResponse.json({ project: updated })
  }

  if (body.action === 'reorder_keyframes' && Array.isArray(body.frameIds)) {
    const frameMap = Object.fromEntries(project.keyframes.map((f) => [f.id, f]))
    const keyframes = body.frameIds
      .filter((fid: string) => frameMap[fid])
      .map((fid: string, i: number) => ({ ...frameMap[fid], order: i }))
    const updated = await patchStudioProject(id, { keyframes })
    return NextResponse.json({ project: updated })
  }

  // 常规字段更新
  const allowedFields = [
    'title',
    'aspectRatio',
    'style',
    'keyframes',
    'sceneKits',
    'transitions',
    'tracks',
    'timelineVersion',
    'status',
    'finalVideoUrl',
    'renderError',
    'agentActivity',
  ]
  const patch: Record<string, unknown> = {}
  for (const field of allowedFields) {
    if (!(field in body)) continue
    // keyframes 中禁止写入 data URI，防止大体积数据存入项目 JSON
    if (field === 'keyframes' && Array.isArray(body.keyframes)) {
      const serverFrameMap = Object.fromEntries(project.keyframes.map((f) => [f.id, f]))
      patch.keyframes = stripDataUris(
        (body.keyframes as StudioKeyframe[]).map((clientFrame) => {
          const serverFrame = serverFrameMap[clientFrame.id]
          if (!serverFrame) return clientFrame
          // 防止客户端过期的 generating 状态覆盖后台任务刚写好的 done 状态
          if (clientFrame.videoStatus === 'generating' && serverFrame.videoStatus === 'done') {
            return {
              ...clientFrame,
              videoSrc: serverFrame.videoSrc,
              videoStatus: serverFrame.videoStatus,
              videoError: serverFrame.videoError,
              videoGenerationMode: serverFrame.videoGenerationMode,
            }
          }
          return clientFrame
        })
      )
    } else {
      patch[field] = body[field]
    }
  }

  const updated = await patchStudioProject(id, patch)
  return NextResponse.json({ project: updated })
}

/** DELETE /api/studio/projects/[id] — 删除项目 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const { id } = await params
  const project = await readStudioProject(id)
  if (!project) return NextResponse.json({ error: '项目不存在' }, { status: 404 })
  if (project.userId !== user.id) return NextResponse.json({ error: '无权限' }, { status: 403 })

  await deleteStudioProject(id)
  return NextResponse.json({ success: true })
}
