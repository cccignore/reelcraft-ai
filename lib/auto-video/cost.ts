import { createHash } from 'crypto'
import { randomUUID } from 'crypto'
import { existsSync } from 'fs'
import { mkdir, readFile, rename, writeFile } from 'fs/promises'
import path from 'path'
import {
  AutoVideoCostBucket,
  AutoVideoCostTracking,
  AutoVideoCostUsageEvent,
  AutoVideoInput,
  AutoVideoStage,
} from '@/lib/auto-video/types'
import { patchAutoVideoJob } from '@/lib/auto-video/store'
import { getSqliteDb } from '@/lib/db/sqlite'

const costDailyDir = path.join(process.cwd(), '.data', 'cost-daily')
const dailyWriteQueues = new Map<string, Promise<void>>()

interface DailyCostSummary {
  date: string
  currency: 'USD'
  totalInputTokens: number
  totalOutputTokens: number
  totalTokens: number
  totalCostUsd: number
  eventCount: number
  byStage: Record<string, AutoVideoCostBucket>
  byModel: Record<string, AutoVideoCostBucket>
  processedBillingKeys: string[]
}

export interface AutoVideoDailyCostSummary {
  date: string
  currency: 'USD'
  totalInputTokens: number
  totalOutputTokens: number
  totalTokens: number
  totalCostUsd: number
  eventCount: number
}

export interface AutoVideoUserDailyUsageSummary {
  date: string
  userId: string
  totalInputTokens: number
  totalOutputTokens: number
  totalTokens: number
  totalCostUsd: number
  eventCount: number
}

export interface AutoVideoUserQuotaSummary {
  userId: string
  date: string
  dailyLimitUsd: number
  hardBlock: boolean
  usedCostUsd: number
  remainingUsd: number
  eventCount: number
}

export interface SetUserQuotaInput {
  userId: string
  dailyLimitUsd: number
  hardBlock?: boolean
  operator: string
  action?: 'set_limit' | 'add_limit' | 'reset_limit' | 'set_default'
  deltaUsd?: number
  metadata?: Record<string, string | number | boolean>
}

const DEFAULT_DAILY_LIMIT_USD = toNumber(process.env.AUTO_VIDEO_USER_DAILY_LIMIT_USD || 20)

async function getDefaultDailyLimitUsd() {
  const db = await getSqliteDb()
  const row = (await db.get(
    `
    SELECT daily_limit_usd
    FROM quota_defaults
    WHERE id = 1
    LIMIT 1
  `
  )) as { daily_limit_usd: number } | undefined
  return normalizeLimitUsd(Number(row?.daily_limit_usd ?? DEFAULT_DAILY_LIMIT_USD))
}

interface UsageFromResponse {
  inputTokens: number
  outputTokens: number
  totalTokens: number
  hasUsage: boolean
}

function nowISO() {
  return new Date().toISOString()
}

function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

function dailyFilePath(date: string) {
  return path.join(costDailyDir, `${date}.json`)
}

async function ensureCostDailyDir() {
  if (!existsSync(costDailyDir)) {
    await mkdir(costDailyDir, { recursive: true })
  }
}

function newBucket(): AutoVideoCostBucket {
  return {
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    costUsd: 0,
    eventCount: 0,
  }
}

function addToBucket(bucket: AutoVideoCostBucket, event: AutoVideoCostUsageEvent) {
  bucket.inputTokens += event.inputTokens
  bucket.outputTokens += event.outputTokens
  bucket.totalTokens += event.totalTokens
  bucket.costUsd += event.costUsd
  bucket.eventCount += 1
}

function toNumber(input: any) {
  const n = Number(input)
  return Number.isFinite(n) ? n : 0
}

function roundUsd(value: number) {
  return Number(value.toFixed(8))
}

function baseTextTokenEstimate(text: string) {
  return Math.max(1, Math.ceil(text.length / 2))
}

function normalizeLimitUsd(value: number) {
  return Math.max(0, roundUsd(value))
}

