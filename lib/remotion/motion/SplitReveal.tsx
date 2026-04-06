/**
 * MT-009 · 文字劈裂入场
 *
 * 资产 ID：MT-009-TEXT-SPLIT-REVEAL
 * 模块：M02_Text | 难度：L2 | 优先级：P1
 * 用法：文字分上下两半从外侧向中心合拢，形成劈裂入场效果
 *
 * 可替换参数：
 *   text        — 标题文字
 *   color       — 文字颜色，默认 #FFFFFF
 *   fontSize    — 字号（px），默认 80
 *   fontWeight  — 字重，默认 700
 *   splitDist   — 劈裂距离（px），默认 60
 */

import React from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface SplitRevealProps extends MotionComponentBaseProps {
  text: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: string | number
  splitDist?: number
  verticalPosition?: 'center' | 'bottom'
  bottomOffset?: number
}

export function SplitReveal({
  text,
  color = '#FFFFFF',
  fontSize = 80,
  fontFamily = 'system-ui, -apple-system, sans-serif',
  fontWeight = 700,
  splitDist = 60,
  speed = 1.0,
  opacity = 1,
  verticalPosition = 'center',
  bottomOffset = 96,
}: SplitRevealProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const adjustedFrame = frame * speed

  const progress = spring({
    frame: adjustedFrame,
    fps,
    config: { damping: 24, stiffness: 160, mass: 0.9 },
  })

  // 上半部分从上方落入，下半部分从下方升起
  const topTranslateY = interpolate(progress, [0, 1], [-splitDist, 0])
  const bottomTranslateY = interpolate(progress, [0, 1], [splitDist, 0])

  const textOpacity = interpolate(adjustedFrame, [0, 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const textStyle: React.CSSProperties = {
    color,
    fontSize,
    fontFamily,
    fontWeight,
    lineHeight: 1.2,
    textAlign: 'center',
    margin: 0,
    letterSpacing: '0.02em',
    whiteSpace: 'pre-wrap',
    // 超出裁剪，只显示各自一半
    overflow: 'hidden',
  }

  const containerStyle: React.CSSProperties = {
    position: 'absolute',
    left: 80,
    right: 80,
    textAlign: 'center',
  }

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
      <div style={{ position: 'relative', textAlign: 'center', width: '100%' }}>
        {/* 上半部分：clip 下半，从上方下落 */}
        <div
          style={{
            ...containerStyle,
            transform: `translateY(${topTranslateY}px)`,
            clipPath: `inset(0 0 50% 0)`,
          }}
        >
          <p style={textStyle}>{text}</p>
        </div>

        {/* 下半部分：clip 上半，从下方上升 */}
        <div
          style={{
            ...containerStyle,
            transform: `translateY(${bottomTranslateY}px)`,
            clipPath: `inset(50% 0 0 0)`,
          }}
        >
          <p style={textStyle}>{text}</p>
        </div>
      </div>
    </AbsoluteFill>
  )
}
