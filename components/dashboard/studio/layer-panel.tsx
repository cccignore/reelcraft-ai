'use client'

/**
 * LayerPanel — 图层列表面板
 * 显示当前关键帧的所有图层，支持：
 *   - 点击选中
 *   - 显示 / 锁定切换
 *   - 上下拖拽排序
 *   - 删除图层
 *   - 添加新图层（文字 / 叠层 / 背景）
 */

import { useRef, useState } from 'react'
import { StudioKeyframe, StudioLayer, LayerContent } from '@/lib/studio/types'

// ── 图标 ──────────────────────────────────────────────────────────────────────

function IconBackground() {
  return (
    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
    </svg>
  )
}
function IconImage() {
  return (
    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  )
}
function IconVideo() {
  return (
    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <polygon points="23 7 16 12 23 17 23 7" />
      <rect x="1" y="5" width="15" height="14" rx="2" />
    </svg>
  )
}
function IconText() {
  return (
    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <polyline points="4 7 4 4 20 4 20 7" />
      <line x1="9" y1="20" x2="15" y2="20" />
      <line x1="12" y1="4" x2="12" y2="20" />
    </svg>
  )
}
function IconOverlay() {
  return (
    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2" />
    </svg>
  )
}
function IconDataviz() {
  return (
    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  )
}
function IconEffect() {
  return (
    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  )
}
function IconEye({ open }: { open: boolean }) {
  return open ? (
    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  )
}
function IconLock({ locked }: { locked: boolean }) {
  return locked ? (
    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0110 0v4" />
    </svg>
  ) : (
    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 019.9-1" />
    </svg>
  )
}
function IconTrash() {
  return (
    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
    </svg>
  )
}
function IconAdd() {
  return (
    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  )
}

// ── 工具函数 ──────────────────────────────────────────────────────────────────

function layerIcon(type: StudioLayer['type']) {
  switch (type) {
    case 'background': return <IconBackground />
    case 'image':      return <IconImage />
    case 'video':      return <IconVideo />
    case 'text':       return <IconText />
    case 'dataviz':    return <IconDataviz />
    case 'effect':     return <IconEffect />
    default:           return <IconOverlay />
  }
}

const ASSET_LABELS: Record<string, string> = {
  // 效果
  'MM-001-MICRO-BEAT-FLASH-DOT':  '节拍闪点',
  'MM-002-MICRO-SHAKE-CAM':       '相机震动',
  'MM-003-MICRO-SCAN-LINE':       '扫描线',
  'MM-004-MICRO-SPOTLIGHT':       '聚光灯',
  'MM-005-MORPH-BLOB':            '形变光晕',
  'MM-006-SPEED-LINES':           '速度线',
  'TR-005-LIGHT-LEAK-OVERLAY':    '漏光叠层',
  'OV-001-LOWER-THIRD-STD':       '下三分之一',
  // 数据
  'DV-001-ANIMATED-LINE-CHART':   '折线图',
  'DV-002-CIRCULAR-PROGRESS':     '圆形进度',
  'DV-003-CANDLESTICK-CHART-STD': 'K 线图',
  'DV-005-PRICE-CHANGE-STD':      '涨跌幅',
}

function layerDisplayName(layer: StudioLayer): string {
  if (layer.name) return layer.name
  const c = layer.content
  switch (c.type) {
    case 'text':       return `文字：${c.text.slice(0, 8)}${c.text.length > 8 ? '…' : ''}`
    case 'image':      return '图片'
    case 'video':      return '视频'
    case 'background': return c.motionAssetId ? '背景动效' : '背景'
    case 'overlay':
    case 'dataviz':
    case 'effect':     return ASSET_LABELS[c.assetId] ?? layer.name ?? '叠层'
    default:           return '图层'
  }
}

function layerTypeBaseName(type: StudioLayer['type']): string {
  switch (type) {
    case 'text':
      return '文字图层'
    case 'image':
      return '图片图层'
    case 'video':
      return '视频图层'
    case 'background':
      return '背景图层'
    case 'dataviz':
      return '数据图层'
    case 'effect':
      return '效果图层'
    case 'overlay':
      return '叠层图层'
    case 'shape':
      return '形状图层'
    default:
      return '图层'
  }
}

