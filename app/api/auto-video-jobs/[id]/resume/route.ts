import { NextResponse } from 'next/server'
import { readAutoVideoJob } from '@/lib/auto-video/store'
import { startAutoVideoJob } from '@/lib/auto-video/engine'
import { getCurrentUserFromRequest } from '@/lib/auth/request'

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

  if (job.status === 'running') {
    return NextResponse.json({ error: '任务正在运行中，无需恢复' }, { status: 409 })
  }

  if (job.status === 'succeeded') {
    return NextResponse.json({ error: '任务已完成，无需恢复' }, { status: 409 })
  }

  await startAutoVideoJob(id, { resume: true })

  return NextResponse.json({
    success: true,
    jobId: id,
    statusUrl: `/api/auto-video-jobs/${id}`,
  })
}
