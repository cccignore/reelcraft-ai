import { getAuthSecret } from '@/lib/auth/constants'

interface EdgeAuthTokenPayload {
  sub: string
  email: string
  displayName?: string
  iat: number
  exp: number
}

function base64urlToBase64(input: string) {
  const pad = input.length % 4
  const padded = input + (pad ? '='.repeat(4 - pad) : '')
  return padded.replace(/-/g, '+').replace(/_/g, '/')
}

function utf8Encode(input: string) {
  return new TextEncoder().encode(input)
}

function decodeBase64urlJson<T>(value: string): T | null {
  try {
    const base64 = base64urlToBase64(value)
    const raw = atob(base64)
    const bytes = Uint8Array.from(raw, (ch) => ch.charCodeAt(0))
    const text = new TextDecoder().decode(bytes)
    return JSON.parse(text) as T
  } catch {
    return null
  }
}

function toBase64url(bytes: Uint8Array) {
  const binary = Array.from(bytes)
    .map((b) => String.fromCharCode(b))
    .join('')
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function signPart(data: string, secret: string) {
  const key = await crypto.subtle.importKey('raw', utf8Encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const signature = await crypto.subtle.sign('HMAC', key, utf8Encode(data))
  return toBase64url(new Uint8Array(signature))
}

export async function verifyAuthTokenEdge(token: string): Promise<EdgeAuthTokenPayload | null> {
  try {
    const [payloadEncoded, signature] = String(token || '').split('.')
    if (!payloadEncoded || !signature) return null

    const expected = await signPart(payloadEncoded, getAuthSecret())
    if (expected !== signature) return null

    const payload = decodeBase64urlJson<EdgeAuthTokenPayload>(payloadEncoded)
    if (!payload?.sub || !payload?.email || !payload?.exp) return null
    const now = Math.floor(Date.now() / 1000)
    if (payload.exp <= now) return null
    return payload
  } catch {
    return null
  }
}
