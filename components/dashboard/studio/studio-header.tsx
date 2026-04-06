'use client'

import { useState } from 'react'
import { AspectRatio, VideoStyle } from '@/lib/studio/types'

interface StudioHeaderProps {
  title: string
  aspectRatio: AspectRatio
  style: VideoStyle
  onTitleChange: (title: string) => void
  onAspectRatioChange: (ar: AspectRatio) => void
  onStyleChange: (s: VideoStyle) => void
  onApplyStylePreset?: () => void
  stylePresetLabel?: string
  motionPresetJustApplied?: boolean
  onBack: () => void
  onPublishTemplate?: () => void
  isPublishingTemplate?: boolean
  isSaving?: boolean
}

const ASPECT_RATIOS: { value: AspectRatio; label: string; w: number; h: number }[] = [
  { value: '16:9', label: '16:9', w: 16, h: 9 },
  { value: '9:16', label: '9:16', w: 9, h: 16 },
  { value: '1:1', label: '1:1', w: 1, h: 1 },
]

const STYLES: { value: VideoStyle; label: string }[] = [
  { value: 'cinematic', label: '电影感' },
  { value: 'minimal', label: '极简' },
  { value: 'energetic', label: '活力' },
  { value: 'documentary', label: '纪录片' },
]

function AspectIcon({ w, h, active }: { w: number; h: number; active: boolean }) {
  const aw = w >= h ? 14 : Math.round((w / h) * 14)
  const ah = h >= w ? 10 : Math.round((h / w) * 10)
  return (
    <svg width={16} height={12} viewBox="0 0 16 12" className="flex-shrink-0">
      <rect
        x={(16 - aw) / 2} y={(12 - ah) / 2}
        width={aw} height={ah}
        rx={1.5}
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 1.8 : 1.2}
      />
    </svg>
  )
}

export default function StudioHeader({
  title,
  aspectRatio,
  style,
  onTitleChange,
  onAspectRatioChange,
  onStyleChange,
  onApplyStylePreset,
  stylePresetLabel,
  motionPresetJustApplied,
  onBack,
  onPublishTemplate,
  isPublishingTemplate,
  isSaving,
}: StudioHeaderProps) {
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleInput, setTitleInput] = useState(title)

  function commitTitle() {
    setEditingTitle(false)
    if (titleInput.trim()) onTitleChange(titleInput.trim())
    else setTitleInput(title)
  }

  return (
    <header className="flex-shrink-0 h-12 bg-white dark:bg-gray-900 border-b border-gray-200/80 dark:border-gray-800 flex items-center px-3 gap-2 z-10">
      {/* 返回项目列表 */}
      <button
        onClick={onBack}
        className="flex-shrink-0 flex items-center gap-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors pl-1 pr-2 py-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
        title="所有项目"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <div className="h-4 w-px bg-gray-200 dark:bg-gray-700" />

      {/* 标题 */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        {editingTitle ? (
          <input
            autoFocus
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitTitle()
              if (e.key === 'Escape') { setEditingTitle(false); setTitleInput(title) }
            }}
            className="text-sm font-semibold text-gray-900 dark:text-gray-100 bg-transparent border-b border-teal-500 outline-none min-w-0 w-48"
          />
        ) : (
          <button
            onClick={() => { setEditingTitle(true); setTitleInput(title) }}
            className="text-sm font-semibold text-gray-800 dark:text-gray-100 hover:text-teal-600 dark:hover:text-teal-400 transition-colors truncate max-w-[200px] text-left"
            title="点击编辑标题"
          >
            {title || '未命名视频'}
          </button>
        )}

        {/* 保存状态 */}
        <span className="flex-shrink-0 flex items-center gap-1 text-[11px] text-gray-400">
          {isSaving ? (
            <>
              <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span>保存中</span>
            </>
          ) : (
            <span className="text-gray-300 dark:text-gray-600">已保存</span>
          )}
        </span>
      </div>

      {/* 比例 + 风格 */}
      <div className="flex items-center gap-1">
        {onPublishTemplate && (
          <>
            <button
              onClick={onPublishTemplate}
              disabled={isPublishingTemplate}
              className="px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-violet-500 hover:bg-violet-600 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
            >
              {isPublishingTemplate ? '发布中…' : '发布模板'}
            </button>
            <div className="h-4 w-px bg-gray-200 dark:bg-gray-700 mx-1" />
          </>
        )}

        {/* 比例选择 */}
        <div className="flex items-center gap-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg p-0.5">
          {ASPECT_RATIOS.map((ar) => {
            const active = aspectRatio === ar.value
            return (
              <button
                key={ar.value}
                onClick={() => onAspectRatioChange(ar.value)}
                title={ar.label}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-all ${
                  active
                    ? 'bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                }`}
              >
                <AspectIcon w={ar.w} h={ar.h} active={active} />
                {ar.label}
              </button>
            )
          })}
        </div>

        <div className="h-4 w-px bg-gray-200 dark:bg-gray-700 mx-1" />

        {/* 风格选择 */}
        <div className="flex items-center gap-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg p-0.5">
          {STYLES.map((s) => (
            <button
              key={s.value}
              onClick={() => onStyleChange(s.value)}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-all ${
                style === s.value
                  ? 'bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {onApplyStylePreset && (
          <>
            <div className="h-4 w-px bg-gray-200 dark:bg-gray-700 mx-1" />
            <button
              onClick={onApplyStylePreset}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                motionPresetJustApplied
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-violet-500 hover:text-white dark:hover:bg-violet-600'
              }`}
              title={stylePresetLabel ? `按当前${stylePresetLabel}风格与内容结构智能配置动效` : '按当前风格与内容结构智能配置动效'}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
              {motionPresetJustApplied ? '已智能配置' : '智能配置动效'}
              <span className={`rounded-full px-1.5 py-0.5 text-[9px] leading-none ${
                motionPresetJustApplied
                  ? 'bg-white/20 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-300'
              }`}>
                风格+内容
              </span>
            </button>
          </>
        )}
      </div>
    </header>
  )
}
