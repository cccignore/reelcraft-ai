import { FirecrawlProvider } from './firecrawl-provider'
import { Crawl4AIProvider } from './crawl4ai-provider'
import {
  AcquisitionProvider,
  AcquisitionProviderCapability,
  AcquisitionProviderError,
  AcquisitionProviderName,
} from './types'

const providers = new Map<AcquisitionProviderName, AcquisitionProvider>()

let bootstrapped = false

function toBool(value: string | undefined, defaultValue: boolean): boolean {
  if (!value) return defaultValue
  const normalized = value.trim().toLowerCase()
  return normalized === '1' || normalized === 'true' || normalized === 'yes' || normalized === 'on'
}

function registerDefaultProviders() {
  if (bootstrapped) return
  providers.set('firecrawl', new FirecrawlProvider())
  providers.set('crawl4ai', new Crawl4AIProvider())
  bootstrapped = true
}

export function isAcquisitionProvidersEnabled(): boolean {
  return toBool(process.env.ACQUISITION_PROVIDERS_V1, true)
}

export function getDefaultAcquisitionProviderName(): AcquisitionProviderName {
  const configured = (process.env.ACQUISITION_PROVIDER || 'firecrawl').trim().toLowerCase()
  if (configured === 'firecrawl' || configured === 'crawl4ai') {
    return configured
  }
  return 'firecrawl'
}

export function registerAcquisitionProvider(provider: AcquisitionProvider): void {
  registerDefaultProviders()
  providers.set(provider.name, provider)
}

export function listRegisteredAcquisitionProviders(): Array<{
  name: AcquisitionProviderName
  capabilities: AcquisitionProviderCapability[]
}> {
  registerDefaultProviders()
  return Array.from(providers.values()).map((provider) => ({
    name: provider.name,
    capabilities: provider.getCapabilities(),
  }))
}

export function getAcquisitionProvider(name?: AcquisitionProviderName): AcquisitionProvider {
  registerDefaultProviders()
  const selected = name || getDefaultAcquisitionProviderName()
  const provider = providers.get(selected)

  if (!provider) {
    throw new AcquisitionProviderError({
      message: `未找到 acquisition provider: ${selected}`,
      code: 'provider_not_registered',
      provider: selected,
    })
  }

  return provider
}
