import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { createListing, listPublishedListings, reviewListing } from '@/lib/marketplace/service'
import { isMarketplaceV1Enabled } from '@/lib/feature-flags'
import { readJsonBody } from '@/lib/api/read-json-body'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })
  if (!isMarketplaceV1Enabled()) return NextResponse.json({ error: 'marketplaceV1 未启用' }, { status: 403 })

  const listings = await listPublishedListings()
  return NextResponse.json({ listings })
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })
  if (!isMarketplaceV1Enabled()) return NextResponse.json({ error: 'marketplaceV1 未启用' }, { status: 403 })

  const parsedBody = await readJsonBody(request)
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400 })
  }
  const body = parsedBody.data
  const action = typeof body?.action === 'string' ? body.action : 'create'

  if (action === 'review') {
    const listingId = typeof body?.listingId === 'string' ? body.listingId : ''
    const reviewAction = body?.reviewAction === 'approve' ? 'approve' : 'reject'
    if (!listingId) return NextResponse.json({ error: 'listingId 不能为空' }, { status: 400 })
    await reviewListing({ listingId, action: reviewAction })
    return NextResponse.json({ success: true })
  }

  const templateId = typeof body?.templateId === 'string' ? body.templateId : ''
  if (!templateId) return NextResponse.json({ error: 'templateId 不能为空' }, { status: 400 })

  const listing = await createListing({
    templateId,
    creatorId: user.id,
    price: typeof body?.price === 'number' ? body.price : 0,
    licenseType: typeof body?.licenseType === 'string' ? body.licenseType : undefined,
    category: typeof body?.category === 'string' ? body.category : undefined,
    thumbnail: typeof body?.thumbnail === 'string' ? body.thumbnail : undefined,
    listingCopy: typeof body?.listingCopy === 'string' ? body.listingCopy : undefined,
  })

  return NextResponse.json({ listing }, { status: 201 })
}
