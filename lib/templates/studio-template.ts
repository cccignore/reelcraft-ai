import {
  AspectRatio,
  FrameTransition,
  StudioKeyframe,
  StudioProject,
  VideoStyle,
} from '@/lib/studio/types'

export interface TemplateKeyframeSeed {
  title?: string
  text: string
  imagePrompt?: string
  durationSeconds: number
  transition: FrameTransition
  sourceRefs?: Array<{ title: string; url: string }>
  eventFacts?: string[]
}

export interface ParsedStudioTemplate {
  sourceProjectTitle?: string
  description?: string
  aspectRatio?: AspectRatio
  style?: VideoStyle
  keyframes: TemplateKeyframeSeed[]
}

const ALLOWED_AR: AspectRatio[] = ['16:9', '9:16', '1:1']
const ALLOWED_STYLE: VideoStyle[] = ['cinematic', 'minimal', 'energetic', 'documentary']
const ALLOWED_TRANSITION: FrameTransition[] = ['fade', 'slide-left', 'slide-up', 'zoom', 'none']

function asAspectRatio(value: unknown): AspectRatio | undefined {
  return typeof value === 'string' && (ALLOWED_AR as string[]).includes(value)
    ? (value as AspectRatio)
    : undefined
}

function asVideoStyle(value: unknown): VideoStyle | undefined {
  return typeof value === 'string' && (ALLOWED_STYLE as string[]).includes(value)
    ? (value as VideoStyle)
    : undefined
}

function asTransition(value: unknown): FrameTransition {
  return typeof value === 'string' && (ALLOWED_TRANSITION as string[]).includes(value)
    ? (value as FrameTransition)
    : 'fade'
}

function sanitizeDuration(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(parsed)) return 4
  return Math.min(15, Math.max(1, Number(parsed.toFixed(2))))
}

function sanitizeSourceRefs(value: unknown): Array<{ title: string; url: string }> | undefined {
  if (!Array.isArray(value)) return undefined
  const refs = value
    .map((item) => {
      const title = typeof item?.title === 'string' ? item.title.trim() : ''
      const url = typeof item?.url === 'string' ? item.url.trim() : ''
      if (!title && !url) return null
      return { title: title || '来源', url }
    })
    .filter((item): item is { title: string; url: string } => Boolean(item))
  return refs.length > 0 ? refs.slice(0, 5) : undefined
}

function sanitizeEventFacts(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined
  const facts = value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0)
  return facts.length > 0 ? facts.slice(0, 5) : undefined
}

function sortProjectFrames(project: StudioProject): StudioKeyframe[] {
  return [...project.keyframes].sort((a, b) => {
    const orderA = typeof a.order === 'number' ? a.order : Number.MAX_SAFE_INTEGER
    const orderB = typeof b.order === 'number' ? b.order : Number.MAX_SAFE_INTEGER
    if (orderA !== orderB) return orderA - orderB
    const startA = typeof a.startFrame === 'number' ? a.startFrame : Number.MAX_SAFE_INTEGER
    const startB = typeof b.startFrame === 'number' ? b.startFrame : Number.MAX_SAFE_INTEGER
    return startA - startB
  })
}

export function buildStudioTemplateSchema(project: StudioProject): Record<string, unknown> {
  const keyframes = sortProjectFrames(project).map((frame) => ({
    title: typeof frame.title === 'string' && frame.title.trim() ? frame.title.trim() : undefined,
    text: typeof frame.text === 'string' ? frame.text : '',
    imagePrompt:
      typeof frame.imagePrompt === 'string' && frame.imagePrompt.trim()
        ? frame.imagePrompt.trim()
        : undefined,
    durationSeconds: sanitizeDuration(frame.durationSeconds),
    transition: asTransition(frame.transition),
    sourceRefs: sanitizeSourceRefs(frame.sourceRefs),
    eventFacts: sanitizeEventFacts(frame.eventFacts),
  }))

  return {
    schemaType: 'studio-template-v1',
    version: 1,
    sourceProjectId: project.id,
    project: {
      title: project.title,
      description: project.description || '',
      aspectRatio: project.aspectRatio,
      style: project.style,
      keyframes,
    },
  }
}

export function parseStudioTemplateSchema(
  schema: Record<string, unknown> | null | undefined
): ParsedStudioTemplate | null {
  if (!schema || typeof schema !== 'object') return null
  const project = (schema as any).project
  if (!project || typeof project !== 'object') return null

  const rawKeyframes = Array.isArray((project as any).keyframes) ? (project as any).keyframes : []
  const keyframes: TemplateKeyframeSeed[] = rawKeyframes
    .map((item: any) => {
      if (!item || typeof item !== 'object') return null
      return {
        title: typeof item.title === 'string' && item.title.trim() ? item.title.trim() : undefined,
        text: typeof item.text === 'string' ? item.text : '',
        imagePrompt:
          typeof item.imagePrompt === 'string' && item.imagePrompt.trim()
            ? item.imagePrompt.trim()
            : undefined,
        durationSeconds: sanitizeDuration(item.durationSeconds),
        transition: asTransition(item.transition),
        sourceRefs: sanitizeSourceRefs(item.sourceRefs),
        eventFacts: sanitizeEventFacts(item.eventFacts),
      }
    })
    .filter((item: TemplateKeyframeSeed | null): item is TemplateKeyframeSeed => Boolean(item))

  return {
    sourceProjectTitle:
      typeof (project as any).title === 'string' && (project as any).title.trim()
        ? (project as any).title.trim()
        : undefined,
    description:
      typeof (project as any).description === 'string' && (project as any).description.trim()
        ? (project as any).description.trim()
        : undefined,
    aspectRatio: asAspectRatio((project as any).aspectRatio),
    style: asVideoStyle((project as any).style),
    keyframes,
  }
}
