import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import {
  getDefaultAcquisitionProviderName,
  isAcquisitionProvidersEnabled,
  listRegisteredAcquisitionProviders,
} from '@/lib/acquisition-provider'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })

  if (!isAcquisitionProvidersEnabled()) {
    return NextResponse.json(
      {
        enabled: false,
        message: 'acquisitionProvidersV1 未启用',
      },
      { status: 200 }
    )
  }

  return NextResponse.json({
    enabled: true,
    activeProvider: getDefaultAcquisitionProviderName(),
    providers: listRegisteredAcquisitionProviders(),
  })
}
