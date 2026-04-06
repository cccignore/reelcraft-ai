import {
  SceneKits,
  StudioKeyframe,
  StudioLayer,
  StudioProject,
  StudioTransitionEffect,
  VideoStyle,
} from './types'

type StyleMotionPreset = {
  introId?: string
  transitionId?: string
  outroId?: string
  backgroundId?: string
  textId: string
}

export type NarrativeRole = 'hook' | 'fact' | 'evidence' | 'impact' | 'action'

type LegacyOverlayItem = {
  assetId: string
  params?: Record<string, unknown>
}

type DatavizSuggestion = {
  assetId: string
  params?: Record<string, unknown>
  score: number
}

type DatavizPresentation = {
  x: number
  y: number
  width: number
  height: number
  params?: Record<string, unknown>
}

export type KeyframeVisualWeight = {
  role: NarrativeRole
  datavizDominant: boolean
  headlineScale: number
  eyebrowScale: number
  chipLimit: number
  footerOpacity: number
  backplateOpacity: number
  layerTextScale: number
  textBackplate: boolean
}

const STYLE_TEXT_MOTION_OPTIONS: Record<VideoStyle, Record<NarrativeRole, string[]>> = {
  cinematic: {
    hook: ['MT-010-KINETIC-TITLE', 'MT-005-TEXT-TYPEWRITER', 'MT-002-TITLE-WIPE-SLIDE'],
    fact: ['MT-005-TEXT-TYPEWRITER', 'MT-006-WORD-FADE-IN', 'MT-002-TITLE-WIPE-SLIDE'],
    evidence: ['MT-006-WORD-FADE-IN', 'MT-005-TEXT-TYPEWRITER', 'MT-002-TITLE-WIPE-SLIDE'],
    impact: ['MT-002-TITLE-WIPE-SLIDE', 'MT-010-KINETIC-TITLE', 'MT-006-WORD-FADE-IN'],
    action: ['MT-002-TITLE-WIPE-SLIDE', 'MT-010-KINETIC-TITLE', 'MT-005-TEXT-TYPEWRITER'],
  },
  minimal: {
    hook: ['MT-002-TITLE-WIPE-SLIDE', 'MT-006-WORD-FADE-IN', 'MT-005-TEXT-TYPEWRITER'],
    fact: ['MT-006-WORD-FADE-IN', 'MT-002-TITLE-WIPE-SLIDE', 'MT-005-TEXT-TYPEWRITER'],
    evidence: ['MT-006-WORD-FADE-IN', 'MT-005-TEXT-TYPEWRITER', 'MT-002-TITLE-WIPE-SLIDE'],
    impact: ['MT-002-TITLE-WIPE-SLIDE', 'MT-006-WORD-FADE-IN', 'MT-005-TEXT-TYPEWRITER'],
    action: ['MT-006-WORD-FADE-IN', 'MT-002-TITLE-WIPE-SLIDE', 'MT-005-TEXT-TYPEWRITER'],
  },
  energetic: {
    hook: ['MT-001-TITLE-CHAR-BOUNCE', 'MT-010-KINETIC-TITLE', 'MT-008-TEXT-ZOOM-PUNCH'],
    fact: ['MT-001-TITLE-CHAR-BOUNCE', 'MT-010-KINETIC-TITLE', 'MT-005-TEXT-TYPEWRITER'],
    evidence: ['MT-005-TEXT-TYPEWRITER', 'MT-006-WORD-FADE-IN', 'MT-001-TITLE-CHAR-BOUNCE'],
    impact: ['MT-010-KINETIC-TITLE', 'MT-001-TITLE-CHAR-BOUNCE', 'MT-008-TEXT-ZOOM-PUNCH'],
    action: ['MT-008-TEXT-ZOOM-PUNCH', 'MT-010-KINETIC-TITLE', 'MT-001-TITLE-CHAR-BOUNCE'],
  },
  documentary: {
    hook: ['MT-005-TEXT-TYPEWRITER', 'MT-002-TITLE-WIPE-SLIDE', 'MT-006-WORD-FADE-IN'],
    fact: ['MT-002-TITLE-WIPE-SLIDE', 'MT-005-TEXT-TYPEWRITER', 'MT-006-WORD-FADE-IN'],
    evidence: ['MT-005-TEXT-TYPEWRITER', 'MT-006-WORD-FADE-IN', 'MT-002-TITLE-WIPE-SLIDE'],
    impact: ['MT-002-TITLE-WIPE-SLIDE', 'MT-005-TEXT-TYPEWRITER', 'MT-006-WORD-FADE-IN'],
    action: ['MT-006-WORD-FADE-IN', 'MT-002-TITLE-WIPE-SLIDE', 'MT-005-TEXT-TYPEWRITER'],
  },
}

