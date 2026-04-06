import { mkdir } from 'fs/promises'
import { readFile } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import { createAIClient, downloadGeneratedVideo } from '@/lib/ai-provider'
import { estimateCostUsd } from '@/lib/auto-video/cost'
import { readStudioProject, patchStudioProject } from './store'
import { recordStudioUsage } from './usage'
import { StudioKeyframe, VideoGenerationError, VideoStyle } from './types'
import { FRAME_IMAGE_DIR } from './image-store'

export const FRAME_VIDEO_DIR = path.join(process.cwd(), 'public', 'studio-frame-videos')

export async function ensureFrameVideoDir() {
  if (!existsSync(FRAME_VIDEO_DIR)) {
    await mkdir(FRAME_VIDEO_DIR, { recursive: true })
  }
}

/** Veo3 视频时长范围（秒） */
export function sanitizeVeoDurationSeconds(seconds: number | null | undefined) {
  const parsed = Number(seconds)
  if (!Number.isFinite(parsed)) return 4
  return Math.max(4, Math.min(8, Math.round(parsed)))
}

function isDurationOutOfBoundsError(error: unknown) {
  const message = String((error as any)?.message || '')
  return /durationSeconds.*out of bound|between 4 and 8|INVALID_ARGUMENT/i.test(message)
}

/** 防止 Veo 生成字幕/文字的固定后缀 */
const NO_TEXT_SUFFIX =
  'Absolutely no text overlays, no subtitles, no captions, no watermarks, no logo, no letters, no numbers, no typography, no headline bar, no lower-third, no ticker, no caption strip, no poster, no signage, no document text, no screen text, no UI overlay, and no on-screen text of any kind.'

const STYLE_GUIDE: Record<VideoStyle, string> = {
  cinematic: 'cinematic film quality, dramatic lighting, shallow depth of field, subtle camera movement',
  minimal: 'clean minimal aesthetics, soft light, static or very slow camera',
  energetic: 'dynamic fast cuts, vibrant colors, energetic motion, bold composition',
  documentary: 'documentary realism, natural lighting, steady or handheld camera',
}

const GENERIC_ABSTRACT_PATTERN = /futuristic|holographic|neon|cyberpunk|abstract|sci-fi|data network hub|ethereal/i

function buildGroundedVideoPrompt(params: {
  title: string
  styleDesc: string
  keyframe: StudioKeyframe
  continuityHint: string
  positionLabel: string
}) {
  const facts = (params.keyframe.eventFacts || []).filter(Boolean).slice(0, 2)
  const source = (params.keyframe.sourceRefs || []).filter((s) => s.url).slice(0, 1)
  const factLine = facts.length
    ? facts.join(' | ')
    : `${params.title} concrete news event briefing in a real newsroom and analyst workspace`
  const sourceLine = source.length ? `${source[0].title} (${source[0].url})` : ''
  return `Documentary news scene for "${params.title}" (${params.positionLabel}). Grounded event facts: ${factLine}. Source: ${sourceLine}. Show a real-world moment tied to these facts with identifiable people, objects, and setting; natural camera move, plausible lighting, coherent composition, emotionally restrained newsroom tone. Facts are semantic guidance only and must never appear as visible words in frame. ${params.continuityHint} ${params.styleDesc}. ${NO_TEXT_SUFFIX}`
}

function imageMimeFromFilename(filename: string) {
  const ext = filename.split('.').pop()?.toLowerCase()
  if (ext === 'png') return 'image/png'
  if (ext === 'webp') return 'image/webp'
  return 'image/jpeg'
}

type LocalImageInput = {
  imageBytes: string
  mimeType: string
  source: 'data-uri' | 'frame-image-file'
}

function parseJsonFromText<T>(text: string): T | null {
  const trimmed = text.trim()
  if (!trimmed) return null

  try {
    return JSON.parse(trimmed) as T
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/)
    if (!match) return null
    try {
      return JSON.parse(match[0]) as T
    } catch {
      return null
    }
  }
}

