/**
 * ML-003 · Logo 呼吸循环-待机版
 *
 * 资产 ID：ML-003-LOGO-BREATHE-LOOP
 * 模块：M01_Logo | 难度：L1 | 优先级：P1
 * 用法：直播背景、展位屏、加载页，无缝循环
 *
 * 可替换参数：
 *   logoSrc      — Logo 图片路径
 *   logoText     — 无图片时的文字降级
 *   color        — 文字/光晕颜色，默认 #FFFFFF
 *   accentColor  — 光晕强调色，默认 #00D4FF
 *   logoWidth    — Logo 宽度（px，基于 1920），默认 280
 *   breatheScale — 呼吸幅度，默认 0.04（即 ±4%）
 *   breathePeriod— 呼吸周期（帧），默认 90（@30fps = 3s）
 *   glowIntensity— 光晕最大透明度，默认 0.3
 *   speed        — 速度倍率，默认 1.0
 *   opacity      — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, Img, useCurrentFrame } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface LogoBreatheLoopProps extends MotionComponentBaseProps {
  logoSrc?: string
  logoText?: string
  accentColor?: string
  logoWidth?: number
  breatheScale?: number
  breathePeriod?: number
  glowIntensity?: number
}

export function LogoBreatheLoop({
  logoSrc,
  logoText = 'BRAND',
  color = '#FFFFFF',
  accentColor = '#00D4FF',
  logoWidth = 280,
  breatheScale = 0.04,
  breathePeriod = 90,
  glowIntensity = 0.3,
  speed = 1.0,
  opacity = 1,
}: LogoBreatheLoopProps) {
  const frame = useCurrentFrame()

  const t = (frame * speed * Math.PI * 2) / breathePeriod

  // scale：1 ± breatheScale，sin 波形（平滑呼吸）
  const scale = 1 + Math.sin(t) * breatheScale

  // 光晕强度随 scale 同步变化
  const glow = glowIntensity * (0.5 + 0.5 * Math.sin(t))

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity,
      }}
    >
      <div
        style={{
          position: 'relative',
          transform: `scale(${scale})`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* 光晕圆圈（在 Logo 之后渲染，形成背光感） */}
        <div
          style={{
            position: 'absolute',
            width: logoWidth * 1.6,
            height: logoWidth * 1.6,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${accentColor}${Math.round(glow * 255)
              .toString(16)
              .padStart(2, '0')} 0%, transparent 70%)`,
            pointerEvents: 'none',
          }}
        />

        {/* Logo 主体 */}
        {logoSrc ? (
          <Img
            src={logoSrc}
            style={{ width: logoWidth, height: 'auto', objectFit: 'contain', position: 'relative' }}
          />
        ) : (
          <p
            style={{
              color,
              fontSize: 64,
              fontFamily: 'system-ui, -apple-system, sans-serif',
              fontWeight: 800,
              letterSpacing: '0.12em',
              margin: 0,
              position: 'relative',
            }}
          >
            {logoText}
          </p>
        )}
      </div>
    </AbsoluteFill>
  )
}
