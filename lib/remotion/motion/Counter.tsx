/**
 * MT-003 · 数字计数器-增长动效
 *
 * 资产 ID：MT-003-NUM-COUNTER-ROLL
 * 模块：M02_Text | 难度：L1 | 优先级：P1
 * 用法：数据可视化、增长展示、产品数据露出
 *
 * 可替换参数：
 *   from         — 起始数值，默认 0
 *   to           — 目标数值，必填
 *   durationFrames — 动效持续帧数，默认 60（@30fps = 2s）
 *   decimals     — 小数位数，默认 0
 *   prefix       — 前缀文字，如 '$' '¥'，默认 ''
 *   suffix       — 后缀文字，如 '%' 'K' '+'，默认 ''
 *   separator    — 千位分隔符，默认 ','，传 '' 禁用
 *   color        — 数字颜色，默认 #FFFFFF
 *   fontSize     — 字号（px，基于 1920），默认 120
 *   fontFamily   — 字体，默认等宽字体
 *   fontWeight   — 字重，默认 700
 *   labelText    — 数字上方或下方的说明文字，默认 ''
 *   labelPosition— 标签位置 'above'|'below'，默认 'below'
 *   easing       — 缓动方式 'linear'|'ease-out'|'ease-in-out'，默认 'ease-out'
 *   speed        — 整体速度倍率，默认 1.0
 *   opacity      — 整体透明度，默认 1.0
 *   align        — 对齐 'left'|'center'|'right'，默认 'center'
 */

import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

type EasingMode = 'linear' | 'ease-out' | 'ease-in-out'

interface CounterProps extends MotionComponentBaseProps {
  to: number
  from?: number
  durationFrames?: number
  decimals?: number
  prefix?: string
  suffix?: string
  separator?: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: string | number
  labelText?: string
  labelPosition?: 'above' | 'below'
  easing?: EasingMode
  align?: 'left' | 'center' | 'right'
  verticalPosition?: 'center' | 'bottom'
  bottomOffset?: number
}

function applyEasing(t: number, mode: EasingMode): number {
  switch (mode) {
    case 'linear':
      return t
    case 'ease-out':
      return 1 - Math.pow(1 - t, 3)
    case 'ease-in-out':
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
    default:
      return t
  }
}

function formatNumber(value: number, decimals: number, separator: string): string {
  const fixed = value.toFixed(decimals)
  if (!separator) return fixed

  const [intPart, decPart] = fixed.split('.')
  const withSep = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator)
  return decPart !== undefined ? `${withSep}.${decPart}` : withSep
}

export function Counter({
  to,
  from = 0,
  durationFrames = 60,
  decimals = 0,
  prefix = '',
  suffix = '',
  separator = ',',
  color = '#FFFFFF',
  fontSize = 120,
  fontFamily = '"SF Mono", "Fira Code", monospace',
  fontWeight = 700,
  labelText = '',
  labelPosition = 'below',
  easing = 'ease-out',
  speed = 1.0,
  opacity = 1,
  align = 'center',
  verticalPosition = 'center',
  bottomOffset = 96,
}: CounterProps) {
  const frame = useCurrentFrame()

  const adjustedFrame = frame * speed

  // 进度 0→1
  const rawProgress = interpolate(adjustedFrame, [0, durationFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const easedProgress = applyEasing(rawProgress, easing)
  const currentValue = from + (to - from) * easedProgress

  // 数字整体透明度（前8帧淡入）
  const fadeIn = interpolate(adjustedFrame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const textAlign = align === 'center' ? 'center' : align === 'right' ? 'right' : 'left'
  const justifyContent = align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start'

  const label = labelText ? (
    <p
      style={{
        color,
        fontSize: fontSize * 0.28,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontWeight: 400,
        letterSpacing: '0.15em',
        textTransform: 'uppercase',
        margin: 0,
        opacity: 0.65,
        textAlign,
      }}
    >
      {labelText}
    </p>
  ) : null

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: justifyContent,
        justifyContent: verticalPosition === 'bottom' ? 'flex-end' : 'center',
        paddingLeft: 80,
        paddingRight: 80,
        paddingBottom: verticalPosition === 'bottom' ? bottomOffset : 0,
        opacity: opacity * fadeIn,
        gap: 12,
      }}
    >
      {labelPosition === 'above' && label}

      <p
        style={{
          color,
          fontSize,
          fontFamily,
          fontWeight,
          lineHeight: 1,
          margin: 0,
          textAlign,
          // 等宽显示，避免数字变化时布局跳动
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {prefix}
        {formatNumber(currentValue, decimals, separator)}
        {suffix}
      </p>

      {labelPosition === 'below' && label}
    </AbsoluteFill>
  )
}
