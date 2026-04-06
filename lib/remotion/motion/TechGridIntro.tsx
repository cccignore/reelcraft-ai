/**
 * PK-004 · 数据行情开场
 *
 * 资产 ID：PK-004-TECH-GRID-INTRO
 * 模块：M10_Package | 难度：L2 | 优先级：P1
 * 用法：视频第一段，时长 90 帧（3s @ 30fps）
 * 适用：Aicoin / 金融科技 / 行情类视频
 *
 * 动效序列：
 *   0–15f   暗色背景 + 网格线淡入
 *   5–35f   单道扫描线自上而下划过（一次性）
 *   20–40f  四角装饰框从角点展开
 *   18–45f  主标题从左 spring 入场
 *   35–55f  强调色下划线从中心展开
 *   45–65f  副标题淡入（可选）
 *   70–90f  整体淡出至黑
 *
 * 可替换参数（props）：
 *   titleText   — 主标题，默认 'MARKET'
 *   tagline     — 副标题，默认 ''
 *   color       — 主文字色，默认 #FFFFFF
 *   accentColor — 强调色（线条/扫描线），默认 #00D4FF
 *   bgColor     — 背景色，默认 #050a0f
 *   speed       — 速度倍率，默认 1.0
 *   opacity     — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'
import { ease } from './tokens'
import { GridLines } from './GridLines'

interface TechGridIntroProps extends MotionComponentBaseProps {
  titleText?: string
  tagline?: string
  accentColor?: string
  bgColor?: string
}

export function TechGridIntro({
  titleText = 'MARKET',
  tagline = '',
  color = '#FFFFFF',
  accentColor = '#00D4FF',
  bgColor = '#050a0f',
  speed = 1.0,
  opacity = 1,
}: TechGridIntroProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const f = frame * speed

  // ── 背景 + 网格（0–15f）
  const bgOpacity = interpolate(f, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })
  const gridOpacity = interpolate(f, [0, 20], [0, 0.15], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── 扫描线一次性划过（5–35f）
  const scanProgress = interpolate(f, [5, 35], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })
  const scanY = interpolate(scanProgress, [0, 1], [-2, 102]) // % 超出画面
  const scanOpacity = interpolate(scanProgress, [0, 0.05, 0.88, 1], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── 四角框展开（20–40f）
  const bracketProgress = interpolate(f, [20, 40], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })
  const bracketLen = bracketProgress * 32
  const bracketOpacity = interpolate(f, [20, 35, 65, 78], [0, 0.45, 0.45, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── 标题 spring 入场（18f 起，从左）
  const titleSpring = spring({
    frame: Math.max(0, f - 18),
    fps,
    config: { damping: 18, stiffness: 160, mass: 0.8 },
  })
  const titleX = interpolate(titleSpring, [0, 1], [-70, 0])
  const titleOpacity = interpolate(f, [18, 32], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── 强调色下划线（35–55f）
  const accentLineW = interpolate(f, [35, 55], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.enter,
  })
  const accentLineOpacity = interpolate(f, [35, 45, 65, 78], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ── 副标题（45–65f）
  const taglineOpacity = interpolate(f, [45, 65], [0, 0.8], {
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

  const corners = [
    { top: '26%', left: '16%', borderTop: true, borderLeft: true },
    { top: '26%', right: '16%', borderTop: true, borderRight: true },
    { bottom: '26%', left: '16%', borderBottom: true, borderLeft: true },
    { bottom: '26%', right: '16%', borderBottom: true, borderRight: true },
  ] as Array<{ top?: string; bottom?: string; left?: string; right?: string; borderTop?: boolean; borderBottom?: boolean; borderLeft?: boolean; borderRight?: boolean }>

  return (
    <AbsoluteFill style={{ opacity }}>
      {/* 背景 */}
      <AbsoluteFill style={{ backgroundColor: bgColor, opacity: bgOpacity }} />

      {/* 网格 */}
      <AbsoluteFill style={{ opacity: gridOpacity }}>
        <GridLines color={accentColor} cols={20} rows={11} opacity={1} scrollSpeed={0.3} />
      </AbsoluteFill>

      {/* 扫描线（单次划过） */}
      {scanProgress < 1 && (
        <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: `${scanY}%`,
            height: 2,
            background: `linear-gradient(90deg, transparent 0%, ${accentColor}cc 30%, ${accentColor} 50%, ${accentColor}cc 70%, transparent 100%)`,
            boxShadow: `0 0 14px ${accentColor}88`,
            opacity: scanOpacity,
          }} />
        </AbsoluteFill>
      )}

      {/* 四角装饰框 */}
      {corners.map((c, i) => (
        <div key={i} style={{
          position: 'absolute',
          width: bracketLen,
          height: bracketLen,
          opacity: bracketOpacity,
          ...(c.top !== undefined ? { top: c.top } : {}),
          ...(c.bottom !== undefined ? { bottom: c.bottom } : {}),
          ...(c.left !== undefined ? { left: c.left } : {}),
          ...(c.right !== undefined ? { right: c.right } : {}),
          borderTop: c.borderTop ? `1.5px solid ${accentColor}` : 'none',
          borderBottom: c.borderBottom ? `1.5px solid ${accentColor}` : 'none',
          borderLeft: c.borderLeft ? `1.5px solid ${accentColor}` : 'none',
          borderRight: c.borderRight ? `1.5px solid ${accentColor}` : 'none',
        }} />
      ))}

      {/* 主内容 */}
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
          transform: `translateX(${titleX}px)`,
          opacity: titleOpacity,
        }}>
          {/* 主标题 */}
          <div style={{
            fontFamily: '"Arial Black", Impact, sans-serif',
            fontWeight: 900,
            fontSize: 88,
            color,
            letterSpacing: '0.1em',
            lineHeight: 1,
            userSelect: 'none',
            textShadow: `0 0 40px ${accentColor}44, 0 2px 20px rgba(0,0,0,0.9)`,
          }}>
            {titleText}
          </div>

          {/* 强调色下划线 */}
          <div style={{
            height: 2,
            width: `${accentLineW * 100}%`,
            marginTop: 16,
            background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
            opacity: accentLineOpacity,
            boxShadow: `0 0 8px ${accentColor}88`,
          }} />

          {/* 副标题 */}
          {tagline && (
            <div style={{
              fontFamily: 'monospace',
              fontWeight: 400,
              fontSize: 18,
              color: accentColor,
              letterSpacing: '0.25em',
              textTransform: 'uppercase',
              opacity: taglineOpacity,
              marginTop: 18,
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
