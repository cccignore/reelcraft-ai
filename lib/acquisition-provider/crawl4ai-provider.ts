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

function notReady(): never {
  throw new AcquisitionProviderError({
    message: 'crawl4ai provider 尚未接入，请先使用 firecrawl',
    code: 'crawl4ai_not_ready',
    provider: 'crawl4ai',
    status: 501,
  })
}

export class Crawl4AIProvider implements AcquisitionProvider {
  readonly name = 'crawl4ai' as const

  async search(_query: string, _options?: AcquisitionSearchOptions): Promise<AcquisitionSearchResult[]> {
    notReady()
  }

  async crawl(_url: string, _options?: AcquisitionCrawlOptions): Promise<AcquisitionCrawlResult[]> {
    notReady()
  }

  async extract(
    _input: { url?: string; html?: string },
    _options?: AcquisitionExtractOptions
  ): Promise<AcquisitionExtractResult> {
    notReady()
  }

  getCapabilities(): AcquisitionProviderCapability[] {
    return ['search', 'crawl', 'extract']
  }

  estimateCost(operation: AcquisitionProviderCapability): AcquisitionCostEstimate {
    return { operation, notes: 'crawl4ai 接入后由自托管配置决定成本模型。' }
  }
}
