import { NextRequest, NextResponse } from 'next/server'
import { createAutoVideoJob } from '@/lib/auto-video/store'
import { startAutoVideoJob } from '@/lib/auto-video/engine'
import { AutoVideoInput, AutoVideoParamAlignment } from '@/lib/auto-video/types'
import { getVideoDurationBounds } from '@/lib/auto-video/model-config'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { assertUserWithinDailyQuota, estimateJobMinimumCostUsd } from '@/lib/auto-video/cost'

export const runtime = 'nodejs'

function normalizeInput(body: any): { input: AutoVideoInput; paramAlignment: AutoVideoParamAlignment } {
  const theme = typeof body?.theme === 'string' ? body.theme.trim() : ''
  if (!theme) {
    throw new Error('请提供主题 theme')
  }

  const requestedShotCountRaw = Number(body?.shotCount || 3)
  const requestedDurationRaw = Number(body?.targetDurationSeconds || body?.duration || 30)
  const shotCount = Math.max(1, Math.min(9, Number.isFinite(requestedShotCountRaw) ? requestedShotCountRaw : 3))
  const targetDurationRaw = Number.isFinite(requestedDurationRaw) ? requestedDurationRaw : 30
  const targetDurationSeconds = Math.max(5, Math.min(300, targetDurationRaw))
  const videoModel = typeof body?.videoModel === 'string' ? body.videoModel : 'veo-3.1-fast-generate-preview'
  const imageModel = typeof body?.imageModel === 'string' ? body.imageModel : 'nano-banana-pro-preview'
  const aspectRatio = typeof body?.aspectRatio === 'string' ? body.aspectRatio : '16:9'
  const resolution = typeof body?.resolution === 'string' ? body.resolution : '720p'
  const requestedRunMode = body?.runMode === 'live' ? 'live' : body?.runMode === 'dry_run' ? 'dry_run' : null
  const envDryDefault =
    process.env.AUTO_VIDEO_DRY_RUN_DEFAULT !== undefined
      ? process.env.AUTO_VIDEO_DRY_RUN_DEFAULT === 'true'
      : process.env.NODE_ENV !== 'production'
  const allowLive = process.env.AUTO_VIDEO_ALLOW_LIVE === 'true' || process.env.NODE_ENV === 'production'
  const runMode: 'live' | 'dry_run' = requestedRunMode
    ? requestedRunMode === 'live' && !allowLive
      ? 'dry_run'
      : requestedRunMode
    : envDryDefault
    ? 'dry_run'
    : 'live'
  const bounds = getVideoDurationBounds(videoModel)
  const minTotal = shotCount * bounds.min
  const maxTotal = shotCount * bounds.max

  if (targetDurationSeconds < minTotal || targetDurationSeconds > maxTotal) {
    throw new Error(
      `当前组合不可达：模型 ${videoModel} 在 ${shotCount} 段下仅支持总时长 ${minTotal}-${maxTotal} 秒，请调整分镜数量或总时长。`
    )
  }

  const input: AutoVideoInput = {
    theme,
    shotCount,
    targetDurationSeconds,
    videoModel,
    imageModel,
    aspectRatio,
    resolution,
    runMode,
  }

  const paramAlignment: AutoVideoParamAlignment = {
    requested: {
      theme,
      shotCount: Number.isFinite(requestedShotCountRaw) ? requestedShotCountRaw : shotCount,
      targetDurationSeconds: Number.isFinite(requestedDurationRaw) ? requestedDurationRaw : targetDurationSeconds,
      videoModel,
      imageModel,
      aspectRatio,
      resolution,
      runMode: requestedRunMode || (envDryDefault ? 'dry_run' : 'live'),
      totalDurationSeconds: Number.isFinite(requestedDurationRaw) ? requestedDurationRaw : targetDurationSeconds,
    },
    effective: {
      ...input,
      totalDurationSeconds: targetDurationSeconds,
    },
    adjustments: [],
  }

  if (requestedRunMode === 'live' && runMode === 'dry_run') {
    paramAlignment.adjustments.push({
      code: 'RUN_MODE_FORCED_DRY_RUN',
      reason: '当前环境不允许真实调用，已自动切换到 DRY RUN。',
      stage: 'queued',
      from: 'live',
      to: 'dry_run',
      at: new Date().toISOString(),
    })
  }

  return { input, paramAlignment }
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUserFromRequest(request)
    if (!currentUser) {
      return NextResponse.json({ error: '未登录或会话已过期' }, { status: 401 })
    }

    const body = await request.json()
    const { input, paramAlignment } = normalizeInput(body)

    if (input.runMode !== 'dry_run' && !process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: 'GEMINI_API_KEY 未配置' }, { status: 500 })
    }

    if (input.runMode !== 'dry_run') {
      const minimumCost = estimateJobMinimumCostUsd(input)
      await assertUserWithinDailyQuota({
        userId: currentUser.id,
        stage: 'queued',
        operation: 'createAutoVideoJob',
        model: input.videoModel,
        reserveUsd: minimumCost,
      })
    }

    const job = await createAutoVideoJob(input, paramAlignment, currentUser.id)
    await startAutoVideoJob(job.id)

    return NextResponse.json({
      success: true,
      jobId: job.id,
      statusUrl: `/api/auto-video-jobs/${job.id}`,
    })
  } catch (error: any) {
    if (error?.code === 'quota_exceeded_daily' || String(error?.message || '').includes('quota_exceeded_daily')) {
      const quota = error?.quota || null
      return NextResponse.json(
        {
          error: '今日额度不足，任务未创建',
          details: error?.message || 'quota_exceeded_daily',
          code: 'quota_exceeded_daily',
          quota,
        },
        { status: 402 }
      )
    }
    return NextResponse.json(
      { error: '创建自动视频任务失败', details: error?.message || '未知错误' },
      { status: 400 }
    )
  }
}
