import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { upsertCreatorProfile } from '@/lib/marketplace/service'
import { isMarketplaceV1Enabled } from '@/lib/feature-flags'
import { readJsonBody } from '@/lib/api/read-json-body'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })
  if (!isMarketplaceV1Enabled()) return NextResponse.json({ error: 'marketplaceV1 未启用' }, { status: 403 })

  const parsedBody = await readJsonBody(request)
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400 })
  }
  const body = parsedBody.data
  const displayName = typeof body?.displayName === 'string' ? body.displayName.trim() : ''
  if (!displayName) return NextResponse.json({ error: 'displayName 不能为空' }, { status: 400 })

  await upsertCreatorProfile({
    creatorId: user.id,
    displayName,
    bio: typeof body?.bio === 'string' ? body.bio : undefined,
    payoutEmail: typeof body?.payoutEmail === 'string' ? body.payoutEmail : undefined,
  })

  return NextResponse.json({ success: true })
}
