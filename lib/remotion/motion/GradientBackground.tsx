/**
 * BG-001 · 渐变光晕流动背景
 *
 * 资产 ID：BG-001-GRADIENT-FLOW-STD
 * 模块：M07_Background | 难度：L1 | 优先级：P0
 * 用法：叠在所有内容最底层，无缝循环
 *
 * 可替换参数（props）：
 *   color1    — 起始渐变色，默认深蓝 #0f0f2e
 *   color2    — 结束渐变色，默认深紫 #1a0533
 *   accent    — 光晕强调色，默认品牌蓝 #00D4FF
 *   speed     — 流动速度倍率，默认 1.0（0.5=慢，2=快）
 *   opacity   — 整体透明度，默认 1.0
 *   angle     — 渐变角度（度），默认 135
 */

import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface GradientBackgroundProps extends MotionComponentBaseProps {
  color1?: string
  color2?: string
  accent?: string
  angle?: number
}

export function GradientBackground({
  color1 = '#0f0f2e',
  color2 = '#1a0533',
  accent = '#FFFFFF',
  angle = 135,
  speed = 1.0,
  opacity = 1,
}: GradientBackgroundProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  // 光晕以 2 秒为周期缓慢移动（fps 自适应，speed 调节快慢）
  const cyclePeriod = (2 * fps) / speed
  const t = (frame % cyclePeriod) / cyclePeriod // 0→1 周期内进度

  // 光晕位置：在画面中做椭圆轨迹漂移
  const glowX = interpolate(Math.sin(t * Math.PI * 2), [-1, 1], [20, 80])
  const glowY = interpolate(Math.cos(t * Math.PI * 2), [-1, 1], [20, 80])

  // 光晕强度：轻微呼吸，0.25→0.45
  const glowOpacity = interpolate(Math.sin(t * Math.PI * 2), [-1, 1], [0.25, 0.45])

  return (
    <AbsoluteFill style={{ opacity }}>
      {/* 底层渐变 */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(${angle}deg, ${color1} 0%, ${color2} 100%)`,
        }}
      />

      {/* 漂移光晕 */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(
            ellipse 60% 50% at ${glowX}% ${glowY}%,
            ${accent}${Math.round(glowOpacity * 255).toString(16).padStart(2, '0')} 0%,
            transparent 70%
          )`,
          mixBlendMode: 'screen',
        }}
      />

      {/* 固定角落光晕（增加层次感） */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(
            ellipse 40% 35% at 85% 85%,
            ${accent}22 0%,
            transparent 60%
          )`,
          mixBlendMode: 'screen',
        }}
      />
    </AbsoluteFill>
  )
}
