import { mkdir, readFile, writeFile, readdir, rename, unlink } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import {
  StudioProject,
  StudioKeyframe,
  FrameTransition,
  StudioTimelineTrack,
  StudioTransitionEffect,
  StudioAgentActivityLog,
} from './types'

const DATA_DIR = path.join(process.cwd(), '.data', 'studio-projects')
const TIMELINE_FPS = 30
const projectMutationQueues = new Map<string, Promise<void>>()

const DEFAULT_TRACKS: StudioTimelineTrack[] = [
  { id: 'v1', kind: 'video', name: 'V1 主画面', visible: true },
  { id: 't1', kind: 'subtitle', name: 'T1 文案', visible: true },
  { id: 'fx', kind: 'transition', name: 'FX 过渡', visible: true },
]
const MAX_AGENT_ACTIVITY_LOGS = 200

function ensureTimelineFields(keyframes: StudioKeyframe[]): StudioKeyframe[] {
  let cursor = 0
  return keyframes.map((frame, index) => {
    const durationFrames = frame.durationFrames ?? Math.max(1, Math.round((frame.durationSeconds || 4) * TIMELINE_FPS))
    const normalized: StudioKeyframe = {
      ...frame,
      order: index,
      startFrame: cursor,
      durationFrames,
      durationSeconds: Number((durationFrames / TIMELINE_FPS).toFixed(2)),
      trackId: frame.trackId || 'v1',
      layer: frame.layer ?? 0,
    }
    cursor += durationFrames
    return normalized
  })
}

function deriveTransitions(keyframes: StudioKeyframe[]): StudioTransitionEffect[] {
  const list: StudioTransitionEffect[] = []
  for (let i = 1; i < keyframes.length; i++) {
    const prev = keyframes[i - 1]
    const curr = keyframes[i]
    list.push({
      id: `tr-${prev.id}-${curr.id}`,
      fromKeyframeId: prev.id,
      toKeyframeId: curr.id,
      type: curr.transition || 'none',
      durationFrames: curr.transition === 'none' ? 0 : Math.min(20, Math.max(6, Math.round((curr.durationFrames || 120) * 0.2))),
      trackId: 'fx',
    })
  }
  return list
}

function shouldDeriveTransitions(prevKeyframes: StudioKeyframe[], nextKeyframes: StudioKeyframe[]) {
  if (prevKeyframes.length !== nextKeyframes.length) return true
  for (let i = 0; i < nextKeyframes.length; i++) {
    if (prevKeyframes[i]?.id !== nextKeyframes[i]?.id) return true
  }
  return false
}

async function ensureDir() {
  if (!existsSync(DATA_DIR)) {
    await mkdir(DATA_DIR, { recursive: true })
  }
}

function projectPath(id: string) {
  return path.join(DATA_DIR, `${id}.json`)
}

async function writeProjectFileAtomic(filePath: string, project: StudioProject) {
  const tempPath = `${filePath}.tmp-${process.pid}-${Date.now()}`
  await writeFile(tempPath, JSON.stringify(project, null, 2), 'utf-8')
  await rename(tempPath, filePath)
}

async function waitForProjectMutations(id: string) {
  const pending = projectMutationQueues.get(id)
  if (!pending) return
  try {
    await pending
  } catch {
    // noop
  }
}

async function withProjectMutationLock<T>(id: string, task: () => Promise<T>): Promise<T> {
  const previous = projectMutationQueues.get(id) || Promise.resolve()
  let release!: () => void
  const current = new Promise<void>((resolve) => {
    release = resolve
  })
  const queued = previous.catch(() => {}).then(() => current)
  projectMutationQueues.set(id, queued)

  await previous.catch(() => {})

  try {
    return await task()
  } finally {
    release()
    if (projectMutationQueues.get(id) === queued) {
      projectMutationQueues.delete(id)
    }
  }
}

