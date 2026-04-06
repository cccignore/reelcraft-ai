'use client'

import { memo, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { StudioKeyframe, FrameTransition, VideoGenerationError, VideoStyle } from '@/lib/studio/types'
import MediaPicker from './media-picker'
import {
  getKeyframeAppliedMotionLabels,
  getKeyframeRecommendedMotionLabels,
} from '@/lib/studio/style-motion-preset'

interface KeyframeCardProps {
  keyframe: StudioKeyframe
  index: number
  total: number
  projectStyle: VideoStyle
  nextMotionVariantIndex: number
  frameId: string
  isSelected: boolean
  onSelect: (frameId: string) => void
  onOpenMotion: (frameId: string) => void
  onUpdate: (frameId: string, patch: Partial<StudioKeyframe>) => void
  onRemove: (frameId: string) => void
  onMoveUp: (frameId: string) => void
  onMoveDown: (frameId: string) => void
  onGenerateTitle: (frameIndex: number) => void
  onGenerateText: (frameIndex: number) => void
  onGenerateImage: (frameIndex: number) => void
  onGenerateAll: (frameIndex: number) => void
  onGenerateVideo: (frameIndex: number) => void
}

const TRANSITIONS: { value: FrameTransition; label: string }[] = [
  { value: 'fade', label: '淡入' },
  { value: 'slide-left', label: '左滑' },
  { value: 'slide-up', label: '上滑' },
  { value: 'zoom', label: '缩放' },
  { value: 'none', label: '无' },
]

function KeyframeCard({
  keyframe,
  index,
  total,
  projectStyle,
  nextMotionVariantIndex,
  frameId,
  isSelected,
  onSelect,
  onOpenMotion,
  onUpdate,
  onRemove,
  onMoveUp,
  onMoveDown,
  onGenerateTitle,
  onGenerateText,
  onGenerateImage,
  onGenerateAll,
  onGenerateVideo,
}: KeyframeCardProps) {
  const [expanded, setExpanded] = useState(isSelected)
  const [showPrompt, setShowPrompt] = useState(false)
  const [showAdvancedAi, setShowAdvancedAi] = useState(false)
  const videoUploadRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isSelected) setExpanded(true)
  }, [isSelected])

  const isSkeleton = Boolean(keyframe.skeleton)
  const isGenerating = keyframe.generating?.title || keyframe.generating?.text || keyframe.generating?.image
  const isVideoGenerating = keyframe.videoStatus === 'generating'
  const isFrameBusy = !!isGenerating || isVideoGenerating || isSkeleton

  const currentModeLabel =
    keyframe.videoGenerationMode === 'image-to-video'
      ? '图生视频'
      : keyframe.videoGenerationMode === 'text-to-video'
      ? '文生视频'
      : keyframe.videoGenerationMode === 'fallback'
      ? '回退文生视频'
      : null

  const normalizedVideoError = useMemo<VideoGenerationError | null>(() => {
    if (!keyframe.videoError) return null
    if (typeof keyframe.videoError === 'string') {
      return { stage: 'unknown', code: 'UNKNOWN_ERROR', message: keyframe.videoError }
    }
    return keyframe.videoError
  }, [keyframe.videoError])

  const appliedMotionLabels = useMemo(
    () => getKeyframeAppliedMotionLabels(keyframe).slice(0, 4),
    [keyframe]
  )
  const recommendedMotionLabels = useMemo(
    () =>
      appliedMotionLabels.length === 0
        ? getKeyframeRecommendedMotionLabels({
            keyframe,
            style: projectStyle,
            index,
            total,
            variantIndex: nextMotionVariantIndex,
          })
        : [],
    [appliedMotionLabels.length, index, keyframe, nextMotionVariantIndex, projectStyle, total]
  )

  const handleSelectCard = useCallback(() => {
    onSelect(frameId)
    setExpanded(true)
  }, [frameId, onSelect])

  const handleOpenMotionClick = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation()
      onOpenMotion(frameId)
    },
    [frameId, onOpenMotion]
  )

  const handleUpdateFrame = useCallback(
    (patch: Partial<StudioKeyframe>) => onUpdate(frameId, patch),
    [frameId, onUpdate]
  )

  const handleRemoveFrame = useCallback(() => onRemove(frameId), [frameId, onRemove])
  const handleMoveFrameUp = useCallback(() => onMoveUp(frameId), [frameId, onMoveUp])
  const handleMoveFrameDown = useCallback(() => onMoveDown(frameId), [frameId, onMoveDown])
  const handleGenerateFrameTitle = useCallback(() => onGenerateTitle(index), [index, onGenerateTitle])
  const handleGenerateFrameText = useCallback(() => onGenerateText(index), [index, onGenerateText])
  const handleGenerateFrameImage = useCallback(() => onGenerateImage(index), [index, onGenerateImage])
  const handleGenerateFrameAll = useCallback(() => onGenerateAll(index), [index, onGenerateAll])
  const handleGenerateFrameVideo = useCallback(() => onGenerateVideo(index), [index, onGenerateVideo])

  const handleToggleExpanded = useCallback(() => setExpanded((prev) => !prev), [])
  const handleToggleAdvancedAi = useCallback(() => setShowAdvancedAi((prev) => !prev), [])
  const handleTogglePrompt = useCallback(() => setShowPrompt((prev) => !prev), [])
  const handleVideoUploadClick = useCallback(() => videoUploadRef.current?.click(), [])

  const stageLabelMap = useMemo<Record<VideoGenerationError['stage'], string>>(
    () => ({
      prompt: 'Prompt生成失败',
      veo_generate: 'Veo生成失败',
      download: '视频下载失败',
      startup: '启动失败',
      network: '网络错误',
      unknown: '未知错误',
    }),
    []
  )

  if (isSkeleton) {
    return (
      <div
        className={`rounded-2xl overflow-hidden transition-all duration-200 ring-1 ring-slate-200/90 dark:ring-slate-700/60 shadow-sm`}
        onClick={handleSelectCard}
      >
        <div className="flex items-start gap-3 px-3.5 py-3 bg-white dark:bg-gray-850 animate-pulse">
          <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
            <span className="text-sm font-bold text-gray-300 dark:text-gray-600">{index + 1}</span>
          </div>
          <div className="flex-1 min-w-0 space-y-2 pt-0.5">
            <div className="h-3.5 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
            <div className="space-y-1.5">
              <div className="h-2.5 w-full bg-gray-100 dark:bg-gray-800 rounded" />
              <div className="h-2.5 w-3/4 bg-gray-100 dark:bg-gray-800 rounded" />
            </div>
            <div className="flex items-center gap-1.5 pt-0.5">
              <div className="w-3 h-3 border-2 border-violet-300 border-t-violet-600 rounded-full animate-spin" />
              <span className="text-[10px] text-violet-500 dark:text-violet-400">
                {keyframe.title ? `正在生成：${keyframe.title}` : '等待 Agent 创作…'}
              </span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`rounded-2xl overflow-hidden transition-all duration-200 ${
        isSelected
          ? 'ring-2 ring-violet-400/80 dark:ring-violet-500 shadow-[0_16px_34px_rgba(139,92,246,0.12)] dark:shadow-[0_22px_40px_rgba(76,29,149,0.28)]'
          : 'ring-1 ring-slate-200/90 dark:ring-slate-700/60 hover:ring-violet-200 dark:hover:ring-violet-700/50 shadow-sm'
      }`}
    >
      {/* ── 帧头部 ── */}
      <div
        className={`flex items-start gap-3 px-3.5 py-3 cursor-pointer select-none ${
          isSelected
            ? 'bg-[linear-gradient(135deg,rgba(245,243,255,0.98),rgba(250,245,255,0.9))] dark:bg-[linear-gradient(135deg,rgba(58,28,102,0.32),rgba(17,24,39,0.92))]'
            : 'bg-white dark:bg-gray-850'
        }`}
        onClick={handleSelectCard}
      >
        {/* 缩略图或序号 */}
        <div className="flex-shrink-0 w-12 h-12 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 relative ring-1 ring-black/5 dark:ring-white/5">
          {keyframe.imageSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={keyframe.imageSrc} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
                <span className={`text-sm font-bold ${isSelected ? 'text-violet-500' : 'text-gray-400'}`}>
                  {index + 1}
                </span>
            </div>
          )}
          {isGenerating && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <svg className="w-3.5 h-3.5 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          )}
        </div>

        {/* 预览：标题 + 文案 */}
        <div className="flex-1 min-w-0">
          {keyframe.title && (
            <p className="text-[10px] font-semibold text-violet-500 dark:text-violet-300 truncate mb-1 tracking-wide">
              {keyframe.title}
            </p>
          )}
          {keyframe.text ? (
            <p className="text-[13px] font-semibold text-gray-800 dark:text-gray-100 line-clamp-2 leading-snug">
              {keyframe.text}
            </p>
          ) : (
            <p className="text-xs text-gray-400 dark:text-gray-500 italic">点击展开编辑…</p>
          )}
          <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 flex items-center gap-1.5 flex-wrap">
            <span>{keyframe.durationSeconds ?? 4}s · {TRANSITIONS.find((t) => t.value === keyframe.transition)?.label ?? '淡入'}</span>
            {keyframe.videoSrc && keyframe.videoStatus === 'done' && (
              <span className="flex items-center gap-0.5 text-emerald-500">
                <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
                视频
              </span>
            )}
            {isVideoGenerating && (
              <span className="flex items-center gap-0.5 text-amber-500">
                <svg className="w-2.5 h-2.5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                生成中
              </span>
            )}
          </p>
          {keyframe.sourceRefs?.length ? (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {keyframe.sourceRefs.slice(0, 2).map((source) => (
                <a
                  key={`${source.url}-${source.title}`}
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-[9px] px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950/30 text-teal-600 dark:text-teal-300 truncate max-w-[140px]"
                  title={source.title}
                >
                  {source.title}
                </a>
              ))}
            </div>
          ) : null}

          {appliedMotionLabels.length > 0 ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-1">
              <span className="text-[9px] text-gray-400 dark:text-gray-500">已应用</span>
              {appliedMotionLabels.map((label) => (
                <span
                  key={label}
                  className="text-[9px] px-1.5 py-0.5 rounded bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-300"
                >
                  {label}
                </span>
              ))}
            </div>
          ) : recommendedMotionLabels.length > 0 ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-1">
              <span className="text-[9px] text-gray-400 dark:text-gray-500">推荐</span>
              {recommendedMotionLabels.map((label) => (
                <span
                  key={label}
                  className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-50 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-300"
                >
                  {label}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-1.5">
            <button
              type="button"
              onClick={handleOpenMotionClick}
              className="text-[10px] font-medium text-violet-500 hover:text-violet-600 dark:text-violet-300 dark:hover:text-violet-200"
            >
              {appliedMotionLabels.length > 0 ? '精调动效' : '去配置动效'}
            </button>
          </div>
        </div>

        {/* 操作 */}
        <div className="flex-shrink-0 flex items-center gap-1 rounded-xl bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/60 px-1 py-1" onClick={(e) => e.stopPropagation()}>
          {/* 移动顺序：用带竖线的实心箭头，与展开箭头明显区分 */}
          <div className="flex flex-col" title="调整顺序">
            <button
              onClick={handleMoveFrameUp}
              disabled={index === 0}
              className="p-1 text-gray-300 hover:text-violet-500 dark:text-gray-600 dark:hover:text-violet-400 disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
              title="上移"
            >
              {/* 带竖杆的箭头：区别于纯 chevron */}
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19V5m-5 5l5-5 5 5" />
              </svg>
            </button>
            <button
              onClick={handleMoveFrameDown}
              disabled={index === total - 1}
              className="p-1 text-gray-300 hover:text-violet-500 dark:text-gray-600 dark:hover:text-violet-400 disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
              title="下移"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 5v14m5-5l-5 5-5-5" />
              </svg>
            </button>
          </div>

          <div className="w-px h-6 bg-gray-100 dark:bg-gray-700 mx-0.5" />

          {/* 展开/收起：纯 chevron，旋转状态明确 */}
          <button
            onClick={handleToggleExpanded}
            className="p-1.5 text-gray-300 hover:text-gray-600 dark:text-gray-600 dark:hover:text-gray-300 transition-colors"
            title={expanded ? '收起' : '展开'}
          >
            <svg
              className={`w-3.5 h-3.5 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* 删除 */}
          <button
            onClick={handleRemoveFrame}
            disabled={total <= 1}
            className="p-1.5 text-gray-300 hover:text-red-400 dark:text-gray-600 dark:hover:text-red-400 disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
            title="删除此帧"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── 展开内容 ── */}
      {expanded && (
        <div className="bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(251,251,255,0.96))] dark:bg-[linear-gradient(180deg,rgba(15,23,42,0.95),rgba(17,24,39,0.98))] border-t border-gray-100 dark:border-gray-800 px-3.5 py-3.5 space-y-3.5">

          {/* 推荐流程提示 */}
          <div className="rounded-lg border border-violet-200/70 dark:border-violet-800/50 bg-violet-50/80 dark:bg-violet-950/20 px-2.5 py-2 flex items-center justify-between gap-2">
            <p className="text-[10px] text-violet-700 dark:text-violet-300">
              推荐：<span className="font-semibold">文案</span> → <span className="font-semibold">配图</span> → <span className="font-semibold">生视频</span>
            </p>
            {isFrameBusy && (
              <span className="text-[9px] text-amber-600 dark:text-amber-400 bg-amber-100/80 dark:bg-amber-900/30 px-1.5 py-0.5 rounded-full">
                正在处理中
              </span>
            )}
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleGenerateFrameAll}
                disabled={isFrameBusy}
                className="flex items-center justify-center gap-1 text-[11px] font-semibold px-3 py-2 rounded-lg bg-gradient-to-r from-violet-500 to-indigo-500 text-white hover:from-violet-600 hover:to-indigo-600 disabled:opacity-45 disabled:cursor-not-allowed transition-all shadow-sm"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
                {isGenerating ? '处理中…' : '一键生成内容'}
              </button>
              <button
                onClick={handleGenerateFrameVideo}
                disabled={isFrameBusy}
                className="flex items-center justify-center gap-1 text-[11px] font-semibold px-3 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white disabled:opacity-45 disabled:cursor-not-allowed transition-all shadow-sm"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                {isVideoGenerating ? '视频生成中…' : '生成视频'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handleToggleAdvancedAi}
                className="text-[10px] text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                {showAdvancedAi ? '收起高级AI操作' : '展开高级AI操作'}
              </button>
              <span className="text-[9px] text-gray-400">新手建议先点“一键生成内容”</span>
            </div>

            {showAdvancedAi && (
              <div className="flex items-center gap-1.5 flex-wrap rounded-lg border border-gray-200 dark:border-gray-700 px-2 py-2 bg-gray-50/70 dark:bg-gray-800/50">
                <button
                  onClick={handleGenerateFrameTitle}
                  disabled={isFrameBusy}
                  className="flex items-center gap-1 text-[10px] font-medium px-2 py-1.5 rounded-md border border-violet-200/80 dark:border-violet-700/50 bg-white dark:bg-violet-950/15 text-violet-600 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                >
                  {keyframe.generating?.title ? '标题处理中…' : '仅生成标题'}
                </button>
                <button
                  onClick={handleGenerateFrameText}
                  disabled={isFrameBusy}
                  className="flex items-center gap-1 text-[10px] font-medium px-2 py-1.5 rounded-md border border-blue-200/80 dark:border-blue-700/50 bg-white dark:bg-blue-950/15 text-blue-600 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                >
                  {keyframe.generating?.text ? '文案处理中…' : '仅生成文案'}
                </button>
                <button
                  onClick={handleGenerateFrameImage}
                  disabled={isFrameBusy}
                  className="flex items-center gap-1 text-[10px] font-medium px-2 py-1.5 rounded-md border border-purple-200/80 dark:border-purple-700/50 bg-white dark:bg-purple-950/15 text-purple-600 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                >
                  {keyframe.generating?.image ? '配图处理中…' : '仅生成配图'}
                </button>
              </div>
            )}
          </div>

          {/* 图片 */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/60 bg-white/80 dark:bg-slate-950/40 p-2.5">
            <MediaPicker
              imageSrc={keyframe.imageSrc}
              isGeneratingImage={keyframe.generating?.image}
              onImageChange={(src, mimeType) => handleUpdateFrame({ imageSrc: src, imageMimeType: mimeType })}
              onImageRemove={() => handleUpdateFrame({ imageSrc: undefined, imageMimeType: undefined })}
              onGenerateImage={handleGenerateFrameImage}
            />
          </div>

          {/* 视频素材 */}
          <div className="space-y-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 bg-white/80 dark:bg-slate-950/40 p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                视频素材
              </span>
              {keyframe.videoSrc && (
                <button
                  onClick={() =>
                    handleUpdateFrame({
                      videoSrc: undefined,
                      videoStatus: undefined,
                      videoError: undefined,
                      videoGenerationMode: undefined,
                    })
                  }
                  className="text-[10px] text-red-400 hover:text-red-500 transition-colors"
                >
                  移除
                </button>
              )}
            </div>

            {/* 有视频时显示预览 */}
            {keyframe.videoSrc && keyframe.videoStatus === 'done' ? (
              <div className="relative group aspect-video rounded-lg overflow-hidden bg-black">
                <video
                  src={keyframe.videoSrc}
                  className="w-full h-full object-cover"
                  muted
                  loop
                  playsInline
                  onMouseEnter={(e) => (e.currentTarget as HTMLVideoElement).play()}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLVideoElement).pause(); (e.currentTarget as HTMLVideoElement).currentTime = 0 }}
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <div className="flex gap-2">
                    <button
                      onClick={handleGenerateFrameVideo}
                      disabled={isFrameBusy}
                      className="bg-white/90 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed text-gray-800 text-[10px] px-2.5 py-1.5 rounded-md font-semibold"
                    >
                      重新生成
                    </button>
                    <button
                      onClick={handleVideoUploadClick}
                      disabled={isFrameBusy}
                      className="bg-white/90 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed text-gray-800 text-[10px] px-2.5 py-1.5 rounded-md font-semibold"
                    >
                      替换上传
                    </button>
                  </div>
                </div>
                <div className="absolute bottom-1.5 left-2 flex items-center gap-1 bg-black/60 px-1.5 py-0.5 rounded text-white text-[9px]">
                  <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Veo3
                </div>
                {currentModeLabel && (
                  <div className="absolute top-1.5 right-2 bg-black/65 px-1.5 py-0.5 rounded text-[9px] text-white">
                    本次：{currentModeLabel}
                  </div>
                )}
              </div>
            ) : isVideoGenerating ? (
              /* 生成进度 */
              <div className="aspect-video rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 flex flex-col items-center justify-center gap-2">
                <svg className="w-6 h-6 text-amber-500 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400">Veo3 生成中…</p>
                <p className="text-[9px] text-amber-500/70">约 60–120 秒，请稍候</p>
              </div>
            ) : keyframe.videoStatus === 'failed' ? (
              /* 失败状态 */
              <div className="aspect-video rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 flex flex-col items-center justify-center gap-2 px-3">
                <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-[10px] font-semibold text-red-600 text-center">
                  {stageLabelMap[normalizedVideoError?.stage || 'unknown']}
                </p>
                <p className="text-[10px] text-red-500 text-center line-clamp-3">
                  {normalizedVideoError?.message || '生成失败'}
                </p>
                <p className="text-[9px] text-red-400/80 text-center">
                  错误码：{normalizedVideoError?.code || 'UNKNOWN_ERROR'}
                </p>
                <button
                  onClick={handleGenerateFrameVideo}
                  disabled={isFrameBusy}
                  className="text-[10px] bg-red-500 hover:bg-red-600 disabled:opacity-45 disabled:cursor-not-allowed text-white px-2.5 py-1 rounded-md font-medium"
                >
                  重试
                </button>
              </div>
            ) : (
              <button
                onClick={handleVideoUploadClick}
                disabled={isFrameBusy}
                className="w-full flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-violet-300 dark:hover:border-violet-600 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-medium transition-colors"
                title="上传视频文件"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                上传视频素材
              </button>
            )}

            {/* 隐藏的视频上传 input */}
            <input
              ref={videoUploadRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                e.target.value = ''
                // 通过上传接口提交
                const projectIdEl = document.querySelector<HTMLInputElement>('[data-project-id]')
                const projectId = projectIdEl?.dataset.projectId
                if (!projectId) return

                const formData = new FormData()
                formData.append('file', file)
                formData.append('projectId', projectId)
                formData.append('frameId', keyframe.id)
                try {
                  const res = await fetch('/api/studio/frame-video/upload', { method: 'POST', body: formData })
                  if (res.ok) {
                    const data = await res.json()
                    handleUpdateFrame({
                      videoSrc: data.videoSrc,
                      videoStatus: 'done',
                      videoError: undefined,
                      videoGenerationMode: undefined,
                    })
                  } else {
                    alert('上传失败，请重试')
                  }
                } catch {
                  alert('上传异常')
                }
              }}
            />

            <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/40 px-2.5 py-2 text-[10px] text-amber-700 dark:text-amber-200 leading-relaxed">
              建议上传与当前比例相近、时长不短于当前关键帧的视频素材。若素材时长更长，成片会按当前关键帧时长截取；若素材更短，建议先手动调整关键帧时长后再预览。
            </div>
          </div>

          {/* 三字段编辑区 */}
          <div className="space-y-2 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 bg-white/80 dark:bg-slate-950/40 p-2.5">
            {/* 小标题 */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-semibold text-violet-500 dark:text-violet-400 uppercase tracking-wide">
                  标题
                </label>
                <span className="text-[9px] text-gray-400">方向定位，不在画面展示</span>
              </div>
              <input
                type="text"
                value={keyframe.title ?? ''}
                onChange={(e) => handleUpdateFrame({ title: e.target.value })}
                placeholder="如：开篇点题"
                className="w-full text-xs text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-violet-400 dark:focus:ring-violet-600 placeholder-gray-400"
              />
            </div>

            {/* 文案 */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-semibold text-blue-500 dark:text-blue-400 uppercase tracking-wide">
                  文案
                </label>
                <span className="text-[9px] text-gray-400">简洁，用于最终成片字幕层，不写入原始素材</span>
              </div>
              <textarea
                value={keyframe.text}
                onChange={(e) => handleUpdateFrame({ text: e.target.value })}
                placeholder="输入文案，或点击上方 AI 生成文案…"
                rows={2}
                className="w-full text-xs text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 dark:focus:ring-blue-600 placeholder-gray-400"
              />
            </div>

            {/* 图片 Prompt（可折叠） */}
            <div>
              <button
                type="button"
                onClick={handleTogglePrompt}
                className="flex items-center gap-1 text-[10px] font-semibold text-purple-500 dark:text-purple-400 uppercase tracking-wide mb-1 hover:text-purple-600 transition-colors"
              >
                <svg
                  className={`w-3 h-3 transition-transform duration-150 ${showPrompt ? 'rotate-90' : ''}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                图片 Prompt
                {keyframe.imagePrompt && !showPrompt && (
                  <span className="ml-1 text-[9px] text-gray-400 font-normal normal-case tracking-normal truncate max-w-[120px]">
                    {keyframe.imagePrompt.slice(0, 30)}…
                  </span>
                )}
              </button>
              {showPrompt && (
                <textarea
                  value={keyframe.imagePrompt ?? ''}
                  onChange={(e) => handleUpdateFrame({ imagePrompt: e.target.value })}
                  placeholder="英文图片生成 prompt，如：A cinematic wide shot of…"
                  rows={3}
                  className="w-full text-xs text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-purple-400 dark:focus:ring-purple-600 placeholder-gray-400 font-mono"
                />
              )}
            </div>
          </div>

          {/* 时长 */}
          <div className="space-y-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 bg-white/80 dark:bg-slate-950/40 p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400">时长</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={1} max={15} step={0.5}
                  value={keyframe.durationSeconds ?? 4}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value)
                    if (Number.isFinite(v) && v >= 1 && v <= 15) {
                      handleUpdateFrame({ durationSeconds: v })
                    }
                  }}
                  className="w-12 text-[11px] text-center font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 border-0 rounded focus:outline-none focus:ring-1 focus:ring-violet-400 py-0.5 tabular-nums"
                />
                <span className="text-[10px] text-gray-400">秒</span>
              </div>
            </div>
            <input
              type="range" min={1} max={15} step={0.5}
              value={keyframe.durationSeconds ?? 4}
              onChange={(e) => {
                const v = parseFloat(e.target.value)
                if (Number.isFinite(v)) handleUpdateFrame({ durationSeconds: v })
              }}
              className="w-full h-1.5 accent-violet-500 cursor-pointer"
            />
            <div className="flex justify-between text-[9px] text-gray-300 dark:text-gray-600">
              <span>1s</span>
              <span>8s</span>
              <span>15s</span>
            </div>
          </div>

          {/* 入场过渡 */}
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 bg-white/80 dark:bg-slate-950/40 p-2.5">
            <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400 flex-shrink-0">入场</span>
            <div className="flex gap-0.5 flex-1">
              {TRANSITIONS.map((t) => (
                <button
                  key={t.value}
                  onClick={() => handleUpdateFrame({ transition: t.value })}
                  className={`flex-1 text-[10px] py-1 rounded transition-all ${
                    keyframe.transition === t.value
                      ? 'bg-violet-500 text-white font-medium'
                      : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

        </div>
      )}
    </div>
  )
}

export default memo(KeyframeCard)
