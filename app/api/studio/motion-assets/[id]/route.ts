/**
 * GET /api/studio/motion-assets/[id]
 *
 * 单个动效资产详情，返回完整 MotionAsset（含 params/dod/formats）。
 *
 * 示例：
 *   GET /api/studio/motion-assets/ML-001-LOGO-REVEAL-MINIMAL
 *   GET /api/studio/motion-assets/BG-001-GRADIENT-FLOW-STD
 */

import { NextRequest, NextResponse } from 'next/server'
import { getMotionAssetById } from '@/lib/motion/store'

export const runtime = 'nodejs'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const asset = getMotionAssetById(id)

  if (!asset) {
    return NextResponse.json({ error: '资产不存在' }, { status: 404 })
  }

  return NextResponse.json({ asset })
}
