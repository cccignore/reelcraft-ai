/**
 * Motion Library Preview Composition
 *
 * 在 Remotion Studio 中预览所有动效组件。
 * 每个组件独占一段时间窗口，设计师可拖动时间轴预览。
 *
 * 使用方式（在 Root.tsx 中注册，见下方说明）：
 *
 *   // 在 Root.tsx 的 RemotionRoot 函数中追加：
 *   import { MotionPreviewComposition } from './compositions/MotionPreview'
 *
 *   <Composition
 *     id="MotionPreview"
 *     component={MotionPreviewComposition}
 *     durationInFrames={MOTION_PREVIEW_DURATION}
 *     fps={30}
 *     width={1920}
 *     height={1080}
 *     defaultProps={{ assetId: 'ALL' }}
 *   />
 *
 * 注意：Root.tsx 的修改需要用户手动确认后执行（见 CLAUDE.md 规范）。
 */

import React from 'react'
import { AbsoluteFill, Series } from 'remotion'
import {
  GradientBackground,
  ParticleBackground,
  NoiseGrain,
  GridLines,
  WaveFlow,
  FloatingOrbs3D,
  LogoRevealMinimal,
  LogoGlitch,
  LogoBreatheLoop,
  TitleCharBounce,
  TitleWipeSlide,
  Counter,
  TextGlitch,
  Typewriter,
  WordFadeIn,
  KineticTitle,
  FlashCut,
  SlideHorizontal,
  CircleExpand,
  ZoomBlur,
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
  FadeUp,
  ScaleIn,
} from '../motion'

// 每个资产的预览帧数（3秒@30fps = 90帧）
const SEGMENT = 90

// 总时长 = 资产数 × 每段帧数（24 原有 + 10 新增 = 34 段）
export const MOTION_PREVIEW_DURATION = 34 * SEGMENT

interface MotionPreviewProps {
  /** 'ALL' 展示所有，或传入单个资产 ID 只展示该资产 */
  assetId?: string
}

/** 每段预览的外框：显示资产 ID 标签 + 内容 */
function PreviewFrame({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <AbsoluteFill style={{ backgroundColor: '#111' }}>
      {children}
      {/* 左上角资产 ID 标签 */}
      <div
        style={{
          position: 'absolute',
          top: 24,
          left: 32,
          background: 'rgba(0,0,0,0.6)',
          color: '#00D4FF',
          fontFamily: 'monospace',
          fontSize: 22,
          padding: '6px 14px',
          borderRadius: 6,
          letterSpacing: '0.05em',
          pointerEvents: 'none',
        }}
      >
        {id}
      </div>
    </AbsoluteFill>
  )
}

