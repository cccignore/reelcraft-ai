/**
 * DV-005 · 涨跌幅指示器
 *
 * 资产 ID：DV-005-PRICE-CHANGE-STD
 * 模块：M06_DataViz | 难度：L1 | 优先级：P0
 * 用法：展示价格涨跌百分比，支持正负值颜色、方向箭头、背景胶囊
 *
 * 可替换参数（props）：
 *   value        — 目标百分比，正负浮点数，如 5.3 或 -2.1（必填）
 *   decimals     — 小数位数，默认 2
 *   showArrow    — 是否显示方向箭头，默认 true
 *   showBg       — 是否显示背景胶囊，默认 true
 *   showOut      — 是否播放退场动画（75–90f），默认 false
 *   bullColor    — 正值颜色，默认 #26A69A
 *   bearColor    — 负值颜色，默认 #EF5350
 *   neutralColor — 零值颜色，默认 #888888
 *   fontSize     — 字号（px，基于 1920），默认 96
 *   speed        — 整体速度倍率，默认 1.0
 *   opacity      — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'
import { timing, ease } from './tokens'

interface PriceChangeProps extends MotionComponentBaseProps {
  value: number
  decimals?: number
  showArrow?: boolean
  showBg?: boolean
  showOut?: boolean
  bullColor?: string
  bearColor?: string
  neutralColor?: string
  fontSize?: number
}

export function PriceChange({
  value,
  decimals = 2,
  showArrow = true,
  showBg = true,
  showOut = false,
  bullColor = '#26A69A',
  bearColor = '#EF5350',
  neutralColor = '#888888',
  fontSize = 96,
  speed = 1.0,
  opacity = 1,
}: PriceChangeProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const f = frame * speed

  const isPositive = value > 0
  const isNegative = value < 0
  const accentColor = isPositive ? bullColor : isNegative ? bearColor : neutralColor

  // ── 入场：0–15f 淡入 + 上移 ──────────────────────────────────────────
  const enterProgress = interpolate(f, [0, timing.inEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })
  const enterY = interpolate(enterProgress, [0, 1], [16, 0])

  // ── 退场：75–90f 淡出 ─────────────────────────────────────────────────
  const exitOpacity = showOut
    ? interpolate(f, [timing.outStart, timing.total], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1

  // ── 数字滚动：ease-out 从 0 到 |value| ───────────────────────────────
  const numberProgress = interpolate(f, [0, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })
  const currentValue = Math.abs(value) * numberProgress
  const displayText = `${isPositive ? '+' : isNegative ? '-' : ''}${currentValue.toFixed(decimals)}%`

  // ── 箭头弹入 spring ───────────────────────────────────────────────────
  const arrowSpring = spring({
    frame: f,
    fps,
    config: { damping: 18, stiffness: 260, mass: 0.5 },
    durationInFrames: 18,
  })
  const arrowScale = interpolate(arrowSpring, [0, 1], [0, 1])

  // ── 入场时光扫（8–20f，从左到右扫过 pill）────────────────────────────
  const sweepProgress = interpolate(f, [5, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const sweepX = interpolate(sweepProgress, [0, 1], [-30, 130])
  const sweepOpacity = interpolate(sweepProgress, [0, 0.1, 0.7, 1], [0, 0.5, 0.5, 0])

  const arrowSize = fontSize * 0.58
  const hasDirection = isPositive || isNegative

  const ArrowIcon = () => {
    if (!hasDirection) return null
    const w = arrowSize
    const h = arrowSize * 0.7
    const points = isPositive
      ? `${w / 2},0 ${w},${h} 0,${h}`
      : `0,0 ${w},0 ${w / 2},${h}`
    return (
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        style={{
          display: 'block',
          transform: `scale(${arrowScale})`,
          transformOrigin: 'center',
          flexShrink: 0,
          filter: `drop-shadow(0 0 ${fontSize * 0.08}px ${accentColor})`,
        }}
      >
        <polygon points={points} fill={accentColor} />
      </svg>
    )
  }

  const pillPadV = fontSize * 0.18
  const pillPadH = fontSize * 0.38

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          gap: fontSize * 0.14,
          opacity: opacity * enterProgress * exitOpacity,
          transform: `translateY(${enterY}px)`,
          padding: showBg ? `${pillPadV}px ${pillPadH}px` : 0,
          borderRadius: showBg ? fontSize * 0.4 : 0,
          background: showBg ? `linear-gradient(135deg, rgba(6,10,18,0.78), rgba(6,10,18,0.58))` : 'transparent',
          border: showBg ? `1px solid ${accentColor}40` : 'none',
          boxShadow: showBg ? `0 18px 32px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.06)` : 'none',
          overflow: 'hidden',
        }}
      >
        {/* 入场光扫 */}
        {showBg && (
          <div
            style={{
              position: 'absolute',
              top: '-20%',
              left: `${sweepX}%`,
              width: '28%',
              height: '140%',
              background: `linear-gradient(90deg, transparent, ${accentColor}55, transparent)`,
              opacity: sweepOpacity,
              transform: 'skewX(-12deg)',
              pointerEvents: 'none',
            }}
          />
        )}

        {showArrow && hasDirection && <ArrowIcon />}

        <span
          style={{
            fontFamily: '"SF Mono", "Fira Code", monospace',
            fontVariantNumeric: 'tabular-nums',
            fontWeight: 800,
            fontSize,
            lineHeight: 1,
            color: accentColor,
            letterSpacing: '-0.02em',
            textShadow: `0 0 ${fontSize * 0.3}px ${accentColor}88,
                         0 0 ${fontSize * 0.6}px ${accentColor}44`,
          }}
        >
          {displayText}
        </span>
      </div>
    </AbsoluteFill>
  )
}
