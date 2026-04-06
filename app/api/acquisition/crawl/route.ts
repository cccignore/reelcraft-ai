import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import {
  AcquisitionProviderError,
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
  const url = typeof body?.url === 'string' ? body.url.trim() : ''
  const providerName =
    typeof body?.provider === 'string' ? (body.provider.trim().toLowerCase() as AcquisitionProviderName) : undefined

  if (!url) {
    return NextResponse.json({ error: 'url 不能为空' }, { status: 400 })
  }

  try {
    const provider = getAcquisitionProvider(providerName)
    const items = await provider.crawl(url, {
      limit: typeof body?.limit === 'number' ? body.limit : undefined,
      maxDepth: typeof body?.maxDepth === 'number' ? body.maxDepth : undefined,
      includePaths: Array.isArray(body?.includePaths) ? body.includePaths.filter((v: unknown) => typeof v === 'string') : undefined,
      excludePaths: Array.isArray(body?.excludePaths) ? body.excludePaths.filter((v: unknown) => typeof v === 'string') : undefined,
    })

    return NextResponse.json({
      provider: provider.name,
      url,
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

    console.error('[api/acquisition/crawl] failed:', error)
    return NextResponse.json({ error: '抓取失败' }, { status: 500 })
  }
}
