'use client'

interface TimelineToolbarProps {
  zoom: number
  snapEnabled: boolean
  onZoomChange: (value: number) => void
  onToggleSnap: () => void
  onAutoArrange: () => void
}

export default function TimelineToolbar({
  zoom,
  snapEnabled,
  onZoomChange,
  onToggleSnap,
  onAutoArrange,
}: TimelineToolbarProps) {
  return (
    <div className="border-t border-slate-200/80 dark:border-slate-700/60 px-4 flex items-center justify-between text-[11px] bg-white/82 dark:bg-[#0b1220]/86 backdrop-blur">
      <div className="flex items-center gap-2">
        <button
          onClick={onToggleSnap}
          className={`px-2.5 py-1.5 rounded-xl border transition-colors ${
            snapEnabled
              ? 'bg-violet-50 border-violet-200 text-violet-700 dark:bg-violet-500/20 dark:border-violet-500/50 dark:text-violet-200'
              : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-300'
          }`}
        >
          吸附 {snapEnabled ? '开' : '关'}
        </button>
        <button
          onClick={onAutoArrange}
          className="px-2.5 py-1.5 rounded-xl border bg-slate-50 border-slate-200 text-slate-600 hover:border-violet-300 hover:text-violet-700 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-300"
        >
          自动排列
        </button>
      </div>

      <div className="flex items-center gap-2 min-w-[240px]">
        <span className="text-slate-500 dark:text-slate-400">缩放</span>
        <input
          type="range"
          min={36}
          max={140}
          step={2}
          value={zoom}
          onChange={(e) => onZoomChange(Number(e.target.value))}
          className="flex-1 accent-violet-500"
        />
        <span className="text-slate-500 dark:text-slate-400 w-12 text-right">{zoom}px/s</span>
      </div>
    </div>
  )
}
