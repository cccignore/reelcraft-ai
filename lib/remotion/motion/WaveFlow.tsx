import React from 'react'
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface WaveFlowProps extends MotionComponentBaseProps {
  /** 波浪颜色数组，多条波浪各自颜色 */
  colors?: string[]
  /** 波浪振幅（px） */
  amplitude?: number
  /** 水平方向周期数 */
  frequency?: number
  /** 描边宽度 */
  strokeWidth?: number
}

/**
 * BG-005 · WaveFlow
 * 多层正弦波流动背景，营造科技/音频波形感。
 * 每条波浪带渐变填充区域，增强体积感和层次感。
 * speed 为速度倍率（1.0=标准），内部基础速度 BASE_SPEED=0.04。
 */

const BASE_SPEED = 0.04

export function WaveFlow({
  colors = ['#FFFFFF', '#AAAAAA', '#555555'],
  amplitude = 60,
  frequency = 2,
  speed = 1.0,
  strokeWidth = 2,
  opacity = 0.6,
}: WaveFlowProps) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()

  const phaseSpeed = BASE_SPEED * speed
  const steps = 200
  const dx = width / steps

  function buildPoints(phaseOffset: number, yCenter: number, amp: number) {
    const pts: Array<{ x: number; y: number }> = []
    for (let i = 0; i <= steps; i++) {
      const x = i * dx
      const phase = (i / steps) * Math.PI * 2 * frequency - frame * phaseSpeed + phaseOffset
      const y = yCenter + Math.sin(phase) * amp
      pts.push({ x, y })
    }
    return pts
  }

  function pointsToStroke(pts: Array<{ x: number; y: number }>): string {
    return pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ')
  }

  function pointsToFill(pts: Array<{ x: number; y: number }>): string {
    const stroke = pointsToStroke(pts)
    // 向下延伸到画面底部，形成封闭区域
    return `${stroke} L${width},${height} L0,${height} Z`
  }

  return (
    <AbsoluteFill style={{ opacity, pointerEvents: 'none' }}>
      <svg width={width} height={height} style={{ display: 'block' }}>
        <defs>
          {colors.map((color, i) => (
            <linearGradient
              key={i}
              id={`wave-fill-${i}`}
              x1="0" y1="0" x2="0" y2="1"
            >
              <stop offset="0%" stopColor={color} stopOpacity={0.35 - i * 0.08} />
              <stop offset="60%" stopColor={color} stopOpacity={0.08} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>

        {colors.map((color, i) => {
          const yCenter = height * (0.35 + i * 0.15)
          const amp = amplitude * (1 - i * 0.2)
          const phaseOffset = (i * Math.PI * 2) / colors.length
          const pts = buildPoints(phaseOffset, yCenter, amp)
          const strokeOpacity = 1 - i * 0.2

          return (
            <React.Fragment key={i}>
              {/* 渐变填充区域（波形下方） */}
              <path
                d={pointsToFill(pts)}
                fill={`url(#wave-fill-${i})`}
              />
              {/* 描边线条 */}
              <path
                d={pointsToStroke(pts)}
                stroke={color}
                strokeWidth={strokeWidth}
                fill="none"
                strokeLinecap="round"
                opacity={strokeOpacity}
              />
            </React.Fragment>
          )
        })}
      </svg>
    </AbsoluteFill>
  )
}
