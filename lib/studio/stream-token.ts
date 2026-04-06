import { createHmac } from 'crypto'

const SECRET = process.env.RENDER_STREAM_SECRET || 'dev-stream-secret'

/** 为 Remotion 服务端渲染生成视频流访问令牌 */
export function createStreamToken(projectId: string, filename: string): string {
  return createHmac('sha256', SECRET).update(`${projectId}:${filename}`).digest('hex')
}
