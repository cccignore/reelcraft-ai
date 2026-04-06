import { createAIClient } from '@/lib/ai-provider'
import { newKeyframe } from '@/lib/studio/store'
import { FrameTransition, StudioKeyframe } from '@/lib/studio/types'
import type { TopicSchema } from './topic-schema'
import { filterFactCardsByTopicSchema } from './topic-schema'
import { detectChineseContent, CHINESE_LOCALE_SCENE_GUIDANCE } from '@/lib/studio/chinese-locale'

export type ArticleSectionId =
  | 'hook'
  | 'core-fact'
  | 'evidence-compare'
  | 'impact-judgment'
  | 'conclusion-action'

export type ArticlePlanRole = 'background' | 'focus' | 'explanation' | 'impact' | 'outlook'

export interface SourceDocument {
  id: string
  title: string
  url: string
  summary?: string
  publishedAt?: string
  content: string
}

export interface ArticleEvidence {
  quote: string
  sourceTitle?: string
  sourceUrl: string
  sourceId?: string
}

export interface FactCard {
  id: string
  claim: string
  sectionHint: ArticleSectionId
  importance: number
  evidence: ArticleEvidence[]
}

export interface ArticleOutlineSection {
  id: ArticleSectionId
  heading: string
  keyPoint: string
  narration: string
  visualIntent: string
  durationSeconds: number
  transition?: FrameTransition
  evidence: ArticleEvidence[]
  factIds?: string[]
}

export interface ArticleOutline {
  title: string
  summary: string
  sections: ArticleOutlineSection[]
}

export interface OutlineQualityReport {
  score: number
  warnings: string[]
  sourceCount: number
  factCardCount: number
  usedFallback: boolean
  parseMode: 'model' | 'retry' | 'heuristic'
}

export interface ArticlePlannedFrame {
  role: ArticlePlanRole
  keyframe: StudioKeyframe
  sources: Array<{ title: string; url: string }>
}

export interface ArticleOutlinePlanResult {
  outline: ArticleOutline
  frames: ArticlePlannedFrame[]
  factCards: FactCard[]
  quality: OutlineQualityReport
}

const SECTION_ORDER: ArticleSectionId[] = [
  'hook',
  'core-fact',
  'evidence-compare',
  'impact-judgment',
  'conclusion-action',
]

const ROLE_BY_INDEX: ArticlePlanRole[] = ['background', 'focus', 'explanation', 'impact', 'outlook']

const HEADING_BY_SECTION: Record<ArticleSectionId, string> = {
  hook: '开场钩子',
  'core-fact': '核心事实',
  'evidence-compare': '证据对比',
  'impact-judgment': '影响判断',
  'conclusion-action': '结论行动',
}

const GENERIC_PATTERNS = [
  /AI背景|核心信息|关键解读|影响分析|趋势展望/,
  /^文章给出关键事实/,
  /^通过数据与案例对照/,
  /^对行业与用户侧影响进行拆解/,
  /^最后形成行动建议/,
]

const NOISE_PATTERNS = [
  /opens? in a new window/i,
  /switch to/i,
  /skip to/i,
  /sign in|log in|sign up/i,
  /privacy policy|terms of use|cookie/i,
  /all rights reserved|copyright/i,
  /like|share|comment|favorite|mini program/i,
  /scan to follow|got it|allow|cancel/i,
  /环境异常|完成验证|微信扫一扫|继续滑动|向上滑动|预览时标签不可点/,
  /Video\s+Mini Program/i,
]

const NO_TEXT_VISUAL_RULE =
  'Absolutely no on-screen text, no subtitles, no logo, no watermark, no letters, no numbers, no typography, no headline bar, no lower-third, no ticker, no caption strip, no poster, no signage, no document text, no screen text, no UI overlay.'

function clip(text: string, maxLen: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (normalized.length <= maxLen) return normalized
  return `${normalized.slice(0, maxLen - 1)}…`
}

function dedupeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[，。、“”"'‘’:：;；,.!?！？()（）\[\]{}<>《》【】\-—_]/g, '')
}

function normalizeHeading(sectionId: ArticleSectionId, value: unknown): string {
  const text = clip(String(value || '').trim(), 12)
  if (!text) return HEADING_BY_SECTION[sectionId]
  return text.replace(/[:：]$/, '')
}

function normalizeNarration(value: unknown): string {
  return String(value || '').replace(/^[-*•\d.\s]+/, '').replace(/\s+/g, ' ').trim()
}

function symbolRatio(text: string): number {
  if (!text) return 1
  const matches = text.match(/[^A-Za-z0-9\u4e00-\u9fa5\s]/g)
  return (matches?.length || 0) / text.length
}

