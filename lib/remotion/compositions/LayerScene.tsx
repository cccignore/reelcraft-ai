/**
 * LayerScene — 新图层系统的 Remotion 渲染器
 *
 * 当 keyframe.layers 存在时，由 StudioVideo 调用本组件代替旧 KeyframeScene
 * 旧 KeyframeScene 完全保留，不受影响
 */

import React from 'react'
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Img,
  OffthreadVideo,
} from 'remotion'
import { StudioKeyframe, StudioLayer, LayerContent, FrameTransition } from '../../studio/types'
import type { VideoStyle } from '../../studio/types'
import {
  // Background
  GradientBackground,
  ParticleBackground,
  NoiseGrain,
  GridLines,
  WaveFlow,
  FloatingOrbs3D,
  AudioReactiveBg,
  // Text
  TitleCharBounce,
  TitleWipeSlide,
  Counter,
  TextGlitch,
  Typewriter,
  WordFadeIn,
  FlipReveal,
  ZoomPunch,
  SplitReveal,
  KineticTitle,
  // Overlay / MicroMotion
  LightLeakOverlay,
  BeatFlash,
  CameraShake,
  ScanLine,
  Spotlight,
  MorphBlob,
  SpeedLines,
  // DataViz
  AnimatedLineChart,
  CircularProgress,
  PriceChange,
  CandlestickChart,
  // Overlay
  LowerThird,
  MotionLayer,
} from '../motion'
import type { CandleData } from '../motion'
import { getKeyframeVisualWeight } from '../../studio/style-motion-preset'

// ── 过渡遮罩（与旧 KeyframeScene 一致） ──────────────────────────────────────

function TransitionOverlay({ transition, progress }: { transition: FrameTransition; progress: number }) {
  if (transition === 'none' || progress >= 1) return null
  if (transition === 'fade') {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: '#000',
          opacity: interpolate(progress, [0, 1], [0.42, 0], {
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
          pointerEvents: 'none',
        }}
      />
    )
  }
  return null
}

