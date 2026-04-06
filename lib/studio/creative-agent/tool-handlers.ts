import { getAcquisitionProvider } from '@/lib/acquisition-provider'
import { buildArticleExtractionError, extractArticleContent } from '@/lib/acquisition-provider/article-content'
import { generateFrameImage } from '@/lib/studio/ai-agent'
import { newKeyframe, patchStudioProject, readStudioProject } from '@/lib/studio/store'
import type { StudioKeyframe } from '@/lib/studio/types'
import type {
  CreativeAgentEvent,
  CreativeAgentParams,
  ToolCallResult,
  VideoPlan,
  KeyframeReadyData,
  KeyframeImageDoneData,
} from './types'

function emit(params: CreativeAgentParams, event: CreativeAgentEvent) {
  params.onEvent(event)
}

export async function handleWebSearch(
  args: { query: string; timeWindow?: string },
  params: CreativeAgentParams
): Promise<Record<string, unknown>> {
  emit(params, {
    type: 'agent_activity',
    data: { phase: 'research', tool: 'web_search', message: `正在搜索：${args.query}` },
  })

  try {
    const provider = getAcquisitionProvider()
    const results = await provider.search(args.query, {
      limit: 8,
      timeWindow: args.timeWindow as '24h' | '7d' | '30d' | undefined,
    })

    const simplified = results.map((r) => ({
      title: r.title,
      url: r.url,
      snippet: r.snippet || '',
      publishedAt: r.publishedAt || '',
    }))

    emit(params, {
      type: 'agent_activity',
      data: {
        phase: 'research',
        tool: 'web_search',
        message: `搜索完成，找到 ${simplified.length} 条结果`,
        detail: simplified.map((r) => r.title).join('、'),
      },
    })

    return { results: simplified, count: simplified.length }
  } catch (err: any) {
    console.error('[creative-agent/web_search] 搜索失败:', err)
    return { error: err?.message || '搜索失败', results: [], count: 0 }
  }
}

export async function handleExtractArticle(
  args: { url: string; focus?: string },
  params: CreativeAgentParams
): Promise<Record<string, unknown>> {
  emit(params, {
    type: 'agent_activity',
    data: { phase: 'research', tool: 'extract_article', message: `正在阅读文章…`, detail: args.url },
  })

  try {
    const provider = getAcquisitionProvider()
    const { title, body, insufficient } = await extractArticleContent({
      provider,
      url: args.url,
      prompt: args.focus ? `Focus on: ${args.focus}` : undefined,
      logLabel: 'creative-agent/extract_article',
    })

    if (insufficient) {
      return { error: buildArticleExtractionError(args.url), title: title || '', content: '' }
    }

    const content = body
    const truncated = content.length > 6000 ? content.slice(0, 6000) + '\n\n…(内容已截断)' : content

    emit(params, {
      type: 'agent_activity',
      data: {
        phase: 'research',
        tool: 'extract_article',
        message: `阅读完成：${title || '未知标题'}`,
        detail: `${truncated.length} 字`,
      },
    })

    return {
      title: title || '',
      url: args.url,
      content: truncated,
    }
  } catch (err: any) {
    console.error('[creative-agent/extract_article] 提取失败:', err)
    return { error: err?.message || '文章提取失败', title: '', content: '' }
  }
}

export async function handlePlanVideo(
  args: VideoPlan,
  params: CreativeAgentParams
): Promise<Record<string, unknown>> {
  emit(params, {
    type: 'agent_activity',
    data: {
      phase: 'planning',
      tool: 'plan_video',
      message: `视频规划完成：${args.frames.length} 个关键帧`,
    },
  })

  const skeletonKeyframes: StudioKeyframe[] = args.frames.map((frame, index) =>
    newKeyframe(index, {
      title: frame.title,
      text: '',
      skeleton: true,
    } as Partial<StudioKeyframe>)
  )

  const project = await readStudioProject(params.projectId)
  if (project) {
    // 合并旧帧：已有真实内容的帧只更新 title，不覆盖用户已编辑的内容
    const existing = project.keyframes
    const mergedKeyframes = skeletonKeyframes.map((sk, i) => {
      const old = existing[i]
      if (old && !old.skeleton) return { ...old, title: sk.title }
      return sk
    })
    await patchStudioProject(params.projectId, {
      title: args.title,
      description: args.summary,
      keyframes: mergedKeyframes,
    })
  }

  emit(params, {
    type: 'plan_ready',
    data: {
      frameCount: args.frames.length,
      titles: args.frames.map((f) => f.title),
      summary: args.summary,
      keyframes: skeletonKeyframes,  // plan_ready 仍发送原始骨架供前端显示规划结构
    },
  })

  return {
    success: true,
    frameCount: args.frames.length,
    message: `已规划 ${args.frames.length} 个关键帧，请依次调用 create_keyframe 生成每帧内容`,
  }
}

