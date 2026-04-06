import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import { dur, dist, ease } from './tokens'

interface WordFadeInProps {
  /** 文字内容，按空格分词 */
  text: string
  color?: string
  fontSize?: number
  /** 每个词的入场帧数 */
  wordDuration?: number
  /** 词与词之间的帧间隔 */
  stagger?: number
  /** 入场方向：up=从下往上 / down=从上往下 / none=纯淡入 */
  direction?: 'up' | 'down' | 'none'
  /** 入场偏移量（px） */
  offset?: number
  /** 对齐方式 */
  align?: 'left' | 'center' | 'right'
  fontWeight?: number | string
  verticalPosition?: 'center' | 'bottom'
  bottomOffset?: number
}

/**
 * MT-006 · WordFadeIn
 * 词组依次渐入动效：每个词带淡入 + 位移，节奏感强，适合演讲感标题。
 * 区别于 TitleCharBounce（逐字弹入），WordFadeIn 以词为单位、动效更克制。
 */
export function WordFadeIn({
  text,
  color = '#FFFFFF',
  fontSize = 72,
  wordDuration = dur.normal,
  stagger = 6,
  direction = 'up',
  offset = dist.content,
  align = 'center',
  fontWeight = 700,
  verticalPosition = 'center',
  bottomOffset = 96,
}: WordFadeInProps) {
  const frame = useCurrentFrame()
  const words = text.split(' ').filter(Boolean)

  const directionSign = direction === 'up' ? 1 : direction === 'down' ? -1 : 0

  return (
    <AbsoluteFill style={{
      display: 'flex',
      alignItems: verticalPosition === 'bottom' ? 'flex-end' : 'center',
      justifyContent: align === 'center' ? 'center' : align === 'left' ? 'flex-start' : 'flex-end',
      padding: '0 80px',
      paddingBottom: verticalPosition === 'bottom' ? bottomOffset : 0,
    }}>
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.3em',
        justifyContent: align === 'center' ? 'center' : align === 'left' ? 'flex-start' : 'flex-end',
      }}>
        {words.map((word, i) => {
          const startFrame = i * stagger
          const elapsed = Math.max(0, frame - startFrame)
          const progress = ease.enter(Math.min(elapsed / wordDuration, 1))

          const opacity = progress
          const translateY = offset * directionSign * (1 - progress)

          return (
            <span
              key={i}
              style={{
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontWeight,
                fontSize,
                color,
                opacity,
                transform: `translateY(${translateY.toFixed(2)}px)`,
                display: 'inline-block',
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
