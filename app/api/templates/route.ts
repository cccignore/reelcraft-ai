import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import {
  createTemplate,
  createTemplateShare,
  listTemplates,
  publishTemplate,
} from '@/lib/templates/service'
import { readStudioProject } from '@/lib/studio/store'
import { buildStudioTemplateSchema } from '@/lib/templates/studio-template'
import { isTemplateLibraryV1Enabled } from '@/lib/feature-flags'
import { readJsonBody } from '@/lib/api/read-json-body'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })
  if (!isTemplateLibraryV1Enabled()) {
    return NextResponse.json({ error: 'templateLibraryV1 未启用' }, { status: 403 })
  }
  const templates = await listTemplates(user.id)
  return NextResponse.json({
    templates: templates.map((template) => ({
      ...template,
      isOwner: template.ownerUserId === user.id,
    })),
  })
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })
  if (!isTemplateLibraryV1Enabled()) {
    return NextResponse.json({ error: 'templateLibraryV1 未启用' }, { status: 403 })
  }

  const parsedBody = await readJsonBody(request)
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400 })
  }
  const body = parsedBody.data
  const action = typeof body?.action === 'string' ? body.action : 'create'

  if (action === 'create_from_project') {
    const projectId = typeof body?.projectId === 'string' ? body.projectId.trim() : ''
    if (!projectId) {
      return NextResponse.json({ error: 'projectId 不能为空' }, { status: 400 })
    }

    const project = await readStudioProject(projectId)
    if (!project) {
      return NextResponse.json({ error: '项目不存在' }, { status: 404 })
    }
    if (project.userId !== user.id) {
      return NextResponse.json({ error: '无权限访问该项目' }, { status: 403 })
    }

    const name =
      typeof body?.name === 'string' && body.name.trim()
        ? body.name.trim()
        : `${project.title || '未命名项目'} 模板`

    const created = await createTemplate({
      ownerUserId: user.id,
      name,
      category: typeof body?.category === 'string' ? body.category : project.scenarioContext?.scenarioType ? 'scenario' : 'general',
      scenarioType:
        typeof body?.scenarioType === 'string' && body.scenarioType.trim()
          ? body.scenarioType.trim()
          : project.scenarioContext?.scenarioType,
      schema: buildStudioTemplateSchema(project),
      promptRules: {
        noTextOverlay: true,
      },
      frameRules: {
        defaultDurationSeconds: 4,
      },
    })

    const shouldPublish = body?.publish === true
    if (shouldPublish) {
      await publishTemplate(created.template.id, user.id)
      created.template.status = 'published'
      created.template.updatedAt = new Date().toISOString()
    }

    return NextResponse.json(
      {
        template: created.template,
        version: created.version,
        fromProject: {
          projectId: project.id,
          projectTitle: project.title,
        },
      },
      { status: 201 }
    )
  }

  if (action === 'publish') {
    const templateId = typeof body?.templateId === 'string' ? body.templateId : ''
    if (!templateId) return NextResponse.json({ error: 'templateId 不能为空' }, { status: 400 })
    await publishTemplate(templateId, user.id)
    return NextResponse.json({ success: true })
  }

  if (action === 'share') {
    const templateId = typeof body?.templateId === 'string' ? body.templateId : ''
    if (!templateId) return NextResponse.json({ error: 'templateId 不能为空' }, { status: 400 })
    const share = await createTemplateShare(templateId)
    return NextResponse.json({ share })
  }

  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  if (!name) return NextResponse.json({ error: 'name 不能为空' }, { status: 400 })

  const result = await createTemplate({
    ownerUserId: user.id,
    name,
    category: typeof body?.category === 'string' ? body.category : undefined,
    scenarioType: typeof body?.scenarioType === 'string' ? body.scenarioType : undefined,
    schema:
      typeof body?.schema === 'object' && body.schema
        ? (body.schema as Record<string, unknown>)
        : undefined,
    promptRules:
      typeof body?.promptRules === 'object' && body.promptRules
        ? (body.promptRules as Record<string, unknown>)
        : undefined,
    frameRules:
      typeof body?.frameRules === 'object' && body.frameRules
        ? (body.frameRules as Record<string, unknown>)
        : undefined,
  })

  return NextResponse.json(result, { status: 201 })
}
