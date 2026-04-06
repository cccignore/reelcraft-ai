import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { assertUserWithinDailyQuota } from '@/lib/auto-video/cost'
import { runAgentStream } from '@/lib/studio/ai-agent'
import { AgentEvent, ChatMessage, StudioKeyframe, VideoStyle } from '@/lib/studio/types'
import { readJsonBody } from '@/lib/api/read-json-body'

export const runtime = 'nodejs'

const VALID_OPERATIONS = new Set(['title', 'text', 'image', 'all'])
const VALID_STYLES = new Set<VideoStyle>(['cinematic', 'minimal', 'energetic', 'documentary'])
type AgentOperation = 'title' | 'text' | 'image' | 'all'

function isChatHistory(input: unknown): input is ChatMessage[] {
  if (!Array.isArray(input)) return false
  return input.every((message) => {
    if (!message || typeof message !== 'object') return false
    const row = message as Record<string, unknown>
    if (row.role !== 'user' && row.role !== 'model') return false
    if (!Array.isArray(row.parts)) return false
    return row.parts.every((part) => part && typeof part === 'object' && typeof (part as Record<string, unknown>).text === 'string')
  })
}

/**
 * POST /api/studio/agent
 * SSE 流式 AI Agent，维护多轮对话上下文
 *
 * 请求体：AgentRequest
 * 响应：Server-Sent Events 流，每行格式为 "data: <JSON>\n\n"
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const parsedBody = await readJsonBody(request)
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400 })
  }

  const body = parsedBody.data

  const projectId = typeof body.projectId === 'string' ? body.projectId : ''
  const projectTitle = typeof body.projectTitle === 'string' ? body.projectTitle.trim() : ''
  const keyframes = Array.isArray(body.keyframes) ? (body.keyframes as StudioKeyframe[]) : null
  const targetFrameIndex = typeof body.targetFrameIndex === 'number' ? body.targetFrameIndex : NaN
  const operation = typeof body.operation === 'string' ? body.operation : ''
  const history = body.history === undefined ? [] : body.history
  const styleRaw = body.style
  if (styleRaw !== undefined && !(typeof styleRaw === 'string' && VALID_STYLES.has(styleRaw as VideoStyle))) {
    return NextResponse.json({ error: 'style 参数无效' }, { status: 400 })
  }
  const style: VideoStyle = typeof styleRaw === 'string' ? (styleRaw as VideoStyle) : 'cinematic'

  if (!projectTitle || !keyframes) {
    return NextResponse.json({ error: '缺少必要参数' }, { status: 400 })
  }

  if (!Number.isInteger(targetFrameIndex) || targetFrameIndex < 0 || targetFrameIndex >= keyframes.length) {
    return NextResponse.json({ error: '关键帧索引越界' }, { status: 400 })
  }

  if (!VALID_OPERATIONS.has(operation)) {
    return NextResponse.json({ error: 'operation 参数无效' }, { status: 400 })
  }
  const safeOperation = operation as AgentOperation

  if (!isChatHistory(history)) {
    return NextResponse.json({ error: 'history 参数格式错误' }, { status: 400 })
  }

  // 限额检查（image 和 all 包含图片生成，成本更高）
  const isImageOp = safeOperation === 'image' || safeOperation === 'all'
  try {
    await assertUserWithinDailyQuota({
      userId: user.id,
      stage: 'studio',
      operation: `studio_agent_${safeOperation}`,
      model: isImageOp ? 'nano-banana-pro-preview' : 'gemini-2.5-flash',
      reserveUsd: isImageOp ? 0.015 : 0,
    })
  } catch (err: any) {
    if (err?.code === 'quota_exceeded_daily') {
      return NextResponse.json({ error: err.message }, { status: 429 })
    }
    throw err
  }

  // 创建 SSE 流
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      function sendEvent(event: AgentEvent) {
        const data = `data: ${JSON.stringify(event)}\n\n`
        controller.enqueue(encoder.encode(data))
      }

      try {
        await runAgentStream({
          title: projectTitle,
          style,
          keyframes,
          targetFrameIndex,
          operation: safeOperation,
          history,
          userId: user.id,
          projectId: projectId || '',
          onEvent: sendEvent,
        })
      } catch (error: any) {
        sendEvent({ type: 'error', message: error?.message || '未知错误' })
      } finally {
        controller.close()
      }
    },
  })

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
