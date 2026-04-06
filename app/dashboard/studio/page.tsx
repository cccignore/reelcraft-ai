'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter, useSearchParams } from 'next/navigation'
import StudioHeader from '@/components/dashboard/studio/studio-header'
import KeyframeList from '@/components/dashboard/studio/keyframe-list'
import SceneKitPanel, { type SceneKitTarget } from '@/components/dashboard/studio/scene-kit-panel'
import AIPanel from '@/components/dashboard/studio/ai-panel'
import AgentActivityPanel from '@/components/dashboard/studio/agent-activity-panel'
import RenderPanel from '@/components/dashboard/studio/render-panel'
import TimelineShell from '@/components/dashboard/studio/timeline/timeline-shell'
import { LayerPanel } from '@/components/dashboard/studio/layer-panel'
import { ElementInspector } from '@/components/dashboard/studio/element-inspector'
import { migrateKeyframeToLayers } from '@/lib/studio/migrate'
import { buildTimelineMeta, type TimelineRange } from '@/lib/studio/timeline'
import {
  applyStyleMotionPreset,
  countKeyframeMotionEffects,
  getKeyframeAppliedMotionLabels,
  getPrimaryMotionLayerId,
  resolveNextPresetVariantIndex,
  getStyleMotionPresetLabel,
} from '@/lib/studio/style-motion-preset'
import {
  StudioProject,
  StudioKeyframe,
  StudioLayer,
  AspectRatio,
  VideoStyle,
  ChatMessage,
  AgentEvent,
  StudioAgentActivityLog,
  VideoGenerationError,
  StudioTransitionEffect,
  StudioTimelineTrack,
  FrameTransition,
} from '@/lib/studio/types'

const PreviewPlayer = dynamic(
  () => import('@/components/dashboard/studio/preview-player'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-gray-600">
          <div className="w-8 h-8 border-2 border-gray-600 border-t-violet-400 rounded-full animate-spin" />
          <p className="text-xs">加载预览…</p>
        </div>
      </div>
    ),
  }
)

const TIMELINE_FPS = 30
const DEFAULT_TRACKS: StudioTimelineTrack[] = [
  { id: 'v1', kind: 'video', name: 'V1 主画面', visible: true },
  { id: 't1', kind: 'subtitle', name: 'T1 文案', visible: true },
  { id: 'fx', kind: 'transition', name: 'FX 过渡', visible: true },
]

type BatchAction = 'image' | 'video' | 'pipeline'

type BatchProgress = {
  mode: BatchAction
  current: number
  total: number
  message: string
}

const MAX_AGENT_ACTIVITY_LOGS = 200

function normalizeTimelineProject(project: StudioProject): StudioProject {
  let cursor = 0
  const keyframes = [...project.keyframes]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((kf, index) => {
      const durationFrames = kf.durationFrames ?? Math.max(1, Math.round((kf.durationSeconds || 4) * TIMELINE_FPS))
      const startFrame = typeof kf.startFrame === 'number' ? kf.startFrame : cursor
      cursor = startFrame + durationFrames
      return {
        ...kf,
        order: index,
        startFrame,
        durationFrames,
        durationSeconds: Number((durationFrames / TIMELINE_FPS).toFixed(2)),
        trackId: kf.trackId || 'v1',
        layer: kf.layer ?? 0,
      }
    })

  const transitions: StudioTransitionEffect[] = project.transitions?.length
    ? project.transitions
    : keyframes.slice(1).map((kf, idx) => ({
        id: `tr-${keyframes[idx].id}-${kf.id}`,
        fromKeyframeId: keyframes[idx].id,
        toKeyframeId: kf.id,
        type: kf.transition || 'none',
        durationFrames: kf.transition === 'none' ? 0 : 20,
        trackId: 'fx',
      }))

  return {
    ...project,
    keyframes,
    tracks: project.tracks?.length ? project.tracks : DEFAULT_TRACKS,
    transitions,
    timelineVersion: 1,
  }
}

function mergeProjectServerStatus(localProject: StudioProject | null, incomingProject: StudioProject): StudioProject {
  if (!localProject) return incomingProject

  const localKeyframes = new Map(localProject.keyframes.map((keyframe) => [keyframe.id, keyframe]))
  const keyframes = incomingProject.keyframes.map((incomingKeyframe) => {
    const localKeyframe = localKeyframes.get(incomingKeyframe.id)
    if (!localKeyframe) return incomingKeyframe

    return {
      ...localKeyframe,
      imageSrc: incomingKeyframe.imageSrc ?? localKeyframe.imageSrc,
      imageMimeType: incomingKeyframe.imageMimeType ?? localKeyframe.imageMimeType,
      videoSrc: incomingKeyframe.videoSrc,
      videoStatus: incomingKeyframe.videoStatus,
      videoError: incomingKeyframe.videoError,
      videoGenerationMode: incomingKeyframe.videoGenerationMode,
    }
  })

  return normalizeTimelineProject({
    ...incomingProject,
    title: localProject.title,
    description: localProject.description,
    keyframes,
    transitions: localProject.transitions || incomingProject.transitions,
    tracks: localProject.tracks || incomingProject.tracks,
    aspectRatio: localProject.aspectRatio,
    style: localProject.style,
    sceneKits: localProject.sceneKits ?? incomingProject.sceneKits,
    isGenerating: localProject.isGenerating ?? incomingProject.isGenerating,
    agentActivity: localProject.agentActivity || incomingProject.agentActivity,
  })
}

function findRangeIdForFrame(ranges: TimelineRange[], frame: number) {
  return ranges.find((item) => frame >= item.startFrame && frame <= item.endFrame)?.id
}

// ── 新建对话框 ────────────────────────────────────────────────────────────────