const STYLE_MOTION_PRESET_VARIANTS: Record<VideoStyle, StyleMotionPreset[]> = {
  cinematic: [
    {
      introId: 'PK-001-BRAND-INTRO-STD',
      transitionId: 'TR-005-LIGHT-LEAK-OVERLAY',
      outroId: 'PK-002-SOCIAL-OUTRO-STD',
      backgroundId: 'BG-001-GRADIENT-FLOW-STD',
      textId: 'MT-005-TEXT-TYPEWRITER',
    },
    {
      backgroundId: 'BG-003-NOISE-GRAIN-OVERLAY',
      textId: 'MT-002-TITLE-WIPE-SLIDE',
    },
    {
      introId: 'PK-003-MINIMAL-TITLE-INTRO',
      transitionId: 'TR-006-FADE-TO-BLACK',
      outroId: 'PK-005-MINIMAL-FADEOUT-OUTRO',
      backgroundId: 'BG-001-GRADIENT-FLOW-STD',
      textId: 'MT-010-KINETIC-TITLE',
    },
  ],
  minimal: [
    {
      textId: 'MT-002-TITLE-WIPE-SLIDE',
    },
    {
      backgroundId: 'BG-003-NOISE-GRAIN-OVERLAY',
      textId: 'MT-006-WORD-FADE-IN',
    },
    {
      introId: 'PK-003-MINIMAL-TITLE-INTRO',
      transitionId: 'TR-006-FADE-TO-BLACK',
      outroId: 'PK-005-MINIMAL-FADEOUT-OUTRO',
      textId: 'MT-006-WORD-FADE-IN',
    },
  ],
  energetic: [
    {
      introId: 'PK-001-BRAND-INTRO-STD',
      transitionId: 'TR-001-CUT-FLASH-BEAT',
      outroId: 'PK-002-SOCIAL-OUTRO-STD',
      backgroundId: 'BG-002-PARTICLE-FLOAT-DARK',
      textId: 'MT-001-TITLE-CHAR-BOUNCE',
    },
    {
      transitionId: 'TR-001-CUT-FLASH-BEAT',
      backgroundId: 'BG-005-WAVE-FLOW-AUDIO',
      textId: 'MT-010-KINETIC-TITLE',
    },
    {
      introId: 'PK-004-TECH-GRID-INTRO',
      transitionId: 'TR-001-CUT-FLASH-BEAT',
      outroId: 'PK-002-SOCIAL-OUTRO-STD',
      backgroundId: 'BG-002-PARTICLE-FLOAT-DARK',
      textId: 'MT-001-TITLE-CHAR-BOUNCE',
    },
  ],
  documentary: [
    {
      textId: 'MT-005-TEXT-TYPEWRITER',
    },
    {
      backgroundId: 'BG-003-NOISE-GRAIN-OVERLAY',
      textId: 'MT-002-TITLE-WIPE-SLIDE',
    },
    {
      introId: 'PK-003-MINIMAL-TITLE-INTRO',
      transitionId: 'TR-004-TRANS-ZOOM-BLUR',
      outroId: 'PK-005-MINIMAL-FADEOUT-OUTRO',
      textId: 'MT-002-TITLE-WIPE-SLIDE',
    },
  ],
}

const STYLE_SCENE_BASELINE: Record<VideoStyle, Pick<StyleMotionPreset, 'introId' | 'transitionId' | 'outroId'>> = {
  cinematic: {
    introId: 'PK-001-BRAND-INTRO-STD',
    transitionId: 'TR-005-LIGHT-LEAK-OVERLAY',
    outroId: 'PK-002-SOCIAL-OUTRO-STD',
  },
  minimal: {
    introId: 'PK-003-MINIMAL-TITLE-INTRO',
    transitionId: 'TR-006-FADE-TO-BLACK',
    outroId: 'PK-005-MINIMAL-FADEOUT-OUTRO',
  },
  energetic: {
    introId: 'PK-004-TECH-GRID-INTRO',
    transitionId: 'TR-001-CUT-FLASH-BEAT',
    outroId: 'PK-002-SOCIAL-OUTRO-STD',
  },
  documentary: {
    introId: 'PK-003-MINIMAL-TITLE-INTRO',
    transitionId: 'TR-004-TRANS-ZOOM-BLUR',
    outroId: 'PK-005-MINIMAL-FADEOUT-OUTRO',
  },
}

const STYLE_LABELS: Record<VideoStyle, string> = {
  cinematic: '电影感',
  minimal: '极简',
  energetic: '活力',
  documentary: '纪录片',
}

const ASSET_LABELS: Record<string, string> = {
  none: '无',
  'PK-001-BRAND-INTRO-STD': '品牌开场',
  'PK-002-SOCIAL-OUTRO-STD': '社交结尾',
  'PK-003-MINIMAL-TITLE-INTRO': '极简开场',
  'PK-004-TECH-GRID-INTRO': '行情开场',
  'PK-005-MINIMAL-FADEOUT-OUTRO': '极简淡出',
  'TR-001-CUT-FLASH-BEAT': '闪光切换',
  'TR-007-ZOOM-TRANS': '缩放切换',
  'TR-004-TRANS-ZOOM-BLUR': '缩放模糊',
  'TR-005-LIGHT-LEAK-OVERLAY': '光晕转场',
  'TR-006-FADE-TO-BLACK': '黑场切换',
  'BG-001-GRADIENT-FLOW-STD': '渐变背景',
  'BG-002-PARTICLE-FLOAT-DARK': '粒子背景',
  'BG-003-NOISE-GRAIN-OVERLAY': '颗粒质感',
  'BG-004-GRID-LINES-TECH': '科技网格',
  'BG-005-WAVE-FLOW-AUDIO': '波浪流动',
  'BG-006-FLOATING-ORBS-3D': '浮动光球',
  'MT-001-TITLE-CHAR-BOUNCE': '字符弹跳',
  'MT-002-TITLE-WIPE-SLIDE': '文字扫入',
  'MT-005-TEXT-TYPEWRITER': '打字机',
  'MT-006-WORD-FADE-IN': '词语淡入',
  'MT-008-TEXT-ZOOM-PUNCH': '冲击放大',
  'MT-010-KINETIC-TITLE': '动感标题',
  'DV-001-ANIMATED-LINE-CHART': '折线图',
  'DV-002-CIRCULAR-PROGRESS': '环形进度',
  'DV-003-CANDLESTICK-CHART-STD': 'K线图',
  'DV-005-PRICE-CHANGE-STD': '涨跌幅',
  'OV-001-LOWER-THIRD-STD': '字幕条',
}

const PRESET_BACKGROUND_LAYER_NAME = '风格背景动效'
const PRESET_DATAVIZ_LAYER_NAME = '智能数据可视化'

