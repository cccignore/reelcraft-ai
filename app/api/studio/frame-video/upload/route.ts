import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { readStudioProject, patchStudioProject } from '@/lib/studio/store'

export const runtime = 'nodejs'

const OUTPUT_DIR = path.join(process.cwd(), 'public', 'studio-frame-videos')

/**
 * POST /api/studio/frame-video/upload
 * 上传视频文件到 studio-frame-videos/ 并关联到关键帧
 *
 * multipart/form-data:
 *   - file: 视频文件
 *   - projectId: string
 *   - frameId: string
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: '无效的 FormData' }, { status: 400 })
  }

  const file = formData.get('file') as File | null
  const projectId = formData.get('projectId') as string | null
  const frameId = formData.get('frameId') as string | null

  if (!file || !projectId || !frameId) {
    return NextResponse.json({ error: '缺少必要参数' }, { status: 400 })
  }

  // 类型检验
  if (!file.type.startsWith('video/')) {
    return NextResponse.json({ error: '仅支持视频文件' }, { status: 400 })
  }

  // 大小限制 500MB
  if (file.size > 500 * 1024 * 1024) {
    return NextResponse.json({ error: '视频文件不能超过 500MB' }, { status: 400 })
  }

  const project = await readStudioProject(projectId)
  if (!project) return NextResponse.json({ error: '项目不存在' }, { status: 404 })
  if (project.userId !== user.id) return NextResponse.json({ error: '无权限' }, { status: 403 })

  const frame = project.keyframes.find((f) => f.id === frameId)
  if (!frame) return NextResponse.json({ error: '关键帧不存在' }, { status: 404 })

  // 保存文件
  if (!existsSync(OUTPUT_DIR)) await mkdir(OUTPUT_DIR, { recursive: true })

  const ext = file.name.split('.').pop() || 'mp4'
  const filename = `${projectId}-${frameId}-upload-${Date.now()}.${ext}`
  const filePath = path.join(OUTPUT_DIR, filename)

  const arrayBuffer = await file.arrayBuffer()
  await writeFile(filePath, Buffer.from(arrayBuffer))

  const videoSrc = `/api/studio/frame-video/stream/${filename}`

  // 更新关键帧
  await patchStudioProject(projectId, {
    keyframes: project.keyframes.map((f) =>
      f.id === frameId
        ? {
            ...f,
            videoSrc,
            videoStatus: 'done',
            videoError: undefined,
            videoGenerationMode: undefined,
          }
        : f
    ),
  })

  return NextResponse.json({ success: true, videoSrc })
}
