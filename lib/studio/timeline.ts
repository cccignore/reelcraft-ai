import type { SceneKits, StudioKeyframe } from '@/lib/studio/types'
import { getKitFrames } from '@/lib/remotion/compositions/StudioVideo'

export type TimelineRange = {
  id: string
  index: number
  keyframe: StudioKeyframe
  startFrame: number
  durationFrames: number
  endFrame: number
}

export type TimelineKitClip = {
  key: string
  label: string
  startFrame: number
  durationFrames: number
  kind: 'intro' | 'trans' | 'outro'
  slot: 'intro' | 'transition' | 'outro'
  frameId?: string
  relationLabel?: string
}

export type TimelineMeta = {
  ranges: TimelineRange[]
  kitClips: TimelineKitClip[]
  totalFrames: number
  totalSeconds: number
  timelineWidth: number
}

export function buildTimelineMeta({
  keyframes,
  sceneKits,
  fps,
  zoom,
  minWidth = 720,
}: {
  keyframes: StudioKeyframe[]
  sceneKits?: SceneKits
  fps: number
  zoom: number
  minWidth?: number
}): TimelineMeta {
  const introFrames = sceneKits?.intro ? getKitFrames(sceneKits.intro.assetId) : 0
  const outroFrames = sceneKits?.outro ? getKitFrames(sceneKits.outro.assetId) : 0

  let cursor = introFrames
  const ranges = keyframes.map((kf, index) => {
    if (index > 0) cursor += kf.transitionKit ? getKitFrames(kf.transitionKit.assetId) : 0
    const durationFrames = kf.durationFrames ?? Math.max(1, Math.round((kf.durationSeconds || 4) * fps))
    const startFrame = cursor
    const endFrame = startFrame + durationFrames - 1
    cursor = endFrame + 1
    return {
      id: kf.id,
      index,
      keyframe: kf,
      startFrame,
      durationFrames,
      endFrame,
    }
  })

  const kitClips: TimelineKitClip[] = []
  if (sceneKits?.intro) {
    kitClips.push({
      key: '__intro',
      label: sceneKits.intro.assetId,
      startFrame: 0,
      durationFrames: introFrames,
      kind: 'intro',
      slot: 'intro',
    })
  }

  ranges.forEach((range) => {
    if (range.index > 0 && range.keyframe.transitionKit) {
      const durationFrames = getKitFrames(range.keyframe.transitionKit.assetId)
      kitClips.push({
        key: `__trans_${range.index}`,
        label: range.keyframe.transitionKit.assetId,
        startFrame: range.startFrame - durationFrames,
        durationFrames,
        kind: 'trans',
        slot: 'transition',
        frameId: range.id,
        relationLabel: `${range.index}→${range.index + 1}`,
      })
    }
  })

  if (sceneKits?.outro) {
    kitClips.push({
      key: '__outro',
      label: sceneKits.outro.assetId,
      startFrame: cursor,
      durationFrames: outroFrames,
      kind: 'outro',
      slot: 'outro',
    })
  }

  const totalFrames = Math.max(1, cursor + outroFrames)
  const totalSeconds = totalFrames / fps
  const timelineWidth = Math.max(minWidth, Math.round(totalSeconds * zoom))

  return { ranges, kitClips, totalFrames, totalSeconds, timelineWidth }
}
