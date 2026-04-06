import { mkdir, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'

export const FRAME_IMAGE_DIR = path.join(process.cwd(), 'public', 'studio-frame-images')

async function ensureDir() {
  if (!existsSync(FRAME_IMAGE_DIR)) {
    await mkdir(FRAME_IMAGE_DIR, { recursive: true })
  }
}

/**
 * 将 base64 图片数据保存到磁盘，返回可公开访问的 URL 路径。
 * 避免将大体积 base64 data URI 存入项目 JSON 导致接口响应缓慢。
 */
export async function saveFrameImage(
  projectId: string,
  frameId: string,
  base64Data: string,
  mimeType: string
): Promise<string> {
  await ensureDir()
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg'
  const filename = `${projectId}-${frameId}-${Date.now()}.${ext}`
  const filePath = path.join(FRAME_IMAGE_DIR, filename)
  const buffer = Buffer.from(base64Data, 'base64')
  await writeFile(filePath, buffer)
  // 通过 API 路由提供访问，不依赖 Next.js 静态文件服务（k8s 挂载卷场景下更可靠）
  return `/api/studio/frame-image/${filename}`
}

/** 判断是否为内联 base64 data URI */
export function isDataUri(src: string | undefined): boolean {
  return typeof src === 'string' && src.startsWith('data:')
}
