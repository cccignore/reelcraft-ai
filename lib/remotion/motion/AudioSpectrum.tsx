/**
 * AV-001 · 音频频谱可视化
 *
 * 资产 ID：AV-001-AUDIO-SPECTRUM-BAR
 * 模块：M11_AudioViz | 难度：L2 | 优先级：P0
 * 用法：传入音频文件路径，实时渲染频率柱状图；不传 src 时自动进入演示模式
 *
 * 依赖：@remotion/media-utils
 *
 * 可替换参数：
 *   src            — 音频文件路径（staticFile('music.mp3')），可选
 *   numberOfSamples — 频段数量，必须是 2 的幂次，默认 64
 *   color          — 柱颜色，默认 #E8F4FD（冷白）
 *   accentColor    — 高亮峰值颜色，默认 #60AFFF（天蓝）
 *   barGap         — 柱间距（px），默认 2
 *   mirror         — 是否左右镜像，默认 true（更对称好看）
 *   rounded        — 柱顶是否圆角，默认 true
 *   height         — 可视化区域高度占比（0-1），默认 0.4
 *   align          — 垂直对齐：'bottom' | 'center'，默认 'bottom'
 *   smoothing      — 柱高平滑系数（0-1），0=无平滑，默认 0.7（视觉更流畅）
 */

import React from 'react'
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'
import {
  useWindowedAudioData,
  visualizeAudio,
} from '@remotion/media-utils'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface AudioSpectrumProps extends MotionComponentBaseProps {
  /** 音频文件路径，使用 staticFile('music.mp3')；不传则进入演示模式 */
  src?: string
  numberOfSamples?: 32 | 64 | 128 | 256 | 512
  accentColor?: string
  barGap?: number
  mirror?: boolean
  rounded?: boolean
  /** 频谱区域高度占画面的比例 0-1 */
  barHeightRatio?: number
  align?: 'bottom' | 'center'
  smoothing?: number
}

// ── 演示模式（无音频）──────────────────────────────────────────────────────────

function AudioSpectrumDemo({
  numberOfSamples = 64,
  color = '#E8F4FD',
  accentColor = '#60AFFF',
  barGap = 3,
  mirror = true,
  rounded = true,
  barHeightRatio = 0.4,
  align = 'bottom',
  opacity = 1,
}: Omit<AudioSpectrumProps, 'src'>) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()

  const n = numberOfSamples
  const bars = Array.from({ length: n }, (_, i) => {
    const phase = (i / n) * Math.PI * 4
    const t = frame / 30
    return Math.abs(Math.sin(phase + t * 2.1) * 0.6 + Math.sin(phase * 0.5 + t * 1.3) * 0.4)
  })

  const vizBars = mirror ? [...bars].reverse().concat(bars) : bars
  const totalBars = vizBars.length
  const barW = (width - barGap * (totalBars - 1)) / totalBars
  const maxBarH = height * barHeightRatio
  const baseY = align === 'bottom' ? height : height / 2 + maxBarH / 2

  return (
    <AbsoluteFill style={{ opacity, pointerEvents: 'none' }}>
      <svg width={width} height={height} style={{ display: 'block' }}>
        <defs>
          <linearGradient id="spectrum-grad" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor={color} stopOpacity={0.9} />
            <stop offset="60%" stopColor={color} stopOpacity={0.7} />
            <stop offset="100%" stopColor={accentColor} stopOpacity={1} />
          </linearGradient>
          <filter id="bar-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g filter="url(#bar-glow)">
          {vizBars.map((v, i) => {
            const barH = Math.max(2, v * maxBarH)
            const x = i * (barW + barGap)
            const y = baseY - barH
            return (
              <rect
                key={i}
                x={x}
                y={y}
                width={Math.max(1, barW)}
                height={barH}
                fill="url(#spectrum-grad)"
                rx={rounded ? Math.min(barW / 2, 3) : 0}
                ry={rounded ? Math.min(barW / 2, 3) : 0}
              />
            )
          })}
        </g>
      </svg>
    </AbsoluteFill>
  )
}

// ── 真实音频模式 ───────────────────────────────────────────────────────────────

let prevBars: number[] = []

function AudioSpectrumReal({
  src,
  numberOfSamples = 64,
  color = '#E8F4FD',
  accentColor = '#60AFFF',
  barGap = 3,
  mirror = true,
  rounded = true,
  barHeightRatio = 0.4,
  align = 'bottom',
  smoothing = 0.7,
  opacity = 1,
}: AudioSpectrumProps & { src: string }) {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()

  const { audioData, dataOffsetInSeconds } = useWindowedAudioData({
    src,
    frame,
    fps,
    windowInSeconds: 30,
  })

  if (!audioData) return null

  const frequencies = visualizeAudio({
    fps,
    frame,
    audioData,
    numberOfSamples,
    optimizeFor: 'speed',
    dataOffsetInSeconds,
  })

  const logScaled = frequencies.map((v) => {
    const minDb = -100
    const maxDb = -30
    const db = 20 * Math.log10(Math.max(v, 1e-5))
    return Math.max(0, Math.min(1, (db - minDb) / (maxDb - minDb)))
  })

  const smoothed = logScaled.map((v, i) => {
    const prev = prevBars[i] ?? 0
    const result = prev * smoothing + v * (1 - smoothing)
    prevBars[i] = result
    return result
  })

  const vizBars = mirror ? [...smoothed].reverse().concat(smoothed) : smoothed
  const totalBars = vizBars.length
  const barW = (width - barGap * (totalBars - 1)) / totalBars
  const maxBarH = height * barHeightRatio
  const baseY = align === 'bottom' ? height : height / 2 + maxBarH / 2

  return (
    <AbsoluteFill style={{ opacity, pointerEvents: 'none' }}>
      <svg width={width} height={height} style={{ display: 'block' }}>
        <defs>
          <linearGradient id="spectrum-grad" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor={color} stopOpacity={0.9} />
            <stop offset="60%" stopColor={color} stopOpacity={0.7} />
            <stop offset="100%" stopColor={accentColor} stopOpacity={1} />
          </linearGradient>
          <filter id="bar-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g filter="url(#bar-glow)">
          {vizBars.map((v, i) => {
            const barH = Math.max(2, v * maxBarH)
            const x = i * (barW + barGap)
            const y = baseY - barH
            return (
              <rect
                key={i}
                x={x}
                y={y}
                width={Math.max(1, barW)}
                height={barH}
                fill="url(#spectrum-grad)"
                rx={rounded ? Math.min(barW / 2, 3) : 0}
                ry={rounded ? Math.min(barW / 2, 3) : 0}
              />
            )
          })}
        </g>
      </svg>
    </AbsoluteFill>
  )
}

// ── 公开 API ──────────────────────────────────────────────────────────────────

export function AudioSpectrum({ src, ...props }: AudioSpectrumProps) {
  if (!src) return <AudioSpectrumDemo {...props} />
  return <AudioSpectrumReal src={src} {...props} />
}
