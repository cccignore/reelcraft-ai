import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

const GLITCH_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*<>?/|'

interface TextGlitchProps extends MotionComponentBaseProps {
  text: string
  glitchColor?: string
  fontSize?: number
  /** 每 N 帧触发一次故障 */
  glitchInterval?: number
  /** 每次故障持续帧数 */
  glitchDuration?: number
  /** 乱码替换比例（0~1），越大越"乱" */
  scrambleRatio?: number
  verticalPosition?: 'center' | 'bottom'
  bottomOffset?: number
}

/**
 * MT-004 · TextGlitch
 * 文字数字故障效果：部分字符替换为乱码 + RGB 错位，模拟终端故障/黑客感。
 */
export function TextGlitch({
  text,
  color = '#FFFFFF',
  glitchColor = '#FF003C',
  fontSize = 80,
  glitchInterval = 18,
  glitchDuration = 4,
  scrambleRatio = 0.3,
  speed = 1.0,
  opacity = 1,
  verticalPosition = 'center',
  bottomOffset = 96,
}: TextGlitchProps) {
  const frame = useCurrentFrame()
  const adjustedFrame = frame * speed

  const cyclePos = adjustedFrame % glitchInterval
  const isGlitching = cyclePos < glitchDuration

  const chars = Array.from(text)
  const seed = adjustedFrame * 137.508 // golden angle

  // 确定性乱码替换
  const displayChars = chars.map((ch, i) => {
    if (!isGlitching || ch === ' ' || ch === '\n') return ch
    const charSeed = seed + i * 31.7
    const shouldScramble = Math.abs(Math.sin(charSeed)) < scrambleRatio
    if (!shouldScramble) return ch
    const idx = Math.floor(Math.abs(Math.sin(charSeed * 2.3)) * GLITCH_CHARS.length)
    return GLITCH_CHARS[idx]
  })

  const offsetX = isGlitching ? Math.sin(seed * 1.9) * 8 : 0

  return (
    <AbsoluteFill style={{ display: 'flex', alignItems: verticalPosition === 'bottom' ? 'flex-end' : 'center', justifyContent: 'center', paddingBottom: verticalPosition === 'bottom' ? bottomOffset : 0, opacity }}>
      <div style={{ position: 'relative' }}>
        {/* 色差残影 */}
        {isGlitching && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            fontFamily: '"Courier New", monospace',
            fontWeight: 700,
            fontSize,
            color: glitchColor,
            transform: `translateX(${-offsetX * 1.5}px)`,
            opacity: 0.6,
            whiteSpace: 'pre',
            pointerEvents: 'none',
          }}>
            {displayChars.join('')}
          </div>
        )}
        {/* 主文字 */}
        <div style={{
          fontFamily: '"Courier New", monospace',
          fontWeight: 700,
          fontSize,
          color,
          transform: isGlitching ? `translateX(${offsetX}px)` : 'none',
          whiteSpace: 'pre',
          position: 'relative',
        }}>
          {displayChars.join('')}
        </div>
      </div>
    </AbsoluteFill>
  )
}
