'use client'

/**
 * AnimationPicker — 按图层类型过滤，三段式（In / Hold / Out）动效选择器
 */

import { StudioLayerType, ElementAnimationSegment } from '@/lib/studio/types'

// ── 动效目录 ──────────────────────────────────────────────────────────────────

interface MotionOption {
  assetId: string
  label: string
  /** 适用的动画段 */
  segments: Array<'in' | 'hold' | 'out'>
  /** 适用的图层类型 */
  layerTypes: StudioLayerType[]
}

// 仅保留元素级动效（text 图层入场）
// BG-* 属于 background 图层 content.motionAssetId，不在此列
// MM-*/DV-*/OV-* 属于 overlay 图层 content.assetId，不在此列
const MOTION_OPTIONS: MotionOption[] = [
  // 文字入场动效（仅 in 段，作用于 text 图层）
  { assetId: 'MT-001-TITLE-CHAR-BOUNCE',   label: '弹跳入场', segments: ['in'], layerTypes: ['text'] },
  { assetId: 'MT-002-TITLE-WIPE-SLIDE',    label: '擦除滑入', segments: ['in'], layerTypes: ['text'] },
  { assetId: 'MT-003-NUM-COUNTER-ROLL',    label: '数字滚动', segments: ['in'], layerTypes: ['text'] },
  { assetId: 'MT-004-TEXT-GLITCH-DIGITAL', label: '故障数字', segments: ['in'], layerTypes: ['text'] },
  { assetId: 'MT-005-TEXT-TYPEWRITER',     label: '打字机',   segments: ['in'], layerTypes: ['text'] },
  { assetId: 'MT-006-WORD-FADE-IN',        label: '逐词淡入', segments: ['in'], layerTypes: ['text'] },
  { assetId: 'MT-007-TEXT-FLIP-3D',        label: '3D 翻转',  segments: ['in'], layerTypes: ['text'] },
  { assetId: 'MT-008-TEXT-ZOOM-PUNCH',     label: '冲击放大', segments: ['in'], layerTypes: ['text'] },
  { assetId: 'MT-009-TEXT-SPLIT-REVEAL',   label: '分割揭示', segments: ['in'], layerTypes: ['text'] },
  { assetId: 'MT-010-KINETIC-TITLE',       label: '动感标题', segments: ['in'], layerTypes: ['text'] },
]

// ── 组件 ──────────────────────────────────────────────────────────────────────

interface AnimationPickerProps {
  layerType: StudioLayerType
  value?: ElementAnimationSegment
  segment: 'in' | 'hold' | 'out'
  onChange: (seg: ElementAnimationSegment | undefined) => void
}

export function AnimationPicker({ layerType, value, segment, onChange }: AnimationPickerProps) {
  const options = MOTION_OPTIONS.filter(
    (o) => o.segments.includes(segment) && o.layerTypes.includes(layerType)
  )

  if (options.length === 0) {
    return (
      <p className="text-[11px] text-gray-400 dark:text-gray-500 px-1 py-2">
        该图层类型暂无可用动效
      </p>
    )
  }

  return (
    <div className="space-y-1">
      {/* 无动效选项 */}
      <button
        onClick={() => onChange(undefined)}
        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] transition-colors ${
          !value
            ? 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-medium'
            : 'text-gray-400 dark:text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'
        }`}
      >
        无动效
      </button>

      {/* 动效列表 */}
      <div className="grid grid-cols-2 gap-1">
        {options.map((opt) => {
          const selected = value?.assetId === opt.assetId
          return (
            <button
              key={opt.assetId}
              onClick={() => onChange(selected ? undefined : { assetId: opt.assetId })}
              className={`text-left px-2.5 py-1.5 rounded-lg text-[11px] transition-colors leading-tight ${
                selected
                  ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 font-medium ring-1 ring-violet-400/40'
                  : 'bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── 三段式动效面板（In / Hold / Out 切换） ───────────────────────────────────

interface TripleAnimationPickerProps {
  layerType: StudioLayerType
  animation?: { in?: ElementAnimationSegment; hold?: ElementAnimationSegment; out?: ElementAnimationSegment }
  onChange: (animation: { in?: ElementAnimationSegment; hold?: ElementAnimationSegment; out?: ElementAnimationSegment }) => void
}

export function TripleAnimationPicker({ layerType, animation, onChange }: TripleAnimationPickerProps) {
  function handleSegChange(seg: 'in' | 'hold' | 'out', val: ElementAnimationSegment | undefined) {
    onChange({ ...animation, [seg]: val })
  }

  // 目前只有 text 图层有入场动效资产，其他图层显示占位
  return (
    <div>
      <AnimationPicker
        layerType={layerType}
        segment="in"
        value={animation?.in}
        onChange={(val) => handleSegChange('in', val)}
      />
    </div>
  )
}
