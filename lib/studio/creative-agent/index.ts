import { createAIClient } from '@/lib/ai-provider'
import { estimateCostUsd } from '@/lib/auto-video/cost'
import { recordStudioUsage } from '@/lib/studio/usage'
import type { Part, FunctionCall, GenerateContentResponse } from '@google/genai'
import { TOOL_DECLARATIONS } from './tools'
import { executeToolCall } from './tool-handlers'
import { buildSystemPrompt, buildInitialMessage } from './prompts'
import type { CreativeAgentParams, CreativeAgentEvent } from './types'

const MAX_AGENT_TURNS = 20
const MODEL = 'gemini-2.5-flash'

function extractFunctionCalls(response: GenerateContentResponse): FunctionCall[] {
  return response.functionCalls ?? []
}

function hasFunctionCalls(response: GenerateContentResponse): boolean {
  const calls = response.functionCalls
  return Array.isArray(calls) && calls.length > 0
}

function extractUsageMeta(response: GenerateContentResponse): { inputTokens: number; outputTokens: number } {
  const usage = (response as any)?.usageMetadata
  if (!usage) return { inputTokens: 0, outputTokens: 0 }
  return {
    inputTokens: Number(usage.promptTokenCount || 0) + Number(usage.cachedContentTokenCount || 0),
    outputTokens: Number(usage.candidatesTokenCount || 0),
  }
}

export async function runCreativeAgent(params: CreativeAgentParams): Promise<void> {
  const { topic, onEvent, userId, projectId } = params

  let totalInputTokens = 0
  let totalOutputTokens = 0
  let totalCostUsd = 0

  try {
    const ai = createAIClient()

    // 资讯/纪录片类风格要求事实准确，降低温度减少幻觉；创意类保持高发散性
    const FACTUAL_STYLES = ['news', 'documentary', 'report', 'finance']
    const temperature = FACTUAL_STYLES.includes(params.style ?? '') ? 0.4 : 0.9

    const chat = ai.chats.create({
      model: MODEL,
      config: {
        systemInstruction: buildSystemPrompt(params),
        tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
        temperature,
        maxOutputTokens: 4096,
      },
    })

    const initialMessage = buildInitialMessage(params)

    onEvent({
      type: 'agent_activity',
      data: { phase: 'research', message: '正在分析主题…' },
    })

    let response = await chat.sendMessage({ message: initialMessage })
    let usage = extractUsageMeta(response)
    totalInputTokens += usage.inputTokens
    totalOutputTokens += usage.outputTokens

    let turnCount = 0

    while (hasFunctionCalls(response) && turnCount < MAX_AGENT_TURNS) {
      turnCount++
      const functionCalls = extractFunctionCalls(response)

      const functionResponseParts: Part[] = []

      for (const call of functionCalls) {
        if (!call.name) continue

        const result = await executeToolCall(
          { name: call.name, args: (call.args || {}) as Record<string, unknown> },
          params
        )

        functionResponseParts.push({
          functionResponse: {
            id: call.id || undefined,
            name: call.name,
            response: result.response,
          },
        })
      }

      response = await chat.sendMessage({ message: functionResponseParts })
      usage = extractUsageMeta(response)
      totalInputTokens += usage.inputTokens
      totalOutputTokens += usage.outputTokens
    }

    if (response.text) {
      console.log('[creative-agent] Agent 最终文本:', response.text.slice(0, 200))
    }

    totalCostUsd = Number(
      estimateCostUsd({ model: MODEL, inputTokens: totalInputTokens, outputTokens: totalOutputTokens }).toFixed(8)
    )

    if (userId && projectId) {
      const usageResult = await recordStudioUsage({
        userId,
        projectId,
        operation: 'creative_agent',
        model: MODEL,
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        costUsd: totalCostUsd,
      })

      onEvent({
        type: 'usage',
        data: {
          inputTokens: totalInputTokens,
          outputTokens: totalOutputTokens,
          costUsd: totalCostUsd,
          deltaCostUsd: totalCostUsd,
          totalCostUsd: usageResult?.projectTotalCostUsd,
        },
      })
    }

    onEvent({ type: 'done', data: {} })
  } catch (error: any) {
    console.error('[creative-agent] Agent 执行失败:', error)
    onEvent({
      type: 'error',
      data: { message: error?.message || '视频创作 Agent 执行失败' },
    })
  }
}