function nextTextLayerPlacement(existingTextCount: number) {
  const presets = [
    { x: 5, y: 75, width: 90, height: 20, text: '在这里输入文字' },
    { x: 8, y: 10, width: 84, height: 18, text: '补充标题' },
    { x: 10, y: 48, width: 80, height: 16, text: '补充说明' },
  ]
  return presets[Math.min(existingTextCount, presets.length - 1)]
}

let newLayerCounter = 1
function genLayerId() {
  return `layer-new-${Date.now()}-${newLayerCounter++}`
}

// ── 添加图层下拉菜单 ──────────────────────────────────────────────────────────

interface AddLayerOption {
  label: string
  type: StudioLayer['type']
  content: LayerContent
  pos?: { x: number; y: number; width: number; height: number }
  name?: string
}

const ADD_LAYER_GROUPS: Array<{ group: string; items: AddLayerOption[] }> = [
  {
    group: '基础图层',
    items: [
      {
        label: '文字图层',
        type: 'text',
        content: { type: 'text', text: '在这里输入文字', fontSize: 48, color: '#ffffff', textAlign: 'center' },
        pos: { x: 5, y: 75, width: 90, height: 20 },
      },
      {
        label: '图片图层',
        type: 'image',
        content: { type: 'image', src: '' },
        pos: { x: 0, y: 0, width: 100, height: 100 },
      },
      {
        label: '视频图层',
        type: 'video',
        content: { type: 'video', src: '' },
        pos: { x: 0, y: 0, width: 100, height: 100 },
      },
      {
        label: '背景图层',
        type: 'background',
        content: { type: 'background', color: '#1a1a2e' },
        pos: { x: 0, y: 0, width: 100, height: 100 },
      },
    ],
  },
  {
    group: '叠层效果',
    items: [
      {
        label: '数据可视化',
        name: '数据可视化',
        type: 'dataviz' as const,
        content: { type: 'dataviz' as const, assetId: '' },
        pos: { x: 5, y: 10, width: 90, height: 60 },
      },
      {
        label: '氛围效果',
        name: '氛围效果',
        type: 'effect' as const,
        content: { type: 'effect' as const, assetId: '' },
        pos: { x: 0, y: 0, width: 100, height: 100 },
      },
      {
        label: '字幕条',
        name: '字幕条',
        type: 'effect' as const,
        content: { type: 'effect' as const, assetId: 'OV-001-LOWER-THIRD-STD' },
        pos: { x: 0, y: 72, width: 60, height: 20 },
      },
    ],
  },
]

