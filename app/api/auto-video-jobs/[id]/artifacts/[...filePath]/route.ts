import { existsSync } from 'fs'
import path from 'path'
import { NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { streamFileResponse } from '@/lib/api/stream-file-response'
import { jobOutputPath, readAutoVideoJob } from '@/lib/auto-video/store'

export const runtime = 'nodejs'

function mimeTypeFor(filePath: string) {
  const ext = path.extname(filePath).toLowerCase()
  if (ext === '.png') return 'image/png'
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg'
  if (ext === '.webp') return 'image/webp'
  if (ext === '.mp4') return 'video/mp4'
  if (ext === '.json') return 'application/json; charset=utf-8'
  return 'application/octet-stream'
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; filePath: string[] }> }
) {
  const currentUser = await getCurrentUserFromRequest(request)
  if (!currentUser) {
    return NextResponse.json({ error: '未登录或会话已过期' }, { status: 401 })
  }

  const { id, filePath } = await params
  const job = await readAutoVideoJob(id)
  if (!job) {
    return NextResponse.json({ error: '任务不存在' }, { status: 404 })
  }
  if (job.userId && job.userId !== currentUser.id) {
    return NextResponse.json({ error: '无权访问该任务产物' }, { status: 403 })
  }

  const baseDir = path.resolve(jobOutputPath(id))
  const requested = path.resolve(baseDir, ...(filePath || []))

  if (!(requested === baseDir || requested.startsWith(`${baseDir}${path.sep}`))) {
    return NextResponse.json({ error: '非法文件路径' }, { status: 400 })
  }

  if (!existsSync(requested)) {
    return NextResponse.json({ error: '文件不存在' }, { status: 404 })
  }

  return streamFileResponse({
    filePath: requested,
    contentType: mimeTypeFor(requested),
    cacheControl: 'no-store',
    rangeHeader: request.headers.get('range'),
  })
}
