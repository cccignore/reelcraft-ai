import { NextResponse } from 'next/server'
import { findUserByEmail } from '@/lib/auth/store'
import { verifyPassword } from '@/lib/auth/password'
import { signAuthToken } from '@/lib/auth/token'
import { AUTH_COOKIE_NAME, AUTH_TOKEN_TTL_SECONDS } from '@/lib/auth/constants'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const email = String(body?.email || '').trim().toLowerCase()
    const password = String(body?.password || '')

    if (!email || !password) {
      throw new Error('请输入邮箱和密码')
    }

    const user = await findUserByEmail(email)
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: '账号或密码错误' }, { status: 401 })
    }

    const token = signAuthToken({ sub: user.id, email: user.email, displayName: user.displayName })
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
      },
    })

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: AUTH_TOKEN_TTL_SECONDS,
    })

    return response
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || '登录失败' }, { status: 400 })
  }
}
