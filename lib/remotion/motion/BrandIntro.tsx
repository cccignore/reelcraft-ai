/**
 * PK-001 · 品牌开场套件
 *
 * 资产 ID：PK-001-BRAND-INTRO-STD
 * 模块：M10_Package | 难度：L2 | 优先级：P0
 * 用法：作为视频第一段使用，时长 90 帧（3s @ 30fps）
 *
 * 动效序列：
 *   0–15f   背景从黑淡入，中心 glow 浮现
 *   0–20f   Logo 从下方 spring 弹入 + scale 0.88→1
 *   12–14f  落地冲击白闪
 *   14–36f  双道扫光扫过 Logo
 *   25–45f  装饰线从中心向两侧展开
 *   30–55f  Slogan 逐字 stagger 淡入
 *   70–90f  整体淡出至黑场
 *
 * 可替换参数（props）：
 *   logoText    — Logo 文字，默认 'BRAND'
 *   tagline     — 品牌 Slogan，默认 ''
 *   color       — 主色，默认 #FFFFFF
 *   accentColor — 光效强调色，默认 #FFFFFF
 *   bgColor1    — 背景色，默认 #000000
 *   bgColor2    — 背景辅色（径向过渡），默认 #0a0a0a
 *   speed       — 整体速度倍率，默认 1.0
 *   opacity     — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'
import { ease } from './tokens'

interface BrandIntroProps extends MotionComponentBaseProps {
  logoText?: string
  tagline?: string
  accentColor?: string
  bgColor1?: string
  bgColor2?: string
}

export function BrandIntro({
  logoText = 'BRAND',
  tagline = '',
  color = '#FFFFFF',
  accentColor = '#FFFFFF',
  bgColor1 = '#000000',
  bgColor2 = '#0a0a0a',
  speed = 1.0,
  opacity = 1,
}: BrandIntroProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const f = frame * speed

  // ── 背景淡入（0–12f） ─────────────────────────────────────────────────
  const bgOpacity = interpolate(f, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })

  // ── 中心环境 glow 浮现（0–30f，极淡） ───────────────────────────────
  const glowOpacity = interpolate(f, [0, 30], [0, 0.18], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── Logo spring 弹入 ─────────────────────────────────────────────────
  const logoSpring = spring({
    frame: f,
    fps,
    config: { damping: 20, stiffness: 180, mass: 0.85 },
  })
  const logoY = interpolate(logoSpring, [0, 1], [60, 0])
  const logoScale = interpolate(logoSpring, [0, 1], [0.88, 1])
  const logoOpacity = interpolate(f, [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── 落地冲击白闪（f 12–18） ──────────────────────────────────────────
  const impactFlash = interpolate(f, [12, 14, 20], [0, 0.7, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── Logo glow 强度（落地后逐渐稳定） ─────────────────────────────────
  const logoGlow = interpolate(f, [0, 14, 30], [0, 1, 0.55], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── 主扫光（宽，14–34f） ─────────────────────────────────────────────
  const sweep1Progress = interpolate(f, [14, 34], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const sweep1X = interpolate(sweep1Progress, [0, 1], [-30, 130])
  const sweep1Opacity = interpolate(sweep1Progress, [0, 0.08, 0.75, 1], [0, 0.55, 0.55, 0])

  // ── 副扫光（细，22–38f，稍晚） ──────────────────────────────────────
  const sweep2Progress = interpolate(f, [22, 38], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const sweep2X = interpolate(sweep2Progress, [0, 1], [-15, 130])
  const sweep2Opacity = interpolate(sweep2Progress, [0, 0.1, 0.7, 1], [0, 0.3, 0.3, 0])

  // ── 装饰线从中心向两侧展开（25–50f） ────────────────────────────────
  const lineProgress = interpolate(f, [25, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })
  const lineWidth = interpolate(lineProgress, [0, 1], [0, 280])
  const lineOpacity = interpolate(f, [25, 35, 65, 75], [0, 0.5, 0.5, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── Slogan 逐字入场 ───────────────────────────────────────────────────
  const sloganChars = Array.from(tagline)

  // ── 整体淡出至黑（70–90f） ───────────────────────────────────────────
  const fadeOut = interpolate(f, [70, 90], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.exit,
  })

  const fontSize = 128

  return (
    <AbsoluteFill style={{ opacity }}>

      {/* ── 背景 ── */}
      <AbsoluteFill style={{ opacity: bgOpacity }}>
        <AbsoluteFill style={{
          background: `radial-gradient(ellipse 80% 70% at 50% 50%, ${bgColor2} 0%, ${bgColor1} 100%)`,
        }} />
        {/* 中心环境 glow */}
        <AbsoluteFill style={{
          background: `radial-gradient(ellipse 45% 35% at 50% 50%, ${accentColor} 0%, transparent 70%)`,
          opacity: glowOpacity,
          mixBlendMode: 'screen',
        }} />
      </AbsoluteFill>

      {/* ── Logo 层 ── */}
      <AbsoluteFill style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: 0,
      }}>

        {/* Logo 容器 */}
        <div style={{
          position: 'relative',
          transform: `translateY(${logoY}px) scale(${logoScale})`,
          opacity: logoOpacity,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 0,
        }}>
          {/* Logo 文字 */}
          <div style={{
            fontFamily: '"Arial Black", "Helvetica Neue", Arial, sans-serif',
            fontWeight: 900,
            fontSize,
            color,
            letterSpacing: '0.12em',
            userSelect: 'none',
            position: 'relative',
            lineHeight: 1,
            textShadow: `
              0 0 ${fontSize * 0.25 * logoGlow}px ${accentColor},
              0 0 ${fontSize * 0.6 * logoGlow}px ${accentColor}55,
              0 2px 24px rgba(0,0,0,0.8)
            `,
          }}>
            {logoText}
          </div>

          {/* 扫光 clip 容器 */}
          <div style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            pointerEvents: 'none',
          }}>
            {/* 主扫光（宽） */}
            <div style={{
              position: 'absolute',
              top: '-20%',
              left: `${sweep1X}%`,
              width: '28%',
              height: '140%',
              background: `linear-gradient(90deg, transparent, ${accentColor}66, transparent)`,
              opacity: sweep1Opacity,
              transform: 'skewX(-12deg)',
            }} />
            {/* 副扫光（细） */}
            <div style={{
              position: 'absolute',
              top: '-20%',
              left: `${sweep2X}%`,
              width: '10%',
              height: '140%',
              background: `linear-gradient(90deg, transparent, ${accentColor}44, transparent)`,
              opacity: sweep2Opacity,
              transform: 'skewX(-12deg)',
            }} />
          </div>

          {/* 装饰线（Logo 正下方） */}
          {(lineProgress > 0 || tagline) && (
            <div style={{
              width: lineWidth,
              height: 1,
              marginTop: 20,
              background: `linear-gradient(90deg, transparent, ${accentColor}88, transparent)`,
              opacity: lineOpacity,
              boxShadow: `0 0 6px ${accentColor}44`,
            }} />
          )}

          {/* Slogan 逐字入场 */}
          {tagline && (
            <div style={{
              display: 'flex',
              marginTop: 18,
              gap: 0,
            }}>
              {sloganChars.map((char, i) => {
                const charStart = 30 + i * 3
                const charOpacity = interpolate(f, [charStart, charStart + 10], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: ease.enter,
                })
                const charY = interpolate(f, [charStart, charStart + 10], [10, 0], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: ease.enter,
                })
                return (
                  <span
                    key={i}
                    style={{
                      fontFamily: 'system-ui, -apple-system, sans-serif',
                      fontWeight: 300,
                      fontSize: 26,
                      color,
                      letterSpacing: '0.3em',
                      textTransform: 'uppercase',
                      opacity: charOpacity * 0.75,
                      transform: `translateY(${charY}px)`,
                      display: 'inline-block',
                      whiteSpace: char === ' ' ? 'pre' : 'normal',
                    }}
                  >
                    {char}
                  </span>
                )
              })}
            </div>
          )}
        </div>
      </AbsoluteFill>

      {/* ── 落地冲击白闪 ── */}
      {impactFlash > 0 && (
        <AbsoluteFill style={{
          background: `radial-gradient(ellipse 50% 30% at 50% 50%, ${accentColor}, transparent)`,
          opacity: impactFlash,
          pointerEvents: 'none',
        }} />
      )}

      {/* ── 淡出黑场 ── */}
      <AbsoluteFill style={{
        background: '#000000',
        opacity: fadeOut,
        pointerEvents: 'none',
      }} />

    </AbsoluteFill>
  )
}
