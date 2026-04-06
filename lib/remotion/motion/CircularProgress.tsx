/**
 * DV-002 · 环形进度条
 *
 * 资产 ID：DV-002-CIRCULAR-PROGRESS
 * 模块：M06_DataViz | 难度：L1 | 优先级：P1
 * 用法：圆环从 0 动画到目标值，适合百分比、得分、指标展示
 *
 * 技术：stroke-dashoffset 驱动，从 12 点钟方向开始填充
 *
 * 可替换参数：
 *   value          — 目标值（0–100），默认 75
 *   color          — 进度弧颜色，默认 #60AFFF
 *   trackColor     — 底圈颜色，默认 #FFFFFF18
 *   strokeWidth    — 线宽，默认 18
 *   size           — 圆直径（px），默认 340
 *   showLabel      — 是否显示中心数字，默认 true
 *   label          — 自定义标签（空=显示百分比）
 *   sublabel       — 圆心下方副标签，默认 ''
 *   animationFrames — 动画帧数，默认 60（2s@30fps）
 *   delay          — 延迟帧数，默认 0
 *   capStyle       — 弧端：'round' | 'butt'，默认 'round'
 */

import React from 'react'
import {
  AbsoluteFill,
  interpolate,
  Easing,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface CircularProgressProps extends MotionComponentBaseProps {
  value?: number
  trackColor?: string
  strokeWidth?: number
  size?: number
  showLabel?: boolean
  label?: string
  sublabel?: string
  animationFrames?: number
  delay?: number
  capStyle?: 'round' | 'butt'
}

export function CircularProgress({
  value = 75,
  color = '#60AFFF',
  trackColor = 'rgba(255,255,255,0.18)',
  strokeWidth = 18,
  size = 340,
  showLabel = true,
  label,
  sublabel = '',
  animationFrames = 60,
  delay = 0,
  capStyle = 'round',
  opacity = 1,
}: CircularProgressProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const clamped = Math.max(0, Math.min(100, value))
  const radius = (size - strokeWidth) / 2
  const cx = size / 2
  const cy = size / 2
  const circumference = 2 * Math.PI * radius

  // 进度动画：ease-in-out，类似弹性填充感
  const progressRaw = interpolate(
    frame,
    [delay, delay + animationFrames],
    [0, clamped / 100],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.quad),
    }
  )

  // 数字跳动：spring 驱动，比线性计数更有活力
  const numericSpring = spring({
    frame: frame - delay,
    fps,
    config: { damping: 200 },
    durationInFrames: animationFrames,
  })
  const displayValue = Math.round(numericSpring * clamped)

  const dashoffset = circumference * (1 - progressRaw)

  // 整体淡入
  const containerOpacity = interpolate(
    frame,
    [delay, delay + 10],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  )

  const fontSize = size * 0.24
  const sublabelSize = size * 0.09

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: opacity * containerOpacity,
      }}
    >
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size}>
          <defs>
            {/* 进度弧渐变 */}
            <linearGradient id="progress-arc-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={1} />
              <stop offset="100%" stopColor={color} stopOpacity={0.6} />
            </linearGradient>
            {/* 发光滤镜 */}
            <filter id="arc-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle
            cx={cx}
            cy={cy}
            r={radius + strokeWidth * 0.55}
            fill="rgba(7,10,18,0.5)"
          />

          {/* 背景轨道圆 */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />

          {/* 进度弧（从 12 点钟开始：rotate -90） */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="url(#progress-arc-grad)"
            strokeWidth={strokeWidth}
            strokeLinecap={capStyle}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={dashoffset}
            transform={`rotate(-90 ${cx} ${cy})`}
            filter="url(#arc-glow)"
          />
        </svg>

        {/* 中心文字 */}
        {showLabel && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
            }}
          >
            <span
              style={{
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontWeight: 800,
                fontSize,
                color: '#FFFFFF',
                lineHeight: 1,
                letterSpacing: '-0.03em',
                textShadow: `0 0 ${size * 0.06}px ${color}55`,
              }}
            >
              {label ?? `${displayValue}%`}
            </span>
            {sublabel && (
              <span
                style={{
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                  fontWeight: 500,
                  fontSize: sublabelSize,
                  color: '#FFFFFF',
                  opacity: 0.72,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                }}
              >
                {sublabel}
              </span>
            )}
          </div>
        )}
      </div>
    </AbsoluteFill>
  )
}
