import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { getAcquisitionProvider } from '@/lib/acquisition-provider'
import type { AcquisitionSearchResult, AcquisitionExtractResult } from '@/lib/acquisition-provider'
import { buildArticleExtractionError, extractArticleContent } from '@/lib/acquisition-provider/article-content'
import { saveNormalizedSearchResults, toSourceSnippets } from '@/lib/content-items/service'
import type { ContentItem } from '@/lib/content-items/types'
import { createScenarioRun, finalizeScenarioRun } from '@/lib/studio/scenario-run'
import { planScenarioKeyframes } from '@/lib/studio/scenario-planner'
import { buildArticleOutlineAndPlan } from '@/lib/studio/scenario-planner/article-outline'
import type { SourceDocument, OutlineQualityReport, FactCard } from '@/lib/studio/scenario-planner/article-outline'
import { buildTopicSchema, filterDocumentsByTopicSchema, filterSearchResultsByTopicSchema } from '@/lib/studio/scenario-planner/topic-schema'
import type { TopicSchema } from '@/lib/studio/scenario-planner/topic-schema'
import { createStudioProject } from '@/lib/studio/store'
import { isStudioScenarioModeEnabled } from '@/lib/feature-flags'
import { inferScenarioFromTopic } from '@/lib/studio/scenario-planner/inference'
import { readJsonBody } from '@/lib/api/read-json-body'

export const runtime = 'nodejs'

type PlannedFrame = { role: string; keyframe: any; sources: Array<{ title: string; url: string }> }