const EVIDENCE_PATTERN = /benchmark|对比|趋势|走势|同比|环比|price|pricing|cost|throughput|latency|ranking|rank|历史|曲线|compare|trend|growth|decline|数据|证据|基准|排行|排名|对照|差距|波动|区间|均值|均价|统计|样本|增速|下滑|效率|时延|延迟|吞吐|成本|价格|峰值|低点|高点/i
const IMPACT_PATTERN = /影响|意味着|利好|利空|冲击|改变|how this changes|impact|implication|means|带动|压制|抬升|拖累|改写|重塑/i
const ACTION_PATTERN = /结论|建议|关注|下一步|机会|策略|行动|takeaway|watch|next step|what to do|优先|配置|跟踪|观察|布局|应对/i
const PRICE_ACTION_PATTERN = /上涨|下跌|涨跌|price change|surge|drop|gain|loss|up|down|change|飙升|暴涨|跳涨|猛涨|回落|回撤|跳水|拉升|下探|走强|走弱|涨幅|跌幅|收涨|收跌|上行|下行|反弹|暴跌|波动扩大|波动收窄/i
const MARKET_PATTERN = /k线|candlestick|ohlc|open|close|high|low|BTC|ETH|比特币|以太坊|行情|币价|market|price action|开盘|收盘|最高|最低|日线|周线|月线|蜡烛图|影线|实体|盘口|成交量|交易量|放量|缩量|振幅/i
const RATIO_PATTERN = /占比|比例|完成率|通过率|渗透率|progress|rate|coverage|share|adoption|份额|市场份额|占有率|转化率|留存率|采用率|覆盖率|完成度|达成率|命中率|使用率/i
const ATTENTION_PATTERN = /火爆|火热|爆火|爆红|走红|出圈|刷屏|疯传|霸榜|热搜|热议|热度|关注度|讨论度|讨论热烈|声量|搜索量|传播度|备受关注|受到关注|广泛关注|持续升温|升温|降温|遇冷|热情回落|热度回落|热度走高|热度走低|讨论升温|讨论降温/i

function hasText(value: string | undefined | null): boolean {
  return typeof value === 'string' && value.trim().length > 0
}

function isBackgroundMotionAssetId(assetId: string | undefined): boolean {
  return typeof assetId === 'string' && assetId.startsWith('BG-')
}