function getSceneMotion(transition: FrameTransition, progress: number) {
  const eased = interpolate(progress, [0, 1], [0, 1], {
    easing: Easing.bezier(0.22, 1, 0.36, 1),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  if (transition === 'slide-left') {
    return {
      opacity: interpolate(eased, [0, 1], [0.82, 1]),
      transform: `translateX(${interpolate(eased, [0, 1], [96, 0])}px) scale(${interpolate(eased, [0, 1], [1.03, 1])})`,
      filter: `blur(${interpolate(eased, [0, 1], [8, 0])}px)`,
    }
  }
  if (transition === 'slide-up') {
    return {
      opacity: interpolate(eased, [0, 1], [0.8, 1]),
      transform: `translateY(${interpolate(eased, [0, 1], [74, 0])}px) scale(${interpolate(eased, [0, 1], [1.025, 1])})`,
      filter: `blur(${interpolate(eased, [0, 1], [7, 0])}px)`,
    }
  }
  if (transition === 'zoom') {
    return {
      opacity: interpolate(eased, [0, 1], [0.7, 1]),
      transform: `scale(${interpolate(eased, [0, 1], [1.12, 1])})`,
      filter: `blur(${interpolate(eased, [0, 1], [12, 0])}px) brightness(${interpolate(eased, [0, 1], [0.92, 1])})`,
    }
  }
  if (transition === 'fade') {
    return {
      opacity: interpolate(eased, [0, 1], [0.72, 1]),
      transform: `scale(${interpolate(eased, [0, 1], [1.018, 1])})`,
      filter: `blur(${interpolate(eased, [0, 1], [10, 0])}px)`,
    }
  }
  return { opacity: 1, transform: 'none', filter: 'none' }
}

// ── 单图层渲染器 ──────────────────────────────────────────────────────────────

function LayerRenderer({
  layer,
  keyframeDuration,
  visualWeight,
}: {
  layer: StudioLayer
  keyframeDuration: number
  visualWeight: ReturnType<typeof getKeyframeVisualWeight>
}) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const layerStart = layer.startFrame ?? 0
  const layerEnd = layer.endFrame ?? keyframeDuration
  const layerFrame = frame - layerStart
  const layerDuration = layerEnd - layerStart

  // 图层时间窗口外不渲染
  if (frame < layerStart || frame > layerEnd) return null

  // ── 入场进度 ──
  const inSeg = layer.animation?.in
  const inFrames = inSeg?.durationFrames ?? defaultDuration(inSeg?.assetId, 'in')
  const enterProgress =
    inFrames > 0
      ? interpolate(layerFrame, [0, inFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : 1

  // ── 退场进度 ──
  const outSeg = layer.animation?.out
  const outFrames = outSeg?.durationFrames ?? defaultDuration(outSeg?.assetId, 'out')
  const exitProgress =
    outFrames > 0
      ? interpolate(layerFrame, [layerDuration - outFrames, layerDuration], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0

  const layerStyle: React.CSSProperties = {
    position: 'absolute',
    left: `${layer.x}%`,
    top: `${layer.y}%`,
    width: `${layer.width}%`,
    height: `${layer.height}%`,
    opacity: (layer.opacity ?? 1) * (1 - exitProgress),
    transform: layer.rotation ? `rotate(${layer.rotation}deg)` : undefined,
    overflow: 'hidden',
    pointerEvents: 'none',
  }

  // background / image / video / effect / overlay 占满整帧，不加裁切
  // effect / overlay 是叠层动效，内部自带绝对定位，不应放在子区域容器里
  const isFullscreen = layer.type === 'background' || layer.type === 'image' || layer.type === 'video'
    || layer.type === 'overlay'
  if (isFullscreen) {
    return (
      <AbsoluteFill style={{ opacity: layer.opacity ?? 1, overflow: 'hidden' }}>
        <LayerContentRenderer
          layer={layer}
          layerFrame={layerFrame}
          layerDuration={layerDuration}
          enterProgress={enterProgress}
          exitProgress={exitProgress}
          fps={fps}
          visualWeight={visualWeight}
        />
      </AbsoluteFill>
    )
  }

  return (
    <div style={layerStyle}>
      <LayerContentRenderer
        layer={layer}
        layerFrame={layerFrame}
        layerDuration={layerDuration}
        enterProgress={enterProgress}
        exitProgress={exitProgress}
        fps={fps}
        visualWeight={visualWeight}
      />
    </div>
  )
}

function LayerContentRenderer({
  layer,
  layerFrame,
  layerDuration,
  enterProgress,
  exitProgress,
  fps,
  visualWeight,
}: {
  layer: StudioLayer
  layerFrame: number
  layerDuration: number
  enterProgress: number
  exitProgress: number
  fps: number
  visualWeight: ReturnType<typeof getKeyframeVisualWeight>
}) {
  const c = layer.content

  switch (c.type) {
    case 'background':
      return <BackgroundContent content={c} frame={layerFrame} />

    case 'image': {
      if (!c.src) return null
      const kbScale = interpolate(layerFrame, [0, layerDuration], [1.0, 1.08], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
      return (
        <AbsoluteFill style={{ transform: `scale(${kbScale})`, transformOrigin: 'center center' }}>
          <Img src={c.src} style={{ width: '100%', height: '100%', objectFit: c.objectFit ?? 'cover' }} />
        </AbsoluteFill>
      )
    }

    case 'video':
      if (!c.src) return null
      return (
        <AbsoluteFill>
          <OffthreadVideo
            src={c.src}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            muted
            volume={0}
            startFrom={0}
            playbackRate={1}
          />
        </AbsoluteFill>
      )

    case 'text':
      return (
        <TextContent
          content={c}
          layer={layer}
          layerFrame={layerFrame}
          enterProgress={enterProgress}
          fps={fps}
          visualWeight={visualWeight}
        />
      )

    case 'overlay':
    case 'dataviz':
    case 'effect':
      return <OverlayContent assetId={c.assetId} params={c.params} />

    default:
      return null
  }
}

// ── 背景内容 ──────────────────────────────────────────────────────────────────

function BackgroundContent({ content, frame }: { content: Extract<LayerContent, { type: 'background' }>; frame: number }) {
  const bgColor = content.color ?? '#1a1a2e'

  const bgEl = content.motionAssetId
    ? renderBackgroundMotion(content.motionAssetId)
    : null

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ backgroundColor: bgEl ? undefined : bgColor }} />
      {bgEl && <AbsoluteFill>{bgEl}</AbsoluteFill>}
    </AbsoluteFill>
  )
}

// ── 文字内容 ──────────────────────────────────────────────────────────────────

function TextContent({
  content,
  layer,
  layerFrame,
  enterProgress,
  fps,
  visualWeight,
}: {
  content: Extract<LayerContent, { type: 'text' }>
  layer: StudioLayer
  layerFrame: number
  enterProgress: number
  fps: number
  visualWeight: ReturnType<typeof getKeyframeVisualWeight>
}) {
  const inAssetId = layer.animation?.in?.assetId
  const scaledFontSize = Math.round((content.fontSize ?? 48) * visualWeight.layerTextScale)

  // 有入场动效 → 使用 motion 组件（它们接管整个区域）
  if (inAssetId) {
    const motionEl = renderTextMotion(inAssetId, content.text, {
      color: content.color ?? '#ffffff',
      fontSize: scaledFontSize,
    })
    if (motionEl) return <AbsoluteFill>{motionEl}</AbsoluteFill>
  }

  // 默认 spring 淡入
  const textEnter = spring({
    frame: Math.max(0, layerFrame - 8),
    fps,
    config: { damping: 22, stiffness: 120, mass: 0.8 },
  })
  const opacity = interpolate(layerFrame, [0, 15], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const translateY = interpolate(textEnter, [0, 1], [40, 0])

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'flex-start',
        opacity,
        transform: `translateY(${translateY}px)`,
        borderRadius: 20,
        padding: visualWeight.textBackplate ? '12px 14px' : 0,
        background: visualWeight.textBackplate ? `rgba(8,10,18,${visualWeight.backplateOpacity * 0.72})` : 'transparent',
        backdropFilter: visualWeight.textBackplate ? 'blur(2px)' : undefined,
      }}
    >
      <p
        style={{
          color: content.color ?? '#ffffff',
          fontFamily: content.fontFamily ?? 'sans-serif',
          fontWeight: content.fontWeight ?? 650,
          fontSize: scaledFontSize,
          lineHeight: content.lineHeight ?? 1.28,
          letterSpacing: content.letterSpacing ?? '0.02em',
          textShadow: content.textShadow ?? '0 4px 18px rgba(0,0,0,0.88)',
          margin: 0,
          padding: 0,
          textAlign: content.textAlign ?? 'left',
        }}
      >
        {content.text}
      </p>
    </div>
  )
}