export async function handleCreateKeyframe(
  args: { index: number; title: string; text: string; imagePrompt: string },
  params: CreativeAgentParams
): Promise<Record<string, unknown>> {
  emit(params, {
    type: 'agent_activity',
    data: {
      phase: 'generating',
      tool: 'create_keyframe',
      message: `正在生成第 ${args.index + 1} 帧：${args.title}`,
    },
  })

  const project = await readStudioProject(params.projectId)
  if (!project) return { error: '项目不存在' }

  const existingFrame = project.keyframes[args.index]
  if (!existingFrame) return { error: `帧索引 ${args.index} 不存在，请先调用 plan_video` }

  const updatedKeyframe: StudioKeyframe = {
    ...existingFrame,
    title: args.title,
    text: args.text,
    imagePrompt: args.imagePrompt,
    skeleton: undefined,
  } as StudioKeyframe

  const keyframes = [...project.keyframes]
  keyframes[args.index] = updatedKeyframe
  await patchStudioProject(params.projectId, { keyframes })

  emit(params, {
    type: 'keyframe_ready',
    data: { index: args.index, keyframe: updatedKeyframe } satisfies KeyframeReadyData,
  })

  emit(params, {
    type: 'agent_activity',
    data: {
      phase: 'generating',
      tool: 'create_keyframe',
      message: `正在为第 ${args.index + 1} 帧生成配图…`,
    },
  })

  const style = params.style || project.style || 'cinematic'
  const imageResult = await generateFrameImage(
    args.imagePrompt,
    project.title || params.topic,
    style,
    { projectId: params.projectId, frameId: existingFrame.id }
  )

  if (imageResult) {
    const withImage: StudioKeyframe = {
      ...updatedKeyframe,
      imageSrc: imageResult.imageSrc,
      imageMimeType: imageResult.mimeType,
    }
    const kfs = [...(await readStudioProject(params.projectId))!.keyframes]
    kfs[args.index] = withImage
    await patchStudioProject(params.projectId, { keyframes: kfs })

    emit(params, {
      type: 'keyframe_image_done',
      data: {
        index: args.index,
        frameId: existingFrame.id,
        imageSrc: imageResult.imageSrc,
        mimeType: imageResult.mimeType,
      } satisfies KeyframeImageDoneData,
    })
  }

  return {
    success: true,
    index: args.index,
    hasImage: Boolean(imageResult),
    message: `第 ${args.index + 1} 帧已创建${imageResult ? '（含配图）' : '（配图生成失败）'}`,
  }
}

export async function executeToolCall(
  call: { name: string; args: Record<string, unknown> },
  params: CreativeAgentParams
): Promise<ToolCallResult> {
  let response: Record<string, unknown>

  switch (call.name) {
    case 'web_search':
      response = await handleWebSearch(call.args as { query: string; timeWindow?: string }, params)
      break
    case 'extract_article':
      response = await handleExtractArticle(call.args as { url: string; focus?: string }, params)
      break
    case 'plan_video':
      response = await handlePlanVideo(call.args as unknown as VideoPlan, params)
      break
    case 'create_keyframe':
      response = await handleCreateKeyframe(
        call.args as { index: number; title: string; text: string; imagePrompt: string },
        params
      )
      break
    default:
      response = { error: `未知工具: ${call.name}` }
  }

  return { name: call.name, response }
}
