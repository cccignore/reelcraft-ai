'use client'

import { FrameTransition } from '@/lib/studio/types'

const TRANSITIONS: FrameTransition[] = ['fade', 'slide-left', 'slide-up', 'zoom', 'none']

function transitionLabel(type: FrameTransition) {
  if (type === 'fade') return '淡入'
  if (type === 'slide-left') return '左滑'
  if (type === 'slide-up') return '上滑'
  if (type === 'zoom') return '缩放'
  return '无'
}

interface TimelineTransitionChipProps {
  left: number
  type: FrameTransition
  durationFrames: number
  fps: number
  relationLabel: string
  onSelect: () => void
  onChange: (next: FrameTransition) => void
  onDurationChange: (durationFrames: number) => void
}

export default function TimelineTransitionChip({
  left,
  type,
  durationFrames,
  fps,
  relationLabel,
  onSelect,
  onChange,
  onDurationChange,
}: TimelineTransitionChipProps) {
  const isNone = type === 'none'
  const sec = durationFrames > 0 ? durationFrames / fps : 0

  const bumpDuration = (deltaFrames: number) => {
    if (isNone) return
    const next = Math.max(6, Math.min(90, durationFrames + deltaFrames))
    onDurationChange(next)
  }

  return (
    <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2" style={{ left }}>
      <div className="flex items-center gap-1 rounded-full px-1.5 py-1 border border-violet-400/50 bg-slate-900/96 text-slate-100 dark:bg-slate-100 dark:text-slate-800 shadow-[0_8px_18px_rgba(15,23,42,0.18)]">
        <button
          onClick={() => {
            onSelect()
          }}
          className="px-1.5 py-0.5 rounded-full text-[9px] font-medium hover:bg-violet-500/20"
          title={`查看过渡信息\n${relationLabel}`}
        >
          {transitionLabel(type)}
        </button>

        <button
          onClick={() => {
            onSelect()
            const idx = TRANSITIONS.indexOf(type)
            const next = TRANSITIONS[(idx + 1) % TRANSITIONS.length]
            onChange(next)
          }}
          className="w-4.5 h-4.5 rounded-full text-[9px] leading-none hover:bg-violet-500/20"
          title="切换过渡类型"
        >
          ↻
        </button>

        <div className="h-3.5 w-px bg-slate-600/40 dark:bg-slate-400/50" />

        <button
          onClick={() => {
            onSelect()
            bumpDuration(-3)
          }}
          disabled={isNone}
          className="w-4.5 h-4.5 rounded-full text-[10px] leading-none hover:bg-violet-500/20 disabled:opacity-35 disabled:cursor-not-allowed"
          title={isNone ? '无过渡时不可调时长' : '缩短过渡时长'}
        >
          -
        </button>
        <span
          className="min-w-[44px] text-center text-[9px] text-slate-200 dark:text-slate-700 font-medium"
          title={`${relationLabel} · ${durationFrames} 帧`}
        >
          {isNone ? '--' : `${sec.toFixed(1)}s`}
        </span>
        <button
          onClick={() => {
            onSelect()
            bumpDuration(3)
          }}
          disabled={isNone}
          className="w-4.5 h-4.5 rounded-full text-[10px] leading-none hover:bg-violet-500/20 disabled:opacity-35 disabled:cursor-not-allowed"
          title={isNone ? '无过渡时不可调时长' : '延长过渡时长'}
        >
          +
        </button>
      </div>
    </div>
  )
}
