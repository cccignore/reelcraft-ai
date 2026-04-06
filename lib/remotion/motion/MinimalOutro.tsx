/**
 * PK-005 · 极简淡出结尾
 *
 * 资产 ID：PK-005-MINIMAL-FADEOUT-OUTRO
 * 模块：M10_Package | 难度：L1 | 优先级：P1
 * 用法：视频最后一段，时长 60 帧（2s @ 30fps）
 *
 * 动效序列：
 *   0–18f   主标题淡入 + translateY（可选，留空则跳过）
 *   10–28f  装饰线从中心展开
 *   18–35f  副标题/标语淡入（可选）
 *   42–60f  整体淡出至黑
 *
 * 可替换参数（props）：
 *   titleText  — 结尾文字，默认 ''（留空不显示）
 *   tagline    — 副标语，默认 ''
 *   color      — 文字/线条颜色，默认 #FFFFFF
 *   bgColor    — 背景色，默认 #000000
 *   speed      — 速度倍率，默认 1.0
 *   opacity    — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'
import { ease } from './tokens'

interface MinimalOutroProps extends MotionComponentBaseProps {
  titleText?: string
  tagline?: string
  bgColor?: string
}

export function MinimalOutro({
  titleText = '',
  tagline = '',
  color = '#FFFFFF',
  bgColor = '#000000',
  speed = 1.0,
  opacity = 1,
}: MinimalOutroProps) {
  const frame = useCurrentFrame()
  const f = frame * speed

  // ── 主标题（0–18f）
  const titleOpacity = interpolate(f, [0, 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })
  const titleY = interpolate(f, [0, 18], [22, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })

  // ── 装饰线（10–30f）
  const lineW = interpolate(f, [10, 30], [0, 260], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })
  const lineOpacity = interpolate(f, [10, 22, 40, 52], [0, 0.5, 0.5, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── 副标题（18–35f）
  const taglineOpacity = interpolate(f, [18, 35], [0, 0.65], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })
  const taglineY = interpolate(f, [18, 35], [12, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })

  // ── 淡出至黑（42–60f）
  const fadeOut = interpolate(f, [42, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.exit,
  })

  return (
    <AbsoluteFill style={{ opacity }}>
      {/* 背景 */}
      <AbsoluteFill style={{ backgroundColor: bgColor }} />

      {/* 内容 */}
      <AbsoluteFill style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {/* 主标题 */}
        {titleText && (
          <div style={{
            fontFamily: '"Arial Black", "Helvetica Neue", Arial, sans-serif',
            fontWeight: 900,
            fontSize: 72,
            color,
            letterSpacing: '0.1em',
            lineHeight: 1,
            userSelect: 'none',
            opacity: titleOpacity,
            transform: `translateY(${titleY}px)`,
            textShadow: `0 0 40px ${color}22`,
          }}>
            {titleText}
          </div>
        )}

        {/* 装饰线 */}
        <div style={{
          width: lineW,
          height: 1,
          marginTop: titleText ? 20 : 0,
          background: `linear-gradient(90deg, transparent, ${color}66, transparent)`,
          opacity: lineOpacity,
        }} />

        {/* 副标题 */}
        {tagline && (
          <div style={{
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontWeight: 300,
            fontSize: 20,
            color,
            letterSpacing: '0.3em',
            textTransform: 'uppercase',
            userSelect: 'none',
            opacity: taglineOpacity,
            transform: `translateY(${taglineY}px)`,
            marginTop: 16,
          }}>
            {tagline}
          </div>
        )}
      </AbsoluteFill>

      {/* 淡出黑场 */}
      <AbsoluteFill style={{ backgroundColor: '#000000', opacity: fadeOut, pointerEvents: 'none' }} />
    </AbsoluteFill>
  )
}
