'use client'

import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Player, PlayerRef } from '@remotion/player'
import {
  StudioVideoProps,
  StudioKeyframe,
  AspectRatio,
  VideoStyle,
  SceneKits,
  StudioTransitionEffect,
} from '@/lib/studio/types'
import { StudioVideo, getKitFrames } from '@/lib/remotion/compositions/StudioVideo'

interface PreviewPlayerProps {
  title: string
  keyframes: StudioKeyframe[]
  transitions?: StudioTransitionEffect[]
  aspectRatio: AspectRatio
  style: VideoStyle
  sceneKits?: SceneKits
  seekToFrame?: number | null
  onFrameChange?: (frame: number) => void
}

const AR_MAP: Record<AspectRatio, [number, number]> = {
  '16:9': [16, 9],
  '9:16': [9, 16],
  '1:1': [1, 1],
}

const AR_COMPOSITION: Record<AspectRatio, { width: number; height: number }> = {
  '16:9': { width: 1920, height: 1080 },
  '9:16': { width: 1080, height: 1920 },
  '1:1': { width: 1080, height: 1080 },
}

function calcDurationFrames(keyframes: StudioKeyframe[], fps: number, sceneKits?: SceneKits) {
  let total = keyframes.reduce((acc, kf, index) => {
    const transitionFrames = index > 0 && kf.transitionKit ? getKitFrames(kf.transitionKit.assetId) : 0
    return acc + transitionFrames + (kf.durationFrames ?? Math.round((kf.durationSeconds || 4) * fps))
  }, 0)
  if (sceneKits?.intro) total += getKitFrames(sceneKits.intro.assetId)
  if (sceneKits?.outro) total += getKitFrames(sceneKits.outro.assetId)
  return total
}

function PreviewPlayer({
  title,
  keyframes,
  transitions,
  aspectRatio,
  style,
  sceneKits,
  seekToFrame,
  onFrameChange,
}: PreviewPlayerProps) {
  const fps = 30
  const containerRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<PlayerRef>(null)
  const lastReportedFrameRef = useRef(-1)
  const lastReportedAtRef = useRef(0)
  const onFrameChangeRef = useRef(onFrameChange)
  const [dims, setDims] = useState({ w: 800, h: 450 })

  const [rw, rh] = AR_MAP[aspectRatio]

  useEffect(() => {
    onFrameChangeRef.current = onFrameChange
  }, [onFrameChange])

  useEffect(() => {
    function measure() {
      if (!containerRef.current) return
      const pad = 28
      const cw = containerRef.current.clientWidth - pad
      const ch = containerRef.current.clientHeight - pad
      if (cw <= 0 || ch <= 0) return

      const byWidth = { w: cw, h: (cw * rh) / rw }
      const byHeight = { w: (ch * rw) / rh, h: ch }
      const fit = byWidth.h <= ch ? byWidth : byHeight
      const nextDims = { w: Math.round(fit.w), h: Math.round(fit.h) }
      setDims((prev) => (prev.w === nextDims.w && prev.h === nextDims.h ? prev : nextDims))
    }

    const observer = new ResizeObserver(measure)
    if (containerRef.current) observer.observe(containerRef.current)
    measure()
    return () => observer.disconnect()
  }, [rw, rh])

  const inputProps: StudioVideoProps = useMemo(
    () => ({ title, keyframes, transitions, aspectRatio, style, sceneKits }),
    [title, keyframes, transitions, aspectRatio, style, sceneKits]
  )

  const durationInFrames = useMemo(
    () => Math.max(30, calcDurationFrames(keyframes, fps, sceneKits)),
    [keyframes, sceneKits]
  )

  const composition = AR_COMPOSITION[aspectRatio]

  useEffect(() => {
    if (typeof seekToFrame !== 'number') return
    const frame = Math.max(0, Math.min(durationInFrames - 1, Math.round(seekToFrame)))
    playerRef.current?.seekTo(frame)
  }, [seekToFrame, durationInFrames])

  useEffect(() => {
    const player = playerRef.current
    if (!player) return
    const onFrame = (event: { detail: { frame: number } }) => {
      const nextFrame = event.detail.frame
      const now = Date.now()
      if (Math.abs(nextFrame - lastReportedFrameRef.current) < 2 && now - lastReportedAtRef.current < 80) {
        return
      }
      lastReportedFrameRef.current = nextFrame
      lastReportedAtRef.current = now
      onFrameChangeRef.current?.(nextFrame)
    }
    player.addEventListener('frameupdate', onFrame as any)
    return () => {
      player.removeEventListener('frameupdate', onFrame as any)
    }
  }, [])

  return (
    <div ref={containerRef} className="w-full h-full flex items-center justify-center px-4 py-4">
      {keyframes.length === 0 ? (
        <div className="flex flex-col items-center gap-4 text-gray-600 dark:text-gray-500 select-none">
          <div className="w-14 h-14 rounded-xl bg-white/5 dark:bg-white/5 flex items-center justify-center">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.2}
                d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
            </svg>
          </div>
          <p className="text-sm">在左侧添加关键帧开始创作</p>
        </div>
      ) : (
        <div
          className="rounded-xl overflow-hidden border border-white/10 bg-black/30"
          style={{
            width: dims.w,
            height: dims.h,
            boxShadow: '0 0 0 1px rgba(255,255,255,0.06), 0 18px 50px rgba(0,0,0,0.55)',
          }}
        >
          <Player
            ref={playerRef}
            component={StudioVideo as any}
            inputProps={inputProps}
            durationInFrames={durationInFrames}
            compositionWidth={composition.width}
            compositionHeight={composition.height}
            fps={fps}
            style={{ width: dims.w, height: dims.h }}
            controls
            loop
            showVolumeControls={false}
            clickToPlay
          />
        </div>
      )}
    </div>
  )
}

export default memo(PreviewPlayer)
