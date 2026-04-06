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
  const providerName =
    typeof body?.provider === 'string' ? (body.provider.trim().toLowerCase() as AcquisitionProviderName) : undefined
  const url = typeof body?.url === 'string' ? body.url.trim() : undefined
  const html = typeof body?.html === 'string' ? body.html : undefined

  if (!url && !html) {
    return NextResponse.json({ error: 'url 或 html 至少提供一个' }, { status: 400 })
  }

  try {
    const provider = getAcquisitionProvider(providerName)
    const item = await provider.extract(
      { url, html },
      {
        prompt: typeof body?.prompt === 'string' ? body.prompt : undefined,
        schema:
          typeof body?.schema === 'object' && body.schema
            ? (body.schema as Record<string, unknown>)
            : undefined,
      }
    )

    return NextResponse.json({
      provider: provider.name,
      item,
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

    console.error('[api/acquisition/extract] failed:', error)
    return NextResponse.json({ error: '抽取失败' }, { status: 500 })
  }
}