function NewProjectDialog({
  onConfirm,
  onCancel,
}: {
  onConfirm: (payload: { title: string; description: string; sourceUrl: string; autoSource: boolean }) => Promise<void>
  onCancel: () => void
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [autoSource, setAutoSource] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit() {
    if (!title.trim() || loading) return
    setError('')
    setLoading(true)
    const normalizedSourceUrl = sourceUrl.trim()
    if (normalizedSourceUrl) {
      try {
        const parsed = new URL(normalizedSourceUrl)
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          throw new Error('invalid_protocol')
        }
      } catch {
        setError('参考文章 URL 格式不正确，请输入有效的 http(s) 链接')
        setLoading(false)
        return
      }
    }

    try {
      await onConfirm({
        title: title.trim(),
        description: description.trim(),
        sourceUrl: normalizedSourceUrl,
        autoSource,
      })
    } catch (e: any) {
      console.error('[studio/new-project] 创建失败:', e)
      setError(e?.message || '创建失败，请重试')
      setLoading(false)
    }
    // 成功时弹窗已被父组件关闭，不需要 setLoading(false)
  }

  const hasDescription = description.trim().length > 0
  const hasSourceUrl = sourceUrl.trim().length > 0
  const idleBtnLabel = hasSourceUrl
    ? '解析文章并生成初稿'
    : autoSource
    ? '自动检索并生成初稿'
    : hasDescription
    ? 'AI 生成模板'
    : '创建项目'
  const btnLabel = loading
    ? hasSourceUrl
      ? '正在解析文章…'
      : autoSource
      ? '正在生成初稿…'
      : hasDescription
      ? '正在生成模板…'
      : '创建中…'
    : idleBtnLabel

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-sm p-6 border border-gray-200/50 dark:border-gray-700/50">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
            </svg>
          </div>
          <div>
            <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100">新建视频项目</h2>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">填写描述可让 AI 自动生成关键帧模板</p>
          </div>
        </div>

        {/* loading 进度提示 */}
        {loading && (
          <div className="mb-4 flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-800/40">
            <svg className="w-4 h-4 text-violet-500 animate-spin flex-shrink-0" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <div>
              <p className="text-[11px] font-semibold text-violet-700 dark:text-violet-300">
                {hasSourceUrl
                  ? 'AI 正在解析参考文章并生成大纲、文案与镜头编排…'
                  : autoSource
                  ? 'AI 正在自动检索来源并生成事件初稿…'
                  : hasDescription
                  ? 'AI 正在生成关键帧模板…'
                  : '正在创建项目…'}
              </p>
              {(hasDescription || autoSource || hasSourceUrl) && (
                <p className="text-[10px] text-violet-500 dark:text-violet-400 mt-0.5">
                  {hasSourceUrl
                    ? '优先按文章结构改编：先生成结构化大纲，再映射内容编排和关键帧'
                    : autoSource
                    ? '系统将自动决定场景类型、检索主题和时间窗口'
                    : '正在规划叙事结构、生成文案与图片提示词，请稍候'}
                </p>
              )}
            </div>
          </div>
        )}

        {/* 错误提示 */}
        {error && (
          <div className="mb-4 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-800/40">
            <p className="text-[11px] text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        <div className="space-y-3 mb-4">
          <div>
            <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
              项目标题 <span className="text-red-400">*</span>
            </label>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) handleSubmit()
                if (e.key === 'Escape' && !loading) onCancel()
              }}
              placeholder="例如：春节促销活动宣传视频"
              disabled={loading}
              className="w-full border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-violet-400 placeholder-gray-400 disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
              创作描述
              <span className="ml-1 text-[10px] text-gray-400 font-normal">可选 · AI 将自动生成关键帧文案模板</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={"描述视频的创作方向、目标受众、场景风格等…\n例如：春节氛围，展示家庭团圆场景，暖色调，适合家庭向受众"}
              rows={3}
              disabled={loading}
              className="w-full border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-violet-400 placeholder-gray-400 resize-none disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
              参考文章 URL
              <span className="ml-1 text-[10px] text-gray-400 font-normal">可选 · 单篇文章改编优先</span>
            </label>
            <input
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://mp.weixin.qq.com/s/..."
              disabled={loading}
              className="w-full border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-violet-400 placeholder-gray-400 disabled:opacity-60"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
            <input
              type="checkbox"
              checked={autoSource}
              onChange={(e) => setAutoSource(e.target.checked)}
              disabled={loading}
              className="rounded border-gray-300 text-violet-600 focus:ring-violet-500"
            />
            自动检索来源并由 AI 决定场景类型、搜索主题、时间窗口
          </label>
        </div>

        <div className="flex gap-2.5">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors font-medium disabled:opacity-40 disabled:cursor-not-allowed"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={!title.trim() || loading}
            aria-busy={loading}
            className="flex-1 min-h-[46px] px-3 py-2.5 rounded-xl bg-violet-500 hover:bg-violet-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap text-center leading-none"
            title={loading ? btnLabel : idleBtnLabel}
          >
            {loading && (
              <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            )}
            {btnLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── 项目列表页 ────────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  completed: { label: '已完成', cls: 'bg-emerald-500 text-white' },
  rendering: { label: '渲染中', cls: 'bg-amber-500 text-white' },
  failed: { label: '失败', cls: 'bg-red-500 text-white' },
  draft: { label: '草稿', cls: 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300' },
}

function ProjectListPage({
  projects,
  onOpen,
  onNew,
  loading,
}: {
  projects: StudioProject[]
  onOpen: (id: string) => void
  onNew: () => void
  loading: boolean
}) {
  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      {/* 标题栏 */}
      <div className="flex items-end justify-between mb-7">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
            视频工作室
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            关键帧编排 · AI 辅助 · Remotion 渲染
          </p>
        </div>
        <button
          onClick={onNew}
          className="flex items-center gap-2 bg-violet-500 hover:bg-violet-600 text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-sm hover:shadow-md active:scale-[0.98]"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          新建项目
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-2xl bg-gray-100 dark:bg-gray-800 animate-pulse" style={{ height: 180 }} />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-100 to-indigo-100 dark:from-violet-900/30 dark:to-indigo-900/30 flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-violet-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
            </svg>
          </div>
          <h3 className="text-base font-semibold text-gray-700 dark:text-gray-300 mb-1">还没有项目</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-5 text-center max-w-xs">
            创建第一个视频项目，让 AI 把你的创意变成视频
          </p>
          <button
            onClick={onNew}
            className="bg-violet-500 hover:bg-violet-600 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors"
          >
            创建第一个项目
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {/* 新建卡片 */}
          <button
            onClick={onNew}
            className="group flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-violet-400 dark:hover:border-violet-500 text-gray-400 dark:text-gray-500 hover:text-violet-500 transition-all p-6"
            style={{ minHeight: 180 }}
          >
            <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 group-hover:bg-violet-50 dark:group-hover:bg-violet-900/30 flex items-center justify-center transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <span className="text-xs font-semibold">新建项目</span>
          </button>

          {projects.map((p) => {
            const statusCfg = STATUS_CONFIG[p.status] || STATUS_CONFIG.draft
            return (
              <button
                key={p.id}
                onClick={() => onOpen(p.id)}
                className="group text-left bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-700/60 hover:border-violet-300 dark:hover:border-violet-600/50 hover:shadow-lg hover:shadow-violet-100/40 dark:hover:shadow-violet-900/20 transition-all overflow-hidden"
              >
                <div className="relative aspect-video bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 overflow-hidden">
                  {p.keyframes[0]?.imageSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.keyframes[0].imageSrc} alt="" className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300" />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <svg className="w-7 h-7 text-gray-300 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                          d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                      </svg>
                    </div>
                  )}
                  <span className={`absolute top-2 right-2 text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusCfg.cls}`}>
                    {statusCfg.label}
                  </span>
                </div>
                <div className="p-3">
                  <h3 className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                    {p.title}
                  </h3>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                    {p.keyframes.length} 帧 · {p.style} · {new Date(p.updatedAt).toLocaleDateString('zh-CN')}
                  </p>
                  {p.scenarioContext?.scenarioType && (
                    <p className="text-[10px] text-teal-600 dark:text-teal-300 mt-1 truncate">
                      自动场景: {p.scenarioContext.scenarioType}
                    </p>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── 主编辑器 ──────────────────────────────────────────────────────────────────

export default function StudioPageWrapper() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen">
        <div className="flex flex-col items-center gap-3 text-gray-500">
          <div className="w-8 h-8 border-2 border-gray-300 border-t-violet-500 rounded-full animate-spin" />
          <p className="text-sm">加载中…</p>
        </div>
      </div>
    }>
      <StudioPage />
    </Suspense>
  )
}

function StudioPage() {
  const FPS = TIMELINE_FPS
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestedProjectId = searchParams.get('projectId')

  const [projects, setProjects] = useState<StudioProject[]>([])
  const [currentProject, setCurrentProject] = useState<StudioProject | null>(null)
  const [loadingProjects, setLoadingProjects] = useState(true)
  const [showNewDialog, setShowNewDialog] = useState(false)
  const [selectedFrameId, setSelectedFrameId] = useState<string | undefined>()
  const [isSaving, setIsSaving] = useState(false)
  const [isAddingFrame, setIsAddingFrame] = useState(false)
  const [isPublishingTemplate, setIsPublishingTemplate] = useState(false)
  const [batchProgress, setBatchProgress] = useState<BatchProgress | null>(null)

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const [sessionCostUsd, setSessionCostUsd] = useState(0)
  const [lastDeltaCostUsd, setLastDeltaCostUsd] = useState<number | null>(null)
  const [lastCostOperation, setLastCostOperation] = useState<string | null>(null)
  const [previewFrame, setPreviewFrame] = useState(0)
  const [seekRequest, setSeekRequest] = useState<number | null>(null)
  const [timelineZoom, setTimelineZoom] = useState(56)

  // Creative Agent 状态
  const [agentLogs, setAgentLogs] = useState<StudioAgentActivityLog[]>([])
  const agentAbortRef = useRef<AbortController | null>(null)
  const skipAutoLoadRef = useRef(false)

  // 图层系统状态
  const [rightPanelTab, setRightPanelTab] = useState<'ai' | 'layers' | 'agent'>('ai')
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null)
  const [activeSceneKitTarget, setActiveSceneKitTarget] = useState<SceneKitTarget>(null)
  const [motionPresetJustApplied, setMotionPresetJustApplied] = useState(false)

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const videoPollingTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const motionPresetFlashTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // 始终持有最新 project 快照，避免 useCallback 闭包陈旧
  const latestProjectRef = useRef<StudioProject | null>(null)
  const previewFrameRef = useRef(0)
  const committedPreviewFrameRef = useRef(0)
  const previewRangeIdRef = useRef<string | undefined>(undefined)
  const previewFrameSyncAtRef = useRef(0)
  latestProjectRef.current = currentProject

  const timelineMeta = useMemo(() => {
    if (!currentProject) {
      return buildTimelineMeta({ keyframes: [], fps: FPS, zoom: timelineZoom })
    }
    return buildTimelineMeta({
      keyframes: currentProject.keyframes,
      sceneKits: currentProject.sceneKits,
      fps: FPS,
      zoom: timelineZoom,
    })
  }, [currentProject, FPS, timelineZoom])

  const selectedKeyframeWithLayers = useMemo(() => {
    if (!currentProject || !selectedFrameId) return null
    const selected = currentProject.keyframes.find((frame) => frame.id === selectedFrameId)
    return selected ? migrateKeyframeToLayers(selected) : null
  }, [currentProject, selectedFrameId])

  const selectedFrameMotionLabels = useMemo(() => {
    if (!selectedKeyframeWithLayers) return []
    return getKeyframeAppliedMotionLabels(selectedKeyframeWithLayers).slice(0, 3)
  }, [selectedKeyframeWithLayers])

  const selectedFrameMotionCount = useMemo(() => {
    if (!selectedKeyframeWithLayers) return 0
    return countKeyframeMotionEffects(selectedKeyframeWithLayers)
  }, [selectedKeyframeWithLayers])

  const nextMotionVariantIndex = useMemo(() => {
    if (!currentProject) return 0
    return resolveNextPresetVariantIndex(currentProject)
  }, [currentProject])

  const projectCompletion = useMemo(() => {
    if (!currentProject) {
      return { imagesDone: 0, videosDone: 0, total: 0, percent: 0 }
    }
    const total = currentProject.keyframes.length
    const imagesDone = currentProject.keyframes.filter((frame) => Boolean(frame.imageSrc)).length
    const videosDone = currentProject.keyframes.filter((frame) => frame.videoStatus === 'done').length
    const percent = total > 0 ? Math.round(((imagesDone + videosDone) / (total * 2)) * 100) : 0
    return { imagesDone, videosDone, total, percent }
  }, [currentProject])

  const mergeIncomingProject = useCallback(
    (incomingProject: StudioProject, options?: { syncSelection?: boolean; syncPreviewToSelection?: boolean }) => {
      const merged = mergeProjectServerStatus(latestProjectRef.current, incomingProject)
      const mergedTimeline = buildTimelineMeta({
        keyframes: merged.keyframes,
        sceneKits: merged.sceneKits,
        fps: FPS,
        zoom: timelineZoom,
      })
      const nextSelectedFrameId =
        merged.keyframes.find((frame) => frame.id === selectedFrameId)?.id ?? merged.keyframes[0]?.id

      setCurrentProject(merged)

      if (options?.syncSelection !== false) {
        setSelectedFrameId(nextSelectedFrameId)
      }

      if (options?.syncPreviewToSelection) {
        const nextFrame = nextSelectedFrameId
          ? mergedTimeline.ranges.find((range) => range.id === nextSelectedFrameId)?.startFrame ?? 0
          : 0
        previewFrameRef.current = nextFrame
        committedPreviewFrameRef.current = nextFrame
        previewRangeIdRef.current = findRangeIdForFrame(mergedTimeline.ranges, nextFrame)
        previewFrameSyncAtRef.current = Date.now()
        setPreviewFrame(nextFrame)
        setSeekRequest(nextFrame)
      }

      return merged
    },
    [FPS, selectedFrameId, timelineZoom]
  )

  const handlePreviewFrameChange = useCallback(
    (frame: number) => {
      const nextFrame = Math.max(0, Math.min(timelineMeta.totalFrames - 1, Math.round(frame)))
      if (nextFrame === previewFrameRef.current) return

      previewFrameRef.current = nextFrame
      const nextRangeId = findRangeIdForFrame(timelineMeta.ranges, nextFrame)
      const now = Date.now()
      const shouldCommitFrame =
        Math.abs(nextFrame - committedPreviewFrameRef.current) >= FPS ||
        now - previewFrameSyncAtRef.current >= 120 ||
        nextRangeId !== previewRangeIdRef.current

      if (!shouldCommitFrame) return

      previewRangeIdRef.current = nextRangeId
      previewFrameSyncAtRef.current = now
      committedPreviewFrameRef.current = nextFrame
      setPreviewFrame(nextFrame)
    },
    [FPS, timelineMeta.ranges, timelineMeta.totalFrames]
  )

  const jumpToFrame = useCallback(
    (frame: number, frameId?: string) => {
      const clamped = Math.max(0, Math.min(timelineMeta.totalFrames - 1, Math.round(frame)))
      previewFrameRef.current = clamped
      committedPreviewFrameRef.current = clamped
      previewRangeIdRef.current = findRangeIdForFrame(timelineMeta.ranges, clamped)
      previewFrameSyncAtRef.current = Date.now()
      setPreviewFrame(clamped)
      setSeekRequest(clamped)
      if (frameId) setSelectedFrameId(frameId)
    },
    [timelineMeta.ranges, timelineMeta.totalFrames]
  )

  useEffect(() => {
    if (!currentProject) return
    previewFrameRef.current = 0
    committedPreviewFrameRef.current = 0
    previewRangeIdRef.current = findRangeIdForFrame(timelineMeta.ranges, 0)
    previewFrameSyncAtRef.current = Date.now()
    setPreviewFrame(0)
    setSeekRequest(0)
  }, [currentProject?.id])

  useEffect(() => {
    return () => {
      if (motionPresetFlashTimer.current) {
        clearTimeout(motionPresetFlashTimer.current)
      }
      if (saveTimer.current) {
        clearTimeout(saveTimer.current)
      }
      if (videoPollingTimer.current) {
        clearInterval(videoPollingTimer.current)
      }
      if (agentAbortRef.current) {
        agentAbortRef.current.abort()
        agentAbortRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    fetch('/api/studio/projects')
      .then((r) => r.json())
      .then((d) => setProjects((d.projects || []).map((p: StudioProject) => normalizeTimelineProject(p))))
      .catch(() => {})
      .finally(() => setLoadingProjects(false))
  }, [])

  useEffect(() => {
    if (skipAutoLoadRef.current) {
      skipAutoLoadRef.current = false
      return
    }
    if (!requestedProjectId || loadingProjects || currentProject?.id === requestedProjectId) return

    const hit = projects.find((p) => p.id === requestedProjectId)
    if (hit) {
      const cleaned = normalizeTimelineProject({
        ...hit,
        keyframes: hit.keyframes.map(({ generating: _g, skeleton: _s, ...rest }) => rest as StudioKeyframe),
      })
      mergeIncomingProject(cleaned, { syncSelection: true, syncPreviewToSelection: true })
      setAgentLogs(cleaned.agentActivity || [])
      setChatHistory([])
      setSessionCostUsd(hit.totalCostUsd ?? 0)
      setLastDeltaCostUsd(null)
      setLastCostOperation(null)
      return
    }

    fetch(`/api/studio/projects/${requestedProjectId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.project) return
        const project: StudioProject = normalizeTimelineProject({
          ...data.project,
          keyframes: data.project.keyframes.map(
            ({ generating: _g, skeleton: _s, ...rest }: StudioKeyframe) => rest
          ),
        })
        mergeIncomingProject(project, { syncSelection: true, syncPreviewToSelection: true })
        setAgentLogs(project.agentActivity || [])
        setChatHistory([])
        setSessionCostUsd(project.totalCostUsd ?? 0)
        setLastDeltaCostUsd(null)
        setLastCostOperation(null)
      })
      .catch(() => {})
  }, [requestedProjectId, loadingProjects, projects, currentProject?.id, mergeIncomingProject])

  // 自动轮询：当有关键帧正在生成视频时，每 6 秒刷新项目状态
  useEffect(() => {
    const hasGeneratingVideo = currentProject?.keyframes.some(
      (f) => f.videoStatus === 'generating'
    )

    if (hasGeneratingVideo && !videoPollingTimer.current) {
      videoPollingTimer.current = setInterval(async () => {
        const proj = latestProjectRef.current
        if (!proj) return
        const res = await fetch(`/api/studio/projects/${proj.id}`).catch(() => null)
        if (!res?.ok) return
        const data = await res.json()
        const updated = normalizeTimelineProject(data.project as StudioProject)
        const merged = mergeIncomingProject(updated, { syncSelection: false })
        const stillGenerating = merged.keyframes.some((f) => f.videoStatus === 'generating')
        if (!stillGenerating && videoPollingTimer.current) {
          clearInterval(videoPollingTimer.current)
          videoPollingTimer.current = null
        }
      }, 6000)
    } else if (!hasGeneratingVideo && videoPollingTimer.current) {
      clearInterval(videoPollingTimer.current)
      videoPollingTimer.current = null
    }

    return () => {
      // 不在这里清除 timer，因为 effect 可能因无关 state 变化而重新运行
    }
  }, [currentProject?.keyframes.map((f) => f.videoStatus).join(','), mergeIncomingProject]) // eslint-disable-line react-hooks/exhaustive-deps

  function scheduleSave(project: StudioProject) {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    setIsSaving(true)
    saveTimer.current = setTimeout(async () => {
      try {
        // 保存前去掉仅用于 UI 展示的 generating 字段，避免刷新后误显示加载状态
        const cleanKeyframes = project.keyframes.map(({ generating: _g, ...rest }) => rest)
        await fetch(`/api/studio/projects/${project.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: project.title,
            keyframes: cleanKeyframes,
            transitions: project.transitions || [],
            tracks: project.tracks || DEFAULT_TRACKS,
            timelineVersion: 1,
            aspectRatio: project.aspectRatio,
            style: project.style,
            sceneKits: project.sceneKits,
          }),
        })
      } finally {
        setIsSaving(false)
      }
    }, 1500)
  }

  const updateProject = useCallback((patch: Partial<StudioProject>) => {
    const project = latestProjectRef.current
    if (!project) return
    const updated = normalizeTimelineProject({ ...project, ...patch, updatedAt: new Date().toISOString() })
    setCurrentProject(updated)
    scheduleSave(updated)
  }, [])

  function handleApplyStyleMotionPreset() {
    const project = latestProjectRef.current
    if (!project) return

    const presetPatch = applyStyleMotionPreset(project)
    setSelectedLayerId(null)
    updateProject(presetPatch)

    setMotionPresetJustApplied(true)
    if (motionPresetFlashTimer.current) clearTimeout(motionPresetFlashTimer.current)
    motionPresetFlashTimer.current = setTimeout(() => {
      setMotionPresetJustApplied(false)
      motionPresetFlashTimer.current = null
    }, 2200)
  }

  const handleOpenMotionEditor = useCallback((frameId: string) => {
    const project = latestProjectRef.current
    if (!project) return
    const keyframe = project.keyframes.find((frame) => frame.id === frameId)
    const withLayers = keyframe ? migrateKeyframeToLayers(keyframe) : null
    setSelectedFrameId(frameId)
    setRightPanelTab('layers')
    setSelectedLayerId(withLayers ? getPrimaryMotionLayerId(withLayers) : null)
  }, [])

  const handleSelectSceneKitTarget = useCallback((target: SceneKitTarget) => {
    setActiveSceneKitTarget(target)
    if (target?.slot === 'transition' && target.frameId) {
      setSelectedFrameId(target.frameId)
    }
  }, [])

  function appendAgentLog(log: StudioAgentActivityLog) {
    setAgentLogs((prev) => [...prev, log].slice(-MAX_AGENT_ACTIVITY_LOGS))
    setCurrentProject((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        agentActivity: [...(prev.agentActivity || []), log].slice(-MAX_AGENT_ACTIVITY_LOGS),
      }
    })
  }

  async function handleNewProject(payload: { title: string; description: string; sourceUrl: string; autoSource: boolean }) {
    setShowNewDialog(false)
    setChatHistory([])
    setSessionCostUsd(0)
    setLastDeltaCostUsd(null)
    setLastCostOperation(null)
    setAgentLogs([])

    const useCreativeAgent = payload.autoSource || Boolean(payload.sourceUrl.trim()) || Boolean(payload.description.trim())

    // 始终先创建真实项目，确保 ID 稳定
    const createRes = await fetch('/api/studio/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: payload.title,
        description: payload.description || undefined,
        style: 'documentary',
      }),
    })
    if (!createRes.ok) {
      const data = await createRes.json().catch(() => ({}))
      throw new Error(typeof data?.error === 'string' ? data.error : `创建失败（${createRes.status}）`)
    }
    const createData = await createRes.json()
    const project: StudioProject = normalizeTimelineProject({
      ...createData.project,
      agentActivity: createData.project.agentActivity || [],
      isGenerating: useCreativeAgent ? true : undefined,
    } as StudioProject)

    setProjects((prev) => [project, ...prev])
    setCurrentProject(project)
    setSelectedFrameId(project.keyframes[0]?.id)
    window.history.replaceState(window.history.state, '', `/dashboard/studio?projectId=${encodeURIComponent(project.id)}`)

    if (!useCreativeAgent) return

    // 启动 Creative Agent SSE
    setRightPanelTab('agent')
    startCreativeAgentSSE({
      projectId: project.id,
      topic: payload.title,
      description: payload.description,
      sourceUrl: payload.sourceUrl,
    })
  }

  function startCreativeAgentSSE(params: {
    projectId: string
    topic: string
    description?: string
    sourceUrl?: string
  }) {
    const abortController = new AbortController()
    agentAbortRef.current = abortController

    ;(async () => {
      try {
        const res = await fetch('/api/studio/creative-agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: params.topic,
            description: params.description,
            sourceUrl: params.sourceUrl || undefined,
            style: 'documentary',
            projectId: params.projectId,
          }),
          signal: abortController.signal,
        })

        if (!res.ok || !res.body) {
          const data = await res.json().catch(() => ({}))
          throw new Error(typeof data?.error === 'string' ? data.error : `Agent 启动失败（${res.status}）`)
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() || ''

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            try {
              const event = JSON.parse(line.slice(6)) as { type: string; data: any }
              handleCreativeAgentEvent(event)
            } catch { /* ignore parse errors */ }
          }
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return
        console.error('[studio/creative-agent] SSE 失败:', err)
        setAgentLogs((prev) => [
          ...prev,
          { phase: 'generating', message: `连接失败：${err?.message || '未知错误'}`, time: Date.now() },
        ])
      } finally {
        setCurrentProject((prev) => {
          if (!prev) return prev
          if (prev.isGenerating) {
            return { ...prev, isGenerating: undefined } as StudioProject
          }
          return prev
        })
        agentAbortRef.current = null
      }
    })()
  }

  function handleCreativeAgentEvent(event: { type: string; data: any }) {
    if (event.type === 'project_created') {
      // 项目已预先创建，忽略此事件

    } else if (event.type === 'agent_activity') {
      appendAgentLog({
        phase: event.data.phase || 'research',
        message: event.data.message || '',
        detail: event.data.detail,
        time: Date.now(),
      })

    } else if (event.type === 'plan_ready') {
      setCurrentProject((prev) => {
        if (!prev) return prev
        const skeletonKeyframes = (event.data.keyframes || []).map((kf: StudioKeyframe) => ({
          ...kf,
          skeleton: true,
        }))
        return normalizeTimelineProject({
          ...prev,
          keyframes: skeletonKeyframes,
        })
      })
      appendAgentLog({ phase: 'planning', message: `视频规划完成：${event.data.frameCount} 个关键帧`, time: Date.now() })

    } else if (event.type === 'keyframe_ready') {
      const { index, keyframe } = event.data
      setCurrentProject((prev) => {
        if (!prev) return prev
        const keyframes = [...prev.keyframes]
        if (keyframes[index]) {
          keyframes[index] = { ...keyframes[index], ...keyframe, skeleton: undefined }
        }
        return normalizeTimelineProject({ ...prev, keyframes })
      })
      if (index === 0) {
        setSelectedFrameId(event.data.keyframe?.id)
      }

    } else if (event.type === 'keyframe_image_done') {
      const { index, imageSrc, mimeType } = event.data
      setCurrentProject((prev) => {
        if (!prev) return prev
        const keyframes = [...prev.keyframes]
        if (keyframes[index]) {
          keyframes[index] = { ...keyframes[index], imageSrc, imageMimeType: mimeType }
        }
        return normalizeTimelineProject({ ...prev, keyframes })
      })

    } else if (event.type === 'usage') {
      const delta = Number(event.data.deltaCostUsd ?? event.data.costUsd ?? 0)
      const hasServerTotal = typeof event.data.totalCostUsd === 'number' && Number.isFinite(event.data.totalCostUsd)
      setSessionCostUsd((prev) =>
        hasServerTotal ? Number(event.data.totalCostUsd.toFixed(8)) : Number((prev + delta).toFixed(8))
      )
      setLastDeltaCostUsd(delta)
      setLastCostOperation('creative_agent')

    } else if (event.type === 'error') {
      appendAgentLog({ phase: 'generating', message: `错误：${event.data.message}`, time: Date.now() })

    } else if (event.type === 'done') {
      setCurrentProject((prev) => {
        if (!prev) return prev
        const keyframes = prev.keyframes.map(({ skeleton: _, ...rest }) => rest as StudioKeyframe)
        return normalizeTimelineProject({ ...prev, keyframes, isGenerating: undefined } as StudioProject)
      })
      appendAgentLog({ phase: 'generating', message: '创作完成', time: Date.now() })
      const finalProject = latestProjectRef.current
      if (finalProject) {
        scheduleSave(finalProject)
      }
    }
  }

  async function handleOpenProject(id: string) {
    const res = await fetch(`/api/studio/projects/${id}`)
    if (!res.ok) return
    const data = await res.json()
    const project: StudioProject = normalizeTimelineProject({
      ...data.project,
      keyframes: data.project.keyframes.map(({ generating: _g, ...rest }: StudioKeyframe) => rest),
    })
    setCurrentProject(project)
    setAgentLogs(project.agentActivity || [])
    setSelectedFrameId(project.keyframes[0]?.id)
    setChatHistory([])
    setSessionCostUsd(project.totalCostUsd ?? 0)
    setLastDeltaCostUsd(null)
    setLastCostOperation(null)
    window.history.replaceState(window.history.state, '', `/dashboard/studio?projectId=${encodeURIComponent(project.id)}`)
  }

  async function handlePublishTemplate() {
    if (!currentProject || isPublishingTemplate) return
    setIsPublishingTemplate(true)
    try {
      const res = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_from_project',
          projectId: currentProject.id,
          name: `${currentProject.title || '未命名项目'} 模板`,
          scenarioType: currentProject.scenarioContext?.scenarioType,
          publish: true,
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(typeof data?.error === 'string' ? data.error : '发布模板失败')
      }

      alert(`模板发布成功：${data?.template?.name || '未命名模板'}`)
    } catch (error: any) {
      console.error('[studio/template] 发布模板失败:', error)
      alert(error?.message || '发布模板失败，请稍后重试')
    } finally {
      setIsPublishingTemplate(false)
    }
  }

  const handleAddFrame = useCallback(async () => {
    const projectId = latestProjectRef.current?.id
    if (!projectId) return
    setIsAddingFrame(true)
    try {
      const res = await fetch(`/api/studio/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_keyframe' }),
      })
      if (res.ok) {
        const data = await res.json()
        const normalized = normalizeTimelineProject(data.project)
        setCurrentProject(normalized)
        const newFrame = normalized.keyframes[normalized.keyframes.length - 1]
        if (newFrame) setSelectedFrameId(newFrame.id)
      }
    } finally {
      setIsAddingFrame(false)
    }
  }, [])

  const handleRemoveFrame = useCallback(async (frameId: string) => {
    const project = latestProjectRef.current
    if (!project || project.keyframes.length <= 1) return
    const res = await fetch(`/api/studio/projects/${project.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'remove_keyframe', frameId }),
    })
    if (res.ok) {
      const data = await res.json()
      const normalized = normalizeTimelineProject(data.project)
      setCurrentProject(normalized)
      if (selectedFrameId === frameId) setSelectedFrameId(normalized.keyframes[0]?.id)
    }
  }, [selectedFrameId])

  const handleGenerateVideo = useCallback(async (frameIndex: number) => {
    const project = latestProjectRef.current
    if (!project) return
    const frame = project.keyframes[frameIndex]
    if (!frame) return
    if (frame.videoStatus === 'generating') return

    const normalizeVideoError = (raw: any): VideoGenerationError => {
      if (raw && typeof raw === 'object' && raw.stage && raw.code && raw.message) {
        return raw as VideoGenerationError
      }
      return {
        stage: 'startup',
        code: 'START_FAILED',
        message: typeof raw === 'string' && raw.trim() ? raw : '启动失败',
      }
    }

    // 本地先设置 generating 状态，立即反映到 UI
    setCurrentProject((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        keyframes: prev.keyframes.map((f, i) =>
          i === frameIndex
            ? {
                ...f,
                videoStatus: 'generating',
                videoError: undefined,
                videoGenerationMode: undefined,
              }
            : f
        ),
      }
    })

    try {
      const res = await fetch('/api/studio/frame-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: project.id, frameId: frame.id }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        // 失败时恢复状态
        setCurrentProject((prev) => {
          if (!prev) return prev
          return {
            ...prev,
            keyframes: prev.keyframes.map((f, i) =>
              i === frameIndex
                ? {
                    ...f,
                    videoStatus: 'failed',
                    videoError: normalizeVideoError(data?.error),
                  }
                : f
            ),
          }
        })
      }
    } catch {
      setCurrentProject((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          keyframes: prev.keyframes.map((f, i) =>
            i === frameIndex
              ? {
                  ...f,
                  videoStatus: 'failed',
                  videoError: {
                    stage: 'network',
                    code: 'NETWORK_ERROR',
                    message: '网络错误，请稍后重试',
                  },
                }
              : f
          ),
        }
      })
    }
  }, [])

  const handleReorderFrames = useCallback((frameIds: string[]) => {
    const project = latestProjectRef.current
    if (!project) return
    const transitionByTo = new Map((project.transitions || []).map((tr) => [tr.toKeyframeId, tr]))
    const map = new Map(project.keyframes.map((f) => [f.id, f]))
    const reordered = frameIds
      .map((id, i) => {
        const frame = map.get(id)
        if (!frame) return null
        const durationFrames = frame.durationFrames ?? Math.max(1, Math.round((frame.durationSeconds || 4) * TIMELINE_FPS))
        return {
          ...frame,
          order: i,
          durationFrames,
        }
      })
      .filter(Boolean) as StudioKeyframe[]

    let cursor = 0
    const normalized = reordered.map((frame) => {
      const durationFrames = frame.durationFrames ?? Math.max(1, Math.round((frame.durationSeconds || 4) * TIMELINE_FPS))
      const next = {
        ...frame,
        startFrame: cursor,
        durationFrames,
        durationSeconds: Number((durationFrames / TIMELINE_FPS).toFixed(2)),
      }
      cursor += durationFrames
      return next
    })

    const transitions = normalized.slice(1).map((frame, idx) => ({
      id: `tr-${normalized[idx].id}-${frame.id}`,
      fromKeyframeId: normalized[idx].id,
      toKeyframeId: frame.id,
      type: transitionByTo.get(frame.id)?.type || frame.transition || 'none',
      durationFrames:
        (transitionByTo.get(frame.id)?.type || frame.transition || 'none') === 'none'
          ? 0
          : Math.max(
              6,
              transitionByTo.get(frame.id)?.durationFrames || Math.min(20, Math.max(6, Math.round((frame.durationFrames || 120) * 0.2)))
            ),
      trackId: 'fx',
    }))

    updateProject({ keyframes: normalized, transitions })
  }, [updateProject])

  const handleMoveFrame = useCallback((frameId: string, direction: 'up' | 'down') => {
    const project = latestProjectRef.current
    if (!project) return
    const idx = project.keyframes.findIndex((f) => f.id === frameId)
    if (idx < 0) return
    const frames = [...project.keyframes]
    const ti = direction === 'up' ? idx - 1 : idx + 1
    if (ti < 0 || ti >= frames.length) return
    ;[frames[idx], frames[ti]] = [frames[ti], frames[idx]]
    handleReorderFrames(frames.map((f) => f.id))
  }, [handleReorderFrames])

  const handleResizeFrame = useCallback((frameId: string, durationSeconds: number) => {
    const project = latestProjectRef.current
    if (!project) return
    const transitionByTo = new Map((project.transitions || []).map((tr) => [tr.toKeyframeId, tr]))
    const ordered = [...project.keyframes]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((frame) =>
      frame.id === frameId
        ? {
            ...frame,
            durationSeconds,
            durationFrames: Math.max(1, Math.round(durationSeconds * TIMELINE_FPS)),
          }
        : frame
    )

    let cursor = 0
    const keyframes = ordered.map((frame, index) => {
      const durationFrames = frame.durationFrames ?? Math.max(1, Math.round((frame.durationSeconds || 4) * TIMELINE_FPS))
      const next = {
        ...frame,
        order: index,
        startFrame: cursor,
        durationFrames,
        durationSeconds: Number((durationFrames / TIMELINE_FPS).toFixed(2)),
      }
      cursor += durationFrames
      return next
    })

    const transitions = keyframes.slice(1).map((frame, idx) => ({
      id: `tr-${keyframes[idx].id}-${frame.id}`,
      fromKeyframeId: keyframes[idx].id,
      toKeyframeId: frame.id,
      type: transitionByTo.get(frame.id)?.type || frame.transition || 'none',
      durationFrames:
        (transitionByTo.get(frame.id)?.type || frame.transition || 'none') === 'none'
          ? 0
          : Math.max(
              6,
              transitionByTo.get(frame.id)?.durationFrames || Math.min(20, Math.max(6, Math.round((frame.durationFrames || 120) * 0.2)))
            ),
      trackId: 'fx',
    }))

    updateProject({ keyframes, transitions })
  }, [updateProject])

  const handleTransitionChange = useCallback((toFrameId: string, type: FrameTransition) => {
    const project = latestProjectRef.current
    if (!project) return
    const keyframes = project.keyframes.map((frame) =>
      frame.id === toFrameId ? { ...frame, transition: type } : frame
    )
    updateProject({
      keyframes,
      transitions: (project.transitions || []).map((tr) =>
        tr.toKeyframeId === toFrameId ? { ...tr, type, durationFrames: type === 'none' ? 0 : Math.max(6, tr.durationFrames || 12) } : tr
      ),
    })
  }, [updateProject])

  const handleTransitionDurationChange = useCallback((toFrameId: string, durationFrames: number) => {
    const project = latestProjectRef.current
    if (!project) return
    updateProject({
      transitions: (project.transitions || []).map((tr) =>
        tr.toKeyframeId === toFrameId
          ? {
              ...tr,
              durationFrames: tr.type === 'none' ? 0 : Math.max(6, Math.min(90, Math.round(durationFrames))),
            }
          : tr
      ),
    })
  }, [updateProject])

  const handleUpdateFrame = useCallback((frameId: string, patch: Partial<StudioKeyframe>) => {
    const project = latestProjectRef.current
    if (!project) return
    if (typeof patch.durationSeconds === 'number') {
      handleResizeFrame(frameId, patch.durationSeconds)
      return
    }
    if (typeof patch.transition === 'string') {
      handleTransitionChange(frameId, patch.transition as FrameTransition)
      return
    }
    const keyframes = project.keyframes.map((f) => f.id === frameId ? { ...f, ...patch } : f)
    updateProject({ keyframes })
  }, [handleResizeFrame, handleTransitionChange, updateProject])

  const handleAutoArrangeTimeline = useCallback(() => {
    const project = latestProjectRef.current
    if (!project) return
    const ids = [...project.keyframes]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((f) => f.id)
    handleReorderFrames(ids)
  }, [handleReorderFrames])

  const handleGenerate = useCallback(
    async (frameIndex: number, operation: 'title' | 'text' | 'image' | 'all') => {
      // 用 ref 读取最新 project，避免 useCallback 缓存的闭包中 currentProject 陈旧
      const project = latestProjectRef.current
      if (!project || isStreaming) return

      const frameId = project.keyframes[frameIndex]?.id
      if (!frameId) return

      // 全量重生成时，若帧已有内容则二次确认，避免误覆盖用户手动编辑的内容
      if (operation === 'all') {
        const frame = project.keyframes[frameIndex]
        if (frame?.text || frame?.imageSrc) {
          const ok = window.confirm('该帧已有内容，重新生成将覆盖现有文案和配图，是否继续？')
          if (!ok) return
        }
      }

      setIsStreaming(true)
      setStreamingText('')

      // 设置生成标志（不触发 scheduleSave，避免把 generating:true 存盘）
      setCurrentProject((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          keyframes: prev.keyframes.map((f) =>
            f.id === frameId
              ? {
                  ...f,
                  generating: {
                    title: operation === 'title',
                    text: operation === 'text' || operation === 'all',
                    image: operation === 'image' || operation === 'all',
                  },
                }
              : f
          ),
        }
      })

      const opLabel =
        operation === 'title' ? '生成标题'
        : operation === 'text' ? '生成文案'
        : operation === 'image' ? '生成配图'
        : '生成全部内容'
      const userMsg: ChatMessage = {
        role: 'user',
        parts: [{ text: `为第${frameIndex + 1}帧${opLabel}` }],
      }

      let newAssistantMsg: ChatMessage | null = null
      let streamingBuf = ''

      try {
        const res = await fetch('/api/studio/agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId: project.id,
            projectTitle: project.title,
            style: project.style,
            keyframes: project.keyframes,
            targetFrameIndex: frameIndex,
            operation,
            history: chatHistory,
          }),
        })
        if (!res.ok || !res.body) throw new Error('AI 请求失败')

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() || ''

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            try {
              const event: AgentEvent = JSON.parse(line.slice(6))

              if (event.type === 'text_chunk') {
                streamingBuf += event.text
                setStreamingText(streamingBuf)

              } else if (event.type === 'title_done') {
                streamingBuf = ''
                setStreamingText('')
                setCurrentProject((prev) => {
                  if (!prev) return prev
                  return {
                    ...prev,
                    keyframes: prev.keyframes.map((f) =>
                      f.id === frameId
                        ? { ...f, title: event.title, generating: undefined }
                        : f
                    ),
                  }
                })

              } else if (event.type === 'text_done') {
                streamingBuf = ''
                setStreamingText('')
                // 更新字幕，同时清除 generating.text；若图片还在生成则保留 generating.image
                setCurrentProject((prev) => {
                  if (!prev) return prev
                  return {
                    ...prev,
                    keyframes: prev.keyframes.map((f) =>
                      f.id === frameId
                        ? {
                            ...f,
                            text: event.fullText,
                            generating: f.generating?.image ? { image: true } : undefined,
                          }
                        : f
                    ),
                  }
                })

              } else if (event.type === 'prompt_done') {
                setCurrentProject((prev) => {
                  if (!prev) return prev
                  return {
                    ...prev,
                    keyframes: prev.keyframes.map((f) =>
                      f.id === frameId
                        ? { ...f, imagePrompt: event.imagePrompt }
                        : f
                    ),
                  }
                })

              } else if (event.type === 'usage') {
                const delta = Number(event.deltaCostUsd ?? event.costUsd ?? 0)
                const hasServerTotal = typeof event.totalCostUsd === 'number' && Number.isFinite(event.totalCostUsd)
                setSessionCostUsd((prev) =>
                  hasServerTotal
                    ? Number(event.totalCostUsd!.toFixed(8))
                    : Number((prev + delta).toFixed(8))
                )
                setLastDeltaCostUsd(delta)
                setLastCostOperation(event.operation || operation)

              } else if (event.type === 'image_start') {
                setStreamingText('')

              } else if (event.type === 'image_done') {
                // 更新图片，同时清除所有 generating 标志
                setCurrentProject((prev) => {
                  if (!prev) return prev
                  return {
                    ...prev,
                    keyframes: prev.keyframes.map((f) =>
                      f.id === frameId
                        ? {
                            ...f,
                            imageSrc: event.imageSrc,
                            imageMimeType: event.mimeType,
                            generating: undefined,
                          }
                        : f
                    ),
                  }
                })

              } else if (event.type === 'assistant_message') {
                newAssistantMsg = event.message
              }
            } catch { /* ignore parse errors */ }
          }
        }
      } catch (e) {
        console.error('[studio] SSE 失败:', e)
      } finally {
        // 兜底：确保 generating 标志一定被清除（防止网络异常等极端情况）
        setCurrentProject((prev) => {
          if (!prev) return prev
          const updated = {
            ...prev,
            keyframes: prev.keyframes.map((f) =>
              f.id === frameId ? { ...f, generating: undefined } : f
            ),
          }
          // 在这里触发保存（generating 已清除，scheduleSave 会再次 strip，双重保险）
          scheduleSave(updated)
          return updated
        })

        if (newAssistantMsg) setChatHistory((prev) => [...prev, userMsg, newAssistantMsg!])
        else setChatHistory((prev) => [...prev, userMsg])
        setIsStreaming(false)
        setStreamingText('')
      }
    },
    // 不依赖 currentProject，通过 latestProjectRef 读取最新值，避免闭包陈旧
    [isStreaming, chatHistory] // eslint-disable-line react-hooks/exhaustive-deps
  )

  async function refreshProjectStatus() {
    const project = latestProjectRef.current
    if (!project) return
    const res = await fetch(`/api/studio/projects/${project.id}`)
    if (!res.ok) return
    const nextProject = normalizeTimelineProject((await res.json()).project as StudioProject)
    mergeIncomingProject(nextProject, { syncSelection: false })

    if (typeof nextProject.totalCostUsd === 'number' && Number.isFinite(nextProject.totalCostUsd)) {
      setSessionCostUsd((prev) => {
        const next = Number(nextProject.totalCostUsd!.toFixed(8))
        const delta = Number((next - prev).toFixed(8))
        if (delta > 0 && !isStreaming) {
          setLastDeltaCostUsd(delta)
          setLastCostOperation('video_generate')
        }
        return next
      })
    }
  }

  async function waitForFrameVideoCompletion(projectId: string, frameId: string, timeoutMs = 4 * 60 * 1000) {
    const startedAt = Date.now()
    while (Date.now() - startedAt < timeoutMs) {
      await new Promise((resolve) => setTimeout(resolve, 4000))
      const res = await fetch(`/api/studio/projects/${projectId}`).catch(() => null)
      if (!res?.ok) continue
      const data = await res.json().catch(() => null)
      if (!data?.project) continue
      const project = normalizeTimelineProject(data.project as StudioProject)
      const merged = mergeIncomingProject(project, { syncSelection: false })
      const frame = merged.keyframes.find((item) => item.id === frameId)
      if (!frame) throw new Error('关键帧不存在')
      if (frame.videoStatus === 'done') return project
      if (frame.videoStatus === 'failed') {
        const errorMessage =
          typeof frame.videoError === 'string'
            ? frame.videoError
            : frame.videoError?.message || '视频生成失败'
        throw new Error(errorMessage)
      }
    }
    throw new Error('等待视频生成超时，请稍后刷新查看结果')
  }

  const handleBatchGenerate = useCallback(async (mode: BatchAction) => {
    const project = latestProjectRef.current
    if (!project || isStreaming || batchProgress) return

    const frameIndices = project.keyframes.map((_, index) => index)
    setBatchProgress({ mode, current: 0, total: frameIndices.length, message: '准备开始…' })

    try {
      for (let offset = 0; offset < frameIndices.length; offset++) {
        const frameIndex = frameIndices[offset]
        const latest = latestProjectRef.current
        const frame = latest?.keyframes[frameIndex]
        if (!latest || !frame) continue
        setSelectedFrameId(frame.id)

        if (mode === 'image') {
          setBatchProgress({ mode, current: offset + 1, total: frameIndices.length, message: `正在为第 ${offset + 1} 帧生成图片` })
          if (!frame.imageSrc) await handleGenerate(frameIndex, 'image')
          continue
        }

        if (mode === 'video') {
          setBatchProgress({ mode, current: offset + 1, total: frameIndices.length, message: `正在为第 ${offset + 1} 帧生成视频` })
          if (!frame.videoSrc || frame.videoStatus === 'failed') {
            await handleGenerateVideo(frameIndex)
            await waitForFrameVideoCompletion(latest.id, frame.id)
          }
          continue
        }

        setBatchProgress({ mode, current: offset + 1, total: frameIndices.length, message: `正在处理第 ${offset + 1} 帧内容` })
        if (!frame.title || !frame.text || !frame.imageSrc) {
          if (!frame.title) await handleGenerate(frameIndex, 'title')
          if (!frame.text) await handleGenerate(frameIndex, 'text')
          if (!frame.imageSrc) await handleGenerate(frameIndex, 'image')
        }

        const refreshed = latestProjectRef.current?.keyframes[frameIndex]
        if (refreshed && (!refreshed.videoSrc || refreshed.videoStatus === 'failed')) {
          setBatchProgress({ mode, current: offset + 1, total: frameIndices.length, message: `正在为第 ${offset + 1} 帧生成视频` })
          await handleGenerateVideo(frameIndex)
          await waitForFrameVideoCompletion(latestProjectRef.current!.id, refreshed.id)
        }
      }

      setBatchProgress({ mode, current: frameIndices.length, total: frameIndices.length, message: '全部处理完成' })
      setTimeout(() => setBatchProgress(null), 1200)
    } catch (error: any) {
      console.error('[studio/batch] 批量处理失败:', error)
      setBatchProgress((prev) =>
        prev
          ? {
              ...prev,
              message: error?.message || '批量处理失败，请重试',
            }
          : null
      )
      setTimeout(() => setBatchProgress(null), 2200)
    }
  }, [handleGenerate, handleGenerateVideo, isStreaming, batchProgress])

  const handleMoveFrameUp = useCallback((id: string) => handleMoveFrame(id, 'up'), [handleMoveFrame])
  const handleMoveFrameDown = useCallback((id: string) => handleMoveFrame(id, 'down'), [handleMoveFrame])
  const handleGenerateTitleCb = useCallback((i: number) => handleGenerate(i, 'title'), [handleGenerate])
  const handleGenerateTextCb = useCallback((i: number) => handleGenerate(i, 'text'), [handleGenerate])
  const handleGenerateImageCb = useCallback((i: number) => handleGenerate(i, 'image'), [handleGenerate])
  const handleGenerateAllCb = useCallback((i: number) => handleGenerate(i, 'all'), [handleGenerate])
  const handleBatchImages = useCallback(() => handleBatchGenerate('image'), [handleBatchGenerate])
  const handleBatchVideos = useCallback(() => handleBatchGenerate('video'), [handleBatchGenerate])
  const handleBatchPipeline = useCallback(() => handleBatchGenerate('pipeline'), [handleBatchGenerate])

  // ── 项目列表视图 ──────────────────────────────────────────────────────────────
  if (!currentProject) {
    return (
      <>
        <ProjectListPage
          projects={projects}
          loading={loadingProjects}
          onOpen={handleOpenProject}
          onNew={() => setShowNewDialog(true)}
        />
        {showNewDialog && (
          <NewProjectDialog onConfirm={handleNewProject} onCancel={() => setShowNewDialog(false)} />
        )}
      </>
    )
  }


  // ── 编辑器视图 ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col bg-gray-50 dark:bg-gray-950 h-full overflow-hidden min-w-0" data-project-id={currentProject.id}>
      {/* data-project-id 供关键帧内视频上传时读取 */}
      {/* 顶部栏 */}
      <StudioHeader
        title={currentProject.title}
        aspectRatio={currentProject.aspectRatio}
        style={currentProject.style}
        onTitleChange={(title) => updateProject({ title })}
        onAspectRatioChange={(ar: AspectRatio) => updateProject({ aspectRatio: ar })}
        onStyleChange={(s: VideoStyle) => updateProject({ style: s })}
        onApplyStylePreset={handleApplyStyleMotionPreset}
        stylePresetLabel={getStyleMotionPresetLabel(currentProject.style)}
        motionPresetJustApplied={motionPresetJustApplied}
        onBack={() => { skipAutoLoadRef.current = true; setCurrentProject(null); router.replace('/dashboard/studio') }}
        onPublishTemplate={handlePublishTemplate}
        isPublishingTemplate={isPublishingTemplate}
        isSaving={isSaving}
      />

      {/* 三栏主体 */}
      <div className="flex-1 overflow-hidden min-w-0 grid grid-cols-[minmax(280px,340px)_minmax(0,1fr)_minmax(220px,280px)] 2xl:grid-cols-[minmax(320px,360px)_minmax(0,1fr)_minmax(260px,300px)]">

        {/* ── 左栏：场景套件 + 关键帧 ── */}
        <div className="min-w-0 flex flex-col border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
          <div className="overflow-y-auto max-h-64 flex-shrink-0">
            <SceneKitPanel
              sceneKits={currentProject.sceneKits}
              keyframes={currentProject.keyframes}
              onUpdate={(kits) => updateProject({ sceneKits: kits })}
              onSelectKeyframe={setSelectedFrameId}
              selectedKeyframe={currentProject.keyframes.find(kf => kf.id === selectedFrameId)}
              activeTarget={activeSceneKitTarget}
              onUpdateKeyframe={(frameId, updates) => {
                updateProject({
                  keyframes: currentProject.keyframes.map(kf =>
                    kf.id === frameId ? { ...kf, ...updates } : kf
                  ),
                })
              }}
            />
          </div>
          <div className="flex-1 min-h-0">
            <KeyframeList
              keyframes={currentProject.keyframes}
              projectStyle={currentProject.style}
              nextMotionVariantIndex={nextMotionVariantIndex}
              selectedId={selectedFrameId}
              onSelect={setSelectedFrameId}
              onOpenMotion={handleOpenMotionEditor}
              onUpdate={handleUpdateFrame}
              onRemove={handleRemoveFrame}
              onAdd={handleAddFrame}
              onMoveUp={handleMoveFrameUp}
              onMoveDown={handleMoveFrameDown}
              onGenerateTitle={handleGenerateTitleCb}
              onGenerateText={handleGenerateTextCb}
              onGenerateImage={handleGenerateImageCb}
              onGenerateAll={handleGenerateAllCb}
              onGenerateVideo={handleGenerateVideo}
              onBatchGenerateImages={handleBatchImages}
              onBatchGenerateVideos={handleBatchVideos}
              onBatchGeneratePipeline={handleBatchPipeline}
              batchProgress={batchProgress}
              isAddingFrame={isAddingFrame}
            />
          </div>
        </div>

        {/* ── 中栏：预览画布 + 多轨时间轴 ── */}
        <div className="min-w-0 grid min-h-0 overflow-hidden bg-[#edf3fa] dark:bg-[#08101c] grid-rows-[minmax(240px,1.45fr)_minmax(240px,0.78fr)] xl:grid-rows-[minmax(260px,1.35fr)_minmax(260px,0.72fr)]">
          <div className="min-h-0 p-4 pb-2">
            <div className="h-full rounded-2xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-[#0d1627] shadow-[0_8px_32px_rgba(15,23,42,0.08)] dark:shadow-[0_20px_45px_rgba(0,0,0,0.45)] overflow-hidden">
                <div className="h-9 border-b border-slate-100 dark:border-slate-700/60 flex items-center justify-between px-3 text-[11px]">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <span className="font-semibold">实时预览</span>
                    <span className="text-slate-400">·</span>
                    <span>{currentProject.aspectRatio}</span>
                    <span className="text-slate-400">·</span>
                    <span>{currentProject.style}</span>
                    {currentProject.scenarioContext?.scenarioType && (
                      <>
                        <span className="text-slate-400">·</span>
                        <span className="text-teal-600 dark:text-teal-300">{currentProject.scenarioContext.scenarioType}</span>
                      </>
                    )}
                  </div>
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  {selectedFrameMotionLabels.length > 0 && (
                    <>
                      <span className="hidden xl:inline text-teal-600 dark:text-teal-300">
                        当前帧效果：{selectedFrameMotionLabels.join(' / ')}
                      </span>
                      <span className="hidden xl:inline text-slate-400">·</span>
                    </>
                  )}
                  <span>当前帧 {Math.max(1, Math.round(previewFrame + 1))}</span>
                  <span>/</span>
                  <span>{timelineMeta.totalFrames}</span>
                </div>
              </div>
              <div className="h-[calc(100%-36px)] bg-[radial-gradient(circle_at_12%_10%,rgba(99,102,241,0.2),transparent_35%),radial-gradient(circle_at_90%_0%,rgba(56,189,248,0.16),transparent_28%),linear-gradient(180deg,#0f172a_0%,#0b1325_100%)]">
                <PreviewPlayer
                  title={currentProject.title}
                  keyframes={currentProject.keyframes}
                  transitions={currentProject.transitions || []}
                  aspectRatio={currentProject.aspectRatio}
                  style={currentProject.style}
                  sceneKits={currentProject.sceneKits}
                  seekToFrame={seekRequest}
                  onFrameChange={handlePreviewFrameChange}
                />
              </div>
            </div>
          </div>

          {currentProject.keyframes.length > 0 && (
            <div className="min-h-0 px-4 pb-4 pt-1">
              <TimelineShell
                keyframes={currentProject.keyframes}
                tracks={currentProject.tracks || DEFAULT_TRACKS}
                transitions={currentProject.transitions || []}
                sceneKits={currentProject.sceneKits}
                activeSceneKitTarget={activeSceneKitTarget}
                selectedFrameId={selectedFrameId}
                currentFrame={previewFrame}
                fps={FPS}
                zoom={timelineZoom}
                onZoomChange={setTimelineZoom}
                onSelectFrame={setSelectedFrameId}
                onSelectSceneKitTarget={handleSelectSceneKitTarget}
                onSeekFrame={jumpToFrame}
                onReorderFrames={handleReorderFrames}
                onResizeFrame={handleResizeFrame}
                onChangeTransition={handleTransitionChange}
                onChangeTransitionDuration={handleTransitionDurationChange}
                onAutoArrange={handleAutoArrangeTimeline}
              />
            </div>
          )}
        </div>

        {/* ── 右栏：AI / 图层 + 导出 ── */}
        <div className="min-w-0 flex flex-col border-l border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
          {/* 项目进度 + 快速操作 */}
          <div className="flex-shrink-0 border-b border-gray-100 dark:border-gray-800 p-3 space-y-3 bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(249,250,251,0.95))] dark:bg-[linear-gradient(180deg,rgba(17,24,39,0.98),rgba(15,23,42,0.96))]">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/60 bg-slate-50/90 dark:bg-slate-900/60 p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">项目进度</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">图片与视频生成状态一目了然</p>
                </div>
                <span className="text-xs font-semibold text-violet-600 dark:text-violet-300">{projectCompletion.percent}%</span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-white dark:bg-slate-950/70 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400" style={{ width: `${Math.max(4, projectCompletion.percent)}%` }} />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-white dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-700/50 px-2 py-2">
                  <p className="text-[10px] text-slate-400">关键帧</p>
                  <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-100">{projectCompletion.total}</p>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-700/50 px-2 py-2">
                  <p className="text-[10px] text-slate-400">已配图</p>
                  <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-100">{projectCompletion.imagesDone}</p>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-700/50 px-2 py-2">
                  <p className="text-[10px] text-slate-400">已生视频</p>
                  <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-100">{projectCompletion.videosDone}</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-violet-200/70 dark:border-violet-800/40 bg-[linear-gradient(135deg,rgba(139,92,246,0.12),rgba(59,130,246,0.06))] dark:bg-[linear-gradient(135deg,rgba(76,29,149,0.24),rgba(30,41,59,0.18))] p-3 space-y-2.5">
              <div>
                <p className="text-[11px] font-semibold text-violet-700 dark:text-violet-200">快速操作</p>
                <p className="text-[10px] text-violet-600/80 dark:text-violet-300/80 mt-0.5">从这里直接批量推进整条视频创作流程</p>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button onClick={handleBatchPipeline} disabled={!!batchProgress} className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-3 py-2.5 text-[11px] font-semibold text-white disabled:opacity-45 disabled:cursor-not-allowed">
                  一键执行文案 → 配图 → 生视频
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={handleBatchImages} disabled={!!batchProgress} className="rounded-xl border border-violet-200/70 dark:border-violet-700/40 bg-white/90 dark:bg-slate-950/60 px-3 py-2 text-[11px] font-semibold text-violet-700 dark:text-violet-200 disabled:opacity-45 disabled:cursor-not-allowed">全部生成图片</button>
                  <button onClick={handleBatchVideos} disabled={!!batchProgress} className="rounded-xl border border-amber-200/70 dark:border-amber-700/40 bg-white/90 dark:bg-slate-950/60 px-3 py-2 text-[11px] font-semibold text-amber-700 dark:text-amber-200 disabled:opacity-45 disabled:cursor-not-allowed">全部生成视频</button>
                </div>
              </div>
              {batchProgress ? <p className="text-[10px] text-violet-700 dark:text-violet-200">{batchProgress.message}</p> : null}
            </div>
          </div>

          {/* Tab 切换栏：AI 助手 / 图层 / Agent */}
          <div className="flex border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
            {([
              { key: 'ai',     label: 'AI 助手' },
              { key: 'layers', label: '图层动效' },
              { key: 'agent',  label: 'Agent' },
            ] as const).map((t) => (
              <button
                key={t.key}
                onClick={() => setRightPanelTab(t.key)}
                className={`flex-1 py-2 text-[11px] font-medium border-b-2 transition-colors ${
                  rightPanelTab === t.key
                    ? 'border-violet-500 text-violet-600 dark:text-violet-400'
                    : 'border-transparent text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
                }${t.key === 'agent' && currentProject?.isGenerating ? ' animate-pulse' : ''}`}
              >
                {t.label}
                {t.key === 'layers' && selectedFrameMotionCount > 0 && (
                  <span className="ml-1 inline-flex min-w-4 h-4 px-1 items-center justify-center rounded-full bg-violet-100 dark:bg-violet-900/40 text-[9px] text-violet-600 dark:text-violet-300 align-middle">
                    {selectedFrameMotionCount}
                  </span>
                )}
                {t.key === 'agent' && currentProject?.isGenerating && (
                  <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse" />
                )}
              </button>
            ))}
          </div>
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {rightPanelTab === 'agent' ? (
              <AgentActivityPanel logs={agentLogs} isGenerating={currentProject?.isGenerating} />
            ) : rightPanelTab === 'ai' ? (
              <AIPanel
                messages={chatHistory}
                isStreaming={isStreaming}
                streamingText={streamingText}
                sessionCostUsd={sessionCostUsd}
                lastDeltaCostUsd={lastDeltaCostUsd}
                lastCostOperation={lastCostOperation}
              />
            ) : (() => {
              // 图层面板：找到当前选中关键帧，迁移为图层结构
              const selectedKf = currentProject.keyframes.find((f) => f.id === selectedFrameId)
              if (!selectedKf) {
                return (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-500 px-6 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-3">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 6h18M3 12h18M3 18h18M8 3v18M16 3v18" />
                      </svg>
                    </div>
                    <p className="text-[12px] font-medium">图层动效</p>
                    <p className="text-[10px] mt-1 leading-relaxed">
                      选择左侧关键帧后，可以在这里精调文字、背景和数据可视化效果
                    </p>
                  </div>
                )
              }
              const kfWithLayers = migrateKeyframeToLayers(selectedKf)
              const selectedLayer = (kfWithLayers.layers ?? []).find((l) => l.id === selectedLayerId) ?? null

              function updateLayers(layers: StudioLayer[]) {
                // 始终写入完整的 kfWithLayers（含迁移后的 layers 字段），避免旧字段覆盖
                // 使用 currentProject! 因为我们已在 if (!currentProject) 分支之后
                const keyframes = currentProject!.keyframes.map((f) =>
                  f.id === selectedKf!.id ? { ...kfWithLayers, layers } : f
                )
                updateProject({ keyframes })
              }

              function updateLayer(id: string, patch: Partial<StudioLayer>) {
                const layers = (kfWithLayers.layers ?? []).map((l) => l.id === id ? { ...l, ...patch } : l)
                updateLayers(layers)
              }

              return (
                <div className="flex flex-col h-full overflow-hidden">
                  {/* 图层列表（固定高度） */}
                  <div className="flex-shrink-0" style={{ height: selectedLayer ? '45%' : '100%' }}>
                    <LayerPanel
                      keyframe={kfWithLayers}
                      selectedLayerId={selectedLayerId}
                      onSelectLayer={setSelectedLayerId}
                      onUpdateLayers={updateLayers}
                    />
                  </div>
                  {/* 选中图层的属性面板 */}
                  {selectedLayer && (
                    <div className="flex-1 min-h-0 border-t border-gray-100 dark:border-gray-800 overflow-hidden">
                      <ElementInspector
                        layer={selectedLayer}
                        onUpdate={(patch) => updateLayer(selectedLayer.id, patch)}
                      />
                    </div>
                  )}
                </div>
              )
            })()}
          </div>

          {/* 导出面板 - 固定在底部 */}
          <div className="flex-shrink-0 border-t border-gray-100 dark:border-gray-800 p-3 bg-slate-50/70 dark:bg-slate-950/30">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-950/60 p-3">
              <RenderPanel
                projectId={currentProject.id}
                status={currentProject.status}
                finalVideoUrl={currentProject.finalVideoUrl}
                renderError={currentProject.renderError}
                onRenderStart={() => setCurrentProject((prev) => prev ? { ...prev, status: 'rendering' } : prev)}
                onStatusRefresh={refreshProjectStatus}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
