import { copyFile, mkdir, readFile, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { GoogleGenAI } from '@google/genai'
import { createAIClient, resolveModelName, downloadGeneratedVideo } from '@/lib/ai-provider'
import { ProxyAgent, setGlobalDispatcher } from 'undici'
import {
  jobOutputPath,
  patchAutoVideoJob,
  readAutoVideoJob,
  toJobArtifactApiUrl,
} from '@/lib/auto-video/store'
import { AutoVideoStage, StoryboardSpec } from '@/lib/auto-video/types'
import { getVideoDurationBounds } from '@/lib/auto-video/model-config'
import { assertUserWithinDailyQuota, buildBillingKey, recordModelUsage } from '@/lib/auto-video/cost'

const execFileAsync = promisify(execFile)
const runningJobs = new Set<string>()

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function nowISO() {
  return new Date().toISOString()
}

function toSeconds(startAt: string) {
  const ms = Date.now() - new Date(startAt).getTime()
  return Math.max(0, Math.round(ms / 1000))
}

function stageEtaSeconds(stage: AutoVideoStage, shotCount: number) {
  switch (stage) {
    case 'queued':
      return 8
    case 'script':
      return 18
    case 'storyboard':
      return 25
    case 'images':
      return Math.max(20, shotCount * 18)
    case 'videos':
      return Math.max(45, shotCount * 70)
    case 'concat':
      return 15
    case 'completed':
    case 'failed':
      return 0
    default:
      return 0
  }
}

const stageEtaOrder: AutoVideoStage[] = ['queued', 'script', 'storyboard', 'images', 'videos', 'concat']

function remainingEtaFromStage(stage: AutoVideoStage, shotCount: number) {
  const startIndex = stageEtaOrder.indexOf(stage)
  if (startIndex < 0) return 0
  return stageEtaOrder.slice(startIndex).reduce((acc, s) => acc + stageEtaSeconds(s, shotCount), 0)
}

function classifyError(error: any) {
  const message = String(error?.message || error || '')
  const lower = message.toLowerCase()
  if ((error as any)?.code === 'quota_exceeded_daily' || lower.includes('quota_exceeded_daily')) {
    return 'quota_exceeded_daily'
  }
  if (lower.includes('content_policy_real_person_risk') || lower.includes('real_person_risk')) {
    return 'content_policy_real_person_risk'
  }
  if (lower.includes('durationseconds') && lower.includes('out of bound')) {
    return 'video_duration_out_of_bound'
  }
  if (lower.includes('enoent') || lower.includes('eacces') || lower.includes('rename')) {
    return 'file_io_error'
  }
  if (lower.includes('not_found') && (lower.includes('predictlongrunning') || lower.includes('model'))) {
    return 'model_not_available'
  }
  if (
    lower.includes('third-party content providers') ||
    lower.includes('"code":3') ||
    lower.includes('policy') ||
    lower.includes('copyright') ||
    lower.includes('trademark')
  ) {
    return 'content_policy_third_party'
  }
  if (lower.includes('429') || lower.includes('resource_exhausted')) return 'quota_429'
  if (lower.includes('fetch failed') || lower.includes('econnreset')) return 'network_fetch_failed'
  if (lower.includes('timeout') || lower.includes('timedout')) return 'timeout'
  return 'unknown'
}

function toUserFacingError(error: any) {
  const message = String(error?.message || error || '')
  const lower = message.toLowerCase()
  if ((error as any)?.code === 'quota_exceeded_daily' || lower.includes('quota_exceeded_daily')) {
    return '今日账号预算已达上限，已自动停止真实模型调用。请联系管理员在 CLI 中调整每日额度后重试。'
  }
  if (lower.includes('content_policy_real_person_risk') || lower.includes('real_person_risk')) {
    return '分镜图出现疑似真人/写实人像风险，已触发保护策略。请改为卡通、插画、吉祥物或纯场景描述后重试。'
  }
  if (lower.includes('durationseconds') && lower.includes('out of bound')) {
    return '视频片段时长超出当前模型支持范围，系统将自动校正后重试。'
  }
  if (lower.includes('not_found') && (lower.includes('predictlongrunning') || lower.includes('model'))) {
    return '当前账号/地区暂不支持所选视频模型，请切换到 Veo 2.0 后重试。'
  }
  if (lower.includes('enoent') || lower.includes('eacces') || lower.includes('rename')) {
    return '任务文件写入异常，请点击恢复执行重试。'
  }
  if (
    lower.includes('third-party content providers') ||
    lower.includes('"code":3') ||
    lower.includes('policy') ||
    lower.includes('copyright') ||
    lower.includes('trademark')
  ) {
    return '视频生成被内容策略拦截：当前提示词可能包含受版权/商标保护角色。请改用原创角色描述后重试。'
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return 'API 配额已用尽（429）。请检查计费与用量，或稍后再试。详见：https://ai.google.dev/gemini-api/docs/rate-limits'
  }
  return message || '任务失败'
}

function errorActionsByType(errorType: string) {
  switch (errorType) {
    case 'quota_exceeded_daily':
      return ['联系管理员调整每日额度（默认 20 USD）', '切换 DRY RUN 先完成流程调试', '次日额度重置后再发起真实生成']
    case 'content_policy_real_person_risk':
      return ['避免真人、名人、写实人脸描述', '改用卡通人物/吉祥物/信息图风格', '若必须展示人物，请明确“插画风、非写实”']
    case 'quota_429':
      return ['等待 1-3 分钟后重试', '降低分镜数量或总时长', '避开高峰时段再生成']
    case 'network_fetch_failed':
      return ['检查网络或代理状态', '点击恢复执行继续任务', '若多次失败可减少分镜数量']
    case 'timeout':
      return ['减少分镜数量（如 6 -> 3）', '缩短总时长（如 30s -> 16s）', '点击恢复执行继续任务']
    case 'video_duration_out_of_bound':
      return ['系统会自动校正到模型支持时长后重试', '若仍失败请降低分镜数或切换模型', '点击恢复执行继续任务']
    case 'content_policy_third_party':
      return ['移除受版权/商标保护角色名称', '改为原创角色描述后重试', '先用 AI 改写再生成']
    case 'model_not_available':
      return ['切换到 Veo 2.0 模型', '点击恢复执行自动续跑', '检查账号地区可用模型']
    case 'file_io_error':
      return ['点击恢复执行继续任务', '避免同时并发触发大量任务', '重试前确认磁盘可写']
    default:
      return ['点击恢复执行重试', '若重复失败请降低分镜/时长', '保留失败日志便于排查']
  }
}

function isModelNotAvailableError(error: any) {
  const lower = String(error?.message || error || '').toLowerCase()
  return (
    (lower.includes('not_found') || lower.includes('not found')) &&
    (lower.includes('predictlongrunning') ||
      lower.includes('models/veo-3.1-fast-generate-preview') ||
      lower.includes('models/veo-3.1-fast') ||
      lower.includes('model'))
  )
}

function processLog(jobId: string, stage: AutoVideoStage, message: string, shotIndex?: number, extra?: string) {
  const shotTag = typeof shotIndex === 'number' ? `[shot-${shotIndex}]` : ''
  const suffix = extra ? ` | ${extra}` : ''
  console.log(`[${jobId}][${stage}]${shotTag} ${message}${suffix}`)
}

function usageBillingKey(params: {
  executionId: string
  jobId: string
  stage: AutoVideoStage
  operation: string
  model: string
  ref?: string
  shotIndex?: number
}) {
  return buildBillingKey([
    params.executionId,
    params.jobId,
    params.stage,
    params.operation,
    params.model,
    params.ref,
    params.shotIndex,
  ])
}

function resolveRunMode(inputMode?: 'live' | 'dry_run') {
  if (inputMode) return inputMode
  const envDryDefault =
    process.env.AUTO_VIDEO_DRY_RUN_DEFAULT !== undefined
      ? process.env.AUTO_VIDEO_DRY_RUN_DEFAULT === 'true'
      : process.env.NODE_ENV !== 'production'
  return envDryDefault ? 'dry_run' : 'live'
}

function dryRunColorPngBuffer() {
  return Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8AABYMBg2l9Vm4AAAAASUVORK5CYII=',
    'base64'
  )
}