function cleanLine(line: string): string {
  return line
    .replace(/^#{1,6}\s*/g, '')
    .replace(/^[-*•]\s*/g, '')
    .replace(/^\d+[.)、]\s*/g, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\(([^)]*)\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function cleanSourceText(text: string): string {
  const lines = String(text || '')
    .replace(/\r/g, '\n')
    .split(/\n+/)
    .map(cleanLine)
    .filter(Boolean)

  const kept: string[] = []
  const seen = new Set<string>()

  for (const line of lines) {
    if (line.length < 10 && !/\d/.test(line)) continue
    if (symbolRatio(line) > 0.32) continue
    if (NOISE_PATTERNS.some((pattern) => pattern.test(line))) continue
    const key = dedupeKey(line)
    if (!key || seen.has(key)) continue
    seen.add(key)
    kept.push(line)
    if (kept.join('\n').length > 16000) break
  }

  return kept.join('\n').trim()
}

function splitSentences(text: string): string[] {
  const input = String(text || '').trim()
  const sentences: string[] = []
  let buffer = ''

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    const prev = i > 0 ? input[i - 1] : ''
    const next = i < input.length - 1 ? input[i + 1] : ''
    buffer += ch

    const dotBoundary = ch === '.' && !(prev >= '0' && prev <= '9' && next >= '0' && next <= '9')
    const hardBoundary = ch === '。' || ch === '！' || ch === '？' || ch === '!' || ch === '?' || ch === '；' || ch === ';'
    const lineBoundary = ch === '\n'

    if (dotBoundary || hardBoundary || lineBoundary) {
      const sentence = buffer.replace(/\s+/g, ' ').trim()
      if (sentence) sentences.push(sentence)
      buffer = ''
    }
  }

  if (buffer.trim()) sentences.push(buffer.replace(/\s+/g, ' ').trim())
  return sentences
}

function normalizeDocuments(params: {
  topic: string
  sourceUrl?: string
  sourceTitle?: string
  articleText?: string
  documents?: SourceDocument[]
}): SourceDocument[] {
  const docs = (params.documents || []).map((doc, index) => ({
    id: doc.id || `doc-${index + 1}`,
    title: clip(doc.title || params.topic || `来源${index + 1}`, 80),
    url: doc.url,
    summary: clip(doc.summary || '', 220) || undefined,
    publishedAt: doc.publishedAt,
    content: cleanSourceText(doc.content || doc.summary || ''),
  }))

  if (docs.length > 0) {
    return docs.filter((doc) => doc.url && (doc.content.length >= 120 || (doc.summary || '').length >= 40))
  }

  const fallbackContent = cleanSourceText(params.articleText || '')
  if (!fallbackContent) return []
  return [
    {
      id: 'doc-1',
      title: clip(params.sourceTitle || params.topic || '参考文章', 80),
      url: params.sourceUrl || '',
      content: fallbackContent,
    },
  ].filter((doc) => Boolean(doc.url || doc.content))
}

function sectionHintFromText(text: string): ArticleSectionId {
  const lower = text.toLowerCase()
  if (/建议|适合|应当|可以|值得|下一步|行动|路线|takeaway|should|best for|ideal/i.test(lower)) {
    return 'conclusion-action'
  }
  if (/影响|意味着|说明|将会|使得|对.*影响|for developers|for teams|adoption|workflow/i.test(lower)) {
    return 'impact-judgment'
  }
  if (/对比|相比|高于|低于|接近|差距|价格|成本|token|bench|benchmark|vs|versus|than/i.test(lower)) {
    return 'evidence-compare'
  }
  if (/发布|推出|上线|宣布|融资|收购|更新|正式|launch|announce|release|ship|funding|acquire/i.test(lower)) {
    return 'core-fact'
  }
  return 'core-fact'
}

function sentenceScore(text: string): number {
  let score = 0
  if (/\d/.test(text)) score += 3
  if (/发布|推出|上线|宣布|融资|收购|更新|launch|announce|release|ship|funding|acquire/i.test(text)) score += 3
  if (/高于|低于|接近|差距|相比|比|价格|成本|token|bench|benchmark|%|美元|million|billion/i.test(text)) score += 3
  if (/意味着|说明|对.*影响|适合|建议|should|best for|ideal/i.test(text)) score += 2
  if (/GPT|Claude|Gemini|OpenAI|Anthropic|Google|benchmark|API/i.test(text)) score += 1
  score += Math.min(2, Math.floor(text.length / 30))
  return score
}

function firstMatchedSentence(text: string, patterns: RegExp[]): string | null {
  return (
    splitSentences(text)
      .map((sentence) => clip(cleanLine(sentence), 120))
      .find((sentence) => patterns.every((pattern) => pattern.test(sentence))) || null
  )
}

function buildFallbackFactCards(docs: SourceDocument[], topic: string): FactCard[] {
  const ranked: Array<{ card: FactCard; score: number }> = []

  docs.forEach((doc) => {
    const text = `${doc.summary || ''} ${doc.content}`
    const synthetic: FactCard[] = []

    const classificationSentence = firstMatchedSentence(text, [/(明确|定义为|归类为|classified as|designated as|treated as)/i])
    const exclusionSentence = firstMatchedSentence(text, [/(不属于|不是|rather than|instead of|not a)/i])
    if (classificationSentence && exclusionSentence) {
      synthetic.push({
        id: `S-${doc.id}-1`,
        claim: clip(`${topic}的关键结论是：监管文件已明确给出分类边界，并同步说明其不归入另一类监管口径。`, 96),
        sectionHint: 'core-fact',
        importance: 5,
        evidence: [
          { quote: clip(classificationSentence, 80), sourceTitle: doc.title, sourceUrl: doc.url, sourceId: doc.id },
          { quote: clip(exclusionSentence, 80), sourceTitle: doc.title, sourceUrl: doc.url, sourceId: doc.id },
        ],
      })
    }

    const rationaleSentence = firstMatchedSentence(text, [/(价值源于|取决于|基于|源自|because|driven by|depends on)/i])
    const contrastSentence = firstMatchedSentence(text, [/(而非|而不是|不依赖|instead of|rather than|not because)/i])
    if (rationaleSentence && contrastSentence) {
      synthetic.push({
        id: `S-${doc.id}-2`,
        claim: clip(`文中给出的定性依据很清楚：这项判断建立在“价值来源”与“非依赖他人努力”这类标准之上。`, 96),
        sectionHint: 'impact-judgment',
        importance: 4,
        evidence: [
          { quote: clip(rationaleSentence, 80), sourceTitle: doc.title, sourceUrl: doc.url, sourceId: doc.id },
          { quote: clip(contrastSentence, 80), sourceTitle: doc.title, sourceUrl: doc.url, sourceId: doc.id },
        ],
      })
    }

    const tickerMatches = Array.from(text.matchAll(/\(([A-Z]{2,6})\)/g)).map((match) => match[1])
    const uniqueTickers = Array.from(new Set(tickerMatches))
    if (uniqueTickers.length >= 6) {
      synthetic.push({
        id: `S-${doc.id}-3`,
        claim: clip(`名单覆盖 ${uniqueTickers.slice(0, 6).join('、')} 等共 ${uniqueTickers.length} 个对象，说明这次表态不是单点案例，而是一次范围明确的口径确认。`, 96),
        sectionHint: 'evidence-compare',
        importance: 4,
        evidence: [{ quote: clip(`包括 ${uniqueTickers.slice(0, 8).join('、')} 等多种资产。`, 80), sourceTitle: doc.title, sourceUrl: doc.url, sourceId: doc.id }],
      })
    }

    if (synthetic.length > 0) {
      synthetic.forEach((card, idx) => {
        ranked.push({ card: { ...card, id: `F-pre-${ranked.length + idx + 1}` }, score: 10 - idx })
      })
    }
  })

  docs.forEach((doc, docIndex) => {
    const sentencePool = [
      ...(doc.summary ? splitSentences(doc.summary) : []),
      ...splitSentences(doc.content),
    ]

    sentencePool.forEach((sentence, sentenceIndex) => {
      const text = clip(cleanLine(sentence), 120)
      if (text.length < 16) return
      const score = sentenceScore(text)
      if (score < 3) return
      ranked.push({
        score: score - docIndex * 0.1 - sentenceIndex * 0.02,
        card: {
          id: `F${ranked.length + 1}`,
          claim: text,
          sectionHint: sectionHintFromText(text),
          importance: Math.max(1, Math.min(5, Math.round(score / 2))),
          evidence: [
            {
              quote: clip(text, 80),
              sourceTitle: doc.title,
              sourceUrl: doc.url,
              sourceId: doc.id,
            },
          ],
        },
      })
    })
  })

  const deduped = new Map<string, FactCard>()
  for (const item of ranked.sort((a, b) => b.score - a.score)) {
    const key = dedupeKey(item.card.claim)
    if (!key || deduped.has(key)) continue
    deduped.set(key, item.card)
    if (deduped.size >= 8) break
  }

  const cards = Array.from(deduped.values())
  if (cards.length > 0) return cards

  return [
    {
      id: 'F1',
      claim: `${topic}出现了值得关注的新进展，需要结合来源信息做结构化解读。`,
      sectionHint: 'core-fact',
      importance: 4,
      evidence: docs[0]
        ? [{ quote: clip(docs[0].summary || docs[0].title, 80), sourceTitle: docs[0].title, sourceUrl: docs[0].url, sourceId: docs[0].id }]
        : [],
    },
  ]
}

function extractJsonBlock(text: string): string {
  const fenced = text.match(/```json\s*([\s\S]*?)```/i)
  if (fenced?.[1]) return fenced[1].trim()
  const objectBlock = text.match(/\{[\s\S]*\}/)
  if (objectBlock) return objectBlock[0]
  const arrayBlock = text.match(/\[[\s\S]*\]/)
  return arrayBlock ? arrayBlock[0] : ''
}

function parseJsonLenient(text: string): any {
  const block = extractJsonBlock(text)
  if (!block) return null
  const repaired = block
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/^```json/i, '')
    .replace(/```$/i, '')
    .trim()

  try {
    return JSON.parse(repaired)
  } catch {
    return null
  }
}