export function estimateCostUsd(params: {
  model: string
  inputTokens: number
  outputTokens: number
  durationSeconds?: number
}) {
  const model = params.model.toLowerCase()

  if (model.includes('gemini-2.5-flash')) {
    const inputPer1k = toNumber(process.env.AUTO_VIDEO_COST_GEMINI_FLASH_INPUT_PER_1K || 0.00035)
    const outputPer1k = toNumber(process.env.AUTO_VIDEO_COST_GEMINI_FLASH_OUTPUT_PER_1K || 0.00105)
    return roundUsd((params.inputTokens / 1000) * inputPer1k + (params.outputTokens / 1000) * outputPer1k)
  }

  if (model.includes('nano-banana')) {
    const perCall = toNumber(process.env.AUTO_VIDEO_COST_IMAGE_PER_CALL_USD || 0.015)
    return roundUsd(perCall)
  }

  if (model.includes('veo')) {
    const perSecond = toNumber(process.env.AUTO_VIDEO_COST_VIDEO_PER_SECOND_USD || 0.08)
    const duration = Math.max(1, Number(params.durationSeconds || 0))
    return roundUsd(duration * perSecond)
  }

  const genericInputPer1k = toNumber(process.env.AUTO_VIDEO_COST_GENERIC_INPUT_PER_1K || 0.0003)
  const genericOutputPer1k = toNumber(process.env.AUTO_VIDEO_COST_GENERIC_OUTPUT_PER_1K || 0.0006)
  return roundUsd((params.inputTokens / 1000) * genericInputPer1k + (params.outputTokens / 1000) * genericOutputPer1k)
}

export function estimateJobMinimumCostUsd(input: Pick<AutoVideoInput, 'shotCount' | 'targetDurationSeconds' | 'videoModel' | 'imageModel'>) {
  const scriptEstimate = estimateCostUsd({
    model: 'gemini-2.5-flash',
    inputTokens: 600,
    outputTokens: 300,
  })
  const storyboardEstimate = estimateCostUsd({
    model: input.imageModel,
    inputTokens: 200,
    outputTokens: 0,
  })
  const panelImagesEstimate = input.shotCount * estimateCostUsd({
    model: input.imageModel,
    inputTokens: 150,
    outputTokens: 0,
  })
  const videoEstimate = estimateCostUsd({
    model: input.videoModel,
    inputTokens: 0,
    outputTokens: 0,
    durationSeconds: input.targetDurationSeconds,
  })
  return roundUsd(scriptEstimate + storyboardEstimate + panelImagesEstimate + videoEstimate)
}

export function buildBillingKey(parts: Array<string | number | undefined | null>) {
  const raw = parts
    .filter((p) => p !== undefined && p !== null)
    .map((p) => String(p))
    .join('|')
  return createHash('sha1').update(raw).digest('hex')
}

function extractUsageFromResponse(response: any): UsageFromResponse {
  const usage = response?.usageMetadata || response?.response?.usageMetadata || null
  if (!usage) {
    return { inputTokens: 0, outputTokens: 0, totalTokens: 0, hasUsage: false }
  }
  const inputTokens = toNumber(usage.promptTokenCount) + toNumber(usage.cachedContentTokenCount)
  const outputTokens = toNumber(usage.candidatesTokenCount)
  const totalTokens = toNumber(usage.totalTokenCount) || inputTokens + outputTokens
  return { inputTokens, outputTokens, totalTokens, hasUsage: totalTokens > 0 }
}

function hydrateTracking(base?: AutoVideoCostTracking): AutoVideoCostTracking {
  return (
    base || {
      currency: 'USD',
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalTokens: 0,
      totalCostUsd: 0,
      byStage: {},
      byModel: {},
      events: [],
      billingStatus: 'pending',
    }
  )
}

async function runDailyQueue<T>(date: string, task: () => Promise<T>) {
  const previous = dailyWriteQueues.get(date) || Promise.resolve()
  const run = previous.then(task)
  const tail = run.then(
    () => undefined,
    () => undefined
  )
  dailyWriteQueues.set(date, tail)
  try {
    return await run
  } finally {
    if (dailyWriteQueues.get(date) === tail) {
      dailyWriteQueues.delete(date)
    }
  }
}

