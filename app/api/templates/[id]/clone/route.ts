import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { cloneTemplate } from '@/lib/templates/service'
import { isTemplateLibraryV1Enabled } from '@/lib/feature-flags'
import { readJsonBody } from '@/lib/api/read-json-body'

export const runtime = 'nodejs'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })
  if (!isTemplateLibraryV1Enabled()) {
    return NextResponse.json({ error: 'templateLibraryV1 未启用' }, { status: 403 })
  }

  const { id } = await params
  const parsedBody = await readJsonBody(request)
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400 })
  }
  const body = parsedBody.data
  try {
    const cloned = await cloneTemplate({
      templateId: id,
      userId: user.id,
      name: typeof body?.name === 'string' ? body.name : undefined,
    })
    return NextResponse.json({ template: cloned }, { status: 201 })
  } catch (error: any) {
    const message = typeof error?.message === 'string' ? error.message : '克隆模板失败'
    const status = /不存在|无权限/.test(message) ? 404 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
