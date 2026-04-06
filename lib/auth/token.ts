import { createHmac } from 'crypto'
import { AUTH_TOKEN_TTL_SECONDS, getAuthSecret } from '@/lib/auth/constants'

export interface AuthTokenPayload {
  sub: string
  email: string
  displayName?: string
  iat: number
  exp: number
}

function base64urlEncode(input: string) {
  return Buffer.from(input, 'utf-8').toString('base64url')
}

function base64urlDecode(input: string) {
  return Buffer.from(input, 'base64url').toString('utf-8')
}

function signPart(data: string, secret: string) {
  return createHmac('sha256', secret).update(data).digest('base64url')
}

export function signAuthToken(input: { sub: string; email: string; displayName?: string }, ttlSeconds = AUTH_TOKEN_TTL_SECONDS) {
  const now = Math.floor(Date.now() / 1000)
  const payload: AuthTokenPayload = {
    sub: input.sub,
    email: input.email,
    displayName: input.displayName,
    iat: now,
    exp: now + ttlSeconds,
  }
  const payloadEncoded = base64urlEncode(JSON.stringify(payload))
  const signature = signPart(payloadEncoded, getAuthSecret())
  return `${payloadEncoded}.${signature}`
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  try {
    const [payloadEncoded, signature] = String(token || '').split('.')
    if (!payloadEncoded || !signature) return null
    const expected = signPart(payloadEncoded, getAuthSecret())
    if (signature !== expected) return null
    const payload = JSON.parse(base64urlDecode(payloadEncoded)) as AuthTokenPayload
    const now = Math.floor(Date.now() / 1000)
    if (!payload?.sub || !payload?.email || !payload?.exp || payload.exp <= now) return null
    return payload
  } catch {
    return null
  }
}
