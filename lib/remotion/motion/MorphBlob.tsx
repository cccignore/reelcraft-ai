/**
 * MM-005 · 有机 Blob 变形叠加
 *
 * 资产 ID：MM-005-MORPH-BLOB
 * 模块：M09_MicroMotion | 难度：L2 | 优先级：P1
 * 用法：叠在内容上方的半透明有机形态，持续变形循环
 *
 * 可替换参数：
 *   color     — Blob 颜色，默认 #7B2FFF
 *   opacity   — 最大透明度，默认 0.35
 *   size      — Blob 尺寸（占画面宽度 %），默认 60
 *   posX      — 中心 X（0–100%），默认 50
 *   posY      — 中心 Y（0–100%），默认 50
 *   speed     — 变形速度倍率，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface MorphBlobProps extends MotionComponentBaseProps {
  size?: number
  posX?: number
  posY?: number
}

export function MorphBlob({
  color = '#7B2FFF',
  opacity = 0.35,
  size = 60,
  posX = 50,
  posY = 50,
  speed = 1.0,
}: MorphBlobProps) {
  const frame = useCurrentFrame()

  const t = (frame * speed) / 90 // 0→1 per 3s cycle

  // 8个控制点的 border-radius 值，用三角函数驱动有机变形
  const r = (phase: number, amp: number, base: number) => {
    const val = base + amp * Math.sin(2 * Math.PI * t + phase)
    return Math.max(20, Math.min(80, val))
  }

  const tl = r(0, 20, 55)
  const tr = r(1.2, 18, 45)
  const br = r(2.4, 22, 60)
  const bl = r(3.6, 16, 40)

  const borderRadius = `${tl}% ${100 - tl}% ${br}% ${100 - br}% / ${tr}% ${tr}% ${bl}% ${bl}%`

  // 呼吸感缩放
  const breathScale = interpolate(
    Math.sin(2 * Math.PI * t),
    [-1, 1],
    [0.92, 1.08]
  )

  const pxSize = `${size}vw`

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: `${posX}%`,
          top: `${posY}%`,
          width: pxSize,
          height: pxSize,
          transform: `translate(-50%, -50%) scale(${breathScale})`,
          borderRadius,
          background: `radial-gradient(ellipse at 40% 40%, ${color}88 0%, ${color}44 40%, transparent 70%)`,
          opacity,
          filter: 'blur(40px)',
          willChange: 'border-radius, transform',
        }}
      />
    </AbsoluteFill>
  )
}