async function detectRealPersonRiskForImage(image: LocalImageInput): Promise<{ hasRisk: boolean; reason: string }> {
  try {
    const ai = createAIClient()
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          text: '判断图片是否包含明显真人或写实人像风险（包括真人脸、写实肤质、摄影感人物肖像）。仅输出 JSON：{"hasRisk":true|false,"reason":"简短中文原因"}',
        },
        {
          inlineData: {
            mimeType: image.mimeType,
            data: image.imageBytes,
          },
        },
      ],
      config: { temperature: 0, maxOutputTokens: 120 },
    } as any)

    const text = (response.candidates?.[0]?.content?.parts?.[0]?.text || '').trim()
    const parsed = parseJsonFromText<{ hasRisk?: boolean; reason?: string }>(text)
    return {
      hasRisk: Boolean(parsed?.hasRisk),
      reason: parsed?.reason?.trim() || (parsed?.hasRisk ? '检测到真人/写实人像风险' : '未发现真人风险'),
    }
  } catch (error: any) {
    console.warn('[studio/video] 真人风险检测失败，按无风险继续:', error?.message || error)
    return { hasRisk: false, reason: '风险检测失败' }
  }
}

function asVideoError(error: unknown): VideoGenerationError {
  const maybe = error as any
  if (maybe?.stage && maybe?.code && maybe?.message) {
    return {
      stage: maybe.stage,
      code: maybe.code,
      message: String(maybe.message),
    }
  }

  const message = String(maybe?.message || '生成失败')
  if (message.includes('视频生成超时')) {
    return { stage: 'veo_generate', code: 'VEO_TIMEOUT', message }
  }
  if (message.includes('Veo 错误') || message.includes('未返回视频数据')) {
    return { stage: 'veo_generate', code: 'VEO_FAILED', message }
  }
  if (message.includes('download') || message.includes('写入') || message.includes('ENOENT') || message.includes('EACCES')) {
    return { stage: 'download', code: 'DOWNLOAD_FAILED', message }
  }
  if (message.includes('prompt') || message.includes('Gemini')) {
    return { stage: 'prompt', code: 'PROMPT_FAILED', message }
  }

  return { stage: 'unknown', code: 'UNKNOWN_ERROR', message }
}

function createStageError(stage: VideoGenerationError['stage'], code: string, message: string): VideoGenerationError {
  return { stage, code, message }
}

async function resolveImageInput(keyframe: StudioKeyframe): Promise<LocalImageInput | null> {
  const src = keyframe.imageSrc?.trim()
  if (!src) return null

  // 1) data URI（兼容旧数据）
  if (src.startsWith('data:')) {
    const match = src.match(/^data:([^;]+);base64,(.+)$/)
    if (!match) return null
    return {
      imageBytes: match[2],
      mimeType: match[1],
      source: 'data-uri',
    }
  }

  // 2) /api/studio/frame-image/<filename>（当前主路径）
  // 3) /studio-frame-images/<filename>（历史路径）
  let filename = ''
  if (src.startsWith('/api/studio/frame-image/')) {
    filename = decodeURIComponent(src.replace('/api/studio/frame-image/', '').split('?')[0])
  } else if (src.startsWith('/studio-frame-images/')) {
    filename = decodeURIComponent(src.replace('/studio-frame-images/', '').split('?')[0])
  }

  if (!filename) return null
  if (!/^[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp)$/i.test(filename)) return null

  const filePath = path.resolve(FRAME_IMAGE_DIR, filename)
  if (path.relative(FRAME_IMAGE_DIR, filePath).startsWith('..')) return null
  if (!existsSync(filePath)) {
    console.warn('[video-generator] resolveImageInput: 图片文件不存在，回退文生视频', filePath)
    return null
  }

  const buffer = await readFile(filePath)
  return {
    imageBytes: buffer.toString('base64'),
    mimeType: keyframe.imageMimeType || imageMimeFromFilename(filename),
    source: 'frame-image-file',
  }
}

