import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { assertUserWithinDailyQuota } from '@/lib/auto-video/cost'
import {
  createStudioProject,
  listStudioProjects,
  newKeyframe,
} from '@/lib/studio/store'
import { scaffoldKeyframes } from '@/lib/studio/ai-agent'
import { isDataUri } from '@/lib/studio/image-store'
import { getAcquisitionProvider, isAcquisitionProvidersEnabled } from '@/lib/acquisition-provider'
import { getTemplateLatestVersionForUser } from '@/lib/templates/service'
import { parseStudioTemplateSchema } from '@/lib/templates/studio-template'
import { readJsonBody } from '@/lib/api/read-json-body'

export const runtime = 'nodejs'

function normalizeStyle(value: unknown): 'cinematic' | 'minimal' | 'energetic' | 'documentary' | undefined {
  if (value === 'cinematic' || value === 'minimal' || value === 'energetic' || value === 'documentary') {
    return value
  }
  return undefined
}

function normalizeAspectRatio(value: unknown): '16:9' | '9:16' | '1:1' | undefined {
  if (value === '16:9' || value === '9:16' || value === '1:1') return value
  return undefined
}

/** GET /api/studio/projects — 列出当前用户的项目 */
export async function GET(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const projects = await listStudioProjects(user.id)

  // 过滤掉内联 base64 图片数据：存量项目可能把 data URI 存在 imageSrc 中，
  // 列表接口不应返回这些大体积字段（单张图片可达数百KB）
  const safeProjects = projects.map((p) => ({
    ...p,
    keyframes: p.keyframes.map((kf) =>
      isDataUri(kf.imageSrc)
        ? { ...kf, imageSrc: undefined, imageMimeType: undefined }
        : kf
    ),
  }))

  return NextResponse.json({ projects: safeProjects })
}

/** POST /api/studio/projects — 创建新项目 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const parsedBody = await readJsonBody(request)
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400 })
  }
  const body = parsedBody.data
  const title = typeof body?.title === 'string' && body.title.trim() ? body.title.trim() : '未命名视频'
  const description = typeof body?.description === 'string' ? body.description.trim() : ''
  const requestedStyle = normalizeStyle(body?.style)
  const style = requestedStyle || 'cinematic'
  const aspectRatio = normalizeAspectRatio(body?.aspectRatio)
  const templateId = typeof body?.templateId === 'string' ? body.templateId.trim() : ''
  const scenario =
    typeof body?.scenario === 'object' && body.scenario
      ? (body.scenario as Record<string, unknown>)
      : null

  if (templateId) {
    const templateBundle = await getTemplateLatestVersionForUser({
      templateId,
      userId: user.id,
    })
    if (!templateBundle) {
      return NextResponse.json({ error: '模板不存在或无权限使用' }, { status: 404 })
    }

    const parsedTemplate = parseStudioTemplateSchema(templateBundle.version.schema)
    const keyframes = parsedTemplate?.keyframes?.length
      ? parsedTemplate.keyframes.map((frame, index) =>
          newKeyframe(index, {
            title: frame.title,
            text: frame.text,
            imagePrompt: frame.imagePrompt,
            durationSeconds: frame.durationSeconds,
            transition: frame.transition,
            sourceRefs: frame.sourceRefs,
            eventFacts: frame.eventFacts,
          })
        )
      : undefined

    const templateTitle = parsedTemplate?.sourceProjectTitle || templateBundle.template.name
    const project = await createStudioProject(user.id, title === '未命名视频' ? `${templateTitle} 项目` : title, {
      description:
        description ||
        parsedTemplate?.description ||
        `基于模板「${templateBundle.template.name}」创建`,
      aspectRatio: aspectRatio || parsedTemplate?.aspectRatio,
      style: requestedStyle || parsedTemplate?.style,
      scenarioContext: templateBundle.template.scenarioType
        ? {
            scenarioType: templateBundle.template.scenarioType,
            inferenceReason: `template:${templateBundle.template.id}@v${templateBundle.version.version}`,
          }
        : undefined,
      keyframes,
    })

    return NextResponse.json(
      {
        project,
        template: {
          id: templateBundle.template.id,
          name: templateBundle.template.name,
          version: templateBundle.version.version,
        },
      },
      { status: 201 }
    )
  }

  const scenarioType = typeof scenario?.scenarioType === 'string' ? scenario.scenarioType.trim() : undefined
  const searchQuery = typeof scenario?.searchQuery === 'string' ? scenario.searchQuery.trim() : undefined
  const timeWindow =
    scenario?.timeWindow === '24h' || scenario?.timeWindow === '7d' || scenario?.timeWindow === '30d' || scenario?.timeWindow === 'custom'
      ? scenario.timeWindow
      : undefined

  let descriptionForScaffold = description
  let scenarioContext: {
    scenarioType?: string
    provider?: string
    searchQuery?: string
    timeWindow?: string
    inferenceReason?: string
    sources?: Array<{ title: string; url: string }>
  } | undefined

  if (scenarioType && searchQuery && isAcquisitionProvidersEnabled()) {
    try {
      const provider = getAcquisitionProvider()
      const searchResults = await provider.search(searchQuery, { limit: 5, timeWindow })
      const sources = searchResults
        .filter((item) => item.url)
        .slice(0, 4)
        .map((item) => ({ title: item.title, url: item.url }))

      scenarioContext = {
        scenarioType,
        provider: provider.name,
        searchQuery,
        sources,
      }

      if (sources.length > 0) {
        const sourceDigest = sources.map((s, index) => `${index + 1}. ${s.title} (${s.url})`).join('\n')
        descriptionForScaffold = [
          description,
          `场景类型: ${scenarioType}`,
          `检索主题: ${searchQuery}`,
          '参考来源:',
          sourceDigest,
          '请基于以上来源生成信息型脚本，避免空泛宣传语。',
        ]
          .filter(Boolean)
          .join('\n\n')
      }
    } catch (err) {
      console.error('[api/studio/projects] scenario acquisition 失败，将降级到原始描述:', err)
    }
  }

  let scaffoldedKeyframes: Awaited<ReturnType<typeof scaffoldKeyframes>> | undefined

  if (descriptionForScaffold) {
    // scaffold 调用 Gemini，先做限额检查
    try {
      await assertUserWithinDailyQuota({
        userId: user.id,
        stage: 'studio',
        operation: 'studio_scaffold',
        model: 'gemini-2.5-flash',
        promptText: `${title} ${descriptionForScaffold}`,
      })
    } catch (err: any) {
      if (err?.code === 'quota_exceeded_daily') {
        return NextResponse.json({ error: err.message }, { status: 429 })
      }
      throw err
    }

    try {
      scaffoldedKeyframes = await scaffoldKeyframes({ title, description: descriptionForScaffold, style })
    } catch (err) {
      console.error('[api/studio/projects] scaffold 失败，将使用默认关键帧:', err)
    }
  }

  const project = await createStudioProject(user.id, title, {
    description: descriptionForScaffold || undefined,
    aspectRatio,
    style,
    scenarioContext,
    keyframes: scaffoldedKeyframes?.length ? scaffoldedKeyframes : undefined,
  })

  return NextResponse.json({ project }, { status: 201 })
}
