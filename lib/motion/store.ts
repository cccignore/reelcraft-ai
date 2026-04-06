/**
 * Motion Library Asset Store
 *
 * 职责：管理动效资产的注册、检索、过滤。
 * 存储方式：内存注册表（Phase 1 MVP）。
 *          Phase 2 可迁移至 .data/motion-assets/*.json，
 *          与 lib/studio/store.ts 保持一致的文件存储模式。
 *
 * 消费方：
 *   - /api/studio/motion-assets（待实现）
 *   - Studio 资产选择面板
 *   - AI Prompt 生成（按场景/风格筛选后拼入 Gemini prompt）
 */

import type {
  MotionAsset,
  MotionAssetSummary,
  MotionKit,
  MotionModule,
  MotionPriority,
  MotionScene,
  MotionStyle,
  MotionComplexity,
} from './types'

// ─── 资产注册表（P0 + P1 + Package，共 16 个）──────────────────────────────

const REGISTERED_ASSETS: MotionAsset[] = [
  {
    id: 'ML-001-LOGO-REVEAL-MINIMAL',
    name: 'Logo 标准入场-极简版',
    description: 'Logo with spring animation reveal, optional tagline fade-in',
    module: 'M01_Logo',
    version: '1.0.0',
    tags: {
      style: ['minimal', 'premium', 'branded'],
      mood: ['restrained', 'fluid'],
      tempo: 'mid',
      durationClass: 'short',
      durationSeconds: 1.5,
      scene: ['brand', 'product', 'launch', 'web'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P0',
      reuseRate: 'very_high',
      aspectRatio: ['16:9', '9:16', '1:1', '4:5'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['logoSrc', 'logoText', 'tagline', 'color', 'accentColor', 'logoWidth', 'speed'],
      defaults: {
        logoText: 'BRAND',
        color: '#FFFFFF',
        accentColor: '#00D4FF',
        logoWidth: 320,
        speed: 1.0,
        showTagline: true,
      },
      descriptions: {
        logoSrc: 'Logo 图片路径（/public 相对路径）',
        logoText: '无图片时的文字降级方案',
        tagline: '品牌 Slogan，显示在 Logo 下方',
        color: '主色调，影响文字和光效',
        accentColor: '强调色，用于扫光和分割线',
        logoWidth: 'Logo 渲染宽度（px，基于 1920 宽）',
        speed: '播放速度倍率，1.0=标准，0.5=慢，2.0=快',
      },
    },
    formats: [
      {
        type: 'remotion_component',
        path: 'lib/remotion/motion/LogoRevealMinimal',
        componentName: 'LogoRevealMinimal',
      },
    ],
    preview: {
      gif: '/motion-previews/ML-001_preview.gif',
      mp4: '/motion-previews/ML-001_preview.mp4',
      thumbnail: '/motion-previews/ML-001_thumb.jpg',
    },
    dod: {
      fps: 30,
      maxRenderMsPerFrame: 40,
      maxExportMb: 5,
      mobilePreviewOk: true,
      hasPreviewGif: false, // 待制作
      hasParamDocs: true,
      visualQcPassed: false, // 待 QC
    },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'MT-001-TITLE-CHAR-BOUNCE',
    name: '主标题逐字弹入',
    description: 'Character-by-character spring bounce-in title animation',
    module: 'M02_Text',
    version: '1.0.0',
    tags: {
      style: ['energetic', 'branded'],
      mood: ['excited', 'fluid'],
      tempo: 'fast',
      durationClass: 'short',
      durationSeconds: 0.8,
      scene: ['social', 'campaign', 'product'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P0',
      reuseRate: 'very_high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['text', 'color', 'fontSize', 'fontFamily', 'fontWeight', 'staggerFrames', 'damping', 'align', 'speed'],
      defaults: {
        color: '#FFFFFF',
        fontSize: 96,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontWeight: 700,
        staggerFrames: 4,
        damping: 18,
        align: 'center',
        speed: 1.0,
      },
      descriptions: {
        text: '标题文字内容',
        staggerFrames: '每字出现间隔帧数，越小越快',
        damping: '弹性阻尼，越小越弹（建议 12–25）',
      },
    },
    formats: [
      {
        type: 'remotion_component',
        path: 'lib/remotion/motion/TitleCharBounce',
        componentName: 'TitleCharBounce',
      },
    ],
    preview: {
      gif: '/motion-previews/MT-001_preview.gif',
      mp4: '/motion-previews/MT-001_preview.mp4',
      thumbnail: '/motion-previews/MT-001_thumb.jpg',
    },
    dod: {
      fps: 30,
      maxRenderMsPerFrame: 50,
      maxExportMb: 3,
      mobilePreviewOk: true,
      hasPreviewGif: false,
      hasParamDocs: true,
      visualQcPassed: false,
    },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'MT-002-TITLE-WIPE-SLIDE',
    name: '主标题滑入擦除-高级版',
    description: 'Mask wipe reveal for titles — premium and restrained',
    module: 'M02_Text',
    version: '1.0.0',
    tags: {
      style: ['minimal', 'premium'],
      mood: ['restrained', 'fluid'],
      tempo: 'mid',
      durationClass: 'short',
      durationSeconds: 1.2,
      scene: ['brand', 'launch', 'product'],
      method: ['remotion'],
      complexity: 'L2',
      priority: 'P0',
      reuseRate: 'very_high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['text', 'color', 'maskColor', 'fontSize', 'fontWeight', 'direction', 'durationFrames', 'align', 'speed'],
      defaults: {
        color: '#FFFFFF',
        maskColor: '#000000',
        fontSize: 88,
        fontWeight: 700,
        direction: 'left',
        durationFrames: 36,
        align: 'center',
        speed: 1.0,
      },
      descriptions: {
        maskColor: '遮罩颜色，通常与视频背景色保持一致',
        direction: '擦除方向：left / right / up',
        durationFrames: '动效持续帧数，30fps下36帧≈1.2秒',
      },
    },
    formats: [
      {
        type: 'remotion_component',
        path: 'lib/remotion/motion/TitleWipeSlide',
        componentName: 'TitleWipeSlide',
      },
    ],
    preview: {
      gif: '/motion-previews/MT-002_preview.gif',
      mp4: '/motion-previews/MT-002_preview.mp4',
      thumbnail: '/motion-previews/MT-002_thumb.jpg',
    },
    dod: {
      fps: 30,
      maxRenderMsPerFrame: 30,
      maxExportMb: 3,
      mobilePreviewOk: true,
      hasPreviewGif: false,
      hasParamDocs: true,
      visualQcPassed: false,
    },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'BG-001-GRADIENT-FLOW-STD',
    name: '渐变光晕流动-标准循环',
    description: 'Animated dual-color gradient background with drifting glow',
    module: 'M07_Background',
    version: '1.0.0',
    tags: {
      style: ['minimal', 'premium'],
      mood: ['immersive', 'fluid'],
      tempo: 'very-slow',
      durationClass: 'pack',
      durationSeconds: null,
      scene: ['brand', 'product', 'social', 'launch', 'web'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P0',
      reuseRate: 'very_high',
      aspectRatio: ['16:9', '9:16', '1:1', '4:5'],
      isLoop: true,
      needsAlpha: false,
    },
    params: {
      keys: ['color1', 'color2', 'accent', 'angle', 'speed', 'opacity'],
      defaults: {
        color1: '#0f0f2e',
        color2: '#1a0533',
        accent: '#00D4FF',
        angle: 135,
        speed: 1.0,
        opacity: 1,
      },
      descriptions: {
        color1: '渐变起始色（深色调）',
        color2: '渐变结束色（深色调）',
        accent: '漂移光晕颜色，通常为品牌主色',
        angle: '渐变角度（度），默认135斜向',
        speed: '光晕漂移速度倍率',
      },
    },
    formats: [
      {
        type: 'remotion_component',
        path: 'lib/remotion/motion/GradientBackground',
        componentName: 'GradientBackground',
      },
    ],
    preview: {
      gif: '/motion-previews/BG-001_preview.gif',
      mp4: '/motion-previews/BG-001_preview.mp4',
      thumbnail: '/motion-previews/BG-001_thumb.jpg',
    },
    dod: {
      fps: 30,
      maxRenderMsPerFrame: 20,
      maxExportMb: 15,
      mobilePreviewOk: true,
      hasPreviewGif: false,
      hasParamDocs: true,
      visualQcPassed: false,
    },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'BG-002-PARTICLE-FLOAT-DARK',
    name: '粒子浮动-深色科技',
    description: 'Deterministic floating particles on dark background, SVG-based',
    module: 'M07_Background',
    version: '1.0.0',
    tags: {
      style: ['tech', 'futuristic'],
      mood: ['immersive', 'rational'],
      tempo: 'very-slow',
      durationClass: 'pack',
      durationSeconds: null,
      scene: ['product', 'launch', 'brand'],
      method: ['remotion'],
      complexity: 'L2',
      priority: 'P0',
      reuseRate: 'very_high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: true,
      needsAlpha: true,
    },
    params: {
      keys: ['particleColor', 'count', 'maxSize', 'bgColor', 'speed', 'opacity'],
      defaults: {
        particleColor: '#00D4FF',
        count: 80,
        maxSize: 3,
        bgColor: 'transparent',
        speed: 1.0,
        opacity: 1,
      },
      descriptions: {
        particleColor: '粒子颜色，建议为品牌主色',
        count: '粒子数量（40–200），影响密度',
        maxSize: '最大粒子半径（px，基于1920宽）',
        bgColor: '背景底色，transparent=叠层使用',
      },
    },
    formats: [
      {
        type: 'remotion_component',
        path: 'lib/remotion/motion/ParticleBackground',
        componentName: 'ParticleBackground',
      },
    ],
    preview: {
      gif: '/motion-previews/BG-002_preview.gif',
      mp4: '/motion-previews/BG-002_preview.mp4',
      thumbnail: '/motion-previews/BG-002_thumb.jpg',
    },
    dod: {
      fps: 30,
      maxRenderMsPerFrame: 60,
      maxExportMb: 20,
      mobilePreviewOk: true,
      hasPreviewGif: false,
      hasParamDocs: true,
      visualQcPassed: false,
    },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'TR-001-CUT-FLASH-BEAT',
    name: '闪光硬切-Beat 转场',
    description: 'Single-frame flash overlay for beat-sync transitions',
    module: 'M03_Transition',
    version: '1.0.0',
    tags: {
      style: ['energetic'],
      mood: ['impact', 'excited'],
      tempo: 'micro',
      durationClass: 'micro',
      durationSeconds: 0.2,
      scene: ['social', 'campaign'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P0',
      reuseRate: 'very_high',
      aspectRatio: ['16:9', '9:16', '1:1', '4:5'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['flashColor', 'holdFrames', 'decayFrames', 'beatFrame', 'intensity'],
      defaults: {
        flashColor: '#FFFFFF',
        holdFrames: 2,
        decayFrames: 8,
        beatFrame: 0,
        intensity: 1.0,
      },
      descriptions: {
        flashColor: '闪光颜色，白/黑/品牌色均可',
        holdFrames: '全亮保持帧数（默认2帧≈66ms）',
        decayFrames: '衰减帧数，越大消退越慢',
        beatFrame: '触发帧位置（相对于当前序列起点）',
        intensity: '闪光强度 0–1',
      },
    },
    formats: [
      {
        type: 'remotion_component',
        path: 'lib/remotion/motion/FlashCut',
        componentName: 'FlashCut',
      },
    ],
    preview: {
      gif: '/motion-previews/TR-001_preview.gif',
      mp4: '/motion-previews/TR-001_preview.mp4',
      thumbnail: '/motion-previews/TR-001_thumb.jpg',
    },
    dod: {
      fps: 30,
      maxRenderMsPerFrame: 10,
      maxExportMb: 1,
      mobilePreviewOk: true,
      hasPreviewGif: false,
      hasParamDocs: true,
      visualQcPassed: false,
    },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  // ─── P1 资产 ────────────────────────────────────────────────────────────────

  {
    id: 'ML-003-LOGO-BREATHE-LOOP',
    name: 'Logo 呼吸循环-待机版',
    description: 'Seamlessly looping logo with breathing scale and glow pulse',
    module: 'M01_Logo',
    version: '1.0.0',
    tags: {
      style: ['minimal', 'branded'],
      mood: ['restrained', 'immersive'],
      tempo: 'very-slow',
      durationClass: 'pack',
      durationSeconds: null,
      scene: ['web', 'splash', 'brand'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: true,
      needsAlpha: true,
    },
    params: {
      keys: ['logoSrc', 'logoText', 'color', 'accentColor', 'logoWidth', 'breatheScale', 'breathePeriod', 'glowIntensity', 'speed'],
      defaults: { logoText: 'BRAND', color: '#FFFFFF', accentColor: '#00D4FF', logoWidth: 280, breatheScale: 0.04, breathePeriod: 90, glowIntensity: 0.3, speed: 1.0 },
      descriptions: { breatheScale: '呼吸幅度（±比例），默认0.04即±4%', breathePeriod: '呼吸周期帧数，90帧@30fps=3秒' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/LogoBreatheLoop', componentName: 'LogoBreatheLoop' }],
    preview: { gif: '/motion-previews/ML-003_preview.gif', mp4: '/motion-previews/ML-003_preview.mp4', thumbnail: '/motion-previews/ML-003_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 20, maxExportMb: 10, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'MT-003-NUM-COUNTER-ROLL',
    name: '数字计数器-增长动效',
    description: 'Animated number counter with easing, prefix/suffix and thousand separators',
    module: 'M02_Text',
    version: '1.0.0',
    tags: {
      style: ['tech', 'professional'],
      mood: ['rational', 'excited'],
      tempo: 'mid',
      durationClass: 'mid',
      durationSeconds: 2,
      scene: ['data', 'product', 'campaign'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['to', 'from', 'durationFrames', 'decimals', 'prefix', 'suffix', 'separator', 'color', 'fontSize', 'labelText', 'labelPosition', 'easing'],
      defaults: { from: 0, durationFrames: 60, decimals: 0, prefix: '', suffix: '', separator: ',', color: '#FFFFFF', fontSize: 120, labelPosition: 'below', easing: 'ease-out' },
      descriptions: { to: '目标数值（必填）', separator: '千位分隔符，传空字符串禁用', easing: 'linear/ease-out/ease-in-out' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/Counter', componentName: 'Counter' }],
    preview: { gif: '/motion-previews/MT-003_preview.gif', mp4: '/motion-previews/MT-003_preview.mp4', thumbnail: '/motion-previews/MT-003_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 20, maxExportMb: 2, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'MT-005-TEXT-TYPEWRITER',
    name: '打字机效果-Typewriter',
    description: 'Character-by-character typewriter with blinking cursor, supports multiline and Chinese',
    module: 'M02_Text',
    version: '1.0.0',
    tags: {
      style: ['tech', 'organic'],
      mood: ['rational', 'fluid'],
      tempo: 'mid',
      durationClass: 'mid',
      durationSeconds: null,
      scene: ['product', 'tutorial', 'social'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['text', 'charsPerFrame', 'cursor', 'cursorBlink', 'color', 'fontSize', 'fontFamily', 'startDelay', 'showAfterDone'],
      defaults: { charsPerFrame: 1, cursor: '|', cursorBlink: 18, color: '#FFFFFF', fontSize: 52, fontFamily: '"SF Mono", "Fira Code", monospace', startDelay: 0, showAfterDone: 60 },
      descriptions: { charsPerFrame: '每帧打出字符数，越大越快', startDelay: '开始打字前的延迟帧数', showAfterDone: '打完后光标保留帧数' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/Typewriter', componentName: 'Typewriter' }],
    preview: { gif: '/motion-previews/MT-005_preview.gif', mp4: '/motion-previews/MT-005_preview.mp4', thumbnail: '/motion-previews/MT-005_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 20, maxExportMb: 2, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'TR-002-TRANS-SLIDE-HORIZONTAL',
    name: '滑动推移-水平转场',
    description: 'Smooth horizontal push transition between two scenes',
    module: 'M03_Transition',
    version: '1.0.0',
    tags: {
      style: ['minimal', 'professional'],
      mood: ['fluid', 'restrained'],
      tempo: 'fast',
      durationClass: 'short',
      durationSeconds: 0.5,
      scene: ['product', 'tutorial', 'web'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: false,
      needsAlpha: false,
    },
    params: {
      keys: ['direction', 'durationFrames', 'easing'],
      defaults: { direction: 'left', durationFrames: 15, easing: 'ease-in-out' },
      descriptions: { direction: 'left/right：incoming 内容从哪侧进入' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/SlideHorizontal', componentName: 'SlideHorizontal' }],
    preview: { gif: '/motion-previews/TR-002_preview.gif', mp4: '/motion-previews/TR-002_preview.mp4', thumbnail: '/motion-previews/TR-002_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 20, maxExportMb: 2, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'TR-003-TRANS-CIRCLE-EXPAND',
    name: '圆形扩张-形状转场',
    description: 'Brand-color circle expands from a point to cover the screen',
    module: 'M03_Transition',
    version: '1.0.0',
    tags: {
      style: ['branded', 'energetic'],
      mood: ['impact', 'fluid'],
      tempo: 'fast',
      durationClass: 'short',
      durationSeconds: 0.4,
      scene: ['brand', 'campaign', 'social'],
      method: ['remotion'],
      complexity: 'L2',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: false,
      needsAlpha: false,
    },
    params: {
      keys: ['color', 'originX', 'originY', 'durationFrames', 'mode'],
      defaults: { color: '#00D4FF', originX: 50, originY: 50, durationFrames: 12, mode: 'expand' },
      descriptions: { originX: '圆心X坐标（0-100%）', originY: '圆心Y坐标（0-100%）', mode: 'expand=圆形遮入 / collapse=圆形退出' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/CircleExpand', componentName: 'CircleExpand' }],
    preview: { gif: '/motion-previews/TR-003_preview.gif', mp4: '/motion-previews/TR-003_preview.mp4', thumbnail: '/motion-previews/TR-003_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 25, maxExportMb: 2, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'BG-003-NOISE-GRAIN-OVERLAY',
    name: '噪声颗粒叠层-胶片质感',
    description: 'SVG feTurbulence film grain overlay, frame-varying seed for animation',
    module: 'M07_Background',
    version: '1.0.0',
    tags: {
      style: ['artistic', 'organic'],
      mood: ['immersive', 'gentle'],
      tempo: 'very-slow',
      durationClass: 'pack',
      durationSeconds: null,
      scene: ['brand', 'social', 'campaign'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1', '4:5'],
      isLoop: true,
      needsAlpha: true,
    },
    params: {
      keys: ['intensity', 'grainSize', 'monochrome', 'blendMode', 'speed', 'opacity'],
      defaults: { intensity: 0.12, grainSize: 0.65, monochrome: true, blendMode: 'overlay', speed: 1.0, opacity: 1 },
      descriptions: { intensity: '颗粒强度 0-1，建议叠用时设为 0.08-0.2', blendMode: 'CSS mix-blend-mode，overlay/multiply/screen', grainSize: 'turbulence频率，越大颗粒越细' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/NoiseGrain', componentName: 'NoiseGrain' }],
    preview: { gif: '/motion-previews/BG-003_preview.gif', mp4: '/motion-previews/BG-003_preview.mp4', thumbnail: '/motion-previews/BG-003_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 30, maxExportMb: 5, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'MM-001-MICRO-BEAT-FLASH-DOT',
    name: 'Beat 闪烁点-节奏点缀',
    description: 'Radial glow flash dot synced to beat frames, expands and fades',
    module: 'M09_MicroMotion',
    version: '1.0.0',
    tags: {
      style: ['energetic', 'branded'],
      mood: ['impact', 'excited'],
      tempo: 'micro',
      durationClass: 'micro',
      durationSeconds: 0.2,
      scene: ['social', 'campaign'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1', '4:5'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['beatFrames', 'color', 'size', 'posX', 'posY', 'holdFrames', 'decayFrames', 'intensity'],
      defaults: { color: '#FFFFFF', size: 120, posX: 50, posY: 50, holdFrames: 1, decayFrames: 6, intensity: 0.9 },
      descriptions: { beatFrames: '触发帧数组，如 [30, 60, 90]', size: '光点最大直径（px，基于1920）', posX: '圆心X位置（0-100%）' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/BeatFlash', componentName: 'BeatFlash' }],
    preview: { gif: '/motion-previews/MM-001_preview.gif', mp4: '/motion-previews/MM-001_preview.mp4', thumbnail: '/motion-previews/MM-001_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 10, maxExportMb: 1, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'MM-002-MICRO-SHAKE-CAM',
    name: '镜头震动-CameraShake',
    description: 'Wrapper component that applies deterministic camera shake on trigger frame',
    module: 'M09_MicroMotion',
    version: '1.0.0',
    tags: {
      style: ['energetic'],
      mood: ['impact', 'tension'],
      tempo: 'micro',
      durationClass: 'micro',
      durationSeconds: 0.3,
      scene: ['social', 'campaign', 'launch'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1', '4:5'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['intensity', 'durationFrames', 'triggerFrame', 'direction', 'decay'],
      defaults: { intensity: 18, durationFrames: 10, triggerFrame: 0, direction: 'both', decay: 'exponential' },
      descriptions: { intensity: '震动幅度（px）', direction: 'both/horizontal/vertical', decay: 'exponential=快速衰减 / linear=匀速衰减' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/CameraShake', componentName: 'CameraShake' }],
    preview: { gif: '/motion-previews/MM-002_preview.gif', mp4: '/motion-previews/MM-002_preview.mp4', thumbnail: '/motion-previews/MM-002_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 10, maxExportMb: 1, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  // ─── Phase 2 新增资产 ───────────────────────────────────────────────────────

  {
    id: 'BG-004-GRID-LINES-TECH',
    name: '科技网格线背景',
    description: 'Scrolling grid overlay for tech/data aesthetics, layered over GradientBackground',
    module: 'M07_Background',
    version: '1.0.0',
    tags: {
      style: ['tech', 'minimal'],
      mood: ['rational', 'immersive'],
      tempo: 'slow',
      durationClass: 'pack',
      durationSeconds: null,
      scene: ['product', 'data', 'brand', 'web'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: true,
      needsAlpha: true,
    },
    params: {
      keys: ['color', 'opacity', 'cols', 'rows', 'scrollSpeed', 'strokeWidth'],
      defaults: { color: '#00D4FF', opacity: 0.12, cols: 16, rows: 9, scrollSpeed: 0.5, strokeWidth: 1 },
      descriptions: { scrollSpeed: '每帧滚动px，0=静止', cols: '竖线数量', rows: '横线数量' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/GridLines', componentName: 'GridLines' }],
    preview: { gif: '/motion-previews/BG-004_preview.gif', mp4: '/motion-previews/BG-004_preview.mp4', thumbnail: '/motion-previews/BG-004_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 8, maxExportMb: 1, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'BG-005-WAVE-FLOW-AUDIO',
    name: '流动波浪背景',
    description: 'Multi-layer sine wave animation for audio/music/tech scenes',
    module: 'M07_Background',
    version: '1.0.0',
    tags: {
      style: ['tech', 'energetic'],
      mood: ['excited', 'immersive'],
      tempo: 'mid',
      durationClass: 'pack',
      durationSeconds: null,
      scene: ['social', 'product', 'brand'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: true,
      needsAlpha: true,
    },
    params: {
      keys: ['colors', 'amplitude', 'frequency', 'speed', 'strokeWidth', 'opacity'],
      defaults: { colors: '#00D4FF,#3366FF,#7B2FFF', amplitude: 60, frequency: 2, speed: 0.04, strokeWidth: 2, opacity: 0.6 },
      descriptions: { frequency: '水平方向波峰数量', speed: '每帧相位移动量', amplitude: '波浪振幅px' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/WaveFlow', componentName: 'WaveFlow' }],
    preview: { gif: '/motion-previews/BG-005_preview.gif', mp4: '/motion-previews/BG-005_preview.mp4', thumbnail: '/motion-previews/BG-005_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 10, maxExportMb: 1, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'ML-002-LOGO-GLITCH-SIGNAL',
    name: 'Logo 信号故障入场',
    description: 'Logo with RGB chromatic aberration and horizontal slice displacement on beat',
    module: 'M01_Logo',
    version: '1.0.0',
    tags: {
      style: ['energetic', 'experimental', 'tech'],
      mood: ['excited', 'tension'],
      tempo: 'fast',
      durationClass: 'short',
      durationSeconds: 3,
      scene: ['social', 'campaign', 'brand'],
      method: ['remotion'],
      complexity: 'L2',
      priority: 'P1',
      reuseRate: 'mid',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['logoText', 'color', 'glitchColor1', 'glitchColor2', 'fontSize', 'intensity', 'glitchInterval', 'glitchDuration'],
      defaults: { logoText: 'BRAND', color: '#FFFFFF', glitchColor1: '#FF003C', glitchColor2: '#00FFF0', fontSize: 120, intensity: 12, glitchInterval: 20, glitchDuration: 5 },
      descriptions: { intensity: '色差偏移幅度px', glitchInterval: '每N帧触发一次故障', glitchDuration: '每次故障持续帧数' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/LogoGlitch', componentName: 'LogoGlitch' }],
    preview: { gif: '/motion-previews/ML-002_preview.gif', mp4: '/motion-previews/ML-002_preview.mp4', thumbnail: '/motion-previews/ML-002_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 15, maxExportMb: 2, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'MT-004-TEXT-GLITCH-DIGITAL',
    name: '文字数字故障效果',
    description: 'Text with random character scrambling and RGB offset, hacker/terminal aesthetic',
    module: 'M02_Text',
    version: '1.0.0',
    tags: {
      style: ['tech', 'experimental', 'energetic'],
      mood: ['tension', 'excited'],
      tempo: 'fast',
      durationClass: 'short',
      durationSeconds: 3,
      scene: ['social', 'campaign', 'brand'],
      method: ['remotion'],
      complexity: 'L2',
      priority: 'P1',
      reuseRate: 'mid',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['text', 'color', 'glitchColor', 'fontSize', 'glitchInterval', 'glitchDuration', 'scrambleRatio'],
      defaults: { color: '#00D4FF', glitchColor: '#FF003C', fontSize: 80, glitchInterval: 18, glitchDuration: 4, scrambleRatio: 0.3 },
      descriptions: { scrambleRatio: '乱码替换比例0~1', glitchInterval: '每N帧触发一次', glitchDuration: '每次持续帧数' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/TextGlitch', componentName: 'TextGlitch' }],
    preview: { gif: '/motion-previews/MT-004_preview.gif', mp4: '/motion-previews/MT-004_preview.mp4', thumbnail: '/motion-previews/MT-004_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 12, maxExportMb: 2, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'MT-006-WORD-FADE-IN',
    name: '词组依次渐入',
    description: 'Words appear sequentially with fade + directional offset, speech/keynote style',
    module: 'M02_Text',
    version: '1.0.0',
    tags: {
      style: ['minimal', 'professional', 'branded'],
      mood: ['restrained', 'rational'],
      tempo: 'slow',
      durationClass: 'mid',
      durationSeconds: 2,
      scene: ['brand', 'product', 'web', 'social'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['text', 'color', 'fontSize', 'wordDuration', 'stagger', 'direction', 'offset', 'align', 'fontWeight'],
      defaults: { color: '#FFFFFF', fontSize: 72, wordDuration: 12, stagger: 8, direction: 'up', offset: 30, align: 'center', fontWeight: 700 },
      descriptions: { stagger: '词间隔帧数', direction: 'up/down/none', offset: '入场位移px' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/WordFadeIn', componentName: 'WordFadeIn' }],
    preview: { gif: '/motion-previews/MT-006_preview.gif', mp4: '/motion-previews/MT-006_preview.mp4', thumbnail: '/motion-previews/MT-006_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 8, maxExportMb: 1, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'TR-004-TRANS-ZOOM-BLUR',
    name: '缩放模糊转场',
    description: 'Zoom-in/out transition with scale + opacity easing, high-impact scene cut',
    module: 'M03_Transition',
    version: '1.0.0',
    tags: {
      style: ['energetic', 'premium'],
      mood: ['excited', 'immersive'],
      tempo: 'fast',
      durationClass: 'micro',
      durationSeconds: 0.7,
      scene: ['social', 'campaign', 'product'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: false,
      needsAlpha: false,
    },
    params: {
      keys: ['mode', 'durationFrames', 'maxScale'],
      defaults: { mode: 'in', durationFrames: 20, maxScale: 1.4 },
      descriptions: { mode: 'in=新场景冲入 / out=旧场景推出', maxScale: '最大缩放倍数' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/ZoomBlur', componentName: 'ZoomBlur' }],
    preview: { gif: '/motion-previews/TR-004_preview.gif', mp4: '/motion-previews/TR-004_preview.mp4', thumbnail: '/motion-previews/TR-004_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 8, maxExportMb: 1, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  {
    id: 'MM-003-MICRO-SCAN-LINE',
    name: '扫描线叠层',
    description: 'Bright scan line sweeping top-to-bottom, with optional CRT texture overlay',
    module: 'M09_MicroMotion',
    version: '1.0.0',
    tags: {
      style: ['tech', 'artistic', 'experimental'],
      mood: ['tension', 'immersive'],
      tempo: 'mid',
      durationClass: 'pack',
      durationSeconds: null,
      scene: ['data', 'product', 'social'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: true,
      needsAlpha: true,
    },
    params: {
      keys: ['color', 'lineHeight', 'opacity', 'speed', 'mode', 'crtLines'],
      defaults: { color: '#00D4FF', lineHeight: 4, opacity: 0.7, speed: 0.008, mode: 'loop', crtLines: false },
      descriptions: { speed: '每帧移动屏幕高度比例', mode: 'loop=循环 / once=单次', crtLines: '是否叠加CRT水平纹理' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/ScanLine', componentName: 'ScanLine' }],
    preview: { gif: '/motion-previews/MM-003_preview.gif', mp4: '/motion-previews/MM-003_preview.mp4', thumbnail: '/motion-previews/MM-003_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 8, maxExportMb: 1, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },

  // ─── P0 Package 套件组件 ────────────────────────────────────────────────────

  {
    id: 'PK-001-BRAND-INTRO-STD',
    name: '品牌开场套件-标准版',
    description: 'Brand intro sequence: gradient bg → logo spring-in → slogan fade → fade to black, 3s',
    module: 'M10_Package',
    version: '1.0.0',
    tags: {
      style: ['minimal', 'premium', 'branded'],
      mood: ['restrained', 'fluid'],
      tempo: 'mid',
      durationClass: 'short',
      durationSeconds: 3,
      scene: ['brand', 'product', 'launch', 'web'],
      method: ['remotion'],
      complexity: 'L2',
      priority: 'P0',
      reuseRate: 'very_high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: false,
      needsAlpha: false,
    },
    params: {
      keys: ['logoText', 'tagline', 'color', 'accentColor', 'bgColor1', 'bgColor2', 'speed', 'opacity'],
      defaults: {
        logoText: 'BRAND',
        tagline: '',
        color: '#FFFFFF',
        accentColor: '#00D4FF',
        bgColor1: '#0f0f2e',
        bgColor2: '#1a0533',
        speed: 1.0,
        opacity: 1,
      },
      descriptions: {
        logoText: 'Logo 文字（无图片时的文字方案）',
        tagline: '品牌 Slogan，留空则不显示',
        accentColor: '扫光和装饰色，通常为品牌主色',
        bgColor1: '渐变背景起始色',
        bgColor2: '渐变背景结束色',
      },
    },
    formats: [
      {
        type: 'remotion_component',
        path: 'lib/remotion/motion/BrandIntro',
        componentName: 'BrandIntro',
      },
    ],
    preview: {
      gif: '/motion-previews/PK-001_preview.gif',
      mp4: '/motion-previews/PK-001_preview.mp4',
      thumbnail: '/motion-previews/PK-001_thumb.jpg',
    },
    dod: {
      fps: 30,
      maxRenderMsPerFrame: 50,
      maxExportMb: 10,
      mobilePreviewOk: true,
      hasPreviewGif: false,
      hasParamDocs: true,
      visualQcPassed: false,
    },
    createdAt: '2026-03-18T00:00:00.000Z',
    updatedAt: '2026-03-18T00:00:00.000Z',
  },

  {
    id: 'PK-002-SOCIAL-OUTRO-STD',
    name: '社交媒体结尾套件-标准版',
    description: 'Social outro: logo + CTA + handle + QR code placeholder with sweep animation, 3s',
    module: 'M10_Package',
    version: '1.0.0',
    tags: {
      style: ['minimal', 'branded'],
      mood: ['restrained', 'gentle'],
      tempo: 'slow',
      durationClass: 'short',
      durationSeconds: 3,
      scene: ['social', 'brand', 'product', 'campaign'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P0',
      reuseRate: 'very_high',
      aspectRatio: ['16:9', '9:16', '1:1', '4:5'],
      isLoop: false,
      needsAlpha: false,
    },
    params: {
      keys: ['logoText', 'ctaText', 'handle', 'showQR', 'color', 'accentColor', 'bgColor', 'speed', 'opacity'],
      defaults: {
        logoText: 'BRAND',
        ctaText: '关注我们',
        handle: '@yourbrand',
        showQR: true,
        color: '#FFFFFF',
        accentColor: '#00D4FF',
        bgColor: '#0a0a1a',
        speed: 1.0,
        opacity: 1,
      },
      descriptions: {
        ctaText: '关注引导文字，如"关注我们"',
        handle: '社交账号，如 @yourbrand',
        showQR: '是否显示二维码占位区域',
        accentColor: '装饰色和 handle 颜色',
        bgColor: '背景底色',
      },
    },
    formats: [
      {
        type: 'remotion_component',
        path: 'lib/remotion/motion/SocialOutro',
        componentName: 'SocialOutro',
      },
    ],
    preview: {
      gif: '/motion-previews/PK-002_preview.gif',
      mp4: '/motion-previews/PK-002_preview.mp4',
      thumbnail: '/motion-previews/PK-002_thumb.jpg',
    },
    dod: {
      fps: 30,
      maxRenderMsPerFrame: 30,
      maxExportMb: 5,
      mobilePreviewOk: true,
      hasPreviewGif: false,
      hasParamDocs: true,
      visualQcPassed: false,
    },
    createdAt: '2026-03-18T00:00:00.000Z',
    updatedAt: '2026-03-18T00:00:00.000Z',
  },

  // ─── BG-006 3D 浮动光球 ──────────────────────────────────────────────────────

  {
    id: 'BG-006-FLOATING-ORBS-3D',
    name: '3D 浮动光球背景',
    description: 'Three.js 半透明发光球体在深空漂浮，PBR 材质 + 动态光照，高端氛围背景',
    module: 'M07_Background',
    version: '1.0.0',
    tags: {
      style: ['futuristic', 'premium', 'experimental'],
      mood: ['immersive', 'fluid'],
      tempo: 'slow',
      durationClass: 'pack',
      durationSeconds: null,
      scene: ['brand', 'launch', 'product', 'splash'],
      method: ['remotion'],
      complexity: 'L3',
      priority: 'P1',
      reuseRate: 'mid',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: true,
      needsAlpha: false,
    },
    params: {
      keys: ['count', 'colors', 'bgColor', 'speed', 'metalness', 'roughness', 'opacity'],
      defaults: {
        count: 12,
        bgColor: '#020818',
        speed: 1.0,
        metalness: 0.3,
        roughness: 0.1,
        opacity: 1,
      },
      descriptions: {
        count: '球体数量',
        colors: '球体颜色数组',
        bgColor: '背景深色底色',
        metalness: '金属感 0=塑料 1=纯金属',
        roughness: '粗糙度 0=镜面 1=磨砂',
      },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/FloatingOrbs3D', componentName: 'FloatingOrbs3D' }],
    preview: { gif: '/motion-previews/BG-006_preview.gif', mp4: '/motion-previews/BG-006_preview.mp4', thumbnail: '/motion-previews/BG-006_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 80, maxExportMb: 15, mobilePreviewOk: false, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-18T00:00:00.000Z',
    updatedAt: '2026-03-18T00:00:00.000Z',
  },

  // ─── MT-010 动态标题 ────────────────────────────────────────────────────────

  {
    id: 'MT-010-KINETIC-TITLE',
    name: '动态标题-逐词弹入',
    description: 'Per-word spring entrance with scale+fade, highlight words, three spring presets',
    module: 'M02_Text',
    version: '1.0.0',
    tags: {
      style: ['premium', 'energetic', 'branded'],
      mood: ['excited', 'impact'],
      tempo: 'fast',
      durationClass: 'short',
      durationSeconds: 1.5,
      scene: ['brand', 'campaign', 'social', 'launch'],
      method: ['remotion'],
      complexity: 'L2',
      priority: 'P0',
      reuseRate: 'very_high',
      aspectRatio: ['16:9', '9:16', '1:1', '4:5'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['text', 'highlightWords', 'highlightColor', 'color', 'fontSize', 'staggerFrames', 'springStyle', 'align', 'fontWeight', 'letterSpacing'],
      defaults: {
        text: 'Your Title Here',
        highlightWords: '',
        highlightColor: '#FFD60A',
        color: '#FFFFFF',
        fontSize: 96,
        staggerFrames: 8,
        springStyle: 'smooth',
        align: 'center',
        fontWeight: 900,
        letterSpacing: '-0.02em',
      },
      descriptions: {
        highlightWords: '需要高亮的词列表',
        highlightColor: '高亮词颜色，默认金黄',
        staggerFrames: '词间隔帧数',
        springStyle: 'smooth（无回弹）/ snappy（微弹）/ bouncy（活泼）',
      },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/KineticTitle', componentName: 'KineticTitle' }],
    preview: { gif: '/motion-previews/MT-010_preview.gif', mp4: '/motion-previews/MT-010_preview.mp4', thumbnail: '/motion-previews/MT-010_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 15, maxExportMb: 2, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-18T00:00:00.000Z',
    updatedAt: '2026-03-18T00:00:00.000Z',
  },

  // ─── TR-005 光晕叠层转场 ─────────────────────────────────────────────────────

  {
    id: 'TR-005-LIGHT-LEAK-OVERLAY',
    name: '光晕叠层转场',
    description: '@remotion/light-leaks WebGL 光晕效果，适合场景转场叠层',
    module: 'M03_Transition',
    version: '1.0.0',
    tags: {
      style: ['artistic', 'premium', 'warm'],
      mood: ['fluid', 'gentle'],
      tempo: 'fast',
      durationClass: 'micro',
      durationSeconds: 1,
      scene: ['brand', 'campaign', 'social', 'product'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['seed', 'hueShift', 'opacity'],
      defaults: { seed: 0, hueShift: 220, opacity: 1 },
      descriptions: {
        seed: '随机种子，不同值产生不同光晕图案',
        hueShift: '色相偏移（度），0=暖橙 120=绿 220=冷蓝 300=紫',
      },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/LightLeakOverlay', componentName: 'LightLeakOverlay' }],
    preview: { gif: '/motion-previews/TR-005_preview.gif', mp4: '/motion-previews/TR-005_preview.mp4', thumbnail: '/motion-previews/TR-005_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 20, maxExportMb: 3, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-18T00:00:00.000Z',
    updatedAt: '2026-03-18T00:00:00.000Z',
  },

  // ─── DV-001 动态折线图 ───────────────────────────────────────────────────────

  {
    id: 'DV-001-ANIMATED-LINE-CHART',
    name: '动态折线图',
    description: 'Animated line chart drawing left-to-right with evolvePath, gradient fill area, glowing dots',
    module: 'M06_DataViz',
    version: '1.0.0',
    tags: {
      style: ['tech', 'professional', 'minimal'],
      mood: ['rational', 'restrained'],
      tempo: 'mid',
      durationClass: 'short',
      durationSeconds: 2,
      scene: ['data', 'product', 'tutorial', 'web'],
      method: ['remotion'],
      complexity: 'L2',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '1:1'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['data', 'color', 'strokeWidth', 'showDots', 'showArea', 'showGrid', 'showLabels', 'animationFrames', 'padding'],
      defaults: {
        color: '#60AFFF',
        strokeWidth: 4,
        showDots: true,
        showArea: true,
        showGrid: true,
        showLabels: true,
        animationFrames: 60,
        padding: 80,
      },
      descriptions: {
        data: '数据点数组 [{value, label?}]',
        animationFrames: '折线绘制动画时长（帧）',
        padding: '图表内边距（px）',
      },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/AnimatedLineChart', componentName: 'AnimatedLineChart' }],
    preview: { gif: '/motion-previews/DV-001_preview.gif', mp4: '/motion-previews/DV-001_preview.mp4', thumbnail: '/motion-previews/DV-001_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 15, maxExportMb: 2, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-18T00:00:00.000Z',
    updatedAt: '2026-03-18T00:00:00.000Z',
  },

  // ─── DV-002 环形进度条 ────────────────────────────────────────────────────────

  {
    id: 'DV-002-CIRCULAR-PROGRESS',
    name: '环形进度条',
    description: 'Circular progress arc from 0 to target value with spring count-up and glow effect',
    module: 'M06_DataViz',
    version: '1.0.0',
    tags: {
      style: ['tech', 'premium', 'minimal'],
      mood: ['rational', 'restrained'],
      tempo: 'mid',
      durationClass: 'short',
      durationSeconds: 2,
      scene: ['data', 'product', 'social', 'web'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'very_high',
      aspectRatio: ['16:9', '9:16', '1:1', '4:5'],
      isLoop: false,
      needsAlpha: true,
    },
    params: {
      keys: ['value', 'color', 'trackColor', 'strokeWidth', 'size', 'showLabel', 'label', 'sublabel', 'animationFrames', 'delay', 'capStyle'],
      defaults: {
        value: 75,
        color: '#60AFFF',
        trackColor: 'rgba(255,255,255,0.1)',
        strokeWidth: 12,
        size: 300,
        showLabel: true,
        label: '',
        sublabel: '',
        animationFrames: 60,
        delay: 0,
        capStyle: 'round',
      },
      descriptions: {
        value: '目标值 0–100',
        trackColor: '底圈轨道颜色',
        capStyle: 'round=圆头 / butt=平头',
        sublabel: '圆心下方副标签',
      },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/CircularProgress', componentName: 'CircularProgress' }],
    preview: { gif: '/motion-previews/DV-002_preview.gif', mp4: '/motion-previews/DV-002_preview.mp4', thumbnail: '/motion-previews/DV-002_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 10, maxExportMb: 1, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-18T00:00:00.000Z',
    updatedAt: '2026-03-18T00:00:00.000Z',
  },

  // ─── AV-001 音频频谱 ─────────────────────────────────────────────────────────

  {
    id: 'AV-001-AUDIO-SPECTRUM-BAR',
    name: '音频频谱柱状图',
    description: 'Real-time audio frequency bars with log scaling, glow, optional mirror mode',
    module: 'M11_AudioViz',
    version: '1.0.0',
    tags: {
      style: ['tech', 'energetic', 'futuristic'],
      mood: ['excited', 'impact'],
      tempo: 'fast',
      durationClass: 'pack',
      durationSeconds: null,
      scene: ['social', 'campaign', 'brand'],
      method: ['remotion'],
      complexity: 'L2',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: true,
      needsAlpha: true,
    },
    params: {
      keys: ['src', 'numberOfSamples', 'color', 'accentColor', 'barGap', 'mirror', 'rounded', 'barHeightRatio', 'align', 'smoothing'],
      defaults: {
        numberOfSamples: 64,
        color: '#60AFFF',
        accentColor: '#FF3CAC',
        barGap: 3,
        mirror: true,
        rounded: true,
        barHeightRatio: 0.7,
        align: 'bottom',
        smoothing: 0.7,
      },
      descriptions: {
        src: '音频文件 URL（staticFile）',
        numberOfSamples: '频率分辨率，通常 32–128',
        mirror: '是否左右镜像对称',
        barHeightRatio: '柱高占画面高度比例',
        smoothing: '帧间平滑系数 0–1，越大越平滑',
      },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/AudioSpectrum', componentName: 'AudioSpectrum' }],
    preview: { gif: '/motion-previews/AV-001_preview.gif', mp4: '/motion-previews/AV-001_preview.mp4', thumbnail: '/motion-previews/AV-001_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 20, maxExportMb: 3, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-18T00:00:00.000Z',
    updatedAt: '2026-03-18T00:00:00.000Z',
  },

  // ─── AV-002 音频波形线 ────────────────────────────────────────────────────────

  {
    id: 'AV-002-AUDIO-WAVEFORM-LINE',
    name: '音频波形曲线',
    description: 'Smooth waveform line with gradient fill and glow, createSmoothSvgPath driven',
    module: 'M11_AudioViz',
    version: '1.0.0',
    tags: {
      style: ['minimal', 'tech', 'artistic'],
      mood: ['fluid', 'gentle'],
      tempo: 'mid',
      durationClass: 'pack',
      durationSeconds: null,
      scene: ['brand', 'social', 'product'],
      method: ['remotion'],
      complexity: 'L2',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: true,
      needsAlpha: true,
    },
    params: {
      keys: ['src', 'numberOfSamples', 'color', 'strokeWidth', 'glowEffect', 'windowInSeconds', 'fillBelow', 'amplitude'],
      defaults: {
        numberOfSamples: 256,
        color: '#60AFFF',
        strokeWidth: 3,
        glowEffect: true,
        windowInSeconds: 0.5,
        fillBelow: true,
        amplitude: 0.35,
      },
      descriptions: {
        src: '音频文件 URL（staticFile）',
        windowInSeconds: '波形显示时间窗口（秒）',
        fillBelow: '是否填充波形下方区域',
        amplitude: '波形振幅倍率',
      },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/AudioWaveformLine', componentName: 'AudioWaveformLine' }],
    preview: { gif: '/motion-previews/AV-002_preview.gif', mp4: '/motion-previews/AV-002_preview.mp4', thumbnail: '/motion-previews/AV-002_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 20, maxExportMb: 3, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-18T00:00:00.000Z',
    updatedAt: '2026-03-18T00:00:00.000Z',
  },

  // ─── AV-003 音频响应背景 ─────────────────────────────────────────────────────

  {
    id: 'AV-003-AUDIO-REACTIVE-BG',
    name: '音频响应背景',
    description: 'Bass-reactive radial glow background with beat flash, dual color gradient breathing',
    module: 'M11_AudioViz',
    version: '1.0.0',
    tags: {
      style: ['futuristic', 'energetic', 'cyberpunk'],
      mood: ['excited', 'immersive', 'impact'],
      tempo: 'fast',
      durationClass: 'pack',
      durationSeconds: null,
      scene: ['social', 'campaign', 'brand', 'launch'],
      method: ['remotion'],
      complexity: 'L2',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: true,
      needsAlpha: false,
    },
    params: {
      keys: ['src', 'bgColor', 'color', 'accentColor', 'sensitivity', 'baseGlow', 'opacity'],
      defaults: {
        bgColor: '#050510',
        color: '#3A10E5',
        accentColor: '#FF3CAC',
        sensitivity: 1.0,
        baseGlow: 0.3,
        opacity: 1,
      },
      descriptions: {
        src: '音频文件 URL（staticFile），留空则用 sin 呼吸代替',
        sensitivity: '低频响应灵敏度倍率',
        baseGlow: '无音频时的基础发光强度',
      },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/AudioReactiveBg', componentName: 'AudioReactiveBg' }],
    preview: { gif: '/motion-previews/AV-003_preview.gif', mp4: '/motion-previews/AV-003_preview.mp4', thumbnail: '/motion-previews/AV-003_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 15, maxExportMb: 2, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-18T00:00:00.000Z',
    updatedAt: '2026-03-18T00:00:00.000Z',
  },

  {
    id: 'MM-004-MICRO-SPOTLIGHT',
    name: '聚光灯叠层',
    description: 'Radial vignette spotlight with static/breathe/drift modes to highlight subject',
    module: 'M09_MicroMotion',
    version: '1.0.0',
    tags: {
      style: ['premium', 'branded', 'minimal'],
      mood: ['restrained', 'immersive'],
      tempo: 'slow',
      durationClass: 'pack',
      durationSeconds: null,
      scene: ['brand', 'product', 'splash', 'social'],
      method: ['remotion'],
      complexity: 'L1',
      priority: 'P1',
      reuseRate: 'high',
      aspectRatio: ['16:9', '9:16', '1:1'],
      isLoop: true,
      needsAlpha: true,
    },
    params: {
      keys: ['color', 'radius', 'posX', 'posY', 'intensity', 'mode', 'amplitude'],
      defaults: { color: '#FFFFFF', radius: 0.35, posX: 50, posY: 50, intensity: 0.85, mode: 'static', amplitude: 0.05 },
      descriptions: { radius: '聚光灯半径（占宽度比例）', intensity: '外围黑暗程度0~1', mode: 'static/breathe/drift', amplitude: '呼吸或漂移幅度' },
    },
    formats: [{ type: 'remotion_component', path: 'lib/remotion/motion/Spotlight', componentName: 'Spotlight' }],
    preview: { gif: '/motion-previews/MM-004_preview.gif', mp4: '/motion-previews/MM-004_preview.mp4', thumbnail: '/motion-previews/MM-004_thumb.jpg' },
    dod: { fps: 30, maxRenderMsPerFrame: 8, maxExportMb: 1, mobilePreviewOk: true, hasPreviewGif: false, hasParamDocs: true, visualQcPassed: false },
    createdAt: '2026-03-17T00:00:00.000Z',
    updatedAt: '2026-03-17T00:00:00.000Z',
  },
]

// ─── 预定义场景套件 ──────────────────────────────────────────────────────────

const REGISTERED_KITS: MotionKit[] = [
  {
    id: 'KIT-001-SOCIAL-DOUYIN',
    name: '抖音爆款短视频套件',
    description: '适用于 15-60s 抖音产品/品牌视频的完整动效组合',
    assetIds: [
      'BG-002-PARTICLE-FLOAT-DARK',
      'MT-001-TITLE-CHAR-BOUNCE',
      'TR-001-CUT-FLASH-BEAT',
      'ML-001-LOGO-REVEAL-MINIMAL',
    ],
    recommendedDurationSeconds: 30,
    scene: ['social', 'product'],
  },
  {
    id: 'KIT-002-BRAND-LAUNCH',
    name: '产品发布会套件',
    description: '适用于发布会、产品宣传片的高级动效组合',
    assetIds: [
      'BG-001-GRADIENT-FLOW-STD',
      'ML-001-LOGO-REVEAL-MINIMAL',
      'MT-002-TITLE-WIPE-SLIDE',
    ],
    recommendedDurationSeconds: 60,
    scene: ['launch', 'brand', 'product'],
  },
]

// ─── 查询函数 ────────────────────────────────────────────────────────────────

/** 获取所有已注册资产 */
export function getAllMotionAssets(): MotionAsset[] {
  return REGISTERED_ASSETS.filter(a => !a.deprecated)
}

/** 获取精简列表（用于 Studio 选择面板） */
export function getMotionAssetSummaries(): MotionAssetSummary[] {
  return getAllMotionAssets().map(a => ({
    id: a.id,
    name: a.name,
    description: a.description,
    module: a.module,
    preview: a.preview,
    tags: {
      style: a.tags.style,
      scene: a.tags.scene,
      complexity: a.tags.complexity,
      priority: a.tags.priority,
      durationClass: a.tags.durationClass,
      isLoop: a.tags.isLoop,
      durationSeconds: a.tags.durationSeconds,
    },
  }))
}

/** 按 ID 获取单个资产 */
export function getMotionAssetById(id: string): MotionAsset | null {
  return REGISTERED_ASSETS.find(a => a.id === id && !a.deprecated) ?? null
}

export interface MotionAssetFilter {
  module?: MotionModule
  style?: MotionStyle[]
  scene?: MotionScene[]
  complexity?: MotionComplexity
  priority?: MotionPriority
  isLoop?: boolean
  /** 关键词搜索（匹配 id/name/description） */
  keyword?: string
}

/** 多维筛选（OR 逻辑：style/scene 数组中任一匹配即可） */
export function filterMotionAssets(filter: MotionAssetFilter): MotionAsset[] {
  return getAllMotionAssets().filter(a => {
    if (filter.module && a.module !== filter.module) return false
    if (filter.complexity && a.tags.complexity !== filter.complexity) return false
    if (filter.priority && a.tags.priority !== filter.priority) return false
    if (filter.isLoop !== undefined && a.tags.isLoop !== filter.isLoop) return false

    if (filter.style?.length) {
      const hasStyle = filter.style.some(s => a.tags.style.includes(s))
      if (!hasStyle) return false
    }

    if (filter.scene?.length) {
      const hasScene = filter.scene.some(s => a.tags.scene.includes(s))
      if (!hasScene) return false
    }

    if (filter.keyword) {
      const kw = filter.keyword.toLowerCase()
      const hit =
        a.id.toLowerCase().includes(kw) ||
        a.name.toLowerCase().includes(kw) ||
        a.description.toLowerCase().includes(kw)
      if (!hit) return false
    }

    return true
  })
}

/** 获取所有套件 */
export function getAllMotionKits(): MotionKit[] {
  return REGISTERED_KITS
}

/** 按场景获取推荐套件 */
export function getKitsByScene(scene: MotionScene): MotionKit[] {
  return REGISTERED_KITS.filter(k => k.scene.includes(scene))
}

/** 获取套件内的完整资产列表 */
export function getKitAssets(kitId: string): MotionAsset[] {
  const kit = REGISTERED_KITS.find(k => k.id === kitId)
  if (!kit) return []
  return kit.assetIds
    .map(id => getMotionAssetById(id))
    .filter((a): a is MotionAsset => a !== null)
}
