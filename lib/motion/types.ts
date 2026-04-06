/**
 * Motion Library — Core Type Definitions
 *
 * 与现有类型的关系：
 * - FrameTransition / AspectRatio / VideoStyle 来自 lib/studio/types.ts（不重复定义）
 * - MotionAsset 是动效库专属数据契约，与 StudioProject/StudioKeyframe 并列，不互相依赖
 * - Remotion 组件通过 MotionComponentBaseProps 接收参数，不破坏现有 StudioVideoProps
 */

// ─── 枚举类型 ────────────────────────────────────────────────────────────────

export type MotionModule =
  | 'M01_Logo'
  | 'M02_Text'
  | 'M03_Transition'
  | 'M04_Graphic'
  | 'M05_UI'
  | 'M06_DataViz'
  | 'M07_Background'
  | 'M08_Brand'
  | 'M09_MicroMotion'
  | 'M10_Package'
  | 'M11_3D'
  | 'M11_AudioViz'
  | 'M12_Social'

export type MotionStyle =
  | 'tech'
  | 'futuristic'
  | 'minimal'
  | 'premium'
  | 'energetic'
  | 'artistic'
  | 'branded'
  | 'experimental'
  | 'warm'
  | 'professional'
  | 'cyberpunk'
  | 'organic'

export type MotionMood =
  | 'restrained'
  | 'excited'
  | 'fluid'
  | 'impact'
  | 'immersive'
  | 'rational'
  | 'gentle'
  | 'tension'

export type MotionTempo = 'micro' | 'fast' | 'mid' | 'slow' | 'very-slow'

export type MotionComplexity = 'L1' | 'L2' | 'L3'

export type MotionPriority = 'P0' | 'P1' | 'P2'

export type MotionScene =
  | 'brand'
  | 'campaign'
  | 'product'
  | 'social'
  | 'launch'
  | 'web'
  | 'splash'
  | 'tutorial'
  | 'data'

export type MotionMethod =
  | 'remotion'
  | 'ae'
  | 'c4d'
  | 'blender'
  | 'figma'
  | 'css'
  | 'generative'
  | 'hybrid'

export type MotionDurationClass = 'micro' | 'short' | 'mid' | 'long' | 'pack'

export type MotionReuseRate = 'very_high' | 'high' | 'mid' | 'low'

export type MotionAspectRatio = '16:9' | '9:16' | '1:1' | '4:5'

// ─── 子结构 ───────────────────────────────────────────────────────────────────

/** 资产预览文件路径（相对于 public/ 目录） */
export interface MotionAssetPreview {
  /** 低帧率预览 GIF，用于列表浏览，建议 400×225px / 400×711px */
  gif?: string
  /** 高质量预览视频，用于详情页，建议 1080p */
  mp4?: string
  /** 静态缩略图，用于搜索结果卡片 */
  thumbnail?: string
}

/** 资产的一种交付格式 */
export interface MotionAssetFormat {
  type: 'remotion_component' | 'ae_template' | 'mogrt' | 'video_loop' | 'json'
  /** 文件路径或组件模块路径 */
  path: string
  /**
   * Remotion 组件名称，仅 type=remotion_component 时填写。
   * 用于动态 import：`lib/remotion/motion/${componentName}`
   */
  componentName?: string
}

/** 可编辑参数规格 */
export interface MotionAssetParams {
  /** 参数 key 列表，与组件 props 对应 */
  keys: string[]
  /** 默认值 */
  defaults: Record<string, string | number | boolean>
  /** 参数说明（面向 Studio 界面） */
  descriptions?: Record<string, string>
}

// ─── DoD 验收标准 ─────────────────────────────────────────────────────────────

/**
 * Definition of Done — 动效资产入库前必须通过的验收标准。
 * 补全了原文档缺少的可测试指标。
 */
export interface MotionAssetDoD {
  /** 渲染帧率（fps），标准为 30，高阶资产允许 60 */
  fps: 30 | 60
  /** 服务端 Remotion 渲染单帧时间上限（毫秒），超出需优化 */
  maxRenderMsPerFrame: number
  /** 导出 MP4 文件大小上限（MB），用于控制预览资产体积 */
  maxExportMb: number
  /** 移动端预览流畅性：Safari iOS 是否可 60fps 播放 */
  mobilePreviewOk: boolean
  /** 是否提供预览 GIF */
  hasPreviewGif: boolean
  /** 是否提供参数文档 */
  hasParamDocs: boolean
  /** 是否通过视觉 QC（无锯齿、无抖动、无黑边） */
  visualQcPassed: boolean
}