// ── 叠层内容 ──────────────────────────────────────────────────────────────────

function OverlayContent({ assetId, params }: { assetId: string; params?: Record<string, unknown> }) {
  return <AbsoluteFill>{renderOverlayMotion(assetId, params)}</AbsoluteFill>
}

// ── 动效时长默认值 ────────────────────────────────────────────────────────────

function defaultDuration(assetId: string | undefined, segment: 'in' | 'out'): number {
  if (!assetId) return 0
  // 文字动效入场大约 30f，退场 20f
  if (assetId.startsWith('MT-')) return segment === 'in' ? 30 : 20
  // 背景动效无固定入场
  if (assetId.startsWith('BG-')) return 0
  return 20
}

// ── 文字动效渲染 ──────────────────────────────────────────────────────────────

function renderTextMotion(assetId: string, text: string, cfg: { color: string; fontSize: number }) {
  switch (assetId) {
    case 'MT-001-TITLE-CHAR-BOUNCE':
      return <TitleCharBounce text={text} color={cfg.color} fontSize={cfg.fontSize * 1.08} verticalPosition="bottom" />
    case 'MT-002-TITLE-WIPE-SLIDE':
      return <TitleWipeSlide text={text} color={cfg.color} maskColor="#000000" fontSize={cfg.fontSize} direction="left" verticalPosition="bottom" />
    case 'MT-003-NUM-COUNTER-ROLL': {
      const num = parseFloat(text.replace(/[^0-9.]/g, ''))
      return Number.isFinite(num) && num > 0
        ? <Counter to={num} color={cfg.color} fontSize={cfg.fontSize * 1.2} verticalPosition="bottom" />
        : <Counter to={100} labelText={text} color={cfg.color} fontSize={cfg.fontSize} verticalPosition="bottom" />
    }
    case 'MT-004-TEXT-GLITCH-DIGITAL':
      return <TextGlitch text={text} color={cfg.color} fontSize={cfg.fontSize} verticalPosition="bottom" />
    case 'MT-005-TEXT-TYPEWRITER':
      return <Typewriter text={text} color={cfg.color} fontSize={cfg.fontSize * 0.96} verticalPosition="bottom" />
    case 'MT-006-WORD-FADE-IN':
      return <WordFadeIn text={text} color={cfg.color} fontSize={cfg.fontSize} verticalPosition="bottom" />
    case 'MT-007-TEXT-FLIP-3D':
      return <FlipReveal text={text} color={cfg.color} fontSize={cfg.fontSize} verticalPosition="bottom" />
    case 'MT-008-TEXT-ZOOM-PUNCH':
      return <ZoomPunch text={text} color={cfg.color} fontSize={cfg.fontSize * 1.1} verticalPosition="bottom" />
    case 'MT-009-TEXT-SPLIT-REVEAL':
      return <SplitReveal text={text} color={cfg.color} fontSize={cfg.fontSize} verticalPosition="bottom" />
    case 'MT-010-KINETIC-TITLE':
      return <KineticTitle text={text} color={cfg.color} fontSize={cfg.fontSize * 1.06} springStyle="smooth" verticalPosition="bottom" />
    default:
      return null
  }
}

