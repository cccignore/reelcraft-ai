import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import { dur, scl, ease } from './tokens'

interface ScaleInProps {
  children: React.ReactNode
  /** 入场延迟（帧） */
  delay?: number
  /** 动画时长（帧），默认 tokens.dur.normal */
  duration?: number
  /** 起始缩放值，默认 tokens.scl.enter（0.96） */
  fromScale?: number
  /** 整体透明度倍率 */
  opacity?: number
  /** 变换原点，默认 'center center' */
  transformOrigin?: string
}

/**
 * PT-002 · ScaleIn
 *
 * 细腻的缩放入场：scale 0.96→1 + opacity 0→1，cubic ease-out。
 * 比弹入更克制，适合卡片、图像、图表区块的出现。
 *
 * 用法：
 *   <ScaleIn delay={6}>
 *     <LogoRevealMinimal />
 *   </ScaleIn>
 */
export function ScaleIn({
  children,
  delay = 0,
  duration = dur.normal,
  fromScale = scl.enter,
  opacity: opacityMultiplier = 1,
  transformOrigin = 'center center',
}: ScaleInProps) {
  const frame = useCurrentFrame()

  const elapsed = Math.max(0, frame - delay)
  const progress = Math.min(elapsed / duration, 1)
  const eased = ease.enter(progress)

  const scale = fromScale + (1 - fromScale) * eased
  const opacity = eased * opacityMultiplier

  return (
    <AbsoluteFill
      style={{
        transform: `scale(${scale.toFixed(4)})`,
        transformOrigin,
        opacity,
        pointerEvents: 'none',
      }}
    >
      {children}
    </AbsoluteFill>
  )
}