function isDatavizAssetId(assetId: string | undefined): boolean {
  return typeof assetId === 'string' && assetId.startsWith('DV-')
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function roundNumber(value: number): number {
  return Number(value.toFixed(2))
}

function extractPercentLikeValues(text: string): number[] {
  const values: number[] = []

  const percentMatches = Array.from(text.matchAll(/([+-]?\d+(?:\.\d+)?)\s*(?:%|％|个百分点|個點|个点|百分点)/g))
  for (const match of percentMatches) {
    const value = Number(match[1])
    if (Number.isFinite(value)) values.push(value)
  }

  const chinesePercentMatches = Array.from(text.matchAll(/百分之\s*([+-]?\d+(?:\.\d+)?)/g))
  for (const match of chinesePercentMatches) {
    const value = Number(match[1])
    if (Number.isFinite(value)) values.push(value)
  }

  return values
}

function pickSignedPercentage(text: string): number | null {
  const parsed = extractPercentLikeValues(text).sort((a, b) => Math.abs(b) - Math.abs(a))
  return parsed[0] ?? null
}

function pickRatioPercentage(text: string): number | null {
  const parsed = extractPercentLikeValues(text)
    .filter((value) => value >= 0 && value <= 100)
    .sort((a, b) => b - a)
  return parsed[0] ?? null
}

function extractNumericSeries(text: string): number[] {
  const matches = Array.from(text.matchAll(/-?\d+(?:\.\d+)?/g))
  return matches
    .map((match) => Number(match[0]))
    .filter((value) => Number.isFinite(value))
    .slice(0, 8)
}

function normalizeSeries(values: number[], trend: -1 | 0 | 1): number[] {
  const clean = values.map((value) => Math.abs(value)).filter((value) => value > 0).slice(0, 6)
  if (clean.length >= 2) {
    const min = Math.min(...clean)
    const max = Math.max(...clean)
    if (min === max) {
      return clean.map((value, index) => roundNumber(clamp(value + index * 5, 12, 96)))
    }
    return clean.map((value) => roundNumber(18 + ((value - min) / (max - min)) * 70))
  }

  if (trend > 0) return [24, 38, 44, 58, 72, 86]
  if (trend < 0) return [82, 74, 68, 54, 42, 30]
  return [28, 44, 36, 58, 48, 66]
}

function buildAttentionSeries(text: string, trend: -1 | 0 | 1): number[] {
  if (/霸榜|热搜|刷屏|疯传|爆火|爆红|出圈/i.test(text)) {
    return trend < 0 ? [88, 82, 76, 68, 58, 44] : [26, 34, 48, 66, 84, 96]
  }
  if (/火热|火爆|热度|关注度|讨论度|声量|搜索量|广泛关注|备受关注/i.test(text)) {
    return trend < 0 ? [76, 70, 64, 56, 48, 38] : [28, 40, 52, 64, 74, 86]
  }
  if (/降温|遇冷|回落|走低/i.test(text)) {
    return [80, 74, 66, 58, 48, 36]
  }
  if (/升温|走高|持续升温|讨论升温/i.test(text)) {
    return [26, 36, 46, 58, 70, 84]
  }
  return normalizeSeries([], trend)
}

function inferTrend(text: string): -1 | 0 | 1 {
  if (/下跌|下降|回落|回撤|跳水|走低|走弱|暴跌|下探|降温|遇冷|热情回落|热度回落|讨论降温|关注度走低|drop|decline|loss|down|bearish/i.test(text)) return -1
  if (/上涨|增长|飙升|暴涨|拉升|反弹|走高|走强|改善|火爆|火热|爆火|爆红|走红|出圈|刷屏|疯传|霸榜|热搜|热议|持续升温|升温|热度走高|讨论升温|声量提升|关注度攀升|surge|gain|up|bullish|improve/i.test(text)) return 1
  return 0
}

function buildCandles(trend: -1 | 0 | 1) {
  if (trend < 0) {
    return [
      { open: 126, high: 132, low: 118, close: 121, label: 'Mon' },
      { open: 121, high: 124, low: 112, close: 116, label: 'Tue' },
      { open: 116, high: 120, low: 108, close: 110, label: 'Wed' },
      { open: 110, high: 114, low: 102, close: 106, label: 'Thu' },
      { open: 106, high: 109, low: 96, close: 100, label: 'Fri' },
    ]
  }
  if (trend > 0) {
    return [
      { open: 100, high: 108, low: 96, close: 105, label: 'Mon' },
      { open: 105, high: 114, low: 102, close: 111, label: 'Tue' },
      { open: 111, high: 119, low: 107, close: 116, label: 'Wed' },
      { open: 116, high: 125, low: 112, close: 121, label: 'Thu' },
      { open: 121, high: 130, low: 118, close: 127, label: 'Fri' },
    ]
  }
  return [
    { open: 108, high: 116, low: 102, close: 112, label: 'Mon' },
    { open: 112, high: 118, low: 106, close: 109, label: 'Tue' },
    { open: 109, high: 121, low: 105, close: 117, label: 'Wed' },
    { open: 117, high: 123, low: 111, close: 115, label: 'Thu' },
    { open: 115, high: 124, low: 109, close: 120, label: 'Fri' },
  ]
}

function buildFrameSignal(frame: StudioKeyframe) {
  const factText = (frame.eventFacts || []).join(' ')
  const fullText = [factText, frame.title || '', frame.text || '', (frame.sourceRefs || []).map((item) => item.title).join(' ')].join(' ')
  return {
    factText,
    fullText,
    numbers: extractNumericSeries(fullText),
    trend: inferTrend(fullText),
  }
}

function scoreMatch(pattern: RegExp, factText: string, fullText: string) {
  let score = 0
  if (pattern.test(factText)) score += 2
  if (pattern.test(fullText)) score += 1
  return score
}

export function inferNarrativeRole(frame: StudioKeyframe, index: number, total?: number): NarrativeRole {
  const text = buildFrameSignal(frame).fullText
  if (index === 0) return 'hook'
  if (typeof total === 'number' && index === total - 1) return 'action'
  if (ACTION_PATTERN.test(text)) return 'action'
  if (IMPACT_PATTERN.test(text)) return 'impact'
  if (EVIDENCE_PATTERN.test(text) || pickSignedPercentage(text) !== null || extractNumericSeries(text).length >= 2) return 'evidence'
  return 'fact'
}

function suggestDataviz(frame: StudioKeyframe, role: NarrativeRole): DatavizSuggestion | null {
  if (role !== 'fact' && role !== 'evidence') return null

  const { factText, fullText, numbers, trend } = buildFrameSignal(frame)
  let score = 0

  if (scoreMatch(MARKET_PATTERN, factText, fullText) >= 2) {
    score += scoreMatch(MARKET_PATTERN, factText, fullText) + Math.min(2, numbers.length)
    return {
      assetId: 'DV-003-CANDLESTICK-CHART-STD',
      params: { data: buildCandles(trend) },
      score,
    }
  }

  const signedPercent = pickSignedPercentage(fullText)
  if (signedPercent !== null || scoreMatch(PRICE_ACTION_PATTERN, factText, fullText) >= 2) {
    score += 4 + scoreMatch(PRICE_ACTION_PATTERN, factText, fullText)
    return {
      assetId: 'DV-005-PRICE-CHANGE-STD',
      params: { value: signedPercent ?? (trend < 0 ? -4.2 : 5.3) },
      score,
    }
  }

  const ratioPercent = pickRatioPercentage(fullText)
  if (ratioPercent !== null || scoreMatch(RATIO_PATTERN, factText, fullText) >= 2) {
    score += 3 + scoreMatch(RATIO_PATTERN, factText, fullText)
    return {
      assetId: 'DV-002-CIRCULAR-PROGRESS',
      params: { value: clamp(ratioPercent ?? 78, 0, 100) },
      score,
    }
  }

  const abstractTrendHit = scoreMatch(ATTENTION_PATTERN, factText, fullText)
  if (numbers.length >= 2 || scoreMatch(EVIDENCE_PATTERN, factText, fullText) >= 2 || abstractTrendHit >= 2) {
    score += 2 + scoreMatch(EVIDENCE_PATTERN, factText, fullText) + Math.min(2, numbers.length) + abstractTrendHit
    return {
      assetId: 'DV-001-ANIMATED-LINE-CHART',
      params: {
        data: numbers.length >= 2 ? normalizeSeries(numbers, trend) : buildAttentionSeries(fullText, trend),
      },
      score,
    }
  }

  return null
}

function getDatavizPresentation(assetId: string): DatavizPresentation {
  switch (assetId) {
    case 'DV-002-CIRCULAR-PROGRESS':
      return {
        x: 17,
        y: 10,
        width: 66,
        height: 60,
        params: { size: 380 },
      }
    case 'DV-005-PRICE-CHANGE-STD':
      return {
        x: 10,
        y: 25,
        width: 80,
        height: 30,
        params: { fontSize: 112 },
      }
    case 'DV-003-CANDLESTICK-CHART-STD':
      return {
        x: 5,
        y: 9,
        width: 90,
        height: 62,
      }
    case 'DV-001-ANIMATED-LINE-CHART':
    default:
      return {
        x: 5,
        y: 11,
        width: 90,
        height: 58,
        params: { strokeWidth: 7 },
      }
  }
}

function transitionBudget(style: VideoStyle, frameCount: number, datavizCandidateCount: number) {
  if (frameCount < 4) return 0
  if (style === 'energetic') return frameCount >= 6 ? 2 : 1
  if (style === 'cinematic') return 1
  if (style === 'documentary') return frameCount >= 5 || datavizCandidateCount > 0 ? 1 : 0
  return frameCount >= 6 && datavizCandidateCount > 0 ? 1 : 0
}

function pickDatavizFrames(keyframes: StudioKeyframe[]) {
  const candidates = keyframes
    .map((frame, index) => {
      const role = inferNarrativeRole(frame, index, keyframes.length)
      const suggestion = suggestDataviz(frame, role)
      if (!suggestion) return null
      let score = suggestion.score
      if (index > 0 && index < keyframes.length - 1) score += 1
      if (role === 'evidence') score += 2
      if (role === 'fact') score += 1
      return { index, role, suggestion: { ...suggestion, score } }
    })
    .filter((item): item is { index: number; role: NarrativeRole; suggestion: DatavizSuggestion } => Boolean(item))
    .sort((a, b) => b.suggestion.score - a.suggestion.score)

  const maxCount = keyframes.length >= 7 ? 2 : 1
  const selected: Array<{ index: number; suggestion: DatavizSuggestion }> = []

  for (const candidate of candidates) {
    if (candidate.suggestion.score < 4) continue
    if (selected.some((item) => Math.abs(item.index - candidate.index) < 2)) continue
    selected.push({ index: candidate.index, suggestion: candidate.suggestion })
    if (selected.length >= maxCount) break
  }

  return selected
}

function pickTransitionTargets(params: {
  keyframes: StudioKeyframe[]
  style: VideoStyle
  datavizFrames: Array<{ index: number; suggestion: DatavizSuggestion }>
}) {
  const budget = transitionBudget(params.style, params.keyframes.length, params.datavizFrames.length)
  if (budget === 0) return new Set<number>()

  const datavizIndices = new Set(params.datavizFrames.map((item) => item.index))
  const candidates = params.keyframes
    .map((frame, index) => {
      if (index === 0) return null
      const role = inferNarrativeRole(frame, index, params.keyframes.length)
      let score = 0
      if (datavizIndices.has(index)) score += 6
      if (role === 'evidence') score += 4
      if (role === 'impact') score += 3
      if (role === 'action') score += 2
      if (index === Math.ceil((params.keyframes.length - 1) / 2)) score += 1
      if (index === params.keyframes.length - 1) score += 1
      if (index === 1) score += 0.5
      return { index, score }
    })
    .filter((item): item is { index: number; score: number } => Boolean(item))
    .sort((a, b) => b.score - a.score)

  const selected = new Set<number>()
  for (const candidate of candidates) {
    if (selected.size >= budget) break
    if (selected.size > 0 && Array.from(selected).some((index) => Math.abs(index - candidate.index) < 2)) {
      continue
    }
    selected.add(candidate.index)
  }

  return selected
}

function cloneLayer(layer: StudioLayer): StudioLayer {
  return {
    ...layer,
    content: { ...layer.content },
    animation: layer.animation
      ? {
          in: layer.animation.in ? { ...layer.animation.in } : undefined,
          hold: layer.animation.hold ? { ...layer.animation.hold } : undefined,
          out: layer.animation.out ? { ...layer.animation.out } : undefined,
        }
      : undefined,
  }
}

function normalizeLayerOrders(layers: StudioLayer[]): StudioLayer[] {
  return [...layers]
    .sort((a, b) => a.order - b.order)
    .map((layer, index) => ({
      ...layer,
      order: index,
    }))
}

function createPresetBackgroundLayer(assetId: string): StudioLayer {
  return {
    id: `preset-bg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: PRESET_BACKGROUND_LAYER_NAME,
    type: 'effect',
    order: 0,
    visible: true,
    locked: false,
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    opacity: 1,
    content: {
      type: 'effect',
      assetId,
    },
  }
}

function createPresetDatavizLayer(assetId: string, params?: Record<string, unknown>): StudioLayer {
  const presentation = getDatavizPresentation(assetId)
  return {
    id: `preset-dviz-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: PRESET_DATAVIZ_LAYER_NAME,
    type: 'dataviz',
    order: 0,
    visible: true,
    locked: false,
    x: presentation.x,
    y: presentation.y,
    width: presentation.width,
    height: presentation.height,
    opacity: 1,
    content: {
      type: 'dataviz',
      assetId,
      params: {
        ...(presentation.params || {}),
        ...(params || {}),
      },
    },
  }
}

function normalizeLegacyOverlayItems(keyframe: StudioKeyframe): LegacyOverlayItem[] {
  const raw = keyframe.motionEffects?.overlay
  if (!Array.isArray(raw)) return []
  return raw.filter(
    (item): item is LegacyOverlayItem =>
      Boolean(item) && typeof item.assetId === 'string'
  )
}

function collectAppliedAssetIds(keyframe: StudioKeyframe): string[] {
  const assetIds: string[] = []

  if (keyframe.transitionKit?.assetId) {
    assetIds.push(keyframe.transitionKit.assetId)
  }

  if (keyframe.layers?.length) {
    for (const layer of keyframe.layers) {
      if (!layer.visible) continue

      if (layer.content.type === 'background' && layer.content.motionAssetId) {
        assetIds.push(layer.content.motionAssetId)
      }

      if (
        layer.content.type === 'dataviz' ||
        layer.content.type === 'effect' ||
        layer.content.type === 'overlay'
      ) {
        assetIds.push(layer.content.assetId)
      }

      if (layer.content.type === 'text' && layer.animation?.in?.assetId) {
        assetIds.push(layer.animation.in.assetId)
      }
    }
  } else {
    if (keyframe.motionEffects?.background?.assetId) assetIds.push(keyframe.motionEffects.background.assetId)
    if (keyframe.motionEffects?.textEffect?.assetId) assetIds.push(keyframe.motionEffects.textEffect.assetId)
    assetIds.push(...normalizeLegacyOverlayItems(keyframe).map((item) => item.assetId))
  }

  return Array.from(new Set(assetIds.filter(Boolean)))
}

export function getMotionAssetLabel(assetId: string): string {
  return ASSET_LABELS[assetId] || assetId
}

export function getKeyframeAppliedMotionLabels(keyframe: StudioKeyframe): string[] {
  return collectAppliedAssetIds(keyframe).map(getMotionAssetLabel)
}

export function countKeyframeMotionEffects(keyframe: StudioKeyframe): number {
  return getKeyframeAppliedMotionLabels(keyframe).length
}

export function hasDatavizApplied(keyframe: StudioKeyframe): boolean {
  return collectAppliedAssetIds(keyframe).some((assetId) => isDatavizAssetId(assetId))
}

function getKeyframeTextMotionId(keyframe: StudioKeyframe): string | undefined {
  if (keyframe.layers?.length) {
    const animatedTextLayer = keyframe.layers.find(
      (layer) => layer.visible && layer.content.type === 'text' && layer.animation?.in?.assetId
    )
    if (animatedTextLayer?.content.type === 'text') {
      return animatedTextLayer.animation?.in?.assetId
    }
  }
  return keyframe.motionEffects?.textEffect?.assetId
}

function getKeyframeBackgroundMotionId(keyframe: StudioKeyframe): string | undefined {
  if (keyframe.layers?.length) {
    for (const layer of keyframe.layers) {
      if (!layer.visible) continue
      if (layer.content.type === 'background' && layer.content.motionAssetId) return layer.content.motionAssetId
      if (
        (layer.content.type === 'effect' || layer.content.type === 'overlay') &&
        isBackgroundMotionAssetId(layer.content.assetId)
      ) {
        return layer.content.assetId
      }
    }
  }
  return keyframe.motionEffects?.background?.assetId
}

function mostCommonAssetId(values: Array<string | undefined>): string | undefined {
  const counts = new Map<string, number>()
  for (const value of values) {
    if (!value) continue
    counts.set(value, (counts.get(value) || 0) + 1)
  }
  const ranked = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])
  return ranked[0]?.[0]
}

