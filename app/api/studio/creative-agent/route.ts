import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { assertUserWithinDailyQuota } from '@/lib/auto-video/cost'
import { appendStudioAgentActivity, createStudioProject, replaceStudioAgentActivity } from '@/lib/studio/store'
import { runCreativeAgent } from '@/lib/studio/creative-agent'
import type { CreativeAgentEvent } from '@/lib/studio/creative-agent/types'
import type { StudioAgentActivityLog } from '@/lib/studio/types'

export const runtime = 'nodejs'
export const maxDuration = 300

function toAgentActivityLog(event: CreativeAgentEvent): StudioAgentActivityLog | null {
  if (event.type === 'agent_activity') {
    return {
      phase: (event.data.phase as StudioAgentActivityLog['phase']) || 'research',
      message: String(event.data.message || ''),
      detail: typeof event.data.detail === 'string' ? event.data.detail : undefined,
      time: Date.now(),
    }
  }

  if (event.type === 'plan_ready') {
    return {
      phase: 'planning',
      message: `视频规划完成：${Number(event.data.frameCount || 0)} 个关键帧`,
      time: Date.now(),
    }
  }

  if (event.type === 'error') {
    return {
      phase: 'generating',
      message: `错误：${String(event.data.message || '未知错误')}`,
      time: Date.now(),
    }
  }

  if (event.type === 'done') {
    return {
      phase: 'generating',
      message: '创作完成',
      time: Date.now(),
    }
  }

  return null
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })

  let body: {
    topic: string
    description?: string
    sourceUrl?: string
    style?: string
    projectId?: string
  }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: '请求体格式错误' }, { status: 400 })
  }

  if (!body.topic?.trim()) {
    return NextResponse.json({ error: '缺少主题' }, { status: 400 })
  }

  try {
    await assertUserWithinDailyQuota({
      userId: user.id,
      stage: 'studio',
      operation: 'creative_agent',
      model: 'gemini-2.5-flash',
      reserveUsd: 0.05,
    })
  } catch (err: any) {
    if (err?.code === 'quota_exceeded_daily') {
      return NextResponse.json({ error: err.message }, { status: 429 })
    }
    throw err
  }

  const style = body.style || 'documentary'

  const project = body.projectId
    ? null
    : await createStudioProject(user.id, body.topic, {
        description: body.description,
        style: style as any,
        keyframes: [],
      })

  const projectId = body.projectId || project!.id
  await replaceStudioAgentActivity(projectId, [])

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      let persistQueue = Promise.resolve()

      function push(event: CreativeAgentEvent) {
        const log = toAgentActivityLog(event)
        if (log) {
          persistQueue = persistQueue.then(async () => {
            try {
              await appendStudioAgentActivity(projectId, log)
            } catch (error) {
              console.error('[studio/creative-agent] 持久化 Agent 活动失败:', error)
            }
          })
        }
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
        } catch {
          // stream may be closed
        }
      }

      if (project) {
        push({ type: 'project_created', data: { project } })
      }

      try {
        await runCreativeAgent({
          topic: body.topic,
          description: body.description,
          sourceUrl: body.sourceUrl,
          style,
          projectId,
          userId: user.id,
          onEvent: push,
        })
      } catch (error: any) {
        push({ type: 'error', data: { message: error?.message || '创作失败' } })
      }

      await persistQueue

      try {
        controller.close()
      } catch {
        // already closed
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
