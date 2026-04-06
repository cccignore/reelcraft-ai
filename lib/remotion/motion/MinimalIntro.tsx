/**
 * PK-003 · 极简文字开场
 *
 * 资产 ID：PK-003-MINIMAL-TITLE-INTRO
 * 模块：M10_Package | 难度：L1 | 优先级：P1
 * 用法：视频第一段，时长 90 帧（3s @ 30fps）
 *
 * 动效序列：
 *   0–12f   纯黑背景淡入
 *   8–28f   主标题 spring 弹入（translateY 50→0）
 *   28–55f  装饰线从中心展开
 *   40–62f  副标题淡入（可选）
 *   70–90f  整体淡出至黑
 *
 * 可替换参数（props）：
 *   titleText  — 主标题文字，默认 'TITLE'
 *   tagline    — 副标题，默认 ''
 *   color      — 文字/线条颜色，默认 #FFFFFF
 *   bgColor    — 背景色，默认 #000000
 *   speed      — 速度倍率，默认 1.0
 *   opacity    — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'
import { ease } from './tokens'

interface MinimalIntroProps extends MotionComponentBaseProps {
  titleText?: string
  tagline?: string
  bgColor?: string
}

export function MinimalIntro({
  titleText = 'TITLE',
  tagline = '',
  color = '#FFFFFF',
  bgColor = '#000000',
  speed = 1.0,
  opacity = 1,
}: MinimalIntroProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const f = frame * speed

  // ── 背景淡入（0–12f）
  const bgOpacity = interpolate(f, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })

  // ── 标题 spring 弹入（8f 起）
  const titleSpring = spring({
    frame: Math.max(0, f - 8),
    fps,
    config: { damping: 22, stiffness: 150, mass: 0.9 },
  })
  const titleY = interpolate(titleSpring, [0, 1], [50, 0])
  const titleOpacity = interpolate(f, [8, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── 装饰线展开（28–55f）
  const lineW = interpolate(f, [28, 55], [0, 320], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })
  const lineOpacity = interpolate(f, [28, 38, 65, 78], [0, 0.55, 0.55, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── 副标题淡入（40–62f）
  const taglineOpacity = interpolate(f, [40, 62], [0, 0.7], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })
  const taglineY = interpolate(f, [40, 62], [12, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })

  // ── 整体淡出（70–90f）
  const fadeOut = interpolate(f, [70, 90], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.exit,
  })

  return (
    <AbsoluteFill style={{ opacity }}>
      {/* 背景 */}
      <AbsoluteFill style={{ backgroundColor: bgColor, opacity: bgOpacity }} />

      {/* 内容 */}
      <AbsoluteFill style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `translateY(${titleY}px)`,
          opacity: titleOpacity,
        }}>
          {/* 主标题 */}
          <div style={{
            fontFamily: '"Arial Black", "Helvetica Neue", Arial, sans-serif',
            fontWeight: 900,
            fontSize: 96,
            color,
            letterSpacing: '0.08em',
            lineHeight: 1,
            userSelect: 'none',
            textShadow: `0 0 60px ${color}22, 0 2px 24px rgba(0,0,0,0.8)`,
          }}>
            {titleText}
          </div>

          {/* 装饰线 */}
          <div style={{
            width: lineW,
            height: 1,
            marginTop: 24,
            background: `linear-gradient(90deg, transparent, ${color}99, transparent)`,
            opacity: lineOpacity,
          }} />

          {/* 副标题 */}
          {tagline && (
            <div style={{
              fontFamily: 'system-ui, -apple-system, sans-serif',
              fontWeight: 300,
              fontSize: 22,
              color,
              letterSpacing: '0.35em',
              textTransform: 'uppercase',
              opacity: taglineOpacity,
              transform: `translateY(${taglineY}px)`,
              marginTop: 20,
              userSelect: 'none',
            }}>
              {tagline}
            </div>
          )}
        </div>
      </AbsoluteFill>

      {/* 淡出黑场 */}
      <AbsoluteFill style={{ backgroundColor: '#000000', opacity: fadeOut, pointerEvents: 'none' }} />
    </AbsoluteFill>
  )
}