function withSceneBaseline(style: VideoStyle, preset: StyleMotionPreset): StyleMotionPreset {
  return {
    ...STYLE_SCENE_BASELINE[style],
    ...preset,
  }
}

function chooseTextMotionId(params: {
  style: VideoStyle
  role: NarrativeRole
  text: string
  index: number
  variantIndex: number
  datavizDominant?: boolean
}): string {
  const text = params.text.trim()
  const candidates = [...STYLE_TEXT_MOTION_OPTIONS[params.style][params.role]]

  // 证据帧或带 dataviz 的帧优先更克制的文字动效，避免与图表抢主焦点
  if (params.datavizDominant) {
    if (candidates.includes('MT-006-WORD-FADE-IN')) return 'MT-006-WORD-FADE-IN'
    if (candidates.includes('MT-005-TEXT-TYPEWRITER')) return 'MT-005-TEXT-TYPEWRITER'
  }

  // 很短的结论/爆点文字，优先更有力量感的标题动效
  if (text.length <= 10) {
    const punchy = candidates.find((assetId) =>
      assetId === 'MT-010-KINETIC-TITLE' ||
      assetId === 'MT-001-TITLE-CHAR-BOUNCE' ||
      assetId === 'MT-008-TEXT-ZOOM-PUNCH'
    )
    if (punchy) return punchy
  }

  // 长句/说明性文案，优先更稳定的打字机或逐词淡入
  if (text.length >= 22) {
    const calmer = candidates.find((assetId) =>
      assetId === 'MT-005-TEXT-TYPEWRITER' ||
      assetId === 'MT-006-WORD-FADE-IN' ||
      assetId === 'MT-002-TITLE-WIPE-SLIDE'
    )
    if (calmer) return calmer
  }

  const offset = (params.variantIndex + params.index) % candidates.length
  return candidates[offset]
}

