/**
 * ML-001 · Logo 标准入场-极简版
 *
 * 资产 ID：ML-001-LOGO-REVEAL-MINIMAL
 * 模块：M01_Logo | 难度：L1 | 优先级：P0
 *
 * 原理：
 *   1. Logo 图片从透明+轻微缩小 → 完整显示（Spring 弹性）
 *   2. 可选 Tagline 文字在 Logo 完成后淡入上移
 *   3. 整体简洁克制，适合所有正式场合
 *
 * 两种使用方式：
 *   A. 传入 logoSrc（图片 URL/base64）— 图片模式
 *   B. 传入 logoText（文字）— 纯文字模式（无图片资源时的降级方案）
 *
 * 可替换参数（props）：
 *   logoSrc       — Logo 图片路径（/public 相对路径 或 https URL）
 *   logoText      — Logo 文字（logoSrc 为空时使用）
 *   tagline       — 品牌 Slogan（可选）
 *   color         — 主色调，影响文字和光效，默认 #FFFFFF
 *   accentColor   — 强调色（用于下划线/光晕），默认 #00D4FF
 *   logoWidth     — Logo 宽度（px，基于 1920），默认 320
 *   speed         — 整体速度倍率，默认 1.0
 *   opacity       — 整体透明度，默认 1.0
 *   showTagline   — 是否显示 Tagline，默认 true
 *
 * DoD 指标：
 *   fps=30 | maxRenderMsPerFrame=40 | maxExportMb=5
 */

import React from 'react'
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface LogoRevealMinimalProps extends MotionComponentBaseProps {
  logoSrc?: string
  logoText?: string
  tagline?: string
  accentColor?: string
  logoWidth?: number
  showTagline?: boolean
}

export function LogoRevealMinimal({
  logoSrc,
  logoText = 'BRAND',
  tagline,
  color = '#FFFFFF',
  accentColor = '#00D4FF',
  logoWidth = 320,
  speed = 1.0,
  opacity = 1,
  showTagline = true,
}: LogoRevealMinimalProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const f = frame * speed

  // Logo 入场：Spring 弹性，稍有 Overshoot
  const logoProgress = spring({
    frame: f,
    fps,
    config: { damping: 22, stiffness: 140, mass: 0.7 },
  })

  const logoOpacity = interpolate(f, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const logoScale = interpolate(logoProgress, [0, 1], [0.88, 1])

  // Tagline 在 Logo 完成后（约 20 帧）淡入上移
  const taglineDelay = 20
  const taglineProgress = spring({
    frame: Math.max(0, f - taglineDelay),
    fps,
    config: { damping: 28, stiffness: 100, mass: 1 },
  })

  const taglineOpacity = interpolate(Math.max(0, f - taglineDelay), [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const taglineY = interpolate(taglineProgress, [0, 1], [16, 0])

  // 扫光效果（在 Logo 完成后触发一次）
  const glowFrame = Math.max(0, f - 10)
  const glowProgress = interpolate(glowFrame, [0, 25], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const glowX = interpolate(glowProgress, [0, 1], [-20, 120]) // % 从左到右扫

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        opacity,
        gap: 24,
      }}
    >
      {/* Logo 主体 */}
      <div
        style={{
          position: 'relative',
          transform: `scale(${logoScale})`,
          opacity: logoOpacity,
          overflow: 'hidden',
        }}
      >
        {logoSrc ? (
          <Img
            src={logoSrc}
            style={{
              width: logoWidth,
              height: 'auto',
              objectFit: 'contain',
            }}
          />
        ) : (
          // 纯文字降级方案
          <p
            style={{
              color,
              fontSize: 72,
              fontFamily: 'system-ui, -apple-system, sans-serif',
              fontWeight: 800,
              letterSpacing: '0.12em',
              margin: 0,
              textAlign: 'center',
            }}
          >
            {logoText}
          </p>
        )}

        {/* 扫光遮罩（叠在 Logo 上） */}
        {glowProgress < 1 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `linear-gradient(
                105deg,
                transparent ${glowX - 15}%,
                ${accentColor}55 ${glowX}%,
                transparent ${glowX + 15}%
              )`,
              mixBlendMode: 'screen',
              pointerEvents: 'none',
            }}
          />
        )}
      </div>

      {/* 品牌色分割线 */}
      {showTagline && tagline && (
        <div
          style={{
            width: interpolate(logoOpacity, [0, 1], [0, logoWidth * 0.4]),
            height: 1,
            backgroundColor: accentColor,
            opacity: logoOpacity * 0.8,
          }}
        />
      )}

      {/* Tagline */}
      {showTagline && tagline && (
        <p
          style={{
            color,
            fontSize: 20,
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontWeight: 300,
            letterSpacing: '0.3em',
            textTransform: 'uppercase',
            margin: 0,
            opacity: taglineOpacity,
            transform: `translateY(${taglineY}px)`,
          }}
        >
          {tagline}
        </p>
      )}
    </AbsoluteFill>
  )
}
