import { NextRequest, NextResponse } from 'next/server'
import { AUTH_COOKIE_NAME } from '@/lib/auth/constants'
import { verifyAuthTokenEdge } from '@/lib/auth/token-edge'

const publicApiPrefixes = ['/api/auth/login', '/api/auth/register', '/api/auth/logout', '/api/hello']

function isPublicApi(pathname: string) {
  return publicApiPrefixes.some((prefix) => pathname.startsWith(prefix))
}

function isApiRoute(pathname: string) {
  return pathname.startsWith('/api/')
}

function isProtectedPage(pathname: string) {
  return (
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/marketplace') ||
    pathname.startsWith('/templates')
  )
}

function isAuthPage(pathname: string) {
  return pathname === '/auth/login' || pathname === '/auth/register'
}

export async function middleware(request: NextRequest) {
  // CVE-2025-29927 深度防御：拦截试图绕过中间件的请求
  if (request.headers.has('x-middleware-subrequest')) {
    return new NextResponse(null, { status: 403 })
  }

  const { pathname } = request.nextUrl
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value
  let payload = null
  if (token) {
    try {
      payload = await verifyAuthTokenEdge(token)
    } catch {
      payload = null
    }
  }

  if (isAuthPage(pathname) && payload) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard/studio'
    url.search = ''
    return NextResponse.redirect(url)
  }

  if (isApiRoute(pathname)) {
    if (isPublicApi(pathname)) {
      return NextResponse.next()
    }
    if (!payload) {
      return NextResponse.json({ error: '未登录或会话已过期' }, { status: 401 })
    }
    return NextResponse.next()
  }

  if (isProtectedPage(pathname)) {
    if (payload) {
      return NextResponse.next()
    }
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/auth/login'
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/marketplace/:path*',
    '/templates/:path*',
    '/api/:path*',
    '/auth/login',
    '/auth/register',
  ],
}
