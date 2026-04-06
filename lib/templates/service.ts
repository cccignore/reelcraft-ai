import { randomUUID } from 'crypto'
import { getSqliteDb } from '@/lib/db/sqlite'

export interface TemplateRecord {
  id: string
  ownerUserId: string
  name: string
  category?: string
  scenarioType?: string
  status: 'draft' | 'published' | 'archived'
  latestVersion: number
  parentTemplateId?: string
  createdAt: string
  updatedAt: string
}

export interface TemplateVersionRecord {
  id: string
  templateId: string
  version: number
  schema: Record<string, unknown>
  promptRules: Record<string, unknown>
  frameRules: Record<string, unknown>
  createdAt: string
}

export interface TemplateWithVersion {
  template: TemplateRecord
  version: TemplateVersionRecord
}

function parseJsonObject(value: unknown): Record<string, unknown> {
  if (typeof value !== 'string' || !value.trim()) return {}
  try {
    const parsed = JSON.parse(value)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
    return {}
  } catch {
    return {}
  }
}

function toTemplateRecord(row: any): TemplateRecord {
  return {
    id: row.id,
    ownerUserId: row.owner_user_id,
    name: row.name,
    category: row.category || undefined,
    scenarioType: row.scenario_type || undefined,
    status: row.status,
    latestVersion: Number(row.latest_version || 1),
    parentTemplateId: row.parent_template_id || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function toTemplateVersionRecord(row: any): TemplateVersionRecord {
  return {
    id: row.id,
    templateId: row.template_id,
    version: Number(row.version || 1),
    schema: parseJsonObject(row.schema_json),
    promptRules: parseJsonObject(row.prompt_rules_json),
    frameRules: parseJsonObject(row.frame_rules_json),
    createdAt: row.created_at,
  }
}

export async function createTemplate(input: {
  ownerUserId: string
  name: string
  category?: string
  scenarioType?: string
  schema?: Record<string, unknown>
  promptRules?: Record<string, unknown>
  frameRules?: Record<string, unknown>
}): Promise<{ template: TemplateRecord; version: TemplateVersionRecord }> {
  const db = await getSqliteDb()
  const now = new Date().toISOString()
  const template: TemplateRecord = {
    id: randomUUID(),
    ownerUserId: input.ownerUserId,
    name: input.name,
    category: input.category,
    scenarioType: input.scenarioType,
    status: 'draft',
    latestVersion: 1,
    createdAt: now,
    updatedAt: now,
  }

  const version: TemplateVersionRecord = {
    id: randomUUID(),
    templateId: template.id,
    version: 1,
    schema: input.schema || {},
    promptRules: input.promptRules || {},
    frameRules: input.frameRules || {},
    createdAt: now,
  }

  await db.run(
    `INSERT INTO templates (
      id, owner_user_id, name, category, scenario_type, status, latest_version, parent_template_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    template.id,
    template.ownerUserId,
    template.name,
    template.category || null,
    template.scenarioType || null,
    template.status,
    template.latestVersion,
    template.parentTemplateId || null,
    template.createdAt,
    template.updatedAt
  )

  await db.run(
    `INSERT INTO template_versions (
      id, template_id, version, schema_json, prompt_rules_json, frame_rules_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    version.id,
    version.templateId,
    version.version,
    JSON.stringify(version.schema),
    JSON.stringify(version.promptRules),
    JSON.stringify(version.frameRules),
    version.createdAt
  )

  return { template, version }
}

export async function listTemplates(userId: string): Promise<TemplateRecord[]> {
  const db = await getSqliteDb()
  const rows = await db.all<any[]>(
    `SELECT * FROM templates WHERE owner_user_id = ? OR status = 'published' ORDER BY updated_at DESC`,
    userId
  )
  return rows.map(toTemplateRecord)
}

export async function getTemplateLatestVersionForUser(input: {
  templateId: string
  userId: string
}): Promise<TemplateWithVersion | null> {
  const db = await getSqliteDb()
  const templateRow = await db.get<any>(
    `SELECT * FROM templates WHERE id = ? AND (owner_user_id = ? OR status = 'published')`,
    input.templateId,
    input.userId
  )
  if (!templateRow) return null

  const versionRow = await db.get<any>(
    `SELECT * FROM template_versions WHERE template_id = ? ORDER BY version DESC LIMIT 1`,
    input.templateId
  )
  if (!versionRow) return null

  return {
    template: toTemplateRecord(templateRow),
    version: toTemplateVersionRecord(versionRow),
  }
}

export async function publishTemplate(templateId: string, userId: string): Promise<void> {
  const db = await getSqliteDb()
  await db.run(
    `UPDATE templates SET status = 'published', updated_at = ? WHERE id = ? AND owner_user_id = ?`,
    new Date().toISOString(),
    templateId,
    userId
  )
}

export async function createTemplateShare(templateId: string): Promise<{ shareToken: string }> {
  const db = await getSqliteDb()
  const shareToken = randomUUID().replace(/-/g, '')
  await db.run(
    `INSERT INTO template_shares (id, template_id, share_token, status, created_at) VALUES (?, ?, ?, ?, ?)`,
    randomUUID(),
    templateId,
    shareToken,
    'active',
    new Date().toISOString()
  )
  return { shareToken }
}

export async function cloneTemplate(input: {
  templateId: string
  userId: string
  name?: string
}): Promise<TemplateRecord> {
  const db = await getSqliteDb()
  const source = await db.get<any>(
    `SELECT * FROM templates WHERE id = ? AND (owner_user_id = ? OR status = 'published')`,
    input.templateId,
    input.userId
  )
  if (!source) throw new Error('模板不存在或无权限克隆')

  const version = await db.get<any>(
    `SELECT * FROM template_versions WHERE template_id = ? ORDER BY version DESC LIMIT 1`,
    input.templateId
  )

  const now = new Date().toISOString()
  const cloned: TemplateRecord = {
    id: randomUUID(),
    ownerUserId: input.userId,
    name: input.name || `${source.name} (副本)`,
    category: source.category || undefined,
    scenarioType: source.scenario_type || undefined,
    status: 'draft',
    latestVersion: 1,
    parentTemplateId: source.id,
    createdAt: now,
    updatedAt: now,
  }

  await db.run(
    `INSERT INTO templates (
      id, owner_user_id, name, category, scenario_type, status, latest_version, parent_template_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    cloned.id,
    cloned.ownerUserId,
    cloned.name,
    cloned.category || null,
    cloned.scenarioType || null,
    cloned.status,
    cloned.latestVersion,
    cloned.parentTemplateId || null,
    cloned.createdAt,
    cloned.updatedAt
  )

  await db.run(
    `INSERT INTO template_versions (id, template_id, version, schema_json, prompt_rules_json, frame_rules_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    randomUUID(),
    cloned.id,
    1,
    version?.schema_json || '{}',
    version?.prompt_rules_json || '{}',
    version?.frame_rules_json || '{}',
    now
  )

  return cloned
}
