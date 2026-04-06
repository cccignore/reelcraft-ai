import { createHash, randomUUID } from 'crypto'
import { getSqliteDb } from '@/lib/db/sqlite'
import { patchStudioProject } from './store'

function nowISO() {
  return new Date().toISOString()
}

function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

function buildBillingKey(parts: string[]) {
  return createHash('sha1').update(parts.join('|')).digest('hex')
}

/**
 * 将 Studio AI 调用写入 SQLite usage_events 及 user_usage_daily
 * 供 ai-agent.ts（文案/图片）和 video-generator.ts（Veo 视频）共用
 */
export async function recordStudioUsage(params: {
  userId: string
  projectId: string
  operation: string
  model: string
  inputTokens: number
  outputTokens: number
  costUsd: number
}) {
  try {
    const db = await getSqliteDb()
    const billingKey = buildBillingKey([
      params.userId,
      params.projectId,
      params.operation,
      params.model,
      nowISO(),
      randomUUID(),
    ])
    const dateKey = todayKey()
    const createdAt = nowISO()
    const totalTokens = params.inputTokens + params.outputTokens

    const result = await db.run(
      `INSERT OR IGNORE INTO usage_events (
        billing_key, user_id, job_id, stage, operation, model, estimated,
        input_tokens, output_tokens, total_tokens, cost_usd, date_key, metadata_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      billingKey,
      params.userId,
      params.projectId,
      'studio',
      params.operation,
      params.model,
      0,
      params.inputTokens,
      params.outputTokens,
      totalTokens,
      params.costUsd,
      dateKey,
      JSON.stringify({ projectId: params.projectId }),
      createdAt
    )

    if (!result || Number((result as any).changes || 0) === 0) {
      return {
        deltaCostUsd: 0,
        projectTotalCostUsd: undefined as number | undefined,
      }
    }

    await db.run(
      `INSERT INTO user_usage_daily (
        user_id, date_key, input_tokens, output_tokens, total_tokens, total_cost_usd, event_count, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT(user_id, date_key) DO UPDATE SET
        input_tokens = input_tokens + excluded.input_tokens,
        output_tokens = output_tokens + excluded.output_tokens,
        total_tokens = total_tokens + excluded.total_tokens,
        total_cost_usd = total_cost_usd + excluded.total_cost_usd,
        event_count = event_count + 1,
        updated_at = excluded.updated_at`,
      params.userId,
      dateKey,
      params.inputTokens,
      params.outputTokens,
      totalTokens,
      params.costUsd,
      createdAt
    )

    // 同步累加到项目 JSON，下次打开项目时可直接读取历史成本
    const updatedProject = await patchStudioProject(params.projectId, (proj) => ({
      ...proj,
      totalCostUsd: Number(((proj.totalCostUsd ?? 0) + params.costUsd).toFixed(8)),
    }))

    return {
      deltaCostUsd: params.costUsd,
      projectTotalCostUsd: updatedProject?.totalCostUsd,
    }
  } catch (err) {
    console.error('[studio/usage] 成本记录失败:', err)
    return {
      deltaCostUsd: 0,
      projectTotalCostUsd: undefined as number | undefined,
    }
  }
}
