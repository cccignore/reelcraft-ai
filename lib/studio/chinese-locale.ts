/**
 * 中文内容本土化工具
 *
 * 解决问题：基于中文文章/主题生成的图片/视频默认呈现西方审美（欧美人物、西式建筑）
 * 策略：两层注入
 *   1. CHINESE_LOCALE_SCENE_GUIDANCE  → 注入 Gemini 提示词，让模型生成中国场景描述
 *   2. CHINESE_LOCALE_SUFFIX           → 追加到最终 imagePrompt，作为兜底约束
 */

/** 检测内容是否为中文场景 */
export function detectChineseContent(params: {
  topic?: string
  sourceUrl?: string
  body?: string
}): boolean {
  // 微信公众号链接直接判定
  if (params.sourceUrl && /mp\.weixin\.qq\.com/i.test(params.sourceUrl)) return true
  const text = [params.topic, params.body].filter(Boolean).join(' ')
  if (!text) return false
  const chineseChars = (text.match(/[\u4e00-\u9fff]/g) || []).length
  return chineseChars / text.length > 0.2
}

/**
 * 追加到 imagePrompt 末尾的本土化风格约束（直接传给图像/视频模型）
 * 在最终生成前作为兜底，确保画面风格正确
 */
export const CHINESE_LOCALE_SUFFIX =
  'Subjects are Chinese people with East Asian facial features. ' +
  'Setting is mainland China — Chinese city streets, Chinese apartments, Chinese offices, ' +
  'Chinese rural landscapes, or Chinese public spaces with Chinese signage. ' +
  'Architecture, clothing, and props reflect authentic Chinese daily life. ' +
  'No Western or European faces. No English-only signage. No non-Chinese cultural elements.'

/**
 * 在 imagePrompt 末尾追加本土化约束（仅中文场景生效）
 */
export function withChineseLocale(prompt: string, isChineseContext: boolean): string {
  if (!isChineseContext || !prompt.trim()) return prompt
  return `${prompt.trim()} ${CHINESE_LOCALE_SUFFIX}`
}

/**
 * 注入到 Gemini 提示词中的场景描述指南
 * 让 Gemini 在生成 visualIntent / imagePrompt 时主动产出中国场景，而非被动兜底
 */
export const CHINESE_LOCALE_SCENE_GUIDANCE = `
视觉本土化要求（当前内容为中文，必须遵守）：
- 人物：中国人面孔（东亚面部特征），着中国日常或职业服装
- 场景：中国大陆真实环境，例如中国城市街道、中式室内空间、中国乡村、中国办公室、中国公共场所
- 细节：建筑风格、招牌文字、生活道具均体现真实中国日常生活
- 禁止：欧美人物面孔、西式建筑、英文标牌、非中国文化元素
`
