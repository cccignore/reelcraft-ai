import { createAIClient } from '@/lib/ai-provider'
import type { AcquisitionSearchResult } from '@/lib/acquisition-provider'
import type { SourceDocument, FactCard } from './article-outline'

export interface TopicSchema {
  topic: string
  coreEvent: string
  requiredTerms: string[]
  supportingTerms: string[]
  excludedTerms: string[]
}

type CandidateDecision = {
  id: string
  keep: boolean
  reason?: string
}

function uniq(values: string[]) {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)))
}

function normalizeText(text: string) {
  return text.toLowerCase().replace(/\s+/g, ' ').trim()
}

function extractHeuristicTerms(topic: string, description?: string) {
  const source = `${topic} ${description || ''}`
  const upper = source.match(/\b[A-Z][A-Z0-9-]{1,9}\b/g) || []
  const english = source.match(/\b[A-Za-z][A-Za-z0-9.-]{2,20}\b/g) || []
  const chinese = source.match(/[\u4e00-\u9fa5]{2,8}/g) || []
  const stop = new Set(['文件', '明确', '等', '以及', '联合', '发布', '不属于', '定义为', '数字', '商品', '资产', '加密', '请生成', '请改编', '请做成'])
  const tokens = [...upper, ...english, ...chinese]
    .map((item) => item.trim())
    .filter((item) => item.length >= 2 && !stop.has(item))
  return uniq(tokens).slice(0, 12)
}

function parseJson(text: string) {
  const fenced = text.match(/```json\s*([\s\S]*?)```/i)
  const raw = fenced?.[1] || text.match(/\{[\s\S]*\}/)?.[0] || ''
  if (!raw) return null
  try {
    return JSON.parse(raw.replace(/,\s*([}\]])/g, '$1'))
  } catch {
    return null
  }
}

async function requestJson(prompt: string, maxOutputTokens: number) {
  const ai = createAIClient()
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: {
      temperature: 0.1,
      maxOutputTokens,
      responseMimeType: 'application/json',
    } as any,
  })
  const text = response.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || ''
  return parseJson(text)
}

export async function buildTopicSchema(params: {
  topic: string
  description?: string
}): Promise<TopicSchema> {
  const heuristicTerms = extractHeuristicTerms(params.topic, params.description)
  const fallback: TopicSchema = {
    topic: params.topic,
    coreEvent: params.topic,
    requiredTerms: heuristicTerms.slice(0, 6),
    supportingTerms: heuristicTerms.slice(6, 12),
    excludedTerms: [],
  }

  try {
    const parsed = await requestJson(
      `你是内容检索规划器。请为下面主题提取“同一事件主轴”的检索约束。

主题：${params.topic}
补充描述：${params.description || '无'}

仅输出严格 JSON：
{
  "coreEvent": "一句话描述同一事件主轴",
  "requiredTerms": ["必须命中的核心实体/动作词，4-8个"],
  "supportingTerms": ["可辅助判断相关性的补充词，4-8个"],
  "excludedTerms": ["若出现则大概率属于其他事件的干扰词，0-8个"]
}

要求：
1) requiredTerms 必须能识别同一事件，不要只给大类词；
2) supportingTerms 可以包含监管动作、名单、价格、基准、时间等辅助词；
3) excludedTerms 只保留明显会把搜索带偏到其他事件的实体词；
4) 不要输出空泛词，例如“新闻”“热点”“内容”。`,
      700
    )

    const requiredTerms = uniq(Array.isArray(parsed?.requiredTerms) ? parsed.requiredTerms.map(String) : [])
    const supportingTerms = uniq(Array.isArray(parsed?.supportingTerms) ? parsed.supportingTerms.map(String) : [])
    const excludedTerms = uniq(Array.isArray(parsed?.excludedTerms) ? parsed.excludedTerms.map(String) : [])
    if (requiredTerms.length >= 2) {
      return {
        topic: params.topic,
        coreEvent: String(parsed?.coreEvent || params.topic).trim() || params.topic,
        requiredTerms: requiredTerms.slice(0, 8),
        supportingTerms: supportingTerms.slice(0, 8),
        excludedTerms: excludedTerms.slice(0, 8),
      }
    }
  } catch (error) {
    console.error('[topic-schema] build failed, fallback to heuristics:', error)
  }

  return fallback
}

export function scoreTextAgainstTopicSchema(schema: TopicSchema, text: string) {
  const normalized = normalizeText(text)
  let score = 0
  let matchedRequired = 0
  let matchedExcluded = 0

  for (const term of schema.requiredTerms) {
    if (!term) continue
    if (normalized.includes(normalizeText(term))) {
      matchedRequired += 1
      score += 3
    }
  }
  for (const term of schema.supportingTerms) {
    if (!term) continue
    if (normalized.includes(normalizeText(term))) {
      score += 1
    }
  }
  for (const term of schema.excludedTerms) {
    if (!term) continue
    if (normalized.includes(normalizeText(term))) {
      matchedExcluded += 1
      score -= 4
    }
  }

  if (matchedRequired >= 2) score += 2
  if (matchedRequired === 0) score -= 3
  if (matchedExcluded > 0 && matchedRequired < 2) score -= 3

  return { score, matchedRequired, matchedExcluded }
}