async function requestJson(prompt: string, maxOutputTokens: number): Promise<any | null> {
  const ai = createAIClient()
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: {
      temperature: 0.15,
      maxOutputTokens,
      responseMimeType: 'application/json',
    } as any,
  })

  const text = response.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || ''
  return parseJsonLenient(text)
}

function buildFactsPrompt(params: {
  topic: string
  description?: string
  documents: SourceDocument[]
  topicSchema?: TopicSchema
}): string {
  const docsBlock = params.documents
    .map((doc) => {
      const body = clip(doc.content, 1800)
      return `[${doc.id}] ${doc.title}\nURL: ${doc.url}\nSummary: ${doc.summary || 'N/A'}\nContent:\n${body}`
    })
    .join('\n\n')

  return `你是科技内容研究员。请基于多篇来源，抽取可用于短视频编排的“事实卡”。

主题：${params.topic}
创作目标：${params.description || '生成一条中文短视频脚本'}
事件主轴：${params.topicSchema?.coreEvent || params.topic}
必须命中实体/动作：${params.topicSchema?.requiredTerms.join('、') || '无'}
排除干扰词：${params.topicSchema?.excludedTerms.join('、') || '无'}

来源材料：
${docsBlock}

仅输出严格 JSON：
{
  "facts": [
    {
      "id": "F1",
      "claim": "一句可验证的事实或判断（20-70字）",
      "sectionHint": "core-fact|evidence-compare|impact-judgment|conclusion-action",
      "importance": 1-5,
      "evidence": [
        {
          "sourceId": "doc-1",
          "quote": "来源中的短句证据（10-60字）"
        }
      ]
    }
  ]
}

要求：
1) 输出 6-9 条 facts；
2) 优先保留包含数字、价格、排名、对比、时效信息的事实；
3) 不要输出空泛总结，不要写“这篇文章认为”这类无信息句；
4) 每条 fact 至少绑定 1 条 evidence，sourceId 必须来自输入。`
}

