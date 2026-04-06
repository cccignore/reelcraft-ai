'use client'

/**
 * ElementInspector — 选中图层的属性编辑面板
 * 分为三区：几何（位置/大小）、内容（按图层类型）、动画（三段式）
 */

import { useState, useRef, useCallback } from 'react'
import { StudioLayer, LayerContent } from '@/lib/studio/types'
import { TripleAnimationPicker } from './animation-picker'

// ── 通用小组件 ────────────────────────────────────────────────────────────────

function SectionTitle({ label }: { label: string }) {
  return (
    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1.5">
      {label}
    </p>
  )
}

function NumInput({
  label,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  label: string
  value: number
  min?: number
  max?: number
  suffix?: string
  onChange: (v: number) => void
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] text-gray-400 dark:text-gray-500 w-5 flex-shrink-0">{label}</span>
      <div className="relative flex-1">
        <input
          type="number"
          value={Math.round(value)}
          min={min}
          max={max}
          onChange={(e) => {
            const v = parseFloat(e.target.value)
            if (!Number.isNaN(v)) onChange(v)
          }}
          className="w-full border border-gray-200 dark:border-gray-700 rounded-md px-2 py-1 text-[11px] bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-violet-400 pr-5"
        />
        {suffix && (
          <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
    </div>
  )
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] text-gray-400 dark:text-gray-500 flex-1">{label}</span>
      <div className="flex items-center gap-1">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-5 h-5 rounded cursor-pointer border border-gray-200 dark:border-gray-700 p-0"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-16 border border-gray-200 dark:border-gray-700 rounded-md px-1.5 py-0.5 text-[10px] bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-violet-400 font-mono"
        />
      </div>
    </div>
  )
}

// ── 几何区 ────────────────────────────────────────────────────────────────────

type DragDir = 'move' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw'

interface DragState {
  dir: DragDir
  mouseStartX: number
  mouseStartY: number
  layerStart: { x: number; y: number; width: number; height: number }
}

const POSITION_PRESETS: [string, number, number][] = [
  ['↖', 0, 0], ['↑', 25, 0], ['↗', 75, 0],
  ['←', 0, 25], ['·', 25, 25], ['→', 75, 25],
  ['↙', 0, 75], ['↓', 25, 75], ['↘', 75, 75],
]

const SIZE_PRESETS: [string, number, number][] = [
  ['小', 25, 50],
  ['中', 50, 50],
  ['全', 100, 100],
]

const HANDLES: [DragDir, string, string][] = [
  ['nw', '-top-1.5 -left-1.5',                       'nw-resize'],
  ['n',  '-top-1.5 left-1/2 -translate-x-1/2',       'ns-resize'],
  ['ne', '-top-1.5 -right-1.5',                      'ne-resize'],
  ['e',  'top-1/2 -right-1.5 -translate-y-1/2',      'ew-resize'],
  ['se', '-bottom-1.5 -right-1.5',                   'se-resize'],
  ['s',  '-bottom-1.5 left-1/2 -translate-x-1/2',    'ns-resize'],
  ['sw', '-bottom-1.5 -left-1.5',                    'sw-resize'],
  ['w',  'top-1/2 -left-1.5 -translate-y-1/2',       'ew-resize'],
]