function normalizeLineChartData(rawData: unknown) {
  if (!Array.isArray(rawData) || rawData.length === 0) {
    return [{ value: 20 }, { value: 55 }, { value: 38 }, { value: 72 }, { value: 60 }, { value: 90 }]
  }

  return rawData
    .map((item) => {
      if (typeof item === 'number') return { value: item }
      if (item && typeof item === 'object' && typeof (item as { value?: unknown }).value === 'number') {
        return {
          value: Number((item as { value: number }).value),
          label: typeof (item as { label?: unknown }).label === 'string' ? String((item as { label?: string }).label) : undefined,
        }
      }
      const value = Number(item)
      return Number.isFinite(value) ? { value } : null
    })
    .filter((item): item is { value: number; label?: string } => Boolean(item))
}

// ── 背景动效渲染 ──────────────────────────────────────────────────────────────

function renderBackgroundMotion(assetId: string) {
  switch (assetId) {
    case 'BG-001-GRADIENT-FLOW-STD':
      return <GradientBackground color1="#0f0f2e" color2="#1a0533" accent="#00D4FF" opacity={0.85} />
    case 'BG-002-PARTICLE-FLOAT-DARK':
      return <ParticleBackground particleColor="#00D4FF" count={80} bgColor="transparent" />
    case 'BG-003-NOISE-GRAIN-OVERLAY':
      return <NoiseGrain intensity={0.12} opacity={0.9} />
    case 'BG-004-GRID-LINES-TECH':
      return <GridLines color="#00D4FF" opacity={0.12} cols={16} rows={9} scrollSpeed={0.5} />
    case 'BG-005-WAVE-FLOW-AUDIO':
      return <WaveFlow colors={['#00D4FF', '#3366FF', '#7B2FFF']} amplitude={60} frequency={2} speed={0.04} opacity={0.5} />
    case 'BG-006-FLOATING-ORBS-3D':
      return <FloatingOrbs3D count={10} bgColor="transparent" opacity={0.8} />
    case 'AV-003-AUDIO-REACTIVE-BG':
      return <AudioReactiveBg src="" bgColor="transparent" color="#3A10E5" accentColor="#FF3CAC" baseGlow={0.4} />
    default:
      return null
  }
}

// ── 叠层动效渲染 ──────────────────────────────────────────────────────────────

function withLayout(el: React.ReactElement, params?: Record<string, unknown>): React.ReactElement {
  if (!params) return el
  const { x, y, width, height, anchor } = params as {
    x?: number; y?: number; width?: number; height?: number; anchor?: 'top-left' | 'center'
  }
  if (x === undefined && y === undefined && width === undefined && height === undefined) return el
  return (
    <MotionLayer x={x ?? 0} y={y ?? 0} width={width ?? 100} height={height ?? 100} anchor={anchor ?? 'top-left'}>
      {el}
    </MotionLayer>
  )
}