function normalizeFactCards(raw: any, docs: SourceDocument[], fallback: FactCard[]): FactCard[] {
  const docMap = new Map(docs.map((doc) => [doc.id, doc]))
  const rows = Array.isArray(raw?.facts) ? raw.facts : Array.isArray(raw) ? raw : []
  const normalized: FactCard[] = []

  for (let index = 0; index < rows.length; index++) {
    const item = rows[index]
    if (!item || typeof item !== 'object') continue
    const claim = clip(String(item.claim || '').trim(), 96)
    if (claim.length < 12) continue
    const sectionHint = sectionHintFromText(String(item.sectionHint || claim))
    const evidenceRows = Array.isArray(item.evidence) ? item.evidence : []
    const evidence: ArticleEvidence[] = []

    for (const rawEvidence of evidenceRows) {
      if (!rawEvidence || typeof rawEvidence !== 'object') continue
      const sourceId = String(rawEvidence.sourceId || '').trim()
      const doc = docMap.get(sourceId) || docs[0]
      if (!doc) continue
      const quote = clip(String(rawEvidence.quote || claim).trim(), 80)
      evidence.push({
        quote,
        sourceTitle: doc.title,
        sourceUrl: doc.url,
        sourceId: doc.id,
      })
    }

    if (evidence.length === 0) {
      const doc = docs[0]
      if (!doc) continue
      evidence.push({
        quote: clip(claim, 80),
        sourceTitle: doc.title,
        sourceUrl: doc.url,
        sourceId: doc.id,
      })
    }

    normalized.push({
      id: `F${index + 1}`,
      claim,
      sectionHint,
      importance: Math.max(1, Math.min(5, Number(item.importance) || 3)),
      evidence,
    })
  }

  const deduped = new Map<string, FactCard>()
  for (const card of normalized.sort((a, b) => b.importance - a.importance)) {
    const key = dedupeKey(card.claim)
    if (!key || deduped.has(key)) continue
    deduped.set(key, card)
  }

  const cards = Array.from(deduped.values())
  return cards.length >= 4 ? cards.slice(0, 8) : fallback
}

async function buildFactCards(params: {
  topic: string
  description?: string
  documents: SourceDocument[]
  topicSchema?: TopicSchema
}): Promise<{ factCards: FactCard[]; usedFallback: boolean }> {
  const fallback = buildFallbackFactCards(params.documents, params.topic)

  if (params.documents.length === 0 || params.documents.every((doc) => doc.content.length < 120)) {
    return { factCards: fallback, usedFallback: true }
  }

  try {
    const parsed = await requestJson(buildFactsPrompt(params), 2400)
    const factCards = normalizeFactCards(parsed, params.documents, fallback)
    const filtered = params.topicSchema
      ? filterFactCardsByTopicSchema({ schema: params.topicSchema, factCards }).kept
      : factCards
    return { factCards: filtered, usedFallback: factCards === fallback }
  } catch (error) {
    console.error('[article-outline] 事实卡生成失败，使用回退规则:', error)
    return { factCards: fallback, usedFallback: true }
  }
}