function resolveNextPresetVariant(project: StudioProject): StyleMotionPreset {
  const variants = STYLE_MOTION_PRESET_VARIANTS[project.style].map((variant) => withSceneBaseline(project.style, variant))
  return variants[resolveNextPresetVariantIndex(project)]
}

export function resolveNextPresetVariantIndex(project: StudioProject): number {
  const variants = STYLE_MOTION_PRESET_VARIANTS[project.style].map((variant) => withSceneBaseline(project.style, variant))
  const fingerprint = {
    introId: project.sceneKits?.intro?.assetId,
    outroId: project.sceneKits?.outro?.assetId,
    transitionId: mostCommonAssetId(project.keyframes.map((keyframe) => keyframe.transitionKit?.assetId)),
    backgroundId: mostCommonAssetId(project.keyframes.map(getKeyframeBackgroundMotionId)),
    textId: mostCommonAssetId(project.keyframes.map(getKeyframeTextMotionId)),
  }

  let bestIndex = -1
  let bestScore = -1

  variants.forEach((variant, index) => {
    let score = 0
    if ((variant.introId || undefined) === (fingerprint.introId || undefined)) score += 2
    if ((variant.outroId || undefined) === (fingerprint.outroId || undefined)) score += 2
    if ((variant.transitionId || undefined) === (fingerprint.transitionId || undefined)) score += 2
    if ((variant.backgroundId || undefined) === (fingerprint.backgroundId || undefined)) score += 1
    if (variant.textId === fingerprint.textId) score += 2

    if (score > bestScore) {
      bestScore = score
      bestIndex = index
    }
  })

  if (bestIndex < 0) return 0
  return (bestIndex + 1) % variants.length
}

export function getPrimaryMotionLayerId(keyframe: StudioKeyframe): string | null {
  if (!keyframe.layers?.length) return null

  const candidates = [...keyframe.layers]
    .filter((layer) => layer.visible)
    .sort((a, b) => b.order - a.order)

  const dataviz = candidates.find((layer) => layer.content.type === 'dataviz')
  if (dataviz) return dataviz.id

  const text = candidates.find((layer) => layer.content.type === 'text' && layer.animation?.in?.assetId)
  if (text) return text.id

  const effect = candidates.find(
    (layer) =>
      layer.content.type === 'effect' ||
      layer.content.type === 'overlay' ||
      (layer.content.type === 'background' && Boolean(layer.content.motionAssetId))
  )
  if (effect) return effect.id

  return candidates[0]?.id || null
}

