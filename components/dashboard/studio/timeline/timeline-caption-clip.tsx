'use client'

import { StudioKeyframe } from '@/lib/studio/types'

interface TimelineCaptionClipProps {
  keyframe: StudioKeyframe
  left: number
  width: number
  isSelected: boolean
  onSelect: () => void
}

export default function TimelineCaptionClip({
  keyframe,
  left,
  width,
  isSelected,
  onSelect,
}: TimelineCaptionClipProps) {
  return (
    <button
      onClick={onSelect}
      className={`absolute top-[3px] bottom-[3px] rounded-xl border px-2.5 text-left text-[10px] truncate transition-colors shadow-sm ${
        isSelected
          ? 'border-violet-300 bg-violet-100/95 text-violet-700 dark:border-violet-500/70 dark:bg-violet-500/20 dark:text-violet-200'
          : 'border-slate-300 bg-white/92 text-slate-600 hover:border-violet-300 dark:border-slate-600 dark:bg-slate-700/70 dark:text-slate-300'
      }`}
      style={{ left, width: Math.max(50, width) }}
      title={keyframe.text || '无文案'}
    >
      {keyframe.text || '无文案'}
    </button>
  )
}