async function submitAndWaitVeo(params: {
  model: string
  prompt: string
  durationSeconds: number
  aspectRatio: '16:9' | '9:16'
  image?: { imageBytes: string; mimeType: string }
}) {
  const ai = createAIClient()

  const runWithDuration = async (durationSeconds: number) => {
    const genParams: any = {
      model: params.model,
      prompt: params.prompt,
        config: {
          durationSeconds,
          aspectRatio: params.aspectRatio,
          resolution: '720p',
          negativePrompt:
            'text, subtitles, captions, watermark, logo, title card, lower-third, ticker, headline, caption strip, poster, signage, document text, screen text, UI overlay, on-screen text, words, letters, characters, numbers, symbols, typography',
        } as any,
    }

    if (params.image) {
      genParams.image = {
        imageBytes: params.image.imageBytes,
        mimeType: params.image.mimeType,
      }
    }

    let operation: any = await ai.models.generateVideos(genParams as any)

    let attempts = 0
    while (!operation.done && attempts < 120) {
      await new Promise((resolve) => setTimeout(resolve, 6000))
      operation = await ai.operations.getVideosOperation({ operation } as any)
      attempts++
    }

    if (!operation.done) throw new Error('视频生成超时（720s），请重试')
    if (operation.error) throw new Error(`Veo 错误: ${JSON.stringify(operation.error)}`)

    const fileObj = operation.response?.generatedVideos?.[0]?.video
    if (!fileObj) throw new Error('Veo 未返回视频数据')

    return { ai, fileObj, durationSeconds }
  }

  try {
    return await runWithDuration(params.durationSeconds)
  } catch (error) {
    if (params.durationSeconds !== 4 && isDurationOutOfBoundsError(error)) {
      console.warn(`[studio/video] Veo duration ${params.durationSeconds}s rejected, retrying with 4s safe duration`)
      return runWithDuration(4)
    }
    throw error
  }
}

/**
 * 构建 Veo 视频生成 prompt。
 *
 * 优先使用关键帧已有的 imagePrompt（详细英文视觉描述），
 * 若没有则调用 Gemini 根据帧标题/方向生成。
 * 最终 prompt 末尾追加强制无字幕限制。
 *
 * 返回 prompt 文本及本次 Gemini 调用的 token 用量（未调用则为 0）。
 */
