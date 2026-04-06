/**
 * DV-001 · 动态折线图
 *
 * 资产 ID：DV-001-ANIMATED-LINE-CHART
 * 模块：M06_DataViz | 难度：L2 | 优先级：P1
 * 用法：传入数据点，折线从左向右逐渐绘制
 *
 * 依赖：@remotion/paths（evolvePath 驱动路径动画）
 *
 * 可替换参数：
 *   data             — 数据点数组 [{value, label?}]
 *   color            — 折线颜色，默认 #60AFFF
 *   strokeWidth      — 线宽，默认 6
 *   showDots         — 是否显示数据点，默认 true
 *   showArea         — 是否填充线下区域，默认 true
 *   showGrid         — 是否显示网格，默认 true
 *   showLabels       — 是否显示 X 轴标签，默认 true
 *   animationFrames  — 动画时长（帧），默认 60
 *   padding          — 内边距（px），默认 64
 */

import React from 'react'
import {
  AbsoluteFill,
  interpolate,
  Easing,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

export interface ChartDataPoint {
  value: number
  label?: string
}

interface AnimatedLineChartProps extends MotionComponentBaseProps {
  data: ChartDataPoint[]
  strokeWidth?: number
  showDots?: boolean
  showArea?: boolean
  showGrid?: boolean
  showLabels?: boolean
  animationFrames?: number
  padding?: number
  gridColor?: string
  labelColor?: string
  dotColor?: string
}

export function AnimatedLineChart({
  data,
  color = '#60AFFF',
  strokeWidth = 6,
  showDots = true,
  showArea = true,
  showGrid = true,
  showLabels = true,
  animationFrames = 60,
  padding = 64,
  gridColor = '#FFFFFF',
  labelColor = '#FFFFFF',
  dotColor,
  opacity = 1,
}: AnimatedLineChartProps) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()

  if (!data || data.length < 2) return null

  const resolvedDotColor = dotColor ?? color

  // 改成更轻量的横向裁切 reveal，减少低帧率感
  const progress = interpolate(frame, [0, animationFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  })

  const chartW = width - padding * 2
  const chartH = height - padding * 2.15

  const values = data.map((d) => d.value)
  const minVal = Math.min(...values)
  const maxVal = Math.max(...values)
  const range = maxVal - minVal || 1

  // 数据点 → 画面坐标
  const points = data.map((d, i) => ({
    x: padding + (i / (data.length - 1)) * chartW,
    y: padding + chartH - ((d.value - minVal) / range) * chartH,
    label: d.label,
    value: d.value,
  }))

  // 保持折线路径，不再改成曲线
  const pathD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ')

  // 填充路径（封闭到底部）
  const fillPathD = `${pathD} L${points[points.length - 1].x},${padding + chartH} L${points[0].x},${padding + chartH} Z`

  // 网格线（Y 轴，4 条）
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    y: padding + t * chartH,
    value: maxVal - t * range,
  }))

  // 标签淡入（在折线到达该点后出现）
  const labelFadeFrames = 10

  return (
    <AbsoluteFill style={{ opacity, pointerEvents: 'none' }}>
      <svg width={width} height={height} style={{ display: 'block' }}>
        <defs>
          <linearGradient id="chart-area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.4} />
            <stop offset="100%" stopColor={color} stopOpacity={0.04} />
          </linearGradient>
          <filter id="dot-glow">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect
          x={padding - 18}
          y={padding - 18}
          width={chartW + 36}
          height={chartH + 36}
          rx={24}
          fill="rgba(7,10,18,0.48)"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={1}
        />

        {/* 网格线 */}
        {showGrid && gridLines.map((g, i) => (
          <line
            key={i}
            x1={padding}
            y1={g.y}
            x2={padding + chartW}
            y2={g.y}
            stroke={gridColor}
            strokeWidth={1}
            strokeOpacity={0.2}
            strokeDasharray="5 10"
          />
        ))}

        {/* 填充区域（在折线下方） */}
        {showArea && (
          <path
            d={fillPathD}
            fill="url(#chart-area-fill)"
            clipPath="url(#chart-clip)"
          />
        )}

        {/* 剪裁路径（跟随动画进度） */}
        <clipPath id="chart-clip">
          <rect
            x={padding - 12}
            y={0}
            width={24 + progress * chartW}
            height={height}
          />
        </clipPath>

        {/* 折线主体 */}
        <path
          d={pathD}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          clipPath="url(#chart-clip)"
        />

        {/* 数据点 */}
        {showDots && points.map((p, i) => {
          const dotProgress = interpolate(frame, [
            animationFrames * (i / data.length),
            animationFrames * (i / data.length) + labelFadeFrames,
          ], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
          return (
            <g key={i} filter="url(#dot-glow)" opacity={dotProgress}>
              <circle cx={p.x} cy={p.y} r={8} fill={resolvedDotColor} />
              <circle cx={p.x} cy={p.y} r={4} fill="#FFFFFF" opacity={0.96} />
            </g>
          )
        })}

        {/* X 轴标签 */}
        {showLabels && points.map((p, i) => {
          const labelProgress = interpolate(frame, [
            animationFrames * (i / data.length),
            animationFrames * (i / data.length) + labelFadeFrames,
          ], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
          return p.label ? (
            <text
              key={i}
              x={p.x}
              y={padding + chartH + 40}
              textAnchor="middle"
              fill={labelColor}
              fontSize={26}
              fontWeight={600}
              fontFamily="system-ui, -apple-system, sans-serif"
              opacity={labelProgress * 0.82}
            >
              {p.label}
            </text>
          ) : null
        })}
      </svg>
    </AbsoluteFill>
  )
}
