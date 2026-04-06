import { randomBytes, scryptSync, timingSafeEqual } from 'crypto'

function toHex(buffer: Buffer) {
  return buffer.toString('hex')
}

export function hashPassword(password: string) {
  const salt = randomBytes(16)
  const derived = scryptSync(password, salt, 64)
  return `scrypt:${toHex(salt)}:${toHex(derived)}`
}

export function verifyPassword(password: string, hashed: string) {
  const [algo, saltHex, hashHex] = String(hashed || '').split(':')
  if (algo !== 'scrypt' || !saltHex || !hashHex) return false

  const salt = Buffer.from(saltHex, 'hex')
  const expected = Buffer.from(hashHex, 'hex')
  const derived = scryptSync(password, salt, expected.length)
  if (derived.length !== expected.length) return false
  return timingSafeEqual(derived, expected)
}