async function judgeCandidatesWithModel(params: {
  schema: TopicSchema
  kind: 'search' | 'document' | 'fact'
  candidates: Array<{ id: string; title: string; summary: string }>
}): Promise<Map<string, CandidateDecision>> {
  const block = params.candidates
    .map((item) => `[${item.id}] ${item.title}\n${item.summary}`)
    .join('\n\n')

  const parsed = await requestJson(
    `你是事件相关性审核员。请判断下面候选内容是否属于“同一事件主轴”，而不是仅仅属于同一行业。

主轴：${params.schema.coreEvent}
必须命中：${params.schema.requiredTerms.join('、')}
辅助词：${params.schema.supportingTerms.join('、') || '无'}
排除词：${params.schema.excludedTerms.join('、') || '无'}
候选类型：${params.kind}

候选内容：
${block}

仅输出严格 JSON：
{
  "decisions": [
    {"id":"候选ID","keep":true,"reason":"简短原因"}
  ]
}

规则：
1) 只有与同一事件主轴直接相关才 keep；
2) 只同属一个行业/赛道但在说另一件事，必须 drop；
3) 如果出现明显不同的公司、融资、发布会、收购等异事件，要 drop。`,
    1200
  )

  const map = new Map<string, CandidateDecision>()
  const rows = Array.isArray(parsed?.decisions) ? parsed.decisions : []
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue
    const id = String((row as any).id || '').trim()
    if (!id) continue
    map.set(id, {
      id,
      keep: Boolean((row as any).keep),
      reason: typeof (row as any).reason === 'string' ? (row as any).reason.trim() : undefined,
    })
  }
  return map
}

export async function filterSearchResultsByTopicSchema(params: {
  schema: TopicSchema
  results: AcquisitionSearchResult[]
}): Promise<{ kept: AcquisitionSearchResult[]; dropped: Array<{ id: string; reason: string }> }> {
  const ranked = params.results
    .map((item) => {
      const text = `${item.title || ''} ${item.snippet || ''} ${item.url || ''}`
      const s = scoreTextAgainstTopicSchema(params.schema, text)
      return { item, ...s }
    })
    .sort((a, b) => b.score - a.score)

  const heuristicKept = ranked.filter((row) => row.score >= 2 || row.matchedRequired >= 2)
  const candidatesForModel = ranked.slice(0, Math.min(10, ranked.length)).map((row) => ({
    id: row.item.id,
    title: row.item.title || row.item.url || row.item.id,
    summary: row.item.snippet || row.item.url || '',
  }))

  let modelDecision = new Map<string, CandidateDecision>()
  try {
    if (candidatesForModel.length > 0) {
      modelDecision = await judgeCandidatesWithModel({
        schema: params.schema,
        kind: 'search',
        candidates: candidatesForModel,
      })
    }
  } catch (error) {
    console.error('[topic-schema] search candidate judge failed, fallback to heuristics:', error)
  }

  const kept: AcquisitionSearchResult[] = []
  const dropped: Array<{ id: string; reason: string }> = []
  for (const row of ranked) {
    const decision = modelDecision.get(row.item.id)
    const keep = decision ? decision.keep : row.score >= 2 || row.matchedRequired >= 2
    if (keep) {
      kept.push(row.item)
    } else {
      dropped.push({ id: row.item.id, reason: decision?.reason || `heuristic_score=${row.score}` })
    }
  }

  return {
    kept: kept.length > 0 ? kept : heuristicKept.map((row) => row.item),
    dropped,
  }
}

export async function filterDocumentsByTopicSchema(params: {
  schema: TopicSchema
  documents: SourceDocument[]
}): Promise<{ kept: SourceDocument[]; dropped: Array<{ id: string; reason: string }> }> {
  const ranked = params.documents
    .map((doc) => {
      const text = `${doc.title} ${doc.summary || ''} ${doc.content.slice(0, 1200)}`
      const s = scoreTextAgainstTopicSchema(params.schema, text)
      return { doc, ...s }
    })
    .sort((a, b) => b.score - a.score)

  let modelDecision = new Map<string, CandidateDecision>()
  try {
    modelDecision = await judgeCandidatesWithModel({
      schema: params.schema,
      kind: 'document',
      candidates: ranked.slice(0, 8).map((row) => ({
        id: row.doc.id,
        title: row.doc.title,
        summary: `${row.doc.summary || ''}\n${row.doc.content.slice(0, 400)}`,
      })),
    })
  } catch (error) {
    console.error('[topic-schema] document judge failed, fallback to heuristics:', error)
  }

  const kept: SourceDocument[] = []
  const dropped: Array<{ id: string; reason: string }> = []
  for (const row of ranked) {
    const decision = modelDecision.get(row.doc.id)
    const keep = decision ? decision.keep : row.score >= 3 || row.matchedRequired >= 2
    if (keep) kept.push(row.doc)
    else dropped.push({ id: row.doc.id, reason: decision?.reason || `heuristic_score=${row.score}` })
  }

  return {
    kept: kept.length > 0 ? kept : ranked.filter((row) => row.score >= 3).map((row) => row.doc),
    dropped,
  }
}

export function filterFactCardsByTopicSchema(params: {
  schema: TopicSchema
  factCards: FactCard[]
}): { kept: FactCard[]; dropped: Array<{ id: string; reason: string }> } {
  const kept: FactCard[] = []
  const dropped: Array<{ id: string; reason: string }> = []
  for (const fact of params.factCards) {
    const text = `${fact.claim} ${fact.evidence.map((item) => item.quote).join(' ')}`
    const score = scoreTextAgainstTopicSchema(params.schema, text)
    if (score.score >= 2 || score.matchedRequired >= 2) kept.push(fact)
    else dropped.push({ id: fact.id, reason: `heuristic_score=${score.score}` })
  }
  return { kept: kept.length >= 3 ? kept : params.factCards, dropped }
}