function renderOverlayMotion(assetId: string, params?: Record<string, unknown>) {
  switch (assetId) {
    case 'MM-001-MICRO-BEAT-FLASH-DOT':
      return <BeatFlash beatFrames={[0, 15, 30, 45, 60, 75, 90]} color="#FFFFFF" size={200} posX={50} posY={50} intensity={0.6} />
    case 'MM-002-MICRO-SHAKE-CAM':
      return <CameraShake intensity={18} durationFrames={10} triggerFrame={0}><AbsoluteFill /></CameraShake>
    case 'MM-003-MICRO-SCAN-LINE':
      return <ScanLine color="#00D4FF" speed={0.008} lineHeight={3} opacity={0.5} />
    case 'MM-004-MICRO-SPOTLIGHT':
      return <Spotlight radius={0.35} posX={50} posY={50} intensity={0.85} mode="breathe" amplitude={0.04} />
    case 'MM-005-MORPH-BLOB':
      return <MorphBlob color="#7B2FFF" opacity={0.4} size={65} posX={50} posY={50} />
    case 'MM-006-SPEED-LINES':
      return <SpeedLines color="#FFFFFF" lineCount={24} opacity={0.5} posX={50} posY={50} pulsing />
    case 'TR-005-LIGHT-LEAK-OVERLAY':
      return <LightLeakOverlay seed={3} hueShift={220} opacity={0.7} />
    case 'DV-001-ANIMATED-LINE-CHART': {
      const data = normalizeLineChartData(params?.data)
      const color = typeof params?.color === 'string' ? params.color : '#60AFFF'
      const strokeWidth = typeof params?.strokeWidth === 'number' ? params.strokeWidth : 7
      return withLayout(<AnimatedLineChart data={data} color={color} strokeWidth={strokeWidth} animationFrames={60} />, params)
    }
    case 'DV-002-CIRCULAR-PROGRESS': {
      const value = typeof params?.value === 'number' ? params.value : 78
      const color = typeof params?.color === 'string' ? params.color : '#60AFFF'
      const size = typeof params?.size === 'number' ? params.size : 380
      return withLayout(<CircularProgress value={value} color={color} size={size} animationFrames={60} />, params)
    }
    case 'OV-001-LOWER-THIRD-STD': {
      const title = typeof params?.title === 'string' ? params.title : '字幕标题'
      const subtitle = typeof params?.subtitle === 'string' ? params.subtitle : ''
      const variant = (params?.variant as 'bar' | 'line' | 'minimal') ?? 'bar'
      const position = (params?.position as 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right') ?? 'bottom-left'
      return withLayout(<LowerThird title={title} subtitle={subtitle} variant={variant} position={position} accentColor="#00D4FF" />, params)
    }
    case 'DV-003-CANDLESTICK-CHART-STD': {
      const rawData = params?.data
      const data = Array.isArray(rawData) && rawData.length > 0
        ? rawData as CandleData[]
        : [
            { open: 100, high: 115, low: 95, close: 110, label: 'Mon' },
            { open: 110, high: 120, low: 105, close: 108, label: 'Tue' },
            { open: 108, high: 125, low: 103, close: 120, label: 'Wed' },
            { open: 120, high: 128, low: 112, close: 115, label: 'Thu' },
            { open: 115, high: 130, low: 110, close: 125, label: 'Fri' },
          ]
      const padding = typeof params?.padding === 'number' ? params.padding : 60
      return withLayout(<CandlestickChart data={data} animationFrames={60} padding={padding} />, params)
    }
    case 'DV-005-PRICE-CHANGE-STD': {
      const value = typeof params?.value === 'number' ? params.value : 5.3
      const fontSize = typeof params?.fontSize === 'number' ? params.fontSize : 112
      return withLayout(<PriceChange value={value} fontSize={fontSize} />, params)
    }
    // 背景动效也可作为叠层使用
    case 'BG-001-GRADIENT-FLOW-STD':
    case 'BG-002-PARTICLE-FLOAT-DARK':
    case 'BG-003-NOISE-GRAIN-OVERLAY':
    case 'BG-004-GRID-LINES-TECH':
    case 'BG-005-WAVE-FLOW-AUDIO':
    case 'BG-006-FLOATING-ORBS-3D':
    case 'AV-003-AUDIO-REACTIVE-BG':
      return renderBackgroundMotion(assetId)
    default:
      return null
  }
}

// ── 主组件 ────────────────────────────────────────────────────────────────────

interface LayerSceneProps {
  keyframe: StudioKeyframe
  style: VideoStyle
  /** 0–1 帧间入场过渡进度 */
  enterProgress?: number
  isFirst?: boolean
  sceneDurationFrames?: number
  sequenceIndex?: number
  sequenceCount?: number
}

export function LayerScene({
  keyframe,
  style,
  enterProgress = 1,
  isFirst = false,
  sceneDurationFrames,
  sequenceIndex = 0,
  sequenceCount,
}: LayerSceneProps) {
  const effectiveSceneDuration = sceneDurationFrames ?? (keyframe.durationFrames || 120)
  const visualWeight = getKeyframeVisualWeight({ keyframe, style, index: sequenceIndex, total: sequenceCount })
  const sceneMotion = isFirst
    ? { opacity: 1, transform: 'none', filter: 'none' }
    : getSceneMotion(keyframe.transition, enterProgress)

  const layers = keyframe.layers ?? []
  const sorted = [...layers]
    .filter((l) => l.visible)
    .sort((a, b) => a.order - b.order)

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#1a1a1a',
        overflow: 'hidden',
        opacity: sceneMotion.opacity,
        transform: sceneMotion.transform,
        filter: sceneMotion.filter,
        transformOrigin: 'center center',
      }}
    >
      {sorted.map((layer) => (
        <LayerRenderer key={layer.id} layer={layer} keyframeDuration={effectiveSceneDuration} visualWeight={visualWeight} />
      ))}

      {/* 入场过渡遮罩 */}
      {!isFirst && (
        <TransitionOverlay transition={keyframe.transition} progress={enterProgress} />
      )}
    </AbsoluteFill>
  )
}