export function getKeyframeRecommendedMotionLabels(params: {
  keyframe: StudioKeyframe
  style: VideoStyle
  index: number
  total: number
  variantIndex?: number
}): string[] {
  const { keyframe, style, index, total, variantIndex = 0 } = params
  const preset = withSceneBaseline(style, STYLE_MOTION_PRESET_VARIANTS[style][0])
  const role = inferNarrativeRole(keyframe, index, total)
  const suggestion = suggestDataviz(keyframe, role)
  const labels: string[] = []
  const textMotionId = chooseTextMotionId({
    style,
    role,
    text: keyframe.text,
    index,
    variantIndex,
    datavizDominant: Boolean(suggestion),
  })

  if (hasText(keyframe.text)) {
    labels.push(getMotionAssetLabel(textMotionId))
  }

  if (suggestion) {
    labels.push(getMotionAssetLabel(suggestion.assetId))
  } else if (preset.backgroundId) {
    labels.push(getMotionAssetLabel(preset.backgroundId))
  }

  if (index > 0 && preset.transitionId) {
    labels.push(getMotionAssetLabel(preset.transitionId))
  }

  return Array.from(new Set(labels)).slice(0, 3)
}

export function getKeyframeVisualWeight(params: {
  keyframe: StudioKeyframe
  style: VideoStyle
  index?: number
  total?: number
}): KeyframeVisualWeight {
  const role = inferNarrativeRole(params.keyframe, params.index ?? params.keyframe.order ?? 0, params.total)
  const datavizDominant = hasDatavizApplied(params.keyframe)

  const baseByStyle: Record<VideoStyle, Omit<KeyframeVisualWeight, 'role' | 'datavizDominant'>> = {
    cinematic: {
      headlineScale: 1.08,
      eyebrowScale: 1.04,
      chipLimit: 3,
      footerOpacity: 0.82,
      backplateOpacity: 0.7,
      layerTextScale: 1.1,
      textBackplate: true,
    },
    minimal: {
      headlineScale: 1,
      eyebrowScale: 1,
      chipLimit: 2,
      footerOpacity: 0.7,
      backplateOpacity: 0.48,
      layerTextScale: 1.04,
      textBackplate: true,
    },
    energetic: {
      headlineScale: 1.14,
      eyebrowScale: 1.06,
      chipLimit: 3,
      footerOpacity: 0.84,
      backplateOpacity: 0.76,
      layerTextScale: 1.14,
      textBackplate: true,
    },
    documentary: {
      headlineScale: 1.06,
      eyebrowScale: 1.02,
      chipLimit: 2,
      footerOpacity: 0.88,
      backplateOpacity: 0.66,
      layerTextScale: 1.08,
      textBackplate: true,
    },
  }

  const roleBoost: Record<NarrativeRole, Partial<Omit<KeyframeVisualWeight, 'role' | 'datavizDominant'>>> = {
    hook: { headlineScale: 1.18, chipLimit: 2, backplateOpacity: 0.78, layerTextScale: 1.16 },
    fact: { headlineScale: 1.08, chipLimit: 3, backplateOpacity: 0.62, layerTextScale: 1.08 },
    evidence: { headlineScale: datavizDominant ? 0.94 : 1.02, chipLimit: 2, backplateOpacity: 0.6, layerTextScale: 0.96 },
    impact: { headlineScale: 1.1, chipLimit: 2, backplateOpacity: 0.7, layerTextScale: 1.1 },
    action: { headlineScale: 1.16, chipLimit: 2, backplateOpacity: 0.74, layerTextScale: 1.14 },
  }

  const base = baseByStyle[params.style]
  const boost = roleBoost[role]

  return {
    role,
    datavizDominant,
    headlineScale: Number(((boost.headlineScale ?? 1) * base.headlineScale).toFixed(2)),
    eyebrowScale: base.eyebrowScale,
    chipLimit: boost.chipLimit ?? base.chipLimit,
    footerOpacity: base.footerOpacity,
    backplateOpacity: boost.backplateOpacity ?? base.backplateOpacity,
    layerTextScale: Number(((boost.layerTextScale ?? 1) * base.layerTextScale).toFixed(2)),
    textBackplate: base.textBackplate,
  }
}