async function writeDryRunImage(outPath: string) {
  await writeFile(outPath, dryRunColorPngBuffer())
}

async function writeDryRunStoryboardGrid(outPath: string) {
  const fallback = path.join(process.cwd(), 'public', 'images', 'mockup-image-01.jpg')
  if (existsSync(fallback)) {
    await copyFile(fallback, outPath)
    return
  }
  await writeDryRunImage(outPath)
}

async function writeDryRunVideoClip(outPath: string, durationSeconds: number) {
  const duration = Math.max(1, Math.round(durationSeconds || 1))
  await execFileAsync('ffmpeg', [
    '-y',
    '-f',
    'lavfi',
    '-i',
    `color=c=black:s=1280x720:d=${duration}`,
    '-vf',
    'format=yuv420p',
    outPath,
  ])
}

function buildDryRunScript(theme: string, shotCount: number, targetDurationSeconds: number, minShotSeconds: number, maxShotSeconds: number): StoryboardSpec {
  const baseDuration = Math.max(minShotSeconds, Math.min(maxShotSeconds, Math.round(targetDurationSeconds / shotCount)))
  const shots = Array.from({ length: shotCount }).map((_, i) => ({
    index: i + 1,
    scene: `[DRY RUN] ${theme} - 镜头 ${i + 1}`,
    camera: '中景稳定镜头',
    motion: '缓慢推进，节奏平稳',
    prompt: `[DRY RUN] ${theme}，镜头 ${i + 1}，非真实生成，仅流程验证`,
    durationSeconds: baseDuration,
  }))
  return {
    title: '[DRY RUN] 自动生成视频',
    summary: theme,
    style: 'dry-run-placeholder',
    characterAnchor: 'DRY_RUN_ANCHOR',
    shots,
  }
}

function buildAdjustment(
  code: string,
  reason: string,
  stage: AutoVideoStage,
  from?: string | number,
  to?: string | number
) {
  return {
    code,
    reason,
    stage,
    from,
    to,
    at: nowISO(),
  }
}

async function recordRetryMetric(
  jobId: string,
  stage: AutoVideoStage,
  label: string,
  attempt: number,
  maxRetries: number,
  error: any,
  shotIndex?: number
) {
  const errorText = String(error?.message || error || '').slice(0, 240)
  processLog(
    jobId,
    stage,
    `${label} retry`,
    shotIndex,
    `retry=${attempt}/${maxRetries} error=${classifyError(error)}:${errorText}`
  )
  await patchAutoVideoJob(jobId, (job) => {
    const summary = job.metrics?.retrySummary || {}
    const prev = summary[label]
    summary[label] = {
      attempts: Math.max(prev?.attempts || 0, attempt),
      lastError: errorText,
    }
    job.metrics = {
      ...job.metrics,
      retrySummary: summary,
    }
    return job
  })
}

function isRetriableError(error: any) {
  const message = String(error?.message || error || '').toLowerCase()
  // 429 配额用尽不重试，直接终止并提示用户
  if (message.includes('429') || message.includes('resource_exhausted')) return false
  return (
    message.includes('fetch failed') ||
    message.includes('econnreset') ||
    message.includes('etimedout') ||
    message.includes('timeout') ||
    message.includes('temporar') ||
    message.includes('503') ||
    message.includes('502')
  )
}

async function withRetry<T>(
  task: () => Promise<T>,
  options?: {
    retries?: number
    baseDelayMs?: number
    label?: string
    onRetry?: (attempt: number, maxRetries: number, error: any) => Promise<void> | void
  }
): Promise<T> {
  const retries = options?.retries ?? 4
  const baseDelayMs = options?.baseDelayMs ?? 2000
  let lastError: any

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await task()
    } catch (error: any) {
      lastError = error
      const canRetry = attempt < retries && isRetriableError(error)
      if (!canRetry) {
        throw error
      }
      if (options?.onRetry) {
        await options.onRetry(attempt, retries, error)
      }
      const delay = baseDelayMs * attempt
      await sleep(delay)
    }
  }

  throw lastError || new Error(options?.label ? `${options.label} failed` : 'Retry task failed')
}

const proxyUrl = process.env.HTTP_PROXY || process.env.HTTPS_PROXY || ''
if (proxyUrl) {
  setGlobalDispatcher(new ProxyAgent(proxyUrl))
}

function stageProgress(stage: AutoVideoStage) {
  switch (stage) {
    case 'queued':
      return 0
    case 'script':
      return 15
    case 'storyboard':
      return 30
    case 'images':
      return 50
    case 'videos':
      return 75
    case 'concat':
      return 92
    case 'completed':
    case 'failed':
      return 100
    default:
      return 0
  }
}

async function setStage(jobId: string, stage: AutoVideoStage, log: string) {
  const stageStart = nowISO()
  await patchAutoVideoJob(jobId, (job) => {
    const previousStage = job.stage
    const previousStart = job.metrics?.currentStageStartedAt
    const stageDurations = { ...(job.metrics?.stageDurations || {}) }
    if (previousStart && previousStage && previousStage !== stage) {
      stageDurations[previousStage] = toSeconds(previousStart)
    }

    job.stage = stage
    if (stage !== 'failed' && stage !== 'completed') {
      job.status = 'running'
      job.resumable = false
      job.resumeFromStage = undefined
      job.error = undefined
      job.errorType = undefined
      job.errorActions = undefined
    }
    job.progress = stageProgress(stage)
    job.logs.push(log)
    const completedShotsByStage = { ...(job.metrics?.completedShotsByStage || {}) }
    const stageAverageShotSeconds = { ...(job.metrics?.stageAverageShotSeconds || {}) }
    if (stage === 'images') {
      completedShotsByStage.images = 0
      stageAverageShotSeconds.images = 0
    }
    if (stage === 'videos') {
      completedShotsByStage.videos = 0
      stageAverageShotSeconds.videos = 0
    }
    job.metrics = {
      ...job.metrics,
      currentStageStartedAt: stageStart,
      stageElapsedSeconds: 0,
      stageDurations,
      estimatedRemainingSeconds: remainingEtaFromStage(stage, job.input.shotCount),
      totalShots: job.input.shotCount,
      completedShotsByStage,
      stageAverageShotSeconds,
    }
    return job
  })
  processLog(jobId, stage, log, undefined, 'elapsed=0s')
}

function parseJsonFromText<T>(text: string): T | null {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim()
  try {
    return JSON.parse(cleaned) as T
  } catch {
    return null
  }
}

function responseText(response: any): string {
  if (typeof response?.text === 'string' && response.text.trim()) return response.text.trim()
  return (((response || {}).candidates || [])[0]?.content?.parts || [])
    .map((p: any) => (typeof p?.text === 'string' ? p.text : ''))
    .join('\n')
    .trim()
}

function imageMimeFromPath(filePath: string) {
  const ext = path.extname(filePath).toLowerCase()
  if (ext === '.webp') return 'image/webp'
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg'
  return 'image/png'
}

async function inlineImagePart(filePath: string) {
  const buffer = await readFile(filePath)
  return {
    inlineData: {
      mimeType: imageMimeFromPath(filePath),
      data: buffer.toString('base64'),
    },
  }
}

async function ensureJobDirs(jobId: string) {
  const root = jobOutputPath(jobId)
  const images = path.join(root, 'images')
  const clips = path.join(root, 'clips')
  if (!existsSync(root)) await mkdir(root, { recursive: true })
  if (!existsSync(images)) await mkdir(images, { recursive: true })
  if (!existsSync(clips)) await mkdir(clips, { recursive: true })
  return { root, images, clips }
}

function sanitizeThemeForPolicy(theme: string) {
  const rules: Array<{ pattern: RegExp; replacement: string }> = [
    { pattern: /米老鼠|mickey\s*mouse/gi, replacement: '原创卡通小鼠角色' },
    { pattern: /蜘蛛侠|spider-?man/gi, replacement: '原创蜘蛛主题英雄角色' },
    { pattern: /钢铁侠|iron\s*man/gi, replacement: '原创机甲英雄角色' },
    { pattern: /迪士尼|disney/gi, replacement: '原创动画风格' },
    { pattern: /漫威|marvel/gi, replacement: '原创超级英雄风格' },
  ]

  let next = theme
  const replacements: Array<{ from: string; to: string }> = []
  for (const rule of rules) {
    if (rule.pattern.test(next)) {
      const before = next
      next = next.replace(rule.pattern, rule.replacement)
      replacements.push({ from: before, to: next })
    }
  }

  return { sanitizedTheme: next, changed: next !== theme, replacements }
}

