import { NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { getUserDailyUsageSummary, getUserRemaining } from '@/lib/auto-video/cost'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) {
    return NextResponse.json({ error: '未登录或会话已过期' }, { status: 401 })
  }

  const [usage, quota] = await Promise.all([getUserDailyUsageSummary(user.id), getUserRemaining(user.id)])
  return NextResponse.json({ success: true, usage, quota })
}
