import React from 'react'
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Img,
  OffthreadVideo,
} from 'remotion'
import { loadFont as loadNotoSansSC } from '@remotion/google-fonts/NotoSansSC'
import { StudioKeyframe, FrameTransition, VideoStyle } from '@/lib/studio/types'

const { fontFamily: CJK_FONT } = loadNotoSansSC()
import {
  GradientBackground,
  ParticleBackground,
  NoiseGrain,
  GridLines,
  WaveFlow,
  FloatingOrbs3D,
  TitleCharBounce,
  TitleWipeSlide,
  Counter,
  TextGlitch,
  Typewriter,
  WordFadeIn,
  KineticTitle,
  FlipReveal,
  ZoomPunch,
  SplitReveal,
  LightLeakOverlay,
  AnimatedLineChart,
  CircularProgress,
  AudioReactiveBg,
  BeatFlash,
  CameraShake,
  ScanLine,
  Spotlight,
  MorphBlob,
  SpeedLines,
  LowerThird,
  PriceChange,
  CandlestickChart,
  MotionLayer,
} from '../motion'
import type { CandleData } from '../motion'
import { getKeyframeVisualWeight } from '../../studio/style-motion-preset'

interface KeyframeSceneProps {
  keyframe: StudioKeyframe
  style: VideoStyle
  /** 0–1 入场过渡进度 */
  enterProgress?: number
  isFirst?: boolean
  sceneDurationFrames?: number
  sequenceIndex?: number
  sequenceCount?: number
}

type OverlayLayout = 'hook' | 'fact' | 'evidence' | 'impact' | 'action'

function clipOverlayText(text: string, max: number) {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (normalized.length <= max) return normalized
  return normalized.slice(0, max)
}

function normalizeOverlayText(text: string) {
  return text.replace(/\s+/g, ' ').trim()
}

