/**
 * 旧关键帧 → 新图层结构迁移工具
 *
 * 调用时机：读取项目时 runtime 迁移，无需数据库 migration
 * 设计原则：幂等（已有 layers 的关键帧直接返回）
 */

import { StudioKeyframe, StudioLayer, LayerContent, ElementAnimation } from './types'

function makeLayer(
  kfId: string,
  type: StudioLayer['type'],
  order: number,
  content: LayerContent,
  overrides?: Partial<StudioLayer>
): StudioLayer {
  const defaults: Record<string, { x: number; y: number; width: number; height: number }> = {
    background: { x: 0, y: 0, width: 100, height: 100 },
    image:      { x: 0, y: 0, width: 100, height: 100 },
    video:      { x: 0, y: 0, width: 100, height: 100 },
    text:       { x: 5, y: 75, width: 90, height: 20 },
    shape:      { x: 10, y: 10, width: 80, height: 80 },
    overlay:    { x: 0, y: 0, width: 100, height: 100 },
  }
  const pos = defaults[type] ?? defaults.overlay

  return {
    // 确定性 ID：同一关键帧每次迁移生成相同 ID，避免每次渲染生成新 ID 导致 React 不断重挂节点
    id: `migrated-${kfId}-${type}-${order}`,
    type,
    order,
    visible: true,
    locked: false,
    ...pos,
    content,
    ...overrides,
  }
}

/**
 * 将旧版关键帧迁移为带 layers 字段的新版
 * 如果关键帧已有 layers（长度 > 0），直接返回
 */
export function migrateKeyframeToLayers(kf: StudioKeyframe): StudioKeyframe {
  if (kf.layers && kf.layers.length > 0) return kf

  const layers: StudioLayer[] = []
  let order = 0

  // ── 1. 背景媒体（视频 > 图片 > 背景动效/纯色） ────────────────────
  if (kf.videoSrc) {
    layers.push(makeLayer(kf.id, 'video', order++, {
      type: 'video',
      src: kf.videoSrc,
      generationMode: kf.videoGenerationMode === 'fallback' ? undefined : kf.videoGenerationMode,
    }))
  } else if (kf.imageSrc) {
    layers.push(makeLayer(kf.id, 'image', order++, {
      type: 'image',
      src: kf.imageSrc,
      prompt: kf.imagePrompt,
    }))
  } else {
    layers.push(makeLayer(kf.id, 'background', order++, {
      type: 'background',
      motionAssetId: kf.motionEffects?.background?.assetId,
      params: kf.motionEffects?.background?.params,
    }))
  }

  // ── 2. 背景动效（有图片/视频时，背景动效单独作为叠层） ────────────
  if ((kf.videoSrc || kf.imageSrc) && kf.motionEffects?.background) {
    layers.push(makeLayer(kf.id, 'overlay', order++, {
      type: 'overlay',
      assetId: kf.motionEffects.background.assetId,
      params: kf.motionEffects.background.params,
    }, { name: '背景动效' }))
  }

  // ── 3. 叠层动效 ────────────────────────────────────────────────────
  const overlayList = Array.isArray(kf.motionEffects?.overlay)
    ? kf.motionEffects!.overlay
    : kf.motionEffects?.overlay
      ? [kf.motionEffects.overlay as { assetId: string; params?: Record<string, unknown> }]
      : []

  for (const ov of overlayList) {
    const isDataviz = ov.assetId.startsWith('DV-')
    const layerType = isDataviz ? 'dataviz' : 'effect'
    layers.push(makeLayer(kf.id, layerType, order++, {
      type: layerType,
      assetId: ov.assetId,
      params: ov.params,
    }))
  }

  // ── 4. 主文字图层 ──────────────────────────────────────────────────
  if (kf.text) {
    const textAnimation: ElementAnimation | undefined = kf.motionEffects?.textEffect
      ? { in: { assetId: kf.motionEffects.textEffect.assetId, params: kf.motionEffects.textEffect.params } }
      : undefined

    layers.push(makeLayer(kf.id, 'text', order++, {
      type: 'text',
      text: kf.text,
      fontSize: 48,
      color: '#ffffff',
      textAlign: 'left',
    }, { animation: textAnimation, name: '字幕文字' }))
  }

  return { ...kf, layers }
}

/**
 * 将项目中所有旧关键帧迁移为新图层结构
 */
export function migrateProjectKeyframes(keyframes: StudioKeyframe[]): StudioKeyframe[] {
  return keyframes.map(migrateKeyframeToLayers)
}
