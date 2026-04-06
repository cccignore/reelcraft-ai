'use client'

/**
 * MotionBrushCanvas — 在图片上绘制运动区域
 *
 * 用法：
 *   <MotionBrushCanvas
 *     imageSrc={layer.content.src}
 *     regions={layer.content.motionRegions ?? []}
 *     onChange={(regions) => updateLayerContent({ ...content, motionRegions: regions })}
 *   />
 *
 * 数据会在 image→video 生成时拼入 prompt：
 *   "foreground: move up 0.8; background: move right 0.4"
 */

import { useCallback, useRef, useState } from 'react'
import { MotionRegion } from '@/lib/studio/types'

const DIRECTIONS = [
  { value: 'up',      label: '↑' },
  { value: 'down',    label: '↓' },
  { value: 'left',    label: '←' },
  { value: 'right',   label: '→' },
  { value: 'zoom-in', label: '⊕' },
  { value: 'zoom-out',label: '⊖' },
] as const

type Direction = MotionRegion['direction']

let regionCounter = 0
function genRegionId() {
  return `region-${Date.now()}-${++regionCounter}`
}

interface DrawState {
  startX: number
  startY: number
  currentX: number
  currentY: number
}

interface MotionBrushCanvasProps {
  imageSrc: string
  regions: MotionRegion[]
  onChange: (regions: MotionRegion[]) => void
  /** 像素尺寸，默认 480×270 */
  width?: number
  height?: number
}

