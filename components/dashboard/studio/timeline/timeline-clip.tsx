'use client'

import { useEffect, useRef, useState } from 'react'
import { StudioKeyframe } from '@/lib/studio/types'

interface TimelineClipProps {
  keyframe: StudioKeyframe
  index: number
  left: number
  width: number
  isSelected: boolean
  timelineWidth: number
  pxPerSec: number
  snapEnabled: boolean
  onSelect: () => void
  onDropOn: (targetId: string, dragId: string) => void
  onResizeEnd: (seconds: number) => void
}

export default function TimelineClip({
  keyframe,
  index,
  left,
  width,
  isSelected,
  timelineWidth,
  pxPerSec,
  snapEnabled,
  onSelect,
  onDropOn,
  onResizeEnd,
}: TimelineClipProps) {
  const [snapHint, setSnapHint] = useState(false)
  const [previewWidth, setPreviewWidth] = useState(width)
  const resizeRef = useRef<{
    startX: number
    startWidth: number
    active: boolean
    nextSeconds: number
  }>({ startX: 0, startWidth: width, active: false, nextSeconds: keyframe.durationSeconds || 4 })

  useEffect(() => {
    if (!resizeRef.current.active) {
      setPreviewWidth(width)
      resizeRef.current.nextSeconds = keyframe.durationSeconds || 4
    }
  }, [keyframe.durationSeconds, width])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!resizeRef.current.active) return
      const delta = e.clientX - resizeRef.current.startX
      const rawWidth = resizeRef.current.startWidth + delta
      const minW = Math.max(24, pxPerSec * 1)
      const maxW = Math.max(minW, timelineWidth - left)
      let nextWidth = Math.max(minW, Math.min(maxW, rawWidth))

      if (snapEnabled) {
        const snapGrid = pxPerSec * 0.5
        nextWidth = Math.round(nextWidth / snapGrid) * snapGrid
        setSnapHint(Math.abs(nextWidth - rawWidth) <= 3)
      } else {
        setSnapHint(false)
      }

      setPreviewWidth(nextWidth)
      resizeRef.current.nextSeconds = Number(Math.max(1, nextWidth / pxPerSec).toFixed(2))
    }
    const onUp = () => {
      if (!resizeRef.current.active) return
      resizeRef.current.active = false
      setSnapHint(false)
      onResizeEnd(resizeRef.current.nextSeconds)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [left, onResizeEnd, pxPerSec, snapEnabled, timelineWidth])

  const modeTag =
    keyframe.videoGenerationMode === 'image-to-video'
      ? '图生'
      : keyframe.videoGenerationMode === 'text-to-video'
      ? '文生'
      : keyframe.videoGenerationMode === 'fallback'
      ? '回退'
      : null

  const statusTag = keyframe.videoStatus === 'failed' ? '失败' : keyframe.videoStatus === 'generating' ? '生成中' : null

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', keyframe.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
      }}
      onDrop={(e) => {
        e.preventDefault()
        const dragId = e.dataTransfer.getData('text/plain')
        onDropOn(keyframe.id, dragId)
      }}
      onClick={onSelect}
      className={`absolute top-0 bottom-0 rounded-xl border overflow-hidden cursor-pointer transition-all ${
        isSelected
          ? 'border-violet-400 shadow-[0_0_0_1px_rgba(167,139,250,0.45),0_12px_24px_rgba(139,92,246,0.18)]'
          : 'border-white/40 dark:border-black/30 hover:border-violet-300 hover:shadow-[0_10px_20px_rgba(15,23,42,0.12)]'
      }`}
      style={{ left, width: previewWidth }}
    >
      {keyframe.imageSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={keyframe.imageSrc} alt="" className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-slate-500 to-slate-700" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/46 via-black/18 to-black/10" />
      <div className="absolute top-1.5 left-1.5 text-[9px] text-white font-semibold px-1.5 py-0.5 rounded-full bg-black/30">#{index + 1}</div>
      <div className="absolute bottom-1.5 left-1.5 text-[9px] text-white/90 font-medium">
        {(keyframe.durationSeconds || 4).toFixed(1)}s
      </div>
      {modeTag && <div className="absolute top-1.5 right-1.5 text-[9px] px-1.5 py-0.5 rounded-full bg-black/55 text-white">{modeTag}</div>}
      {statusTag && <div className="absolute bottom-1.5 right-1.5 text-[9px] px-1.5 py-0.5 rounded-full bg-black/55 text-white">{statusTag}</div>}
      {snapEnabled && snapHint && (
        <div className="absolute top-1/2 right-3 -translate-y-1/2 text-[8px] px-1 py-0.5 rounded bg-violet-500/85 text-white">
          吸附
        </div>
      )}

      <div
        className="absolute top-0 right-0 h-full w-2.5 cursor-ew-resize bg-white/15 hover:bg-violet-400/70"
        onPointerDown={(e) => {
          e.stopPropagation()
          resizeRef.current = {
            startX: e.clientX,
            startWidth: previewWidth,
            active: true,
            nextSeconds: keyframe.durationSeconds || 4,
          }
        }}
      />
    </div>
  )
}
