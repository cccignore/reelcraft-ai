import { existsSync } from 'fs'
import path from 'path'
import { NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { streamFileResponse } from '@/lib/api/stream-file-response'
import { readStudioProject } from '@/lib/studio/store'

export const runtime = 'nodejs'

const OUTPUT_DIR = path.join(process.cwd(), 'public', 'studio-videos')

/**
 * GET /api/studio/video/[filename]
 * 提供 Remotion 合成视频，支持 Range 请求（浏览器视频拖拽/跳转需要）。
 * 不依赖 Next.js 静态文件服务，确保 k8s CFS 挂载卷的文件可正常访问。
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const { filename } = await params
  if (!filename || !/^[a-zA-Z0-9_-]+-\d+\.mp4$/.test(filename)) {
    return NextResponse.json({ error: '非法文件名' }, { status: 400 })
  }

  // 从文件名提取项目 ID（格式：{projectId}-{timestamp}.mp4）
  const projectId = filename.replace(/-\d+\.mp4$/, '')
  const project = await readStudioProject(projectId)
  if (!project) return NextResponse.json({ error: '项目不存在' }, { status: 404 })
  if (project.userId !== user.id) return NextResponse.json({ error: '无权限' }, { status: 403 })

  const filePath = path.resolve(OUTPUT_DIR, filename)
  if (path.relative(OUTPUT_DIR, filePath).startsWith('..')) {
    return NextResponse.json({ error: '非法路径' }, { status: 400 })
  }
  if (!existsSync(filePath)) {
    return NextResponse.json({ error: '文件不存在' }, { status: 404 })
  }

  return streamFileResponse({
    filePath,
    contentType: 'video/mp4',
    cacheControl: 'private, max-age=86400',
    rangeHeader: request.headers.get('range'),
  })
}