async function buildVideoPrompt(
  title: string,
  style: VideoStyle,
  keyframe: StudioKeyframe,
  allFrames: StudioKeyframe[],
  frameIndex: number
): Promise<{ prompt: string; inputTokens: number; outputTokens: number }> {
  const styleDesc = STYLE_GUIDE[style] || style
  const positionLabel =
    frameIndex === 0 ? 'opening frame' : frameIndex === allFrames.length - 1 ? 'closing frame' : 'middle frame'
  const continuityHint =
    frameIndex === 0
      ? 'Continuity note: establish the scene and main subject clearly for the opening beat.'
      : frameIndex === allFrames.length - 1
      ? 'Continuity note: resolve the scene with a memorable closing beat while preserving the same world and subject identity.'
      : 'Continuity note: preserve the same subject identity, environment cues, and visual tone as the adjacent shots.'
  const sourceFacts = (keyframe.eventFacts || []).filter(Boolean).slice(0, 3)
  const sourceRefs = (keyframe.sourceRefs || []).filter((s) => s.url).slice(0, 2)
  const sourceHint =
    sourceFacts.length || sourceRefs.length
      ? `Source-grounded facts: ${sourceFacts.join(' | ')}. Source references: ${sourceRefs.map((s) => `${s.title} (${s.url})`).join(' | ')}.`
      : ''

  const groundedFallbackPrompt = buildGroundedVideoPrompt({
    title,
    styleDesc,
    keyframe,
    continuityHint,
    positionLabel,
  })

  if (sourceFacts.length > 0) {
    return {
      prompt: groundedFallbackPrompt,
      inputTokens: 0,
      outputTokens: 0,
    }
  }

  if (keyframe.imagePrompt?.trim()) {
    const base = keyframe.imagePrompt.trim().replace(/\.?\s*$/, '')
    if (GENERIC_ABSTRACT_PATTERN.test(base)) {
      return {
        prompt: groundedFallbackPrompt,
        inputTokens: 0,
        outputTokens: 0,
      }
    }
    return {
      prompt: `${base}. ${sourceHint} Motion direction: natural cinematic movement with smooth acceleration and deceleration, preserving subject identity and scene continuity. Facts are semantic guidance only and must not appear as visible text, labels, signage, document text, screen text, or broadcast overlays. ${continuityHint} ${styleDesc}. Keep visuals tied to real-world event context and avoid generic futuristic abstraction. ${NO_TEXT_SUFFIX}`,
      inputTokens: 0,
      outputTokens: 0,
    }
  }

  const ai = createAIClient()
  const frameDetail = keyframe.imagePrompt?.trim() || 'Generate a visually coherent cinematic shot that matches the project mood and the current story beat.'

  const message = `You are a professional video director. Create a Veo video generation prompt for a single frame.

Project context: a short branded cinematic sequence titled "${title}"
Visual style: ${styleDesc}
Frame position: ${frameIndex + 1} of ${allFrames.length} (${positionLabel})
Frame brief: ${frameDetail}
${continuityHint}
${sourceHint}

Requirements:
- Describe only the VISUAL SCENE: subject, environment, lighting, lens feeling, motion path, mood, color grading
- Specify cinematic motion with a natural move such as slow push-in, parallax dolly, handheld drift, crane rise, or controlled pan
- Keep continuity with adjacent frames so the clip feels like part of one edit, not an isolated stock shot
- Keep all visual elements faithful to source-grounded event facts when provided
- 2-3 sentences, vivid and specific, focused on one coherent action beat
- Write in English only — do NOT use any Chinese characters
- CRITICAL: Do NOT mention text, subtitles, captions, titles, watermarks, or any on-screen writing
- CRITICAL: Explicitly require a clean frame with no letters, no numbers, no logos, and no typography in any area
- CRITICAL: Explicitly forbid headline bars, lower-thirds, news tickers, posters, signage, document text, screen text, UI overlays, or any readable marks
- Do NOT describe people holding signs or reading text
- Avoid generic sci-fi aesthetics unless explicitly required by the source facts

Output ONLY the video prompt, no explanation.`

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: message }] }],
    config: { temperature: 0.2, maxOutputTokens: 220 },
  })

  const usage = response?.usageMetadata
  const inputTokens = Number(usage?.promptTokenCount || 0)
  const outputTokens = Number(usage?.candidatesTokenCount || 0)
  const promptText = (response.candidates?.[0]?.content?.parts?.[0]?.text ?? '').trim()
  const base = promptText || `${styleDesc}, cinematic story moment, coherent subject and environment`
  if (GENERIC_ABSTRACT_PATTERN.test(base)) {
    return {
      prompt: groundedFallbackPrompt,
      inputTokens,
      outputTokens,
    }
  }
  return {
    prompt: `${base.replace(/\.?\s*$/, '')}. ${continuityHint} ${NO_TEXT_SUFFIX}`,
    inputTokens,
    outputTokens,
  }
}

/**
 * 生成单帧视频（Veo3）
 * - 有图片 → image-to-video
 * - 无图片 → text-to-video
 *
 * 全流程异步（Veo 生成约 60–120s），完成后更新项目数据并记录成本
 */
