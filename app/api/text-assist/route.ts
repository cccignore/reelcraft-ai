import { NextRequest, NextResponse } from 'next/server'
import { createAIClient } from '@/lib/ai-provider'
import { getCurrentUserFromRequest } from '@/lib/auth/request'

export const runtime = 'nodejs'

type AssistType = 'rewrite' | 'expand'

function buildPrompt(type: AssistType, text: string) {
  if (type === 'rewrite') {
    return `
你是“文生视频输入优化器”。你的目标不是写散文，而是产出“可直接拆分成分镜”的文案。

任务：在不改变核心意思的前提下，重写下方文案，使其更适合后续自动分镜与视频生成。

硬性要求：
1) 保留原始主题、角色、事件，不得改名、替换身份或新增关键设定。
2) 长度控制在原文约 0.8-1.2 倍。
3) 使用 2-4 句短句；每句只表达一个主要画面（主体+动作+场景/状态）。
4) 多用可视化信息（时间、地点、动作、表情、氛围），少用抽象抒情和空话。
5) 语言口语化、自然、简洁，不堆砌形容词。

输出要求：
- 仅输出中文正文，不加标题、解释、括号备注、序号。

原文案：
${text}
`.trim()
  }

  return `
你是“文生视频输入优化器”。你的目标不是文学扩写，而是增强“镜头可拍性”和“分镜可拆分度”。

任务：基于下方文案做扩写，使其更适合自动分镜与视频生成。

硬性要求：
1) 保留原始主题、角色、事件，不得改名、替换身份或新增关键设定。
2) 长度控制在原文约 1.3-1.6 倍；总长度尽量不超过 220 字。
3) 输出 3-6 句短句；每句聚焦一个画面，便于一镜一拆。
4) 每句尽量包含可视元素：场景/主体动作/情绪或氛围（至少两类）。
5) 避免小说化铺陈、心理独白、重复描述和空泛形容。

输出要求：
- 仅输出中文正文，不加标题、解释、括号备注、序号。

原文案：
${text}
`.trim()
}

function extractText(response: any) {
  if (typeof response?.text === 'string' && response.text.trim()) {
    return response.text.trim()
  }
  const parts = response?.candidates?.[0]?.content?.parts || []
  return parts
    .map((part: any) => (typeof part?.text === 'string' ? part.text : ''))
    .join('\n')
    .trim()
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUserFromRequest(request)
    if (!currentUser) {
      return NextResponse.json({ error: '未登录或会话已过期' }, { status: 401 })
    }

    const body = await request.json()
    const type = body?.type as AssistType
    const text = typeof body?.text === 'string' ? body.text.trim() : ''

    if (!type || !['rewrite', 'expand'].includes(type)) {
      return NextResponse.json({ error: 'type 必须是 rewrite 或 expand' }, { status: 400 })
    }
    if (!text) {
      return NextResponse.json({ error: 'text 不能为空' }, { status: 400 })
    }

    const ai = createAIClient()
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: buildPrompt(type, text),
    })

    const result = extractText(response)
    if (!result) {
      return NextResponse.json({ error: 'AI 未返回有效文本' }, { status: 502 })
    }

    return NextResponse.json({ success: true, text: result })
  } catch (error: any) {
    console.error('[text-assist] ❌ 请求失败 ──────────────────────')
    console.error('[text-assist] message :', error?.message)
    console.error('[text-assist] status  :', error?.status ?? error?.statusCode)
    console.error('[text-assist] code    :', error?.code ?? error?.errorDetails?.[0]?.reason)
    console.error('[text-assist] stack   :', error?.stack)
    console.error('[text-assist] full    :', JSON.stringify(error, null, 2))
    console.error('[text-assist] ────────────────────────────────────')
    return NextResponse.json(
      { error: '文案处理失败', details: error?.message || '未知错误' },
      { status: 500 }
    )
  }
}
