import React from 'react'
import {
  AbsoluteFill,
  Series,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'
import { loadFont as loadNotoSansSC } from '@remotion/google-fonts/NotoSansSC'
import { StudioKeyframe, StudioVideoProps } from '@/lib/studio/types'
import { KeyframeScene } from './KeyframeScene'

const { fontFamily: notoSansSC } = loadNotoSansSC()
import { LayerScene } from './LayerScene'
import {
  BrandIntro,
  SocialOutro,
  MinimalIntro,
  TechGridIntro,
  MinimalOutro,
  LightLeakOverlay,
  FlashCut,
  SlideHorizontal,
  CircleExpand,
  ZoomBlur,
} from '../motion'

const TRANSITION_FRAMES = 20

// ── 内联转场组件 ──────────────────────────────────────────────────────────────

/** TR-006 黑场切换（20f）：淡出黑 → 淡入 */
function FadeToBlackTransition({ color = '#000000' }: { color?: string }) {
  const frame = useCurrentFrame()
  const fadeOut = interpolate(frame, [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const fadeIn = interpolate(frame, [10, 20], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ backgroundColor: color, opacity: Math.max(fadeOut, fadeIn) }} />
  )
}

/** TR-007 缩放切换（20f）：缩放弹出 + 黑闪 → 缩入新画面 */
function ZoomTransition({
  peakScale = 1.12,
  flashOpacityPeak = 0.85,
}: {
  peakScale?: number
  flashOpacityPeak?: number
}) {
  const frame = useCurrentFrame()
  const scale = interpolate(frame, [0, 10, 10, 20], [1, peakScale, 0.92, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const flashOpacity = interpolate(frame, [8, 12, 16], [0, flashOpacityPeak, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ transform: `scale(${scale})` }}>
      <AbsoluteFill style={{ backgroundColor: '#ffffff', opacity: flashOpacity, pointerEvents: 'none' }} />
    </AbsoluteFill>
  )
}

/** 各套件的标准帧数 */
export const KIT_FRAMES: Record<string, number> = {
  'PK-001-BRAND-INTRO-STD': 90,
  'PK-002-SOCIAL-OUTRO-STD': 90,
  'PK-003-MINIMAL-TITLE-INTRO': 90,
  'PK-004-TECH-GRID-INTRO': 90,
  'PK-005-MINIMAL-FADEOUT-OUTRO': 60,
  'TR-001-CUT-FLASH-BEAT': 15,
  'TR-002-TRANS-SLIDE-HORIZONTAL': 20,
  'TR-003-TRANS-CIRCLE-EXPAND': 20,
  'TR-004-TRANS-ZOOM-BLUR': 20,
  'TR-005-LIGHT-LEAK-OVERLAY': 30,
  'TR-006-FADE-TO-BLACK': 20,
  'TR-007-ZOOM-TRANS': 20,
}

export function getKitFrames(assetId: string): number {
  return KIT_FRAMES[assetId] ?? 90
}

function renderKitScene(assetId: string, title: string, params?: Record<string, unknown>) {
  switch (assetId) {
    case 'PK-001-BRAND-INTRO-STD':
      return (
        <BrandIntro
          logoText={(params?.logoText as string) || title || 'BRAND'}
          color={(params?.color as string) || '#FFFFFF'}
          accentColor={(params?.accentColor as string) || '#00D4FF'}
          bgColor1={(params?.bgColor1 as string) || '#0f0f2e'}
          bgColor2={(params?.bgColor2 as string) || '#1a0533'}
        />
      )
    case 'PK-002-SOCIAL-OUTRO-STD':
      return (
        <SocialOutro
          logoText={(params?.logoText as string) || title || 'BRAND'}
          ctaText={(params?.ctaText as string) || '关注我们'}
          handle={(params?.handle as string) || '@yourbrand'}
          showQR
          color={(params?.color as string) || '#FFFFFF'}
          accentColor={(params?.accentColor as string) || '#00D4FF'}
          bgColor={(params?.bgColor as string) || '#0a0a1a'}
        />
      )
    case 'PK-003-MINIMAL-TITLE-INTRO':
      return (
        <MinimalIntro
          titleText={(params?.titleText as string) || title || 'TITLE'}
          tagline={(params?.tagline as string) || ''}
          color={(params?.color as string) || '#FFFFFF'}
          bgColor={(params?.bgColor as string) || '#000000'}
        />
      )
    case 'PK-004-TECH-GRID-INTRO':
      return (
        <TechGridIntro
          titleText={(params?.titleText as string) || title || 'MARKET'}
          tagline={(params?.tagline as string) || ''}
          color={(params?.color as string) || '#FFFFFF'}
          accentColor={(params?.accentColor as string) || '#00D4FF'}
          bgColor={(params?.bgColor as string) || '#050a0f'}
        />
      )
    case 'PK-005-MINIMAL-FADEOUT-OUTRO':
      return (
        <MinimalOutro
          titleText={(params?.titleText as string) || ''}
          tagline={(params?.tagline as string) || ''}
          color={(params?.color as string) || '#FFFFFF'}
          bgColor={(params?.bgColor as string) || '#000000'}
        />
      )
    case 'TR-005-LIGHT-LEAK-OVERLAY':
      return (
        <AbsoluteFill style={{ backgroundColor: '#000' }}>
          <LightLeakOverlay
            seed={typeof params?.seed === 'number' ? params.seed : 3}
            hueShift={typeof params?.hueShift === 'number' ? params.hueShift : 220}
            opacity={typeof params?.opacity === 'number' ? params.opacity : 1}
          />
        </AbsoluteFill>
      )
    case 'TR-001-CUT-FLASH-BEAT':
      return (
        <AbsoluteFill style={{ backgroundColor: '#000' }}>
          <FlashCut
            flashColor={(params?.flashColor as string) || '#FFFFFF'}
            beatFrame={0}
            holdFrames={typeof params?.holdFrames === 'number' ? params.holdFrames : 2}
            decayFrames={typeof params?.decayFrames === 'number' ? params.decayFrames : 10}
          />
        </AbsoluteFill>
      )
    case 'TR-002-TRANS-SLIDE-HORIZONTAL':
      return <SlideHorizontal />
    case 'TR-003-TRANS-CIRCLE-EXPAND':
      return <CircleExpand />
    case 'TR-004-TRANS-ZOOM-BLUR':
      return <ZoomBlur />
    case 'TR-006-FADE-TO-BLACK':
      return <FadeToBlackTransition color={(params?.color as string) || '#000000'} />
    case 'TR-007-ZOOM-TRANS':
      return (
        <ZoomTransition
          peakScale={typeof params?.peakScale === 'number' ? params.peakScale : 1.12}
          flashOpacityPeak={typeof params?.flashOpacity === 'number' ? params.flashOpacity : 0.85}
        />
      )
    default:
      return null
  }
}

/**
 * 主 Remotion 合成
 * 接收关键帧数组，渲染为完整视频
 */
export function StudioVideo({ title, keyframes, transitions, aspectRatio, style, sceneKits }: StudioVideoProps) {
  const { fps } = useVideoConfig()
  const sortedKeyframes = [...keyframes].sort((a, b) => {
    const sa = typeof a.startFrame === 'number' ? a.startFrame : a.order
    const sb = typeof b.startFrame === 'number' ? b.startFrame : b.order
    return sa - sb
  })
  const transitionByTo = new Map((transitions || []).map((tr) => [tr.toKeyframeId, tr]))

  if (!sortedKeyframes || sortedKeyframes.length === 0) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: '#0f0f0f',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <p style={{ color: '#666', fontSize: 32, fontFamily: 'sans-serif' }}>
          暂无关键帧
        </p>
      </AbsoluteFill>
    )
  }

  // 构建 Series 子序列（含套件）
  const sequences: React.ReactNode[] = []

  // 开场套件
  if (sceneKits?.intro) {
    const frames = getKitFrames(sceneKits.intro.assetId)
    sequences.push(
      <Series.Sequence key="__intro" durationInFrames={frames} layout="none">
        <AbsoluteFill>{renderKitScene(sceneKits.intro.assetId, title, sceneKits.intro.params)}</AbsoluteFill>
      </Series.Sequence>
    )
  }

  // 关键帧（转场套件插在每两帧之间）
  sortedKeyframes.forEach((kf, index) => {
    if (index > 0 && kf.transitionKit) {
      const frames = getKitFrames(kf.transitionKit.assetId)
      sequences.push(
        <Series.Sequence key={`__trans_${index}`} durationInFrames={frames} layout="none">
          <AbsoluteFill>{renderKitScene(kf.transitionKit.assetId, title, kf.transitionKit.params)}</AbsoluteFill>
        </Series.Sequence>
      )
    }
    const durationFrames = kf.durationFrames ?? Math.round((kf.durationSeconds || 4) * fps)
    const edge = transitionByTo.get(kf.id)
    const transitionType = edge?.type ?? kf.transition
    const transitionFrames =
      transitionType === 'none'
        ? 0
        : Math.max(1, edge?.durationFrames ?? TRANSITION_FRAMES)
    sequences.push(
      <Series.Sequence key={kf.id} durationInFrames={durationFrames} layout="none">
        <KeyframeSceneWrapper
          keyframe={{ ...kf, transition: transitionType }}
          style={style}
          isFirst={index === 0 && !sceneKits?.intro}
          transitionFrames={transitionFrames}
          sceneDurationFrames={durationFrames}
          sequenceIndex={index}
          sequenceCount={sortedKeyframes.length}
        />
      </Series.Sequence>
    )
  })

  // 收尾套件
  if (sceneKits?.outro) {
    const frames = getKitFrames(sceneKits.outro.assetId)
    sequences.push(
      <Series.Sequence key="__outro" durationInFrames={frames} layout="none">
        <AbsoluteFill>{renderKitScene(sceneKits.outro.assetId, title, sceneKits.outro.params)}</AbsoluteFill>
      </Series.Sequence>
    )
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <Series>{sequences}</Series>
    </AbsoluteFill>
  )
}

