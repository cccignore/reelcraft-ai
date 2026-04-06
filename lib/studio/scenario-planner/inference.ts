import { createAIClient } from '@/lib/ai-provider'

export type ScenarioInference = {
  scenarioType: 'ai-news-roundup' | 'industry-news-brief' | 'product-review' | 'source-backed-brief'
  searchQuery: string
  timeWindow: '24h' | '7d' | '30d'
  reason: string
}

function fallback(topic: string, description?: string): ScenarioInference {
  const lower = `${topic} ${description || ''}`.toLowerCase()
  if (lower.includes('review') || lower.includes('测评') || lower.includes('对比')) {
    return {
      scenarioType: 'product-review',
      searchQuery: topic,
      timeWindow: '30d',
      reason: '检测到测评语义，使用产品测评场景与近30天窗口。',
    }
  }
  if (lower.includes('news') || lower.includes('资讯') || lower.includes('发布') || lower.includes('announcement')) {
    return {
      scenarioType: 'ai-news-roundup',
      searchQuery: `${topic} 最新 发布 宣布 融资 收购 更新 -汇总 -大全 -导航`,
      timeWindow: '7d',
      reason: '检测到资讯语义，使用资讯速览场景与近7天窗口。',
    }
  }
  return {
    scenarioType: 'source-backed-brief',
    searchQuery: `${topic} 事实 进展 发布`,
    timeWindow: '7d',
    reason: '默认来源驱动解读场景。',
  }
}

export async function inferScenarioFromTopic(params: {
  topic: string
  description?: string
}): Promise<ScenarioInference> {
  const base = fallback(params.topic, params.description)

  try {
    const ai = createAIClient()
    const prompt = `You are a scenario planner for source-grounded short videos.
Given topic and optional description, infer scenarioType, searchQuery, and timeWindow.

Allowed scenarioType: ai-news-roundup | industry-news-brief | product-review | source-backed-brief
Allowed timeWindow: 24h | 7d | 30d

Topic: ${params.topic}
Description: ${params.description || ''}

Return strict JSON only:
{"scenarioType":"...","searchQuery":"...","timeWindow":"...","reason":"..."}`

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { temperature: 0.2, maxOutputTokens: 300 },
    })

    const text = response.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || ''
    const jsonBlock = (text.match(/\{[\s\S]*\}/) || [])[0]
    if (!jsonBlock) return base
    const parsed = JSON.parse(jsonBlock) as Partial<ScenarioInference>

    const scenarioType =
      parsed.scenarioType === 'ai-news-roundup' ||
      parsed.scenarioType === 'industry-news-brief' ||
      parsed.scenarioType === 'product-review' ||
      parsed.scenarioType === 'source-backed-brief'
        ? parsed.scenarioType
        : base.scenarioType

    const timeWindow =
      parsed.timeWindow === '24h' || parsed.timeWindow === '7d' || parsed.timeWindow === '30d'
        ? parsed.timeWindow
        : base.timeWindow

    return {
      scenarioType,
      searchQuery: (parsed.searchQuery || params.topic).trim() || params.topic,
      timeWindow,
      reason: (parsed.reason || base.reason).trim(),
    }
  } catch {
    return base
  }
}