export function MotionBrushCanvas({
  imageSrc,
  regions,
  onChange,
  width = 480,
  height = 270,
}: MotionBrushCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [drawing, setDrawing] = useState<DrawState | null>(null)
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null)

  // 从 DOM 事件坐标转换为 0–1 归一化坐标
  function toNorm(clientX: number, clientY: number) {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    }
  }

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const norm = toNorm(e.clientX, e.clientY)
    setDrawing({ startX: norm.x, startY: norm.y, currentX: norm.x, currentY: norm.y })
    setSelectedRegionId(null)
  }, [])

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!drawing) return
    const norm = toNorm(e.clientX, e.clientY)
    setDrawing((d) => d ? { ...d, currentX: norm.x, currentY: norm.y } : null)
  }, [drawing])

  const onMouseUp = useCallback(() => {
    if (!drawing) return
    const x = Math.min(drawing.startX, drawing.currentX)
    const y = Math.min(drawing.startY, drawing.currentY)
    const w = Math.abs(drawing.currentX - drawing.startX)
    const h = Math.abs(drawing.currentY - drawing.startY)
    if (w > 0.02 && h > 0.02) {
      const newRegion: MotionRegion = {
        id: genRegionId(),
        x,
        y,
        width: w,
        height: h,
        direction: 'up',
        intensity: 0.6,
      }
      onChange([...regions, newRegion])
      setSelectedRegionId(newRegion.id)
    }
    setDrawing(null)
  }, [drawing, regions, onChange])

  function updateRegion(id: string, patch: Partial<MotionRegion>) {
    onChange(regions.map((r) => r.id === id ? { ...r, ...patch } : r))
  }

  function deleteRegion(id: string) {
    onChange(regions.filter((r) => r.id !== id))
    if (selectedRegionId === id) setSelectedRegionId(null)
  }

  const selectedRegion = regions.find((r) => r.id === selectedRegionId)

  return (
    <div className="flex flex-col gap-3">
      {/* 画布 */}
      <div
        ref={containerRef}
        className="relative rounded-xl overflow-hidden cursor-crosshair select-none"
        style={{ width, height }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        {/* 背景图片 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt=""
          className="w-full h-full object-cover pointer-events-none"
          draggable={false}
        />

        {/* 暗化遮罩 */}
        <div className="absolute inset-0 bg-black/20 pointer-events-none" />

        {/* 已有区域 */}
        {regions.map((r) => (
          <div
            key={r.id}
            onClick={(e) => { e.stopPropagation(); setSelectedRegionId(r.id) }}
            className={`absolute border-2 rounded cursor-pointer transition-colors ${
              selectedRegionId === r.id
                ? 'border-violet-400 bg-violet-400/20'
                : 'border-white/60 bg-white/10 hover:bg-white/20'
            }`}
            style={{
              left: `${r.x * 100}%`,
              top: `${r.y * 100}%`,
              width: `${r.width * 100}%`,
              height: `${r.height * 100}%`,
            }}
          >
            {/* 方向标签 */}
            <div className="absolute -top-5 left-0 bg-black/70 text-white text-[10px] px-1 rounded whitespace-nowrap">
              {DIRECTIONS.find((d) => d.value === r.direction)?.label ?? '?'}
              {' '}
              {Math.round((r.intensity ?? 0.6) * 100)}%
            </div>
          </div>
        ))}

        {/* 正在绘制的矩形 */}
        {drawing && (
          <div
            className="absolute border-2 border-violet-400 bg-violet-400/20 rounded pointer-events-none"
            style={{
              left: `${Math.min(drawing.startX, drawing.currentX) * 100}%`,
              top: `${Math.min(drawing.startY, drawing.currentY) * 100}%`,
              width: `${Math.abs(drawing.currentX - drawing.startX) * 100}%`,
              height: `${Math.abs(drawing.currentY - drawing.startY) * 100}%`,
            }}
          />
        )}
      </div>

      <p className="text-[10px] text-gray-400 dark:text-gray-500 text-center">
        在画面上拖拽框选区域，然后设置运动方向和强度
      </p>

      {/* 选中区域的属性编辑 */}
      {selectedRegion && (
        <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-3 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-gray-700 dark:text-gray-300">区域设置</p>
            <button
              onClick={() => deleteRegion(selectedRegion.id)}
              className="text-[10px] text-red-500 hover:text-red-600"
            >
              删除
            </button>
          </div>

          {/* 方向 */}
          <div>
            <p className="text-[10px] text-gray-400 mb-1">运动方向</p>
            <div className="grid grid-cols-6 gap-1">
              {DIRECTIONS.map((d) => (
                <button
                  key={d.value}
                  onClick={() => updateRegion(selectedRegion.id, { direction: d.value as Direction })}
                  className={`py-1.5 rounded-lg text-[14px] transition-colors ${
                    selectedRegion.direction === d.value
                      ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-300'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* 强度 */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-[10px] text-gray-400">强度</p>
              <p className="text-[10px] text-gray-500">{Math.round((selectedRegion.intensity ?? 0.6) * 100)}%</p>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round((selectedRegion.intensity ?? 0.6) * 100)}
              onChange={(e) => updateRegion(selectedRegion.id, { intensity: parseInt(e.target.value) / 100 })}
              className="w-full accent-violet-500"
            />
          </div>

          {/* 标注 */}
          <div>
            <p className="text-[10px] text-gray-400 mb-1">区域标注（可选）</p>
            <input
              type="text"
              placeholder="例如：人物、背景天空"
              value={selectedRegion.label ?? ''}
              onChange={(e) => updateRegion(selectedRegion.id, { label: e.target.value })}
              className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1 text-[11px] bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-violet-400"
            />
          </div>
        </div>
      )}

      {/* 已绘区域列表 */}
      {regions.length > 0 && (
        <div className="space-y-1">
          {regions.map((r, i) => (
            <div
              key={r.id}
              onClick={() => setSelectedRegionId(r.id)}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] cursor-pointer transition-colors ${
                selectedRegionId === r.id
                  ? 'bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-300'
                  : 'hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400'
              }`}
            >
              <span className="w-4 h-4 rounded bg-violet-400/20 flex items-center justify-center text-[10px] font-bold text-violet-500">
                {i + 1}
              </span>
              <span className="flex-1">{r.label || `区域 ${i + 1}`}</span>
              <span className="text-gray-400">{DIRECTIONS.find((d) => d.value === r.direction)?.label}</span>
              <span className="text-gray-400">{Math.round((r.intensity ?? 0.6) * 100)}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * 将 MotionRegion[] 转为 AI 视频生成的 prompt 补充词
 */
export function motionRegionsToPrompt(regions: MotionRegion[]): string {
  if (!regions || regions.length === 0) return ''
  const parts = regions.map((r) => {
    const label = r.label || `region at ${Math.round(r.x * 100)}%,${Math.round(r.y * 100)}%`
    const dir = r.direction ?? 'up'
    const intensity = r.intensity ?? 0.6
    return `${label}: ${dir} intensity ${intensity.toFixed(1)}`
  })
  return `Camera motion: ${parts.join('; ')}.`
}
