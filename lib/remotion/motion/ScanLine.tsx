import React from 'react'
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface ScanLineProps extends MotionComponentBaseProps {
  /** 线条高度（px） */
  lineHeight?: number
  /** 'loop' = 持续循环扫描，'once' = 只扫一次 */
  mode?: 'loop' | 'once'
  /** 是否同时渲染 CRT 水平扫描线纹理（老显示器感） */
  crtLines?: boolean
}

/**
 * MM-003 · ScanLine
 * 扫描线叠层：一道亮线从上至下扫过画面，制造监控/科技感。
 * 可叠加 CRT 水平线纹理增强复古感。
 */
export function ScanLine({
  color = '#FFFFFF',
  lineHeight = 4,
  opacity = 0.7,
  speed = 0.008,
  mode = 'loop',
  crtLines = false,
}: ScanLineProps) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()

  // 扫描线 Y 位置
  let progress = (frame * speed) % 1
  if (mode === 'once') {
    progress = Math.min(frame * speed, 1)
  }
  const y = progress * height

  // 扫描线发光效果：主线 + 上下渐变尾迹
  const glowHeight = lineHeight * 8

  return (
    <AbsoluteFill style={{ opacity, pointerEvents: 'none' }}>
      {/* CRT 纹理 */}
      {crtLines && (
        <svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }}>
          {Array.from({ length: Math.ceil(height / 4) }, (_, i) => (
            <line
              key={i}
              x1={0} y1={i * 4} x2={width} y2={i * 4}
              stroke="#000000" strokeWidth={1} opacity={0.15}
            />
          ))}
        </svg>
      )}

      {/* 扫描线主体 */}
      <svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }}>
        <defs>
          <linearGradient id="scanGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0} />
            <stop offset="40%" stopColor={color} stopOpacity={0.3} />
            <stop offset="50%" stopColor={color} stopOpacity={1} />
            <stop offset="60%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <rect
          x={0}
          y={y - glowHeight / 2}
          width={width}
          height={glowHeight}
          fill="url(#scanGrad)"
        />
        {/* 核心亮线 */}
        <rect
          x={0}
          y={y - lineHeight / 2}
          width={width}
          height={lineHeight}
          fill={color}
          opacity={0.9}
        />
      </svg>
    </AbsoluteFill>
  )
}
