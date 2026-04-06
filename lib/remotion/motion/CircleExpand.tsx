/**
 * TR-003 · 圆形扩张-形状转场
 *
 * 资产 ID：TR-003-TRANS-CIRCLE-EXPAND
 * 模块：M03_Transition | 难度：L2 | 优先级：P1
 *
 * 原理：
 *   一个品牌色圆形从指定圆心向外扩张，覆盖全屏后切换到下一场景。
 *   支持"遮入"（expand）和"遮出"（collapse）两种模式。
 *
 * 可替换参数：
 *   color          — 圆形颜色，默认品牌蓝 #00D4FF
 *   originX        — 圆心 X（0–100%），默认 50
 *   originY        — 圆心 Y（0–100%），默认 50
 *   durationFrames — 扩张持续帧数，默认 12（@30fps ≈ 0.4s）
 *   mode           — 'expand'（圆从小到大遮住画面）|'collapse'（从大到小露出内容），默认 'expand'
 *   children       — 圆形之上的内容层（可选）
 *   speed          — 速度倍率，默认 1.0
 *   opacity        — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface CircleExpandProps extends MotionComponentBaseProps {
  children?: React.ReactNode
  originX?: number
  originY?: number
  durationFrames?: number
  mode?: 'expand' | 'collapse'
}

export function CircleExpand({
  color = '#FFFFFF',
  originX = 50,
  originY = 50,
  durationFrames = 12,
  mode = 'expand',
  children,
  speed = 1.0,
  opacity = 1,
}: CircleExpandProps) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()

  const rawProgress = interpolate(frame * speed, [0, durationFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ease-in-out
  const progress = rawProgress < 0.5
    ? 2 * rawProgress * rawProgress
    : 1 - Math.pow(-2 * rawProgress + 2, 2) / 2

  // 圆形必须能覆盖整个画面
  // 最远角距离 = 从圆心到最远角的距离
  const ox = (originX / 100) * width
  const oy = (originY / 100) * height
  const cornerDistances = [
    Math.hypot(ox, oy),
    Math.hypot(width - ox, oy),
    Math.hypot(ox, height - oy),
    Math.hypot(width - ox, height - oy),
  ]
  const maxRadius = Math.max(...cornerDistances)

  const currentRadius = mode === 'expand'
    ? interpolate(progress, [0, 1], [0, maxRadius * 1.05])
    : interpolate(progress, [0, 1], [maxRadius * 1.05, 0])

  return (
    <AbsoluteFill style={{ opacity, overflow: 'hidden' }}>
      {children && <AbsoluteFill>{children}</AbsoluteFill>}

      {/* SVG 圆形遮罩 */}
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          style={{ position: 'absolute', inset: 0 }}
        >
          <circle
            cx={ox}
            cy={oy}
            r={currentRadius}
            fill={color}
          />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
