/**
 * GET /api/studio/motion-assets
 *
 * 动效库资产列表接口。
 * 支持多维筛选，返回精简 MotionAssetSummary 列表（不含完整 params/dod）。
 *
 * Query 参数（均可选，多值用逗号分隔）：
 *   module     — 模块代码，如 M01_Logo
 *   style      — 风格标签，如 tech,minimal
 *   scene      — 场景标签，如 social,product
 *   complexity — L1/L2/L3
 *   priority   — P0/P1/P2
 *   isLoop     — true/false
 *   keyword    — 关键词搜索（匹配 id/name/description）
 *   detail     — 传 '1' 时返回完整 MotionAsset（含 params/dod），默认只返回 summary
 *
 * 示例：
 *   GET /api/studio/motion-assets?scene=social&style=energetic&priority=P0
 *   GET /api/studio/motion-assets?keyword=Logo&detail=1
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  filterMotionAssets,
  getMotionAssetSummaries,
  getAllMotionAssets,
  getAllMotionKits,
} from '@/lib/motion/store'
import type { MotionModule, MotionStyle, MotionScene, MotionComplexity, MotionPriority } from '@/lib/motion/types'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl

  const module = searchParams.get('module') as MotionModule | null
  const styleParam = searchParams.get('style')
  const sceneParam = searchParams.get('scene')
  const complexity = searchParams.get('complexity') as MotionComplexity | null
  const priority = searchParams.get('priority') as MotionPriority | null
  const isLoopParam = searchParams.get('isLoop')
  const keyword = searchParams.get('keyword')
  const detail = searchParams.get('detail') === '1'

  const style = styleParam ? (styleParam.split(',') as MotionStyle[]) : undefined
  const scene = sceneParam ? (sceneParam.split(',') as MotionScene[]) : undefined
  const isLoop =
    isLoopParam === 'true' ? true : isLoopParam === 'false' ? false : undefined

  const hasFilter = module || style || scene || complexity || priority || isLoop !== undefined || keyword

  const assets = hasFilter
    ? filterMotionAssets({ module: module ?? undefined, style, scene, complexity: complexity ?? undefined, priority: priority ?? undefined, isLoop, keyword: keyword ?? undefined })
    : detail
      ? getAllMotionAssets()
      : null

  const result = detail
    ? (assets ?? getAllMotionAssets())
    : (assets
        ? assets.map(a => ({
            id: a.id,
            name: a.name,
            description: a.description,
            module: a.module,
            preview: a.preview,
            tags: {
              style: a.tags.style,
              scene: a.tags.scene,
              complexity: a.tags.complexity,
              priority: a.tags.priority,
              durationClass: a.tags.durationClass,
              isLoop: a.tags.isLoop,
              durationSeconds: a.tags.durationSeconds,
            },
          }))
        : getMotionAssetSummaries())

  return NextResponse.json({
    assets: result,
    total: result.length,
  })
}
