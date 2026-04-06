/**
 * GET /api/studio/motion-kits
 *
 * 返回所有场景套件（MotionKit）列表，以及每个套件内的完整资产。
 *
 * Query 参数（可选）：
 *   scene — 按场景筛选，如 ?scene=social
 *
 * 示例：
 *   GET /api/studio/motion-kits
 *   GET /api/studio/motion-kits?scene=social
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAllMotionKits, getKitsByScene, getKitAssets } from '@/lib/motion/store'
import type { MotionScene } from '@/lib/motion/types'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const scene = request.nextUrl.searchParams.get('scene') as MotionScene | null

  const kits = scene ? getKitsByScene(scene) : getAllMotionKits()

  // 为每个套件附加完整资产列表
  const kitsWithAssets = kits.map(kit => ({
    ...kit,
    assets: getKitAssets(kit.id).map(a => ({
      id: a.id,
      name: a.name,
      module: a.module,
      preview: a.preview,
      tags: { complexity: a.tags.complexity, durationSeconds: a.tags.durationSeconds },
    })),
  }))

  return NextResponse.json({ kits: kitsWithAssets, total: kitsWithAssets.length })
}
