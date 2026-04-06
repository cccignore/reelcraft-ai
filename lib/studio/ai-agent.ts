import { createAIClient, resolveModelName, getActiveProvider } from '@/lib/ai-provider'
import { estimateCostUsd } from '@/lib/auto-video/cost'
import { StudioKeyframe, ChatMessage, AgentEvent } from './types'
import { newKeyframe } from './store'
import { recordStudioUsage } from './usage'
import { saveFrameImage } from './image-store'
import { detectChineseContent, withChineseLocale, CHINESE_LOCALE_SCENE_GUIDANCE } from './chinese-locale'

/**
 * 从 Gemini SDK 流式/非流式响应中提取 token 用量
 */
function extractUsageMeta(response: any): { inputTokens: number; outputTokens: number } {
  const usage =
    response?.usageMetadata ||
    response?.response?.usageMetadata ||
    null
  if (!usage) return { inputTokens: 0, outputTokens: 0 }
  const inputTokens =
    Number(usage.promptTokenCount || 0) + Number(usage.cachedContentTokenCount || 0)
  const outputTokens = Number(usage.candidatesTokenCount || 0)
  return { inputTokens, outputTokens }
}

/**
 * 构建 AI Agent 系统提示词
 */
function buildSystemPrompt(title: string, keyframes: StudioKeyframe[], style: string): string {
  const framesContext = keyframes
    .map((f, i) => {
      const parts = [`第${i + 1}帧`]
      if (f.title) parts.push(`标题: "${f.title}"`)
      if (f.text) parts.push(`字幕: "${f.text}"`)
      if (f.sourceRefs?.length) {
        parts.push(`来源: ${f.sourceRefs.map((s) => `${s.title}(${s.url})`).join('；')}`)
      }
      if (!f.title && !f.text) parts.push(`(待生成)`)
      return parts.join(' | ')
    })
    .join('\n')

  return `你是一位专业的视频内容创作助手，正在协助制作一支标题为「${title}」的视频。

视频风格：${style}
视频共 ${keyframes.length} 个关键帧，整体叙事结构如下：
${framesContext}

你的核心职责：
1. 小标题（title）：简短的方向定位词，3-8字，帮助把握该帧主题，不在视频画面中展示
2. 文案（text）：简洁有力的口播/解说文案，通常10-25字，用于最终成片字幕层，但不写入原始生成素材
3. 图片提示词（prompt）：详细的英文图像生成描述，包含场景、色调、构图、风格等

回答要求：
- 始终用中文回复（图片提示词除外，需用英文）
- 字幕简洁精炼，避免冗余、口号化和空泛形容词堆砌
- 图片 prompt 必须体现主体、环境、景别、镜头语言、光线、色温、构图和材质细节
- 所有关键帧要保持同一支视频的视觉连续性：角色、服装、时间段、空间线索不要跳脱
- 若当前帧位于开头，应更像建立场；中间帧强调推进；结尾帧强调收束和记忆点
- 图片 prompt 只输出英文，不要带解释，不要写参数，不要出现任何画面文字、logo、水印、字幕框、数字、英文字母或中文字符`
}

/**
 * 构建用户请求消息
 */