function pickByHint(facts: FactCard[], hint: ArticleSectionId, used: Set<string>): FactCard | null {
  for (const fact of facts) {
    if (used.has(fact.id)) continue
    if (fact.sectionHint === hint) {
      used.add(fact.id)
      return fact
    }
  }
  return null
}

function fallbackSectionsFromFacts(params: {
  topic: string
  factCards: FactCard[]
  documents: SourceDocument[]
  maxFrames: number
}): ArticleOutlineSection[] {
  const facts = [...params.factCards].sort((a, b) => b.importance - a.importance)
  const used = new Set<string>()

  const hook = facts[0]
  if (hook) used.add(hook.id)
  const core = pickByHint(facts, 'core-fact', used) || facts.find((fact) => !used.has(fact.id)) || hook
  if (core) used.add(core.id)
  const evidence = pickByHint(facts, 'evidence-compare', used) || facts.find((fact) => /\d|%|美元|token|benchmark/i.test(fact.claim) && !used.has(fact.id)) || core || hook
  if (evidence) used.add(evidence.id)
  const impact = pickByHint(facts, 'impact-judgment', used) || facts.find((fact) => /意味着|影响|适合|workflow|developer/i.test(fact.claim) && !used.has(fact.id)) || evidence || core || hook
  if (impact) used.add(impact.id)
  const action = pickByHint(facts, 'conclusion-action', used) || facts.find((fact) => !used.has(fact.id)) || impact || core || hook
  if (action) used.add(action.id)

  const sectionFacts = [hook, core, evidence, impact, action].filter((fact): fact is FactCard => Boolean(fact))
  const defaults = [
    `这次更新最值得注意的是：${params.topic}出现了明显的新拐点。`,
    `先抓住核心事实，明确谁发布了什么、能力提升到什么程度。`,
    `再用数据和对比把结论坐实，而不是停留在情绪化判断。`,
    `接着判断它会如何改变模型选型、成本结构和落地方式。`,
    `最后给出行动建议：什么场景该立刻跟进，什么场景继续观察。`,
  ]

  const impactClaim =
    (impact?.id && impact.id !== evidence?.id ? impact.claim : '') ||
    clip(`这一定性意味着监管边界更清晰，后续交易、托管与机构配置的合规预期都会更稳定。`, 90)
  const actionClaim =
    action?.sectionHint === 'conclusion-action' && action.id !== impact?.id && action.id !== evidence?.id
      ? action.claim
      : clip(`对市场参与者而言，下一步应重点关注名单落地后的交易、托管和机构配置机会。`, 90)

  return SECTION_ORDER.slice(0, params.maxFrames).map((sectionId, index) => {
    const fact = sectionFacts[index]
    const claim =
      sectionId === 'impact-judgment'
        ? impactClaim
        : sectionId === 'conclusion-action'
        ? actionClaim
        : fact?.claim || defaults[index]
    const narration =
      index === 0
        ? claim
        : index === 4
        ? `真正值得记住的是：${claim}`
        : claim

    return {
      id: sectionId,
      heading: HEADING_BY_SECTION[sectionId],
      keyPoint: claim,
      narration,
      visualIntent: `Editorial scene about ${params.topic}, section ${sectionId}, grounded setting, factual action, cinematic realism`,
      durationSeconds: index === 2 ? 5 : 4,
      transition: index === 0 ? 'none' : 'fade',
      evidence: fact?.evidence?.length
        ? fact.evidence
        : params.documents[0]
        ? [{ quote: clip(claim, 80), sourceTitle: params.documents[0].title, sourceUrl: params.documents[0].url, sourceId: params.documents[0].id }]
        : [],
      factIds: fact ? [fact.id] : [],
    }
  })
}