async function loadStoryboardFromDisk(scriptPath: string) {
  if (!existsSync(scriptPath)) return null
  try {
    const raw = await readFile(scriptPath, 'utf-8')
    const parsed = JSON.parse(raw) as StoryboardSpec
    if (parsed?.shots?.length) return parsed
    return null
  } catch {
    return null
  }
}

async function detectResumeStage(jobId: string, dirs: { root: string; images: string; clips: string }, job: any) {
  const scriptPath = path.join(dirs.root, 'storyboard.json')
  const storyboardGridPath = path.join(dirs.root, 'storyboard-grid.png')
  const finalPath = path.join(dirs.root, 'final.mp4')
  const storyboard: StoryboardSpec | null = (job.storyboard as StoryboardSpec | undefined) || (await loadStoryboardFromDisk(scriptPath))
  const totalShots = Number(storyboard?.shots?.length || job.input.shotCount || 0)

  if (existsSync(finalPath)) {
    return { stage: 'completed' as AutoVideoStage, storyboard, scriptPath, storyboardGridPath, finalPath }
  }

  if (!storyboard?.shots?.length) {
    return { stage: 'script' as AutoVideoStage, storyboard: null, scriptPath, storyboardGridPath, finalPath }
  }

  const imageFiles = storyboard.shots.map((s: StoryboardSpec['shots'][number]) =>
    path.join(dirs.images, `shot-${String(s.index).padStart(2, '0')}.png`)
  )
  const clipFiles = storyboard.shots.map((_, idx) => path.join(dirs.clips, `clip-${String(idx + 1).padStart(2, '0')}.mp4`))
  const imageDone = imageFiles.filter((p) => existsSync(p)).length
  const clipDone = clipFiles.filter((p) => existsSync(p)).length

  if (clipDone > 0) {
    return { stage: 'videos' as AutoVideoStage, storyboard, scriptPath, storyboardGridPath, finalPath }
  }
  if (imageDone > 0 || existsSync(storyboardGridPath)) {
    return { stage: 'images' as AutoVideoStage, storyboard, scriptPath, storyboardGridPath, finalPath }
  }
  return { stage: 'storyboard' as AutoVideoStage, storyboard, scriptPath, storyboardGridPath, finalPath }
}

async function buildScript(
  executionId: string,
  jobId: string,
  userId: string | undefined,
  ai: GoogleGenAI,
  theme: string,
  shotCount: number,
  targetDurationSeconds: number,
  minShotSeconds: number,
  maxShotSeconds: number
): Promise<StoryboardSpec> {
  const prompt = `
你是视频导演。根据主题生成短视频脚本与分镜，输出 JSON。
主题：${theme}
镜头数：${shotCount}
目标总时长：${targetDurationSeconds} 秒
单镜头时长范围：${minShotSeconds}-${maxShotSeconds} 秒
要求：
- 保持人物与场景连续一致
- 人物表现必须为卡通/插画/3D 动画风，禁止真人、写实人脸、名人肖像风格
- 每个镜头都给出 scene/camera/motion/prompt/durationSeconds
- durationSeconds 必须为整数，且在范围内
- 所有镜头 durationSeconds 求和必须等于目标总时长
- prompt 是给图像模型的单镜头提示词

JSON 格式：
{
  "title": "...",
  "summary": "...",
  "style": "...",
  "characterAnchor": "...",
  "shots": [{"index":1,"scene":"...","camera":"...","motion":"...","prompt":"...","durationSeconds":6}]
}
`.trim()

  await assertUserWithinDailyQuota({
    userId,
    stage: 'script',
    operation: 'buildScript',
    model: 'gemini-2.5-flash',
    promptText: prompt,
  })

  const response = await withRetry(
    () =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      }),
    {
      label: 'buildScript',
      onRetry: (attempt, maxRetries, error) =>
        recordRetryMetric(jobId, 'script', 'buildScript', attempt, maxRetries, error),
    }
  )

  await recordModelUsage({
    jobId,
    userId,
    stage: 'script',
    operation: 'buildScript',
    model: 'gemini-2.5-flash',
    billingKey: usageBillingKey({
      executionId,
      jobId,
      stage: 'script',
      operation: 'buildScript',
      model: 'gemini-2.5-flash',
      ref: `${shotCount}-${targetDurationSeconds}`,
    }),
    response,
    promptText: prompt,
  })

  const parsed = parseJsonFromText<StoryboardSpec>(responseText(response))
  if (parsed?.shots?.length) return parsed

  return {
    title: '自动生成视频',
    summary: theme,
    style: 'cinematic',
    characterAnchor: '同一主角、同一服装、同一场景风格',
    shots: Array.from({ length: shotCount }).map((_, i) => ({
      index: i + 1,
      scene: `${theme} - 镜头 ${i + 1}`,
      camera: '中景稳定镜头',
      motion: '动作自然、镜头轻微运动',
      prompt: `${theme}，镜头${i + 1}，保持角色一致，电影感`,
      durationSeconds: Math.max(
        minShotSeconds,
        Math.min(maxShotSeconds, Math.round(targetDurationSeconds / shotCount))
      ),
    })),
  }
}

function normalizeShotDurations(
  storyboard: StoryboardSpec,
  targetTotal: number,
  minSeconds: number,
  maxSeconds: number
): StoryboardSpec {
  const shots = storyboard.shots.map((s) => ({
    ...s,
    durationSeconds: Math.max(
      minSeconds,
      Math.min(maxSeconds, Math.round(Number(s.durationSeconds || minSeconds)))
    ),
  }))

  let sum = shots.reduce((acc, s) => acc + (s.durationSeconds || 0), 0)
  if (sum === targetTotal) {
    return { ...storyboard, shots }
  }

  let guard = 0
  while (sum !== targetTotal && guard < 5000) {
    guard += 1
    if (sum < targetTotal) {
      let changed = false
      for (const s of shots) {
        if ((s.durationSeconds || 0) < maxSeconds) {
          s.durationSeconds = (s.durationSeconds || 0) + 1
          sum += 1
          changed = true
          if (sum === targetTotal) break
        }
      }
      if (!changed) break
    } else {
      let changed = false
      for (const s of shots) {
        if ((s.durationSeconds || 0) > minSeconds) {
          s.durationSeconds = (s.durationSeconds || 0) - 1
          sum -= 1
          changed = true
          if (sum === targetTotal) break
        }
      }
      if (!changed) break
    }
  }

  return { ...storyboard, shots }
}

async function generateImage(
  ai: GoogleGenAI,
  model: string,
  prompt: string,
  outPath: string,
  context?: { executionId?: string; jobId: string; userId?: string; stage: AutoVideoStage; label: string; shotIndex?: number }
) {
  model = resolveModelName(model)
  if (context?.userId) {
    await assertUserWithinDailyQuota({
      userId: context.userId,
      stage: context.stage,
      operation: context.label || 'generateImage',
      model,
      promptText: prompt,
    })
  }
  const response = await withRetry(
    () =>
      ai.models.generateContent({
        model,
        contents: [{ text: prompt }],
        config: {
          responseModalities: ['IMAGE', 'TEXT'],
          imageConfig: { aspectRatio: '16:9' },
        } as any,
      }),
    {
      label: context?.label || 'generateImage',
      onRetry: context
        ? (attempt, maxRetries, error) =>
            recordRetryMetric(
              context.jobId,
              context.stage,
              context.label || 'generateImage',
              attempt,
              maxRetries,
              error,
              context.shotIndex
            )
        : undefined,
    }
  )

  const parts = (((response || {}).candidates || [])[0]?.content?.parts || [])
  const imagePart = parts.find((p: any) => p?.inlineData?.data)
  if (!imagePart?.inlineData?.data) {
    const text = responseText(response)
    throw new Error(text ? `图像生成失败：${text.slice(0, 240)}` : '图像生成失败：未返回图片数据')
  }

  if (context) {
    await recordModelUsage({
      jobId: context.jobId,
      userId: context.userId,
      stage: context.stage,
      operation: context.label || 'generateImage',
      model,
      billingKey: usageBillingKey({
        executionId: context.executionId || 'legacy',
        jobId: context.jobId,
        stage: context.stage,
        operation: context.label || 'generateImage',
        model,
        ref: outPath,
        shotIndex: context.shotIndex,
      }),
      response,
      promptText: prompt,
    })
  }

  await writeFile(outPath, Buffer.from(imagePart.inlineData.data, 'base64'))
}

