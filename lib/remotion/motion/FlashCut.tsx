/**
 * TR-001 · 闪光硬切 Beat 转场
 *
 * 资产 ID：TR-001-CUT-FLASH-BEAT
 * 模块：M03_Transition | 难度：L1 | 优先级：P0
 *
 * 用法：
 *   放在两个 <Series.Sequence> 之间的过渡帧段。
 *   或直接叠在任意内容上，在 beatFrame 时触发。
 *
 * 可替换参数（props）：
 *   flashColor    — 闪光颜色，默认 #FFFFFF（白闪）
 *   holdFrames    — 闪光保持帧数，默认 2
 *   decayFrames   — 衰减帧数，默认 8
 *   beatFrame     — 触发闪光的帧位置，默认 0
 *   intensity     — 闪光强度（0–1），默认 1.0
 *   chromatic     — 是否启用色差分离效果，默认 true
 *   opacity       — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface FlashCutProps extends MotionComponentBaseProps {
  flashColor?: string
  holdFrames?: number
  decayFrames?: number
  beatFrame?: number
  intensity?: number
  chromatic?: boolean
}

export function FlashCut({
  flashColor = '#FFFFFF',
  holdFrames = 2,
  decayFrames = 8,
  beatFrame = 0,
  intensity = 1.0,
  chromatic = true,
  opacity = 1,
}: FlashCutProps) {
  const frame = useCurrentFrame()
  const relFrame = frame - beatFrame

  let flashOpacity = 0

  if (relFrame >= 0 && relFrame < holdFrames) {
    flashOpacity = intensity
  } else if (relFrame >= holdFrames && relFrame < holdFrames + decayFrames) {
    // cubic ease-out 衰减，更有电影感
    const t = (relFrame - holdFrames) / decayFrames
    flashOpacity = intensity * (1 - t * t * t)
  }

  if (flashOpacity <= 0) return null

  // 色差偏移量：仅在衰减阶段展开，峰值 6px
  const chromaticOffset = chromatic
    ? interpolate(
        relFrame,
        [0, holdFrames, holdFrames + decayFrames * 0.4, holdFrames + decayFrames],
        [0, 0, 6, 2],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
      )
    : 0

  return (
    <AbsoluteFill style={{ opacity: flashOpacity * opacity, pointerEvents: 'none' }}>
      {chromatic && chromaticOffset > 0.5 ? (
        <>
          {/* R 通道：右移 */}
          <AbsoluteFill
            style={{
              backgroundColor: '#FF0000',
              opacity: 0.28,
              transform: `translateX(${chromaticOffset}px)`,
              mixBlendMode: 'screen',
            }}
          />
          {/* B 通道：左移 */}
          <AbsoluteFill
            style={{
              backgroundColor: '#0000FF',
              opacity: 0.28,
              transform: `translateX(-${chromaticOffset}px)`,
              mixBlendMode: 'screen',
            }}
          />
          {/* 白色主体 */}
          <AbsoluteFill style={{ backgroundColor: flashColor, opacity: 0.75 }} />
        </>
      ) : (
        <AbsoluteFill style={{ backgroundColor: flashColor }} />
      )}
    </AbsoluteFill>
  )
}

/**
 * MultiFlashCut — 支持多个 beat 点的批量闪光
 */
interface MultiFlashCutProps extends Omit<FlashCutProps, 'beatFrame'> {
  beatFrames: number[]
}

export function MultiFlashCut({ beatFrames, ...rest }: MultiFlashCutProps) {
  const frame = useCurrentFrame()

  const lastBeat = beatFrames
    .filter(b => b <= frame)
    .sort((a, b) => b - a)[0]

  if (lastBeat === undefined) return null

  return <FlashCut {...rest} beatFrame={lastBeat} />
}
