/**
 * MM-002 · 镜头震动 CameraShake
 *
 * 资产 ID：MM-002-MICRO-SHAKE-CAM
 * 模块：M09_MicroMotion | 难度：L1 | 优先级：P1
 * 用法：包裹任意内容，在触发帧产生抖动效果
 *
 * 可替换参数：
 *   children       — 被震动的内容
 *   intensity      — 震动强度（px），默认 18
 *   durationFrames — 震动持续帧数，默认 10
 *   triggerFrame   — 触发帧，默认 0
 *   direction      — 'both'|'horizontal'|'vertical'，默认 'both'
 *   decay          — 衰减方式 'linear'|'exponential'，默认 'exponential'
 *   chromatic      — 震动峰值是否加色差偏移，默认 true
 *   speed          — 速度倍率，默认 1.0
 *   opacity        — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

function deterministicNoise(frame: number, seed: number): number {
  return Math.sin(frame * 2.3 + seed * 1.7) * Math.cos(frame * 1.1 + seed * 3.2)
}

interface CameraShakeProps extends MotionComponentBaseProps {
  children?: React.ReactNode
  intensity?: number
  durationFrames?: number
  triggerFrame?: number
  direction?: 'both' | 'horizontal' | 'vertical'
  decay?: 'linear' | 'exponential'
  chromatic?: boolean
}

export function CameraShake({
  children,
  intensity = 18,
  durationFrames = 10,
  triggerFrame = 0,
  direction = 'both',
  decay = 'exponential',
  chromatic = true,
  speed = 1.0,
  opacity = 1,
}: CameraShakeProps) {
  const frame = useCurrentFrame()
  const relFrame = (frame - triggerFrame) * speed

  let translateX = 0
  let translateY = 0
  let decayFactor = 0

  if (relFrame >= 0 && relFrame < durationFrames) {
    const rawDecay = relFrame / durationFrames
    decayFactor = decay === 'exponential'
      ? Math.pow(1 - rawDecay, 2)
      : 1 - rawDecay

    const currentIntensity = intensity * decayFactor

    if (direction !== 'vertical') {
      translateX = deterministicNoise(relFrame, 1) * currentIntensity
    }
    if (direction !== 'horizontal') {
      translateY = deterministicNoise(relFrame, 2) * currentIntensity * 0.6
    }
  }

  const isShaking = translateX !== 0 || translateY !== 0

  // 色差偏移量：震动强度越大偏移越大，峰值约 4px
  const chromaticOffset = chromatic && isShaking
    ? decayFactor * 4
    : 0

  return (
    <AbsoluteFill
      style={{
        transform: `translate(${translateX}px, ${translateY}px)`,
        opacity,
        scale: isShaking ? '1.04' : '1',
      }}
    >
      {children}

      {/* 色差叠层：仅在 shake 期间显示 */}
      {chromatic && chromaticOffset > 0.3 && (
        <>
          <AbsoluteFill
            style={{
              transform: `translate(${translateX + chromaticOffset}px, ${translateY}px)`,
              mixBlendMode: 'screen',
              opacity: decayFactor * 0.12,
              backgroundColor: '#FF0000',
              scale: '1.04',
              pointerEvents: 'none',
            }}
          />
          <AbsoluteFill
            style={{
              transform: `translate(${translateX - chromaticOffset}px, ${translateY}px)`,
              mixBlendMode: 'screen',
              opacity: decayFactor * 0.12,
              backgroundColor: '#0000FF',
              scale: '1.04',
              pointerEvents: 'none',
            }}
          />
        </>
      )}
    </AbsoluteFill>
  )
}
