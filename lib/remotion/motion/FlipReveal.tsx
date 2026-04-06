/**
 * MT-007 · 文字3D翻转入场
 *
 * 资产 ID：MT-007-TEXT-FLIP-3D
 * 模块：M02_Text | 难度：L2 | 优先级：P1
 * 用法：叠在背景层之上，文字以 3D Y 轴翻转入场
 *
 * 可替换参数：
 *   text          — 标题文字
 *   color         — 文字颜色，默认 #FFFFFF
 *   fontSize      — 字号（px），默认 80
 *   fontWeight    — 字重，默认 700
 *   staggerFrames — 每词延迟帧数，默认 6
 *   perspective   — 透视距离（px），默认 800
 */

import React from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface FlipRevealProps extends MotionComponentBaseProps {
  text: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: string | number
  staggerFrames?: number
  perspective?: number
  verticalPosition?: 'center' | 'bottom'
  bottomOffset?: number
}

export function FlipReveal({
  text,
  color = '#FFFFFF',
  fontSize = 80,
  fontFamily = 'system-ui, -apple-system, sans-serif',
  fontWeight = 700,
  staggerFrames = 6,
  perspective = 800,
  speed = 1.0,
  opacity = 1,
  verticalPosition = 'center',
  bottomOffset = 96,
}: FlipRevealProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const words = text.split(' ')

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: verticalPosition === 'bottom' ? 'flex-end' : 'center',
        justifyContent: 'center',
        paddingLeft: 80,
        paddingRight: 80,
        paddingBottom: verticalPosition === 'bottom' ? bottomOffset : 0,
        opacity,
        perspective,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: `0 ${fontSize * 0.3}px`,
          perspective,
        }}
      >
        {words.map((word, i) => {
          const delayFrames = i * staggerFrames
          const adjustedFrame = Math.max(0, frame * speed - delayFrames)

          const progress = spring({
            frame: adjustedFrame,
            fps,
            config: { damping: 22, stiffness: 140, mass: 0.9 },
          })

          // X 轴翻转：从 -90deg 到 0deg
          const rotateX = interpolate(progress, [0, 1], [-90, 0])
          const wordOpacity = interpolate(adjustedFrame, [0, 4], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })

          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                color,
                fontSize,
                fontFamily,
                fontWeight,
                lineHeight: 1.2,
                transformStyle: 'preserve-3d',
                transform: `perspective(${perspective}px) rotateX(${rotateX}deg)`,
                opacity: wordOpacity,
                transformOrigin: 'center bottom',
              }}
            >
              {word}
            </span>
          )
        })}
      </div>
    </AbsoluteFill>
  )
}