async function generateImageWithReference(
  ai: GoogleGenAI,
  model: string,
  prompt: string,
  outPath: string,
  referenceImagePath?: string,
  context?: { executionId?: string; jobId: string; userId?: string; stage: AutoVideoStage; label: string; shotIndex?: number }
) {
  model = resolveModelName(model)
  const contents: any[] = []
  if (referenceImagePath) {
    const buffer = await readFile(referenceImagePath)
    contents.push({
      inlineData: {
        mimeType: 'image/png',
        data: buffer.toString('base64'),
      },
    })
  }
  contents.push({ text: prompt })

  if (context?.userId) {
    await assertUserWithinDailyQuota({
      userId: context.userId,
      stage: context.stage,
      operation: context.label || 'generateImageWithReference',
      model,
      promptText: prompt,
      referenceImageCount: referenceImagePath ? 1 : 0,
    })
  }

  const response = await withRetry(
    () =>
      ai.models.generateContent({
        model,
        contents,
        config: {
          responseModalities: ['IMAGE', 'TEXT'],
          imageConfig: { aspectRatio: '16:9' },
        } as any,
      }),
    {
      label: context?.label || 'generateImageWithReference',
      onRetry: context
        ? (attempt, maxRetries, error) =>
            recordRetryMetric(
              context.jobId,
              context.stage,
              context.label || 'generateImageWithReference',
              attempt,
              maxRetries,
              error,
              context.shotIndex
            )
        : undefined,
    }
  )

  const parts = (((response || {}).candidates || [])[0]?.content?.parts || [])
  const imagePart = parts.find((p: any) => p?.inlineData?.data)
  if (!imagePart?.inlineData?.data) {
    const text = responseText(response)
    throw new Error(text ? `图像生成失败：${text.slice(0, 240)}` : '图像生成失败：未返回图片数据')
  }

  if (context) {
    await recordModelUsage({
      jobId: context.jobId,
      userId: context.userId,
      stage: context.stage,
      operation: context.label || 'generateImageWithReference',
      model,
      billingKey: usageBillingKey({
        executionId: context.executionId || 'legacy',
        jobId: context.jobId,
        stage: context.stage,
        operation: context.label || 'generateImageWithReference',
        model,
        ref: outPath,
        shotIndex: context.shotIndex,
      }),
      response,
      promptText: prompt,
      referenceImageCount: referenceImagePath ? 1 : 0,
    })
  }

  await writeFile(outPath, Buffer.from(imagePart.inlineData.data, 'base64'))
}

async function hasWhiteBorder(
  ai: GoogleGenAI,
  imagePath: string,
  context?: { executionId?: string; jobId: string; userId?: string; stage: AutoVideoStage; shotIndex?: number }
): Promise<boolean> {
  try {
    if (context?.userId) {
      await assertUserWithinDailyQuota({
        userId: context.userId,
        stage: context.stage,
        operation: 'hasWhiteBorder',
        model: 'gemini-2.5-flash',
        promptText: '判断图片白边',
        referenceImageCount: 1,
      })
    }
    const buf = await readFile(imagePath)
    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: [
            {
              text: '判断这张图四周是否存在明显白边/白色留白边框。仅输出 JSON: {"hasWhiteBorder": true 或 false}',
            },
            {
              inlineData: {
                mimeType: 'image/png',
                data: buf.toString('base64'),
              },
            },
          ],
        }),
      {
        label: 'hasWhiteBorder',
        retries: 3,
        baseDelayMs: 1200,
        onRetry: context
          ? (attempt, maxRetries, error) =>
              recordRetryMetric(
                context.jobId,
                context.stage,
                'hasWhiteBorder',
                attempt,
                maxRetries,
                error,
                context.shotIndex
              )
          : undefined,
      }
    )
    const parsed = parseJsonFromText<{ hasWhiteBorder: boolean }>(responseText(response))
    if (context) {
      await recordModelUsage({
        jobId: context.jobId,
        userId: context.userId,
        stage: context.stage,
        operation: 'hasWhiteBorder',
        model: 'gemini-2.5-flash',
        billingKey: usageBillingKey({
          executionId: context.executionId || 'legacy',
          jobId: context.jobId,
          stage: context.stage,
          operation: 'hasWhiteBorder',
          model: 'gemini-2.5-flash',
          ref: imagePath,
          shotIndex: context.shotIndex,
        }),
        response,
        promptText: '判断白边',
        referenceImageCount: 1,
      })
    }
    return Boolean(parsed?.hasWhiteBorder)
  } catch (error: any) {
    if (error?.code === 'quota_exceeded_daily' || String(error?.message || '').includes('quota_exceeded_daily')) {
      throw error
    }
    return false
  }
}

async function detectRealPersonRisk(
  ai: GoogleGenAI,
  imagePath: string,
  context?: { executionId?: string; jobId: string; userId?: string; stage: AutoVideoStage; shotIndex?: number }
): Promise<{ hasRisk: boolean; reason: string }> {
  try {
    if (context?.userId) {
      await assertUserWithinDailyQuota({
        userId: context.userId,
        stage: context.stage,
        operation: 'detectRealPersonRisk',
        model: 'gemini-2.5-flash',
        promptText: '检测真人/写实人像风险',
        referenceImageCount: 1,
      })
    }

    const buf = await readFile(imagePath)
    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: [
            {
              text: '判断图片是否包含明显真人或写实人像风险（包括真人脸、写实肤质、摄影感人物肖像）。仅输出 JSON：{"hasRisk": true|false, "reason": "简短中文原因"}',
            },
            {
              inlineData: {
                mimeType: 'image/png',
                data: buf.toString('base64'),
              },
            },
          ],
        }),
      {
        label: 'detectRealPersonRisk',
        retries: 3,
        baseDelayMs: 1200,
        onRetry: context
          ? (attempt, maxRetries, error) =>
              recordRetryMetric(
                context.jobId,
                context.stage,
                'detectRealPersonRisk',
                attempt,
                maxRetries,
                error,
                context.shotIndex
              )
          : undefined,
      }
    )

    const parsed = parseJsonFromText<{ hasRisk: boolean; reason?: string }>(responseText(response))
    const hasRisk = Boolean(parsed?.hasRisk)
    const reason = parsed?.reason?.trim() || (hasRisk ? '检测到疑似真人/写实人像特征' : '未发现真人风险')

    if (context) {
      await recordModelUsage({
        jobId: context.jobId,
        userId: context.userId,
        stage: context.stage,
        operation: 'detectRealPersonRisk',
        model: 'gemini-2.5-flash',
        billingKey: usageBillingKey({
          executionId: context.executionId || 'legacy',
          jobId: context.jobId,
          stage: context.stage,
          operation: 'detectRealPersonRisk',
          model: 'gemini-2.5-flash',
          ref: imagePath,
          shotIndex: context.shotIndex,
        }),
        response,
        promptText: '检测真人/写实人像风险',
        referenceImageCount: 1,
      })
    }

    return { hasRisk, reason }
  } catch (error: any) {
    if (error?.code === 'quota_exceeded_daily' || String(error?.message || '').includes('quota_exceeded_daily')) {
      throw error
    }
    return { hasRisk: false, reason: '风险检测异常，按未命中处理' }
  }
}

