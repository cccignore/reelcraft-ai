'use client'

import { useEffect, useRef, useState } from 'react'
import { ProjectStatus } from '@/lib/studio/types'

interface RenderPanelProps {
  projectId: string
  status: ProjectStatus
  finalVideoUrl?: string
  renderError?: string
  onRenderStart: () => void
  onStatusRefresh: () => void
}

export default function RenderPanel({
  projectId,
  status,
  finalVideoUrl,
  renderError,
  onRenderStart,
  onStatusRefresh,
}: RenderPanelProps) {
  const [isStarting, setIsStarting] = useState(false)
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const pollDeadlineRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const refreshRef = useRef(onStatusRefresh)

  useEffect(() => {
    refreshRef.current = onStatusRefresh
  }, [onStatusRefresh])

  useEffect(() => {
    if (status !== 'rendering') {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current)
        pollTimerRef.current = null
      }
      if (pollDeadlineRef.current) {
        clearTimeout(pollDeadlineRef.current)
        pollDeadlineRef.current = null
      }
      return
    }

    refreshRef.current()

    if (!pollTimerRef.current) {
      pollTimerRef.current = setInterval(() => {
        refreshRef.current()
      }, 3000)
    }

    if (!pollDeadlineRef.current) {
      pollDeadlineRef.current = setTimeout(() => {
        if (pollTimerRef.current) {
          clearInterval(pollTimerRef.current)
          pollTimerRef.current = null
        }
        pollDeadlineRef.current = null
      }, 10 * 60 * 1000)
    }

    return () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current)
        pollTimerRef.current = null
      }
      if (pollDeadlineRef.current) {
        clearTimeout(pollDeadlineRef.current)
        pollDeadlineRef.current = null
      }
    }
  }, [status])

  async function handleRender() {
    setIsStarting(true)
    try {
      const res = await fetch(`/api/studio/render/${projectId}`, { method: 'POST' })
      if (!res.ok) {
        const data = await res.json()
        alert(data.error || '启动渲染失败')
        return
      }
      onRenderStart()
    } finally {
      setIsStarting(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded-md bg-gradient-to-br from-orange-400 to-rose-500 flex items-center justify-center flex-shrink-0">
          <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">导出视频</span>
      </div>

      {status === 'draft' && (
        <button
          onClick={handleRender}
          disabled={isStarting}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-all shadow-sm hover:shadow-md active:scale-[0.98]"
        >
          {isStarting ? (
            <>
              <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              启动中…
            </>
          ) : (
            <>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              生成视频
            </>
          )}
        </button>
      )}

      {status === 'rendering' && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 bg-orange-50 dark:bg-orange-950/20 rounded-lg px-3 py-2.5">
            <svg className="w-4 h-4 text-orange-500 animate-spin flex-shrink-0" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <div>
              <p className="text-xs font-medium text-orange-700 dark:text-orange-400">渲染中…</p>
              <p className="text-[10px] text-orange-500/70">Remotion 合成视频中</p>
            </div>
          </div>
          <button onClick={onStatusRefresh} className="w-full text-[11px] text-gray-400 hover:text-gray-600 transition-colors py-1">
            刷新状态
          </button>
        </div>
      )}

      {status === 'completed' && finalVideoUrl && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-xs font-semibold">渲染完成</span>
          </div>
          <video src={finalVideoUrl} controls className="w-full rounded-lg bg-black" style={{ maxHeight: 140 }} />
          <a
            href={finalVideoUrl}
            download
            className="w-full flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors active:scale-[0.98]"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            下载视频
          </a>
          <button
            onClick={async () => {
              await fetch(`/api/studio/projects/${projectId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'draft' }),
              })
              onRenderStart()
            }}
            className="w-full text-[11px] text-gray-400 hover:text-gray-600 transition-colors py-0.5"
          >
            重新渲染
          </button>
        </div>
      )}

      {status === 'failed' && (
        <div className="space-y-2">
          <div className="bg-red-50 dark:bg-red-950/20 rounded-lg px-3 py-2.5">
            <p className="text-xs font-medium text-red-600 dark:text-red-400">渲染失败</p>
            {renderError && <p className="text-[10px] text-red-500/70 mt-0.5 line-clamp-2">{renderError}</p>}
          </div>
          <button
            onClick={handleRender}
            disabled={isStarting}
            className="w-full flex items-center justify-center gap-1.5 bg-red-500 hover:bg-red-600 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors"
          >
            重试渲染
          </button>
        </div>
      )}
    </div>
  )
}