// ─── 核心资产类型 ─────────────────────────────────────────────────────────────

/**
 * MotionAsset — 动效库的核心数据契约。
 *
 * 存储位置：.data/motion-assets/{id}.json
 * API 路径：GET /api/studio/motion-assets（待实现）
 * 消费方：Studio 资产选择面板、AI Prompt 生成、Remotion 合成器
 */
export interface MotionAsset {
  /** 唯一标识符，格式：{模块代码}-{序号}-{主类}-{子类}-{风格} 例：ML-001-LOGO-REVEAL-MINIMAL */
  id: string
  /** 中文资产名称 */
  name: string
  /** 英文简短描述（用于搜索索引） */
  description: string
  module: MotionModule
  /** 语义化版本，例："1.0.0" */
  version: string
  tags: {
    style: MotionStyle[]
    mood: MotionMood[]
    tempo: MotionTempo
    durationClass: MotionDurationClass
    /** 精确时长（秒），循环资产填 null */
    durationSeconds: number | null
    scene: MotionScene[]
    method: MotionMethod[]
    complexity: MotionComplexity
    priority: MotionPriority
    reuseRate: MotionReuseRate
    aspectRatio: MotionAspectRatio[]
    /** 是否无缝循环 */
    isLoop: boolean
    /** 是否需要透明通道导出（用于叠层合成） */
    needsAlpha: boolean
  }
  params: MotionAssetParams
  formats: MotionAssetFormat[]
  preview: MotionAssetPreview
  dod: MotionAssetDoD
  /** ISO 8601 */
  createdAt: string
  updatedAt: string
  deprecated?: boolean
  /** 废弃原因（deprecated=true 时填写） */
  deprecatedReason?: string
}

// ─── 精简类型（用于列表/搜索场景） ───────────────────────────────────────────

/** Studio 资产选择器列表项，只含展示所需字段，不含完整 params/dod */
export interface MotionAssetSummary
  extends Pick<MotionAsset, 'id' | 'name' | 'description' | 'module' | 'preview'> {
  tags: Pick<
    MotionAsset['tags'],
    'style' | 'scene' | 'complexity' | 'priority' | 'durationClass' | 'isLoop' | 'durationSeconds'
  >
}

// ─── Remotion 组件基础 Props ──────────────────────────────────────────────────

/**
 * 所有 lib/remotion/motion/ 下动效组件共享的基础 Props。
 * 具体组件在此基础上扩展自己的参数。
 */
export interface MotionComponentBaseProps {
  /**
   * 主色调，CSS 颜色字符串。
   * 各组件有自己的默认值，传入则覆盖。
   */
  color?: string
  /**
   * 播放速度倍率，默认 1.0。
   * 影响所有基于 frame 的 interpolate 计算。
   */
  speed?: number
  /**
   * 透明度，0–1，默认 1。
   * 用于叠层使用时的整体透明度控制。
   */
  opacity?: number
}

// ─── 场景套件（Motion Kit） ───────────────────────────────────────────────────

/** 预定义的场景资产组合，方便 Studio 一次性调用完整套件 */
export interface MotionKit {
  /** 套件 ID，例：KIT-001-SOCIAL-DOUYIN */
  id: string
  /** 套件名称 */
  name: string
  /** 适用场景描述 */
  description: string
  /** 包含的资产 ID 列表，按时间轴顺序排列 */
  assetIds: string[]
  /** 推荐总时长（秒） */
  recommendedDurationSeconds: number
  /** 适用场景标签 */
  scene: MotionScene[]
}

// ─── API 响应类型 ─────────────────────────────────────────────────────────────

/** GET /api/studio/motion-assets 响应（待实现） */
export interface MotionAssetsListResponse {
  assets: MotionAssetSummary[]
  total: number
  /** 简单分页 */
  page: number
  pageSize: number
}

/** GET /api/studio/motion-assets/[id] 响应 */
export interface MotionAssetDetailResponse {
  asset: MotionAsset
}

/** GET /api/studio/motion-kits 响应 */
export interface MotionKitsListResponse {
  kits: MotionKit[]
}
