/**
 * DV-003 · K 线图
 *
 * 资产 ID：DV-003-CANDLESTICK-CHART-STD
 * 模块：M06_DataViz | 难度：L2 | 优先级：P0
 * 用法：展示价格走势 K 线动效，适合加密货币行情分析视频
 *
 * 动效序列：
 *   K 线从左→右逐根出现（stagger）
 *   每根：实体从中心向上下 scaleY 展开，影线跟随淡入
 *   出现瞬间顶部有高光闪烁
 *   收盘价折线跟随 K 线逐步连接
 *   坐标轴与价格标签在前 10f 整体淡入
 *
 * 可替换参数（props）：
 *   data            — CandleData[]，每项含 open/high/low/close/label?（必填）
 *   bullColor       — 阳线颜色，默认 #26A69A
 *   bearColor       — 阴线颜色，默认 #EF5350
 *   dojiColor       — 十字星颜色（open≈close），默认 #888888
 *   animationFrames — 总动画帧数，默认 60
 *   showVolume      — 是否显示底部成交量柱，默认 false
 *   showLabels      — 是否显示 X 轴标签，默认 true
 *   showGrid        — 是否显示横向网格线，默认 true
 *   showYAxis       — 是否显示 Y 轴价格标签，默认 true
 *   showCloseLine   — 是否显示收盘价连接折线，默认 true
 *   padding         — 内边距（px），默认 72
 *   speed           — 整体速度倍率，默认 1.0
 *   opacity         — 整体透明度，默认 1.0
 */

