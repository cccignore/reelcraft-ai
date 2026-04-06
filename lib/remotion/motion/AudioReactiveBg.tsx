/**
 * AV-003 · 音频响应式背景
 *
 * 资产 ID：AV-003-AUDIO-REACTIVE-BG
 * 模块：M11_AudioViz | 难度：L2 | 优先级：P0
 * 用法：背景光晕随低频（Bass）强度实时脉动
 *
 * 依赖：@remotion/media-utils
 *
 * 效果原理：
 *   提取频谱低频段（bass），计算平均强度。
 *   Bass 越强，背景光晕越大、越亮，配合音乐节拍产生律动感。
 *
 * 可替换参数：
 *   src          — 音频文件路径
 *   bgColor      — 背景底色，默认 #050510（极深蓝黑）
 *   color        — 光晕主色，默认 #3A10E5（电光紫）
 *   accentColor  — 次光晕色，默认 #FF3CAC（霓虹粉）
 *   sensitivity  — Bass 灵敏度倍率，默认 1.0（越大反应越夸张）
 *   baseGlow     — 静止时光晕基础大小（占宽比），默认 0.3
 */

import React from 'react'
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'
import {
  useWindowedAudioData,
  visualizeAudio,
} from '@remotion/media-utils'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface AudioReactiveBgProps extends MotionComponentBaseProps {
  src: string
  bgColor?: string
  accentColor?: string
  sensitivity?: number
  baseGlow?: number
}

export function AudioReactiveBg({
  src,
  bgColor = '#050510',
  color = '#3A10E5',
  accentColor = '#FF3CAC',
  sensitivity = 1.0,
  baseGlow = 0.3,
  opacity = 1,
}: AudioReactiveBgProps) {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()

  const { audioData, dataOffsetInSeconds } = useWindowedAudioData({
    src,
    frame,
    fps,
    windowInSeconds: 30,
  })

  // 无音频数据时渲染静止版本
  const bassIntensity = React.useMemo(() => {
    if (!audioData) return 0
    const freqs = visualizeAudio({
      fps,
      frame,
      audioData,
      numberOfSamples: 128,
      optimizeFor: 'speed',
      dataOffsetInSeconds: dataOffsetInSeconds ?? 0,
    })
    // 低频段：前 1/4 的频段是 bass
    const bassFreqs = freqs.slice(0, 32)
    const avg = bassFreqs.reduce((s, v) => s + v, 0) / bassFreqs.length
    return Math.min(1, avg * sensitivity * 3)
  }, [audioData, frame, fps, sensitivity, dataOffsetInSeconds])

  // 静止模式（无音频时）用 frame 驱动柔和呼吸
  const breathe = interpolate(
    Math.sin(frame * 0.04),
    [-1, 1],
    [0, 0.15]
  )
  const effectiveIntensity = audioData ? bassIntensity : breathe

  // 光晕大小：静止时 baseGlow，beat 时膨胀
  const glowSize = baseGlow + effectiveIntensity * 0.45
  const glowSizePct = Math.round(glowSize * 100)

  // 光晕亮度
  const mainOpacity = 0.5 + effectiveIntensity * 0.45
  const accentOpacity = 0.25 + effectiveIntensity * 0.35

  // Beat 时偏移位置（轻微漂移，增加生动感）
  const driftX = 50 + Math.sin(frame * 0.02) * 8 * effectiveIntensity
  const driftY = 50 + Math.cos(frame * 0.015) * 6 * effectiveIntensity

  return (
    <AbsoluteFill style={{ opacity }}>
      {/* 深色底 */}
      <AbsoluteFill style={{ background: bgColor }} />

      {/* 主光晕：Bass 响应 */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(
            ellipse ${glowSizePct * 1.3}% ${glowSizePct}% at ${driftX}% ${driftY}%,
            ${color} 0%,
            ${color}80 30%,
            transparent 70%
          )`,
          mixBlendMode: 'screen',
          opacity: mainOpacity,
        }}
      />

      {/* 次光晕：偏角落，给层次感 */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(
            ellipse ${glowSizePct * 0.8}% ${glowSizePct * 0.7}% at ${100 - driftX * 0.6}% ${100 - driftY * 0.7}%,
            ${accentColor} 0%,
            transparent 65%
          )`,
          mixBlendMode: 'screen',
          opacity: accentOpacity,
        }}
      />

      {/* Beat 时短暂白闪（高强度才出现） */}
      {effectiveIntensity > 0.75 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(
              ellipse 40% 35% at 50% 50%,
              #ffffff40 0%,
              transparent 60%
            )`,
            mixBlendMode: 'overlay',
            opacity: (effectiveIntensity - 0.75) * 4,
          }}
        />
      )}
    </AbsoluteFill>
  )
}
