'use client'

import { useEffect, useMemo, useState } from 'react'
import { SceneKits, StudioKeyframe } from '@/lib/studio/types'

interface SceneKitOption {
  assetId: string
  label: string
  thumbStyle: React.CSSProperties
}

const INTRO_KITS: SceneKitOption[] = [
  {
    assetId: 'PK-001-BRAND-INTRO-STD',
    label: '品牌开场',
    thumbStyle: {
      background: 'radial-gradient(ellipse at 50% 60%, #00D4FF33 0%, transparent 55%), linear-gradient(135deg, #0f0f2e, #1a0533)',
    },
  },
  {
    assetId: 'PK-003-MINIMAL-TITLE-INTRO',
    label: '极简开场',
    thumbStyle: {
      background: '#000000',
      boxShadow: 'inset 0 0 24px #ffffff08',
    },
  },
  {
    assetId: 'PK-004-TECH-GRID-INTRO',
    label: '行情开场',
    thumbStyle: {
      background: 'linear-gradient(135deg, #050a0f, #0a1520)',
      boxShadow: 'inset 0 0 20px #00D4FF14',
    },
  },
]

const TRANSITION_KITS: SceneKitOption[] = [
  {
    assetId: 'TR-005-LIGHT-LEAK-OVERLAY',
    label: '光晕转场',
    thumbStyle: {
      background: 'radial-gradient(ellipse at 20% 20%, #FFD16655 0%, transparent 50%), radial-gradient(ellipse at 80% 80%, #FF3CAC33 0%, transparent 50%), #0a0a0a',
    },
  },
  {
    assetId: 'TR-001-CUT-FLASH-BEAT',
    label: '闪光切换',
    thumbStyle: {
      background: 'radial-gradient(circle at 50% 50%, #ffffff22 0%, #000 60%)',
    },
  },
  {
    assetId: 'TR-006-FADE-TO-BLACK',
    label: '黑场切换',
    thumbStyle: {
      background: 'linear-gradient(90deg, #111 0%, #000 50%, #111 100%)',
    },
  },
  {
    assetId: 'TR-007-ZOOM-TRANS',
    label: '缩放切换',
    thumbStyle: {
      background: 'radial-gradient(circle at 50% 50%, #ffffff18 0%, #000 70%)',
      boxShadow: 'inset 0 0 12px #ffffff0a',
    },
  },
]

const OUTRO_KITS: SceneKitOption[] = [
  {
    assetId: 'PK-002-SOCIAL-OUTRO-STD',
    label: '社交结尾',
    thumbStyle: {
      background: 'linear-gradient(135deg, #0a0a1a, #0f0f2e)',
      boxShadow: 'inset 0 0 20px #00D4FF18',
    },
  },
  {
    assetId: 'PK-005-MINIMAL-FADEOUT-OUTRO',
    label: '极简淡出',
    thumbStyle: {
      background: '#000000',
      boxShadow: 'inset 0 0 24px #ffffff06',
    },
  },
]

type KitSlot = 'intro' | 'transition' | 'outro'
export type SceneKitTarget = { slot: KitSlot; frameId?: string | null } | null

const SLOT_META: { slot: KitSlot; label: string; icon: string; options: SceneKitOption[] }[] = [
  { slot: 'intro', label: '开场', icon: '▶', options: INTRO_KITS },
  { slot: 'transition', label: '转场', icon: '⇄', options: TRANSITION_KITS },
  { slot: 'outro', label: '收尾', icon: '■', options: OUTRO_KITS },
]

interface SceneKitPanelProps {
  sceneKits: SceneKits | undefined
  keyframes: StudioKeyframe[]
  onUpdate: (kits: SceneKits | undefined) => void
  onSelectKeyframe?: (frameId: string) => void
  selectedKeyframe?: StudioKeyframe
  onUpdateKeyframe?: (frameId: string, updates: Partial<StudioKeyframe>) => void
  activeTarget?: SceneKitTarget
}

