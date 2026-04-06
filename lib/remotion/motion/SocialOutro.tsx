/**
 * PK-002 · 社交媒体结尾套件
 *
 * 资产 ID：PK-002-SOCIAL-OUTRO-STD
 * 模块：M10_Package | 难度：L1 | 优先级：P0
 * 用法：作为视频最后一段使用，时长 90 帧（3s @ 30fps）
 *
 * 动效序列：
 *   0–20f   整体淡入（从黑场）
 *   0–30f   Logo 弹入
 *   15–45f  关注引导文字淡入
 *   30–60f  账号 handle 淡入
 *   45–75f  二维码区域淡入
 *   60–90f  底部装饰光带扫入
 *
 * 可替换参数（props）：
 *   logoText    — Logo 文字，默认 'BRAND'
 *   ctaText     — 引导文字，默认 '关注我们'
 *   handle      — 社交账号，默认 '@yourbrand'
 *   showQR      — 是否显示二维码占位区域，默认 true
 *   color       — 主色，默认 #FFFFFF
 *   accentColor — 强调色，默认 #00D4FF
 *   bgColor     — 背景色，默认 #0a0a1a
 *   speed       — 整体速度倍率，默认 1.0
 *   opacity     — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface SocialOutroProps extends MotionComponentBaseProps {
  logoText?: string
  ctaText?: string
  handle?: string
  showQR?: boolean
  accentColor?: string
  bgColor?: string
}

export function SocialOutro({
  logoText = 'BRAND',
  ctaText = '关注我们',
  handle = '@yourbrand',
  showQR = true,
  color = '#FFFFFF',
  accentColor = '#00D4FF',
  bgColor = '#0a0a1a',
  speed = 1.0,
  opacity = 1,
}: SocialOutroProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const f = frame * speed

  // ── 整体淡入（从黑场） ────────────────────────────────────────────────────
  const fadeIn = interpolate(f, [0, 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── Logo 弹入 ─────────────────────────────────────────────────────────────
  const logoSpring = spring({
    frame: f,
    fps,
    config: { damping: 24, stiffness: 200, mass: 0.8 },
  })
  const logoScale = interpolate(logoSpring, [0, 1], [0.7, 1])
  const logoOpacity = interpolate(f, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── 引导文字淡入 ──────────────────────────────────────────────────────────
  const ctaElapsed = Math.max(0, f - 15)
  const ctaProgress = 1 - Math.pow(1 - Math.min(ctaElapsed / 20, 1), 3)
  const ctaY = interpolate(ctaProgress, [0, 1], [16, 0])

  // ── Handle 淡入 ───────────────────────────────────────────────────────────
  const handleElapsed = Math.max(0, f - 30)
  const handleProgress = 1 - Math.pow(1 - Math.min(handleElapsed / 20, 1), 3)
  const handleY = interpolate(handleProgress, [0, 1], [12, 0])

  // ── 二维码区域淡入 ────────────────────────────────────────────────────────
  const qrElapsed = Math.max(0, f - 45)
  const qrProgress = 1 - Math.pow(1 - Math.min(qrElapsed / 18, 1), 3)

  // ── 底部光带扫入（帧 60–90） ──────────────────────────────────────────────
  const stripProgress = interpolate(f, [60, 85], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const stripWidth = interpolate(stripProgress, [0, 1], [0, 100])

  return (
    <AbsoluteFill style={{ opacity, background: bgColor }}>
      <AbsoluteFill style={{ opacity: fadeIn }}>
        {/* 背景微光 */}
        <AbsoluteFill style={{
          background: `radial-gradient(ellipse 70% 60% at 50% 50%, ${accentColor}18 0%, transparent 70%)`,
        }} />

        {/* 主内容区 */}
        <AbsoluteFill style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0,
        }}>
          {/* Logo */}
          <div style={{
            transform: `scale(${logoScale})`,
            opacity: logoOpacity,
            marginBottom: 32,
          }}>
            <div style={{
              fontFamily: '"Arial Black", Arial, sans-serif',
              fontWeight: 900,
              fontSize: 80,
              color,
              letterSpacing: '0.08em',
              userSelect: 'none',
            }}>
              {logoText}
            </div>
            {/* Logo 下方装饰线 */}
            <div style={{
              height: 2,
              background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
              marginTop: 8,
              opacity: 0.7,
            }} />
          </div>

          {/* 引导文字 */}
          <div style={{
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontWeight: 600,
            fontSize: 36,
            color,
            letterSpacing: '0.12em',
            transform: `translateY(${ctaY}px)`,
            opacity: ctaProgress,
            marginBottom: 12,
          }}>
            {ctaText}
          </div>

          {/* 账号 handle */}
          <div style={{
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontWeight: 400,
            fontSize: 28,
            color: accentColor,
            letterSpacing: '0.08em',
            transform: `translateY(${handleY}px)`,
            opacity: handleProgress,
            marginBottom: showQR ? 48 : 0,
          }}>
            {handle}
          </div>

          {/* 二维码占位区域 */}
          {showQR && (
            <div style={{
              opacity: qrProgress,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
            }}>
              {/* 二维码框（占位，实际使用时替换为 <Img> 组件） */}
              <div style={{
                width: 120,
                height: 120,
                border: `2px solid ${accentColor}80`,
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: `${accentColor}08`,
              }}>
                {/* QR 占位符 — 9×9 网格模拟 */}
                <svg width={80} height={80} viewBox="0 0 9 9">
                  {[
                    [0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2],
                    [6,0],[7,0],[8,0],[6,1],[8,1],[6,2],[7,2],[8,2],
                    [0,6],[1,6],[2,6],[0,7],[2,7],[0,8],[1,8],[2,8],
                    [4,4],[4,3],[3,4],[5,4],[4,5],
                  ].map(([x, y], i) => (
                    <rect key={i} x={x} y={y} width={1} height={1} fill={color} opacity={0.6} />
                  ))}
                </svg>
              </div>
              <div style={{
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: 18,
                color,
                opacity: 0.6,
                letterSpacing: '0.1em',
              }}>
                扫码关注
              </div>
            </div>
          )}
        </AbsoluteFill>

        {/* 底部装饰光带 */}
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <div style={{
            position: 'absolute',
            bottom: 60,
            left: `${(100 - stripWidth) / 2}%`,
            width: `${stripWidth}%`,
            height: 1,
            background: `linear-gradient(90deg, transparent, ${accentColor}80, transparent)`,
          }} />
          <div style={{
            position: 'absolute',
            bottom: 40,
            left: `${(100 - stripWidth * 0.6) / 2}%`,
            width: `${stripWidth * 0.6}%`,
            height: 1,
            background: `linear-gradient(90deg, transparent, ${accentColor}40, transparent)`,
          }} />
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
