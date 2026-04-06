function toBool(value: string | undefined, defaultValue: boolean): boolean {
  if (!value) return defaultValue
  const normalized = value.trim().toLowerCase()
  return normalized === '1' || normalized === 'true' || normalized === 'yes' || normalized === 'on'
}

export function isStudioScenarioModeEnabled(): boolean {
  return toBool(process.env.STUDIO_SCENARIO_MODE, true)
}

export function isTemplateLibraryV1Enabled(): boolean {
  return toBool(process.env.TEMPLATE_LIBRARY_V1, true)
}

export function isMarketplaceV1Enabled(): boolean {
  return toBool(process.env.MARKETPLACE_V1, true)
}

export function isAcquisitionProvidersV1Enabled(): boolean {
  return toBool(process.env.ACQUISITION_PROVIDERS_V1, true)
}