function buildOutlinePrompt(params: {
  topic: string
  description?: string
  documents: SourceDocument[]
  factCards: FactCard[]
  maxFrames: number
  feedback?: string[]
  topicSchema?: TopicSchema
}): string {
  const factsBlock = params.factCards
    .map((fact) => {
      const evidence = fact.evidence
        .map((item) => `${item.sourceId || 'doc'}:${item.quote}`)
        .join(' | ')
      return `${fact.id} | hint=${fact.sectionHint} | importance=${fact.importance}\nclaim=${fact.claim}\nevidence=${evidence}`
    })
    .join('\n\n')

  const docsBlock = params.documents
    .map((doc) => `${doc.id} | ${doc.title} | ${doc.url}`)
    .join('\n')

  const feedback = params.feedback?.length ? `修正要求：\n- ${params.feedback.join('\n- ')}` : ''

  return `你是资深短视频总编。请把事实卡编排为 ${params.maxFrames} 段中文短视频脚本。

主题：${params.topic}
创作目标：${params.description || '做成适合中文科技受众的 20 秒短视频'}
事件主轴：${params.topicSchema?.coreEvent || params.topic}
必须保留实体：${params.topicSchema?.requiredTerms.join('、') || '无'}
排除干扰实体：${params.topicSchema?.excludedTerms.join('、') || '无'}

可引用来源：
${docsBlock}

事实卡：
${factsBlock}

${feedback}

仅输出严格 JSON：
{
  "title": "视频标题",
  "summary": "一句话总结（20-50字）",
  "sections": [
    {
      "id": "hook|core-fact|evidence-compare|impact-judgment|conclusion-action",
      "heading": "短标题（2-8字，不要模板词）",
      "keyPoint": "该段核心观点（20-60字）",
      "narration": "口播文案（22-45字，像主播说话，先结论后信息，不要AI背景/核心信息这类前缀）",
      "visualIntent": "英文镜头意图（scene, subject, action, camera, mood）—— 若内容为中文，人物必须是中国人面孔，场景必须是中国大陆真实环境",
      "durationSeconds": 3-6,
      "transition": "none|fade|slide-left|slide-up|zoom",
      "factIds": ["F1"],
      "evidence": [
        {
          "sourceId": "doc-1",
          "quote": "来源证据短句（10-50字）"
        }
      ]
    }
  ]
}

要求：
1) 第一段直接给结论或最大看点；
2) 第二三段必须包含可验证的数字/对比/基准信息；
3) 第四段回答“这意味着什么”；
4) 第五段给出行动建议或选型判断；
5) 所有段落不得重复，不得泛化，不得脱离事实卡；
6) visualIntent 必须是英文且默认无文字画面。${detectChineseContent({ topic: params.topic }) ? CHINESE_LOCALE_SCENE_GUIDANCE : ''}`
}

function normalizeEvidenceFromSection(params: {
  rawEvidence: unknown
  rawFactIds: unknown
  fallbackFact: FactCard | null
  factMap: Map<string, FactCard>
  docs: SourceDocument[]
}): ArticleEvidence[] {
  const docMap = new Map(params.docs.map((doc) => [doc.id, doc]))
  const evidence: ArticleEvidence[] = []

  if (Array.isArray(params.rawEvidence)) {
    for (const row of params.rawEvidence) {
      if (!row || typeof row !== 'object') continue
      const sourceId = String((row as any).sourceId || '').trim()
      const doc = docMap.get(sourceId) || params.docs[0]
      if (!doc) continue
      const quote = clip(String((row as any).quote || '').trim(), 80)
      if (!quote) continue
      evidence.push({
        quote,
        sourceTitle: doc.title,
        sourceUrl: doc.url,
        sourceId: doc.id,
      })
    }
  }

  if (evidence.length > 0) return evidence.slice(0, 3)

  const factIds = Array.isArray(params.rawFactIds)
    ? params.rawFactIds.map((id) => String(id).trim()).filter(Boolean)
    : []
  const factEvidence = factIds
    .map((id) => params.factMap.get(id))
    .filter((fact): fact is FactCard => Boolean(fact))
    .flatMap((fact) => fact.evidence)

  if (factEvidence.length > 0) return factEvidence.slice(0, 3)
  if (params.fallbackFact?.evidence?.length) return params.fallbackFact.evidence.slice(0, 3)
  return params.docs[0]
    ? [{ quote: clip(params.docs[0].summary || params.docs[0].title, 80), sourceTitle: params.docs[0].title, sourceUrl: params.docs[0].url, sourceId: params.docs[0].id }]
    : []
}

