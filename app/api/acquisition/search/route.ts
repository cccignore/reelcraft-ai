import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import {
  AcquisitionProviderError,
  AcquisitionSearchOptions,
  AcquisitionProviderName,
  getAcquisitionProvider,
  isAcquisitionProvidersEnabled,
} from '@/lib/acquisition-provider'
import { readJsonBody } from '@/lib/api/read-json-body'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })

  if (!isAcquisitionProvidersEnabled()) {
    return NextResponse.json({ error: 'acquisitionProvidersV1 未启用' }, { status: 403 })
  }

  const parsedBody = await readJsonBody(request)
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400 })
  }
  const body = parsedBody.data
  const query = typeof body?.query === 'string' ? body.query.trim() : ''
  const providerName =
    typeof body?.provider === 'string' ? (body.provider.trim().toLowerCase() as AcquisitionProviderName) : undefined
  const timeWindow =
    body?.timeWindow === '24h' || body?.timeWindow === '7d' || body?.timeWindow === '30d' || body?.timeWindow === 'custom'
      ? (body.timeWindow as AcquisitionSearchOptions['timeWindow'])
      : undefined

  if (!query) {
    return NextResponse.json({ error: 'query 不能为空' }, { status: 400 })
  }

  try {
    const provider = getAcquisitionProvider(providerName)
    const items = await provider.search(query, {
      limit: typeof body?.limit === 'number' ? body.limit : undefined,
      timeWindow,
      language: typeof body?.language === 'string' ? body.language : undefined,
    })

    return NextResponse.json({
      provider: provider.name,
      query,
      count: items.length,
      items,
    })
  } catch (error) {
    if (error instanceof AcquisitionProviderError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          provider: error.provider,
          details: error.details,
        },
        { status: error.status || 502 }
      )
    }

    console.error('[api/acquisition/search] failed:', error)
    return NextResponse.json({ error: '搜索失败' }, { status: 500 })
  }
}
