import { NextResponse } from 'next/server'
import { readAutoVideoJob } from '@/lib/auto-video/store'
import { getDailyCostSummary, getUserDailyUsageSummary, getUserRemaining } from '@/lib/auto-video/cost'
import { getCurrentUserFromRequest } from '@/lib/auth/request'

export const runtime = 'nodejs'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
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

  const startedAt = job.metrics?.currentStageStartedAt
  const stageElapsedSeconds = startedAt
    ? Math.max(0, Math.round((Date.now() - new Date(startedAt).getTime()) / 1000))
    : 0

  const estimatedRemainingSeconds = Math.max(0, Number(job.metrics?.estimatedRemainingSeconds || 0))
  const dailyCost = await getDailyCostSummary()
  const [userDailyCost, userQuota] = await Promise.all([
    getUserDailyUsageSummary(currentUser.id),
    getUserRemaining(currentUser.id),
  ])

  return NextResponse.json({
    success: true,
    dailyCost,
    userDailyCost,
    userQuota,
    job: {
      ...job,
      metrics: {
        ...job.metrics,
        stageElapsedSeconds,
        estimatedRemainingSeconds,
      },
      currentStageStartedAt: job.metrics?.currentStageStartedAt,
      stageElapsedSeconds,
      retrySummary: job.metrics?.retrySummary || {},
      estimatedRemainingSeconds,
    },
  })
}
