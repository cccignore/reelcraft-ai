export function isAdminEmail(email?: string | null) {
  const normalized = String(email || '').trim().toLowerCase()
  if (!normalized) return false

  const raw = process.env.ADMIN_EMAILS || process.env.AUTH_ADMIN_EMAILS || ''
  const allowlist = raw
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)

  return allowlist.includes(normalized)
}
