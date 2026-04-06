/**
 * AV-002 · 音频波形线可视化
 *
 * 资产 ID：AV-002-AUDIO-WAVEFORM-LINE
 * 模块：M11_AudioViz | 难度：L2 | 优先级：P0
 * 用法：传入音频路径，渲染实时平滑波形线；不传 src 时自动进入演示模式
 *
 * 依赖：@remotion/media-utils
 *
 * 可替换参数：
 *   src            — 音频文件路径，可选
 *   numberOfSamples — 采样点数，默认 128
 *   color          — 波形颜色，默认 #FFFFFF
 *   strokeWidth    — 线宽，默认 3
 *   glowEffect     — 是否开启发光效果，默认 true
 *   windowInSeconds — 波形显示的时间窗口，默认 0.08s（~2帧）
 *   fillBelow      — 是否在波形下方填充渐变，默认 true
 *   amplitude      — 波形振幅倍率，默认 1.0
 */

import React from 'react'
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'
import {
  useWindowedAudioData,
  visualizeAudioWaveform,
  createSmoothSvgPath,
} from '@remotion/media-utils'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface AudioWaveformLineProps extends MotionComponentBaseProps {
  /** 音频文件路径；不传则进入演示模式 */
  src?: string
  numberOfSamples?: number
  strokeWidth?: number
  glowEffect?: boolean
  windowInSeconds?: number
  fillBelow?: boolean
  /** 振幅倍率，1.0=标准，2.0=夸张 */
  amplitude?: number
}

// ── 演示模式（无音频）──────────────────────────────────────────────────────────

function AudioWaveformLineDemo({
  numberOfSamples = 128,
  color = '#FFFFFF',
  strokeWidth = 3,
  glowEffect = true,
  fillBelow = true,
  amplitude = 1.0,
  opacity = 1,
}: Omit<AudioWaveformLineProps, 'src'>) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()

  const vizHeight = height * 0.3
  const centerY = height / 2
  const t = frame / 30

  const points = Array.from({ length: numberOfSamples }, (_, i) => {
    const x = (i / (numberOfSamples - 1)) * width
    const phase = (i / numberOfSamples) * Math.PI * 6
    const y = centerY + Math.sin(phase + t * 2.5) * vizHeight * amplitude * 0.5
    return { x, y }
  })

  // 简易 SVG path（折线）
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
  const fillPath = `${path} L${width},${centerY} L0,${centerY} Z`

  return (
    <AbsoluteFill style={{ opacity, pointerEvents: 'none' }}>
      <svg width={width} height={height} style={{ display: 'block' }}>
        <defs>
          <linearGradient id="wave-line-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
          {glowEffect && (
            <filter id="wave-glow" x="-5%" y="-50%" width="110%" height="200%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          )}
        </defs>
        {fillBelow && (
          <path d={fillPath} fill="url(#wave-line-fill)" />
        )}
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={glowEffect ? 'url(#wave-glow)' : undefined}
        />
      </svg>
    </AbsoluteFill>
  )
}

// ── 真实音频模式 ───────────────────────────────────────────────────────────────

function AudioWaveformLineReal({
  src,
  numberOfSamples = 128,
  color = '#FFFFFF',
  strokeWidth = 3,
  glowEffect = true,
  windowInSeconds = 0.08,
  fillBelow = true,
  amplitude = 1.0,
  opacity = 1,
}: AudioWaveformLineProps & { src: string }) {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()

  const { audioData, dataOffsetInSeconds } = useWindowedAudioData({
    src,
    frame,
    fps,
    windowInSeconds: 30,
  })

  if (!audioData) return null

  const waveform = visualizeAudioWaveform({
    fps,
    frame,
    audioData,
    numberOfSamples,
    windowInSeconds,
    dataOffsetInSeconds,
  })

  const vizHeight = height * 0.3
  const centerY = height / 2

  const points = waveform.map((y, i) => ({
    x: (i / (waveform.length - 1)) * width,
    y: centerY + y * vizHeight * amplitude,
  }))

  const path = createSmoothSvgPath({ points })
  const fillPath = `${path} L${width},${centerY} L0,${centerY} Z`

  return (
    <AbsoluteFill style={{ opacity, pointerEvents: 'none' }}>
      <svg width={width} height={height} style={{ display: 'block' }}>
        <defs>
          <linearGradient id="wave-line-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
          {glowEffect && (
            <filter id="wave-glow" x="-5%" y="-50%" width="110%" height="200%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          )}
        </defs>
        {fillBelow && (
          <path d={fillPath} fill="url(#wave-line-fill)" />
        )}
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={glowEffect ? 'url(#wave-glow)' : undefined}
        />
      </svg>
    </AbsoluteFill>
  )
}

// ── 公开 API ──────────────────────────────────────────────────────────────────

export function AudioWaveformLine({ src, ...props }: AudioWaveformLineProps) {
  if (!src) return <AudioWaveformLineDemo {...props} />
  return <AudioWaveformLineReal src={src} {...props} />
}
