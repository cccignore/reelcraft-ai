import { readFile } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import { NextResponse } from 'next/server'
import { FRAME_IMAGE_DIR } from '@/lib/studio/image-store'

export const runtime = 'nodejs'

const MIME_MAP: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

/**
 * GET /api/studio/frame-image/[filename]
 * 提供 studio 帧图片，不依赖 Next.js 静态文件服务，
 * 确保 k8s 持久卷挂载的文件可通过 API 访问。
 * 不需要登录认证（图片 URL 本身即为访问凭证）。
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params

  // 只允许字母数字、下划线、连字符和扩展名
  if (!filename || !/^[a-zA-Z0-9_.-]+-migrate\.(png|jpg|jpeg|webp)$|^[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp)$/.test(filename)) {
    return NextResponse.json({ error: '非法文件名' }, { status: 400 })
  }

  const filePath = path.resolve(FRAME_IMAGE_DIR, filename)
  // 防止路径穿越
  if (path.relative(FRAME_IMAGE_DIR, filePath).startsWith('..')) {
    return NextResponse.json({ error: '非法路径' }, { status: 400 })
  }

  if (!existsSync(filePath)) {
    return NextResponse.json({ error: '文件不存在' }, { status: 404 })
  }

  const ext = filename.split('.').pop()?.toLowerCase() ?? ''
  const contentType = MIME_MAP[ext] || 'image/png'

  const buffer = await readFile(filePath)
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(buffer.byteLength),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}