function buildUserMessage(
  targetFrameIndex: number,
  operation: 'title' | 'text' | 'image' | 'all',
  keyframes: StudioKeyframe[],
  title: string
): string {
  const frame = keyframes[targetFrameIndex]
  const frameLabel = `第${targetFrameIndex + 1}帧`
  const positionLabel =
    targetFrameIndex === 0
      ? '开头'
      : targetFrameIndex === keyframes.length - 1
      ? '结尾'
      : `中间（第${targetFrameIndex + 1}/${keyframes.length}帧）`
  const previousFrame = targetFrameIndex > 0 ? keyframes[targetFrameIndex - 1] : null
  const nextFrame = targetFrameIndex < keyframes.length - 1 ? keyframes[targetFrameIndex + 1] : null
  const continuityBlock = [
    previousFrame
      ? `上一帧参考: 标题「${previousFrame.title || '无'}」；文案「${previousFrame.text || '无'}」`
      : '上一帧参考: 无（开场）',
    nextFrame
      ? `下一帧参考: 标题「${nextFrame.title || '无'}」；文案「${nextFrame.text || '无'}」`
      : '下一帧参考: 无（结尾）',
  ].join('\n')
  const sourceBlock = frame?.sourceRefs?.length
    ? `来源依据:\n${frame.sourceRefs.map((s, idx) => `${idx + 1}. ${s.title} (${s.url})`).join('\n')}`
    : '来源依据: 无'

  if (operation === 'title') {
    return `请为「${title}」视频的${frameLabel}生成小标题（3-8字，方向定位词）。
该帧位置：${positionLabel}
${continuityBlock}
${sourceBlock}
${frame?.text ? `当前字幕: "${frame.text}"` : ''}
直接输出小标题文字，不需要解释，不要使用标点。`
  }

  if (operation === 'text') {
    return `请为「${title}」视频的${frameLabel}生成文案（10-25字，简洁有力）。
该帧位置：${positionLabel}
${continuityBlock}
${sourceBlock}
${frame?.title ? `当前标题: "${frame.title}"` : ''}
${frame?.text ? `当前文案: "${frame.text}"` : ''}
直接输出文案内容，不需要解释；要有画面感和推进感，避免空泛宣传语；不要写任何画面叠加文字指令。`
  }

  if (operation === 'image') {
    const isChineseContext = detectChineseContent({ topic: title })
    return `请为${frameLabel}生成图片提示词（英文）。
该帧位置：${positionLabel}
${continuityBlock}
${sourceBlock}
${frame?.title ? `该帧标题: "${frame.title}"` : ''}
${frame?.text ? `该帧文案: "${frame.text}"` : ''}
视频标题: ${title}
直接输出详细英文 prompt，必须包含：主体、场景、景别、镜头角度、光线、色调、材质细节、情绪氛围；不要出现任何画面文字、logo、水印、数字、字母或排版说明；禁止 futuristic/holographic/neon/cyberpunk/abstract 这类泛科技审美词。${isChineseContext ? CHINESE_LOCALE_SCENE_GUIDANCE : ''}`
  }

  // all
  return `请为「${title}」视频的${frameLabel}同时生成小标题、文案和图片提示词。
该帧位置：${positionLabel}
${continuityBlock}
${sourceBlock}
${frame?.text ? `当前文案: "${frame.text}"` : ''}

严格按以下格式输出，不要偏离此格式，不要加任何额外解释：
[标题]
（3-8字的小标题，用于方向定位）

[文案]
（10-25字的中文字幕，用于最终成片字幕层，但不写入原始生成素材）

[图片提示词]
（详细英文 prompt，描述主体/镜头/场景/光线/色调/构图/风格，且不出现画面文字/数字/字母）`
}

/**
 * 解析 AI 回复，提取标题、字幕和图片 prompt
 */
