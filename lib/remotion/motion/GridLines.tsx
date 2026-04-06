import React from 'react'
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface GridLinesProps extends MotionComponentBaseProps {
  /** 竖线数量 */
  cols?: number
  /** 横线数量 */
  rows?: number
  /** 网格线基础滚动速度（px/frame），0=静止；speed 倍率作用于此值 */
  scrollSpeed?: number
  /** 线条粗细 */
  strokeWidth?: number
}

/**
 * BG-004 · GridLines
 * 科技感网格线背景叠层，支持静止和向下滚动两种模式。
 * 上下边缘渐隐，避免线条硬截断。
 * speed（来自 MotionComponentBaseProps）作为 scrollSpeed 的倍率。
 * 常配合 GradientBackground 叠加使用。
 */
export function GridLines({
  color = '#FFFFFF',
  opacity = 0.12,
  cols = 16,
  rows = 9,
  scrollSpeed = 0.5,
  strokeWidth = 1,
  speed = 1.0,
}: GridLinesProps) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()

  const cellW = width / cols
  const cellH = height / rows
  // speed 作为 scrollSpeed 的倍率
  const offset = (frame * scrollSpeed * speed) % cellH

  const verticals: React.ReactNode[] = []
  for (let i = 0; i <= cols; i++) {
    verticals.push(
      <line key={`v${i}`} x1={i * cellW} y1={0} x2={i * cellW} y2={height}
        stroke={color} strokeWidth={strokeWidth} />
    )
  }

  const horizontals: React.ReactNode[] = []
  for (let i = -1; i <= rows + 1; i++) {
    const y = i * cellH + offset
    horizontals.push(
      <line key={`h${i}`} x1={0} y1={y} x2={width} y2={y}
        stroke={color} strokeWidth={strokeWidth} />
    )
  }

  const maskId = 'grid-edge-mask'
  const gradId = 'grid-fade-grad'

  return (
    <AbsoluteFill style={{ opacity, pointerEvents: 'none' }}>
      <svg width={width} height={height} style={{ display: 'block' }}>
        <defs>
          {/* 上下边缘渐隐渐变 */}
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="white" stopOpacity={0} />
            <stop offset="12%" stopColor="white" stopOpacity={1} />
            <stop offset="88%" stopColor="white" stopOpacity={1} />
            <stop offset="100%" stopColor="white" stopOpacity={0} />
          </linearGradient>
          <mask id={maskId}>
            <rect width={width} height={height} fill={`url(#${gradId})`} />
          </mask>
        </defs>

        <g mask={`url(#${maskId})`}>
          {verticals}
          {horizontals}
        </g>
      </svg>
    </AbsoluteFill>
  )
}
