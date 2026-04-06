/**
 * Motion Library — Remotion 组件统一导出
 *
 * 导入方式：
 *   import { GradientBackground, TitleCharBounce } from '@/lib/remotion/motion'
 *
 * 组件与资产 ID 对应关系：
 *   GradientBackground  ← BG-001-GRADIENT-FLOW-STD
 *   ParticleBackground  ← BG-002-PARTICLE-FLOAT-DARK
 *   NoiseGrain          ← BG-003-NOISE-GRAIN-OVERLAY
 *   GridLines           ← BG-004-GRID-LINES-TECH
 *   WaveFlow            ← BG-005-WAVE-FLOW-AUDIO
 *   LogoRevealMinimal   ← ML-001-LOGO-REVEAL-MINIMAL
 *   LogoGlitch          ← ML-002-LOGO-GLITCH-SIGNAL
 *   LogoBreatheLoop     ← ML-003-LOGO-BREATHE-LOOP
 *   TitleCharBounce     ← MT-001-TITLE-CHAR-BOUNCE
 *   TitleWipeSlide      ← MT-002-TITLE-WIPE-SLIDE
 *   Counter             ← MT-003-NUM-COUNTER-ROLL
 *   TextGlitch          ← MT-004-TEXT-GLITCH-DIGITAL
 *   Typewriter          ← MT-005-TEXT-TYPEWRITER
 *   WordFadeIn          ← MT-006-WORD-FADE-IN
 *   FlipReveal          ← MT-007-TEXT-FLIP-3D
 *   ZoomPunch           ← MT-008-TEXT-ZOOM-PUNCH
 *   SplitReveal         ← MT-009-TEXT-SPLIT-REVEAL
 *   FlashCut            ← TR-001-CUT-FLASH-BEAT
 *   MultiFlashCut       ← TR-001-CUT-FLASH-BEAT (multi-beat variant)
 *   SlideHorizontal     ← TR-002-TRANS-SLIDE-HORIZONTAL
 *   CircleExpand        ← TR-003-TRANS-CIRCLE-EXPAND
 *   ZoomBlur            ← TR-004-TRANS-ZOOM-BLUR
 *   BeatFlash           ← MM-001-MICRO-BEAT-FLASH-DOT
 *   CameraShake         ← MM-002-MICRO-SHAKE-CAM
 *   ScanLine            ← MM-003-MICRO-SCAN-LINE
 *   Spotlight           ← MM-004-MICRO-SPOTLIGHT
 *   MorphBlob           ← MM-005-MORPH-BLOB
 *   SpeedLines          ← MM-006-SPEED-LINES
 *   FloatingOrbs3D      ← BG-006-FLOATING-ORBS-3D
 *   AudioSpectrum       ← AV-001-AUDIO-SPECTRUM-BAR
 *   AudioWaveformLine   ← AV-002-AUDIO-WAVEFORM-LINE
 *   AudioReactiveBg     ← AV-003-AUDIO-REACTIVE-BG
 *   LightLeakOverlay    ← TR-005-LIGHT-LEAK-OVERLAY
 *   KineticTitle        ← MT-010-KINETIC-TITLE
 *   AnimatedLineChart   ← DV-001-ANIMATED-LINE-CHART
 *   CircularProgress    ← DV-002-CIRCULAR-PROGRESS
 *   PriceChange         ← DV-005-PRICE-CHANGE-STD
 *   CandlestickChart    ← DV-003-CANDLESTICK-CHART-STD
 *   LowerThird          ← OV-001-LOWER-THIRD-STD
 *   MotionLayer         ← UTIL-001-MOTION-LAYER
 *   MinimalIntro        ← PK-003-MINIMAL-TITLE-INTRO
 *   TechGridIntro       ← PK-004-TECH-GRID-INTRO
 *   MinimalOutro        ← PK-005-MINIMAL-FADEOUT-OUTRO
 */

// M07 Background
export { GradientBackground } from './GradientBackground'
export { ParticleBackground } from './ParticleBackground'
export { NoiseGrain } from './NoiseGrain'
export { GridLines } from './GridLines'
export { WaveFlow } from './WaveFlow'
export { FloatingOrbs3D } from './FloatingOrbs3D'

// M01 Logo
export { LogoRevealMinimal } from './LogoRevealMinimal'
export { LogoGlitch } from './LogoGlitch'
export { LogoBreatheLoop } from './LogoBreatheLoop'

// M02 Text
export { KineticTitle } from './KineticTitle'
export { TitleCharBounce } from './TitleCharBounce'
export { TitleWipeSlide } from './TitleWipeSlide'
export { Counter } from './Counter'
export { TextGlitch } from './TextGlitch'
export { Typewriter } from './Typewriter'
export { WordFadeIn } from './WordFadeIn'
export { FlipReveal } from './FlipReveal'
export { ZoomPunch } from './ZoomPunch'
export { SplitReveal } from './SplitReveal'

// M03 Transition
export { LightLeakOverlay } from './LightLeakOverlay'
export { FlashCut, MultiFlashCut } from './FlashCut'
export { SlideHorizontal } from './SlideHorizontal'
export { CircleExpand } from './CircleExpand'
export { ZoomBlur } from './ZoomBlur'

// M06 DataViz
export { AnimatedLineChart } from './AnimatedLineChart'
export { CircularProgress } from './CircularProgress'
export { PriceChange } from './PriceChange'
export { CandlestickChart } from './CandlestickChart'
export type { CandleData } from './CandlestickChart'

// M11 AudioViz
export { AudioSpectrum } from './AudioSpectrum'
export { AudioWaveformLine } from './AudioWaveformLine'
export { AudioReactiveBg } from './AudioReactiveBg'

// M09 MicroMotion
export { BeatFlash } from './BeatFlash'
export { CameraShake } from './CameraShake'
export { ScanLine } from './ScanLine'
export { Spotlight } from './Spotlight'
export { MorphBlob } from './MorphBlob'
export { SpeedLines } from './SpeedLines'

// M10 Package — 场景套件
export { BrandIntro } from './BrandIntro'
export { SocialOutro } from './SocialOutro'
export { MinimalIntro } from './MinimalIntro'
export { TechGridIntro } from './TechGridIntro'
export { MinimalOutro } from './MinimalOutro'

// PT Pattern — 通用入场容器
export { FadeUp } from './FadeUp'
export { ScaleIn } from './ScaleIn'

// M08 Overlay
export { LowerThird } from './LowerThird'

// Utility — 布局工具
export { MotionLayer } from './MotionLayer'

// Tokens — 动效设计常量
export * from './tokens'
