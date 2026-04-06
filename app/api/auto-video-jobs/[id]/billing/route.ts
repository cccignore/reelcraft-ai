import { NextResponse } from 'next/server'
import { patchAutoVideoJob, readAutoVideoJob } from '@/lib/auto-video/store'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { readJsonBody } from '@/lib/api/read-json-body'

export const runtime = 'nodejs'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const currentUser = await getCurrentUserFromRequest(request)
  if (!currentUser) {
    return NextResponse.json({ error: '未登录或会话已过期' }, { status: 401 })
  }

  const { id } = await params
  const job = await readAutoVideoJob(id)

  if (!job) {
    return NextResponse.json({ error: '任务不存在' }, { status: 404 })
  }

  if (job.userId && job.userId !== currentUser.id) {
    return NextResponse.json({ error: '无权访问该任务' }, { status: 403 })
  }

  const parsedBody = await readJsonBody(request)
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400 })
  }
  const body = parsedBody.data
  const action = String(body?.action || '').trim()
  if (!['confirm', 'charge'].includes(action)) {
    return NextResponse.json({ error: 'action 必须为 confirm 或 charge' }, { status: 400 })
  }

  const current = job.cost?.billingStatus || 'pending'
  if (action === 'confirm' && current === 'charged') {
    return NextResponse.json({ error: '已完成扣减，不可回退到 confirmed' }, { status: 409 })
  }
  if (action === 'charge' && current === 'pending') {
    return NextResponse.json({ error: '请先 confirm 再 charge' }, { status: 409 })
  }

  const nextStatus = action === 'confirm' ? 'confirmed' : 'charged'

  const updated = await patchAutoVideoJob(id, (draft) => {
    if (!draft.cost) {
      draft.cost = {
        currency: 'USD',
        totalInputTokens: 0,
        totalOutputTokens: 0,
        totalTokens: 0,
        totalCostUsd: 0,
        byStage: {},
        byModel: {},
        events: [],
        billingStatus: 'pending',
      }
    }
    draft.cost.billingStatus = nextStatus
    draft.logs.push(`计费状态更新：${current} -> ${nextStatus}`)
    return draft
  })

  return NextResponse.json({
    success: true,
    billingStatus: updated?.cost?.billingStatus || nextStatus,
  })
}
