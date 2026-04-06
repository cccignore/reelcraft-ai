export type AcquisitionProviderName = 'firecrawl' | 'crawl4ai'

export type AcquisitionProviderCapability = 'search' | 'crawl' | 'extract'

export interface AcquisitionSourceRef {
  provider: AcquisitionProviderName
  sourceId: string
  canonicalUrl?: string
  originalUrl?: string
}

export interface AcquisitionSearchOptions {
  limit?: number
  timeWindow?: '24h' | '7d' | '30d' | 'custom'
  language?: string
}

export interface AcquisitionSearchResult {
  id: string
  title: string
  url: string
  snippet?: string
  publishedAt?: string
  score?: number
  source: AcquisitionSourceRef
  raw?: unknown
}

export interface AcquisitionCrawlOptions {
  limit?: number
  maxDepth?: number
  includePaths?: string[]
  excludePaths?: string[]
}

export interface AcquisitionCrawlResult {
  id: string
  url: string
  title?: string
  markdown?: string
  html?: string
  source: AcquisitionSourceRef
  raw?: unknown
}

export interface AcquisitionExtractOptions {
  prompt?: string
  schema?: Record<string, unknown>
}

export interface AcquisitionExtractResult {
  id: string
  url?: string
  title?: string
  markdown?: string
  content?: string
  metadata?: Record<string, unknown>
  source: AcquisitionSourceRef
  raw?: unknown
}

export interface AcquisitionCostEstimate {
  operation: AcquisitionProviderCapability
  estimatedCredits?: number
  estimatedUsd?: number
  notes?: string
}

export interface AcquisitionProvider {
  readonly name: AcquisitionProviderName
  search(query: string, options?: AcquisitionSearchOptions): Promise<AcquisitionSearchResult[]>
  crawl(url: string, options?: AcquisitionCrawlOptions): Promise<AcquisitionCrawlResult[]>
  extract(input: { url?: string; html?: string }, options?: AcquisitionExtractOptions): Promise<AcquisitionExtractResult>
  getCapabilities(): AcquisitionProviderCapability[]
  estimateCost(operation: AcquisitionProviderCapability): AcquisitionCostEstimate
}

export class AcquisitionProviderError extends Error {
  readonly code: string
  readonly provider: AcquisitionProviderName
  readonly status?: number
  readonly details?: unknown

  constructor(params: {
    message: string
    code: string
    provider: AcquisitionProviderName
    status?: number
    details?: unknown
  }) {
    super(params.message)
    this.name = 'AcquisitionProviderError'
    this.code = params.code
    this.provider = params.provider
    this.status = params.status
    this.details = params.details
  }
}
