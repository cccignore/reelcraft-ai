/**
 * MM-006 · 放射速度线
 *
 * 资产 ID：MM-006-SPEED-LINES
 * 模块：M09_MicroMotion | 难度：L2 | 优先级：P1
 * 用法：SVG 放射线从中心向外发散，漫画感冲击速度线叠加
 *
 * 可替换参数：
 *   color       — 线条颜色，默认 #FFFFFF
 *   lineCount   — 线条数量，默认 24
 *   opacity     — 最大透明度，默认 0.6
 *   posX        — 发散中心 X（0–100%），默认 50
 *   posY        — 发散中心 Y（0–100%），默认 50
 *   speed       — 动画速度倍率，默认 1.0
 *   pulsing     — 是否有脉冲节奏感，默认 true
 */

import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface SpeedLinesProps extends MotionComponentBaseProps {
  lineCount?: number
  posX?: number
  posY?: number
  pulsing?: boolean
}

export function SpeedLines({
  color = '#FFFFFF',
  lineCount = 24,
  opacity = 0.6,
  posX = 50,
  posY = 50,
  speed = 1.0,
  pulsing = true,
}: SpeedLinesProps) {
  const frame = useCurrentFrame()

  const t = (frame * speed) / 30 // 0→1 per 1s

  // 脉冲强度：用 sine 驱动进出
  const pulse = pulsing
    ? interpolate(Math.sin(2 * Math.PI * t * 0.5), [-1, 1], [0.3, 1.0])
    : 1.0

  // 线条从中心延伸的进度（0→1），用于入场动画
  const enterProgress = interpolate(frame, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const lines = Array.from({ length: lineCount }, (_, i) => {
    const angleDeg = (360 / lineCount) * i
    const angleRad = (angleDeg * Math.PI) / 180

    // 每条线的偏移相位，造成不均匀感
    const phase = (i / lineCount) * Math.PI * 2
    const lengthVariation = 0.6 + 0.4 * Math.abs(Math.sin(phase + t * 1.3))

    // 线条从中心到边缘，长度随相位变化
    const innerRadius = 5 + 8 * Math.abs(Math.sin(phase + t * 0.7))
    const outerRadius = (80 + 40 * lengthVariation) * enterProgress

    const x1 = posX + innerRadius * Math.cos(angleRad)
    const y1 = posY + innerRadius * Math.sin(angleRad)
    const x2 = posX + outerRadius * Math.cos(angleRad)
    const y2 = posY + outerRadius * Math.sin(angleRad)

    // 线条宽度也随位置变化
    const strokeWidth = 0.5 + 1.5 * Math.abs(Math.sin(phase * 1.7))
    const lineOpacity = (0.5 + 0.5 * Math.abs(Math.sin(phase + t * 2))) * pulse

    return { x1, y1, x2, y2, strokeWidth, lineOpacity }
  })

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity }}>
      <svg
        viewBox="0 0 100 100"
        style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}
        preserveAspectRatio="xMidYMid slice"
      >
        {lines.map((line, i) => (
          <line
            key={i}
            x1={`${line.x1}%`}
            y1={`${line.y1}%`}
            x2={`${line.x2}%`}
            y2={`${line.y2}%`}
            stroke={color}
            strokeWidth={line.strokeWidth}
            strokeOpacity={line.lineOpacity}
            strokeLinecap="round"
          />
        ))}
      </svg>
    </AbsoluteFill>
  )
}
