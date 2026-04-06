'use client'

interface TimelineRulerProps {
  timelineWidth: number
  pxPerSec: number
  onSeekByX: (x: number) => void
}

export default function TimelineRuler({ timelineWidth, pxPerSec, onSeekByX }: TimelineRulerProps) {
  const seconds = Math.floor(timelineWidth / pxPerSec) + 1

  return (
    <div
      className="relative h-7 select-none"
      style={{ width: timelineWidth }}
      onPointerDown={(e) => {
        const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
        onSeekByX(e.clientX - rect.left)
      }}
    >
      {Array.from({ length: seconds + 1 }).map((_, i) => {
        const left = Math.min(timelineWidth, i * pxPerSec)
        return (
          <div key={i} className="absolute top-0 bottom-0" style={{ left }}>
            <div className="h-2.5 w-px bg-slate-300/90 dark:bg-slate-600" />
            <span className="absolute top-3 -left-2 text-[10px] font-medium text-slate-500 dark:text-slate-400">{i}s</span>
          </div>
        )
      })}
    </div>
  )
}
