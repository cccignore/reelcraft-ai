/**
 * MM-001 · Beat 冲击波-节奏点缀
 *
 * 资产 ID：MM-001-MICRO-BEAT-FLASH-DOT
 * 模块：M09_MicroMotion | 难度：L1 | 优先级：P1
 * 用法：放在视频任意位置，在 beat 帧触发冲击波扩散点缀
 *
 * 可替换参数：
 *   beatFrames    — 触发帧数组（可多个），必填
 *   color         — 闪光颜色，默认 #FFFFFF
 *   size          — 核心圆圈大小（px），默认 120
 *   posX          — 圆心 X（0–100%），默认 50
 *   posY          — 圆心 Y（0–100%），默认 50
 *   holdFrames    — 保持全亮帧数，默认 1
 *   decayFrames   — 衰减帧数，默认 8
 *   intensity     — 最大透明度（0–1），默认 0.9
 *   rings         — 扩散光环数量，默认 2
 *   speed         — 速度倍率，默认 1.0
 *   opacity       — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface BeatFlashProps extends MotionComponentBaseProps {
  beatFrames: number[]
  size?: number
  posX?: number
  posY?: number
  holdFrames?: number
  decayFrames?: number
  intensity?: number
  rings?: number
}

export function BeatFlash({
  beatFrames,
  color = '#FFFFFF',
  size = 120,
  posX = 50,
  posY = 50,
  holdFrames = 1,
  decayFrames = 8,
  intensity = 0.9,
  rings = 2,
  speed = 1.0,
  opacity = 1,
}: BeatFlashProps) {
  const frame = useCurrentFrame()
  const adjustedFrame = frame * speed

  const lastBeat = beatFrames
    .filter(b => b <= adjustedFrame)
    .sort((a, b) => b - a)[0]

  if (lastBeat === undefined) return null

  const relFrame = adjustedFrame - lastBeat
  const totalDuration = holdFrames + decayFrames

  if (relFrame >= totalDuration) return null

  // 衰减进度 0→1
  const decayT = relFrame < holdFrames
    ? 0
    : (relFrame - holdFrames) / decayFrames

  // 实心核：保持 + 快速衰减
  const coreOpacity = relFrame < holdFrames
    ? intensity
    : intensity * (1 - decayT * decayT)

  // 核心大小：轻微扩张
  const coreSize = interpolate(decayT, [0, 1], [size, size * 1.3], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  if (coreOpacity <= 0.01) return null

  const sharedStyle: React.CSSProperties = {
    position: 'absolute',
    left: `${posX}%`,
    top: `${posY}%`,
    transform: 'translate(-50%, -50%)',
    borderRadius: '50%',
    pointerEvents: 'none',
  }

  return (
    <AbsoluteFill style={{ opacity, pointerEvents: 'none' }}>
      {/* 扩散光环（多圈，stagger 延迟） */}
      {Array.from({ length: rings }, (_, ri) => {
        const ringDelay = ri * (decayFrames / (rings + 1))
        const ringRelFrame = relFrame - ringDelay
        if (ringRelFrame <= 0) return null

        const ringT = Math.min(ringRelFrame / decayFrames, 1)
        const ringSize = interpolate(ringT, [0, 1], [size * 0.9, size * (2.8 + ri * 1.2)])
        const ringOpacity = interpolate(ringT, [0, 0.2, 1], [0, intensity * 0.5, 0])

        return (
          <div
            key={ri}
            style={{
              ...sharedStyle,
              width: ringSize,
              height: ringSize,
              border: `${2 - ri * 0.5}px solid ${color}`,
              opacity: ringOpacity,
              boxShadow: `0 0 ${8 + ri * 4}px ${color}44`,
            }}
          />
        )
      })}

      {/* 实心发光核 */}
      <div
        style={{
          ...sharedStyle,
          width: coreSize,
          height: coreSize,
          background: `radial-gradient(circle, ${color} 0%, ${color}88 40%, transparent 70%)`,
          opacity: coreOpacity,
          boxShadow: `0 0 ${size * 0.3}px ${color}`,
        }}
      />
    </AbsoluteFill>
  )
}
