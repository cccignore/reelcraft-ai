export type FrameTransition = 'fade' | 'slide-left' | 'slide-up' | 'zoom' | 'none'

// ── 图层系统类型 ──────────────────────────────────────────────────────────────

export type StudioLayerType = 'background' | 'image' | 'video' | 'text' | 'shape' | 'overlay' | 'dataviz' | 'effect'

/** Motion Brush 区域（用于 AI 视频生成方向提示） */
export interface MotionRegion {
  id: string
  /** 0–1 归一化坐标 */
  x: number
  y: number
  width: number
  height: number
  direction?: 'up' | 'down' | 'left' | 'right' | 'zoom-in' | 'zoom-out'
  /** 0–1 强度 */
  intensity?: number
  label?: string
}

/** 单段动画配置（入场 / 保持 / 退场） */
export interface ElementAnimationSegment {
  /** 动效库资产 ID，如 MT-001-TITLE-CHAR-BOUNCE */
  assetId: string
  params?: Record<string, unknown>
  /** 覆盖默认帧数 */
  durationFrames?: number
}

/** 图层三段式动画 */
export interface ElementAnimation {
  in?: ElementAnimationSegment
  hold?: ElementAnimationSegment
  out?: ElementAnimationSegment
}

/** 图层内容（按 type 区分的联合类型） */
export type LayerContent =
  | {
      type: 'background'
      /** 纯色背景 */
      color?: string
      /** 背景动效资产 ID（BG-001 等） */
      motionAssetId?: string
      params?: Record<string, unknown>
    }
  | {
      type: 'image'
      src: string
      /** 图片生成 prompt */
      prompt?: string
      objectFit?: 'cover' | 'contain' | 'fill'
      motionRegions?: MotionRegion[]
    }
  | {
      type: 'video'
      src: string
      generationMode?: 'image-to-video' | 'text-to-video'
      motionRegions?: MotionRegion[]
    }
  | {
      type: 'text'
      text: string
      fontSize?: number
      fontFamily?: string
      fontWeight?: number | string
      color?: string
      textAlign?: 'left' | 'center' | 'right'
      lineHeight?: number
      letterSpacing?: string
      textShadow?: string
    }
  | {
      type: 'shape'
      shape: 'rect' | 'circle' | 'line'
      fill?: string
      stroke?: string
      strokeWidth?: number
    }
  | {
      type: 'overlay'
      /** 叠层动效资产 ID（MM-001 等，旧数据兼容保留） */
      assetId: string
      params?: Record<string, unknown>
    }
  | {
      type: 'dataviz'
      /** 数据可视化资产 ID（DV-001 等） */
      assetId: string
      params?: Record<string, unknown>
    }
  | {
      type: 'effect'
      /** 氛围效果资产 ID（MM-001 等） */
      assetId: string
      params?: Record<string, unknown>
    }

/** 图层（新架构核心数据结构） */
export interface StudioLayer {
  id: string
  /** 用户命名，默认按类型生成 */
  name?: string
  type: StudioLayerType
  /** z-index，越大越靠前 */
  order: number
  visible: boolean
  locked: boolean

  /** 位置与大小（相对于帧画布，单位 %，0–100） */
  x: number
  y: number
  width: number
  height: number
  rotation?: number
  opacity?: number

  /** 图层内容 */
  content: LayerContent

  /** 三段式动画 */
  animation?: ElementAnimation

  /**
   * 图层在关键帧内的时序（相对于关键帧起点，单位 frames）
   * 不填则覆盖整个关键帧时长
   */
  startFrame?: number
  endFrame?: number

  /** AI 生成状态（仅 UI，不持久化） */
  generating?: { video?: boolean; image?: boolean }
  videoStatus?: VideoGenerateStatus
}
export type AspectRatio = '16:9' | '9:16' | '1:1'
export type VideoStyle = 'cinematic' | 'minimal' | 'energetic' | 'documentary'
export type ProjectStatus = 'draft' | 'rendering' | 'completed' | 'failed'
export type TimelineTrackKind = 'video' | 'subtitle' | 'transition' | 'audio' | 'effect'

export type VideoGenerateStatus = 'generating' | 'done' | 'failed'
export type VideoGenerationMode = 'image-to-video' | 'text-to-video' | 'fallback'

export type VideoErrorStage = 'prompt' | 'veo_generate' | 'download' | 'startup' | 'network' | 'unknown'

export interface VideoGenerationError {
  stage: VideoErrorStage
  code: string
  message: string
}