function KeyframeSceneWrapper({
  keyframe,
  style,
  isFirst,
  transitionFrames,
  sceneDurationFrames,
  sequenceIndex,
  sequenceCount,
}: {
  keyframe: StudioKeyframe
  style: StudioVideoProps['style']
  isFirst: boolean
  transitionFrames: number
  sceneDurationFrames: number
  sequenceIndex: number
  sequenceCount: number
}) {
  const frame = useCurrentFrame()

  // 计算入场进度（0 = 刚开始过渡，1 = 过渡完成）
  const canTransition = !isFirst && keyframe.transition !== 'none' && transitionFrames > 0
  const enterProgress = isFirst
    ? 1
    : canTransition
    ? interpolate(frame, [0, transitionFrames], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1

  return (
    <AbsoluteFill>
      {/* 新图层系统：有 layers 时走 LayerScene，否则回退旧 KeyframeScene */}
      {keyframe.layers && keyframe.layers.length > 0 ? (
        <LayerScene
          keyframe={keyframe}
          style={style}
          enterProgress={enterProgress}
          isFirst={isFirst}
          sceneDurationFrames={sceneDurationFrames}
          sequenceIndex={sequenceIndex}
          sequenceCount={sequenceCount}
        />
      ) : (
        <KeyframeScene
          keyframe={keyframe}
          style={style}
          enterProgress={enterProgress}
          isFirst={isFirst}
          sceneDurationFrames={sceneDurationFrames}
          sequenceIndex={sequenceIndex}
          sequenceCount={sequenceCount}
        />
      )}
    </AbsoluteFill>
  )
}
