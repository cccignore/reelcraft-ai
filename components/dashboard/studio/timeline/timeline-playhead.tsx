'use client'

interface TimelinePlayheadProps {
  left: number
}

export default function TimelinePlayhead({ left }: TimelinePlayheadProps) {
  return (
    <div className="absolute top-0 bottom-0 pointer-events-none z-30" style={{ left }}>
      <div className="absolute top-0 -left-[11px] flex flex-col items-center">
        <div className="h-4 w-[22px] rounded-[8px] bg-gradient-to-b from-violet-400 to-violet-500 border border-white/90 shadow-[0_6px_16px_rgba(139,92,246,0.28)]" />
        <div className="-mt-[1px] h-2.5 w-2.5 rotate-45 rounded-[2px] bg-violet-500 border-r border-b border-white/70" />
      </div>
      <div className="absolute top-5 bottom-0 -left-[1px] w-[2px] rounded-full bg-gradient-to-b from-violet-400 via-violet-500 to-indigo-500 shadow-[0_0_0_1px_rgba(167,139,250,0.18),0_0_16px_rgba(139,92,246,0.22)]" />
    </div>
  )
}