export interface StudioKeyframe {
  id: string
  order: number
  /** 关键帧小标题：方向定位，不在视频中展示 */
  title?: string
  /** 文案文字：用于最终成片字幕层，不写入原始素材 */
  text: string
  /** 骨架帧标记：正在等待 AI Agent 生成内容 */
  skeleton?: boolean
  /** 图片生成 prompt：详细英文描述，用于图像模型 */
  imagePrompt?: string
  /** base64 data URL（含 data:image/xxx;base64, 前缀）或 /api/... 路径 */
  imageSrc?: string
  imageMimeType?: string
  /** 视频素材的 HTTP URL（用于 Remotion OffthreadVideo）*/
  videoSrc?: string
  /** Veo 异步生成状态 */
  videoStatus?: VideoGenerateStatus
  /** Veo 生成失败时的错误信息（结构化） */
  videoError?: string | VideoGenerationError
  /** 本次视频生成采用的模式（用于排查“图生视频是否生效”） */
  videoGenerationMode?: VideoGenerationMode
  /** 该帧持续秒数，默认 4 */
  durationSeconds: number
  startFrame?: number
  durationFrames?: number
  trackId?: string
  layer?: number
  /** 帧间过渡效果 */
  transition: FrameTransition
  /** 该帧之前的场景套件转场（仅对 index > 0 的帧有效） */
  transitionKit?: { assetId: string; params?: Record<string, unknown> }
  sourceRefs?: Array<{ title: string; url: string }>
  eventFacts?: string[]
  /** 是否正在 AI 生成中（仅 UI 状态，不持久化） */
  generating?: {
    title?: boolean
    text?: boolean
    image?: boolean
    video?: boolean
  }
  /** 动效配置（可选，不影响旧数据） */
  motionEffects?: {
    /** 背景动效，来自 M07_Background 模块 */
    background?: { assetId: string; params?: Record<string, unknown> }
    /** 文字动效，来自 M02_Text 模块（替换默认 spring 字幕动画） */
    textEffect?: { assetId: string; params?: Record<string, unknown> }
    /** 叠加动效，来自 M09_MicroMotion 模块（可多选叠加） */
    overlay?: Array<{ assetId: string; params?: Record<string, unknown> }>
  }

  /**
   * 新架构：图层数组
   * 存在时使用 LayerScene 渲染，否则回退旧 KeyframeScene
   */
  layers?: StudioLayer[]
}

export interface StudioTransitionEffect {
  id: string
  fromKeyframeId: string
  toKeyframeId: string
  type: FrameTransition
  durationFrames: number
  trackId: string
}

export interface StudioAgentActivityLog {
  phase: 'research' | 'planning' | 'generating'
  message: string
  detail?: string
  time: number
}

export interface StudioTimelineTrack {
  id: string
  kind: TimelineTrackKind
  name: string
  locked?: boolean
  visible?: boolean
}

export interface StudioProject {
  id: string
  title: string
  /** 项目描述/创作方向（可选） */
  description?: string
  /** 是否正在由 Creative Agent 生成中（仅 UI 状态，不持久化） */
  isGenerating?: boolean
  /** Creative Agent 活动记录，用于右侧 Agent 面板回放 */
  agentActivity?: StudioAgentActivityLog[]
  scenarioContext?: {
    scenarioType?: string
    provider?: string
    searchQuery?: string
    timeWindow?: string
    inferenceReason?: string
    sources?: Array<{ title: string; url: string }>
  }
  keyframes: StudioKeyframe[]
  transitions?: StudioTransitionEffect[]
  tracks?: StudioTimelineTrack[]
  timelineVersion?: number
  aspectRatio: AspectRatio
  style: VideoStyle
  sceneKits?: SceneKits
  status: ProjectStatus
  finalVideoUrl?: string
  renderError?: string
  /** 该项目累计 AI 调用成本（USD），每次 AI 调用后累加 */
  totalCostUsd?: number
  createdAt: string
  updatedAt: string
  userId: string
}

/** AI Agent 对话消息格式（与 Gemini SDK 兼容） */
export interface ChatMessage {
  role: 'user' | 'model'
  parts: Array<{ text: string }>
}

/** AI Agent 请求体 */
export interface AgentRequest {
  projectId: string
  projectTitle: string
  keyframes: StudioKeyframe[]
  targetFrameIndex: number
  operation: 'title' | 'text' | 'image' | 'all'
  /** 前端维护的对话历史（不含最新消息） */
  history: ChatMessage[]
}

/** AI Agent 流式事件 */
export type AgentEvent =
  | { type: 'text_chunk'; frameIndex: number; text: string }
  | { type: 'text_done'; frameIndex: number; fullText: string }
  | { type: 'title_done'; frameIndex: number; title: string }
  | { type: 'prompt_done'; frameIndex: number; imagePrompt: string }
  | { type: 'image_start'; frameIndex: number }
  | { type: 'image_done'; frameIndex: number; imageSrc: string; mimeType: string }
  | { type: 'assistant_message'; message: ChatMessage }
  | {
      type: 'usage'
      inputTokens: number
      outputTokens: number
      costUsd: number
      deltaCostUsd: number
      totalCostUsd?: number
      operation?: string
    }
  | { type: 'error'; message: string }
  | { type: 'done' }

/** 场景套件槽位 */
export interface SceneKits {
  intro?: { assetId: string; params?: Record<string, unknown> }
  transition?: { assetId: string; params?: Record<string, unknown> }
  outro?: { assetId: string; params?: Record<string, unknown> }
}

/** Remotion 合成的 inputProps */
export interface StudioVideoProps {
  title: string
  keyframes: StudioKeyframe[]
  transitions?: StudioTransitionEffect[]
  aspectRatio: AspectRatio
  style: VideoStyle
  sceneKits?: SceneKits
}
