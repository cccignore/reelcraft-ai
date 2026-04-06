import { createHmac, timingSafeEqual } from 'crypto'
import { existsSync } from 'fs'
import path from 'path'
import { NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { streamFileResponse } from '@/lib/api/stream-file-response'
import { readStudioProject } from '@/lib/studio/store'
import { FRAME_VIDEO_DIR } from '@/lib/studio/video-generator'

export const runtime = 'nodejs'

const STREAM_SECRET = process.env.RENDER_STREAM_SECRET || 'dev-stream-secret'

function verifyStreamToken(filename: string, projectId: string, token: string | null): boolean {
  if (!token) return false
  const expected = createHmac('sha256', STREAM_SECRET).update(`${projectId}:${filename}`).digest('hex')
  return token.length === expected.length && timingSafeEqual(Buffer.from(token, 'hex'), Buffer.from(expected, 'hex'))
}

/**
 * GET /api/studio/frame-video/stream/[filename]
 * 流式提供 studio 帧视频，支持 Range 请求（视频拖拽）
 * 部署后 public/ 可能不可直接访问，通过 API 确保视频可加载
 * 认证：1) 登录用户且拥有项目 2) 有效的 ?t= 渲染令牌（服务端 Remotion 渲染用）
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params
  if (!filename || !/^[a-zA-Z0-9_.-]+\.mp4$/.test(filename)) {
    return NextResponse.json({ error: '非法文件名' }, { status: 400 })
  }

  const frameIdx = filename.indexOf('-frame-')
  const projectId = frameIdx >= 0 ? filename.slice(0, frameIdx) : null
  if (!projectId) return NextResponse.json({ error: '无法解析项目' }, { status: 400 })

  const project = await readStudioProject(projectId)
  if (!project) return NextResponse.json({ error: '项目不存在' }, { status: 404 })

  const url = new URL(request.url)
  const renderToken = url.searchParams.get('t')
  const user = await getCurrentUserFromRequest(request)

  const allowed =
    (user && project.userId === user.id) ||
    verifyStreamToken(filename, projectId, renderToken)

  if (!allowed) return NextResponse.json({ error: '无权限' }, { status: 403 })

  const filePath = path.resolve(FRAME_VIDEO_DIR, filename)
  if (path.relative(FRAME_VIDEO_DIR, filePath).startsWith('..')) {
    return NextResponse.json({ error: '非法路径' }, { status: 400 })
  }
  if (!existsSync(filePath)) return NextResponse.json({ error: '文件不存在' }, { status: 404 })

  return streamFileResponse({
    filePath,
    contentType: 'video/mp4',
    cacheControl: 'public, max-age=86400',
    rangeHeader: request.headers.get('range'),
  })
}
