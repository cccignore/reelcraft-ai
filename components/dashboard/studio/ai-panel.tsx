'use client'

import { useEffect, useRef } from 'react'
import { ChatMessage } from '@/lib/studio/types'

function useThrottledScrollToBottom(bottomRef: React.RefObject<HTMLDivElement | null>, dep: unknown) {
  const lastScrollRef = useRef(0)
  useEffect(() => {
    const now = Date.now()
    if (now - lastScrollRef.current < 150) return
    lastScrollRef.current = now
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [dep, bottomRef])
}

interface AIPanelProps {
  messages: ChatMessage[]
  isStreaming: boolean
  streamingText?: string
  sessionCostUsd?: number
  lastDeltaCostUsd?: number | null
  lastCostOperation?: string | null
}

function formatUsd(value: number) {
  if (value < 0.0001) return value.toExponential(2)
  return value.toFixed(4)
}

function operationLabel(operation: string | null | undefined) {
  if (!operation) return '本次操作'
  if (operation === 'title') return '本次标题'
  if (operation === 'text') return '本次文案'
  if (operation === 'image') return '本次配图'
  if (operation === 'all') return '本次全部'
  if (operation === 'video_generate') return '本次视频'
  if (operation === 'video_prompt') return '本次视频提示词'
  return '本次操作'
}

export default function AIPanel({
  messages,
  isStreaming,
  streamingText,
  sessionCostUsd,
  lastDeltaCostUsd,
  lastCostOperation,
}: AIPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  // Scroll to bottom on new messages; throttle during streaming to avoid layout thrashing
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])
  useThrottledScrollToBottom(bottomRef, streamingText)

  if (messages.length === 0 && !isStreaming) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center mb-3">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        </div>
        <p className="text-xs font-semibold text-gray-600 dark:text-gray-400">AI 创作助手</p>
        <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1.5 leading-relaxed">
          在关键帧卡片中点击<br />
          <span className="text-violet-500">AI 文案</span> 或 <span className="text-purple-500">AI 配图</span><br />
          开始生成
        </p>
        {typeof sessionCostUsd === 'number' && sessionCostUsd > 0 && (
          <div className="mt-3 flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-2.5 py-1 rounded-full">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            项目累计 ${formatUsd(sessionCostUsd)}
          </div>
        )}
        {typeof lastDeltaCostUsd === 'number' && lastDeltaCostUsd > 0 && (
          <div className="mt-2 flex items-center gap-1 text-[10px] text-violet-600 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/30 px-2.5 py-1 rounded-full">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V7m0 1v8" />
            </svg>
            {operationLabel(lastCostOperation)} +${formatUsd(lastDeltaCostUsd)}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-shrink-0 flex items-center gap-2 px-3 py-2 border-b border-gray-100 dark:border-gray-800">
        <div className="w-4 h-4 rounded bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center">
          <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        </div>
        <span className="text-[11px] font-semibold text-gray-600 dark:text-gray-400">AI 日志</span>
        <div className="ml-auto flex items-center gap-2">
          {typeof sessionCostUsd === 'number' && sessionCostUsd > 0 && (
            <span
              className="flex items-center gap-0.5 text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-1.5 py-0.5 rounded-full"
              title="项目 AI 调用累计成本（含历史）"
            >
              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              累计 ${formatUsd(sessionCostUsd)}
            </span>
          )}
          {typeof lastDeltaCostUsd === 'number' && lastDeltaCostUsd > 0 && (
            <span
              className="flex items-center gap-0.5 text-[10px] text-violet-600 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/30 px-1.5 py-0.5 rounded-full"
              title="最近一次 AI 操作成本"
            >
              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V7m0 1v8" />
              </svg>
              {operationLabel(lastCostOperation)} +${formatUsd(lastDeltaCostUsd)}
            </span>
          )}
          {isStreaming && (
            <span className="flex items-center gap-1 text-[10px] text-violet-500">
              <svg className="w-2.5 h-2.5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              生成中
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[88%] rounded-xl px-2.5 py-1.5 text-[11px] leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-violet-500 text-white rounded-br-none'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-bl-none'
              }`}
            >
              {msg.parts.map((p) => p.text).join('')}
            </div>
          </div>
        ))}

        {isStreaming && streamingText && (
          <div className="flex justify-start">
            <div className="max-w-[88%] rounded-xl rounded-bl-none px-2.5 py-1.5 text-[11px] leading-relaxed bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
              {streamingText}
              <span className="inline-block w-1 h-3 bg-violet-400 animate-pulse ml-0.5 rounded-sm" />
            </div>
          </div>
        )}

        {isStreaming && !streamingText && (
          <div className="flex justify-start">
            <div className="rounded-xl rounded-bl-none px-3 py-2 bg-gray-100 dark:bg-gray-800">
              <div className="flex gap-1 items-center">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  )
}
