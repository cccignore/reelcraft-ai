import { randomUUID } from 'crypto'
import { getSqliteDb } from '@/lib/db/sqlite'
import { AcquisitionSearchResult } from '@/lib/acquisition-provider'
import { ContentItem, SourceSnippet } from './types'

function normalizeUrl(url: string | undefined): string {
  if (!url) return ''
  try {
    const parsed = new URL(url)
    parsed.hash = ''
    parsed.searchParams.delete('utm_source')
    parsed.searchParams.delete('utm_medium')
    parsed.searchParams.delete('utm_campaign')
    return parsed.toString()
  } catch {
    return url.trim()
  }
}

function scoreItem(item: AcquisitionSearchResult): number {
  const base = typeof item.score === 'number' ? item.score : 0.5
  const freshnessBoost = item.publishedAt ? 0.2 : 0
  const titleBoost = item.title ? 0.15 : 0
  return Number((base + freshnessBoost + titleBoost).toFixed(4))
}

export async function saveNormalizedSearchResults(params: {
  userId: string
  scenarioRunId?: string
  provider: string
  items: AcquisitionSearchResult[]
}): Promise<ContentItem[]> {
  const db = await getSqliteDb()
  const now = new Date().toISOString()

  const mergedByCanonical = new Map<string, AcquisitionSearchResult>()
  for (const item of params.items) {
    const canonical = normalizeUrl(item.source.canonicalUrl || item.url)
    const key = canonical || `${item.title || ''}::${item.id}`
    if (!mergedByCanonical.has(key)) {
      mergedByCanonical.set(key, item)
      continue
    }
    const prev = mergedByCanonical.get(key)!
    if ((item.score || 0) > (prev.score || 0)) mergedByCanonical.set(key, item)
  }

  const normalized: ContentItem[] = []

  for (const item of Array.from(mergedByCanonical.values())) {
    const canonical = normalizeUrl(item.source.canonicalUrl || item.url)
    const id = randomUUID()
    const payload: ContentItem = {
      id,
      userId: params.userId,
      provider: params.provider,
      sourceId: item.source.sourceId || id,
      scenarioRunId: params.scenarioRunId,
      canonicalUrl: canonical || undefined,
      originalUrl: item.url || undefined,
      title: item.title || undefined,
      summary: item.snippet || undefined,
      publishedAt: item.publishedAt,
      rankScore: scoreItem(item),
      duplicateGroupId: canonical || undefined,
      alternateSourceIds: [],
      citationFields: {
        title: item.title,
        url: item.url,
        provider: params.provider,
      },
      raw: item.raw,
      createdAt: now,
      updatedAt: now,
    }

    await db.run(
      `INSERT INTO content_items (
        id, user_id, provider, source_id, scenario_run_id, canonical_url, original_url,
        title, summary, published_at, rank_score, duplicate_group_id,
        alternate_source_ids_json, citation_fields_json, raw_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      payload.id,
      payload.userId,
      payload.provider,
      payload.sourceId,
      payload.scenarioRunId || null,
      payload.canonicalUrl || null,
      payload.originalUrl || null,
      payload.title || null,
      payload.summary || null,
      payload.publishedAt || null,
      payload.rankScore,
      payload.duplicateGroupId || null,
      JSON.stringify(payload.alternateSourceIds),
      JSON.stringify(payload.citationFields),
      JSON.stringify(payload.raw ?? null),
      payload.createdAt,
      payload.updatedAt
    )

    normalized.push(payload)
  }

  normalized.sort((a, b) => b.rankScore - a.rankScore)
  return normalized
}

export async function listContentItems(userId: string, limit = 50): Promise<ContentItem[]> {
  const db = await getSqliteDb()
  const rows = await db.all<any[]>(
    `SELECT * FROM content_items WHERE user_id = ? ORDER BY rank_score DESC, created_at DESC LIMIT ?`,
    userId,
    limit
  )

  return rows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    provider: row.provider,
    sourceId: row.source_id,
    scenarioRunId: row.scenario_run_id || undefined,
    canonicalUrl: row.canonical_url || undefined,
    originalUrl: row.original_url || undefined,
    title: row.title || undefined,
    summary: row.summary || undefined,
    publishedAt: row.published_at || undefined,
    author: row.author || undefined,
    heroImageUrl: row.hero_image_url || undefined,
    language: row.language || undefined,
    bodyExcerpt: row.body_excerpt || undefined,
    rankScore: Number(row.rank_score || 0),
    duplicateGroupId: row.duplicate_group_id || undefined,
    alternateSourceIds: row.alternate_source_ids_json ? JSON.parse(row.alternate_source_ids_json) : [],
    citationFields: row.citation_fields_json ? JSON.parse(row.citation_fields_json) : {},
    raw: row.raw_json ? JSON.parse(row.raw_json) : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }))
}

export function toSourceSnippets(items: ContentItem[], max = 4): SourceSnippet[] {
  return items.slice(0, max).map((item) => ({
    title: item.title || '未命名来源',
    url: item.canonicalUrl || item.originalUrl || '',
    summary: item.summary,
  }))
}
