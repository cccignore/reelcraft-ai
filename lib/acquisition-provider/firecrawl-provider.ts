import {
  AcquisitionCrawlOptions,
  AcquisitionCrawlResult,
  AcquisitionCostEstimate,
  AcquisitionExtractOptions,
  AcquisitionExtractResult,
  AcquisitionProvider,
  AcquisitionProviderCapability,
  AcquisitionProviderError,
  AcquisitionSearchOptions,
  AcquisitionSearchResult,
} from './types'

const FIRECRAWL_BASE_URL = process.env.FIRECRAWL_BASE_URL || 'https://api.firecrawl.dev'

function isWechatUrl(url: string | undefined): boolean {
  return typeof url === 'string' && /https?:\/\/mp\.weixin\.qq\.com\//i.test(url)
}

function getWechatHints(url: string | undefined): Record<string, unknown> {
  if (!isWechatUrl(url)) return {}
  return {
    mobile: true,
    waitFor: 3000,
    actions: [{ type: 'wait', milliseconds: 3000 }],
  }
}

function buildHeaders() {
  const apiKey = process.env.FIRECRAWL_API_KEY
  if (!apiKey) {
    throw new AcquisitionProviderError({
      message: '缺少 FIRECRAWL_API_KEY，无法调用 Firecrawl provider。',
      code: 'missing_firecrawl_api_key',
      provider: 'firecrawl',
    })
  }

  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  }
}

async function callFirecrawl<T>(path: string, payload: Record<string, unknown>): Promise<T> {
  const response = await fetch(`${FIRECRAWL_BASE_URL}${path}`, {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  })

  const text = await response.text()
  let body: unknown = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = text
  }

  if (!response.ok) {
    throw new AcquisitionProviderError({
      message: `Firecrawl 调用失败 (${response.status})`,
      code: 'firecrawl_http_error',
      provider: 'firecrawl',
      status: response.status,
      details: body,
    })
  }

  return body as T
}

function toId(seed: string): string {
  return seed.replace(/[^a-zA-Z0-9-_:.]/g, '_').slice(0, 120)
}

export class FirecrawlProvider implements AcquisitionProvider {
  readonly name = 'firecrawl' as const

  async search(query: string, options?: AcquisitionSearchOptions): Promise<AcquisitionSearchResult[]> {
    const payload: Record<string, unknown> = {
      query,
      limit: options?.limit ?? 8,
    }
    if (options?.timeWindow) payload.tbs = options.timeWindow
    if (options?.language) payload.lang = options.language

    const data = await callFirecrawl<any>('/v1/search', payload)
    const rows: any[] = Array.isArray(data?.data) ? data.data : []

    return rows.map((item, index) => {
      const url = String(item?.url || item?.link || '')
      const title = String(item?.title || item?.name || url || `result-${index + 1}`)
      return {
        id: toId(`${url || query}-${index}`),
        title,
        url,
        snippet: typeof item?.description === 'string' ? item.description : undefined,
        publishedAt: typeof item?.publishedDate === 'string' ? item.publishedDate : undefined,
        score: typeof item?.score === 'number' ? item.score : undefined,
        source: {
          provider: 'firecrawl',
          sourceId: toId(url || `${query}-${index}`),
          canonicalUrl: url || undefined,
          originalUrl: url || undefined,
        },
        raw: item,
      }
    })
  }

