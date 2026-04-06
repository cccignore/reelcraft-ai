export type AutoVideoStatus = 'queued' | 'running' | 'succeeded' | 'failed'

export type AutoVideoStage =
  | 'queued'
  | 'script'
  | 'storyboard'
  | 'images'
  | 'videos'
  | 'concat'
  | 'completed'
  | 'failed'
  | 'studio'

export interface AutoVideoInput {
  theme: string
  shotCount: number
  targetDurationSeconds: number
  videoModel: string
  imageModel: string
  aspectRatio: string
  resolution: string
  runMode?: 'live' | 'dry_run'
}

export interface AutoVideoParamSnapshot {
  theme: string
  shotCount: number
  targetDurationSeconds: number
  videoModel: string
  imageModel: string
  aspectRatio: string
  resolution: string
  runMode?: 'live' | 'dry_run'
  shotDurations?: number[]
  totalDurationSeconds?: number
}

export interface AutoVideoParamAdjustment {
  code: string
  reason: string
  from?: string | number
  to?: string | number
  stage?: AutoVideoStage
  at: string
}

export interface AutoVideoParamAlignment {
  requested: AutoVideoParamSnapshot
  effective: AutoVideoParamSnapshot
  adjustments: AutoVideoParamAdjustment[]
}

export interface ShotSpec {
  index: number
  scene: string
  camera: string
  motion: string
  prompt: string
  durationSeconds?: number
}

export interface StoryboardSpec {
  title: string
  summary: string
  style: string
  characterAnchor: string
  shots: ShotSpec[]
}

export interface AutoVideoArtifacts {
  scriptJsonPath?: string
  storyboardGridUrl?: string
  imageUrls?: string[]
  clipUrls?: string[]
  finalVideoUrl?: string
}

export interface RetryMetric {
  attempts: number
  lastError?: string
}

export interface AutoVideoCostUsageEvent {
  billingKey: string
  createdAt: string
  stage: AutoVideoStage
  operation: string
  model: string
  estimated: boolean
  inputTokens: number
  outputTokens: number
  totalTokens: number
  costUsd: number
  metadata?: Record<string, string | number | boolean>
}

export interface AutoVideoCostBucket {
  inputTokens: number
  outputTokens: number
  totalTokens: number
  costUsd: number
  eventCount: number
}

export interface AutoVideoCostTracking {
  currency: 'USD'
  totalInputTokens: number
  totalOutputTokens: number
  totalTokens: number
  totalCostUsd: number
  byStage: Record<string, AutoVideoCostBucket>
  byModel: Record<string, AutoVideoCostBucket>
  events: AutoVideoCostUsageEvent[]
  billingStatus: 'pending' | 'confirmed' | 'charged' | 'dry_run'
}

export interface AutoVideoMetrics {
  executionId?: string
  currentStageStartedAt?: string
  stageElapsedSeconds?: number
  stageDurations?: Partial<Record<AutoVideoStage, number>>
  retrySummary?: Record<string, RetryMetric>
  estimatedRemainingSeconds?: number
  currentShotIndex?: number
  totalShots?: number
  completedShotsByStage?: Partial<Record<AutoVideoStage, number>>
  stageAverageShotSeconds?: Partial<Record<AutoVideoStage, number>>
}

export interface AutoVideoJob {
  id: string
  userId?: string
  status: AutoVideoStatus
  stage: AutoVideoStage
  progress: number
  createdAt: string
  updatedAt: string
  input: AutoVideoInput
  paramAlignment?: AutoVideoParamAlignment
  cost?: AutoVideoCostTracking
  storyboard?: StoryboardSpec
  artifacts: AutoVideoArtifacts
  metrics?: AutoVideoMetrics
  logs: string[]
  error?: string
  errorType?: string
  errorActions?: string[]
  resumable?: boolean
  resumeFromStage?: AutoVideoStage
}
