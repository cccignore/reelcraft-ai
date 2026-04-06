import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import { dur, dist, ease } from './tokens'

interface FadeUpProps {
  children: React.ReactNode
  /** 入场延迟（帧） */
  delay?: number
  /** 动画时长（帧），默认 tokens.dur.normal */
  duration?: number
  /** 上移距离（px），默认 tokens.dist.content */
  offset?: number
  /** 整体透明度倍率 */
  opacity?: number
}

/**
 * PT-001 · FadeUp
 *
 * 最可靠的高级感入场：opacity 0→1 + translateY offset→0，cubic ease-out。
 * 可包裹任意子元素，作为通用入场容器使用。
 *
 * 用法：
 *   <FadeUp delay={10}>
 *     <TitleCharBounce text="标题" />
 *   </FadeUp>
 */
export function FadeUp({
  children,
  delay = 0,
  duration = dur.normal,
  offset = dist.content,
  opacity: opacityMultiplier = 1,
}: FadeUpProps) {
  const frame = useCurrentFrame()

  const elapsed = Math.max(0, frame - delay)
  const progress = Math.min(elapsed / duration, 1)
  const eased = ease.enter(progress)

  const translateY = offset * (1 - eased)
  const opacity = eased * opacityMultiplier

  return (
    <AbsoluteFill
      style={{
        transform: `translateY(${translateY.toFixed(2)}px)`,
        opacity,
        pointerEvents: 'none',
      }}
    >
      {children}
    </AbsoluteFill>
  )
}