function syncLayersWithPreset(params: {
  keyframe: StudioKeyframe
  preset: StyleMotionPreset
  dataviz?: DatavizSuggestion
  textMotionId: string
}): StudioLayer[] | undefined {
  const { keyframe, preset, dataviz, textMotionId } = params
  if (!keyframe.layers?.length) return keyframe.layers
  const datavizPresentation = dataviz ? getDatavizPresentation(dataviz.assetId) : null

  const sortedLayers = keyframe.layers.map(cloneLayer).sort((a, b) => a.order - b.order)
  const presetBackgroundLayer = sortedLayers.find((layer) => layer.name === PRESET_BACKGROUND_LAYER_NAME)
  const presetDatavizLayer = sortedLayers.find((layer) => layer.name === PRESET_DATAVIZ_LAYER_NAME)
  const baseLayers = sortedLayers
    .filter((layer) => layer.name !== PRESET_BACKGROUND_LAYER_NAME && layer.name !== PRESET_DATAVIZ_LAYER_NAME)
    .map((layer) => {
      if (layer.content.type === 'background') {
        return {
          ...layer,
          content: {
            ...layer.content,
            motionAssetId: undefined,
          },
        }
      }
      return layer
    })

  const primaryTextLayerId = baseLayers.find(
    (layer) => layer.content.type === 'text' && hasText(layer.content.text)
  )?.id

  const nextLayers = baseLayers.map((layer) => {
    if (layer.id !== primaryTextLayerId || layer.content.type !== 'text') return layer

    const nextAnimation = {
      ...(layer.animation || {}),
      in: hasText(layer.content.text) ? { assetId: textMotionId } : undefined,
    }

    if (!nextAnimation.in && !nextAnimation.hold && !nextAnimation.out) {
      return {
        ...layer,
        animation: undefined,
      }
    }

    return {
      ...layer,
      animation: nextAnimation,
    }
  })

  const hasMediaBase = nextLayers.some(
    (layer) => layer.content.type === 'image' || layer.content.type === 'video'
  )
  const shouldShowBackground = Boolean(preset.backgroundId) && !dataviz

  if (shouldShowBackground && preset.backgroundId) {
    const backgroundLayerIndex = nextLayers.findIndex((layer) => layer.content.type === 'background')
    if (backgroundLayerIndex >= 0 && !hasMediaBase) {
      const backgroundLayer = nextLayers[backgroundLayerIndex]
      if (backgroundLayer.content.type === 'background') {
        nextLayers[backgroundLayerIndex] = {
          ...backgroundLayer,
          content: {
            ...backgroundLayer.content,
            motionAssetId: preset.backgroundId,
          },
        }
      }
    } else {
      const effectLayer = presetBackgroundLayer
        ? {
            ...cloneLayer(presetBackgroundLayer),
            name: PRESET_BACKGROUND_LAYER_NAME,
            type: 'effect' as const,
            x: 0,
            y: 0,
            width: 100,
            height: 100,
            opacity: 1,
            content: {
              type: 'effect' as const,
              assetId: preset.backgroundId,
            },
          }
        : createPresetBackgroundLayer(preset.backgroundId)

      const firstTextIndex = nextLayers.findIndex((layer) => layer.id === primaryTextLayerId)
      const insertAt = firstTextIndex >= 0 ? firstTextIndex : nextLayers.length
      nextLayers.splice(insertAt, 0, effectLayer)
    }
  }

  if (dataviz) {
    const datavizLayer = presetDatavizLayer
      ? {
          ...cloneLayer(presetDatavizLayer),
          name: PRESET_DATAVIZ_LAYER_NAME,
          type: 'dataviz' as const,
          x: datavizPresentation?.x ?? 8,
          y: datavizPresentation?.y ?? 14,
          width: datavizPresentation?.width ?? 84,
          height: datavizPresentation?.height ?? 54,
          opacity: 1,
          content: {
            type: 'dataviz' as const,
            assetId: dataviz.assetId,
            params: {
              ...(datavizPresentation?.params || {}),
              ...(dataviz.params || {}),
            },
          },
        }
      : createPresetDatavizLayer(dataviz.assetId, dataviz.params)

    const firstTextIndex = nextLayers.findIndex((layer) => layer.id === primaryTextLayerId)
    const insertAt = firstTextIndex >= 0 ? firstTextIndex : nextLayers.length
    nextLayers.splice(insertAt, 0, datavizLayer)
  }

  return normalizeLayerOrders(nextLayers)
}

function applyLegacyMotionEffects(params: {
  keyframe: StudioKeyframe
  preset: StyleMotionPreset
  dataviz?: DatavizSuggestion
  textMotionId: string
}): StudioKeyframe {
  const { keyframe, preset, dataviz, textMotionId } = params
  const preservedOverlays = normalizeLegacyOverlayItems(keyframe).filter((item) => !isDatavizAssetId(item.assetId))
  const datavizPresentation = dataviz ? getDatavizPresentation(dataviz.assetId) : null
  const overlay = dataviz
    ? [
        ...preservedOverlays,
        {
          assetId: dataviz.assetId,
          params: {
            ...(datavizPresentation?.params || {}),
            ...(dataviz.params || {}),
            x: datavizPresentation?.x,
            y: datavizPresentation?.y,
            width: datavizPresentation?.width,
            height: datavizPresentation?.height,
          },
        },
      ]
    : preservedOverlays.length > 0
    ? preservedOverlays
    : undefined

  const motionEffects =
    preset.backgroundId || hasText(keyframe.text) || overlay
      ? {
          background: preset.backgroundId && !dataviz ? { assetId: preset.backgroundId } : undefined,
          textEffect: hasText(keyframe.text) ? { assetId: textMotionId } : undefined,
          overlay,
        }
      : undefined

  return {
    ...keyframe,
    motionEffects,
  }
}

function buildTransitions(keyframes: StudioKeyframe[]): StudioTransitionEffect[] {
  return keyframes.slice(1).map((frame, index) => ({
    id: `tr-${keyframes[index].id}-${frame.id}`,
    fromKeyframeId: keyframes[index].id,
    toKeyframeId: frame.id,
    type: 'none',
    durationFrames: 0,
    trackId: 'fx',
  }))
}

export function getStyleMotionPresetLabel(style: VideoStyle): string {
  return STYLE_LABELS[style]
}

export function applyStyleMotionPreset(project: StudioProject): Pick<StudioProject, 'sceneKits' | 'keyframes' | 'transitions'> {
  const variantIndex = resolveNextPresetVariantIndex(project)
  const preset = resolveNextPresetVariant(project)
  const datavizFrames = pickDatavizFrames(project.keyframes)
  const transitionTargets = pickTransitionTargets({
    keyframes: project.keyframes,
    style: project.style,
    datavizFrames,
  })
  const datavizByIndex = new Map(datavizFrames.map((item) => [item.index, item.suggestion]))

  const keyframes = project.keyframes.map((keyframe, index) => {
    const dataviz = datavizByIndex.get(index)
    const role = inferNarrativeRole(keyframe, index, project.keyframes.length)
    const textMotionId = chooseTextMotionId({
      style: project.style,
      role,
      text: keyframe.text,
      index,
      variantIndex,
      datavizDominant: Boolean(dataviz),
    })
    const nextKeyframe = applyLegacyMotionEffects({
      keyframe: {
        ...keyframe,
        transition: 'none',
        transitionKit: transitionTargets.has(index) && preset.transitionId ? { assetId: preset.transitionId } : undefined,
      },
      preset,
      dataviz,
      textMotionId,
    })

    return {
      ...nextKeyframe,
      layers: syncLayersWithPreset({
        keyframe: nextKeyframe,
        preset,
        dataviz,
        textMotionId,
      }),
    }
  })

  const sceneKits: SceneKits = {}
  if (preset.introId) sceneKits.intro = { assetId: preset.introId }
  if (preset.outroId) sceneKits.outro = { assetId: preset.outroId }

  return {
    sceneKits: sceneKits.intro || sceneKits.outro ? sceneKits : undefined,
    keyframes,
    transitions: buildTransitions(keyframes),
  }
}
