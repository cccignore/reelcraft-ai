/**
 * MM-004 · 聚光灯叠层
 *
 * 资产 ID：MM-004-MICRO-SPOTLIGHT
 * 模块：M09_MicroMotion | 难度：L1 | 优先级：P1
 * 用法：中央高亮、四周压暗，突出主体。支持静止、呼吸循环、缓慢漂移三种模式。
 *
 * 可替换参数：
 *   radius      — 聚光灯半径（占画面宽度的比例，0–1），默认 0.35
 *   posX        — 中心 X（%），默认 50
 *   posY        — 中心 Y（%），默认 50
 *   intensity   — 外围黑暗程度（0=无，1=全黑），默认 0.85
 *   mode        — 'static' | 'breathe' | 'drift'，默认 'static'
 *   amplitude   — 呼吸/漂移幅度，默认 0.05
 *   edgeGlow    — 是否在 spotlight 边缘显示发光描边，默认 true
 *   color       — spotlight 颜色（影响边缘光），默认 #FFFFFF
 *   speed       — 速度倍率，默认 1.0
 *   opacity     — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface SpotlightProps extends MotionComponentBaseProps {
  radius?: number
  posX?: number
  posY?: number
  intensity?: number
  mode?: 'static' | 'breathe' | 'drift'
  amplitude?: number
  edgeGlow?: boolean
}

export function Spotlight({
  color = '#FFFFFF',
  radius = 0.35,
  posX = 50,
  posY = 50,
  intensity = 0.85,
  mode = 'static',
  amplitude = 0.05,
  edgeGlow = true,
  speed = 1.0,
  opacity = 1,
}: SpotlightProps) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()
  const t = frame * speed

  // 入场淡入（0–12f）
  const fadeIn = interpolate(t, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  let rFrac = radius
  let cxPct = posX
  let cyPct = posY

  if (mode === 'breathe') {
    rFrac = radius + Math.sin(t * 0.06) * amplitude
  } else if (mode === 'drift') {
    cxPct = posX + Math.sin(t * 0.02) * amplitude * 100
    cyPct = posY + Math.cos(t * 0.015) * amplitude * 100
  }

  const cxPx = (cxPct / 100) * width
  const cyPx = (cyPct / 100) * height
  const rPx = rFrac * width
  // 边缘光环半径略大于 spotlight
  const edgeRPx = rPx * 1.02

  const gradId = `spotlight_grad_${mode}`
  const edgeGradId = `spotlight_edge_${mode}`

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity: opacity * fadeIn }}>
      <svg width={width} height={height} style={{ display: 'block' }}>
        <defs>
          {/* 主遮罩渐变 */}
          <radialGradient id={gradId} cx={cxPx} cy={cyPx} r={rPx} gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={color} stopOpacity={0} />
            <stop offset="55%" stopColor="#000000" stopOpacity={0} />
            <stop offset="85%" stopColor="#000000" stopOpacity={intensity * 0.6} />
            <stop offset="100%" stopColor="#000000" stopOpacity={intensity} />
          </radialGradient>

          {/* 边缘发光环渐变 */}
          {edgeGlow && (
            <radialGradient id={edgeGradId} cx={cxPx} cy={cyPx} r={edgeRPx} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={color} stopOpacity={0} />
              <stop offset="88%" stopColor={color} stopOpacity={0} />
              <stop offset="94%" stopColor={color} stopOpacity={0.18} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </radialGradient>
          )}
        </defs>

        {/* 压暗遮罩 */}
        <rect x={0} y={0} width={width} height={height} fill={`url(#${gradId})`} />

        {/* 边缘光环 */}
        {edgeGlow && (
          <rect x={0} y={0} width={width} height={height} fill={`url(#${edgeGradId})`} />
        )}
      </svg>
    </AbsoluteFill>
  )
}