import React from 'react'
import { AbsoluteFill, interpolate, Easing, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

export interface CandleData {
  open: number
  high: number
  low: number
  close: number
  label?: string
  volume?: number
}

interface CandlestickChartProps extends MotionComponentBaseProps {
  data: CandleData[]
  bullColor?: string
  bearColor?: string
  dojiColor?: string
  animationFrames?: number
  showVolume?: boolean
  showLabels?: boolean
  showGrid?: boolean
  showYAxis?: boolean
  showCloseLine?: boolean
  padding?: number
}

export function CandlestickChart({
  data,
  bullColor = '#26A69A',
  bearColor = '#EF5350',
  dojiColor = '#888888',
  animationFrames = 60,
  showVolume = false,
  showLabels = true,
  showGrid = true,
  showYAxis = true,
  showCloseLine = true,
  padding = 72,
  speed = 1.0,
  opacity = 1,
}: CandlestickChartProps) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()
  const f = frame * speed

  if (!data || data.length === 0) return null

  // ── 布局尺寸 ──────────────────────────────────────────────────────────
  const yAxisWidth = showYAxis ? 84 : 0
  const volumeHeight = showVolume ? 88 : 0
  const xLabelHeight = showLabels ? 44 : 0

  const chartLeft = padding + yAxisWidth
  const chartTop = padding
  const chartWidth = width - chartLeft - padding
  const chartHeight = height - chartTop - padding - volumeHeight - xLabelHeight

  // ── 价格范围 ──────────────────────────────────────────────────────────
  const priceMax = Math.max(...data.map(d => d.high))
  const priceMin = Math.min(...data.map(d => d.low))
  const priceRange = priceMax - priceMin || 1
  const paddedMax = priceMax + priceRange * 0.06
  const paddedMin = priceMin - priceRange * 0.06
  const paddedRange = paddedMax - paddedMin

  const toY = (price: number) =>
    chartTop + chartHeight - ((price - paddedMin) / paddedRange) * chartHeight

  // ── 成交量 ────────────────────────────────────────────────────────────
  const volTop = chartTop + chartHeight + xLabelHeight
  const maxVolume = showVolume ? Math.max(...data.map(d => d.volume ?? 0), 1) : 1

  // ── K 线位置 ──────────────────────────────────────────────────────────
  const candleCount = data.length
  const slotWidth = chartWidth / candleCount
  const candleWidth = Math.max(10, slotWidth * 0.72)
  const stagger = animationFrames / candleCount

  // ── 坐标轴淡入 ───────────────────────────────────────────────────────
  const axisOpacity = interpolate(f, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map(t => ({
    y: chartTop + t * chartHeight,
    price: paddedMax - t * paddedRange,
  }))

  // ── 每根 K 线动效数据 ─────────────────────────────────────────────────
  const candles = data.map((d, i) => {
    const candleStart = i * stagger
    const candleEnd = candleStart + stagger * 0.85

    const bodyProgress = interpolate(f, [candleStart, candleEnd], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    })
    const wickProgress = interpolate(f, [candleStart + stagger * 0.25, candleEnd], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    // 出现时高光闪烁（持续 6f）
    const flashProgress = interpolate(f, [candleStart, candleStart + 6], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    const flashOpacity = interpolate(flashProgress, [0, 0.3, 1], [0, 1, 0])

    const isBull = d.close >= d.open
    const isDoji = Math.abs(d.close - d.open) / paddedRange < 0.002
    const candleColor = isDoji ? dojiColor : isBull ? bullColor : bearColor

    const cx = chartLeft + (i + 0.5) * slotWidth
    const bodyTop = toY(Math.max(d.open, d.close))
    const bodyBottom = toY(Math.min(d.open, d.close))
    const bodyHeight = Math.max(2, bodyBottom - bodyTop)
    const bodyCenterY = bodyTop + bodyHeight / 2

    const wickTop = toY(d.high)
    const wickBottom = toY(d.low)

    const vol = d.volume ?? 0
    const volBarHeight = showVolume ? ((vol / maxVolume) * (volumeHeight - 8)) * bodyProgress : 0

    return {
      cx, bodyTop, bodyHeight, bodyCenterY, bodyProgress,
      wickTop, wickBottom, wickProgress,
      flashOpacity,
      candleColor, candleWidth, isBull,
      closeY: toY(d.close),
      volBarHeight,
    }
  })

  // ── 收盘价折线路径（随 K 线逐步显示） ────────────────────────────────
  const closeLinePoints = candles
    .filter(c => c.bodyProgress > 0.5)
    .map(c => `${c.cx},${c.closeY}`)
  const closeLinePath = closeLinePoints.length >= 2
    ? `M${closeLinePoints.join(' L')}`
    : ''

  return (
    <AbsoluteFill style={{ opacity, pointerEvents: 'none' }}>
      <svg width={width} height={height} style={{ display: 'block' }}>
        <defs>
          {/* 阳线发光 */}
          <filter id="bull-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {/* 阴线发光 */}
          <filter id="bear-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {/* 收盘线发光 */}
          <filter id="line-glow" x="-10%" y="-100%" width="120%" height="300%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {/* 成交量渐变 */}
          {data.map((d, i) => {
            const c = d.close >= d.open ? bullColor : bearColor
            return (
              <linearGradient key={i} id={`vol-grad-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={c} stopOpacity={0.45} />
                <stop offset="100%" stopColor={c} stopOpacity={0.05} />
              </linearGradient>
            )
          })}
        </defs>

        {/* ── 暗色底板 ── */}
        <rect
          x={chartLeft - 8} y={chartTop - 8}
          width={chartWidth + 16} height={chartHeight + 16}
          fill="rgba(4,7,14,0.62)"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={1}
          rx={10}
          opacity={axisOpacity}
        />

        {/* ── 网格线 ── */}
        {showGrid && (
          <g opacity={axisOpacity}>
            {gridLines.map((g, i) => (
              <line
                key={i}
                x1={chartLeft} y1={g.y}
                x2={chartLeft + chartWidth} y2={g.y}
                stroke="#FFFFFF"
                strokeWidth={0.8}
                strokeOpacity={0.12}
                strokeDasharray="6 10"
              />
            ))}
          </g>
        )}

        {/* ── Y 轴价格标签 ── */}
        {showYAxis && (
          <g opacity={axisOpacity}>
            {gridLines.map((g, i) => (
              <text
                key={i}
                x={chartLeft - 12}
                y={g.y + 5}
                textAnchor="end"
                fill="#FFFFFF"
                fillOpacity={0.48}
                fontSize={20}
                fontWeight={600}
                fontFamily='"SF Mono", "Fira Code", monospace'
              >
                {g.price >= 1000
                  ? g.price.toLocaleString('en', { maximumFractionDigits: 0 })
                  : g.price.toFixed(2)}
              </text>
            ))}
          </g>
        )}

        {/* ── 收盘价折线 ── */}
        {showCloseLine && closeLinePath && (
          <path
            d={closeLinePath}
            fill="none"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="4 6"
            filter="url(#line-glow)"
          />
        )}

        {/* ── K 线主体 ── */}
        {candles.map((c, i) => (
          <g
            key={i}
            filter={c.isBull ? 'url(#bull-glow)' : 'url(#bear-glow)'}
          >
            {/* 影线 */}
            <line
              x1={c.cx} y1={c.wickTop}
              x2={c.cx} y2={c.wickBottom}
              stroke={c.candleColor}
              strokeWidth={2.5}
              opacity={c.wickProgress * 0.92}
            />

            {/* 实体：从中心向上下展开 */}
            <rect
              x={c.cx - c.candleWidth / 2}
              y={c.bodyCenterY - (c.bodyHeight / 2) * c.bodyProgress}
              width={c.candleWidth}
              height={c.bodyHeight * c.bodyProgress}
              fill={c.candleColor}
              rx={2}
            />

            {/* 出现高光闪烁 */}
            {c.flashOpacity > 0 && (
              <rect
                x={c.cx - c.candleWidth / 2}
                y={c.bodyCenterY - (c.bodyHeight / 2) * c.bodyProgress}
                width={c.candleWidth}
                height={(c.bodyHeight * c.bodyProgress) * 0.35}
                fill="rgba(255,255,255,0.55)"
                rx={1.5}
                opacity={c.flashOpacity}
              />
            )}
          </g>
        ))}

        {/* ── X 轴标签 ── */}
        {showLabels && (
          <g opacity={axisOpacity}>
            {data.map((d, i) => {
              if (!d.label) return null
              const cx = chartLeft + (i + 0.5) * slotWidth
              return (
                <text
                  key={i}
                  x={cx}
                  y={chartTop + chartHeight + 28}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fillOpacity={0.55}
                  fontSize={19}
                  fontWeight={600}
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  {d.label}
                </text>
              )
            })}
          </g>
        )}

        {/* ── 成交量柱 ── */}
        {showVolume && candles.map((c, i) => (
          <rect
            key={i}
            x={c.cx - c.candleWidth / 2}
            y={volTop + (volumeHeight - 8) - c.volBarHeight}
            width={c.candleWidth}
            height={c.volBarHeight}
            fill={`url(#vol-grad-${i})`}
            rx={1}
          />
        ))}

        {/* ── 底部基线 ── */}
        <line
          x1={chartLeft} y1={chartTop + chartHeight}
          x2={chartLeft + chartWidth} y2={chartTop + chartHeight}
          stroke="#FFFFFF"
          strokeWidth={1}
          strokeOpacity={axisOpacity * 0.24}
        />
      </svg>
    </AbsoluteFill>
  )
}
