export interface ContentItem {
  id: string
  userId: string
  provider: string
  sourceId: string
  scenarioRunId?: string
  canonicalUrl?: string
  originalUrl?: string
  title?: string
  summary?: string
  publishedAt?: string
  author?: string
  heroImageUrl?: string
  language?: string
  bodyExcerpt?: string
  rankScore: number
  duplicateGroupId?: string
  alternateSourceIds: string[]
  citationFields: Record<string, unknown>
  raw?: unknown
  createdAt: string
  updatedAt: string
}

export interface SourceSnippet {
  title: string
  url: string
  summary?: string
}
