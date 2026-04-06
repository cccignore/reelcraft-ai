/**
 * OV-001 · 字幕条
 *
 * 资产 ID：OV-001-LOWER-THIRD-STD
 * 模块：M08_Overlay | 难度：L1 | 优先级：P0
 * 用法：人名条、标题条、数据标注，叠加在内容上方
 *
 * 动效序列：
 *   0–8f    左侧色块/线条从上到下绘制
 *   8–20f   背景面板宽度展开
 *   12–25f  主标题从左滑入
 *   18–30f  副标题淡入
 *   20–28f  光扫从左到右扫过背景板
 *   75–90f  整体向左滑出（showOut=true 时生效）
 *
 * 可替换参数（props）：
 *   title        — 主标题文字（必填）
 *   subtitle     — 副标题文字，默认 ''
 *   variant      — 'bar'（色块+文字）| 'line'（细线+文字）| 'minimal'（纯文字），默认 'bar'
 *   position     — 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right'，默认 'bottom-left'
 *   accentColor  — 强调色（色块/线条颜色），默认 #00D4FF
 *   showOut      — 是否播放退场动画（75–90f），默认 false
 *   color        — 文字颜色，默认 #FFFFFF
 *   speed        — 整体速度倍率，默认 1.0
 *   opacity      — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'
import { timing, ease } from './tokens'

type LowerThirdVariant = 'bar' | 'line' | 'minimal'
type LowerThirdPosition = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right'

interface LowerThirdProps extends MotionComponentBaseProps {
  title: string
  subtitle?: string
  variant?: LowerThirdVariant
  position?: LowerThirdPosition
  accentColor?: string
  showOut?: boolean
}

export function LowerThird({
  title,
  subtitle = '',
  variant = 'bar',
  position = 'bottom-left',
  accentColor = '#00D4FF',
  showOut = false,
  color = '#FFFFFF',
  speed = 1.0,
  opacity = 1,
}: LowerThirdProps) {
  const frame = useCurrentFrame()
  const f = frame * speed

  // ── 左侧色块/线条从上到下绘制（0–8f） ───────────────────────────────
  const accentDrawProgress = interpolate(f, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })

  // ── 背景面板宽度展开（8–20f） ────────────────────────────────────────
  const panelProgress = interpolate(f, [8, 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })

  // ── 主标题滑入（12–25f） ─────────────────────────────────────────────
  const titleProgress = interpolate(f, [12, 25], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })
  const titleX = interpolate(titleProgress, [0, 1], [-20, 0])

  // ── 副标题淡入（18–30f） ─────────────────────────────────────────────
  const subtitleProgress = interpolate(f, [18, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })

  // ── 光扫（20–32f） ───────────────────────────────────────────────────
  const sweepProgress = interpolate(f, [20, 32], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const sweepX = interpolate(sweepProgress, [0, 1], [-20, 120])
  const sweepOpacity = interpolate(sweepProgress, [0, 0.1, 0.7, 1], [0, 0.6, 0.6, 0])

  // ── 退场：75–90f 向左滑出 ────────────────────────────────────────────
  const exitProgress = showOut
    ? interpolate(f, [timing.outStart, timing.total], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: ease.exit,
      })
    : 0
  const exitX = interpolate(exitProgress, [0, 1], [0, -32])
  const exitOpacity = interpolate(exitProgress, [0, 1], [1, 0])

  // ── 位置映射 ──────────────────────────────────────────────────────────
  const isBottom = position.startsWith('bottom')
  const isRight = position.endsWith('right')

  const positionStyle: React.CSSProperties = {
    position: 'absolute',
    ...(isBottom ? { bottom: 72 } : { top: 72 }),
    ...(isRight ? { right: 72 } : { left: 72 }),
  }

  const titleFontSize = 38
  const subtitleFontSize = 24

  return (
    <AbsoluteFill style={{ opacity: opacity * exitOpacity, pointerEvents: 'none' }}>
      <div
        style={{
          ...positionStyle,
          transform: `translateX(${exitX}px)`,
          display: 'inline-flex',
          flexDirection: 'row',
          alignItems: 'stretch',
        }}
      >
        {/* bar 변체: 左侧色块从上到下绘制 */}
        {variant === 'bar' && (
          <div
            style={{
              width: 4,
              background: accentColor,
              borderRadius: 2,
              marginRight: 16,
              flexShrink: 0,
              // 从上到下绘制：clip-path 或 scaleY
              transformOrigin: 'top',
              transform: `scaleY(${accentDrawProgress})`,
              boxShadow: `0 0 8px ${accentColor}88, 0 0 16px ${accentColor}44`,
            }}
          />
        )}

        {/* 文字内容区域 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, position: 'relative' }}>

          {/* line 변체: 标题上方细线从左绘制 */}
          {variant === 'line' && (
            <div
              style={{
                height: 1.5,
                width: `${panelProgress * 100}%`,
                background: `linear-gradient(90deg, ${accentColor}, ${accentColor}44)`,
                boxShadow: `0 0 6px ${accentColor}`,
                marginBottom: 6,
              }}
            />
          )}

          {/* 背景暗板 + 光扫（bar / line 变体） */}
          {variant !== 'minimal' && (
            <div
              style={{
                position: 'absolute',
                inset: `-10px -16px`,
                background: 'rgba(0,0,0,0.62)',
                borderRadius: 4,
                overflow: 'hidden',
                // 宽度从左展开
                clipPath: `inset(0 ${(1 - panelProgress) * 100}% 0 0)`,
                backdropFilter: 'blur(2px)',
              }}
            >
              {/* 光扫 */}
              <div
                style={{
                  position: 'absolute',
                  top: '-20%',
                  left: `${sweepX}%`,
                  width: '22%',
                  height: '140%',
                  background: `linear-gradient(90deg, transparent, ${accentColor}40, transparent)`,
                  opacity: sweepOpacity,
                  transform: 'skewX(-10deg)',
                }}
              />
            </div>
          )}

          {/* 主标题 */}
          <div
            style={{
              fontFamily: 'system-ui, -apple-system, sans-serif',
              fontWeight: 700,
              fontSize: titleFontSize,
              color,
              lineHeight: 1.2,
              letterSpacing: '0.02em',
              whiteSpace: 'nowrap',
              position: 'relative',
              transform: `translateX(${titleX}px)`,
              opacity: titleProgress,
              textShadow: `0 1px 12px rgba(0,0,0,0.8)`,
            }}
          >
            {title}
          </div>

          {/* 副标题 */}
          {subtitle && (
            <div
              style={{
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontWeight: 400,
                fontSize: subtitleFontSize,
                color: variant === 'minimal' ? `${color}99` : accentColor,
                letterSpacing: '0.06em',
                whiteSpace: 'nowrap',
                position: 'relative',
                opacity: subtitleProgress * 0.9,
                textShadow: `0 1px 8px rgba(0,0,0,0.8)`,
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  )
}