export function MotionPreviewComposition(_props: MotionPreviewProps) {
  return (
    <AbsoluteFill>
      <Series>

        {/* BG-001 · 渐变光晕背景 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="BG-001 · GradientBackground">
            <GradientBackground color1="#0a0a0a" color2="#1a1a1a" accent="#FFFFFF" />
            <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: '#ffffff22', fontSize: 36, fontFamily: 'monospace' }}>渐变光晕背景（循环）</p>
            </AbsoluteFill>
          </PreviewFrame>
        </Series.Sequence>

        {/* BG-002 · 粒子浮动 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="BG-002 · ParticleBackground">
            <AbsoluteFill style={{ backgroundColor: '#080808' }} />
            <ParticleBackground particleColor="#FFFFFF" count={120} />
          </PreviewFrame>
        </Series.Sequence>

        {/* BG-003 · 噪声颗粒 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="BG-003 · NoiseGrain">
            <AbsoluteFill style={{ background: '#111111' }} />
            <NoiseGrain intensity={0.4} opacity={0.9} />
            <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: '#ffffff55', fontSize: 36, fontFamily: '"Courier New", monospace' }}>胶片颗粒质感叠层</p>
            </AbsoluteFill>
          </PreviewFrame>
        </Series.Sequence>

        {/* ML-001 · Logo 极简入场 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="ML-001 · LogoRevealMinimal">
            <AbsoluteFill style={{ backgroundColor: '#000000' }} />
            <LogoRevealMinimal
              logoText="用图说"
              tagline="AI VIDEO STUDIO"
              color="#FFFFFF"
              accentColor="#FFFFFF"
              logoWidth={400}
            />
          </PreviewFrame>
        </Series.Sequence>

        {/* ML-003 · Logo 呼吸循环 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="ML-003 · LogoBreatheLoop">
            <AbsoluteFill style={{ backgroundColor: '#000000' }} />
            <LogoBreatheLoop logoText="用图说" color="#FFFFFF" accentColor="#FFFFFF" logoWidth={300} />
          </PreviewFrame>
        </Series.Sequence>

        {/* MT-001 · 逐字弹入 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="MT-001 · TitleCharBounce">
            <AbsoluteFill style={{ backgroundColor: '#000000' }} />
            <TitleCharBounce text="爆款视频来了" color="#FFFFFF" fontSize={110} />
          </PreviewFrame>
        </Series.Sequence>

        {/* MT-002 · 滑入擦除 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="MT-002 · TitleWipeSlide">
            <AbsoluteFill style={{ backgroundColor: '#000000' }} />
            <TitleWipeSlide text="高级感标题动效" color="#FFFFFF" maskColor="#000000" fontSize={96} direction="left" />
          </PreviewFrame>
        </Series.Sequence>

        {/* MT-003 · 数字计数器 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="MT-003 · Counter">
            <AbsoluteFill style={{ backgroundColor: '#000000' }} />
            <Counter to={10000000} prefix="" suffix="+" decimals={0} labelText="月活用户" fontSize={130} color="#FFFFFF" />
          </PreviewFrame>
        </Series.Sequence>

        {/* MT-005 · 打字机 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="MT-005 · Typewriter">
            <AbsoluteFill style={{ backgroundColor: '#000000' }} />
            <Typewriter
              text={"AI 正在生成你的视频...\n请稍候片刻"}
              charsPerFrame={1.5}
              color="#FFFFFF"
              fontSize={56}
            />
          </PreviewFrame>
        </Series.Sequence>

        {/* TR-001 · 闪光硬切 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="TR-001 · FlashCut">
            <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }}>
              <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <p style={{ color: '#333', fontSize: 36, fontFamily: 'monospace' }}>每15帧触发一次闪光</p>
              </AbsoluteFill>
            </AbsoluteFill>
            <FlashCut flashColor="#FFFFFF" beatFrame={0} holdFrames={2} decayFrames={8} />
            <FlashCut flashColor="#FFFFFF" beatFrame={15} holdFrames={2} decayFrames={8} />
            <FlashCut flashColor="#FFFFFF" beatFrame={30} holdFrames={2} decayFrames={8} />
            <FlashCut flashColor="#FFFFFF" beatFrame={45} holdFrames={2} decayFrames={8} />
            <FlashCut flashColor="#FFFFFF" beatFrame={60} holdFrames={2} decayFrames={8} />
            <FlashCut flashColor="#FFFFFF" beatFrame={75} holdFrames={2} decayFrames={8} />
          </PreviewFrame>
        </Series.Sequence>

        {/* TR-002 · 水平滑动 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="TR-002 · SlideHorizontal">
            <SlideHorizontal
              direction="left"
              durationFrames={30}
              outgoing={
                <AbsoluteFill style={{ backgroundColor: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <p style={{ color: '#666', fontSize: 52, fontFamily: 'monospace' }}>场景 A</p>
                </AbsoluteFill>
              }
              incoming={
                <AbsoluteFill style={{ backgroundColor: '#000000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <p style={{ color: '#FFFFFF', fontSize: 52, fontFamily: 'monospace' }}>场景 B</p>
                </AbsoluteFill>
              }
            />
          </PreviewFrame>
        </Series.Sequence>

        {/* TR-003 · 圆形扩张 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="TR-003 · CircleExpand">
            <AbsoluteFill style={{ backgroundColor: '#111111' }}>
              <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <p style={{ color: '#333', fontSize: 40 }}>旧场景</p>
              </AbsoluteFill>
            </AbsoluteFill>
            <CircleExpand color="#000000" originX={50} originY={50} durationFrames={20} mode="expand" />
          </PreviewFrame>
        </Series.Sequence>

        {/* MM-001 · Beat 闪烁点 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="MM-001 · BeatFlash">
            <AbsoluteFill style={{ backgroundColor: '#000000' }} />
            <BeatFlash beatFrames={[0, 15, 30, 45, 60, 75]} color="#FFFFFF" size={200} posX={50} posY={50} />
            <BeatFlash beatFrames={[7, 22, 37, 52, 67, 82]} color="#AAAAAA" size={120} posX={20} posY={30} />
            <BeatFlash beatFrames={[3, 18, 33, 48, 63, 78]} color="#555555" size={80} posX={80} posY={70} />
          </PreviewFrame>
        </Series.Sequence>

        {/* MM-002 · 镜头震动 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="MM-002 · CameraShake">
            <CameraShake intensity={25} durationFrames={12} triggerFrame={0}>
              <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }}>
                <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <TitleCharBounce text="冲击感" color="#FFFFFF" fontSize={120} />
                </AbsoluteFill>
              </AbsoluteFill>
            </CameraShake>
            <CameraShake intensity={20} durationFrames={10} triggerFrame={45}>
              <AbsoluteFill />
            </CameraShake>
          </PreviewFrame>
        </Series.Sequence>

        {/* BG-004 · 科技网格线 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="BG-004 · GridLines">
            <AbsoluteFill style={{ backgroundColor: '#080808' }} />
            <GridLines color="#FFFFFF" opacity={0.08} cols={16} rows={9} scrollSpeed={0.5} />
            <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: '#ffffff22', fontSize: 36, fontFamily: 'monospace' }}>网格叠层</p>
            </AbsoluteFill>
          </PreviewFrame>
        </Series.Sequence>

        {/* BG-005 · 波浪流动 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="BG-005 · WaveFlow">
            <AbsoluteFill style={{ backgroundColor: '#000000' }} />
            <WaveFlow colors={['#FFFFFF', '#888888', '#333333']} amplitude={80} frequency={2.5} speed={0.05} strokeWidth={1.5} />
          </PreviewFrame>
        </Series.Sequence>

        {/* ML-002 · Logo 故障 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="ML-002 · LogoGlitch">
            <AbsoluteFill style={{ backgroundColor: '#000000' }} />
            <LogoGlitch logoText="用图说" color="#FFFFFF" glitchColor1="#FFFFFF" glitchColor2="#AAAAAA" fontSize={130} intensity={16} glitchInterval={18} glitchDuration={4} />
          </PreviewFrame>
        </Series.Sequence>

        {/* MT-004 · 文字故障 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="MT-004 · TextGlitch">
            <AbsoluteFill style={{ backgroundColor: '#000000' }} />
            <TextGlitch text="SYSTEM ERROR" color="#FFFFFF" glitchColor="#AAAAAA" fontSize={90} glitchInterval={15} glitchDuration={5} scrambleRatio={0.35} />
          </PreviewFrame>
        </Series.Sequence>

        {/* MT-006 · 词组渐入 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="MT-006 · WordFadeIn">
            <AbsoluteFill style={{ backgroundColor: '#000000' }} />
            <WordFadeIn text="用 AI 创作 你的 爆款视频" color="#FFFFFF" fontSize={96} stagger={10} direction="up" />
          </PreviewFrame>
        </Series.Sequence>

        {/* TR-004 · 缩放模糊转场 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="TR-004 · ZoomBlur">
            <AbsoluteFill style={{ backgroundColor: '#111111' }}>
              <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <p style={{ color: '#333', fontSize: 36 }}>旧场景</p>
              </AbsoluteFill>
            </AbsoluteFill>
            <ZoomBlur mode="in" durationFrames={30} maxScale={1.5}>
              <AbsoluteFill style={{ backgroundColor: '#000000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <p style={{ color: '#FFFFFF', fontSize: 52, fontFamily: 'monospace' }}>新场景冲入</p>
              </AbsoluteFill>
            </ZoomBlur>
          </PreviewFrame>
        </Series.Sequence>

        {/* MM-003 · 扫描线 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="MM-003 · ScanLine">
            <AbsoluteFill style={{ backgroundColor: '#080808' }} />
            <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: '#ffffff22', fontSize: 36, fontFamily: 'monospace' }}>SCANNING...</p>
            </AbsoluteFill>
            <ScanLine color="#FFFFFF" speed={0.01} lineHeight={2} opacity={0.5} crtLines />
          </PreviewFrame>
        </Series.Sequence>

        {/* MM-004 · 聚光灯 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="MM-004 · Spotlight">
            <AbsoluteFill style={{ backgroundColor: '#111111' }} />
            <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: '#fff', fontSize: 64, fontFamily: 'monospace', fontWeight: 900 }}>主体高亮</p>
            </AbsoluteFill>
            <Spotlight radius={0.28} posX={50} posY={50} intensity={0.92} mode="breathe" amplitude={0.03} />
          </PreviewFrame>
        </Series.Sequence>

        {/* PT-001 · FadeUp 通用入场容器 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="PT-001 · FadeUp">
            <AbsoluteFill style={{ backgroundColor: '#000000' }} />
            {/* 背景文案：立即可见 */}
            <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: '#111', fontSize: 36, fontFamily: 'monospace', letterSpacing: '0.2em' }}>LAYER BEHIND</p>
            </AbsoluteFill>
            {/* 主标题：FadeUp 入场，14帧，16px 上移 */}
            <FadeUp delay={0} duration={14} offset={16}>
              <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0 }}>
                <p style={{ color: '#FFFFFF', fontSize: 80, fontFamily: 'system-ui', fontWeight: 700, margin: 0 }}>高级感入场</p>
              </AbsoluteFill>
            </FadeUp>
            {/* 副标题：延迟 12 帧 */}
            <FadeUp delay={12} duration={14} offset={16}>
              <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingTop: 120 }}>
                <p style={{ color: '#FFFFFF66', fontSize: 36, fontFamily: 'monospace', margin: 0, letterSpacing: '0.15em' }}>opacity + translateY · cubic ease-out</p>
              </AbsoluteFill>
            </FadeUp>
          </PreviewFrame>
        </Series.Sequence>

        {/* PT-002 · ScaleIn 缩放入场容器 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="PT-002 · ScaleIn">
            <AbsoluteFill style={{ backgroundColor: '#000000' }} />
            <ScaleIn delay={0} duration={14} fromScale={0.96}>
              <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{
                  border: '1px solid #FFFFFF22',
                  borderRadius: 16,
                  padding: '48px 80px',
                  textAlign: 'center',
                  background: '#FFFFFF08',
                }}>
                  <p style={{ color: '#FFFFFF', fontSize: 64, fontWeight: 700, fontFamily: 'system-ui', margin: 0 }}>卡片入场</p>
                  <p style={{ color: '#FFFFFF55', fontSize: 28, fontFamily: 'monospace', margin: '16px 0 0', letterSpacing: '0.1em' }}>scale 0.96 → 1 · cubic ease-out</p>
                </div>
              </AbsoluteFill>
            </ScaleIn>
          </PreviewFrame>
        </Series.Sequence>

        {/* BG-006 · 3D 浮动光球 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="BG-006 · FloatingOrbs3D">
            <FloatingOrbs3D count={12} bgColor="#020818" />
          </PreviewFrame>
        </Series.Sequence>

        {/* MT-010 · 动态标题逐词弹入 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="MT-010 · KineticTitle">
            <AbsoluteFill style={{ backgroundColor: '#0a0a0a' }} />
            <KineticTitle text="高级 动态 标题 弹入" highlightWords={['动态']} highlightColor="#FFD60A" color="#FFFFFF" fontSize={96} springStyle="smooth" />
          </PreviewFrame>
        </Series.Sequence>

        {/* TR-005 · 光晕叠层转场 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="TR-005 · LightLeakOverlay">
            <AbsoluteFill style={{ background: 'linear-gradient(135deg, #1a0533, #0f0f2e)' }} />
            <LightLeakOverlay seed={5} hueShift={220} opacity={0.9} />
          </PreviewFrame>
        </Series.Sequence>

        {/* DV-001 · 动态折线图 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="DV-001 · AnimatedLineChart">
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
          </PreviewFrame>
        </Series.Sequence>

        {/* DV-002 · 环形进度条 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="DV-002 · CircularProgress">
            <AbsoluteFill style={{ backgroundColor: '#080818' }} />
            <CircularProgress value={87} color="#60AFFF" size={320} sublabel="完成率" animationFrames={60} />
          </PreviewFrame>
        </Series.Sequence>

        {/* AV-001 · 音频频谱柱状图 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="AV-001 · AudioSpectrum">
            <AbsoluteFill style={{ backgroundColor: '#050510' }} />
            <AudioSpectrum color="#60AFFF" accentColor="#FF3CAC" mirror numberOfSamples={64} />
          </PreviewFrame>
        </Series.Sequence>

        {/* AV-002 · 音频波形曲线 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="AV-002 · AudioWaveformLine">
            <AbsoluteFill style={{ backgroundColor: '#050510' }} />
            <AudioWaveformLine color="#60AFFF" glowEffect fillBelow amplitude={0.4} />
          </PreviewFrame>
        </Series.Sequence>

        {/* AV-003 · 音频响应背景 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="AV-003 · AudioReactiveBg">
            <AudioReactiveBg src="" bgColor="#050510" color="#3A10E5" accentColor="#FF3CAC" baseGlow={0.4} />
          </PreviewFrame>
        </Series.Sequence>

        {/* PK-001 · 品牌开场套件 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="PK-001 · BrandIntro">
            <BrandIntro logoText="BRAND" tagline="Your Slogan Here" color="#FFFFFF" accentColor="#00D4FF" bgColor1="#0f0f2e" bgColor2="#1a0533" />
          </PreviewFrame>
        </Series.Sequence>

        {/* PK-002 · 社交结尾套件 */}
        <Series.Sequence durationInFrames={SEGMENT} layout="none">
          <PreviewFrame id="PK-002 · SocialOutro">
            <SocialOutro logoText="BRAND" ctaText="关注我们" handle="@yourbrand" showQR color="#FFFFFF" accentColor="#00D4FF" bgColor="#0a0a1a" />
          </PreviewFrame>
        </Series.Sequence>

      </Series>
    </AbsoluteFill>
  )
}
