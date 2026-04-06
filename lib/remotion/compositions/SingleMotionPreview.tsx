/**
 * SingleMotionPreview — 单个动效预览合成
 *
 * 供 keyframe-card 中悬停预览使用。
 * 渲染时长：90 帧 @ 30fps（3 秒），循环播放。
 *
 * 支持：
 *   M07_Background: BG-001 ~ BG-005
 *   M02_Text:       MT-001 ~ MT-009
 *   M09_MicroMotion: MM-001 ~ MM-006
 */

import React from 'react'
import { AbsoluteFill } from 'remotion'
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
  AudioSpectrum,
  AudioWaveformLine,
  AudioReactiveBg,
  BrandIntro,
  SocialOutro,
  BeatFlash,
  CameraShake,
  ScanLine,
  Spotlight,
  MorphBlob,
  SpeedLines,
} from '../motion'

export const SINGLE_MOTION_PREVIEW_FRAMES = 90

interface SingleMotionPreviewProps {
  assetId: string
}

export function SingleMotionPreview({ assetId }: SingleMotionPreviewProps) {
  return (
    <AbsoluteFill style={{ backgroundColor: '#111' }}>
      {renderMotion(assetId)}
    </AbsoluteFill>
  )
}

function renderMotion(assetId: string) {
  switch (assetId) {

    // ── M07 背景动效 ──────────────────────────────────────────────────────────
    case 'BG-001-GRADIENT-FLOW-STD':
      return <GradientBackground color1="#0f0f2e" color2="#1a0533" accent="#00D4FF" speed={1.0} />

    case 'BG-002-PARTICLE-FLOAT-DARK':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#050510' }} />
          <ParticleBackground particleColor="#00D4FF" count={80} />
        </>
      )

    case 'BG-003-NOISE-GRAIN-OVERLAY':
      return (
        <>
          <AbsoluteFill style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }} />
          <NoiseGrain intensity={0.2} opacity={0.9} />
          <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <p style={{ color: '#ffffff44', fontSize: 32, fontFamily: '"Courier New", monospace' }}>胶片颗粒质感</p>
          </AbsoluteFill>
        </>
      )

    case 'BG-004-GRID-LINES-TECH':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#080808' }} />
          <GridLines color="#00D4FF" opacity={0.15} cols={16} rows={9} scrollSpeed={0.5} />
          <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <p style={{ color: '#ffffff22', fontSize: 28, fontFamily: 'monospace' }}>科技网格</p>
          </AbsoluteFill>
        </>
      )

    case 'BG-005-WAVE-FLOW-AUDIO':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#000' }} />
          <WaveFlow colors={['#00D4FF', '#3366FF', '#7B2FFF']} amplitude={60} frequency={2} speed={0.04} strokeWidth={2} opacity={0.7} />
        </>
      )

    // ── M02 文字动效 ──────────────────────────────────────────────────────────
    case 'MT-001-TITLE-CHAR-BOUNCE':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }} />
          <TitleCharBounce text="标题逐字弹入" color="#FFFFFF" fontSize={96} staggerFrames={4} />
        </>
      )

    case 'MT-002-TITLE-WIPE-SLIDE':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }} />
          <TitleWipeSlide text="滑入擦除标题" color="#FFFFFF" maskColor="#0a0a0a" fontSize={88} direction="left" />
        </>
      )

    case 'MT-003-NUM-COUNTER-ROLL':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }} />
          <Counter to={9999} from={0} color="#FFFFFF" fontSize={130} labelText="用户数量" labelPosition="below" />
        </>
      )

    case 'MT-004-TEXT-GLITCH-DIGITAL':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#000' }} />
          <TextGlitch text="GLITCH EFFECT" color="#00D4FF" glitchColor="#FF003C" fontSize={80} glitchInterval={15} glitchDuration={5} scrambleRatio={0.3} />
        </>
      )

    case 'MT-005-TEXT-TYPEWRITER':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }} />
          <Typewriter text="打字机效果展示..." color="#FFFFFF" fontSize={56} charsPerFrame={1.5} cursor="|" />
        </>
      )

    case 'MT-006-WORD-FADE-IN':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }} />
          <WordFadeIn text="词组 依次 渐入 效果" color="#FFFFFF" fontSize={80} stagger={10} direction="up" />
        </>
      )

    case 'MT-007-TEXT-FLIP-3D':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }} />
          <FlipReveal text="3D 翻转 入场" color="#FFFFFF" fontSize={88} staggerFrames={8} />
        </>
      )

    case 'MT-008-TEXT-ZOOM-PUNCH':
      return (
        <>
          <AbsoluteFill style={{ background: 'linear-gradient(135deg, #1a0020, #0a0a0a)' }} />
          <ZoomPunch text="冲击爆破" color="#FFFFFF" fontSize={100} startScale={4} damping={12} />
        </>
      )

    case 'MT-009-TEXT-SPLIT-REVEAL':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }} />
          <SplitReveal text="劈裂入场效果" color="#FFFFFF" fontSize={80} splitDist={80} />
        </>
      )

    // ── M09 叠加动效 ──────────────────────────────────────────────────────────
    case 'MM-001-MICRO-BEAT-FLASH-DOT':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }}>
            <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: '#ffffff22', fontSize: 28, fontFamily: 'monospace' }}>节奏点缀</p>
            </AbsoluteFill>
          </AbsoluteFill>
          <BeatFlash beatFrames={[0, 15, 30, 45, 60, 75]} color="#FFFFFF" size={200} posX={50} posY={50} />
          <BeatFlash beatFrames={[7, 22, 37, 52, 67, 82]} color="#AAAAAA" size={100} posX={20} posY={30} />
        </>
      )

    case 'MM-002-MICRO-SHAKE-CAM':
      return (
        <CameraShake intensity={25} durationFrames={12} triggerFrame={0}>
          <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }}>
            <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TitleCharBounce text="冲击感" color="#FFFFFF" fontSize={80} />
            </AbsoluteFill>
          </AbsoluteFill>
        </CameraShake>
      )

    case 'MM-003-MICRO-SCAN-LINE':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#080808' }}>
            <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: '#ffffff22', fontSize: 28, fontFamily: 'monospace' }}>SCANNING...</p>
            </AbsoluteFill>
          </AbsoluteFill>
          <ScanLine color="#00D4FF" speed={0.008} lineHeight={3} opacity={0.6} crtLines={false} />
        </>
      )

    case 'MM-004-MICRO-SPOTLIGHT':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#111' }}>
            <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: '#fff', fontSize: 48, fontFamily: 'system-ui', fontWeight: 700 }}>主体高亮</p>
            </AbsoluteFill>
          </AbsoluteFill>
          <Spotlight radius={0.35} posX={50} posY={50} intensity={0.9} mode="breathe" amplitude={0.04} />
        </>
      )

    case 'MM-005-MORPH-BLOB':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#0a0010' }}>
            <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: '#ffffff44', fontSize: 28, fontFamily: 'system-ui' }}>有机变形</p>
            </AbsoluteFill>
          </AbsoluteFill>
          <MorphBlob color="#7B2FFF" opacity={0.5} size={70} posX={50} posY={50} />
          <MorphBlob color="#00D4FF" opacity={0.25} size={40} posX={30} posY={60} speed={0.7} />
        </>
      )

    case 'MM-006-SPEED-LINES':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }}>
            <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: '#ffffff22', fontSize: 28, fontFamily: 'monospace' }}>速度线</p>
            </AbsoluteFill>
          </AbsoluteFill>
          <SpeedLines color="#FFFFFF" lineCount={28} opacity={0.7} posX={50} posY={50} pulsing />
        </>
      )

    // ── BG-006 3D 浮动光球 ────────────────────────────────────────────────────
    case 'BG-006-FLOATING-ORBS-3D':
      return <FloatingOrbs3D count={12} bgColor="#020818" />

    // ── MT-010 动态标题逐词弹入 ───────────────────────────────────────────────
    case 'MT-010-KINETIC-TITLE':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }} />
          <KineticTitle text="动态 标题 逐词 弹入" highlightWords={['动态']} highlightColor="#FFD60A" color="#FFFFFF" fontSize={96} springStyle="smooth" />
        </>
      )

    // ── TR-005 光晕叠层转场 ───────────────────────────────────────────────────
    case 'TR-005-LIGHT-LEAK-OVERLAY':
      return (
        <>
          <AbsoluteFill style={{ background: 'linear-gradient(135deg, #1a0533, #0f0f2e)' }} />
          <LightLeakOverlay seed={5} hueShift={220} opacity={0.85} />
        </>
      )

    // ── DV-001 动态折线图 ─────────────────────────────────────────────────────
    case 'DV-001-ANIMATED-LINE-CHART':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#080818' }} />
          <AnimatedLineChart
            data={[
              { value: 12, label: 'Jan' }, { value: 34, label: 'Feb' }, { value: 28, label: 'Mar' },
              { value: 56, label: 'Apr' }, { value: 48, label: 'May' }, { value: 72, label: 'Jun' },
              { value: 65, label: 'Jul' }, { value: 88, label: 'Aug' },
            ]}
            color="#60AFFF"
            animationFrames={75}
          />
        </>
      )

    // ── DV-002 环形进度条 ─────────────────────────────────────────────────────
    case 'DV-002-CIRCULAR-PROGRESS':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#080818' }} />
          <CircularProgress value={87} color="#60AFFF" size={320} sublabel="完成率" animationFrames={60} />
        </>
      )

    // ── AV-001 音频频谱 ───────────────────────────────────────────────────────
    case 'AV-001-AUDIO-SPECTRUM-BAR':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#050510' }} />
          <AudioSpectrum color="#60AFFF" accentColor="#FF3CAC" mirror numberOfSamples={64} />
        </>
      )

    // ── AV-002 音频波形 ───────────────────────────────────────────────────────
    case 'AV-002-AUDIO-WAVEFORM-LINE':
      return (
        <>
          <AbsoluteFill style={{ backgroundColor: '#050510' }} />
          <AudioWaveformLine color="#60AFFF" glowEffect fillBelow amplitude={0.4} />
        </>
      )

    // ── AV-003 音频响应背景 ───────────────────────────────────────────────────
    case 'AV-003-AUDIO-REACTIVE-BG':
      return <AudioReactiveBg src="" bgColor="#050510" color="#3A10E5" accentColor="#FF3CAC" baseGlow={0.4} />

    // ── PK-001 品牌开场套件 ───────────────────────────────────────────────────
    case 'PK-001-BRAND-INTRO-STD':
      return <BrandIntro logoText="BRAND" tagline="Your Slogan Here" color="#FFFFFF" accentColor="#00D4FF" bgColor1="#0f0f2e" bgColor2="#1a0533" />

    // ── PK-002 社交结尾套件 ───────────────────────────────────────────────────
    case 'PK-002-SOCIAL-OUTRO-STD':
      return <SocialOutro logoText="BRAND" ctaText="关注我们" handle="@yourbrand" showQR color="#FFFFFF" accentColor="#00D4FF" bgColor="#0a0a1a" />

    default:
      return (
        <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <p style={{ color: '#666', fontSize: 24 }}>未知动效</p>
        </AbsoluteFill>
      )
  }
}