export default function SceneKitPanel({
  sceneKits,
  keyframes,
  onUpdate,
  onSelectKeyframe,
  selectedKeyframe,
  onUpdateKeyframe,
  activeTarget,
}: SceneKitPanelProps) {
  const [openSlot, setOpenSlot] = useState<KitSlot | null>(null)
  const [activeTransitionFrameId, setActiveTransitionFrameId] = useState<string | null>(null)

  const transitionFrames = useMemo(
    () =>
      keyframes
        .map((frame, index) => ({ frame, index }))
        .filter(({ index, frame }) => index > 0 && Boolean(frame.transitionKit?.assetId)),
    [keyframes]
  )

  const activeTransitionFrame = useMemo(() => {
    if (selectedKeyframe?.transitionKit?.assetId) return selectedKeyframe
    if (activeTransitionFrameId) {
      return keyframes.find((frame) => frame.id === activeTransitionFrameId && frame.transitionKit?.assetId) || undefined
    }
    return transitionFrames[0]?.frame
  }, [activeTransitionFrameId, keyframes, selectedKeyframe, transitionFrames])

  useEffect(() => {
    if (selectedKeyframe?.transitionKit?.assetId) {
      setActiveTransitionFrameId(selectedKeyframe.id)
      return
    }
    if (!activeTransitionFrameId && transitionFrames[0]) {
      setActiveTransitionFrameId(transitionFrames[0].frame.id)
    }
  }, [activeTransitionFrameId, selectedKeyframe, transitionFrames])

  useEffect(() => {
    if (!activeTarget) return
    setOpenSlot(activeTarget.slot)
    if (activeTarget.slot === 'transition' && activeTarget.frameId) {
      setActiveTransitionFrameId(activeTarget.frameId)
    }
  }, [activeTarget])

  function getSelected(slot: KitSlot): string | null {
    if (slot === 'intro') return sceneKits?.intro?.assetId ?? null
    if (slot === 'transition') return activeTransitionFrame?.transitionKit?.assetId ?? null
    return sceneKits?.outro?.assetId ?? null
  }

  function handleSelect(slot: KitSlot, assetId: string | null) {
    if (slot === 'transition') {
      if (!activeTransitionFrame) return
      if (selectedKeyframe?.id !== activeTransitionFrame.id) {
        onSelectKeyframe?.(activeTransitionFrame.id)
      }
      onUpdateKeyframe?.(activeTransitionFrame.id, {
        transitionKit: assetId
          ? { assetId, params: activeTransitionFrame.transitionKit?.params }
          : undefined,
      })
      setOpenSlot(null)
      return
    }
    const next: SceneKits = { ...sceneKits }
    if (slot === 'intro') next.intro = assetId ? { assetId } : undefined
    else next.outro = assetId ? { assetId } : undefined
    const isEmpty = !next.intro && !next.outro
    onUpdate(isEmpty ? undefined : next)
    setOpenSlot(null)
  }

  function handleParamUpdate(slot: KitSlot, params: Record<string, unknown>) {
    if (slot === 'transition') {
      if (activeTransitionFrame?.transitionKit) {
        if (selectedKeyframe?.id !== activeTransitionFrame.id) {
          onSelectKeyframe?.(activeTransitionFrame.id)
        }
        onUpdateKeyframe?.(activeTransitionFrame.id, { transitionKit: { ...activeTransitionFrame.transitionKit, params } })
      }
      return
    }
    const next: SceneKits = { ...sceneKits }
    if (slot === 'intro' && next.intro) next.intro = { ...next.intro, params }
    else if (slot === 'outro' && next.outro) next.outro = { ...next.outro, params }
    onUpdate(next)
  }

  function getParams(slot: KitSlot): Record<string, unknown> {
    if (slot === 'intro') return (sceneKits?.intro?.params ?? {}) as Record<string, unknown>
    if (slot === 'transition') return (activeTransitionFrame?.transitionKit?.params ?? {}) as Record<string, unknown>
    return (sceneKits?.outro?.params ?? {}) as Record<string, unknown>
  }

  function handleClearSlot(slot: KitSlot) {
    if (slot === 'transition') {
      if (!activeTransitionFrame) return
      if (selectedKeyframe?.id !== activeTransitionFrame.id) {
        onSelectKeyframe?.(activeTransitionFrame.id)
      }
      onUpdateKeyframe?.(activeTransitionFrame.id, { transitionKit: undefined })
      return
    }

    const next: SceneKits = { ...sceneKits }
    if (slot === 'intro') next.intro = undefined
    if (slot === 'outro') next.outro = undefined
    const isEmpty = !next.intro && !next.outro
    onUpdate(isEmpty ? undefined : next)
  }

  const hasAny = !!(sceneKits?.intro || sceneKits?.outro)

  return (
    <div className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60">
      {/* 标题行 */}
      <div className="flex items-center justify-between px-3 py-2">
        <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 tracking-wide uppercase">
          场景套件
        </span>
        {hasAny && (
          <button
            onClick={() => onUpdate(undefined)}
            className="text-[10px] text-gray-400 hover:text-red-400 transition-colors"
          >
            清空
          </button>
        )}
      </div>

      {/* 三个槽位 */}
      <div className="px-2 pb-2 flex flex-col gap-1">
        {SLOT_META.map(({ slot, label, icon, options }) => {
          const selected = getSelected(slot)
          const selectedOption = options.find(o => o.assetId === selected)
          const isOpen = openSlot === slot
          const activeTransitionIndex =
            slot === 'transition' && activeTransitionFrame
              ? transitionFrames.findIndex(({ frame }) => frame.id === activeTransitionFrame.id)
              : -1

          return (
            <div key={slot}>
              {/* 槽位行 */}
              <div className="w-full flex items-center gap-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <button
                  onClick={() => setOpenSlot(isOpen ? null : slot)}
                  className="flex-1 flex items-center gap-2 px-2 py-1.5 text-left"
                >
                <span className="text-[11px] text-gray-400 w-3 text-center">{icon}</span>
                <span className="text-[11px] text-gray-500 dark:text-gray-400 w-8">{label}</span>
                {selectedOption ? (
                  <div className="flex-1 min-w-0">
                    <span className="block text-[11px] font-medium text-violet-500 dark:text-violet-400 truncate">
                      {selectedOption.label}
                    </span>
                    {slot === 'transition' && activeTransitionFrame && activeTransitionIndex >= 0 ? (
                      <span className="block text-[9px] text-gray-400 truncate">
                        转场 {activeTransitionIndex + 1} · 第 {Math.max(1, activeTransitionIndex + 1)} → {activeTransitionIndex + 2} 帧
                      </span>
                    ) : null}
                  </div>
                ) : (
                  <span className="flex-1 text-[11px] text-gray-400 dark:text-gray-600">未选择</span>
                )}
                {slot === 'transition' && transitionFrames.length > 1 && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-300">
                    {transitionFrames.length} 个
                  </span>
                )}
                <svg
                  className={`w-3 h-3 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                </button>
                {selectedOption && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleClearSlot(slot)
                    }}
                    className="mr-1 px-1.5 py-1 rounded text-[10px] text-gray-400 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    title={slot === 'transition' ? '删除当前转场' : `删除${label}`}
                  >
                    ×
                  </button>
                )}
              </div>

              {slot === 'transition' && isOpen && transitionFrames.length > 1 && (
                <div className="mx-1 mt-1 mb-1 p-2 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 space-y-1.5">
                  <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500">选择要编辑的转场</p>
                  <div className="flex flex-wrap gap-1">
                    {transitionFrames.map(({ frame }, index) => {
                      const active = activeTransitionFrame?.id === frame.id
                      return (
                        <button
                          key={frame.id}
                          onClick={() => {
                            setActiveTransitionFrameId(frame.id)
                            onSelectKeyframe?.(frame.id)
                          }}
                          className={`px-2 py-1 rounded-md text-[10px] transition-colors ${
                            active
                              ? 'bg-violet-500 text-white'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                          }`}
                        >
                          转场 {index + 1} · {index + 1}→{index + 2}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* 参数输入：PK-001 品牌开场 */}
              {selected === 'PK-001-BRAND-INTRO-STD' && (
                <div key={`pk001-${slot}`} className="mx-1 mb-1 px-2 py-1.5 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 space-y-1">
                  <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500">品牌开场参数</p>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">品牌名</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).logoText as string) ?? ''}
                      placeholder="如：我的品牌"
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), logoText: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">强调色</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).accentColor as string) ?? '#00D4FF'}
                      placeholder="#00D4FF"
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), accentColor: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400 font-mono"
                    />
                  </div>
                </div>
              )}

              {/* 参数输入：PK-002 社交结尾 */}
              {selected === 'PK-002-SOCIAL-OUTRO-STD' && (
                <div key={`pk002-${slot}`} className="mx-1 mb-1 px-2 py-1.5 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 space-y-1">
                  <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500">社交结尾参数</p>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">品牌名</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).logoText as string) ?? ''}
                      placeholder="如：我的品牌"
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), logoText: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">CTA 文字</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).ctaText as string) ?? '关注我们'}
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), ctaText: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">账号</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).handle as string) ?? '@yourbrand'}
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), handle: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                </div>
              )}

              {/* 参数输入：PK-003 极简开场 */}
              {selected === 'PK-003-MINIMAL-TITLE-INTRO' && (
                <div key={`pk003-${slot}`} className="mx-1 mb-1 px-2 py-1.5 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 space-y-1">
                  <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500">极简开场参数</p>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">标题</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).titleText as string) ?? ''}
                      placeholder="如：深度解析"
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), titleText: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">副标题</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).tagline as string) ?? ''}
                      placeholder="如：行情速报"
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), tagline: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                </div>
              )}

              {/* 参数输入：PK-004 行情开场 */}
              {selected === 'PK-004-TECH-GRID-INTRO' && (
                <div key={`pk004-${slot}`} className="mx-1 mb-1 px-2 py-1.5 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 space-y-1">
                  <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500">行情开场参数</p>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">标题</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).titleText as string) ?? ''}
                      placeholder="如：BTC 行情"
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), titleText: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">副标题</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).tagline as string) ?? ''}
                      placeholder="如：AICOIN · 数据研究"
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), tagline: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">强调色</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).accentColor as string) ?? '#00D4FF'}
                      placeholder="#00D4FF"
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), accentColor: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400 font-mono"
                    />
                  </div>
                </div>
              )}

              {/* 参数输入：PK-005 极简淡出 */}
              {selected === 'PK-005-MINIMAL-FADEOUT-OUTRO' && (
                <div key={`pk005-${slot}`} className="mx-1 mb-1 px-2 py-1.5 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 space-y-1">
                  <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500">极简淡出参数</p>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">结尾字</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).titleText as string) ?? ''}
                      placeholder="如：THE END（留空纯黑）"
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), titleText: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">副标语</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).tagline as string) ?? ''}
                      placeholder="如：感谢收看"
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), tagline: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                </div>
              )}

              {/* 参数输入：TR-005 光晕转场 */}
              {slot === 'transition' && selected === 'TR-005-LIGHT-LEAK-OVERLAY' && activeTransitionFrame && (
                <div key={`tr005-${activeTransitionFrame.id}`} className="mx-1 mb-1 px-2 py-1.5 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 space-y-1">
                  <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500">
                    光晕转场参数 · 转场 {activeTransitionIndex + 1}
                  </p>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">透明度</label>
                    <input
                      type="number"
                      min={0.1}
                      max={1}
                      step={0.05}
                      defaultValue={typeof getParams(slot).opacity === 'number' ? Number(getParams(slot).opacity) : 1}
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), opacity: Math.max(0.1, Math.min(1, Number(e.target.value) || 1)) })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">色相</label>
                    <input
                      type="number"
                      min={0}
                      max={360}
                      step={5}
                      defaultValue={typeof getParams(slot).hueShift === 'number' ? Number(getParams(slot).hueShift) : 220}
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), hueShift: Math.max(0, Math.min(360, Number(e.target.value) || 220)) })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                </div>
              )}

              {/* 参数输入：TR-001 闪光切换 */}
              {slot === 'transition' && selected === 'TR-001-CUT-FLASH-BEAT' && activeTransitionFrame && (
                <div key={`tr001-${activeTransitionFrame.id}`} className="mx-1 mb-1 px-2 py-1.5 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 space-y-1">
                  <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500">
                    闪光切换参数 · 转场 {activeTransitionIndex + 1}
                  </p>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">闪光色</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).flashColor as string) ?? '#FFFFFF'}
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), flashColor: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400 font-mono"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">停留帧</label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      step={1}
                      defaultValue={typeof getParams(slot).holdFrames === 'number' ? Number(getParams(slot).holdFrames) : 2}
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), holdFrames: Math.max(1, Math.min(8, Number(e.target.value) || 2)) })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">衰减帧</label>
                    <input
                      type="number"
                      min={4}
                      max={20}
                      step={1}
                      defaultValue={typeof getParams(slot).decayFrames === 'number' ? Number(getParams(slot).decayFrames) : 10}
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), decayFrames: Math.max(4, Math.min(20, Number(e.target.value) || 10)) })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                </div>
              )}

              {/* 参数输入：TR-006 黑场切换 */}
              {slot === 'transition' && selected === 'TR-006-FADE-TO-BLACK' && activeTransitionFrame && (
                <div key={`tr006-${activeTransitionFrame.id}`} className="mx-1 mb-1 px-2 py-1.5 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 space-y-1">
                  <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500">
                    黑场切换参数 · 转场 {activeTransitionIndex + 1}
                  </p>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">过渡色</label>
                    <input
                      type="text"
                      defaultValue={(getParams(slot).color as string) ?? '#000000'}
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), color: e.target.value })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400 font-mono"
                    />
                  </div>
                </div>
              )}

              {/* 参数输入：TR-007 缩放切换 */}
              {slot === 'transition' && selected === 'TR-007-ZOOM-TRANS' && activeTransitionFrame && (
                <div key={`tr007-${activeTransitionFrame.id}`} className="mx-1 mb-1 px-2 py-1.5 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 space-y-1">
                  <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500">
                    缩放切换参数 · 转场 {activeTransitionIndex + 1}
                  </p>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">峰值缩放</label>
                    <input
                      type="number"
                      min={1.04}
                      max={1.3}
                      step={0.01}
                      defaultValue={typeof getParams(slot).peakScale === 'number' ? Number(getParams(slot).peakScale) : 1.12}
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), peakScale: Math.max(1.04, Math.min(1.3, Number(e.target.value) || 1.12)) })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-400 w-12 flex-shrink-0">闪光强度</label>
                    <input
                      type="number"
                      min={0}
                      max={1}
                      step={0.05}
                      defaultValue={typeof getParams(slot).flashOpacity === 'number' ? Number(getParams(slot).flashOpacity) : 0.85}
                      onBlur={(e) => handleParamUpdate(slot, { ...getParams(slot), flashOpacity: Math.max(0, Math.min(1, Number(e.target.value) || 0.85)) })}
                      className="flex-1 text-[11px] text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-400"
                    />
                  </div>
                </div>
              )}

              {/* 展开的选项 */}
              {isOpen && (
                <div className="mx-1 mt-1 mb-1 p-1.5 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 grid grid-cols-3 gap-1.5">
                  {/* 无效果 */}
                  <button
                    onClick={() => handleSelect(slot, null)}
                    className={`rounded overflow-hidden transition-all ${
                      selected === null
                        ? 'ring-2 ring-violet-500'
                        : 'ring-1 ring-gray-200 dark:ring-gray-700 hover:ring-violet-300'
                    }`}
                  >
                    <div
                      className="w-full flex items-center justify-center bg-gray-100 dark:bg-gray-800"
                      style={{ height: 38 }}
                    >
                      <span className="text-[11px] text-gray-400">—</span>
                    </div>
                    <p className="text-[10px] text-gray-500 text-center py-0.5">无</p>
                  </button>

                  {options.map(opt => {
                    const isSelected = selected === opt.assetId
                    return (
                      <button
                        key={opt.assetId}
                        onClick={() => handleSelect(slot, opt.assetId)}
                        className={`rounded overflow-hidden transition-all ${
                          isSelected
                            ? 'ring-2 ring-violet-500'
                            : 'ring-1 ring-gray-200 dark:ring-gray-700 hover:ring-violet-300'
                        }`}
                      >
                        <div
                          className="w-full relative flex items-center justify-center"
                          style={{ height: 38, ...opt.thumbStyle }}
                        >
                          {isSelected && (
                            <div className="absolute top-0.5 right-0.5 w-3 h-3 bg-violet-500 rounded-full flex items-center justify-center">
                              <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </div>
                          )}
                        </div>
                        <p className="text-[10px] text-gray-600 dark:text-gray-400 text-center py-0.5 truncate px-0.5">
                          {opt.label}
                        </p>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
