'use client'

import { ReactNode } from 'react'

interface TimelineTrackProps {
  label: string
  children: ReactNode
}

export default function TimelineTrack({ label, children }: TimelineTrackProps) {
  return (
    <div className="flex items-stretch">
      <div className="w-[84px] flex-shrink-0 text-[10px] font-semibold text-slate-500 dark:text-slate-400 flex items-center">
        {label}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  )
}
