import { randomUUID } from 'crypto'
import { getSqliteDb } from '@/lib/db/sqlite'

const DEFAULT_PLATFORM_FEE_RATE = 0.2

export async function upsertCreatorProfile(input: {
  creatorId: string
  displayName: string
  bio?: string
  payoutEmail?: string
}) {
  const db = await getSqliteDb()
  const now = new Date().toISOString()
  await db.run(
    `INSERT INTO marketplace_creator_profiles (creator_id, display_name, bio, payout_email, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(creator_id)
     DO UPDATE SET display_name = excluded.display_name, bio = excluded.bio, payout_email = excluded.payout_email, updated_at = excluded.updated_at`,
    input.creatorId,
    input.displayName,
    input.bio || null,
    input.payoutEmail || null,
    now,
    now
  )
}

export async function createListing(input: {
  templateId: string
  creatorId: string
  price: number
  licenseType?: string
  category?: string
  thumbnail?: string
  listingCopy?: string
}) {
  const db = await getSqliteDb()
  const now = new Date().toISOString()
  const id = randomUUID()
  await db.run(
    `INSERT INTO template_listings (
      id, template_id, creator_id, status, price, license_type, category, thumbnail, listing_copy, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.templateId,
    input.creatorId,
    'pending_review',
    Number(input.price || 0),
    input.licenseType || null,
    input.category || null,
    input.thumbnail || null,
    input.listingCopy || null,
    now,
    now
  )
  return { id }
}

export async function reviewListing(input: {
  listingId: string
  action: 'approve' | 'reject'
}) {
  const db = await getSqliteDb()
  const status = input.action === 'approve' ? 'published' : 'delisted'
  await db.run(
    `UPDATE template_listings SET status = ?, updated_at = ? WHERE id = ?`,
    status,
    new Date().toISOString(),
    input.listingId
  )
}

export async function listPublishedListings() {
  const db = await getSqliteDb()
  return db.all<any[]>(
    `SELECT l.*, t.name AS template_name
     FROM template_listings l
     LEFT JOIN templates t ON t.id = l.template_id
     WHERE l.status = 'published'
     ORDER BY l.created_at DESC`
  )
}

export async function createOrder(input: {
  listingId: string
  buyerUserId: string
}) {
  const db = await getSqliteDb()
  const listing = await db.get<any>(`SELECT * FROM template_listings WHERE id = ?`, input.listingId)
  if (!listing) throw new Error('listing 不存在')
  if (listing.status !== 'published') throw new Error('listing 未发布')

  const orderId = randomUUID()
  const now = new Date().toISOString()
  const pricePaid = Number(listing.price || 0)

  await db.run(
    `INSERT INTO marketplace_orders (id, listing_id, buyer_user_id, price_paid, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    orderId,
    input.listingId,
    input.buyerUserId,
    pricePaid,
    'paid',
    now
  )

  const gross = pricePaid
  const platformFee = Number((gross * DEFAULT_PLATFORM_FEE_RATE).toFixed(4))
  const creatorNet = Number((gross - platformFee).toFixed(4))

  await db.run(
    `INSERT INTO creator_ledgers (id, creator_id, listing_id, gross_usd, platform_fee_usd, creator_net_usd, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    randomUUID(),
    listing.creator_id,
    input.listingId,
    gross,
    platformFee,
    creatorNet,
    'pending_payout',
    now
  )

  return { orderId, gross, platformFee, creatorNet }
}