export async function generateFrameVideo(
  projectId: string,
  frameId: string,
  userId?: string
): Promise<void> {
  await ensureFrameVideoDir()

  const project = await readStudioProject(projectId)
  if (!project) throw new Error('项目不存在')

  const frameIndex = project.keyframes.findIndex((f) => f.id === frameId)
  if (frameIndex < 0) throw new Error('关键帧不存在')

  const keyframe = project.keyframes[frameIndex]
  const effectiveUserId = userId || project.userId

  try {
    let generationMode: 'image-to-video' | 'text-to-video' | 'fallback' = 'text-to-video'

    // Step 1: 生成视频描述 prompt
    let videoPrompt = ''
    let promptInputTokens = 0
    let promptOutputTokens = 0
    try {
      const promptResult = await buildVideoPrompt(
        project.title,
        project.style,
        keyframe,
        project.keyframes,
        frameIndex
      )
      videoPrompt = promptResult.prompt
      promptInputTokens = promptResult.inputTokens
      promptOutputTokens = promptResult.outputTokens
    } catch (error: any) {
      throw createStageError('prompt', 'PROMPT_FAILED', error?.message || '视频 prompt 生成失败')
    }

    console.log(`[studio/video] frame=${frameId} prompt="${videoPrompt.slice(0, 80)}..."`)

    // 记录 prompt 生成成本（仅在实际调用了 Gemini 时）
    if (promptInputTokens > 0 || promptOutputTokens > 0) {
      const promptCost = estimateCostUsd({
        model: 'gemini-2.5-flash',
        inputTokens: promptInputTokens,
        outputTokens: promptOutputTokens,
      })
      await recordStudioUsage({
        userId: effectiveUserId,
        projectId,
        operation: 'video_prompt',
        model: 'gemini-2.5-flash',
        inputTokens: promptInputTokens,
        outputTokens: promptOutputTokens,
        costUsd: promptCost,
      })
    }

    // Step 2: 构建 Veo 参数
    // Veo 仅支持 16:9 和 9:16，1:1 需映射为 16:9
    const videoModel = 'veo-3.1-fast-generate-preview'
    const requestedDurationSeconds = sanitizeVeoDurationSeconds(keyframe.durationSeconds)
    let generatedDurationSeconds = requestedDurationSeconds
    const aspectRatio =
      project.aspectRatio === '1:1' ? '16:9' : project.aspectRatio

    // Step 3: 优先 image-to-video，失败回退 text-to-video
    // 若图片文件尚未落盘（时序问题），等待 2s 后重试一次
    let imageInput = await resolveImageInput(keyframe)
    if (!imageInput && keyframe.imageSrc) {
      console.log(`[studio/video] frame=${frameId} 图片文件暂未落盘，等待 2s 后重试`)
      await new Promise((r) => setTimeout(r, 2000))
      imageInput = await resolveImageInput(keyframe)
    }
    let ai: any
    let fileObj: any

    if (imageInput) {
      const personRisk = await detectRealPersonRiskForImage(imageInput)
      if (personRisk.hasRisk) {
        generationMode = 'text-to-video'
        console.log(`[studio/video] frame=${frameId} skip image-to-video due to real-person risk: ${personRisk.reason}`)
        try {
          const result = await submitAndWaitVeo({
            model: videoModel,
            prompt: videoPrompt,
            durationSeconds: requestedDurationSeconds,
            aspectRatio,
          })
          ai = result.ai
          fileObj = result.fileObj
          generatedDurationSeconds = result.durationSeconds
        } catch (error: any) {
          throw createStageError('veo_generate', 'VEO_GENERATE_FAILED', error?.message || '文生视频失败')
        }
      } else {
        generationMode = 'image-to-video'
        console.log(`[studio/video] frame=${frameId} mode=image-to-video source=${imageInput.source}`)
        try {
          const result = await submitAndWaitVeo({
            model: videoModel,
            prompt: videoPrompt,
            durationSeconds: requestedDurationSeconds,
            aspectRatio,
            image: {
              imageBytes: imageInput.imageBytes,
              mimeType: imageInput.mimeType,
            },
          })
          ai = result.ai
          fileObj = result.fileObj
          generatedDurationSeconds = result.durationSeconds
        } catch (imageError: any) {
          generationMode = 'fallback'
          console.warn(`[studio/video] frame=${frameId} image-to-video failed, fallback to text-to-video: ${imageError?.message || 'unknown'}`)
          try {
            const result = await submitAndWaitVeo({
              model: videoModel,
              prompt: videoPrompt,
              durationSeconds: requestedDurationSeconds,
              aspectRatio,
            })
            ai = result.ai
            fileObj = result.fileObj
            generatedDurationSeconds = result.durationSeconds
          } catch (fallbackError: any) {
            throw createStageError('veo_generate', 'VEO_FALLBACK_FAILED', fallbackError?.message || '回退文生视频失败')
          }
        }
      }
    } else {
      generationMode = 'text-to-video'
      console.log(`[studio/video] frame=${frameId} mode=text-to-video reason=no-readable-image`)
      try {
        const result = await submitAndWaitVeo({
          model: videoModel,
          prompt: videoPrompt,
          durationSeconds: requestedDurationSeconds,
          aspectRatio,
        })
        ai = result.ai
        fileObj = result.fileObj
        generatedDurationSeconds = result.durationSeconds
      } catch (error: any) {
        throw createStageError('veo_generate', 'VEO_GENERATE_FAILED', error?.message || '文生视频失败')
      }
    }

    // Step 5: 下载到本地 public 目录
    const filename = `${projectId}-${frameId}-${Date.now()}.mp4`
    const outPath = path.join(FRAME_VIDEO_DIR, filename)
    try {
      await downloadGeneratedVideo(ai!, fileObj, outPath)
    } catch (error: any) {
      throw createStageError('download', 'VIDEO_DOWNLOAD_FAILED', error?.message || '视频下载失败')
    }

    const videoSrc = `/api/studio/frame-video/stream/${filename}`
    console.log(`[studio/video] frame=${frameId} done mode=${generationMode} → ${videoSrc}`)

    // Step 6: 记录 Veo 视频生成成本（按视频时长计费）
    const veoCost = estimateCostUsd({
      model: videoModel,
      inputTokens: 0,
      outputTokens: 0,
      durationSeconds: generatedDurationSeconds,
    })
    await recordStudioUsage({
      userId: effectiveUserId,
      projectId,
      operation: 'video_generate',
      model: videoModel,
      inputTokens: 0,
      outputTokens: 0,
      costUsd: veoCost,
    })
    console.log(`[studio/video] frame=${frameId} cost=$${veoCost} (${generatedDurationSeconds}s generated, timeline ${keyframe.durationSeconds ?? 4}s)`) 

    // Step 8: 更新项目（重新读取最新快照，避免覆盖并发修改）
    const latest = await readStudioProject(projectId)
    if (!latest) {
      console.error(`[studio/video] frame=${frameId} patch SKIPPED: project ${projectId} not found after video generation`)
    } else {
      await patchStudioProject(projectId, {
        keyframes: latest.keyframes.map((f) =>
          f.id === frameId
            ? {
                ...f,
                videoSrc,
                videoStatus: 'done',
                videoError: undefined,
                videoGenerationMode: generationMode,
              }
            : f
        ),
      })
      console.log(`[studio/video] frame=${frameId} patch OK`)
    }
  } catch (error: any) {
    const normalizedError = asVideoError(error)
    console.error(`[studio/video] frame=${frameId} FAILED:`, normalizedError)
    const latest = await readStudioProject(projectId)
    if (latest) {
      await patchStudioProject(projectId, {
        keyframes: latest.keyframes.map((f) =>
          f.id === frameId
            ? {
                ...f,
                videoStatus: 'failed',
                videoError: normalizedError,
                videoGenerationMode: undefined,
              }
            : f
        ),
      })
    }
    throw normalizedError
  }
}