async function appendDaily(event: AutoVideoCostUsageEvent) {
  const date = event.createdAt.slice(0, 10) || todayKey()
  await ensureCostDailyDir()
  await runDailyQueue(date, async () => {
    const file = dailyFilePath(date)
    let summary: DailyCostSummary
    if (existsSync(file)) {
      const raw = await readFile(file, 'utf-8')
      summary = JSON.parse(raw) as DailyCostSummary
    } else {
      summary = {
        date,
        currency: 'USD',
        totalInputTokens: 0,
        totalOutputTokens: 0,
        totalTokens: 0,
        totalCostUsd: 0,
        eventCount: 0,
        byStage: {},
        byModel: {},
        processedBillingKeys: [],
      }
    }

    if (summary.processedBillingKeys.includes(event.billingKey)) {
      return
    }

    summary.totalInputTokens += event.inputTokens
    summary.totalOutputTokens += event.outputTokens
    summary.totalTokens += event.totalTokens
    summary.totalCostUsd = roundUsd(summary.totalCostUsd + event.costUsd)
    summary.eventCount += 1

    if (!summary.byStage[event.stage]) summary.byStage[event.stage] = newBucket()
    if (!summary.byModel[event.model]) summary.byModel[event.model] = newBucket()
    addToBucket(summary.byStage[event.stage], event)
    addToBucket(summary.byModel[event.model], event)
    summary.processedBillingKeys.push(event.billingKey)

    const temp = `${file}.${Date.now()}-${Math.random().toString(36).slice(2, 8)}.tmp`
    await writeFile(temp, JSON.stringify(summary, null, 2), 'utf-8')
    await rename(temp, file)
  })
}