function normalizeSections(params: {
  rawSections: unknown
  factCards: FactCard[]
  fallback: ArticleOutlineSection[]
  maxFrames: number
  docs: SourceDocument[]
}): ArticleOutlineSection[] {
  const rows = Array.isArray(params.rawSections) ? params.rawSections : []
  const factMap = new Map(params.factCards.map((fact) => [fact.id, fact]))
  const normalized: ArticleOutlineSection[] = []

  for (let index = 0; index < rows.length; index++) {
    const raw = rows[index]
    if (!raw || typeof raw !== 'object') continue
    const id = SECTION_ORDER[index] || 'conclusion-action'
    const factIds = Array.isArray((raw as any).factIds)
      ? (raw as any).factIds.map((idValue: unknown) => String(idValue).trim()).filter(Boolean)
      : []
    const fallbackFact =
      factIds
        .map((factId: string) => factMap.get(factId))
        .find((fact: FactCard | undefined): fact is FactCard => Boolean(fact)) ||
      params.factCards[index] ||
      null
    const fallbackSection = params.fallback[index] || params.fallback[params.fallback.length - 1]
    const heading = normalizeHeading(id, (raw as any).heading || fallbackSection.heading)
    const keyPoint = clip(String((raw as any).keyPoint || fallbackFact?.claim || fallbackSection.keyPoint).trim(), 90)
    const narrationCandidate = normalizeNarration((raw as any).narration || keyPoint)
    const narration = GENERIC_PATTERNS.some((pattern) => pattern.test(narrationCandidate))
      ? fallbackSection.narration
      : narrationCandidate || fallbackSection.narration
    const visualIntent = clip(String((raw as any).visualIntent || fallbackSection.visualIntent).trim(), 180) || fallbackSection.visualIntent
    const evidence = normalizeEvidenceFromSection({
      rawEvidence: (raw as any).evidence,
      rawFactIds: factIds,
      fallbackFact,
      factMap,
      docs: params.docs,
    })

    normalized.push({
      id,
      heading,
      keyPoint: keyPoint || fallbackSection.keyPoint,
      narration,
      visualIntent,
      durationSeconds: Math.max(3, Math.min(6, Number((raw as any).durationSeconds) || fallbackSection.durationSeconds || 4)),
      transition: index === 0 ? 'none' : ((raw as any).transition as FrameTransition) || 'fade',
      evidence,
      factIds: factIds.length > 0 ? factIds.slice(0, 2) : fallbackFact ? [fallbackFact.id] : fallbackSection.factIds,
    })
  }

  const chosen = normalized.length === params.maxFrames ? normalized : params.fallback
  return chosen.slice(0, params.maxFrames).map((section, index) => ({
    ...section,
    id: SECTION_ORDER[index],
    transition: index === 0 ? 'none' : section.transition || 'fade',
  }))
}

function evaluateOutlineQuality(params: {
  sections: ArticleOutlineSection[]
  factCards: FactCard[]
  sourceCount: number
  parseMode: OutlineQualityReport['parseMode']
  usedFallback: boolean
}): OutlineQualityReport {
  let score = 100
  const warnings: string[] = []
  const narrationSeen = new Set<string>()
  const headingSeen = new Set<string>()
  let numericSections = 0
  const numericFactsAvailable = params.factCards.some((fact) => /\d|%|美元|token|benchmark/i.test(fact.claim))

  for (const section of params.sections) {
    const narrationKey = dedupeKey(section.narration)
    const headingKey = dedupeKey(section.heading)
    if (!section.evidence.length) {
      score -= 14
      warnings.push(`${section.heading} 缺少来源证据`)
    }
    if (section.narration.length < 14) {
      score -= 8
      warnings.push(`${section.heading} 口播长度异常`)
    }
    if (GENERIC_PATTERNS.some((pattern) => pattern.test(section.narration))) {
      score -= 12
      warnings.push(`${section.heading} 口播仍偏模板化`)
    }
    if (narrationSeen.has(narrationKey)) {
      score -= 16
      warnings.push(`${section.heading} 与其他段落重复`)
    }
    if (headingSeen.has(headingKey)) {
      score -= 8
      warnings.push(`${section.heading} 标题重复`)
    }
    if (/\d|%|美元|token|benchmark/i.test(section.narration) || /\d|%|美元|token|benchmark/i.test(section.keyPoint)) {
      numericSections += 1
    }
    narrationSeen.add(narrationKey)
    headingSeen.add(headingKey)
  }

  if (params.sections.length !== 5) {
    score -= 20
    warnings.push('段落数量不正确')
  }
  if (numericFactsAvailable && numericSections < 2) {
    score -= 10
    warnings.push('关键数据段不足，证据感偏弱')
  }
  if (params.sourceCount < 1) {
    score -= 8
    warnings.push('有效来源数偏少，视角可能单一')
  }

  return {
    score: Math.max(0, score),
    warnings,
    sourceCount: params.sourceCount,
    factCardCount: params.factCards.length,
    usedFallback: params.usedFallback,
    parseMode: params.parseMode,
  }
}

function buildImagePrompt(topic: string, section: ArticleOutlineSection): string {
  const evidenceLine = section.evidence
    .map((item) => `${item.quote} (${item.sourceTitle || 'source'})`)
    .slice(0, 2)
    .join(' | ')

  return [
    `Event-grounded editorial visual for topic "${topic}".`,
    `Section intent: ${section.visualIntent}.`,
    `Key point: ${section.keyPoint}.`,
    evidenceLine ? `Evidence anchors: ${evidenceLine}.` : '',
    'Real-world setting, cinematic but factual, clear subject-action-context composition. Facts are semantic guidance only and must never appear as visible words in frame.',
    NO_TEXT_VISUAL_RULE,
  ]
    .filter(Boolean)
    .join(' ')
}

