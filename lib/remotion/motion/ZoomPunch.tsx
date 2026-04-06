/**
 * MT-008 · 爆破缩放冲击入场
 *
 * 资产 ID：MT-008-TEXT-ZOOM-PUNCH
 * 模块：M02_Text | 难度：L1 | 优先级：P1
 * 用法：整段文字从超大缩放冲击入场，带 spring overshoot 弹性
 *
 * 可替换参数：
 *   text        — 标题文字
 *   color       — 文字颜色，默认 #FFFFFF
 *   fontSize    — 字号（px），默认 80
 *   fontWeight  — 字重，默认 900
 *   startScale  — 起始缩放比，默认 3.5
 *   damping     — 弹性阻尼（越小越弹），默认 14
 *   impactFlash — 是否在落点帧触发冲击白闪，默认 true
 */

import React from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface ZoomPunchProps extends MotionComponentBaseProps {
  text: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: string | number
  startScale?: number
  damping?: number
  impactFlash?: boolean
  verticalPosition?: 'center' | 'bottom'
  bottomOffset?: number
}

export function ZoomPunch({
  text,
  color = '#FFFFFF',
  fontSize = 80,
  fontFamily = 'system-ui, -apple-system, sans-serif',
  fontWeight = 900,
  startScale = 3.5,
  damping = 14,
  impactFlash = true,
  speed = 1.0,
  opacity = 1,
  verticalPosition = 'center',
  bottomOffset = 96,
}: ZoomPunchProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const f = frame * speed

  const progress = spring({
    frame: f,
    fps,
    config: { damping, stiffness: 200, mass: 1.0 },
  })

  const scale = interpolate(progress, [0, 1], [startScale, 1])

  // 初始径向模糊：scale 越大 blur 越强
  const blurAmount = interpolate(scale, [1, startScale], [0, fontSize * 0.08], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const textOpacity = interpolate(f, [0, 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // 冲击白闪：落点帧（约 f=10–14）触发，快速亮起再消散
  const impactFlashOpacity = impactFlash
    ? interpolate(f, [10, 12, 18], [0, 0.55, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0

  // 文字发光随 scale 增强，落地后保留基础 glow
  const glowRadius = interpolate(scale, [1, startScale], [fontSize * 0.2, fontSize * 0.6], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: verticalPosition === 'bottom' ? 'flex-end' : 'center',
        justifyContent: 'center',
        paddingLeft: 80,
        paddingRight: 80,
        paddingBottom: verticalPosition === 'bottom' ? bottomOffset : 0,
        opacity: opacity * textOpacity,
      }}
    >
      <p
        style={{
          color,
          fontSize,
          fontFamily,
          fontWeight,
          lineHeight: 1.2,
          textAlign: 'center',
          margin: 0,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          letterSpacing: '0.02em',
          filter: blurAmount > 0.5 ? `blur(${blurAmount.toFixed(1)}px)` : undefined,
          textShadow: `
            0 0 ${glowRadius * 0.5}px rgba(255,255,255,0.9),
            0 0 ${glowRadius}px rgba(255,255,255,0.4),
            0 0 ${glowRadius * 2}px rgba(255,255,255,0.15)
          `,
        }}
      >
        {text}
      </p>

      {/* 冲击白闪叠层 */}
      {impactFlashOpacity > 0 && (
        <AbsoluteFill
          style={{
            background: 'radial-gradient(ellipse 60% 40% at 50% 50%, #ffffff, transparent)',
            opacity: impactFlashOpacity,
            pointerEvents: 'none',
          }}
        />
      )}
    </AbsoluteFill>
  )
}
