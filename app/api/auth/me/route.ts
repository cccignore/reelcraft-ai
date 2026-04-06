import { NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { isAdminEmail } from '@/lib/auth/role'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }
  return NextResponse.json({ success: true, user: { ...user, isAdmin: isAdminEmail(user.email) } })
}