function GeometrySection({ layer, onChange }: { layer: StudioLayer; onChange: (patch: Partial<StudioLayer>) => void }) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)

  const toPercent = useCallback((clientX: number, clientY: number) => {
    if (!canvasRef.current) return { px: 0, py: 0 }
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      px: ((clientX - rect.left) / rect.width) * 100,
      py: ((clientY - rect.top) / rect.height) * 100,
    }
  }, [])

  const startDrag = (dir: DragDir, e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    const { px, py } = toPercent(e.clientX, e.clientY)
    dragRef.current = {
      dir,
      mouseStartX: px,
      mouseStartY: py,
      layerStart: { x: layer.x, y: layer.y, width: layer.width, height: layer.height },
    }
  }

  const onMouseMove = (e: React.MouseEvent) => {
    const drag = dragRef.current
    if (!drag) return
    const { px, py } = toPercent(e.clientX, e.clientY)
    const dx = px - drag.mouseStartX
    const dy = py - drag.mouseStartY
    const { x, y, width, height } = drag.layerStart
    const patch: Partial<StudioLayer> = {}
    switch (drag.dir) {
      case 'move': patch.x = Math.round(x + dx); patch.y = Math.round(y + dy); break
      case 'n':    patch.y = Math.round(y + dy); patch.height = Math.max(5, Math.round(height - dy)); break
      case 's':    patch.height = Math.max(5, Math.round(height + dy)); break
      case 'w':    patch.x = Math.round(x + dx); patch.width = Math.max(5, Math.round(width - dx)); break
      case 'e':    patch.width = Math.max(5, Math.round(width + dx)); break
      case 'nw':   patch.x = Math.round(x + dx); patch.y = Math.round(y + dy); patch.width = Math.max(5, Math.round(width - dx)); patch.height = Math.max(5, Math.round(height - dy)); break
      case 'ne':   patch.y = Math.round(y + dy); patch.width = Math.max(5, Math.round(width + dx)); patch.height = Math.max(5, Math.round(height - dy)); break
      case 'sw':   patch.x = Math.round(x + dx); patch.width = Math.max(5, Math.round(width - dx)); patch.height = Math.max(5, Math.round(height + dy)); break
      case 'se':   patch.width = Math.max(5, Math.round(width + dx)); patch.height = Math.max(5, Math.round(height + dy)); break
    }
    onChange(patch)
  }

  const stopDrag = () => { dragRef.current = null }

  return (
    <div className="space-y-2">
      <SectionTitle label="位置与大小" />

      {/* 缩略画布（overlay 全屏叠层只展示位置，不支持 resize） */}
      <div
        ref={canvasRef}
        className="relative w-full rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 select-none"
        style={{ aspectRatio: '16/9', cursor: 'default' }}
        onMouseMove={onMouseMove}
        onMouseUp={stopDrag}
        onMouseLeave={stopDrag}
      >
        {/* 元素框 + 拖动/resize */}
        <div
          className="absolute border-2 border-violet-500 bg-violet-400/10"
          style={{
            left: `${layer.x}%`,
            top: `${layer.y}%`,
            width: `${layer.width}%`,
            height: `${layer.height}%`,
            cursor: layer.type === 'overlay' ? 'default' : 'move',
          }}
          onMouseDown={layer.type === 'overlay' ? undefined : (e) => startDrag('move', e)}
        >
          {layer.type !== 'overlay' && HANDLES.map(([dir, pos, cur]) => (
            <div
              key={dir}
              className={`absolute w-2.5 h-2.5 rounded-sm bg-white border-2 border-violet-500 shadow ${pos}`}
              style={{ cursor: cur }}
              onMouseDown={(e) => startDrag(dir, e)}
            />
          ))}
        </div>
      </div>

      {/* 九宫格快速定位 */}
      <div className="grid grid-cols-3 gap-0.5">
        {POSITION_PRESETS.map(([label, x, y]) => {
          const active = Math.round(layer.x) === x && Math.round(layer.y) === y
          return (
            <button
              key={label}
              onClick={() => onChange({ x, y })}
              className={`py-1 rounded text-[11px] transition-colors ${
                active
                  ? 'bg-violet-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>

      {/* 大小快捷选（overlay 全屏叠层不支持 resize） */}
      {layer.type !== 'overlay' && (
        <div className="flex gap-1">
          {SIZE_PRESETS.map(([label, w, h]) => {
            const active = Math.round(layer.width) === w && Math.round(layer.height) === h
            return (
              <button
                key={label}
                onClick={() => onChange({ width: w, height: h })}
                className={`flex-1 py-1 rounded text-[11px] transition-colors ${
                  active
                    ? 'bg-violet-500 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}

      {/* 透明度 */}
      <div className="flex items-center gap-2">
        <span className="text-[10px] text-gray-400 dark:text-gray-500 w-8 flex-shrink-0">透明</span>
        <input
          type="range" min={0} max={100}
          value={Math.round((layer.opacity ?? 1) * 100)}
          onChange={(e) => onChange({ opacity: parseInt(e.target.value) / 100 })}
          className="flex-1 accent-violet-500"
        />
        <span className="text-[10px] text-gray-400 w-6 text-right">{Math.round((layer.opacity ?? 1) * 100)}%</span>
      </div>
    </div>
  )
}

// ── 内容区（按类型） ──────────────────────────────────────────────────────────

function TextContentSection({
  content,
  onChange,
}: {
  content: Extract<LayerContent, { type: 'text' }>
  onChange: (c: Extract<LayerContent, { type: 'text' }>) => void
}) {
  return (
    <div className="space-y-2">
      <SectionTitle label="文字内容" />
      <textarea
        value={content.text}
        rows={3}
        onChange={(e) => onChange({ ...content, text: e.target.value })}
        className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-[12px] bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-violet-400 resize-none"
      />
      <div className="grid grid-cols-2 gap-1.5">
        <NumInput label="字号" value={content.fontSize ?? 48} min={8} max={200} suffix="px" onChange={(v) => onChange({ ...content, fontSize: v })} />
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-gray-400 dark:text-gray-500">对齐</span>
          <div className="flex gap-0.5">
            {(['left', 'center', 'right'] as const).map((align) => (
              <button
                key={align}
                onClick={() => onChange({ ...content, textAlign: align })}
                className={`px-1.5 py-0.5 rounded text-[10px] transition-colors ${
                  (content.textAlign ?? 'left') === align
                    ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-300'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {align === 'left' ? '左' : align === 'center' ? '中' : '右'}
              </button>
            ))}
          </div>
        </div>
      </div>
      <ColorInput
        label="文字颜色"
        value={content.color ?? '#ffffff'}
        onChange={(v) => onChange({ ...content, color: v })}
      />
    </div>
  )
}

function BackgroundContentSection({
  content,
  onChange,
}: {
  content: Extract<LayerContent, { type: 'background' }>
  onChange: (c: Extract<LayerContent, { type: 'background' }>) => void
}) {
  const BG_OPTIONS = [
    { id: '',                          label: '纯色' },
    { id: 'BG-001-GRADIENT-FLOW-STD', label: '渐变流动' },
    { id: 'BG-002-PARTICLE-FLOAT-DARK',label: '粒子漂浮' },
    { id: 'BG-003-NOISE-GRAIN-OVERLAY',label: '噪点颗粒' },
    { id: 'BG-004-GRID-LINES-TECH',    label: '科技网格' },
    { id: 'BG-005-WAVE-FLOW-AUDIO',    label: '声波涌动' },
    { id: 'BG-006-FLOATING-ORBS-3D',   label: '3D 光球' },
    { id: 'AV-003-AUDIO-REACTIVE-BG',  label: '音频反应' },
  ]

  return (
    <div className="space-y-2">
      <SectionTitle label="背景样式" />
      <select
        value={content.motionAssetId ?? ''}
        onChange={(e) => onChange({ ...content, motionAssetId: e.target.value || undefined })}
        className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-[11px] bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-violet-400"
      >
        {BG_OPTIONS.map((o) => (
          <option key={o.id} value={o.id}>{o.label}</option>
        ))}
      </select>
      {!content.motionAssetId && (
        <ColorInput
          label="背景色"
          value={content.color ?? '#1a1a2e'}
          onChange={(v) => onChange({ ...content, color: v })}
        />
      )}
    </div>
  )
}

function ImageContentSection({
  content,
  onChange,
  onGenerateVideo,
}: {
  content: Extract<LayerContent, { type: 'image' }>
  onChange: (c: Extract<LayerContent, { type: 'image' }>) => void
  onGenerateVideo?: () => void
}) {
  return (
    <div className="space-y-2">
      <SectionTitle label="图片设置" />
      <div className="flex items-center gap-1.5">
        <span className="text-[10px] text-gray-400 dark:text-gray-500">适配</span>
        {(['cover', 'contain', 'fill'] as const).map((fit) => (
          <button
            key={fit}
            onClick={() => onChange({ ...content, objectFit: fit })}
            className={`flex-1 py-1 rounded text-[10px] transition-colors ${
              (content.objectFit ?? 'cover') === fit
                ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-300'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            {fit}
          </button>
        ))}
      </div>
      {onGenerateVideo && (
        <button
          onClick={onGenerateVideo}
          className="w-full py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white text-[11px] font-semibold transition-colors flex items-center justify-center gap-1.5"
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
          图片 → 生成视频
        </button>
      )}
    </div>
  )
}

// ── 资产参数编辑（按 assetId 分支） ──────────────────────────────────────────

const INPUT_CLS = 'w-full border border-gray-200 dark:border-gray-700 rounded px-2 py-1 text-[11px] bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-violet-400'

function FieldLabel({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="flex items-center justify-between mb-0.5">
      <label className="text-[10px] text-gray-400">{label}</label>
      {hint && <span className="text-[10px] text-gray-300 dark:text-gray-600">{hint}</span>}
    </div>
  )
}

function AssetParams({
  assetId,
  params,
  onChange,
}: {
  assetId: string
  params?: Record<string, unknown>
  onChange: (params: Record<string, unknown>) => void
}) {
  // ── DV-001 折线图 ──────────────────────────────────────────────────────────
  if (assetId === 'DV-001-ANIMATED-LINE-CHART') {
    const DEFAULT_DATA = [20, 55, 38, 72, 60, 90]
    const points: number[] = Array.isArray(params?.data) && (params.data as number[]).length > 0
      ? (params.data as number[])
      : DEFAULT_DATA
    const color = typeof params?.color === 'string' ? params.color : '#60AFFF'
    const updatePoint = (i: number, val: string) => {
      const next = [...points]
      next[i] = parseFloat(val) || 0
      onChange({ ...params, data: next })
    }
    const addPoint = () => {
      if (points.length >= 8) return
      onChange({ ...params, data: [...points, points[points.length - 1] ?? 50] })
    }
    const removePoint = (i: number) => {
      if (points.length <= 2) return
      onChange({ ...params, data: points.filter((_, idx) => idx !== i) })
    }
    return (
      <div className="space-y-2">
        <div>
          <div className="flex items-center justify-between mb-1">
            <FieldLabel label="数据点" />
            <button
              onClick={addPoint}
              disabled={points.length >= 8}
              className="text-[10px] px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 disabled:opacity-30"
            >+ 添加</button>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {points.map((v, i) => (
              <div key={i} className="relative">
                <input
                  type="number"
                  defaultValue={v}
                  key={`${i}-${v}`}
                  onBlur={(e) => updatePoint(i, e.target.value)}
                  className="w-full border border-gray-200 dark:border-gray-700 rounded px-1 py-0.5 text-[11px] bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-violet-400 text-center pr-3"
                />
                {points.length > 2 && (
                  <button
                    onClick={() => removePoint(i)}
                    className="absolute right-0.5 top-1/2 -translate-y-1/2 text-[9px] text-gray-300 hover:text-red-400 leading-none"
                  >×</button>
                )}
              </div>
            ))}
          </div>
        </div>
        <ColorInput label="折线颜色" value={color} onChange={(v) => onChange({ ...params, color: v })} />
      </div>
    )
  }

  // ── DV-002 圆形进度 ────────────────────────────────────────────────────────
  if (assetId === 'DV-002-CIRCULAR-PROGRESS') {
    const value = typeof params?.value === 'number' ? params.value : 78
    const color = typeof params?.color === 'string' ? params.color : '#60AFFF'
    const size = typeof params?.size === 'number' ? params.size : 380
    return (
      <div className="space-y-2">
        <div>
          <div className="flex items-center justify-between mb-1">
            <FieldLabel label="进度值" />
            <span className="text-[11px] font-medium text-gray-600 dark:text-gray-300">{Math.round(value)}%</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(value)}
              onChange={(e) => onChange({ ...params, value: parseInt(e.target.value) })}
              className="flex-1 accent-violet-500"
            />
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={Math.round(value)}
              onChange={(e) => onChange({ ...params, value: Math.max(0, Math.min(100, parseInt(e.target.value) || 0)) })}
              className="w-16 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 text-[11px] text-center bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-violet-400"
            />
          </div>
        </div>
        <ColorInput label="环形颜色" value={color} onChange={(v) => onChange({ ...params, color: v })} />
        <NumInput
          label="尺寸"
          value={size}
          min={180}
          max={520}
          suffix="px"
          onChange={(v) => onChange({ ...params, size: v })}
        />
      </div>
    )
  }

  // ── DV-003 K线图 ───────────────────────────────────────────────────────────
  if (assetId === 'DV-003-CANDLESTICK-CHART-STD') {
    type CandleRow = { open: number; high: number; low: number; close: number; label: string }
    const defaultData: CandleRow[] = [
      { open: 100, high: 115, low: 95,  close: 110, label: 'Mon' },
      { open: 110, high: 120, low: 105, close: 108, label: 'Tue' },
      { open: 108, high: 125, low: 103, close: 120, label: 'Wed' },
      { open: 120, high: 128, low: 112, close: 115, label: 'Thu' },
      { open: 115, high: 130, low: 110, close: 125, label: 'Fri' },
    ]
    const rows: CandleRow[] = Array.isArray(params?.data) && (params.data as CandleRow[]).length > 0
      ? params.data as CandleRow[]
      : defaultData

    const updateRow = (i: number, field: keyof CandleRow, val: string) => {
      const next = rows.map((r, idx) =>
        idx === i ? { ...r, [field]: field === 'label' ? val : parseFloat(val) || 0 } : r
      )
      onChange({ ...params, data: next })
    }

    return (
      <div className="space-y-1.5">
        <FieldLabel label="K线数据" hint="开 / 高 / 低 / 收 / 标签" />
        <div className="space-y-1">
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-5 gap-0.5">
              {(['open', 'high', 'low', 'close'] as const).map((f) => (
                <input
                  key={f}
                  type="number"
                  defaultValue={r[f]}
                  onBlur={(e) => updateRow(i, f, e.target.value)}
                  className="border border-gray-200 dark:border-gray-700 rounded px-1 py-0.5 text-[10px] bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-violet-400 text-center"
                  title={f}
                />
              ))}
              <input
                type="text"
                defaultValue={r.label}
                onBlur={(e) => updateRow(i, 'label', e.target.value)}
                className="border border-gray-200 dark:border-gray-700 rounded px-1 py-0.5 text-[10px] bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-violet-400 text-center"
                placeholder="标签"
              />
            </div>
          ))}
        </div>
        <p className="text-[9px] text-gray-300 dark:text-gray-600">列顺序：开盘 / 最高 / 最低 / 收盘 / 标签</p>
      </div>
    )
  }

  // ── DV-005 涨跌幅 ──────────────────────────────────────────────────────────
  if (assetId === 'DV-005-PRICE-CHANGE-STD') {
    const value = typeof params?.value === 'number' ? params.value : 5.3
    const fontSize = typeof params?.fontSize === 'number' ? params.fontSize : 80
    const isPositive = value >= 0
    return (
      <div className="space-y-2">
        <div>
          <FieldLabel label="涨跌幅" hint="负数为跌" />
          <div className="flex items-center gap-1.5">
            <span className={`text-[11px] font-bold w-4 text-center ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
              {isPositive ? '+' : '−'}
            </span>
            <div className="relative flex-1">
              <input
                type="number"
                value={Math.abs(value)}
                min={0} max={100} step={0.1}
                onChange={(e) => {
                  const abs = parseFloat(e.target.value) || 0
                  onChange({ ...params, value: isPositive ? abs : -abs })
                }}
                className={INPUT_CLS + ' pr-6'}
              />
              <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-gray-400">%</span>
            </div>
            <button
              onClick={() => onChange({ ...params, value: -value })}
              className="px-2 py-1 rounded text-[10px] bg-gray-100 dark:bg-gray-700 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors flex-shrink-0"
            >
              {isPositive ? '改为跌' : '改为涨'}
            </button>
          </div>
        </div>
        <NumInput label="字号" value={fontSize} min={20} max={200} suffix="px"
          onChange={(v) => onChange({ ...params, fontSize: v })} />
      </div>
    )
  }

  // ── OV-001 下三分之一 ──────────────────────────────────────────────────────
  if (assetId === 'OV-001-LOWER-THIRD-STD') {
    return (
      <div className="space-y-1.5">
        <div>
          <FieldLabel label="标题" />
          <input type="text" value={typeof params?.title === 'string' ? params.title : ''}
            onChange={(e) => onChange({ ...params, title: e.target.value })}
            className={INPUT_CLS} />
        </div>
        <div>
          <FieldLabel label="副标题" />
          <input type="text" value={typeof params?.subtitle === 'string' ? params.subtitle : ''}
            onChange={(e) => onChange({ ...params, subtitle: e.target.value })}
            className={INPUT_CLS} />
        </div>
        <div>
          <FieldLabel label="样式" />
          <select value={typeof params?.variant === 'string' ? params.variant : 'bar'}
            onChange={(e) => onChange({ ...params, variant: e.target.value })}
            className={INPUT_CLS}>
            <option value="bar">色条（bar）</option>
            <option value="line">线条（line）</option>
            <option value="minimal">简约（minimal）</option>
          </select>
        </div>
        <div>
          <FieldLabel label="位置" />
          <select value={typeof params?.position === 'string' ? params.position : 'bottom-left'}
            onChange={(e) => onChange({ ...params, position: e.target.value })}
            className={INPUT_CLS}>
            <option value="bottom-left">左下</option>
            <option value="bottom-right">右下</option>
            <option value="top-left">左上</option>
            <option value="top-right">右上</option>
          </select>
        </div>
      </div>
    )
  }

  return null
}

function DatavizContentSection({
  content,
  onChange,
}: {
  content: Extract<LayerContent, { type: 'dataviz' }>
  onChange: (c: Extract<LayerContent, { type: 'dataviz' }>) => void
}) {
  const OPTIONS = [
    { id: 'DV-001-ANIMATED-LINE-CHART',   label: '折线图' },
    { id: 'DV-002-CIRCULAR-PROGRESS',     label: '圆形进度' },
    { id: 'DV-003-CANDLESTICK-CHART-STD', label: 'K 线图' },
    { id: 'DV-005-PRICE-CHANGE-STD',      label: '涨跌幅' },
  ]
  return (
    <div className="space-y-2">
      <SectionTitle label="数据可视化" />
      <select
        value={content.assetId}
        onChange={(e) => onChange({ ...content, assetId: e.target.value })}
        className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-[11px] bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-violet-400"
      >
        <option value="" disabled>请选择图表</option>
        {OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
      <AssetParams
        assetId={content.assetId}
        params={content.params}
        onChange={(p) => onChange({ ...content, params: p })}
      />
    </div>
  )
}

function EffectContentSection({
  content,
  onChange,
}: {
  content: Extract<LayerContent, { type: 'effect' | 'overlay' }>
  onChange: (c: Extract<LayerContent, { type: 'effect' | 'overlay' }>) => void
}) {
  // 字幕条类（OV-***）与氛围效果类（MM-***）互斥，分开渲染
  if (content.assetId.startsWith('OV-')) {
    return (
      <div className="space-y-2">
        <SectionTitle label="字幕条" />
        <AssetParams
          assetId={content.assetId}
          params={content.params}
          onChange={(p) => onChange({ ...content, params: p })}
        />
      </div>
    )
  }

  const OPTIONS = [
    { id: 'MM-001-MICRO-BEAT-FLASH-DOT', label: '节拍闪点' },
    { id: 'MM-002-MICRO-SHAKE-CAM',      label: '相机震动' },
    { id: 'MM-003-MICRO-SCAN-LINE',      label: '扫描线' },
    { id: 'MM-004-MICRO-SPOTLIGHT',      label: '聚光灯' },
    { id: 'MM-005-MORPH-BLOB',           label: '形变光晕' },
    { id: 'MM-006-SPEED-LINES',          label: '速度线' },
    { id: 'TR-005-LIGHT-LEAK-OVERLAY',   label: '漏光叠层' },
  ]
  return (
    <div className="space-y-2">
      <SectionTitle label="氛围效果" />
      <select
        value={content.assetId}
        onChange={(e) => onChange({ ...content, assetId: e.target.value })}
        className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-[11px] bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-violet-400"
      >
        <option value="" disabled>请选择效果</option>
        {OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
      <AssetParams
        assetId={content.assetId}
        params={content.params}
        onChange={(p) => onChange({ ...content, params: p })}
      />
    </div>
  )
}

// ── 主组件 ────────────────────────────────────────────────────────────────────

type InspectorTab = 'geometry' | 'content' | 'animation'

interface ElementInspectorProps {
  layer: StudioLayer
  onUpdate: (patch: Partial<StudioLayer>) => void
  onGenerateVideo?: () => void
}

export function ElementInspector({ layer, onUpdate, onGenerateVideo }: ElementInspectorProps) {
  const [tab, setTab] = useState<InspectorTab>('content')

  // background / dataviz / effect / overlay 图层本身就是动效组件，不需要额外动画 tab
  const hasAnimationTab = layer.type !== 'background' && layer.type !== 'overlay' && layer.type !== 'dataviz' && layer.type !== 'effect'

  // 切换图层类型后，若当前 tab 不合法则回退到 content
  const activeTab = (tab === 'animation' && !hasAnimationTab) ? 'content' : tab

  const tabs: Array<{ key: InspectorTab; label: string }> = [
    { key: 'content',   label: '内容' },
    { key: 'geometry',  label: '几何' },
    ...(hasAnimationTab ? [{ key: 'animation' as InspectorTab, label: '动画' }] : []),
  ]

  function updateContent(c: LayerContent) {
    onUpdate({ content: c })
  }

  return (
    <div className="flex flex-col h-full">
      {/* 图层标题行 */}
      <div className="px-3 py-2 border-b border-gray-100 dark:border-gray-800">
        <p className="text-[11px] font-semibold text-gray-700 dark:text-gray-300 truncate">
          {layer.name ?? layer.type}
        </p>
        <p className="text-[10px] text-gray-400 dark:text-gray-500">{layer.content.type}</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-100 dark:border-gray-800 px-2 pt-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 pb-1.5 text-[11px] font-medium border-b-2 transition-colors ${
              activeTab === t.key
                ? 'border-violet-500 text-violet-600 dark:text-violet-400'
                : 'border-transparent text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 内容区 */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {activeTab === 'geometry' && (
          <GeometrySection layer={layer} onChange={onUpdate} />
        )}

        {activeTab === 'content' && (() => {
          const c = layer.content
          switch (c.type) {
            case 'text':
              return <TextContentSection content={c} onChange={(nc) => updateContent(nc)} />
            case 'background':
              return <BackgroundContentSection content={c} onChange={(nc) => updateContent(nc)} />
            case 'image':
              return <ImageContentSection content={c} onChange={(nc) => updateContent(nc)} onGenerateVideo={onGenerateVideo} />
            case 'video':
              return (
                <div className="space-y-2">
                  <SectionTitle label="视频设置" />
                  <p className="text-[11px] text-gray-400">来源：{c.generationMode ?? '手动上传'}</p>
                </div>
              )
            case 'dataviz':
              return <DatavizContentSection content={c} onChange={(nc) => updateContent(nc)} />
            case 'effect':
            case 'overlay':
              return <EffectContentSection content={c} onChange={(nc) => updateContent(nc)} />
            default:
              return <p className="text-[11px] text-gray-400">暂无可编辑属性</p>
          }
        })()}

        {activeTab === 'animation' && (
          <div className="space-y-2">
            <SectionTitle label="元素动画" />
            <TripleAnimationPicker
              layerType={layer.type}
              animation={layer.animation}
              onChange={(anim) => onUpdate({ animation: anim })}
            />
          </div>
        )}
      </div>
    </div>
  )
}