async function appendUserDailyInDb(userId: string, jobId: string, event: AutoVideoCostUsageEvent) {
  const db = await getSqliteDb()
  const date = event.createdAt.slice(0, 10) || todayKey()

  const eventResult = await db.run(
    `
    INSERT OR IGNORE INTO usage_events (
      billing_key, user_id, job_id, stage, operation, model, estimated,
      input_tokens, output_tokens, total_tokens, cost_usd, date_key, metadata_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
    event.billingKey,
    userId,
    jobId,
    event.stage,
    event.operation,
    event.model,
    event.estimated ? 1 : 0,
    event.inputTokens,
    event.outputTokens,
    event.totalTokens,
    event.costUsd,
    date,
    JSON.stringify(event.metadata || {}),
    event.createdAt
  )

  if (!eventResult || Number((eventResult as any).changes || 0) === 0) {
    return
  }

  await db.run(
    `
    INSERT INTO user_usage_daily (
      user_id, date_key, input_tokens, output_tokens, total_tokens, total_cost_usd, event_count, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(user_id, date_key) DO UPDATE SET
      input_tokens = input_tokens + excluded.input_tokens,
      output_tokens = output_tokens + excluded.output_tokens,
      total_tokens = total_tokens + excluded.total_tokens,
      total_cost_usd = total_cost_usd + excluded.total_cost_usd,
      event_count = event_count + 1,
      updated_at = excluded.updated_at
  `,
    userId,
    date,
    event.inputTokens,
    event.outputTokens,
    event.totalTokens,
    event.costUsd,
    nowISO()
  )
}

export async function getDailyCostSummary(date = todayKey()): Promise<AutoVideoDailyCostSummary> {
  await ensureCostDailyDir()
  const file = dailyFilePath(date)
  if (!existsSync(file)) {
    return {
      date,
      currency: 'USD',
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalTokens: 0,
      totalCostUsd: 0,
      eventCount: 0,
    }
  }

  const raw = await readFile(file, 'utf-8')
  const data = JSON.parse(raw) as DailyCostSummary
  return {
    date: data.date,
    currency: data.currency,
    totalInputTokens: data.totalInputTokens,
    totalOutputTokens: data.totalOutputTokens,
    totalTokens: data.totalTokens,
    totalCostUsd: data.totalCostUsd,
    eventCount: data.eventCount,
  }
}

export async function getUserDailyUsageSummary(userId: string, date = todayKey()): Promise<AutoVideoUserDailyUsageSummary> {
  const db = await getSqliteDb()
  const row = (await db.get(
    `
    SELECT user_id, date_key, input_tokens, output_tokens, total_tokens, total_cost_usd, event_count
    FROM user_usage_daily
    WHERE user_id = ? AND date_key = ?
    LIMIT 1
  `,
    userId,
    date
  )) as
    | {
        user_id: string
        date_key: string
        input_tokens: number
        output_tokens: number
        total_tokens: number
        total_cost_usd: number
        event_count: number
      }
    | undefined

  if (!row) {
    return {
      date,
      userId,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalTokens: 0,
      totalCostUsd: 0,
      eventCount: 0,
    }
  }

  return {
    date: row.date_key,
    userId: row.user_id,
    totalInputTokens: Number(row.input_tokens || 0),
    totalOutputTokens: Number(row.output_tokens || 0),
    totalTokens: Number(row.total_tokens || 0),
    totalCostUsd: Number(row.total_cost_usd || 0),
    eventCount: Number(row.event_count || 0),
  }
}

export async function getUserQuota(userId: string) {
  const db = await getSqliteDb()
  const defaultLimitUsd = await getDefaultDailyLimitUsd()
  const row = (await db.get(
    `
    SELECT user_id, daily_limit_usd, hard_block
    FROM user_quota_daily
    WHERE user_id = ?
    LIMIT 1
  `,
    userId
  )) as
    | {
        user_id: string
        daily_limit_usd: number
        hard_block: number
      }
    | undefined

  if (!row) {
    return {
      userId,
      dailyLimitUsd: defaultLimitUsd,
      hardBlock: true,
      hasOverride: false,
    }
  }

  return {
    userId: row.user_id,
    dailyLimitUsd: normalizeLimitUsd(
      row.daily_limit_usd === null || row.daily_limit_usd === undefined
        ? defaultLimitUsd
        : Number(row.daily_limit_usd)
    ),
    hardBlock: Number(row.hard_block || 0) === 1,
    hasOverride: true,
  }
}

export async function getUserRemaining(userId: string, date = todayKey()): Promise<AutoVideoUserQuotaSummary> {
  const [usage, quota] = await Promise.all([getUserDailyUsageSummary(userId, date), getUserQuota(userId)])
  const used = roundUsd(Number(usage.totalCostUsd || 0))
  const limit = normalizeLimitUsd(
    quota.dailyLimitUsd === null || quota.dailyLimitUsd === undefined
      ? DEFAULT_DAILY_LIMIT_USD
      : Number(quota.dailyLimitUsd)
  )
  const remaining = roundUsd(Math.max(0, limit - used))

  return {
    userId,
    date,
    dailyLimitUsd: limit,
    hardBlock: Boolean(quota.hardBlock),
    usedCostUsd: used,
    remainingUsd: remaining,
    eventCount: usage.eventCount,
  }
}

export async function setUserQuota(input: SetUserQuotaInput) {
  const db = await getSqliteDb()
  const now = nowISO()
  const dailyLimitUsd = normalizeLimitUsd(input.dailyLimitUsd)
  const hardBlock = input.hardBlock === undefined ? true : Boolean(input.hardBlock)

  await db.run(
    `
    INSERT INTO user_quota_daily (user_id, daily_limit_usd, hard_block, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      daily_limit_usd = excluded.daily_limit_usd,
      hard_block = excluded.hard_block,
      updated_at = excluded.updated_at
  `,
    input.userId,
    dailyLimitUsd,
    hardBlock ? 1 : 0,
    now
  )

  await db.run(
    `
    INSERT INTO quota_events (
      id, user_id, operator, action, delta_usd, snapshot_limit_usd, metadata_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `,
    randomUUID(),
    input.userId,
    input.operator,
    input.action || 'set_limit',
    input.deltaUsd ?? null,
    dailyLimitUsd,
    JSON.stringify(input.metadata || {}),
    now
  )

  return getUserQuota(input.userId)
}

export async function resetUserQuota(userId: string, operator: string) {
  const db = await getSqliteDb()
  const now = nowISO()
  const defaultLimitUsd = await getDefaultDailyLimitUsd()

  await db.run(`DELETE FROM user_quota_daily WHERE user_id = ?`, userId)
  await db.run(
    `
    INSERT INTO quota_events (
      id, user_id, operator, action, delta_usd, snapshot_limit_usd, metadata_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `,
    randomUUID(),
    userId,
    operator,
    'reset_limit',
    null,
    defaultLimitUsd,
    JSON.stringify({}),
    now
  )

  return getUserQuota(userId)
}

export async function setDefaultDailyLimit(limitUsd: number, operator: string) {
  const db = await getSqliteDb()
  const now = nowISO()
  const normalized = normalizeLimitUsd(limitUsd)
  await db.run(
    `
    INSERT INTO quota_defaults (id, daily_limit_usd, updated_at)
    VALUES (1, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      daily_limit_usd = excluded.daily_limit_usd,
      updated_at = excluded.updated_at
  `,
    normalized,
    now
  )

  await db.run(
    `
    INSERT INTO quota_events (
      id, user_id, operator, action, delta_usd, snapshot_limit_usd, metadata_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `,
    randomUUID(),
    '__default__',
    operator,
    'set_default',
    null,
    normalized,
    JSON.stringify({}),
    now
  )

  return normalized
}

export async function assertUserWithinDailyQuota(params: {
  userId?: string
  stage: AutoVideoStage
  operation: string
  model: string
  promptText?: string
  referenceImageCount?: number
  durationSeconds?: number
  reserveUsd?: number
}) {
  if (!params.userId) return null

  const summary = await getUserRemaining(params.userId)
  const estimatedInput =
    baseTextTokenEstimate(params.promptText || '') + Math.max(0, Number(params.referenceImageCount || 0)) * 256
  const estimatedCost = roundUsd(
    Number(params.reserveUsd || 0) +
      estimateCostUsd({
        model: params.model,
        inputTokens: estimatedInput,
        outputTokens: 0,
        durationSeconds: params.durationSeconds,
      })
  )

  if (summary.hardBlock && summary.usedCostUsd + estimatedCost > summary.dailyLimitUsd) {
    const err = new Error(
      `quota_exceeded_daily: 今日额度已用 $${summary.usedCostUsd.toFixed(4)} / $${summary.dailyLimitUsd.toFixed(
        4
      )}，当前步骤预估增加 $${estimatedCost.toFixed(4)}，请联系管理员调整额度。`
    )
    ;(err as any).code = 'quota_exceeded_daily'
    ;(err as any).quota = {
      ...summary,
      estimatedCostUsd: estimatedCost,
      stage: params.stage,
      operation: params.operation,
      model: params.model,
    }
    throw err
  }

  return {
    ...summary,
    estimatedCostUsd: estimatedCost,
  }
}

export async function recordModelUsage(params: {
  jobId: string
  userId?: string
  stage: AutoVideoStage
  operation: string
  model: string
  billingKey: string
  response?: any
  promptText?: string
  referenceImageCount?: number
  durationSeconds?: number
  metadata?: Record<string, string | number | boolean>
}) {
  const usage = extractUsageFromResponse(params.response)
  const estimatedInput = baseTextTokenEstimate(params.promptText || '') + Math.max(0, Number(params.referenceImageCount || 0)) * 256
  const inputTokens = usage.hasUsage ? usage.inputTokens : estimatedInput
  const outputTokens = usage.hasUsage ? usage.outputTokens : 0
  const totalTokens = usage.hasUsage ? usage.totalTokens : inputTokens + outputTokens
  const estimated = !usage.hasUsage
  const costUsd = estimateCostUsd({
    model: params.model,
    inputTokens,
    outputTokens,
    durationSeconds: params.durationSeconds,
  })

  const event: AutoVideoCostUsageEvent = {
    billingKey: params.billingKey,
    createdAt: nowISO(),
    stage: params.stage,
    operation: params.operation,
    model: params.model,
    estimated,
    inputTokens,
    outputTokens,
    totalTokens,
    costUsd,
    metadata: params.metadata,
  }

  event.metadata = {
    ...(event.metadata || {}),
    jobId: params.jobId,
    userId: params.userId || '',
  }

  const patched = await patchAutoVideoJob(params.jobId, (job) => {
    const cost = hydrateTracking(job.cost)
    if (cost.events.some((e) => e.billingKey === event.billingKey)) {
      job.cost = cost
      return job
    }

    cost.events.push(event)
    cost.totalInputTokens += event.inputTokens
    cost.totalOutputTokens += event.outputTokens
    cost.totalTokens += event.totalTokens
    cost.totalCostUsd = roundUsd(cost.totalCostUsd + event.costUsd)

    if (!cost.byStage[event.stage]) cost.byStage[event.stage] = newBucket()
    if (!cost.byModel[event.model]) cost.byModel[event.model] = newBucket()
    addToBucket(cost.byStage[event.stage], event)
    addToBucket(cost.byModel[event.model], event)

    job.cost = cost
    return job
  })

  if (!patched) {
    return
  }

  const hasEvent = patched.cost?.events?.some((e) => e.billingKey === event.billingKey)
  if (hasEvent) {
    await appendDaily(event)
    if (params.userId) {
      await appendUserDailyInDb(params.userId, params.jobId, event)
    }
  }
}
