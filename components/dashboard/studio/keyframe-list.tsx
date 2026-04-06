'use client'

import { memo, useMemo } from 'react'
import { StudioKeyframe, VideoStyle } from '@/lib/studio/types'
import KeyframeCard from './keyframe-card'

interface KeyframeListProps {
  keyframes: StudioKeyframe[]
  projectStyle: VideoStyle
  nextMotionVariantIndex: number
  selectedId?: string
  onSelect: (id: string) => void
  onOpenMotion: (frameId: string) => void
  onUpdate: (frameId: string, patch: Partial<StudioKeyframe>) => void
  onRemove: (frameId: string) => void
  onAdd: () => void
  onMoveUp: (frameId: string) => void
  onMoveDown: (frameId: string) => void
  onGenerateTitle: (frameIndex: number) => void
  onGenerateText: (frameIndex: number) => void
  onGenerateImage: (frameIndex: number) => void
  onGenerateAll: (frameIndex: number) => void
  onGenerateVideo: (frameIndex: number) => void
  onBatchGenerateImages: () => void
  onBatchGenerateVideos: () => void
  onBatchGeneratePipeline: () => void
  batchProgress?: { mode: 'image' | 'video' | 'pipeline'; current: number; total: number; message: string } | null
  isAddingFrame?: boolean
}

function KeyframeList({
  keyframes,
  projectStyle,
  nextMotionVariantIndex,
  selectedId,
  onSelect,
  onOpenMotion,
  onUpdate,
  onRemove,
  onAdd,
  onMoveUp,
  onMoveDown,
  onGenerateTitle,
  onGenerateText,
  onGenerateImage,
  onGenerateAll,
  onGenerateVideo,
  onBatchGenerateImages,
  onBatchGenerateVideos,
  onBatchGeneratePipeline,
  batchProgress,
  isAddingFrame,
}: KeyframeListProps) {
  const totalDuration = useMemo(
    () => keyframes.reduce((acc, kf) => acc + (kf.durationSeconds ?? 4), 0),
    [keyframes]
  )

  return (
    <div className="flex flex-col h-full">
      {/* 面板标题 */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-gray-100 dark:border-gray-800 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-2">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              关键帧
            </span>
            <span className="text-[10px] text-teal-600 dark:text-teal-300 truncate">
              新手建议：先“一键生成内容”再“生成视频”
            </span>
          </div>
          <span className="text-[10px] text-gray-400 dark:text-gray-500 tabular-nums flex-shrink-0">
            {keyframes.length} 帧 · {totalDuration.toFixed(0)}s
          </span>
        </div>

        <div className="rounded-2xl border border-violet-200/70 dark:border-violet-800/40 bg-[linear-gradient(135deg,rgba(139,92,246,0.12),rgba(99,102,241,0.05))] dark:bg-[linear-gradient(135deg,rgba(76,29,149,0.26),rgba(49,46,129,0.16))] px-3 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-violet-700 dark:text-violet-200">批量生成工作流</p>
              <p className="text-[10px] text-violet-600/80 dark:text-violet-300/80 mt-0.5">看完文案后可直接批量生成，减少逐帧重复点击</p>
            </div>
            {batchProgress ? (
              <span className="text-[10px] px-2 py-1 rounded-full bg-white/80 dark:bg-slate-900/60 text-violet-700 dark:text-violet-200 font-medium">
                {batchProgress.current}/{batchProgress.total}
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={onBatchGenerateImages}
              disabled={!!batchProgress}
              className="rounded-xl bg-white/90 dark:bg-slate-900/70 border border-violet-200/70 dark:border-violet-700/40 px-2.5 py-2 text-[11px] font-semibold text-violet-700 dark:text-violet-200 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              全部配图
            </button>
            <button
              onClick={onBatchGenerateVideos}
              disabled={!!batchProgress}
              className="rounded-xl bg-white/90 dark:bg-slate-900/70 border border-amber-200/70 dark:border-amber-700/40 px-2.5 py-2 text-[11px] font-semibold text-amber-700 dark:text-amber-200 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              全部生视频
            </button>
            <button
              onClick={onBatchGeneratePipeline}
              disabled={!!batchProgress}
              className="rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-2.5 py-2 text-[11px] font-semibold text-white disabled:opacity-45 disabled:cursor-not-allowed"
            >
              一键跑完整条
            </button>
          </div>

          {batchProgress ? (
            <div className="space-y-1.5">
              <div className="h-2 rounded-full bg-white/70 dark:bg-slate-950/50 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all"
                  style={{ width: `${Math.max(8, Math.round((batchProgress.current / Math.max(1, batchProgress.total)) * 100))}%` }}
                />
              </div>
              <p className="text-[10px] text-violet-700 dark:text-violet-200">{batchProgress.message}</p>
            </div>
          ) : null}
        </div>
      </div>

      {/* 帧列表 */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
        {keyframes.length === 0 ? (
          <div className="text-center py-10 text-gray-400 dark:text-gray-500">
            <svg className="w-10 h-10 mx-auto mb-2 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
            </svg>
            <p className="text-xs">点击下方按钮添加第一帧</p>
          </div>
        ) : (
          keyframes.map((kf, index) => (
            <KeyframeCard
              key={kf.id}
              keyframe={kf}
              index={index}
              total={keyframes.length}
              projectStyle={projectStyle}
              nextMotionVariantIndex={nextMotionVariantIndex}
              frameId={kf.id}
              isSelected={kf.id === selectedId}
              onSelect={onSelect}
              onOpenMotion={onOpenMotion}
              onUpdate={onUpdate}
              onRemove={onRemove}
              onMoveUp={onMoveUp}
              onMoveDown={onMoveDown}
              onGenerateTitle={onGenerateTitle}
              onGenerateText={onGenerateText}
              onGenerateImage={onGenerateImage}
              onGenerateAll={onGenerateAll}
              onGenerateVideo={onGenerateVideo}
            />
          ))
        )}
      </div>

      {/* 添加帧按钮 */}
      <div className="flex-shrink-0 px-3 py-3 border-t border-gray-100 dark:border-gray-800">
        <button
          onClick={onAdd}
          disabled={isAddingFrame}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-violet-500 hover:bg-violet-600 disabled:opacity-50 text-white text-xs font-semibold transition-all shadow-sm hover:shadow-md active:scale-[0.98]"
        >
          {isAddingFrame ? (
            <>
              <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              添加中…
            </>
          ) : (
            <>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              添加关键帧
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export default memo(KeyframeList)
