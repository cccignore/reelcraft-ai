import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface LogoGlitchProps extends MotionComponentBaseProps {
  /** 品牌文字（无 Logo 图片时使用） */
  logoText?: string
  /** 故障色 1（RGB 分离） */
  glitchColor1?: string
  /** 故障色 2 */
  glitchColor2?: string
  /** 字体大小 */
  fontSize?: number
  /** 故障强度（偏移幅度 px） */
  intensity?: number
  /** 每 N 帧触发一次故障，其余帧正常显示 */
  glitchInterval?: number
  /** 每次故障持续帧数 */
  glitchDuration?: number
}

/**
 * ML-002 · LogoGlitch
 * Logo 数字故障效果：RGB 色差偏移 + 水平切片错位，模拟信号干扰质感。
 * 使用确定性公式避免 Remotion SSR 帧间跳变。
 */
export function LogoGlitch({
  logoText = 'BRAND',
  color = '#FFFFFF',
  glitchColor1 = '#FF003C',
  glitchColor2 = '#00FFF0',
  fontSize = 120,
  intensity = 12,
  glitchInterval = 20,
  glitchDuration = 5,
  speed = 1.0,
  opacity = 1,
}: LogoGlitchProps) {
  const frame = useCurrentFrame()
  const adjustedFrame = frame * speed

  const cyclePos = adjustedFrame % glitchInterval
  const isGlitching = cyclePos < glitchDuration

  // 确定性"随机"偏移，基于帧号计算
  const seed = adjustedFrame * 1.618
  const offsetX1 = isGlitching ? (Math.sin(seed * 2.3) * intensity) : 0
  const offsetX2 = isGlitching ? (Math.cos(seed * 1.7) * -intensity) : 0
  const skewY = isGlitching ? Math.sin(seed * 3.1) * 2 : 0

  const textStyle: React.CSSProperties = {
    fontFamily: '"Arial Black", Arial, sans-serif',
    fontWeight: 900,
    fontSize,
    letterSpacing: '0.05em',
    userSelect: 'none',
    position: 'absolute',
    whiteSpace: 'nowrap',
  }

  return (
    <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', opacity }}>
      <div style={{ position: 'relative' }}>
        {/* 色差层 1 */}
        {isGlitching && (
          <div style={{
            ...textStyle,
            color: glitchColor1,
            transform: `translateX(${offsetX1}px) skewY(${skewY}deg)`,
            opacity: 0.8,
            mixBlendMode: 'screen',
            top: 0, left: 0,
          }}>
            {logoText}
          </div>
        )}
        {/* 色差层 2 */}
        {isGlitching && (
          <div style={{
            ...textStyle,
            color: glitchColor2,
            transform: `translateX(${offsetX2}px) skewY(${-skewY}deg)`,
            opacity: 0.8,
            mixBlendMode: 'screen',
            top: 0, left: 0,
          }}>
            {logoText}
          </div>
        )}
        {/* 主层 */}
        <div style={{
          ...textStyle,
          color,
          position: 'relative',
          transform: isGlitching ? `translateX(${Math.sin(seed) * intensity * 0.3}px)` : 'none',
        }}>
          {logoText}
        </div>
      </div>
    </AbsoluteFill>
  )
}
