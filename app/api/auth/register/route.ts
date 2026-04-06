import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

/** 系统已关闭公开注册，仅允许通过 CLI 脚本添加账号 */
export async function POST() {
  return NextResponse.json({ error: '注册已关闭，请联系管理员' }, { status: 403 })
}