async function validateExtractedPanel(
  ai: GoogleGenAI,
  context: { jobId: string; userId?: string; stage: AutoVideoStage; shotIndex?: number },
  gridImagePath: string,
  extractedPath: string,
  index: number,
  row: number,
  col: number,
  shot: { scene: string; camera: string; motion: string }
): Promise<{ ok: boolean; reason: string }> {
  try {
    if (context.userId) {
      await assertUserWithinDailyQuota({
        userId: context.userId,
        stage: context.stage,
        operation: 'validateExtractedPanel',
        model: 'gemini-2.5-flash',
        promptText: '分镜一致性审校',
        referenceImageCount: 2,
      })
    }
    const gridPart = await inlineImagePart(gridImagePath)
    const extractedPart = await inlineImagePart(extractedPath)
    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: [
            {
              text: `
你是分镜一致性审校器。请判断“提取图”是否忠实对应总分镜图中的指定格子。
目标格子：第 ${index} 格（第 ${row} 行，第 ${col} 列）
镜头语义参考：
- scene: ${shot.scene}
- camera: ${shot.camera}
- motion: ${shot.motion}

审校标准：
1) 构图位置是否基本一致（主体位置、景别、机位）
2) 人物/道具/服饰是否一致
3) 光线与场景风格是否一致
4) 是否存在白边/边框/拼贴

输出严格 JSON：{"ok":true|false,"reason":"简短中文原因"}
`.trim(),
            },
            { text: '【总分镜图】' },
            gridPart,
            { text: '【提取图】' },
            extractedPart,
          ],
        }),
      {
        label: 'validateExtractedPanel',
        retries: 3,
        baseDelayMs: 1500,
        onRetry: (attempt, maxRetries, error) =>
          recordRetryMetric(
            context.jobId,
            context.stage,
            'validateExtractedPanel',
            attempt,
            maxRetries,
            error,
            context.shotIndex
          ),
      }
    )

    const parsed = parseJsonFromText<{ ok: boolean; reason?: string }>(responseText(response))
    if (!parsed) {
      return { ok: false, reason: '审校器未返回可解析JSON' }
    }
    return { ok: Boolean(parsed.ok), reason: parsed.reason || '审校不通过' }
  } catch (error: any) {
    if (error?.code === 'quota_exceeded_daily' || String(error?.message || '').includes('quota_exceeded_daily')) {
      throw error
    }
    return { ok: false, reason: '审校器异常' }
  }
}

function gridShape(shotCount: number) {
  const cols = Math.min(3, Math.max(1, shotCount >= 3 ? 3 : shotCount))
  const rows = Math.ceil(shotCount / cols)
  return { rows, cols }
}

async function generateStoryboardGrid(
  executionId: string,
  jobId: string,
  userId: string | undefined,
  ai: GoogleGenAI,
  model: string,
  storyboard: StoryboardSpec,
  shotCount: number,
  outPath: string
) {
  const { rows, cols } = gridShape(shotCount)
  const shotLines = storyboard.shots
    .map((s) => `${s.index}. ${s.scene} | ${s.camera} | ${s.motion}`)
    .join('\n')

  const prompt = `
Create a storyboard contact sheet as ONE image with exactly ${rows} rows and ${cols} columns (${shotCount} panels total).
Theme: ${storyboard.summary}
Style: ${storyboard.style}
Character anchor: ${storyboard.characterAnchor}

Panel plan:
${shotLines}

Hard requirements:
- All panels must depict the same character identity and same outfit.
- Cinematic consistency across all panels.
- Every panel is a single complete frame.
- Visible thin panel boundaries are allowed, but no collage artifacts.
- No text, subtitles, or watermark.
- Character depiction must be stylized (cartoon/illustration/3D animation), strictly avoid photorealistic human faces.
`.trim()

  await generateImage(ai, model, prompt, outPath, {
    executionId,
    jobId,
    userId,
    stage: 'storyboard',
    label: 'generateStoryboardGrid',
  })
}

async function extractPanelFromGrid(
  executionId: string,
  jobId: string,
  userId: string | undefined,
  ai: GoogleGenAI,
  model: string,
  gridImagePath: string,
  storyboard: StoryboardSpec,
  index: number,
  outPath: string
) {
  const { cols } = gridShape(storyboard.shots.length)
  const row = Math.floor((index - 1) / cols) + 1
  const col = ((index - 1) % cols) + 1
  const shot = storyboard.shots[index - 1]

  let feedback = ''
for (let attempt = 1; attempt <= 3; attempt++) {
    const strictness = attempt === 1 ? 'strict' : attempt === 2 ? 'very strict' : 'extremely strict'
    const prompt = `
Extract ONLY one panel from the storyboard grid image.
Target panel: index ${index}, row ${row}, column ${col}.

You must preserve composition faithfully and minimize any generative changes:
- Keep subject position, framing, camera angle, scene layout, and scale aligned with that panel.
- Keep the same character identity / outfit / props / background details.
- Keep the same lighting, color mood, and contrast.
- Do not add/remove objects, do not restyle, do not redesign.
- Treat this as faithful panel extraction, not creative generation.

Output rules:
- One single complete frame only.
- No redesign, no reinterpretation, no restyling.
- No split-screen, no collage, no comic layout, no text.
- No white border or outer margin; edge-to-edge full-frame output.
- Avoid any synthetic artifacts (frame lines, padding, seams, ghosting).
- Human portrayal must be non-photorealistic: cartoon / illustration / stylized 3D only.
- Strictly avoid real-person faces, photo-real skin textures, celebrity-like portraits.

Panel intent reference:
scene: ${shot.scene}
camera: ${shot.camera}
motion cue: ${shot.motion}
prompt reference: ${shot.prompt}

Enforcement level: ${strictness}
${feedback ? `Previous extraction issue: ${feedback}` : ''}
`.trim()

    await generateImageWithReference(ai, model, prompt, outPath, gridImagePath, {
      executionId,
      jobId,
      userId,
      stage: 'images',
      label: 'extractPanel.generateImageWithReference',
      shotIndex: index,
    })

    const whiteBorder = await hasWhiteBorder(ai, outPath, {
      executionId,
      jobId,
      userId,
      stage: 'images',
      shotIndex: index,
    })

    const realPersonRisk = await detectRealPersonRisk(ai, outPath, {
      executionId,
      jobId,
      userId,
      stage: 'images',
      shotIndex: index,
    })

    if (!whiteBorder && !realPersonRisk.hasRisk) {
      return
    }

    feedback = whiteBorder ? '存在白边或边缘留白' : `存在真人风险: ${realPersonRisk.reason}`
    processLog(jobId, 'images', `镜头提取未通过，准备重试`, index, `retry=${attempt}/3 reason=${feedback}`)
  }

  // 兜底：切换到无人物、信息图风格，降低真人风险
  const fallbackPrompt = `
Generate a safe storyboard frame for shot ${index}.
Scene: ${shot.scene}
Camera: ${shot.camera}
Motion cue: ${shot.motion}

Hard requirements:
- No human face, no person portrait, no real person.
- Use environment/object/signage/infographic elements only.
- Stylized illustration look, non-photorealistic.
- Full frame, no white border, no text watermark.
  `.trim()

  await generateImage(ai, model, fallbackPrompt, outPath, {
    executionId,
    jobId,
    userId,
    stage: 'images',
    label: 'extractPanel.fallbackNoPerson',
    shotIndex: index,
  })

  const fallbackRisk = await detectRealPersonRisk(ai, outPath, {
    executionId,
    jobId,
    userId,
    stage: 'images',
    shotIndex: index,
  })

  if (!fallbackRisk.hasRisk) {
    processLog(jobId, 'images', '镜头启用无人物降级策略成功', index)
    return
  }

  throw new Error(`content_policy_real_person_risk: 分镜提取失败（镜头 ${index}），原因：${fallbackRisk.reason}`)
}

