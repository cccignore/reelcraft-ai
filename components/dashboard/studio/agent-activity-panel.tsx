'use client'

import { useEffect, useRef } from 'react'

interface AgentLog {
  phase: string
  message: string
  detail?: string
  time: number
}

const PHASE_CONFIG: Record<string, { icon: string; color: string; label: string }> = {
  research: { icon: '🔍', color: 'text-blue-600 dark:text-blue-400', label: '研究' },
  planning: { icon: '📐', color: 'text-amber-600 dark:text-amber-400', label: '规划' },
  generating: { icon: '🎨', color: 'text-violet-600 dark:text-violet-400', label: '创作' },
}

export default function AgentActivityPanel({
  logs,
  isGenerating,
}: {
  logs: AgentLog[]
  isGenerating?: boolean
}) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [logs.length])

  if (logs.length === 0 && !isGenerating) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-500 px-6">
        <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-3">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
          </svg>
        </div>
        <p className="text-[12px] font-medium">Agent 活动</p>
        <p className="text-[10px] mt-1 text-center">新建项目时，AI Agent 的研究和创作过程会显示在这里</p>
      </div>
    )
  }

  return (
    <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
      {isGenerating && logs.length === 0 && (
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/30">
          <div className="w-4 h-4 border-2 border-violet-300 border-t-violet-600 rounded-full animate-spin flex-shrink-0" />
          <p className="text-[11px] text-violet-700 dark:text-violet-300">AI Agent 正在启动…</p>
        </div>
      )}

      {logs.map((log, i) => {
        const config = PHASE_CONFIG[log.phase] || PHASE_CONFIG.research
        const isLast = i === logs.length - 1

        return (
          <div
            key={`${log.time}-${i}`}
            className={`relative flex gap-2.5 px-3 py-2 rounded-xl transition-all ${
              isLast && isGenerating
                ? 'bg-violet-50/80 dark:bg-violet-950/20 border border-violet-200/50 dark:border-violet-800/30'
                : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
            }`}
          >
            <div className="flex flex-col items-center flex-shrink-0 pt-0.5">
              <span className="text-xs">{config.icon}</span>
              {i < logs.length - 1 && (
                <div className="w-px flex-1 bg-gray-200 dark:bg-gray-700 mt-1" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className={`text-[10px] font-semibold ${config.color}`}>{config.label}</span>
                <span className="text-[9px] text-gray-400">
                  {new Date(log.time).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </div>
              <p className="text-[11px] text-gray-700 dark:text-gray-300 mt-0.5 leading-relaxed">
                {log.message}
              </p>
              {log.detail && (
                <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5 truncate" title={log.detail}>
                  {log.detail}
                </p>
              )}
              {isLast && isGenerating && (
                <div className="flex items-center gap-1.5 mt-1.5">
                  <div className="w-3 h-3 border-2 border-violet-300 border-t-violet-600 rounded-full animate-spin" />
                  <span className="text-[10px] text-violet-500 dark:text-violet-400">处理中…</span>
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
