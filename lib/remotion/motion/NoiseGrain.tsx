/**
 * BG-003 · 噪声颗粒叠层-胶片质感
 *
 * 资产 ID：BG-003-NOISE-GRAIN-OVERLAY
 * 模块：M07_Background | 难度：L1 | 优先级：P1
 * 用法：叠在最顶层（高 z-index），增加质感，透明通道叠层
 *
 * 原理：
 *   用 SVG feTurbulence 生成噪声纹理，每帧更新 seed 模拟胶片颗粒。
 *   比 Canvas 方案更轻量，Remotion 服务端渲染友好。
 *
 * 可替换参数：
 *   intensity     — 颗粒强度（0–1），默认 0.12（影响对比度）
 *   grainSize     — 颗粒大小（turbulence baseFrequency），默认 0.65
 *   monochrome    — true=黑白颗粒，false=彩色颗粒，默认 true
 *   blendMode     — CSS mix-blend-mode，默认 'overlay'
 *   speed         — 颗粒变化速度倍率（seed步进），默认 1.0
 *   opacity       — 整体透明度倍率，默认 1.0（建议叠用时设 0.5–1.0）
 */

import React from 'react'
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface NoiseGrainProps extends MotionComponentBaseProps {
  intensity?: number
  grainSize?: number
  monochrome?: boolean
  blendMode?: React.CSSProperties['mixBlendMode']
}

export function NoiseGrain({
  intensity = 0.12,
  grainSize = 0.65,
  monochrome = true,
  blendMode = 'overlay',
  speed = 1.0,
  opacity = 1,
}: NoiseGrainProps) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()

  // 每帧用不同 seed，产生颗粒"随机"变化感
  const seed = Math.floor(frame * speed) % 1000

  // 唯一 filter id（避免多实例冲突）
  const filterId = `grain-${seed}`

  // intensity 控制 feColorMatrix 的对比度增强系数
  // 值越大，颗粒越明显（建议 0.05–0.3）
  const contrast = 1 + intensity * 8

  return (
    <AbsoluteFill
      style={{
        opacity,
        mixBlendMode: blendMode,
        pointerEvents: 'none',
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: 'absolute', inset: 0 }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id={filterId} x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency={grainSize}
              numOctaves={4}
              seed={seed}
              stitchTiles="stitch"
              result="noise"
            />
            {monochrome ? (
              // 黑白：将 noise 转为灰度
              <feColorMatrix
                type="saturate"
                values="0"
                in="noise"
                result="grayNoise"
              />
            ) : null}
            {/* 对比度增强：让颗粒更清晰可见 */}
            <feColorMatrix
              type="matrix"
              in={monochrome ? 'grayNoise' : 'noise'}
              values={`
                ${contrast} 0 0 0 ${-(contrast - 1) / 2}
                0 ${contrast} 0 0 ${-(contrast - 1) / 2}
                0 0 ${contrast} 0 ${-(contrast - 1) / 2}
                0 0 0 1 0
              `}
              result="boosted"
            />
          </filter>
        </defs>
        {/* fill="white" 确保颗粒在 overlay 混合模式下正确呈现 */}
        <rect
          width={width}
          height={height}
          fill="white"
          filter={`url(#${filterId})`}
          opacity={intensity}
        />
      </svg>
    </AbsoluteFill>
  )
}
