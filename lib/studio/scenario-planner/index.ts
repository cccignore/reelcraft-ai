import { newKeyframe } from '@/lib/studio/store'
import { StudioKeyframe } from '@/lib/studio/types'
import { ContentItem } from '@/lib/content-items/types'
import { detectChineseContent, withChineseLocale } from '@/lib/studio/chinese-locale'

export type ScenarioFrameRole = 'background' | 'focus' | 'explanation' | 'impact' | 'outlook'

export interface ScenarioPlanFrame {
  role: ScenarioFrameRole
  keyframe: StudioKeyframe
  sources: Array<{ title: string; url: string }>
}

const FRAME_ROLES: ScenarioFrameRole[] = ['background', 'focus', 'explanation', 'impact', 'outlook']

function cleanFact(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/[\[\]{}()]/g, '')
    .replace(/[|｜]/g, ' ')
    .trim()
}

function looksLikeHubContent(item?: ContentItem): boolean {
  if (!item) return false
  const text = `${item.title || ''} ${item.summary || ''}`.toLowerCase()
  const hubWords = [
    '资讯',
    '汇总',
    '频道',
    '大全',
    '导航',
    '介绍',
    '热点',
    'daily ai',
    'latest news',
    'newsroom',
    '合集',
  ]
  const hit = hubWords.some((word) => text.includes(word))
  const hasEventVerb = /发布|推出|上线|宣布|融资|收购|更新|发布会|launch|announce|release|ship|funding|acquire/i.test(text)
  return hit && !hasEventVerb
}

function isEventFact(text: string): boolean {
  const s = cleanFact(text)
  if (!s || s.length < 12) return false
  const hasEventVerb = /发布|推出|上线|宣布|融资|收购|更新|发布会|launch|announce|release|ship|funding|acquire|raised|merged/i.test(s)
  const hasTimeOrNumber = /\d{4}|\d+月\d+日|\d+日|\$\d+|\d+%|亿|万|million|billion/i.test(s)
  const isHubLike = /资讯|汇总|大全|导航|频道|介绍/.test(s)
  return (hasEventVerb || hasTimeOrNumber) && !isHubLike
}

function eventSpecificityScore(item: ContentItem): number {
  const text = `${item.title || ''} ${item.summary || ''}`
  let score = item.rankScore || 0
  if (item.publishedAt) score += 0.8
  if (/\d{4}|\d+月\d+日|\d+日|\$\d+|\d+%/.test(text)) score += 0.5
  if (/发布|推出|上线|宣布|融资|收购|更新|发布会|launch|announce|release|ship|funding|acquire/i.test(text)) score += 1.2
  if (looksLikeHubContent(item)) score -= 1.5
  if (extractFacts(item).length === 0) score -= 1.2
  return score
}

function extractFacts(item?: ContentItem): string[] {
  if (!item) return []
  const candidates: string[] = []
  if (item.title && isEventFact(item.title)) candidates.push(cleanFact(item.title))
  if (item.summary) {
    const parts = item.summary
      .split(/[。.!?;；]/)
      .map((v) => cleanFact(v))
      .filter((v) => isEventFact(v))
      .map((v) => (v.length > 90 ? `${v.slice(0, 90)}...` : v))
      .slice(0, 3)
    candidates.push(...parts)
  }
  if (item.publishedAt) candidates.push(`发布时间：${item.publishedAt}`)
  return Array.from(new Set(candidates)).slice(0, 3)
}

function buildTitle(role: ScenarioFrameRole, topic: string): string {
  if (role === 'background') return topic.length <= 8 ? `${topic}开场` : '开场引子'
  if (role === 'focus') return '核心事实'
  if (role === 'explanation') return '证据解读'
  if (role === 'impact') return '影响判断'
  return '结论行动'
}

function buildText(role: ScenarioFrameRole, topic: string, item?: ContentItem): string {
  const facts = extractFacts(item)
  const primary =
    facts.find((f) => /发布|推出|上线|宣布|融资|收购|更新|launch|announce|release|funding|acquire/i.test(f)) ||
    facts[0] ||
    `${topic}出现新的行业事件进展`
  if (role === 'background') return `先看一个关键变化：${primary}`
  if (role === 'focus') return `最重要的事实是：${primary}`
  if (role === 'explanation') return `这件事的证据链在于：${primary}`
  if (role === 'impact') return `它带来的直接影响是：${primary}`
  return `下一步建议：持续跟踪${topic}后续进展并及时调整判断。`
}

function buildImagePrompt(role: ScenarioFrameRole, topic: string, item?: ContentItem): string {
  const facts = extractFacts(item)
  const factBlock =
    facts.length > 0
      ? facts.slice(0, 2).join(' | ')
      : `${topic} breaking industry event coverage scene, newsroom discussion, analysts reviewing a concrete announcement timeline`
  const sourceUrl = item?.canonicalUrl || item?.originalUrl || ''
  const isChineseContext = detectChineseContent({ topic, sourceUrl })
  const base = `Event-focused editorial visual for ${topic}. Frame role: ${role}. Grounded event facts: ${factBlock}. Source URL: ${sourceUrl}. Show one concrete, real-world news moment tied to the facts, with identifiable setting and actors/objects. Documentary realism, candid shot, plausible lighting. Facts are semantic guidance only and must never appear as visible words. Absolutely no text, no subtitles, no logo, no watermark, no letters, no numbers, no typography, no headline bar, no lower-third, no ticker, no caption strip, no poster, no signage, no document text, no screen text, no UI overlay, avoid abstract futuristic aesthetics.`
  return withChineseLocale(base, isChineseContext)
}

export function planScenarioKeyframes(params: {
  topic: string
  style?: string
  items: ContentItem[]
  maxFrames?: number
}): ScenarioPlanFrame[] {
  const maxFrames = Math.max(4, Math.min(5, params.maxFrames || 5))
  const roles = FRAME_ROLES.slice(0, maxFrames)
  const ranked = [...params.items]
    .map((item) => ({ item, score: eventSpecificityScore(item) }))
    .sort((a, b) => b.score - a.score)
    .map((v) => v.item)

  const nonHub = ranked.filter((item) => !looksLikeHubContent(item))
  const sourceItems = (nonHub.length >= 3 ? nonHub : ranked).length
    ? (nonHub.length >= 3 ? [...nonHub, ...ranked.filter((item) => looksLikeHubContent(item))] : ranked)
    : [...params.items].sort((a, b) => b.rankScore - a.rankScore)

  const eventFirst = sourceItems.filter((item) => extractFacts(item).length > 0)
  const fallback = sourceItems.filter((item) => extractFacts(item).length === 0)
  const orderedItems = [...eventFirst, ...fallback]

  return roles.map((role, index) => {
    const source = orderedItems[index] || orderedItems[0]
    const sourceRef = source
      ? [{ title: source.title || '未命名来源', url: source.canonicalUrl || source.originalUrl || '' }]
      : []

    const keyframe = newKeyframe(index, {
      title: buildTitle(role, params.topic),
      text: buildText(role, params.topic, source),
      imagePrompt: buildImagePrompt(role, params.topic, source),
      transition: index === 0 ? 'none' : 'fade',
      durationSeconds: 4,
      sourceRefs: sourceRef,
      eventFacts: extractFacts(source),
    })

    return {
      role,
      keyframe,
      sources: sourceRef,
    }
  })
}