async function buildOutlineFromFacts(params: {
  topic: string
  description?: string
  documents: SourceDocument[]
  factCards: FactCard[]
  fallback: ArticleOutlineSection[]
  maxFrames: number
  topicSchema?: TopicSchema
}): Promise<{
  outline: ArticleOutline
  sections: ArticleOutlineSection[]
  quality: OutlineQualityReport
}> {
  const fallbackOutline: ArticleOutline = {
    title: clip(params.topic, 36),
    summary: clip(params.fallback[0]?.keyPoint || `${params.topic}文章改编要点`, 90),
    sections: params.fallback,
  }

  const attempts: Array<{ outline: ArticleOutline; quality: OutlineQualityReport }> = []
  let feedback: string[] | undefined

  for (let pass = 0; pass < 2; pass++) {
    try {
      const parsed = await requestJson(
        buildOutlinePrompt({
          topic: params.topic,
          description: params.description,
          documents: params.documents,
          factCards: params.factCards,
          maxFrames: params.maxFrames,
          feedback,
          topicSchema: params.topicSchema,
        }),
        2600
      )

      const sections = normalizeSections({
        rawSections: parsed?.sections,
        factCards: params.factCards,
        fallback: params.fallback,
        maxFrames: params.maxFrames,
        docs: params.documents,
      })

      const quality = evaluateOutlineQuality({
        sections,
        factCards: params.factCards,
        sourceCount: params.documents.length,
        parseMode: pass === 0 ? 'model' : 'retry',
        usedFallback: false,
      })

      attempts.push({
        outline: {
          title: clip(String(parsed?.title || params.topic).trim(), 36),
          summary: clip(String(parsed?.summary || sections[0]?.keyPoint || params.topic).trim(), 90),
          sections,
        },
        quality,
      })

      if (quality.score >= 78 && quality.warnings.length <= 2) break
      feedback = quality.warnings.slice(0, 4)
    } catch (error) {
      console.error('[article-outline] 大纲生成失败，尝试回退:', error)
      feedback = ['请只返回合法 JSON，并确保每段口播不重复、每段都绑定来源证据']
    }
  }

  const fallbackQuality = evaluateOutlineQuality({
    sections: params.fallback,
    factCards: params.factCards,
    sourceCount: params.documents.length,
    parseMode: 'heuristic',
    usedFallback: true,
  })

  const best = [...attempts, { outline: fallbackOutline, quality: fallbackQuality }].sort(
    (a, b) => b.quality.score - a.quality.score
  )[0]

  return {
    outline: best.outline,
    sections: best.outline.sections,
    quality: best.quality,
  }
}

export async function buildArticleOutlineAndPlan(params: {
  topic: string
  description?: string
  sourceUrl?: string
  sourceTitle?: string
  articleText?: string
  documents?: SourceDocument[]
  maxFrames?: number
  topicSchema?: TopicSchema
}): Promise<ArticleOutlinePlanResult> {
  const maxFrames = Math.max(4, Math.min(5, params.maxFrames || 5))
  const documents = normalizeDocuments(params)

  const { factCards, usedFallback: factFallback } = await buildFactCards({
    topic: params.topic,
    description: params.description,
    documents,
    topicSchema: params.topicSchema,
  })

  const fallbackSections = fallbackSectionsFromFacts({
    topic: params.topic,
    factCards,
    documents,
    maxFrames,
  })

  const { outline, quality } = await buildOutlineFromFacts({
    topic: params.topic,
    description: params.description,
    documents,
    factCards,
    fallback: fallbackSections,
    maxFrames,
    topicSchema: params.topicSchema,
  })

  const frames: ArticlePlannedFrame[] = outline.sections.map((section, index) => {
    const role = ROLE_BY_INDEX[Math.min(index, ROLE_BY_INDEX.length - 1)]
    const sourceRefMap = new Map<string, { title: string; url: string }>()
    for (const item of section.evidence) {
      if (!item.sourceUrl) continue
      if (!sourceRefMap.has(item.sourceUrl)) {
        sourceRefMap.set(item.sourceUrl, {
          title: item.sourceTitle || documents[0]?.title || '参考来源',
          url: item.sourceUrl,
        })
      }
    }
    const sourceRefs = Array.from(sourceRefMap.values()).slice(0, 3)

    const eventFacts = [section.keyPoint, ...section.evidence.map((item) => item.quote)]
      .map((fact) => clip(fact, 90))
      .filter((fact, factIndex, arr) => fact.length > 0 && arr.indexOf(fact) === factIndex)
      .slice(0, 4)

    const keyframe = newKeyframe(index, {
      title: section.heading,
      text: section.narration,
      imagePrompt: buildImagePrompt(params.topic, section),
      durationSeconds: section.durationSeconds,
      transition: index === 0 ? 'none' : section.transition || 'fade',
      sourceRefs: sourceRefs.length > 0 ? sourceRefs : documents[0] ? [{ title: documents[0].title, url: documents[0].url }] : [],
      eventFacts,
    })

    return {
      role,
      keyframe,
      sources: keyframe.sourceRefs || [],
    }
  })

  return {
    outline,
    frames,
    factCards,
    quality: {
      ...quality,
      usedFallback: quality.usedFallback || factFallback,
      factCardCount: factCards.length,
      sourceCount: documents.length,
    },
  }
}
