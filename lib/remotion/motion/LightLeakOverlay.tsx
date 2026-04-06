/**
 * TR-005 · 光漏过渡叠层
 *
 * 资产 ID：TR-005-LIGHT-LEAK-OVERLAY
 * 模块：M03_Transition | 难度：L1 | 优先级：P0
 * 用法：放入 TransitionSeries.Overlay，在两个场景切点产生电影级光漏效果
 *
 * 依赖：@remotion/light-leaks, @remotion/transitions
 *
 * 使用方式（在调用端）：
 * ```tsx
 * import { TransitionSeries } from '@remotion/transitions'
 * import { LightLeakOverlay } from '@/lib/remotion/motion'
 *
 * <TransitionSeries>
 *   <TransitionSeries.Sequence durationInFrames={60}>
 *     <SceneA />
 *   </TransitionSeries.Sequence>
 *   <TransitionSeries.Overlay durationInFrames={30}>
 *     <LightLeakOverlay seed={3} hueShift={240} />
 *   </TransitionSeries.Overlay>
 *   <TransitionSeries.Sequence durationInFrames={60}>
 *     <SceneB />
 *   </TransitionSeries.Sequence>
 * </TransitionSeries>
 * ```
 *
 * 可替换参数：
 *   seed      — 光漏形态种子，不同数字产生不同形状，默认 0
 *   hueShift  — 色调偏移（0=暖黄橙，120=绿，240=蓝），默认 220（冷蓝）
 *   opacity   — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill } from 'remotion'
import { LightLeak } from '@remotion/light-leaks'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface LightLeakOverlayProps extends MotionComponentBaseProps {
  seed?: number
  hueShift?: number
}

export function LightLeakOverlay({
  seed = 0,
  hueShift = 220,
  opacity = 1,
}: LightLeakOverlayProps) {
  return (
    <AbsoluteFill style={{ opacity, pointerEvents: 'none' }}>
      <LightLeak seed={seed} hueShift={hueShift} />
    </AbsoluteFill>
  )
}