async function generateVideoClip(
  executionId: string,
  jobId: string,
  userId: string | undefined,
  ai: GoogleGenAI,
  model: string,
  imagePath: string,
  prompt: string,
  outPath: string,
  durationSeconds: number,
  aspectRatio: string,
  resolution: string
) {
  const imageBuffer = await readFile(imagePath)

  const clampDurationForModel = (modelName: string, rawDuration: number) => {
    const bounds = getVideoDurationBounds(modelName)
    const normalized = Math.max(bounds.min, Math.min(bounds.max, Math.round(Number(rawDuration) || bounds.min)))
    return { duration: normalized, bounds }
  }

  const startOperation = async (modelName: string, clipDurationSeconds: number) =>
    (async () => {
      await assertUserWithinDailyQuota({
        userId,
        stage: 'videos',
        operation: 'generateVideoClip.start',
        model: modelName,
        promptText: prompt,
        referenceImageCount: 1,
        durationSeconds: clipDurationSeconds,
      })

      return withRetry(
        () =>
          ai.models.generateVideos({
            model: modelName,
            prompt,
            image: {
              imageBytes: imageBuffer.toString('base64'),
              mimeType: 'image/png',
            },
            config: {
              durationSeconds: clipDurationSeconds,
              aspectRatio,
              resolution,
            } as any,
          } as any),
        {
          label: 'generateVideoClip.start',
          retries: 5,
          baseDelayMs: 2500,
          onRetry: (attempt, maxRetries, error) =>
            recordRetryMetric(jobId, 'videos', 'generateVideoClip.start', attempt, maxRetries, error),
        }
      )
    })()

  const requestedModel = model
  let activeModel = requestedModel
  let activeDuration = clampDurationForModel(activeModel, durationSeconds).duration
  let operation: any

  if (activeDuration !== durationSeconds) {
    await patchAutoVideoJob(jobId, (draft) => {
      draft.logs.push(`镜头时长已按 ${activeModel} 限制自动校正：${durationSeconds}s -> ${activeDuration}s`)
      return draft
    })
  }

  try {
    processLog(jobId, 'videos', '提交视频生成请求', undefined, `model=${activeModel} duration=${activeDuration}s`)
    operation = await startOperation(activeModel, activeDuration)
  } catch (error: any) {
    if (requestedModel.startsWith('veo-3.1-fast') && isModelNotAvailableError(error)) {
      const fallbackCandidates = ['veo-3.0-fast-generate-001', 'veo-2.0-generate-001']
      let fallbackError: any = error
      let switched = false

      for (const candidate of fallbackCandidates) {
        try {
          activeModel = candidate
          const fallback = clampDurationForModel(activeModel, durationSeconds)
          activeDuration = fallback.duration
          operation = await startOperation(activeModel, activeDuration)
          switched = true
          break
        } catch (innerError: any) {
          fallbackError = innerError
        }
      }

      if (!switched) {
        throw fallbackError
      }

      await patchAutoVideoJob(jobId, (draft) => {
        draft.logs.push(`检测到 Veo 3.1 Fast 不可用，已自动切换到 ${activeModel} 重试`)
        if (draft.paramAlignment) {
          draft.paramAlignment.effective.videoModel = activeModel
          draft.paramAlignment.adjustments.push(
            buildAdjustment(
              'VIDEO_MODEL_FALLBACK',
              '所选模型在当前账号/区域不可用，已自动切换可用模型。',
              'videos',
              requestedModel,
              activeModel
            )
          )
        }
        if (activeDuration !== durationSeconds) {
          draft.logs.push(
            `因模型切换，单镜头时长已从 ${durationSeconds}s 调整为 ${activeDuration}s`
          )
          if (draft.paramAlignment) {
            draft.paramAlignment.adjustments.push(
            buildAdjustment(
              'SHOT_DURATION_CLAMPED_BY_FALLBACK_MODEL',
              '模型切换后，单镜头时长按目标模型限制自动调整。',
              'videos',
              durationSeconds,
                activeDuration
              )
            )
          }
        }
        return draft
      })

      processLog(
        jobId,
        'videos',
        '模型自动降级',
        undefined,
        `from=${requestedModel} to=${activeModel} duration=${durationSeconds}->${activeDuration}`
      )

      operation = await startOperation(activeModel, activeDuration)
    } else {
      throw error
    }
  }

  await recordModelUsage({
    jobId,
    userId,
    stage: 'videos',
    operation: 'generateVideoClip.start',
    model: activeModel,
    billingKey: usageBillingKey({
      executionId,
      jobId,
      stage: 'videos',
      operation: 'generateVideoClip.start',
      model: activeModel,
      ref: outPath,
    }),
    promptText: prompt,
    referenceImageCount: 1,
    durationSeconds: activeDuration,
    metadata: {
      source: 'estimated',
      resolution,
      aspectRatio,
    },
  })

  let attempts = 0
  while (!operation.done && attempts < 120) {
    await new Promise((resolve) => setTimeout(resolve, 6000))
    operation = await withRetry(
      () => ai.operations.getVideosOperation({ operation } as any),
      {
        label: 'generateVideoClip.poll',
        retries: 3,
        baseDelayMs: 1200,
        onRetry: (attempt, maxRetries, error) =>
          recordRetryMetric(jobId, 'videos', 'generateVideoClip.poll', attempt, maxRetries, error),
      }
    )
    attempts += 1
  }

  if (!operation.done) throw new Error('视频生成超时')
  if (operation.error) throw new Error(`video_operation_error:${JSON.stringify(operation.error)}`)

  const fileObj = operation.response?.generatedVideos?.[0]?.video
  if (!fileObj) {
    console.error('[generateVideoClip] operation.response:', JSON.stringify(operation.response, null, 2))
    throw new Error('视频生成失败：无输出文件')
  }

  await withRetry(
    () => downloadGeneratedVideo(ai, fileObj, outPath),
    {
      label: 'generateVideoClip.download',
      retries: 4,
      baseDelayMs: 2000,
      onRetry: (attempt, maxRetries, error) =>
        recordRetryMetric(jobId, 'videos', 'generateVideoClip.download', attempt, maxRetries, error),
    }
  )
}

async function concatVideos(clips: string[], output: string, workingDir: string) {
  const listPath = path.join(workingDir, 'concat-list.txt')
  const content = clips.map((c) => `file '${c.replace(/'/g, "'\\''")}'`).join('\n')
  await writeFile(listPath, content, 'utf-8')

  await execFileAsync('ffmpeg', [
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    listPath,
    '-c',
    'copy',
    output,
  ])
}