  async crawl(url: string, options?: AcquisitionCrawlOptions): Promise<AcquisitionCrawlResult[]> {
    const payload: Record<string, unknown> = {
      url,
      maxDepth: options?.maxDepth ?? 0,
      limit: options?.limit ?? 5,
      formats: ['markdown', 'html'],
      ...getWechatHints(url),
    }
    if (options?.includePaths?.length) payload.includePaths = options.includePaths
    if (options?.excludePaths?.length) payload.excludePaths = options.excludePaths

    let rows: any[] = []

    try {
      const data = await callFirecrawl<any>('/v1/crawl', payload)
      rows = Array.isArray(data?.data) ? data.data : []
    } catch (error) {
      if (!(error instanceof AcquisitionProviderError) || error.status !== 400) {
        throw error
      }

      const fallback = await callFirecrawl<any>('/v1/scrape', {
        url,
        formats: ['markdown', 'html'],
        ...getWechatHints(url),
      })
      if (fallback?.data) {
        rows = [{ ...fallback.data, url: fallback?.data?.metadata?.sourceURL || url }]
      }
    }

    return rows.map((item, index) => {
      const itemUrl = String(item?.url || item?.metadata?.sourceURL || url)
      return {
        id: toId(`${itemUrl}-${index}`),
        url: itemUrl,
        title: typeof item?.metadata?.title === 'string' ? item.metadata.title : undefined,
        markdown: typeof item?.markdown === 'string' ? item.markdown : undefined,
        html: typeof item?.html === 'string' ? item.html : undefined,
        source: {
          provider: 'firecrawl',
          sourceId: toId(itemUrl),
          canonicalUrl: itemUrl,
          originalUrl: itemUrl,
        },
        raw: item,
      }
    })
  }

  async extract(
    input: { url?: string; html?: string },
    options?: AcquisitionExtractOptions
  ): Promise<AcquisitionExtractResult> {
    if (!input.url && !input.html) {
      throw new AcquisitionProviderError({
        message: 'extract 需要 url 或 html 输入',
        code: 'extract_missing_input',
        provider: 'firecrawl',
      })
    }

    const payload: Record<string, unknown> = {
      prompt: options?.prompt || 'Extract key information with title, summary and core facts.',
    }
    if (input.url) {
      payload.url = input.url
      payload.urls = [input.url]
    }
    if (input.html) payload.html = input.html
    if (options?.schema) payload.schema = options.schema

    let data: any
    try {
      data = await callFirecrawl<any>('/v1/extract', payload)
    } catch (error) {
      if (!(error instanceof AcquisitionProviderError) || error.status !== 400 || !input.url) {
        throw error
      }
      data = await callFirecrawl<any>('/v1/scrape', {
        url: input.url,
        formats: ['markdown'],
        ...getWechatHints(input.url),
      })
      data = {
        data: {
          markdown: data?.data?.markdown,
          content: data?.data?.markdown,
          metadata: data?.data?.metadata,
        },
      }
    }
    const normalizedUrl =
      (typeof data?.data?.metadata?.sourceURL === 'string' && data.data.metadata.sourceURL) ||
      input.url ||
      undefined

    return {
      id: toId(normalizedUrl || 'extract'),
      url: normalizedUrl,
      title: typeof data?.data?.metadata?.title === 'string' ? data.data.metadata.title : undefined,
      markdown: typeof data?.data?.markdown === 'string' ? data.data.markdown : undefined,
      content: typeof data?.data?.content === 'string' ? data.data.content : undefined,
      metadata: typeof data?.data?.metadata === 'object' && data.data.metadata ? data.data.metadata : undefined,
      source: {
        provider: 'firecrawl',
        sourceId: toId(normalizedUrl || 'extract'),
        canonicalUrl: normalizedUrl,
        originalUrl: normalizedUrl,
      },
      raw: data,
    }
  }

  getCapabilities(): AcquisitionProviderCapability[] {
    return ['search', 'crawl', 'extract']
  }

  estimateCost(operation: AcquisitionProviderCapability): AcquisitionCostEstimate {
    if (operation === 'search') {
      return { operation, notes: 'Firecrawl search 按 credits/请求计费，具体以账户套餐为准。' }
    }
    if (operation === 'crawl') {
      return { operation, notes: 'Firecrawl crawl 成本通常与页面数量和深度相关。' }
    }
    return { operation, notes: 'Firecrawl extract 成本与抽取复杂度和页面体积相关。' }
  }
}
