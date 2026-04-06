'use client'

import { memo, useEffect, useMemo, useRef, useState } from 'react'
import {
  FrameTransition,
  SceneKits,
  StudioKeyframe,
  StudioTimelineTrack,
  StudioTransitionEffect,
} from '@/lib/studio/types'
import type { SceneKitTarget } from '@/components/dashboard/studio/scene-kit-panel'
import { buildTimelineMeta } from '@/lib/studio/timeline'
import TimelineToolbar from './timeline-toolbar'
import TimelineRuler from './timeline-ruler'
import TimelineTrack from './timeline-track'
import TimelineClip from './timeline-clip'
import TimelineCaptionClip from './timeline-caption-clip'
import TimelineTransitionChip from './timeline-transition-chip'
import TimelinePlayhead from './timeline-playhead'

interface TimelineShellProps {
  keyframes: StudioKeyframe[]
  tracks: StudioTimelineTrack[]
  transitions: StudioTransitionEffect[]
  sceneKits?: SceneKits
  activeSceneKitTarget?: SceneKitTarget
  selectedFrameId?: string
  currentFrame: number
  fps: number
  zoom: number
  onZoomChange: (zoom: number) => void
  onSelectFrame: (id: string) => void
  onSelectSceneKitTarget: (target: SceneKitTarget) => void
  onSeekFrame: (frame: number, frameId?: string) => void
  onReorderFrames: (frameIds: string[]) => void
  onResizeFrame: (frameId: string, durationSeconds: number) => void
  onChangeTransition: (toFrameId: string, type: FrameTransition) => void
  onChangeTransitionDuration: (toFrameId: string, durationFrames: number) => void
  onAutoArrange: () => void
}

