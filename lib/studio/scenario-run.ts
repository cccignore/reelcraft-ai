import { randomUUID } from 'crypto'
import { getSqliteDb } from '@/lib/db/sqlite'

export interface ScenarioRunRecord {
  id: string
  userId: string
  projectId?: string
  scenarioType: string
  topic: string
  searchQuery?: string
  provider?: string
  templateId?: string
  templateVersionId?: string
  status: 'running' | 'completed' | 'failed'
  errorMessage?: string
  metadata?: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

export async function createScenarioRun(input: {
  userId: string
  scenarioType: string
  topic: string
  searchQuery?: string
  provider?: string
  templateId?: string
  templateVersionId?: string
  metadata?: Record<string, unknown>
}): Promise<ScenarioRunRecord> {
  const db = await getSqliteDb()
  const now = new Date().toISOString()
  const run: ScenarioRunRecord = {
    id: randomUUID(),
    userId: input.userId,
    scenarioType: input.scenarioType,
    topic: input.topic,
    searchQuery: input.searchQuery,
    provider: input.provider,
    templateId: input.templateId,
    templateVersionId: input.templateVersionId,
    status: 'running',
    metadata: input.metadata,
    createdAt: now,
    updatedAt: now,
  }

  await db.run(
    `INSERT INTO scenario_runs (
      id, user_id, scenario_type, topic, search_query, provider, template_id, template_version_id,
      status, metadata_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    run.id,
    run.userId,
    run.scenarioType,
    run.topic,
    run.searchQuery || null,
    run.provider || null,
    run.templateId || null,
    run.templateVersionId || null,
    run.status,
    JSON.stringify(run.metadata ?? null),
    run.createdAt,
    run.updatedAt
  )

  return run
}

export async function finalizeScenarioRun(input: {
  runId: string
  status: 'completed' | 'failed'
  projectId?: string
  errorMessage?: string
  metadata?: Record<string, unknown>
}): Promise<void> {
  const db = await getSqliteDb()
  const now = new Date().toISOString()
  await db.run(
    `UPDATE scenario_runs
     SET status = ?, project_id = COALESCE(?, project_id), error_message = ?, metadata_json = ?, updated_at = ?
     WHERE id = ?`,
    input.status,
    input.projectId || null,
    input.errorMessage || null,
    JSON.stringify(input.metadata ?? null),
    now,
    input.runId
  )
}
