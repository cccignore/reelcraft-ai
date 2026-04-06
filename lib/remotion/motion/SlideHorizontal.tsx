/**
 * TR-002 · 滑动推移转场-水平
 *
 * 资产 ID：TR-002-TRANS-SLIDE-HORIZONTAL
 * 模块：M03_Transition | 难度：L1 | 优先级：P1
 *
 * 用法：
 *   将 outgoingChildren 和 incomingChildren 同时传入。
 *   outgoing 向左/右滑出，incoming 从反方向滑入。
 *   放在两个 <Series.Sequence> 之间的过渡窗口内。
 *
 *   也可单独使用（只传 incomingChildren），做"推入"效果。
 *
 * 可替换参数：
 *   direction      — 'left'|'right'，incoming 从哪个方向进入，默认 'left'
 *   durationFrames — 转场持续帧数，默认 15（@30fps ≈ 0.5s）
 *   outgoing       — 被推出的内容（React children）
 *   incoming       — 被推入的内容（React children）
 *   speed          — 速度倍率，默认 1.0
 *   opacity        — 整体透明度，默认 1.0
 *   easing         — 'linear'|'ease-out'|'ease-in-out'，默认 'ease-in-out'
 */

import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

type SlideDirection = 'left' | 'right'

interface SlideHorizontalProps extends MotionComponentBaseProps {
  outgoing?: React.ReactNode
  incoming?: React.ReactNode
  direction?: SlideDirection
  durationFrames?: number
  easing?: 'linear' | 'ease-out' | 'ease-in-out'
}

function ease(t: number, mode: 'linear' | 'ease-out' | 'ease-in-out'): number {
  if (mode === 'linear') return t
  if (mode === 'ease-out') return 1 - Math.pow(1 - t, 2)
  // ease-in-out
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
}

export function SlideHorizontal({
  outgoing,
  incoming,
  direction = 'left',
  durationFrames = 15,
  easing = 'ease-in-out',
  speed = 1.0,
  opacity = 1,
}: SlideHorizontalProps) {
  const frame = useCurrentFrame()
  const { width } = useVideoConfig()

  const rawProgress = interpolate(frame * speed, [0, durationFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const progress = ease(rawProgress, easing)

  // outgoing 向 direction 方向推出（left → 向左，right → 向右）
  const outX = direction === 'left'
    ? interpolate(progress, [0, 1], [0, -width])
    : interpolate(progress, [0, 1], [0, width])

  // incoming 从反方向推入
  const inX = direction === 'left'
    ? interpolate(progress, [0, 1], [width, 0])
    : interpolate(progress, [0, 1], [-width, 0])

  return (
    <AbsoluteFill style={{ opacity, overflow: 'hidden' }}>
      {outgoing && (
        <AbsoluteFill style={{ transform: `translateX(${outX}px)` }}>
          {outgoing}
        </AbsoluteFill>
      )}
      {incoming && (
        <AbsoluteFill style={{ transform: `translateX(${inX}px)` }}>
          {incoming}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  )
}