export async function createStudioProject(
  userId: string,
  title: string,
  options?: {
    description?: string
    aspectRatio?: StudioProject['aspectRatio']
    style?: StudioProject['style']
    scenarioContext?: {
      scenarioType?: string
      provider?: string
      searchQuery?: string
      timeWindow?: string
      inferenceReason?: string
      sources?: Array<{ title: string; url: string }>
    }
    keyframes?: StudioKeyframe[]
  }
): Promise<StudioProject> {
  await ensureDir()
  const id = `studio-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const now = new Date().toISOString()
  const defaultFrame: StudioKeyframe = {
    id: `frame-${Date.now()}`,
    order: 0,
    text: '',
    durationSeconds: 4,
    transition: 'fade',
  }
  const project: StudioProject = {
    id,
    title,
    ...(options?.description ? { description: options.description } : {}),
    agentActivity: [],
    ...(options?.scenarioContext ? { scenarioContext: options.scenarioContext } : {}),
    keyframes: ensureTimelineFields(options?.keyframes ?? [defaultFrame]),
    transitions: deriveTransitions(ensureTimelineFields(options?.keyframes ?? [defaultFrame])),
    tracks: DEFAULT_TRACKS,
    timelineVersion: 1,
    aspectRatio: options?.aspectRatio || '16:9',
    style: options?.style || 'cinematic',
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    userId,
  }
  await writeProjectFileAtomic(projectPath(id), project)
  return project
}

export async function readStudioProject(id: string): Promise<StudioProject | null> {
  await waitForProjectMutations(id)
  const p = projectPath(id)
  if (!existsSync(p)) return null
  const raw = await readFile(p, 'utf-8')
  return JSON.parse(raw) as StudioProject
}

export async function patchStudioProject(
  id: string,
  patch:
    | Partial<Omit<StudioProject, 'id' | 'createdAt' | 'userId'>>
    | ((current: StudioProject) => Partial<Omit<StudioProject, 'id' | 'createdAt' | 'userId'>>)
): Promise<StudioProject | null> {
  return withProjectMutationLock(id, async () => {
    const p = projectPath(id)
    if (!existsSync(p)) return null
    const raw = await readFile(p, 'utf-8')
    const project = JSON.parse(raw) as StudioProject
    const patchObj = typeof patch === 'function' ? patch(project) : patch
    const mergedKeyframes = patchObj.keyframes
      ? ensureTimelineFields(patchObj.keyframes as StudioKeyframe[])
      : project.keyframes
    const mergedTransitions = patchObj.transitions
      ? (patchObj.transitions as StudioTransitionEffect[])
      : patchObj.keyframes && shouldDeriveTransitions(project.keyframes, mergedKeyframes)
      ? deriveTransitions(mergedKeyframes)
      : (project.transitions?.length ? project.transitions : deriveTransitions(mergedKeyframes))
    const updated: StudioProject = {
      ...project,
      ...patchObj,
      keyframes: mergedKeyframes,
      transitions: mergedTransitions,
      tracks: patchObj.tracks ? (patchObj.tracks as StudioTimelineTrack[]) : project.tracks || DEFAULT_TRACKS,
      timelineVersion: patchObj.timelineVersion ? Number(patchObj.timelineVersion) : project.timelineVersion || 1,
      id: project.id,
      createdAt: project.createdAt,
      userId: project.userId,
      updatedAt: new Date().toISOString(),
    }
    await writeProjectFileAtomic(p, updated)
    return updated
  })
}

export async function listStudioProjects(userId: string): Promise<StudioProject[]> {
  await ensureDir()
  const files = await readdir(DATA_DIR)
  const projects: StudioProject[] = []
  for (const file of files) {
    if (!file.endsWith('.json') || file.includes('.tmp-')) continue
    try {
      const raw = await readFile(path.join(DATA_DIR, file), 'utf-8')
      const p = JSON.parse(raw) as StudioProject
      if (p.userId === userId) projects.push(p)
    } catch {
      // skip corrupt files
    }
  }
  return projects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function deleteStudioProject(id: string): Promise<boolean> {
  const p = projectPath(id)
  if (!existsSync(p)) return false
  await unlink(p)
  return true
}

/** 生成新关键帧 */
export function newKeyframe(order: number, init?: Partial<StudioKeyframe>): StudioKeyframe {
  const durationFrames = init?.durationFrames ?? Math.max(1, Math.round((init?.durationSeconds ?? 4) * TIMELINE_FPS))
  return {
    id: `frame-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    order,
    text: '',
    durationSeconds: Number((durationFrames / TIMELINE_FPS).toFixed(2)),
    durationFrames,
    startFrame: order * durationFrames,
    trackId: 'v1',
    layer: 0,
    transition: 'fade' as FrameTransition,
    ...init,
  }
}

/** 更新项目中的单个关键帧 */
export async function updateKeyframe(
  projectId: string,
  frameId: string,
  patch: Partial<StudioKeyframe>
): Promise<StudioProject | null> {
  const project = await readStudioProject(projectId)
  if (!project) return null
  const keyframes = project.keyframes.map((f) =>
    f.id === frameId ? { ...f, ...patch } : f
  )
  return patchStudioProject(projectId, { keyframes })
}

export async function appendStudioAgentActivity(
  projectId: string,
  log: StudioAgentActivityLog
): Promise<StudioProject | null> {
  return patchStudioProject(projectId, (current) => ({
    agentActivity: [...(current.agentActivity || []), log].slice(-MAX_AGENT_ACTIVITY_LOGS),
  }))
}

export async function replaceStudioAgentActivity(
  projectId: string,
  logs: StudioAgentActivityLog[]
): Promise<StudioProject | null> {
  return patchStudioProject(projectId, {
    agentActivity: logs.slice(-MAX_AGENT_ACTIVITY_LOGS),
  })
}
