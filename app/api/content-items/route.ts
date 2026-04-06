import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { listContentItems } from '@/lib/content-items/service'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const limitRaw = request.nextUrl.searchParams.get('limit')
  const limit = limitRaw ? Number(limitRaw) : 50
  const items = await listContentItems(user.id, Number.isFinite(limit) ? Math.max(1, Math.min(limit, 200)) : 50)
  return NextResponse.json({ items })
}