async function runJob(jobId: string, options?: { resume?: boolean }) {
  const job = await readAutoVideoJob(jobId)
  if (!job) throw new Error('任务不存在')

  const runMode = resolveRunMode(job.input.runMode)
  const isDryRun = runMode === 'dry_run'
  const ai = isDryRun ? null : createAIClient()
  const dirs = await ensureJobDirs(jobId)
  const jobStart = Date.now()
  const executionId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  await patchAutoVideoJob(jobId, (draft) => {
    draft.input.runMode = runMode
    draft.logs.push(isDryRun ? '开发者模式：DRY RUN（不发起真实模型请求）' : '运行模式：LIVE RUN（真实模型请求）')
    if (isDryRun && draft.cost) {
      draft.cost.billingStatus = 'dry_run'
    }
    if (draft.paramAlignment) {
      draft.paramAlignment.effective.runMode = runMode
    }
    draft.metrics = {
      ...draft.metrics,
      executionId,
    }
    return draft
  })
  processLog(jobId, 'queued', options?.resume ? '任务恢复执行' : '任务开始执行')

  const resumeInfo = await detectResumeStage(jobId, dirs, job)
  const resumeStage = options?.resume ? resumeInfo.stage : ('script' as AutoVideoStage)

  if (options?.resume) {
    await patchAutoVideoJob(jobId, (draft) => {
      draft.logs.push(`已触发恢复执行，将从 ${resumeStage} 阶段继续`) 
      draft.resumable = false
      draft.resumeFromStage = undefined
      return draft
    })
  }

  const bounds = getVideoDurationBounds(job.input.videoModel)
  const minTotal = job.input.shotCount * bounds.min
  const maxTotal = job.input.shotCount * bounds.max
  const targetTotal = Math.max(minTotal, Math.min(maxTotal, job.input.targetDurationSeconds))

  if (targetTotal !== job.input.targetDurationSeconds) {
    await patchAutoVideoJob(jobId, (draft) => {
      if (draft.paramAlignment) {
        draft.paramAlignment.effective.targetDurationSeconds = targetTotal
        draft.paramAlignment.effective.totalDurationSeconds = targetTotal
        draft.paramAlignment.adjustments.push(
          buildAdjustment(
            'TOTAL_DURATION_CLAMPED_BY_MODEL_LIMIT',
            '目标总时长超出模型限制，已自动调整到可生成范围。',
            'script',
            job.input.targetDurationSeconds,
            targetTotal
          )
        )
      }
      return draft
    })
  }

  const scriptPath = path.join(dirs.root, 'storyboard.json')
  let storyboard: StoryboardSpec

  if (resumeStage === 'script') {
    await setStage(jobId, 'script', options?.resume ? '恢复执行：正在生成剧本与分镜...' : '正在生成剧本与分镜...')
    const routedThemeInfo = sanitizeThemeForPolicy(job.input.theme)
    const routedTheme = routedThemeInfo.sanitizedTheme
    if (routedThemeInfo.changed) {
      await patchAutoVideoJob(jobId, (draft) => {
        draft.logs.push('检测到潜在受限IP描述，已自动改写为原创角色描述后继续生成')
        if (draft.paramAlignment) {
          draft.paramAlignment.adjustments.push(
            buildAdjustment(
              'THEME_POLICY_SANITIZED',
              '输入主题包含高风险IP词，已自动改写为原创描述。',
              'script',
              draft.input.theme,
              routedTheme
            )
          )
          draft.paramAlignment.effective.theme = routedTheme
        }
        return draft
      })
    }

    storyboard = isDryRun
      ? buildDryRunScript(routedTheme, job.input.shotCount, targetTotal, bounds.min, bounds.max)
      : await buildScript(
          executionId,
          jobId,
          job.userId,
          ai!,
          routedTheme,
          job.input.shotCount,
          targetTotal,
          bounds.min,
          bounds.max
        )
    storyboard = normalizeShotDurations(storyboard, targetTotal, bounds.min, bounds.max)

    await writeFile(scriptPath, JSON.stringify(storyboard, null, 2), 'utf-8')
    await patchAutoVideoJob(jobId, (draft) => {
      draft.storyboard = storyboard
      draft.artifacts.scriptJsonPath = toJobArtifactApiUrl(jobId, scriptPath)
      const total = storyboard.shots.reduce((acc, s) => acc + (s.durationSeconds || 0), 0)
      if (draft.paramAlignment) {
        draft.paramAlignment.effective.shotCount = storyboard.shots.length
        draft.paramAlignment.effective.shotDurations = storyboard.shots.map((s) => Number(s.durationSeconds || 0))
        draft.paramAlignment.effective.totalDurationSeconds = total
        draft.paramAlignment.effective.videoModel = draft.paramAlignment.effective.videoModel || draft.input.videoModel
        if (total !== draft.paramAlignment.effective.targetDurationSeconds) {
          draft.paramAlignment.adjustments.push(
            buildAdjustment(
              'TOTAL_DURATION_REBALANCED_BY_SHOT_DISTRIBUTION',
              '镜头时长离散化后总时长发生微调。',
              'script',
              draft.paramAlignment.effective.targetDurationSeconds,
              total
            )
          )
        }
      }
      draft.logs.push(`剧本生成完成，共 ${storyboard.shots.length} 个镜头，总时长 ${total} 秒`)
      return draft
    })
    processLog(jobId, 'script', '剧本生成完成', undefined, `elapsed=${Math.round((Date.now() - jobStart) / 1000)}s`)
  } else {
    const restoredStoryboard = resumeInfo.storyboard || (await loadStoryboardFromDisk(scriptPath))
    if (!restoredStoryboard?.shots?.length) {
      throw new Error('恢复执行失败：缺少可用剧本数据')
    }
    storyboard = restoredStoryboard
    await patchAutoVideoJob(jobId, (draft) => {
      draft.storyboard = storyboard
      draft.artifacts.scriptJsonPath = toJobArtifactApiUrl(jobId, scriptPath)
      return draft
    })
  }

  const storyboardGridPath = path.join(dirs.root, 'storyboard-grid.png')
  if (resumeStage === 'script' || resumeStage === 'storyboard') {
    await setStage(
      jobId,
      'storyboard',
      options?.resume ? '恢复执行：正在准备分镜图生成...' : '正在准备分镜图生成...'
    )
    if (isDryRun) {
      await writeDryRunStoryboardGrid(storyboardGridPath)
    } else {
      await generateStoryboardGrid(
        executionId,
        jobId,
        job.userId,
        ai!,
        job.input.imageModel,
        storyboard,
        storyboard.shots.length,
        storyboardGridPath
      )
    }
    await patchAutoVideoJob(jobId, (draft) => {
      draft.artifacts.storyboardGridUrl = toJobArtifactApiUrl(jobId, storyboardGridPath)
      draft.logs.push('分镜总图生成完成')
      return draft
    })
    processLog(jobId, 'storyboard', '分镜总图生成完成')
  } else {
    await patchAutoVideoJob(jobId, (draft) => {
      draft.artifacts.storyboardGridUrl = toJobArtifactApiUrl(jobId, storyboardGridPath)
      draft.logs.push('恢复执行：复用已生成分镜总图')
      return draft
    })
  }

  const imagePaths: string[] = new Array(storyboard.shots.length)
  const skipImageGeneration = options?.resume && (resumeStage === 'videos' || resumeStage === 'concat')
  if (skipImageGeneration) {
    for (let i = 0; i < storyboard.shots.length; i++) {
      imagePaths[i] = path.join(dirs.images, `shot-${String(storyboard.shots[i].index).padStart(2, '0')}.png`)
    }
    await patchAutoVideoJob(jobId, (draft) => {
      draft.logs.push('恢复执行：跳过分镜提取阶段，复用已生成分镜图')
      return draft
    })
  } else {
    await setStage(
      jobId,
      'images',
      options?.resume && resumeStage === 'images'
        ? '恢复执行：正在基于分镜总图提取单镜头分镜图...'
        : '正在基于分镜总图提取单镜头分镜图...'
    )
    const imageConcurrency = Math.max(1, Math.min(6, Number(process.env.AUTO_VIDEO_IMAGE_CONCURRENCY || 2)))
    let nextShotCursor = 0
    let imagesCompleted = 0
    let imagesElapsedSum = 0
    let imageStageError: Error | null = null

    const runImageWorker = async () => {
      while (nextShotCursor < storyboard.shots.length) {
        if (imageStageError) return
        const cursor = nextShotCursor
        nextShotCursor += 1
        const shot = storyboard.shots[cursor]
        const shotStart = Date.now()
        const imgOut = path.join(dirs.images, `shot-${String(shot.index).padStart(2, '0')}.png`)

        await patchAutoVideoJob(jobId, (draft) => {
          draft.metrics = {
            ...draft.metrics,
            currentShotIndex: shot.index,
          }
          return draft
        })

        if (existsSync(imgOut)) {
          imagesCompleted += 1
          await patchAutoVideoJob(jobId, (draft) => {
            draft.logs.push(`镜头 ${shot.index}/${storyboard.shots.length} 已存在，跳过提取`) 
            draft.metrics = {
              ...draft.metrics,
              completedShotsByStage: {
                ...(draft.metrics?.completedShotsByStage || {}),
                images: imagesCompleted,
              },
            }
            return draft
          })
          imagePaths[cursor] = imgOut
          continue
        }

        processLog(jobId, 'images', '开始提取镜头分镜图', shot.index)

        try {
          if (isDryRun) {
            await writeDryRunImage(imgOut)
          } else {
            await withRetry(
              async () => {
                await extractPanelFromGrid(
                  executionId,
                  jobId,
                  job.userId,
                  ai!,
                  job.input.imageModel,
                  storyboardGridPath,
                  storyboard,
                  shot.index,
                  imgOut
                )
              },
              {
                label: `extractPanel.shot${shot.index}`,
                retries: 4,
                baseDelayMs: 2500,
                onRetry: (attempt, maxRetries, error) =>
                  recordRetryMetric(
                    jobId,
                    'images',
                    `extractPanel.shot${shot.index}`,
                    attempt,
                    maxRetries,
                    error,
                    shot.index
                  ),
              }
            )
          }
        } catch (error: any) {
          imageStageError = error instanceof Error ? error : new Error(String(error))
          throw imageStageError
        }

        const elapsedSeconds = Math.max(1, Math.round((Date.now() - shotStart) / 1000))
        imagesCompleted += 1
        imagesElapsedSum += elapsedSeconds
        const avgImageSeconds = Math.max(1, Math.round(imagesElapsedSum / imagesCompleted))
        const remainingImages = Math.max(0, storyboard.shots.length - imagesCompleted)
        const remainingSeconds =
          remainingImages * avgImageSeconds +
          stageEtaSeconds('videos', storyboard.shots.length) +
          stageEtaSeconds('concat', storyboard.shots.length)

        await patchAutoVideoJob(jobId, (draft) => {
          draft.logs.push(`镜头 ${shot.index}/${storyboard.shots.length} 提取完成（${elapsedSeconds}s）`)
          draft.metrics = {
            ...draft.metrics,
            completedShotsByStage: {
              ...(draft.metrics?.completedShotsByStage || {}),
              images: imagesCompleted,
            },
            stageAverageShotSeconds: {
              ...(draft.metrics?.stageAverageShotSeconds || {}),
              images: avgImageSeconds,
            },
            estimatedRemainingSeconds: remainingSeconds,
          }
          return draft
        })
        processLog(
          jobId,
          'images',
          `镜头提取完成（${imagesCompleted}/${storyboard.shots.length}）`,
          shot.index,
          `elapsed=${elapsedSeconds}s eta~${remainingSeconds}s`
        )
        imagePaths[cursor] = imgOut
      }
    }

    const imageWorkers = Array.from({ length: Math.min(imageConcurrency, storyboard.shots.length) }, () => runImageWorker())
    await Promise.all(imageWorkers)

    if (imageStageError) {
      throw imageStageError
    }
  }

  await patchAutoVideoJob(jobId, (draft) => {
    draft.artifacts.imageUrls = imagePaths.map((p) => toJobArtifactApiUrl(jobId, p))
    draft.logs.push('分镜图生成完成')
    return draft
  })

  const skipVideoGeneration = options?.resume && resumeStage === 'concat'
  const clipPaths: string[] = []
  if (skipVideoGeneration) {
    for (let i = 0; i < imagePaths.length; i++) {
      clipPaths.push(path.join(dirs.clips, `clip-${String(i + 1).padStart(2, '0')}.mp4`))
    }
    await patchAutoVideoJob(jobId, (draft) => {
      draft.logs.push('恢复执行：跳过视频生成阶段，复用已有视频片段')
      return draft
    })
  } else {
    await setStage(
      jobId,
      'videos',
      options?.resume && resumeStage === 'videos' ? '恢复执行：正在根据分镜图生成视频片段...' : '正在根据分镜图生成视频片段...'
    )
    let videosCompleted = 0
    let videosElapsedSum = 0
    for (let i = 0; i < imagePaths.length; i++) {
      const shot = storyboard.shots[i]
      const shotStart = Date.now()
      const out = path.join(dirs.clips, `clip-${String(i + 1).padStart(2, '0')}.mp4`)
    await patchAutoVideoJob(jobId, (draft) => {
      draft.metrics = {
        ...draft.metrics,
        currentShotIndex: shot.index,
      }
      return draft
    })
    processLog(jobId, 'videos', '开始生成镜头视频', shot.index, `duration=${shot.durationSeconds || bounds.min}s`)
    const clipPrompt = [
      `主题：${job.input.theme}`,
      `镜头 ${shot.index}：${shot.scene}`,
      `机位：${shot.camera}`,
      `动作：${shot.motion}`,
      `时长：${shot.durationSeconds || bounds.min}秒`,
      `角色锚点：${storyboard.characterAnchor}`,
      '自然真实运动，不要静态照片放大感。',
    ].join('\n')

    if (options?.resume && existsSync(out)) {
      videosCompleted += 1
      await patchAutoVideoJob(jobId, (draft) => {
        draft.logs.push(`镜头 ${shot.index}/${imagePaths.length} 视频片段已存在，跳过生成`)
        draft.metrics = {
          ...draft.metrics,
          completedShotsByStage: {
            ...(draft.metrics?.completedShotsByStage || {}),
            videos: videosCompleted,
          },
        }
        return draft
      })
      clipPaths.push(out)
      continue
    }

    if (isDryRun) {
      await writeDryRunVideoClip(out, shot.durationSeconds || bounds.min)
    } else {
      await generateVideoClip(
        executionId,
        jobId,
        job.userId,
        ai!,
        job.input.videoModel,
        imagePaths[i],
        clipPrompt,
        out,
        shot.durationSeconds || bounds.min,
        job.input.aspectRatio,
        job.input.resolution
      )
    }

    const elapsedSeconds = Math.max(1, Math.round((Date.now() - shotStart) / 1000))
    videosCompleted += 1
    videosElapsedSum += elapsedSeconds
    const avgVideoSeconds = Math.max(1, Math.round(videosElapsedSum / videosCompleted))
    const remainingVideos = Math.max(0, imagePaths.length - videosCompleted)
    const remainingSeconds = remainingVideos * avgVideoSeconds + stageEtaSeconds('concat', imagePaths.length)

    await patchAutoVideoJob(jobId, (draft) => {
      draft.logs.push(`镜头 ${shot.index}/${imagePaths.length} 视频生成完成（${elapsedSeconds}s）`)
      draft.metrics = {
        ...draft.metrics,
        completedShotsByStage: {
          ...(draft.metrics?.completedShotsByStage || {}),
          videos: videosCompleted,
        },
        stageAverageShotSeconds: {
          ...(draft.metrics?.stageAverageShotSeconds || {}),
          videos: avgVideoSeconds,
        },
        estimatedRemainingSeconds: remainingSeconds,
      }
      return draft
    })
    clipPaths.push(out)
    processLog(
      jobId,
      'videos',
      `镜头视频生成完成（${videosCompleted}/${imagePaths.length}）`,
      shot.index,
      `elapsed=${elapsedSeconds}s eta~${remainingSeconds}s`
    )
    }
  }
  await patchAutoVideoJob(jobId, (draft) => {
    draft.artifacts.clipUrls = clipPaths.map((p) => toJobArtifactApiUrl(jobId, p))
    draft.logs.push('视频片段生成完成')
    return draft
  })

  await setStage(jobId, 'concat', '正在拼接最终视频...')
  const finalPath = path.join(dirs.root, 'final.mp4')
  await concatVideos(clipPaths, finalPath, dirs.root)
  processLog(jobId, 'concat', '拼接完成', undefined, `clips=${clipPaths.length}`)

  await patchAutoVideoJob(jobId, (draft) => {
    draft.status = 'succeeded'
    draft.stage = 'completed'
    draft.progress = 100
    draft.artifacts.finalVideoUrl = toJobArtifactApiUrl(jobId, finalPath)
    draft.error = undefined
    draft.errorType = undefined
    draft.errorActions = undefined
    draft.resumable = false
    draft.resumeFromStage = undefined
    draft.metrics = {
      ...draft.metrics,
      currentShotIndex: undefined,
      estimatedRemainingSeconds: 0,
    }
    if (isDryRun && draft.cost) {
      draft.cost.billingStatus = 'dry_run'
    }
    draft.logs.push('任务完成，已输出最终视频')
    return draft
  })
  processLog(jobId, 'completed', '任务完成', undefined, `totalElapsed=${Math.round((Date.now() - jobStart) / 1000)}s`)
}

