import type { StudioProject, StudioKeyframe } from '../types'

export type CreativeAgentEventType =
  | 'project_created'
  | 'agent_activity'
  | 'plan_ready'
  | 'keyframe_ready'
  | 'keyframe_image_done'
  | 'usage'
  | 'error'
  | 'done'

export interface CreativeAgentEvent {
  type: CreativeAgentEventType
  data: Record<string, unknown>
}

export interface AgentActivityData {
  phase: 'research' | 'planning' | 'generating'
  tool?: string
  message: string
  detail?: string
}

export interface PlanReadyData {
  frameCount: number
  titles: string[]
  summary: string
}

export interface KeyframeReadyData {
  index: number
  keyframe: StudioKeyframe
}

export interface KeyframeImageDoneData {
  index: number
  frameId: string
  imageSrc: string
  mimeType: string
}

export interface UsageData {
  inputTokens: number
  outputTokens: number
  costUsd: number
  deltaCostUsd: number
  totalCostUsd?: number
}

export interface CreativeAgentParams {
  topic: string
  description?: string
  sourceUrl?: string
  style?: string
  projectId: string
  userId: string
  onEvent: (event: CreativeAgentEvent) => void
}

export interface ToolCallResult {
  name: string
  response: Record<string, unknown>
}

export interface VideoPlanFrame {
  title: string
  visualIntent: string
}

export interface VideoPlan {
  title: string
  summary: string
  frames: VideoPlanFrame[]
}
