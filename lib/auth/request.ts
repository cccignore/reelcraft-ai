import { cookies } from 'next/headers'
import { AUTH_COOKIE_NAME } from '@/lib/auth/constants'
import { findUserById } from '@/lib/auth/store'
import { verifyAuthToken } from '@/lib/auth/token'

/** 服务端组件用：从 cookie 获取当前用户（Dashboard layout 等） */
export async function getCurrentUser() {
  const cookieStore = await cookies()
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value
  if (!token) return null

  const payload = verifyAuthToken(token)
  if (!payload) return null

  const user = await findUserById(payload.sub)
  if (!user) return null
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
  }
}

function parseCookies(headerValue: string | null) {
  const result: Record<string, string> = {}
  if (!headerValue) return result
  for (const part of headerValue.split(';')) {
    const [k, ...rest] = part.trim().split('=')
    if (!k) continue
    try {
      result[k] = decodeURIComponent(rest.join('='))
    } catch {
      result[k] = rest.join('=')
    }
  }
  return result
}

export async function getCurrentUserFromRequest(request: Request) {
  const cookieHeader = request.headers.get('cookie')
  const token = parseCookies(cookieHeader)[AUTH_COOKIE_NAME]
  if (!token) return null

  const payload = verifyAuthToken(token)
  if (!payload) return null

  const user = await findUserById(payload.sub)
  if (!user) return null
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
  }
}