export async function startAutoVideoJob(jobId: string, options?: { resume?: boolean }) {
  if (runningJobs.has(jobId)) return
  runningJobs.add(jobId)

  ;(async () => {
    try {
      await runJob(jobId, options)
    } catch (error: any) {
      const errorType = classifyError(error)
      const userFacingError = toUserFacingError(error)
      const errorActions = errorActionsByType(errorType)
      await patchAutoVideoJob(jobId, (job) => {
        const failedAtStage = job.stage
        const resumeFromStage: AutoVideoStage =
          failedAtStage === 'failed' || failedAtStage === 'completed' ? 'script' : failedAtStage
        job.status = 'failed'
        job.stage = 'failed'
        job.progress = 100
        job.error = userFacingError
        job.errorType = errorType
        job.errorActions = errorActions
        job.resumable = true
        job.resumeFromStage = resumeFromStage
        const stageElapsed = job.metrics?.currentStageStartedAt
          ? toSeconds(job.metrics.currentStageStartedAt)
          : 0
        job.metrics = {
          ...job.metrics,
          stageElapsedSeconds: stageElapsed,
          estimatedRemainingSeconds: 0,
        }
        job.logs.push(`失败: ${job.error}`)
        job.logs.push(`失败详情: ${String(error?.message || error)}`)
        job.logs.push(`失败类型: ${errorType}`)
        job.logs.push(`恢复建议: 可从 ${resumeFromStage} 阶段继续执行`)
        return job
      })
      processLog(jobId, 'failed', '任务失败', undefined, `type=${errorType} error=${String(error?.message || error)}`)
    } finally {
      runningJobs.delete(jobId)
    }
  })()
}
