/**
 * BG-002 · 粒子浮动背景-深色科技
 *
 * 资产 ID：BG-002-PARTICLE-FLOAT-DARK
 * 模块：M07_Background | 难度：L2 | 优先级：P0
 * 用法：叠在渐变背景之上，无缝循环
 *
 * 可替换参数（props）：
 *   particleColor  — 粒子颜色，默认 #00D4FF
 *   count          — 粒子数量，默认 80（建议范围 40–200）
 *   speed          — 漂浮速度倍率，默认 1.0
 *   maxSize        — 最大粒子半径（px，基于 1920 宽），默认 3
 *   opacity        — 整体透明度，默认 1.0
 *   bgColor        — 背景底色，默认透明（配合 GradientBackground 叠用）
 *
 * 注意：粒子位置基于索引确定性生成，保证 Remotion 帧间稳定。
 * 不使用 Math.random()，用 seeded 伪随机替代。
 */

import React from 'react'
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface ParticleBackgroundProps extends MotionComponentBaseProps {
  particleColor?: string
  count?: number
  maxSize?: number
  bgColor?: string
}

/** 确定性伪随机（避免帧间跳变） */
function seededRandom(seed: number): number {
  const x = Math.sin(seed + 1) * 10000
  return x - Math.floor(x)
}

interface Particle {
  x: number       // 初始 X 位置（0–100%）
  y: number       // 初始 Y 位置（0–100%）
  size: number    // 半径（px）
  speedX: number  // 水平漂移速度（每帧 %）
  speedY: number  // 垂直漂移速度（每帧 %）
  phase: number   // 相位偏移（0–2π），让各粒子不同步
  opacity: number // 单粒子基础透明度
}

function buildParticles(count: number, maxSize: number): Particle[] {
  return Array.from({ length: count }, (_, i) => {
    const r = (n: number) => seededRandom(i * 13 + n)
    return {
      x: r(0) * 100,
      y: r(1) * 100,
      size: r(2) * maxSize + 0.5,
      speedX: (r(3) - 0.5) * 0.015,
      speedY: -(r(4) * 0.02 + 0.005), // 主要向上漂
      phase: r(5) * Math.PI * 2,
      opacity: r(6) * 0.6 + 0.2,      // 0.2–0.8
    }
  })
}

export function ParticleBackground({
  particleColor = '#FFFFFF',
  count = 80,
  maxSize = 3,
  bgColor = 'transparent',
  speed = 1.0,
  opacity = 1,
}: ParticleBackgroundProps) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()

  // 粒子列表只计算一次（依赖 count/maxSize）
  const particles = React.useMemo(
    () => buildParticles(count, maxSize),
    [count, maxSize]
  )

  const t = frame * speed

  return (
    <AbsoluteFill style={{ opacity, backgroundColor: bgColor }}>
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: 'absolute', inset: 0 }}
      >
        <defs>
          {/* 粒子发光滤镜：高斯模糊层叠加在原始圆上，模拟光晕 */}
          <filter id="particle-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g filter="url(#particle-glow)">
          {particles.map((p, i) => {
            // 当前帧中粒子的实际位置（% 转 px）
            const px = ((p.x + p.speedX * t * 100 + 200) % 100) * (width / 100)
            // 垂直：向上漂浮，超出顶部则从底部重现
            const py = ((p.y + p.speedY * t * 100 + 200) % 100) * (height / 100)

            // 闪烁：sin 波形控制透明度
            const flicker = 0.5 + 0.5 * Math.sin(t * 0.05 + p.phase)
            const alpha = p.opacity * flicker

            return (
              <circle
                key={i}
                cx={px}
                cy={py}
                r={p.size}
                fill={particleColor}
                opacity={alpha}
              />
            )
          })}
        </g>
      </svg>
    </AbsoluteFill>
  )
}