export function parseAgentResponse(
  text: string,
  operation: 'title' | 'text' | 'image' | 'all'
): { generatedTitle?: string; generatedText?: string; imagePrompt?: string } {
  if (operation === 'title') {
    return { generatedTitle: text.trim() }
  }

  if (operation === 'image') {
    return { imagePrompt: text.trim() }
  }

  if (operation === 'text') {
    const cleaned = text
      .replace(/[\n\r]*[\*\[]*\s*(图片(描述|提示词|prompt)|image\s*prompt)[：:：\]\*][\s\S]*/i, '')
      .trim()
    return { generatedText: cleaned || text.trim() }
  }

  // operation === 'all'
  const titleSection =
    /(?:\[标题\]|\*{1,2}\[?标题\]?\*{1,2})[：:]?\s*([\s\S]*?)(?=\n[\n\r]*\s*(?:\[(?:字幕|文案)\]|\*{1,2}\[?(?:字幕|文案)|$))/i
  const textSection =
    /(?:\[(?:字幕|文案)\]|\*{1,2}\[?(?:字幕|文案)\]?\*{1,2})[：:]?\s*([\s\S]*?)(?=\n[\n\r]*\s*(?:\[图片提示词\]|\*{1,2}\[?图片|image\s*prompt)|$)/i
  const promptSection =
    /(?:\[图片提示词\]|\*{1,2}\[?图片[^\n]*\]?\*{1,2}[：:]?|image\s*prompt[：:]?)\s*([\s\S]*?)$/i

  const titleMatch = text.match(titleSection)
  const textMatch = text.match(textSection)
  const promptMatch = text.match(promptSection)

  return {
    generatedTitle: titleMatch?.[1]?.trim(),
    generatedText: textMatch?.[1]?.trim(),
    imagePrompt: promptMatch?.[1]?.trim(),
  }
}

const GENERIC_VISUAL_PATTERN = /futuristic|holographic|neon|cyberpunk|abstract|data network|glowing grid|ethereal/i
const TEXT_RISK_PATTERN = /text overlay|headline|lower[ -]?third|ticker|caption strip|news chyron|banner|poster|signage|billboard|document text|screen text|ui overlay|newspaper|magazine cover|title card/i

function buildGroundedImagePrompt(title: string, frame?: StudioKeyframe): string {
  const facts = (frame?.eventFacts || []).filter(Boolean).slice(0, 2)
  const refs = (frame?.sourceRefs || []).filter((s) => s.url).slice(0, 1)
  const factLine =
    facts.length > 0
      ? facts.join(' | ')
      : `${title} industry news event briefing in a newsroom with analysts discussing a concrete announcement`
  const sourceLine = refs.length ? `${refs[0].title} (${refs[0].url})` : ''
  return `Event-grounded editorial image for ${title}. Facts: ${factLine}. Source: ${sourceLine}. Show one concrete real-world news moment with identifiable people, objects, and setting; documentary realism, natural light, candid composition. The facts are semantic background only, never render them as visible words. No headline bars, no lower-third, no ticker, no caption strip, no poster, no signage, no document text, no screen text, no UI overlay, absolutely no text, no subtitles, no logo, no watermark, no letters, no numbers, no typography, avoid abstract futuristic visuals.`
}

function normalizeImagePrompt(prompt: string, title: string, frame?: StudioKeyframe): string {
  const trimmed = prompt.trim()
  if (!trimmed) return buildGroundedImagePrompt(title, frame)
  if (GENERIC_VISUAL_PATTERN.test(trimmed)) return buildGroundedImagePrompt(title, frame)
  const sanitized = trimmed
    .replace(/headline bars?|lower[ -]?thirds?|tickers?|caption strips?|news chyron/gi, 'clean cinematic frame')
    .replace(/posters?|signage|billboards?|document text|screen text|ui overlays?/gi, 'scene details')
    .replace(/newspapers?|magazine covers?|title cards?/gi, 'editorial scene')
    .trim()
  if (TEXT_RISK_PATTERN.test(sanitized)) return buildGroundedImagePrompt(title, frame)
  return `${sanitized.replace(/\.?\s*$/, '')}. Facts are for semantic guidance only; do not render any visible words or symbols in the image.`
}

/**
 * 生成图片（使用 nano-banana-pro-preview 模型）
 * 生成后自动保存为磁盘文件，返回文件 URL 路径而非 base64 data URI，
 * 避免大体积图片数据被序列化进项目 JSON 导致接口性能下降。
 *
 * 当默认 provider（如 Vertex AI）不可用时，自动回退到 Gemini API (AI Studio)。
 */
export async function generateFrameImage(
  imagePrompt: string,
  title: string,
  style: string,
  saveOptions?: { projectId: string; frameId: string }
): Promise<{ imageSrc: string; mimeType: string; inputTokens: number } | null> {
  const fullPrompt = `Create a polished key visual for a story-driven video frame.
Project title: "${title}"
Style direction: ${style}, premium cinematography, intentional composition, realistic lighting depth.
Frame brief: ${imagePrompt}
Requirements:
- one coherent scene with a clear focal subject
- strong foreground, midground, and background separation when appropriate
- natural lighting, believable materials, cinematic color contrast
- facts and title are semantic guidance only; never render them as visible words
- absolutely no text, no subtitles, no watermark, no logo, no letters, no numbers, no typography
- no headline bar, no lower-third, no ticker, no caption strip, no poster, no signage, no document text, no screen text, no UI overlay
- no collage, no split screen
- avoid generic stock-photo framing; prefer a deliberate camera angle and emotional atmosphere`

  const activeProvider = getActiveProvider()
  const providers: Array<'gemini' | 'vertex'> =
    activeProvider === 'vertex' ? ['vertex', 'gemini'] : ['gemini']

  for (const provider of providers) {
    try {
      const ai = createAIClient(provider)
      const modelName = resolveModelName('nano-banana-pro-preview', provider)

      console.log(`[studio/ai-agent] 尝试用 ${provider} 生成图片，模型: ${modelName}`)

      const response = await ai.models.generateContent({
        model: modelName,
        contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
        config: {
          responseModalities: ['TEXT', 'IMAGE'],
        },
      })

      const parts = response.candidates?.[0]?.content?.parts ?? []
      for (const part of parts) {
        if (part.inlineData?.data && part.inlineData?.mimeType) {
          const mimeType = part.inlineData.mimeType
          const base64Data = part.inlineData.data
          const usage = extractUsageMeta(response)

          if (saveOptions?.projectId && saveOptions?.frameId) {
            try {
              const filePath = await saveFrameImage(
                saveOptions.projectId,
                saveOptions.frameId,
                base64Data,
                mimeType
              )
              return { imageSrc: filePath, mimeType, inputTokens: usage.inputTokens }
            } catch (saveErr) {
              console.error('[studio/ai-agent] 图片保存失败，回退到 data URI:', saveErr)
            }
          }

          return {
            imageSrc: `data:${mimeType};base64,${base64Data}`,
            mimeType,
            inputTokens: usage.inputTokens,
          }
        }
      }

      console.warn(`[studio/ai-agent] ${provider} 返回无图片数据`)
    } catch (error) {
      console.error(`[studio/ai-agent] 图片生成失败 (${provider}):`, error)
      if (provider !== providers[providers.length - 1]) {
        console.log(`[studio/ai-agent] 回退到下一个 provider…`)
      }
    }
  }

  return null
}

/**
 * 流式 AI Agent — 生成 title/text/imagePrompt，通过回调推送事件
 */
export async function runAgentStream(params: {
  title: string
  style: string
  keyframes: StudioKeyframe[]
  targetFrameIndex: number
  operation: 'title' | 'text' | 'image' | 'all'
  history: ChatMessage[]
  userId?: string
  projectId?: string
  onEvent: (event: AgentEvent) => void
}): Promise<void> {
  const { title, style, keyframes, targetFrameIndex, operation, history, onEvent } = params
  const userId = params.userId || ''
  const projectId = params.projectId || ''
  const frame = keyframes[targetFrameIndex]
  const lockedImagePrompt = frame?.imagePrompt?.trim() || ''

  try {
    if (operation === 'image' && lockedImagePrompt) {
      const prompt = normalizeImagePrompt(lockedImagePrompt, title, frame)
      onEvent({ type: 'prompt_done', frameIndex: targetFrameIndex, imagePrompt: prompt })
      onEvent({ type: 'image_start', frameIndex: targetFrameIndex })

      const frameId = frame?.id
      const result = await generateFrameImage(
        prompt,
        title,
        style,
        projectId && frameId ? { projectId, frameId } : undefined
      )

      if (!result) throw new Error('图片生成失败，请重试')

      onEvent({
        type: 'image_done',
        frameIndex: targetFrameIndex,
        imageSrc: result.imageSrc,
        mimeType: result.mimeType,
      })

      const totalInputTokens = result.inputTokens
      const totalOutputTokens = 0
      const totalCostUsd = Number(
        estimateCostUsd({ model: 'nano-banana-pro-preview', inputTokens: 0, outputTokens: 0 }).toFixed(8)
      )

      let usageTotalCostUsd: number | undefined = undefined
      if (userId && projectId) {
        const usageResult = await recordStudioUsage({
          userId,
          projectId,
          operation,
          model: 'nano-banana-pro-preview',
          inputTokens: totalInputTokens,
          outputTokens: totalOutputTokens,
          costUsd: totalCostUsd,
        })
        usageTotalCostUsd = usageResult?.projectTotalCostUsd
      }

      onEvent({
        type: 'usage',
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        costUsd: totalCostUsd,
        deltaCostUsd: totalCostUsd,
        totalCostUsd: usageTotalCostUsd,
        operation,
      })

      onEvent({ type: 'done' })
      return
    }

    const ai = createAIClient()
    const systemInstruction = buildSystemPrompt(title, keyframes, style)
    const userMessage = buildUserMessage(targetFrameIndex, operation, keyframes, title)

    const chat = ai.chats.create({
      model: 'gemini-2.5-flash',
      history,
      config: {
        systemInstruction,
        temperature: 0.8,
        maxOutputTokens: 1024,
      },
    })

    let fullText = ''
    let lastChunk: any = null
    const stream = await chat.sendMessageStream({ message: userMessage })

    for await (const chunk of stream) {
      lastChunk = chunk
      const chunkText = chunk.text ?? ''
      if (chunkText) {
        fullText += chunkText
        if (operation !== 'image') {
          onEvent({ type: 'text_chunk', frameIndex: targetFrameIndex, text: chunkText })
        }
      }
    }

    const { generatedTitle, generatedText, imagePrompt } = parseAgentResponse(fullText, operation)

    if (generatedTitle) {
      onEvent({ type: 'title_done', frameIndex: targetFrameIndex, title: generatedTitle })
    }
    if (generatedText) {
      onEvent({ type: 'text_done', frameIndex: targetFrameIndex, fullText: generatedText })
    }
    const shouldPreserveImagePrompt =
      (operation === 'image' || operation === 'all') && Boolean(lockedImagePrompt)
    const normalizedPrompt = normalizeImagePrompt(
      shouldPreserveImagePrompt ? lockedImagePrompt : imagePrompt || '',
      title,
      frame
    )

    if (operation === 'image') {
      onEvent({ type: 'prompt_done', frameIndex: targetFrameIndex, imagePrompt: normalizedPrompt })
    }
    if (operation === 'all') {
      onEvent({ type: 'prompt_done', frameIndex: targetFrameIndex, imagePrompt: normalizedPrompt })
    }

    const updatedHistory: ChatMessage = {
      role: 'model',
      parts: [{ text: fullText }],
    }
    onEvent({ type: 'assistant_message', message: updatedHistory })

    // 提取 token 用量，计算成本
    const usage = extractUsageMeta(lastChunk)
    const textCost = estimateCostUsd({
      model: 'gemini-2.5-flash',
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
    })

    let totalInputTokens = usage.inputTokens
    let totalOutputTokens = usage.outputTokens
    let totalCostUsd = textCost

    // 图片生成
    if (operation === 'image' || operation === 'all') {
      onEvent({ type: 'image_start', frameIndex: targetFrameIndex })
      const prompt = shouldPreserveImagePrompt
        ? normalizedPrompt
        : normalizeImagePrompt(imagePrompt || fullText, title, frame)
      const frameId = frame?.id
      const result = await generateFrameImage(prompt, title, style,
        projectId && frameId ? { projectId, frameId } : undefined
      )
      if (result) {
        onEvent({
          type: 'image_done',
          frameIndex: targetFrameIndex,
          imageSrc: result.imageSrc,
          mimeType: result.mimeType,
        })
        const imgCost = estimateCostUsd({ model: 'nano-banana-pro-preview', inputTokens: 0, outputTokens: 0 })
        totalInputTokens += result.inputTokens
        totalCostUsd = Number((totalCostUsd + imgCost).toFixed(8))
      }
    }

    let usageTotalCostUsd: number | undefined = undefined

    // 持久化成本到 SQLite
    if (userId && projectId) {
      const usageResult = await recordStudioUsage({
        userId,
        projectId,
        operation,
        model: 'gemini-2.5-flash',
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        costUsd: totalCostUsd,
      })
      usageTotalCostUsd = usageResult?.projectTotalCostUsd
    }

    onEvent({
      type: 'usage',
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      costUsd: totalCostUsd,
      deltaCostUsd: totalCostUsd,
      totalCostUsd: usageTotalCostUsd,
      operation,
    })

    onEvent({ type: 'done' })
  } catch (error: any) {
    console.error('[studio/ai-agent] Agent 执行失败:', error)
    onEvent({ type: 'error', message: error?.message || '生成失败，请重试' })
  }
}

/**
 * 根据项目标题和描述，AI 一次性生成关键帧模板（含 title/subtitle/imagePrompt）
 */
export async function scaffoldKeyframes(params: {
  title: string
  description: string
  style?: string
}): Promise<StudioKeyframe[]> {
  const { title, description, style = 'cinematic' } = params
  const ai = createAIClient()

  const isChineseContext = detectChineseContent({ topic: title, body: description })
  const prompt = `你是一位专业视频策划师。请根据以下信息，为视频规划 4-6 个关键帧，每帧包含小标题、文案和图片提示词。

视频标题：${title}
创作方向：${description}
视频风格：${style}

输出要求：
1. 只输出 JSON 数组，不要加任何 markdown 代码块（不要用 \`\`\`json），不要有任何前缀或后缀文字
2. 每帧 imagePrompt 不超过 60 个单词，简洁精炼
3. 每帧都要体现镜头推进关系，前后帧不能像彼此无关的海报

格式如下：
[{"title":"标题","text":"字幕文字","imagePrompt":"English prompt"}]

要求：
- 4-5 帧，叙事完整，有开头-发展-结尾结构
- 文案简洁有力（10-25字），用于脚本参考，不在画面中叠加显示
- 图片 prompt 描述关键视觉要素：主体、场景、景别、镜头角度、光线、色调、构图
- 每个 imagePrompt 必须是英文，避免抽象空词，避免 on-screen text, subtitle, watermark, letters, numbers, typography${isChineseContext ? CHINESE_LOCALE_SCENE_GUIDANCE : ''}`

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: { temperature: 0.7, maxOutputTokens: 4096 },
  })

  const rawText = response.candidates?.[0]?.content?.parts?.[0]?.text ?? ''

  // 去除可能的 markdown 代码块包裹（```json ... ``` 或 ``` ... ```）
  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim()

  // 提取 JSON 数组（兼容 stripped 后直接是数组，或仍有前后文字的情况）
  const jsonMatch = stripped.match(/\[[\s\S]*\]/)
  if (!jsonMatch) {
    console.error('[studio/ai-agent] scaffold 解析失败, 原始输出:', rawText.slice(0, 200))
    return []
  }

  let parsed: Array<{ title?: string; text?: string; imagePrompt?: string }>
  try {
    parsed = JSON.parse(jsonMatch[0])
  } catch (e) {
    console.error('[studio/ai-agent] scaffold JSON 解析异常:', e)
    return []
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    console.error('[studio/ai-agent] scaffold 解析结果为空数组')
    return []
  }

  return parsed.map((item, i) =>
    newKeyframe(i, {
      title: item.title || '',
      text: item.text || '',
      imagePrompt: withChineseLocale(item.imagePrompt || '', isChineseContext),
    })
  )
}