function compactSentence(text: string) {
  return text
    .replace(/[《》]/g, '')
    .replace(/美国证券交易委员会\(SEC\)与商品期货交易委员会\(CFTC\)/g, 'SEC与CFTC')
    .replace(/Bitcoin\(BTC\)、?Ether\(ETH\)/g, 'BTC、ETH')
    .replace(/等16种加密资产/g, '等16种资产')
    .replace(/定义为/g, '定性为')
    .replace(/不属于证券范畴/g, '不属证券')
    .replace(/，而非依赖他人管理行为产生的利润预期/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function pickOverlayLayout(keyframe: StudioKeyframe): OverlayLayout {
  const title = (keyframe.title || '').toLowerCase()
  if (title.includes('开场') || title.includes('钩子')) return 'hook'
  if (title.includes('证据') || title.includes('对比')) return 'evidence'
  if (title.includes('影响')) return 'impact'
  if (title.includes('行动') || title.includes('结论')) return 'action'
  if (typeof keyframe.order === 'number') {
    if (keyframe.order <= 0) return 'hook'
    if (keyframe.order === 2) return 'evidence'
    if (keyframe.order === 3) return 'impact'
    if (keyframe.order >= 4) return 'action'
  }
  return 'fact'
}

function makeChip(text: string) {
  const firstLine = text
    .replace(/https?:\/\/\S+/g, '')
    .split(/[|,，。；;：:\n]/)[0]
    .replace(/[()（）\[\]【】]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!firstLine) return ''
  return clipOverlayText(firstLine, 18)
}

function buildOverlayMeta(keyframe: StudioKeyframe) {
  const layout = pickOverlayLayout(keyframe)
  const eyebrow = clipOverlayText(keyframe.title || '', 10)
  const headline = normalizeOverlayText(keyframe.text || '')
  const chips = Array.from(
    new Set(
      [
        ...(keyframe.eventFacts || []).slice(0, 4).map(makeChip),
        ...(keyframe.sourceRefs || []).slice(0, 2).map((item) => makeChip(item.title)),
        ...(layout === 'hook' && keyframe.text
          ? [
              /SEC/i.test(keyframe.text) ? 'SEC/CFTC' : '',
              /BTC|ETH/i.test(keyframe.text) ? 'BTC / ETH' : '',
              /16种/.test(keyframe.text) ? '16种资产' : '',
              /数字商品|定性/.test(keyframe.text) ? '数字商品' : '',
            ]
          : []),
      ].filter(Boolean)
    )
  ).slice(layout === 'evidence' ? 4 : 2)

  const footer =
    layout === 'evidence' || layout === 'fact'
      ? clipOverlayText((keyframe.sourceRefs || []).map((item) => item.title).filter(Boolean).join(' / '), 34)
      : ''

  return { layout, eyebrow, headline, chips, footer }
}

function getHeadlineFontSize(layout: OverlayLayout, baseFontSize: number, textLength: number) {
  if (layout === 'hook') {
    if (textLength > 120) return Math.max(18, baseFontSize * 0.4)
    if (textLength > 96) return Math.max(20, baseFontSize * 0.44)
    if (textLength > 80) return Math.max(22, baseFontSize * 0.48)
    if (textLength > 60) return Math.max(26, baseFontSize * 0.56)
    if (textLength > 42) return Math.max(30, baseFontSize * 0.66)
    return Math.max(36, baseFontSize * 0.82)
  }

  if (layout === 'evidence') {
    if (textLength > 110) return Math.max(18, baseFontSize * 0.4)
    if (textLength > 88) return Math.max(20, baseFontSize * 0.46)
    if (textLength > 72) return Math.max(22, baseFontSize * 0.5)
    if (textLength > 54) return Math.max(24, baseFontSize * 0.56)
    return Math.max(26, baseFontSize * 0.64)
  }

  if (layout === 'action') {
    if (textLength > 100) return Math.max(18, baseFontSize * 0.42)
    if (textLength > 80) return Math.max(20, baseFontSize * 0.48)
    if (textLength > 64) return Math.max(22, baseFontSize * 0.54)
    if (textLength > 46) return Math.max(24, baseFontSize * 0.6)
    return Math.max(28, baseFontSize * 0.66)
  }

  if (textLength > 100) return Math.max(18, baseFontSize * 0.4)
  if (textLength > 80) return Math.max(20, baseFontSize * 0.46)
  if (textLength > 68) return Math.max(22, baseFontSize * 0.5)
  if (textLength > 48) return Math.max(24, baseFontSize * 0.56)
  return Math.max(28, baseFontSize * 0.64)
}

function getStyleConfig(style: VideoStyle) {
  switch (style) {
    case 'cinematic':
      return {
        textColor: '#ffffff',
        textShadow: '0 4px 26px rgba(0,0,0,0.88)',
        bgOverlay: 'rgba(0,0,0,0.35)',
        fontFamily: `${CJK_FONT}, Georgia, serif`,
        fontWeight: '600',
        fontSize: 58,
        letterSpacing: '0.02em',
        textPosition: 'bottom' as const,
      }
    case 'minimal':
      return {
        textColor: '#111111',
        textShadow: '0 2px 16px rgba(0,0,0,0.18)',
        bgOverlay: 'rgba(255,255,255,0.15)',
        fontFamily: `${CJK_FONT}, Helvetica Neue, Arial, sans-serif`,
        fontWeight: '300',
        fontSize: 48,
        letterSpacing: '0.08em',
        textPosition: 'center' as const,
      }
    case 'energetic':
      return {
        textColor: '#ffffff',
        textShadow: '0 0 30px rgba(255,200,0,0.6)',
        bgOverlay: 'rgba(0,0,0,0.2)',
        fontFamily: `${CJK_FONT}, Impact, Arial Black, sans-serif`,
        fontWeight: '900',
        fontSize: 72,
        letterSpacing: '0.04em',
        textPosition: 'center' as const,
      }
    case 'documentary':
      return {
        textColor: '#f0e8d0',
        textShadow: '0 3px 16px rgba(0,0,0,0.92)',
        bgOverlay: 'rgba(20,10,0,0.4)',
        fontFamily: `${CJK_FONT}, "Courier New", monospace`,
        fontWeight: '400',
        fontSize: 48,
        letterSpacing: '0.03em',
        textPosition: 'bottom' as const,
      }
    default:
      return {
        textColor: '#ffffff',
        textShadow: '0 2px 12px rgba(0,0,0,0.7)',
        bgOverlay: 'rgba(0,0,0,0.3)',
        fontFamily: `${CJK_FONT}, sans-serif`,
        fontWeight: '500',
        fontSize: 48,
        letterSpacing: '0.02em',
        textPosition: 'bottom' as const,
      }
  }
}

function TransitionOverlay({
  transition,
  progress,
}: {
  transition: FrameTransition
  progress: number
}) {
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

  if (transition === 'fade') {
    return {
      opacity: interpolate(eased, [0, 1], [0.72, 1]),
      transform: `scale(${interpolate(eased, [0, 1], [1.018, 1])})`,
      filter: `blur(${interpolate(eased, [0, 1], [10, 0])}px) saturate(${interpolate(eased, [0, 1], [0.92, 1])})`,
    }
  }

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

  return { opacity: 1, transform: 'none', filter: 'none' }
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

export function KeyframeScene({
  keyframe,
  style,
  enterProgress = 1,
  isFirst = false,
  sceneDurationFrames,
  sequenceIndex = 0,
  sequenceCount,
}: KeyframeSceneProps) {
  const frame = useCurrentFrame()
  const { width } = useVideoConfig()
  const effectiveSceneDuration = sceneDurationFrames ?? (keyframe.durationFrames || 120)
  const config = getStyleConfig(style)
  const visualWeight = getKeyframeVisualWeight({ keyframe, style, index: sequenceIndex, total: sequenceCount })
  const sceneMotion = isFirst ? { opacity: 1, transform: 'none', filter: 'none' } : getSceneMotion(keyframe.transition, enterProgress)
  const overlay = buildOverlayMeta(keyframe)
  const headlineFontSize = Math.round(
    getHeadlineFontSize(overlay.layout, config.fontSize, overlay.headline.length) * visualWeight.headlineScale
  )
  const overlayWidth =
    overlay.layout === 'hook'
      ? Math.min(width * 0.82, 1180)
      : overlay.layout === 'action'
      ? Math.min(width * 0.84, 1220)
      : overlay.layout === 'evidence'
      ? Math.min(width * 0.62, 860)
      : Math.min(width * 0.72, 980)
  const chips = overlay.chips.slice(0, visualWeight.chipLimit)
  const subtitleOpacity = interpolate(frame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const subtitleTranslateY = interpolate(frame, [0, 10], [18, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // Ken Burns 效果（仅图片模式下使用）
  const kbScale = interpolate(frame, [0, effectiveSceneDuration], [1.0, 1.08], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const hasVideo = Boolean(keyframe.videoSrc)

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
      {/* ── 背景层：视频 > 图片 > 渐变 ── */}
      {hasVideo ? (
        // 视频背景（OffthreadVideo 支持服务端渲染）
        <AbsoluteFill>
          <OffthreadVideo
            src={keyframe.videoSrc!}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            muted
            volume={0}
            startFrom={0}
            playbackRate={1}
          />
        </AbsoluteFill>
      ) : keyframe.imageSrc ? (
        // 图片背景（Ken Burns 微推进）
        <AbsoluteFill
          style={{
            transform: `scale(${kbScale})`,
            transformOrigin: 'center center',
          }}
        >
          <Img
            src={keyframe.imageSrc}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </AbsoluteFill>
      ) : (
        // 纯色渐变背景
        <AbsoluteFill
          style={{
            background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
          }}
        />
      )}

      {/* 背景动效层（叠在背景图/视频之上） */}
      {keyframe.motionEffects?.background && (
        <AbsoluteFill style={{ opacity: visualWeight.datavizDominant ? 0.32 : 1 }}>
          {renderBackgroundMotion(keyframe.motionEffects.background.assetId)}
        </AbsoluteFill>
      )}

      {/* 暗化遮罩 */}
      <AbsoluteFill style={{ backgroundColor: config.bgOverlay, opacity: visualWeight.datavizDominant ? 0.82 : 1 }} />

      {/* 底部渐变（无结构化字幕时） */}
      {config.textPosition === 'bottom' && !overlay.headline && (
        <AbsoluteFill
          style={{
            background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 50%)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* 文字层：textEffect 动效优先；否则用结构化字幕系统 */}
      {keyframe.motionEffects?.textEffect && keyframe.text ? (
        <AbsoluteFill>{renderTextMotion(keyframe.motionEffects.textEffect.assetId, keyframe.text, config)}</AbsoluteFill>
      ) : overlay.headline ? (
        <>
          <div
            style={{
              position: 'absolute',
              left: overlay.layout === 'hook' ? 82 : 72,
              right: overlay.layout === 'action' ? 72 : 'auto',
              top: overlay.layout === 'hook' ? '58%' : overlay.layout === 'evidence' ? 88 : 'auto',
              bottom: overlay.layout === 'hook' ? 'auto' : overlay.layout === 'evidence' ? 78 : overlay.layout === 'action' ? 78 : 62,
              width: overlayWidth,
              maxWidth: overlayWidth,
              opacity: subtitleOpacity,
              transform: `translateY(${subtitleTranslateY}px)`,
              color: config.textColor,
              textShadow: config.textShadow,
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: overlay.layout === 'hook' ? '-28px -26px -24px -26px' : '-22px -20px -20px -20px',
                background:
                  overlay.layout === 'hook'
                    ? 'radial-gradient(circle at 20% 30%, rgba(12,12,18,0.82), rgba(12,12,18,0.24) 58%, transparent 76%)'
                    : overlay.layout === 'evidence'
                    ? 'linear-gradient(135deg, rgba(8,10,18,0.74), rgba(8,10,18,0.24) 62%, transparent 90%)'
                    : 'linear-gradient(180deg, rgba(8,10,18,0.66), rgba(8,10,18,0.18) 72%, transparent 100%)',
                opacity: visualWeight.backplateOpacity,
                filter: 'blur(3px)',
                borderRadius: 26,
              }}
            />
            {overlay.eyebrow ? (
              <div
                style={{
                  display: 'inline-block',
                  marginBottom: 14,
                  padding: '7px 12px',
                  borderRadius: 999,
                  background: 'rgba(12,12,18,0.42)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  fontSize: Math.max(16, config.fontSize * 0.3 * visualWeight.eyebrowScale),
                  fontFamily: config.fontFamily,
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  position: 'relative',
                }}
              >
                {overlay.eyebrow}
              </div>
            ) : null}
            <div style={{ position: 'relative' }}>
              <p
                style={{
                  margin: 0,
                  fontFamily: config.fontFamily,
                  fontWeight: overlay.layout === 'hook' ? 850 : overlay.layout === 'action' ? 780 : 720,
                  fontSize: headlineFontSize,
                  lineHeight: overlay.layout === 'hook' ? 1.22 : 1.28,
                  letterSpacing: overlay.layout === 'hook' ? '0.01em' : config.letterSpacing,
                  maxWidth: '100%',
                  wordBreak: 'break-word',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {overlay.headline}
              </p>
            </div>
            {chips.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16, maxWidth: '100%' }}>
                {chips.map((chip) => (
                  <div
                    key={chip}
                    style={{
                      padding: '7px 12px',
                      borderRadius: 999,
                      border: '1px solid rgba(255,255,255,0.14)',
                      background: 'rgba(10,10,14,0.34)',
                      fontSize: 19,
                      lineHeight: 1,
                      fontFamily: `${CJK_FONT}, system-ui, sans-serif`,
                      fontWeight: 600,
                      letterSpacing: '0.02em',
                    }}
                  >
                    {chip}
                  </div>
                ))}
              </div>
            ) : null}
            {overlay.footer ? (
              <div style={{ marginTop: 12, fontSize: 19, lineHeight: 1.3, opacity: visualWeight.footerOpacity, fontFamily: `${CJK_FONT}, system-ui, sans-serif`, letterSpacing: '0.01em' }}>
                {overlay.footer}
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      {/* 叠加动效层（文字之上，过场遮罩之下，支持多个叠层） */}
      {(Array.isArray(keyframe.motionEffects?.overlay) ? keyframe.motionEffects.overlay : keyframe.motionEffects?.overlay ? [keyframe.motionEffects.overlay as { assetId: string; params?: Record<string, unknown> }] : []).map((ov, i) => (
        <React.Fragment key={i}>{renderOverlayMotion(ov.assetId, ov.params)}</React.Fragment>
      ))}

      {/* 入场过渡遮罩 */}
      {!isFirst && (
        <TransitionOverlay transition={keyframe.transition} progress={enterProgress} />
      )}
    </AbsoluteFill>
  )
}

// ── 文字动效渲染（M02_Text）──────────────────────────────────────────────────
function renderTextMotion(assetId: string, text: string, config: ReturnType<typeof getStyleConfig>) {
  switch (assetId) {
    case 'MT-001-TITLE-CHAR-BOUNCE':
      return <TitleCharBounce text={text} color={config.textColor} fontSize={config.fontSize * 1.08} verticalPosition="bottom" />
    case 'MT-002-TITLE-WIPE-SLIDE':
      return <TitleWipeSlide text={text} color={config.textColor} maskColor="#000000" fontSize={config.fontSize} direction="left" verticalPosition="bottom" />
    case 'MT-003-NUM-COUNTER-ROLL': {
      const num = parseFloat(text.replace(/[^0-9.]/g, ''))
      return Number.isFinite(num) && num > 0
        ? <Counter to={num} color={config.textColor} fontSize={config.fontSize * 1.2} verticalPosition="bottom" />
        : <Counter to={100} labelText={text} color={config.textColor} fontSize={config.fontSize} verticalPosition="bottom" />
    }
    case 'MT-004-TEXT-GLITCH-DIGITAL':
      return <TextGlitch text={text} color={config.textColor} fontSize={config.fontSize} verticalPosition="bottom" />
    case 'MT-005-TEXT-TYPEWRITER':
      return <Typewriter text={text} color={config.textColor} fontSize={config.fontSize * 0.96} verticalPosition="bottom" />
    case 'MT-006-WORD-FADE-IN':
      return <WordFadeIn text={text} color={config.textColor} fontSize={config.fontSize} verticalPosition="bottom" />
    case 'MT-007-TEXT-FLIP-3D':
      return <FlipReveal text={text} color={config.textColor} fontSize={config.fontSize} verticalPosition="bottom" />
    case 'MT-008-TEXT-ZOOM-PUNCH':
      return <ZoomPunch text={text} color={config.textColor} fontSize={config.fontSize * 1.1} verticalPosition="bottom" />
    case 'MT-009-TEXT-SPLIT-REVEAL':
      return <SplitReveal text={text} color={config.textColor} fontSize={config.fontSize} verticalPosition="bottom" />
    case 'MT-010-KINETIC-TITLE':
      return <KineticTitle text={text} color={config.textColor} fontSize={config.fontSize * 1.06} springStyle="smooth" verticalPosition="bottom" />
    default:
      return null
  }
}

// ── 背景动效渲染（M07_Background）────────────────────────────────────────────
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

// ── MotionLayer 包裹（有 layout params 时定位，否则全屏）────────────────────
function withLayout(el: React.ReactElement, params?: Record<string, unknown>): React.ReactElement {
  if (!params) return el
  const { x, y, width, height, anchor } = params as {
    x?: number; y?: number; width?: number; height?: number; anchor?: 'top-left' | 'center'
  }
  if (x === undefined && y === undefined && width === undefined && height === undefined) return el
  return (
    <MotionLayer
      x={x ?? 0}
      y={y ?? 0}
      width={width ?? 100}
      height={height ?? 100}
      anchor={anchor ?? 'top-left'}
    >
      {el}
    </MotionLayer>
  )
}

// ── 叠加动效渲染（M09_MicroMotion + Overlay）─────────────────────────────────
function renderOverlayMotion(assetId: string, params?: Record<string, unknown>) {
  switch (assetId) {
    case 'MM-001-MICRO-BEAT-FLASH-DOT':
      return <BeatFlash beatFrames={[0, 15, 30, 45, 60, 75, 90]} color="#FFFFFF" size={200} posX={50} posY={50} intensity={0.6} />
    case 'MM-002-MICRO-SHAKE-CAM':
      // CameraShake 作为叠层时包裹一个空层触发震动视觉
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
      return withLayout(
        <AnimatedLineChart data={data} color={color} strokeWidth={strokeWidth} animationFrames={60} />,
        params
      )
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
    default:
      return null
  }
}