function sanitizePlanningDescription(description: string) {
  return description
    .replace(/请生成[\s\S]*$/, '')
    .replace(/请做成[\s\S]*$/, '')
    .replace(/请改编[\s\S]*$/, '')
    .trim()
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function sourceSnippetsFromFrames(
  frames: Array<{ sources: Array<{ title: string; url: string }> }>,
  max = 4
): Array<{ title: string; url: string }> {
  const deduped = new Map<string, { title: string; url: string }>()
  for (const frame of frames) {
    for (const source of frame.sources || []) {
      if (!source?.url) continue
      if (!deduped.has(source.url)) {
        deduped.set(source.url, {
          title: source.title || '未命名来源',
          url: source.url,
        })
      }
      if (deduped.size >= max) break
    }
    if (deduped.size >= max) break
  }
  return Array.from(deduped.values())
}

function toExtractSearchResult(params: {
  topic: string
  sourceUrl: string
  articleTitle: string
  articleSnippet: string
  extracted: { id: string; source: AcquisitionExtractResult['source']; raw?: unknown }
}): AcquisitionSearchResult {
  return {
    id: params.extracted.id || `extract-${Date.now()}`,
    title: params.articleTitle || params.topic,
    url: params.sourceUrl,
    snippet: params.articleSnippet,
    score: 0.98,
    source: {
      provider: params.extracted.source.provider,
      sourceId: params.extracted.source.sourceId || `extract-source-${Date.now()}`,
      canonicalUrl: params.extracted.source.canonicalUrl || params.sourceUrl,
      originalUrl: params.extracted.source.originalUrl || params.sourceUrl,
    },
    raw: params.extracted.raw,
  }
}

function looksLikeAggregator(item: { title?: string; summary?: string }): boolean {
  const text = `${item.title || ''} ${item.summary || ''}`.toLowerCase()
  return /资讯|汇总|大全|导航|合集|速览|日报|newsletter|hub|directory|best of|roundup|top \d+/i.test(text)
}

function looksLikeMarketPage(item: { title?: string; summary?: string; url?: string }) {
  const text = `${item.title || ''} ${item.summary || ''} ${item.url || ''}`.toLowerCase()
  return /-\d+(?:\.\d+)?%|行情|价格|price|chart|markets|trade|futures|spot|kline|ticker|coinmarketcap|coingecko|mexc|binance/i.test(text)
}

function extractTopicKeywords(topic: string): string[] {
  const lower = topic.toLowerCase()
  const stopwords = new Set(['发布', '解读', '分析', '最新', '新闻', '行业', '和', '与', '及', 'the', 'a', 'an'])
  const raw = [
    ...(lower.match(/gpt-?\d+(?:\.\d+)?(?:\s*(?:mini|nano|pro))?/g) || []),
    ...(lower.match(/openai|anthropic|claude|gemini|meta|mistral|mini|nano|benchmark|pricing/g) || []),
    ...(topic.match(/[\u4e00-\u9fa5]{2,}/g) || []),
  ]

  const normalized = raw
    .map((keyword) => keyword.trim())
    .filter((keyword) => keyword.length >= 2 && !stopwords.has(keyword))

  return Array.from(new Set(normalized)).slice(0, 8)
}

function topicRelevanceScore(params: { title?: string; summary?: string; url?: string }, keywords: string[]): number {
  const haystack = `${params.title || ''} ${params.summary || ''} ${params.url || ''}`.toLowerCase()
  let score = 0
  for (const keyword of keywords) {
    if (!keyword) continue
    if (haystack.includes(keyword.toLowerCase())) {
      score += /\d|openai|gpt|claude|gemini/.test(keyword.toLowerCase()) ? 2.5 : 1.2
    }
  }
  if (haystack.includes('openai') && haystack.includes('gpt')) score += 1
  return score
}

function trustedDomainBoost(topic: string, url?: string): number {
  if (!url) return 0
  const lowerTopic = topic.toLowerCase()
  const lowerUrl = url.toLowerCase()
  if (lowerTopic.includes('openai') || lowerTopic.includes('gpt')) {
    if (lowerUrl.includes('openai.com') || lowerUrl.includes('developers.openai.com')) return 4
  }
  if (lowerTopic.includes('anthropic') || lowerTopic.includes('claude')) {
    if (lowerUrl.includes('anthropic.com')) return 4
  }
  if (lowerTopic.includes('gemini') || lowerTopic.includes('google')) {
    if (lowerUrl.includes('blog.google') || lowerUrl.includes('deepmind.google') || lowerUrl.includes('ai.google')) return 4
  }
  if (/instagram|reddit|baike|xiaobaoto|newsletter|daily/i.test(lowerUrl)) return -2
  return 0
}

function buildSearchQueries(params: { topic: string; baseQuery: string; description?: string; topicSchema: TopicSchema }): string[] {
  const queries = [params.baseQuery]
  const lower = `${params.topic} ${params.description || ''}`.toLowerCase()
  const keywordQuery = params.topicSchema.requiredTerms.slice(0, 5).join(' ')
  const supportingQuery = params.topicSchema.supportingTerms.slice(0, 4).join(' ')

  if (keywordQuery) queries.push(keywordQuery)
  if (keywordQuery && supportingQuery) queries.push(`${keywordQuery} ${supportingQuery}`)

  if (/gpt|gemini|claude|模型|ai|人工智能|llm/.test(lower)) {
    queries.push(`${keywordQuery || params.topic} 官方 发布 基准 价格 对比`)
    queries.push(`${keywordQuery || params.topic} official benchmark pricing comparison`)
  } else if (/监管|sec|cftc|数字商品|证券|etf|政策/i.test(lower)) {
    queries.push(`${keywordQuery || params.topic} 官方 文件 定性 名单 影响`)
    queries.push(`${keywordQuery || params.topic} regulation classification official filing impact`)
  } else {
    queries.push(`${params.topic} 发布 影响 数据 观点`)
  }

  return Array.from(new Set(queries.map((query) => query.trim()).filter(Boolean))).slice(0, 3)
}

function mergeSearchResults(groups: AcquisitionSearchResult[][]): AcquisitionSearchResult[] {
  const merged = new Map<string, AcquisitionSearchResult>()
  for (const rows of groups) {
    for (const item of rows) {
      const key = item.source.canonicalUrl || item.url || item.id
      if (!merged.has(key) || (item.score || 0) > (merged.get(key)?.score || 0)) {
        merged.set(key, item)
      }
    }
  }
  return Array.from(merged.values())
}

function toSourceDocumentFromExtract(params: {
  id: string
  fallbackTitle: string
  fallbackUrl: string
  fallbackSummary?: string
  publishedAt?: string
  extracted: AcquisitionExtractResult
}): SourceDocument | null {
  const content = [params.extracted.content, params.extracted.markdown].filter(Boolean).join('\n\n').trim()
  const url = params.extracted.url || params.fallbackUrl
  if (!url || !content) return null
  return {
    id: params.id,
    title: (params.extracted.title || params.fallbackTitle || '未命名来源').trim(),
    url,
    summary: params.fallbackSummary,
    publishedAt: params.publishedAt,
    content,
  }
}

function toSourceDocumentFromItem(item: ContentItem): SourceDocument | null {
  const url = item.canonicalUrl || item.originalUrl || ''
  if (!url) return null
  const content = [item.title, item.summary].filter(Boolean).join('。').trim()
  if (!content) return null
  return {
    id: item.id,
    title: item.title || '未命名来源',
    url,
    summary: item.summary,
    publishedAt: item.publishedAt,
    content,
  }
}

function buildSourceDocumentFromDescription(topic: string, description: string): SourceDocument | null {
  const text = sanitizePlanningDescription(description)
  if (text.length < 160) return null
  const signalCount = [
    /\d/.test(text),
    /BTC|ETH|SEC|CFTC|OpenAI|GPT|Gemini|Claude|ETF|token/i.test(text),
    /包括|明确|定义为|价格|基准|对比|影响|意义|名单/.test(text),
  ].filter(Boolean).length
  if (signalCount < 2) return null

  return {
    id: 'user-brief',
    title: topic,
    url: 'user://description',
    summary: text.slice(0, 220),
    content: text,
  }
}

async function extractDocumentsFromItems(params: {
  items: ContentItem[]
  topicSchema: TopicSchema
  description?: string
  provider: ReturnType<typeof getAcquisitionProvider>
}): Promise<{ documents: SourceDocument[]; warnings: string[] }> {
  const keywords = [...params.topicSchema.requiredTerms, ...params.topicSchema.supportingTerms]
  const ranked = [...params.items].sort((a, b) => {
    const aggregatorPenaltyA = looksLikeAggregator(a) ? 1.2 : 0
    const aggregatorPenaltyB = looksLikeAggregator(b) ? 1.2 : 0
    const marketPenaltyA = looksLikeMarketPage({ title: a.title, summary: a.summary, url: a.canonicalUrl || a.originalUrl }) ? 2.2 : 0
    const marketPenaltyB = looksLikeMarketPage({ title: b.title, summary: b.summary, url: b.canonicalUrl || b.originalUrl }) ? 2.2 : 0
    const relevanceA = topicRelevanceScore({ title: a.title, summary: a.summary, url: a.canonicalUrl || a.originalUrl }, keywords)
    const relevanceB = topicRelevanceScore({ title: b.title, summary: b.summary, url: b.canonicalUrl || b.originalUrl }, keywords)
    const trustA = trustedDomainBoost(params.topicSchema.topic, a.canonicalUrl || a.originalUrl)
    const trustB = trustedDomainBoost(params.topicSchema.topic, b.canonicalUrl || b.originalUrl)
    return (b.rankScore + relevanceB + trustB - aggregatorPenaltyB - marketPenaltyB) - (a.rankScore + relevanceA + trustA - aggregatorPenaltyA - marketPenaltyA)
  })

  const candidates = ranked
    .filter((item) => Boolean(item.canonicalUrl || item.originalUrl))
    .filter((item, index) => {
      const relevance = topicRelevanceScore({ title: item.title, summary: item.summary, url: item.canonicalUrl || item.originalUrl }, keywords)
      return relevance >= 1.2 || index < 2
    })
    .slice(0, 4)

  const settled = await Promise.allSettled(
    candidates.map(async (item) => {
      const url = item.canonicalUrl || item.originalUrl || ''
      const extracted = await params.provider.extract(
        { url },
        {
          prompt:
            `Extract the main article body for topic "${params.topicSchema.topic}". Focus on the same core event: ${params.topicSchema.coreEvent}. Keep concrete facts, dates, numbers, benchmarks, prices, comparisons and implications. Exclude navigation, headers, footers, share widgets, related links and comments. ${params.description || ''}`,
        }
      )

      return toSourceDocumentFromExtract({
        id: item.id,
        fallbackTitle: item.title || '未命名来源',
        fallbackUrl: url,
        fallbackSummary: item.summary,
        publishedAt: item.publishedAt,
        extracted,
      })
    })
  )

  const documents: SourceDocument[] = []
  const warnings: string[] = []

  settled.forEach((result, index) => {
    if (result.status === 'fulfilled' && result.value) {
      documents.push(result.value)
      return
    }
    const candidate = candidates[index]
    if (candidate) {
      warnings.push(`来源抽取失败：${candidate.title || candidate.canonicalUrl || candidate.originalUrl || candidate.id}`)
    }
  })

  if (documents.length >= 2) {
    const sortedDocs = [...documents].sort((a, b) => {
      const relevanceA = topicRelevanceScore({ title: a.title, summary: a.summary, url: a.url }, keywords) + trustedDomainBoost(params.topicSchema.topic, a.url)
      const relevanceB = topicRelevanceScore({ title: b.title, summary: b.summary, url: b.url }, keywords) + trustedDomainBoost(params.topicSchema.topic, b.url)
      return relevanceB - relevanceA
    })
    const filtered = await filterDocumentsByTopicSchema({ schema: params.topicSchema, documents: sortedDocs.slice(0, 4) })
    warnings.push(...filtered.dropped.map((item) => `抽取正文后剔除离题来源：${item.id} (${item.reason})`))
    return { documents: filtered.kept, warnings }
  }

  const fallbackDocs = ranked
    .map(toSourceDocumentFromItem)
    .filter((doc): doc is SourceDocument => Boolean(doc))
    .slice(0, 4)

  return {
    documents: documents.length > 0 ? [...documents, ...fallbackDocs.filter((doc) => !documents.some((existing) => existing.url === doc.url))].slice(0, 4) : fallbackDocs,
    warnings,
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })
  if (!isStudioScenarioModeEnabled()) {
    return NextResponse.json({ error: 'studioScenarioMode 未启用' }, { status: 403 })
  }

  const parsedBody = await readJsonBody(request)
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400 })
  }
  const body = parsedBody.data
  const topic = typeof body?.topic === 'string' ? body.topic.trim() : ''
  const description = typeof body?.description === 'string' ? body.description.trim() : ''
  const cleanedDescription = sanitizePlanningDescription(description)
  const style = typeof body?.style === 'string' ? body.style : 'documentary'
  const createProject = body?.createProject !== false
  const sourceUrl = typeof body?.sourceUrl === 'string' ? body.sourceUrl.trim() : ''
  const maxFrames = typeof body?.maxFrames === 'number' ? body.maxFrames : 5

  if (!topic) {
    return NextResponse.json({ error: 'topic 为必填项' }, { status: 400 })
  }

  if (sourceUrl && !isHttpUrl(sourceUrl)) {
    return NextResponse.json({ error: 'sourceUrl 必须是有效的 http(s) 链接' }, { status: 400 })
  }

  let inferred: Awaited<ReturnType<typeof inferScenarioFromTopic>>
  try {
    inferred = await inferScenarioFromTopic({ topic, description })
  } catch (error: any) {
    console.error('[scenario-plans] inferScenarioFromTopic failed', {
      topic,
      descriptionLength: description.length,
      sourceUrl,
      message: error?.message,
      stack: error?.stack,
      cause: error?.cause,
    })
    return NextResponse.json({ error: '场景类型推断失败，请稍后重试' }, { status: 500 })
  }

  const scenarioType =
    typeof body?.scenarioType === 'string' && body.scenarioType.trim() ? body.scenarioType.trim() : inferred.scenarioType
  const searchQuery =
    typeof body?.searchQuery === 'string' && body.searchQuery.trim() ? body.searchQuery.trim() : inferred.searchQuery
  const timeWindow =
    body?.timeWindow === '24h' || body?.timeWindow === '7d' || body?.timeWindow === '30d' || body?.timeWindow === 'custom'
      ? body.timeWindow
      : inferred.timeWindow

  const provider = getAcquisitionProvider()
  const topicSchema = await buildTopicSchema({ topic, description: cleanedDescription })
  const topicKeywords = [...topicSchema.requiredTerms, ...topicSchema.supportingTerms]
  const run = await createScenarioRun({
    userId: user.id,
    scenarioType,
    topic,
    searchQuery,
    provider: provider.name,
  })

  try {
    let contentItems: ContentItem[] = []
    let plannedFrames: PlannedFrame[] = []
    let outline: Record<string, unknown> | undefined
    let quality: OutlineQualityReport | undefined
    let factCards: FactCard[] = []
    const warnings: string[] = []

    if (sourceUrl) {
      const { extracted, title: articleTitle, body: articleBody, insufficient } = await extractArticleContent({
        provider,
        url: sourceUrl,
        fallbackTitle: topic,
        logLabel: 'scenario-plans',
        prompt:
          'Extract the main article body only. Keep concrete facts, comparisons, numbers, dates, prices and conclusions. Exclude navigation, share widgets, related links and comments.',
      })

      if (insufficient) {
        return NextResponse.json(
          { error: buildArticleExtractionError(sourceUrl) },
          { status: 422 }
        )
      }

      const plan = await buildArticleOutlineAndPlan({
        topic,
        description: cleanedDescription,
        sourceUrl,
        sourceTitle: articleTitle,
        articleText: articleBody,
        maxFrames,
        topicSchema,
      })

      plannedFrames = plan.frames
      outline = {
        title: plan.outline.title,
        summary: plan.outline.summary,
        sections: plan.outline.sections,
      }
      quality = plan.quality
      factCards = plan.factCards

      contentItems = await saveNormalizedSearchResults({
        userId: user.id,
        scenarioRunId: run.id,
        provider: provider.name,
        items: [
          toExtractSearchResult({
            topic,
            sourceUrl,
            articleTitle,
            articleSnippet: plan.outline.summary || articleBody.slice(0, 180),
            extracted: { id: extracted.id, source: extracted.source, raw: extracted.raw },
          }),
        ],
      })
    } else {
      const briefDocument = buildSourceDocumentFromDescription(topic, cleanedDescription)
      if (briefDocument) {
        const briefPlan = await buildArticleOutlineAndPlan({
          topic,
          description: cleanedDescription,
          documents: [briefDocument],
          maxFrames,
          topicSchema,
        })

        if (briefPlan.quality.score >= 72) {
          plannedFrames = briefPlan.frames
          outline = {
            title: briefPlan.outline.title,
            summary: briefPlan.outline.summary,
            sections: briefPlan.outline.sections,
          }
          quality = briefPlan.quality
          factCards = briefPlan.factCards
          warnings.push('已优先基于用户提供的详细内容完成改编，未追加外部检索。')
        }
      }

      if (plannedFrames.length === 0) {
      const queries = buildSearchQueries({ topic, baseQuery: searchQuery, description: cleanedDescription, topicSchema })
      const searchGroups = await Promise.all(
        queries.map((query) =>
          provider.search(query, {
            limit: typeof body?.limit === 'number' ? body.limit : 8,
            timeWindow,
            language: typeof body?.language === 'string' ? body.language : undefined,
          })
        )
      )

      const mergedResults = mergeSearchResults(searchGroups)
      const filteredResults = await filterSearchResultsByTopicSchema({
        schema: topicSchema,
        results: mergedResults,
      })
      const items = await saveNormalizedSearchResults({
        userId: user.id,
        scenarioRunId: run.id,
        provider: provider.name,
        items: filteredResults.kept,
      })
      warnings.push(...filteredResults.dropped.slice(0, 8).map((item) => `搜索结果已剔除离题内容：${item.id} (${item.reason})`))

      const relevantItems = items.filter(
        (item) =>
          (item.summary || '').trim().length >= 18 &&
          !looksLikeMarketPage({ title: item.title, summary: item.summary, url: item.canonicalUrl || item.originalUrl }) &&
          topicRelevanceScore({ title: item.title, summary: item.summary, url: item.canonicalUrl || item.originalUrl }, topicKeywords) +
            trustedDomainBoost(topic, item.canonicalUrl || item.originalUrl) >=
            1.2
      )
      const strongItems = (relevantItems.length >= 1 ? relevantItems : items).filter((item) => (item.summary || '').trim().length >= 18)
      if (strongItems.length < 1) {
        await finalizeScenarioRun({
          runId: run.id,
          status: 'failed',
          errorMessage: '来源质量不足，无法生成高相关场景初稿',
          metadata: { fetched: items.length, qualified: strongItems.length },
        })
        return NextResponse.json(
          {
            error: '来源质量不足，建议更换主题词后重试',
            runId: run.id,
            diagnostics: { fetched: items.length, qualified: strongItems.length, inferred },
          },
          { status: 422 }
        )
      }

      contentItems = strongItems
      const { documents, warnings: extractionWarnings } = await extractDocumentsFromItems({
        items: strongItems,
        topicSchema,
        description: cleanedDescription,
        provider,
      })
      warnings.push(...extractionWarnings)

      const planningDocs = briefDocument
        ? [briefDocument, ...documents.filter((doc) => doc.url !== briefDocument.url)]
        : documents

      try {
        const plan = await buildArticleOutlineAndPlan({
          topic,
          description: cleanedDescription,
          documents: planningDocs,
          maxFrames,
          topicSchema,
        })
        plannedFrames = plan.frames
        outline = {
          title: plan.outline.title,
          summary: plan.outline.summary,
          sections: plan.outline.sections,
        }
        quality = plan.quality
        factCards = plan.factCards
      } catch (error) {
        console.error('[scenario-plans] source-backed outline failed, fallback to simple planner:', error)
        plannedFrames = planScenarioKeyframes({
          topic,
          style,
          items: strongItems,
          maxFrames,
        })
        quality = {
          score: 48,
          warnings: ['多源正文编排失败，已降级到基础规则模板'],
          sourceCount: planningDocs.length,
          factCardCount: 0,
          usedFallback: true,
          parseMode: 'heuristic',
        }
      }
      }
    }

    const fromItems = toSourceSnippets(contentItems)
    const fromFrames = sourceSnippetsFromFrames(plannedFrames)
    const mergedSourceMap = new Map<string, { title: string; url: string }>()

    if (sourceUrl) {
      mergedSourceMap.set(sourceUrl, {
        title: outline?.title ? String(outline.title) : topic,
        url: sourceUrl,
      })
    }

    for (const source of [...fromItems, ...fromFrames]) {
      if (!source.url || mergedSourceMap.has(source.url)) continue
      mergedSourceMap.set(source.url, source)
      if (mergedSourceMap.size >= 6) break
    }

    const mergedSources = Array.from(mergedSourceMap.values())

    let project = null
    if (createProject) {
      project = await createStudioProject(user.id, topic, {
        description: [
          `场景化生成: ${scenarioType}`,
          description,
          `自动检索主题: ${searchQuery}`,
          `自动时间窗口: ${timeWindow}`,
          sourceUrl ? `参考文章: ${sourceUrl}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        scenarioContext: {
          scenarioType,
          provider: provider.name,
          searchQuery,
          timeWindow,
          inferenceReason: sourceUrl ? `${inferred.reason} | article-outline-v2` : `${inferred.reason} | search-outline-v2`,
          sources: mergedSources,
        },
        keyframes: plannedFrames.map((frame) => frame.keyframe),
      })
    }

    await finalizeScenarioRun({
      runId: run.id,
      status: 'completed',
      projectId: project?.id,
      metadata: {
        sourceMode: sourceUrl ? 'article_url' : 'search_topic',
        contentItemCount: contentItems.length,
        qualifiedItemCount: contentItems.length,
        frameCount: plannedFrames.length,
        qualityScore: quality?.score,
        warnings,
        topicSchema,
      },
    })

    return NextResponse.json({
      runId: run.id,
      inferred,
      provider: provider.name,
      items: contentItems,
      frames: plannedFrames,
      outline,
      quality,
      factCards,
      warnings,
      topicSchema,
      project,
    })
  } catch (error: any) {
    console.error('[scenario-plans] planning failed', {
      runId: run.id,
      userId: user.id,
      topic,
      scenarioType,
      searchQuery,
      sourceUrl,
      timeWindow,
      provider: provider.name,
      message: error?.message,
      stack: error?.stack,
      cause: error?.cause,
    })
    await finalizeScenarioRun({
      runId: run.id,
      status: 'failed',
      errorMessage: error?.message || 'scenario_planning_failed',
    })
    return NextResponse.json({ error: error?.message || '场景规划失败', runId: run.id }, { status: 500 })
  }
}
