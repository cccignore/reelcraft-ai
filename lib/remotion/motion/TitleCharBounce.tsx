/**
 * MT-001 · 主标题逐字弹入
 *
 * 资产 ID：MT-001-TITLE-CHAR-BOUNCE
 * 模块：M02_Text | 难度：L1 | 优先级：P0
 * 用法：叠在背景层之上，透明通道合成
 *
 * 可替换参数（props）：
 *   text          — 标题文字
 *   color         — 文字颜色，默认 #FFFFFF
 *   fontSize      — 字号（px，基于 1920），默认 96
 *   fontFamily    — 字体，默认系统无衬线
 *   fontWeight    — 字重，默认 700
 *   staggerFrames — 每字延迟帧数，默认 4（降低=更快）
 *   damping       — 弹性阻尼，默认 18（越小越弹）
 *   glowColor     — 发光颜色，默认与 color 一致
 *   glowIntensity — 发光强度 0–1，默认 0.6
 *   speed         — 整体速度倍率，默认 1.0
 *   opacity       — 整体透明度，默认 1.0
 *   align         — 对齐方式，默认 'center'
 */

import React from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface TitleCharBounceProps extends MotionComponentBaseProps {
  text: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: string | number
  staggerFrames?: number
  damping?: number
  glowColor?: string
  glowIntensity?: number
  align?: 'left' | 'center' | 'right'
  verticalPosition?: 'center' | 'bottom'
  bottomOffset?: number
}

export function TitleCharBounce({
  text,
  color = '#FFFFFF',
  fontSize = 96,
  fontFamily = 'system-ui, -apple-system, sans-serif',
  fontWeight = 700,
  staggerFrames = 4,
  damping = 28,
  glowColor,
  glowIntensity = 0.6,
  speed = 1.0,
  opacity = 1,
  align = 'center',
  verticalPosition = 'center',
  bottomOffset = 96,
}: TitleCharBounceProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const resolvedGlow = glowColor ?? color
  const chars = Array.from(text)

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: verticalPosition === 'bottom' ? 'flex-end' : 'center',
        justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
        paddingLeft: 80,
        paddingRight: 80,
        paddingBottom: verticalPosition === 'bottom' ? bottomOffset : 0,
        opacity,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
          gap: 0,
        }}
      >
        {chars.map((char, i) => {
          const delayFrames = i * staggerFrames
          const adjustedFrame = Math.max(0, frame * speed - delayFrames)

          const progress = spring({
            frame: adjustedFrame,
            fps,
            config: { damping, stiffness: 180, mass: 0.8 },
          })

          const translateY = interpolate(progress, [0, 1], [28, 0])

          const charOpacity = interpolate(adjustedFrame, [0, 6], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })

          // 落地瞬间高亮：landing frame 附近 0→1→0
          const landingFrame = 12 // spring 大约在这里落定
          const flashProgress = interpolate(
            adjustedFrame,
            [landingFrame - 1, landingFrame + 1, landingFrame + 4],
            [0, 1, 0],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
          )
          const glowBlur = interpolate(progress, [0, 0.6, 1], [fontSize * 0.5, fontSize * 0.2, fontSize * 0.15])
          const glowOpacityValue = (glowIntensity + flashProgress * 0.4) * charOpacity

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
                transform: `translateY(${translateY}px)`,
                opacity: charOpacity,
                whiteSpace: char === ' ' ? 'pre' : 'normal',
                textShadow: `
                  0 0 ${glowBlur * 0.4}px ${resolvedGlow}${Math.round(glowOpacityValue * 255).toString(16).padStart(2, '0')},
                  0 0 ${glowBlur}px ${resolvedGlow}${Math.round(glowOpacityValue * 0.5 * 255).toString(16).padStart(2, '0')},
                  0 2px 12px rgba(0,0,0,0.6)
                `,
              }}
            >
              {char}
            </span>
          )
        })}
      </div>
    </AbsoluteFill>
  )
}
