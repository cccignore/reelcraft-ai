import { mkdir, readFile, rename, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import { AutoVideoInput, AutoVideoJob, AutoVideoParamAlignment } from '@/lib/auto-video/types'

const jobsDir = path.join(process.cwd(), '.data', 'auto-video-jobs')
const outputDir = path.join(process.cwd(), 'public', 'generated-videos', 'auto-jobs')
const jobWriteQueues = new Map<string, Promise<void>>()

function now() {
  return new Date().toISOString()
}

export async function ensureAutoVideoDirs() {
  if (!existsSync(jobsDir)) {
    await mkdir(jobsDir, { recursive: true })
  }
  if (!existsSync(outputDir)) {
    await mkdir(outputDir, { recursive: true })
  }
}

export function jobFilePath(jobId: string) {
  return path.join(jobsDir, `${jobId}.json`)
}

export function jobOutputPath(jobId: string) {
  return path.join(outputDir, jobId)
}

export function toPublicUrl(absolutePath: string) {
  const rel = path.relative(path.join(process.cwd(), 'public'), absolutePath)
  return `/${rel.replaceAll(path.sep, '/')}`
}

export function toJobArtifactApiUrl(jobId: string, absolutePath: string) {
  const base = jobOutputPath(jobId)
  const rel = path.relative(base, absolutePath).replaceAll(path.sep, '/')
  return `/api/auto-video-jobs/${jobId}/artifacts/${rel}`
}

export async function createAutoVideoJob(
  input: AutoVideoInput,
  alignment?: AutoVideoParamAlignment,
  userId?: string
): Promise<AutoVideoJob> {
  await ensureAutoVideoDirs()
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const job: AutoVideoJob = {
    id,
    userId,
    status: 'queued',
    stage: 'queued',
    progress: 0,
    createdAt: now(),
    updatedAt: now(),
    input,
    paramAlignment:
      alignment || {
        requested: {
          ...input,
          totalDurationSeconds: input.targetDurationSeconds,
        },
        effective: {
          ...input,
          totalDurationSeconds: input.targetDurationSeconds,
        },
        adjustments: [],
      },
    artifacts: {},
    cost: {
      currency: 'USD',
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalTokens: 0,
      totalCostUsd: 0,
      byStage: {},
      byModel: {},
      events: [],
      billingStatus: 'pending',
    },
    metrics: {
      currentStageStartedAt: now(),
      stageElapsedSeconds: 0,
      stageDurations: {},
      retrySummary: {},
      estimatedRemainingSeconds: 0,
      totalShots: input.shotCount,
      completedShotsByStage: {
        images: 0,
        videos: 0,
      },
      stageAverageShotSeconds: {
        images: 0,
        videos: 0,
      },
    },
    logs: ['任务已创建，等待执行'],
  }
  await writeAutoVideoJob(job)
  return job
}

export async function readAutoVideoJob(jobId: string): Promise<AutoVideoJob | null> {
  const file = jobFilePath(jobId)
  if (!existsSync(file)) return null
  const raw = await readFile(file, 'utf-8')
  return JSON.parse(raw) as AutoVideoJob
}

export async function writeAutoVideoJob(job: AutoVideoJob) {
  await ensureAutoVideoDirs()
  job.updatedAt = now()
  const file = jobFilePath(job.id)
  const temp = `${file}.${Date.now()}-${Math.random().toString(36).slice(2, 8)}.tmp`
  await writeFile(temp, JSON.stringify(job, null, 2), 'utf-8')
  await rename(temp, file)
}

async function runJobPatchInQueue<T>(jobId: string, task: () => Promise<T>): Promise<T> {
  const previous = jobWriteQueues.get(jobId) || Promise.resolve()
  const run = previous.then(task)
  const tail = run.then(
    () => undefined,
    () => undefined
  )

  jobWriteQueues.set(jobId, tail)

  try {
    return await run
  } finally {
    if (jobWriteQueues.get(jobId) === tail) {
      jobWriteQueues.delete(jobId)
    }
  }
}

export async function patchAutoVideoJob(
  jobId: string,
  updater: (job: AutoVideoJob) => AutoVideoJob
) {
  return runJobPatchInQueue(jobId, async () => {
    const current = await readAutoVideoJob(jobId)
    if (!current) return null
    const next = updater(current)
    await writeAutoVideoJob(next)
    return next
  })
}
