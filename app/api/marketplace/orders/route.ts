import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { createOrder } from '@/lib/marketplace/service'
import { cloneTemplate } from '@/lib/templates/service'
import { isMarketplaceV1Enabled } from '@/lib/feature-flags'
import { getSqliteDb } from '@/lib/db/sqlite'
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
  const listingId = typeof body?.listingId === 'string' ? body.listingId : ''
  if (!listingId) return NextResponse.json({ error: 'listingId 不能为空' }, { status: 400 })

  const order = await createOrder({ listingId, buyerUserId: user.id })
  const db = await getSqliteDb()
  const listing = await db.get<any>(`SELECT * FROM template_listings WHERE id = ?`, listingId)
  const clonedTemplate = await cloneTemplate({ templateId: listing.template_id, userId: user.id })

  return NextResponse.json({ order, clonedTemplate }, { status: 201 })
}