function TimelineShell({
  keyframes,
  tracks,
  transitions,
  sceneKits,
  activeSceneKitTarget,
  selectedFrameId,
  currentFrame,
  fps,
  zoom,
  onZoomChange,
  onSelectFrame,
  onSelectSceneKitTarget,
  onSeekFrame,
  onReorderFrames,
  onResizeFrame,
  onChangeTransition,
  onChangeTransitionDuration,
  onAutoArrange,
}: TimelineShellProps) {
  const [snapEnabled, setSnapEnabled] = useState(true)
  const seekingRef = useRef<{ active: boolean; leftOffset: number }>({ active: false, leftOffset: 0 })

  const timeline = useMemo(
    () => buildTimelineMeta({ keyframes, sceneKits, fps, zoom, minWidth: 780 }),
    [keyframes, sceneKits, fps, zoom]
  )

  const playheadLeft = useMemo(() => {
    return Math.max(0, Math.min(timeline.timelineWidth, (currentFrame / timeline.totalFrames) * timeline.timelineWidth))
  }, [currentFrame, timeline.timelineWidth, timeline.totalFrames])

  const handleDropOn = (targetId: string, dragId: string) => {
    if (!dragId || dragId === targetId) return
    const ids = timeline.ranges.map((r) => r.id)
    const from = ids.indexOf(dragId)
    const to = ids.indexOf(targetId)
    if (from < 0 || to < 0 || from === to) return
    const next = [...ids]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onReorderFrames(next)
  }

  const seekByX = (x: number) => {
    const clamped = Math.max(0, Math.min(timeline.timelineWidth, x))
    const frame = Math.round((clamped / timeline.timelineWidth) * timeline.totalFrames)
    onSeekFrame(frame)
  }

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!seekingRef.current.active) return
      seekByX(e.clientX - seekingRef.current.leftOffset)
    }
    const onUp = () => {
      seekingRef.current.active = false
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [timeline.timelineWidth, timeline.totalFrames])

  const videoTrack = tracks.find((t) => t.id === 'v1')
  const textTrack = tracks.find((t) => t.id === 't1')
  const fxTrack = tracks.find((t) => t.id === 'fx')

  return (
    <div className="h-full rounded-[24px] border border-slate-200/90 dark:border-slate-700/60 bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(244,247,251,0.98))] dark:bg-[linear-gradient(180deg,rgba(14,23,42,0.98),rgba(9,15,28,0.98))] overflow-hidden shadow-[0_10px_28px_rgba(148,163,184,0.14)] dark:shadow-[0_18px_42px_rgba(2,6,23,0.5)] grid grid-rows-[44px_minmax(0,1fr)_46px]">
      <div className="border-b border-slate-200/80 dark:border-slate-700/60 px-4 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-semibold">
          <span>时间轴</span>
          <span className="text-slate-400 font-normal">{timeline.ranges.length} 段关键帧</span>
        </div>
        <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
          <span>总时长 {timeline.totalSeconds.toFixed(1)}s</span>
          <span>当前 {Math.floor(currentFrame / fps)}.{Math.round(((currentFrame % fps) / fps) * 10)}s</span>
        </div>
      </div>

      <div className="overflow-auto bg-[linear-gradient(180deg,rgba(239,244,250,0.96),rgba(229,236,246,0.78))] dark:bg-[linear-gradient(180deg,rgba(8,15,28,0.92),rgba(11,18,32,0.88))]">
        <div className="min-w-max px-4 py-3" style={{ width: timeline.timelineWidth + 100 }}>
          <div className="relative" style={{ width: timeline.timelineWidth + 92 }}>
            <div
              className="ml-[92px] relative"
              onPointerDown={(e) => {
                const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
                seekingRef.current = { active: true, leftOffset: rect.left }
                seekByX(e.clientX - rect.left)
              }}
            >
              <TimelineRuler timelineWidth={timeline.timelineWidth} pxPerSec={zoom} onSeekByX={seekByX} />
            </div>

            <div className="space-y-2.5 mt-2">
              <TimelineTrack label={videoTrack?.name || 'V1 画面'}>
                <div
                  className="relative h-14 rounded-2xl bg-slate-200/72 dark:bg-slate-800/72 overflow-hidden ring-1 ring-white/60 dark:ring-white/5"
                  style={{ width: timeline.timelineWidth }}
                onPointerDown={(e) => {
                  const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
                  seekingRef.current = { active: true, leftOffset: rect.left }
                  seekByX(e.clientX - rect.left)
                }}
              >
                {timeline.kitClips.map((kit) => {
                  const left = (kit.startFrame / timeline.totalFrames) * timeline.timelineWidth
                  const width = Math.max(4, (kit.durationFrames / timeline.totalFrames) * timeline.timelineWidth)
                  const bg = kit.kind === 'intro' ? 'bg-emerald-500/70' : kit.kind === 'outro' ? 'bg-orange-500/70' : 'bg-violet-500/70'
                  const shortId = kit.label.split('-').slice(0, 2).join('-')
                  const isSelectedKit =
                    activeSceneKitTarget?.slot === kit.slot &&
                    (kit.slot !== 'transition' || activeSceneKitTarget?.frameId === kit.frameId)
                  return (
                    <button
                      key={kit.key}
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelectSceneKitTarget({
                          slot: kit.slot,
                          frameId: kit.frameId,
                        })
                        if (kit.slot === 'transition' && kit.frameId) {
                          const target = timeline.ranges.find((item) => item.id === kit.frameId)
                          if (target) {
                            onSelectFrame(target.id)
                            onSeekFrame(target.startFrame, target.id)
                          }
                        } else {
                          onSeekFrame(kit.startFrame)
                        }
                      }}
                      className={`absolute top-1 bottom-1 rounded-lg ${bg} flex items-center justify-center z-10 transition-all ${
                        isSelectedKit
                          ? 'ring-2 ring-white/90 shadow-[0_0_0_1px_rgba(255,255,255,0.5)]'
                          : 'hover:ring-1 hover:ring-white/60'
                      }`}
                      style={{ left, width }}
                      title={kit.slot === 'transition' && kit.relationLabel ? `${kit.label} · 转场 ${kit.relationLabel}` : kit.label}
                    >
                      <span className="text-[9px] font-semibold text-white truncate px-1">{shortId}</span>
                    </button>
                  )
                })}
                {timeline.ranges.map((item) => {
                  const left = (item.startFrame / timeline.totalFrames) * timeline.timelineWidth
                  const width = (item.durationFrames / timeline.totalFrames) * timeline.timelineWidth
                  return (
                    <TimelineClip
                      key={item.id}
                      keyframe={item.keyframe}
                      index={item.index}
                      left={left}
                      width={width}
                      timelineWidth={timeline.timelineWidth}
                      pxPerSec={zoom}
                      snapEnabled={snapEnabled}
                      isSelected={item.id === selectedFrameId}
                      onSelect={() => {
                        onSelectFrame(item.id)
                        onSeekFrame(item.startFrame, item.id)
                      }}
                      onDropOn={(targetId, dragId) => {
                        handleDropOn(targetId, dragId)
                      }}
                      onResizeEnd={(seconds) => onResizeFrame(item.id, seconds)}
                    />
                  )
                })}
              </div>
            </TimelineTrack>

              <TimelineTrack label={textTrack?.name || 'T1 文案'}>
                <div
                  className="relative h-11 rounded-2xl bg-slate-200/62 dark:bg-slate-800/62 overflow-hidden ring-1 ring-white/55 dark:ring-white/5"
                  style={{ width: timeline.timelineWidth }}
                onPointerDown={(e) => {
                  const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
                  seekingRef.current = { active: true, leftOffset: rect.left }
                  seekByX(e.clientX - rect.left)
                }}
              >
                {timeline.ranges.map((item) => {
                  const left = (item.startFrame / timeline.totalFrames) * timeline.timelineWidth
                  const width = (item.durationFrames / timeline.totalFrames) * timeline.timelineWidth
                  return (
                    <TimelineCaptionClip
                      key={item.id}
                      keyframe={item.keyframe}
                      left={left}
                      width={width}
                      isSelected={item.id === selectedFrameId}
                      onSelect={() => {
                        onSelectFrame(item.id)
                        onSeekFrame(item.startFrame, item.id)
                      }}
                    />
                  )
                })}
              </div>
            </TimelineTrack>

              <TimelineTrack label={fxTrack?.name || 'FX 过渡'}>
                <div
                  className="relative h-9 rounded-2xl bg-slate-200/56 dark:bg-slate-800/56 ring-1 ring-white/50 dark:ring-white/5"
                  style={{ width: timeline.timelineWidth }}
                onPointerDown={(e) => {
                  const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
                  seekingRef.current = { active: true, leftOffset: rect.left }
                  seekByX(e.clientX - rect.left)
                }}
              >
                {transitions.map((tr) => {
                  const target = timeline.ranges.find((r) => r.id === tr.toKeyframeId)
                  const from = timeline.ranges.find((r) => r.id === tr.fromKeyframeId)
                  if (!target) return null
                  const center = (target.startFrame / timeline.totalFrames) * timeline.timelineWidth
                  const relationLabel = `#${(from?.index ?? 0) + 1} -> #${target.index + 1}`
                  return (
                    <TimelineTransitionChip
                      key={tr.id}
                      left={center}
                      type={tr.type}
                      durationFrames={tr.durationFrames}
                      fps={fps}
                      relationLabel={relationLabel}
                      onSelect={() => {
                        onSelectFrame(target.id)
                        onSeekFrame(target.startFrame, target.id)
                      }}
                      onChange={(next) => onChangeTransition(tr.toKeyframeId, next)}
                      onDurationChange={(durationFrames) =>
                        onChangeTransitionDuration(tr.toKeyframeId, durationFrames)
                      }
                    />
                  )
                })}
              </div>
            </TimelineTrack>
            </div>

            <TimelinePlayhead left={playheadLeft + 92} />
          </div>
        </div>
      </div>

      <TimelineToolbar
        zoom={zoom}
        snapEnabled={snapEnabled}
        onZoomChange={onZoomChange}
        onToggleSnap={() => setSnapEnabled((s) => !s)}
        onAutoArrange={onAutoArrange}
      />
    </div>
  )
}

export default memo(TimelineShell)