function AddLayerMenu({
  onAdd,
  onClose,
  maxOrder,
}: {
  onAdd: (layer: StudioLayer) => void
  onClose: () => void
  maxOrder: number
}) {
  function handleAdd(opt: AddLayerOption) {
    const pos = opt.pos ?? { x: 0, y: 0, width: 100, height: 100 }
    onAdd({
      id: genLayerId(),
      type: opt.type,
      name: opt.name,
      order: maxOrder + 1,
      visible: true,
      locked: false,
      ...pos,
      content: opt.content,
    })
    onClose()
  }

  return (
    <div className="absolute bottom-full left-0 mb-1 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg z-10 overflow-hidden max-h-72 overflow-y-auto">
      {ADD_LAYER_GROUPS.map((group) => (
        <div key={group.group}>
          <div className="px-3 pt-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            {group.group}
          </div>
          {group.items.map((opt) => (
            <button
              key={opt.content.type === 'overlay' ? opt.content.assetId : opt.label}
              onClick={() => handleAdd(opt)}
              className="w-full text-left px-3 py-1.5 text-[12px] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 transition-colors"
            >
              <span className="text-gray-400 dark:text-gray-500">{layerIcon(opt.type)}</span>
              {opt.label}
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

// ── LayerRow ─────────────────────────────────────────────────────────────────

function LayerRow({
  layer,
  selected,
  onSelect,
  onRename,
  onToggleVisible,
  onToggleLocked,
  onDelete,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}: {
  layer: StudioLayer
  selected: boolean
  onSelect: () => void
  onRename: () => void
  onToggleVisible: () => void
  onToggleLocked: () => void
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  isFirst: boolean
  isLast: boolean
}) {
  return (
    <div
      onClick={onSelect}
      className={`group flex items-center gap-1.5 px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
        selected
          ? 'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300'
          : 'hover:bg-gray-50 dark:hover:bg-gray-800/60 text-gray-700 dark:text-gray-300'
      }`}
    >
      {/* 类型图标 */}
      <span className={`flex-shrink-0 ${selected ? 'text-violet-500' : 'text-gray-400 dark:text-gray-500'}`}>
        {layerIcon(layer.type)}
      </span>

      {/* 图层名 */}
      <span
        className="flex-1 text-[11px] truncate font-medium"
        onDoubleClick={(e) => {
          e.stopPropagation()
          onRename()
        }}
        title="双击重命名"
      >
        {layerDisplayName(layer)}
      </span>

      {/* 动效标记 */}
      {layer.animation?.in?.assetId && (
        <span
          className="flex-shrink-0 text-violet-400 dark:text-violet-500"
          title="已配置入场动效"
        >
          <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
        </span>
      )}

      {/* 操作按钮组（hover 时显示） */}
      <div className={`flex items-center gap-0.5 transition-opacity ${selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
        {/* 上移 */}
        <button
          onClick={(e) => { e.stopPropagation(); onMoveUp() }}
          disabled={isFirst}
          className="p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="上移"
        >
          <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <polyline points="18 15 12 9 6 15" />
          </svg>
        </button>

        {/* 下移 */}
        <button
          onClick={(e) => { e.stopPropagation(); onMoveDown() }}
          disabled={isLast}
          className="p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="下移"
        >
          <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        {/* 可见性 */}
        <button
          onClick={(e) => { e.stopPropagation(); onToggleVisible() }}
          className={`p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors ${layer.visible ? 'text-gray-400' : 'text-gray-300 dark:text-gray-600'}`}
          title={layer.visible ? '隐藏' : '显示'}
        >
          <IconEye open={layer.visible} />
        </button>

        {/* 锁定 */}
        <button
          onClick={(e) => { e.stopPropagation(); onToggleLocked() }}
          className={`p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors ${layer.locked ? 'text-amber-500' : 'text-gray-400'}`}
          title={layer.locked ? '解锁' : '锁定'}
        >
          <IconLock locked={layer.locked} />
        </button>

        {/* 删除 */}
        <button
          onClick={(e) => { e.stopPropagation(); onDelete() }}
          className="p-0.5 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500 transition-colors"
          title="删除图层"
        >
          <IconTrash />
        </button>
      </div>
    </div>
  )
}

// ── 主组件 ────────────────────────────────────────────────────────────────────

interface LayerPanelProps {
  keyframe: StudioKeyframe
  selectedLayerId: string | null
  onSelectLayer: (id: string | null) => void
  onUpdateLayers: (layers: StudioLayer[]) => void
}

export function LayerPanel({
  keyframe,
  selectedLayerId,
  onSelectLayer,
  onUpdateLayers,
}: LayerPanelProps) {
  const [showAddMenu, setShowAddMenu] = useState(false)

  function patchLayer(id: string, patch: Partial<StudioLayer>) {
    const updated = (keyframe.layers ?? []).map((l) => l.id === id ? { ...l, ...patch } : l)
    onUpdateLayers(updated)
  }

  function deleteLayer(id: string) {
    const updated = (keyframe.layers ?? []).filter((l) => l.id !== id)
    onUpdateLayers(updated)
    if (selectedLayerId === id) onSelectLayer(null)
  }

  function addLayer(layer: StudioLayer) {
    const currentLayers = keyframe.layers ?? []
    let nextLayer = { ...layer }
    let nextContent = { ...layer.content }

    if (nextLayer.type === 'text' && nextContent.type === 'text') {
      const existingTextCount = currentLayers.filter((l) => l.type === 'text').length
      const placement = nextTextLayerPlacement(existingTextCount)
      nextLayer = {
        ...nextLayer,
        x: placement.x,
        y: placement.y,
        width: placement.width,
        height: placement.height,
      }
      nextContent = {
        ...nextContent,
        text: placement.text,
      }
    }

    nextLayer = {
      ...nextLayer,
      content: nextContent,
    }

    if (!nextLayer.name) {
      const typeCount = currentLayers.filter((l) => l.type === nextLayer.type).length
      const index = typeCount + 1
      const baseName = layerTypeBaseName(nextLayer.type)
      nextLayer.name = index === 1 ? baseName : `${baseName} ${index}`
    }

    onUpdateLayers([...currentLayers, nextLayer])
    onSelectLayer(nextLayer.id)
  }

  function renameLayer(id: string) {
    const target = (keyframe.layers ?? []).find((l) => l.id === id)
    if (!target) return

    const fallbackName = target.type === 'text' ? '文字图层' : layerDisplayName(target)
    const nextName = window.prompt('请输入图层名称', target.name ?? fallbackName)
    if (nextName === null) return

    const normalized = nextName.trim()
    patchLayer(id, { name: normalized || undefined })
  }

  function moveLayer(id: string, direction: 'up' | 'down') {
    const raw = keyframe.layers ?? []
    // 排序后找到 index
    const sorted = [...raw].sort((a, b) => a.order - b.order)
    const idx = sorted.findIndex((l) => l.id === id)
    if (direction === 'up' && idx > 0) {
      const other = sorted[idx - 1]
      const updated = raw.map((l) => {
        if (l.id === id) return { ...l, order: other.order }
        if (l.id === other.id) return { ...l, order: sorted[idx].order }
        return l
      })
      onUpdateLayers(updated)
    } else if (direction === 'down' && idx < sorted.length - 1) {
      const other = sorted[idx + 1]
      const updated = raw.map((l) => {
        if (l.id === id) return { ...l, order: other.order }
        if (l.id === other.id) return { ...l, order: sorted[idx].order }
        return l
      })
      onUpdateLayers(updated)
    }
  }

  const maxOrder = Math.max(0, ...(keyframe.layers ?? []).map((l) => l.order))
  // 排序：高 order（靠前图层）展示在上方
  const sortedForDisplay = (keyframe.layers ?? []).slice().sort((a, b) => b.order - a.order)
  const effectCount = (keyframe.layers ?? []).filter((layer) => {
    if (layer.content.type === 'background' && layer.content.motionAssetId) return true
    if (layer.content.type === 'dataviz' || layer.content.type === 'effect' || layer.content.type === 'overlay') return true
    if (layer.content.type === 'text' && layer.animation?.in?.assetId) return true
    return false
  }).length

  return (
    <div className="flex flex-col h-full">
      {/* 标题 */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100 dark:border-gray-800">
        <div>
          <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">图层动效</span>
          <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">文字、背景、数据可视化都在这里精调</p>
        </div>
        <span className="text-[10px] text-gray-400 text-right">
          {(keyframe.layers ?? []).length} 图层
          <br />
          {effectCount} 效果
        </span>
      </div>

      {/* 图层列表 */}
      <div className="flex-1 overflow-y-auto px-2 py-1.5 space-y-0.5">
        {sortedForDisplay.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-gray-400 dark:text-gray-500 text-center px-4">
            <svg className="w-8 h-8 mb-2 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
            </svg>
            <p className="text-[11px] font-medium">当前帧还没有图层</p>
            <p className="text-[10px] mt-1 leading-relaxed">点击下方添加图层后，就可以继续配置文字动效、背景效果和数据可视化</p>
          </div>
        ) : (
          sortedForDisplay.map((layer, i) => {
            const sortedLen = sortedForDisplay.length
            // 在反向展示中，第一个（顶层）isFirst=true 表示不能再往上（order 最高），isLast=true 不能往下
            const isFirst = i === 0
            const isLast = i === sortedLen - 1
            return (
              <LayerRow
                key={layer.id}
                layer={layer}
                selected={selectedLayerId === layer.id}
                onSelect={() => onSelectLayer(layer.id)}
                onRename={() => renameLayer(layer.id)}
                onToggleVisible={() => patchLayer(layer.id, { visible: !layer.visible })}
                onToggleLocked={() => patchLayer(layer.id, { locked: !layer.locked })}
                onDelete={() => deleteLayer(layer.id)}
                // 在反向展示里，"上移"对应 order 减小（往下展示）
                onMoveUp={() => moveLayer(layer.id, 'down')}
                onMoveDown={() => moveLayer(layer.id, 'up')}
                isFirst={isFirst}
                isLast={isLast}
              />
            )
          })
        )}
      </div>

      {/* 添加图层 */}
      <div className="px-2 pb-2 relative">
        <button
          onClick={() => setShowAddMenu((v) => !v)}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-dashed border-gray-200 dark:border-gray-700 text-[11px] text-gray-500 dark:text-gray-400 hover:border-violet-400 hover:text-violet-500 transition-colors"
        >
          <IconAdd />
          添加图层
        </button>

        {showAddMenu && (
          <AddLayerMenu
            onAdd={addLayer}
            onClose={() => setShowAddMenu(false)}
            maxOrder={maxOrder}
          />
        )}
      </div>
    </div>
  )
}
