export const AUTH_COOKIE_NAME = 'yt_auth'
export const AUTH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7

export function getAuthSecret() {
  const configured = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET
  if (configured && configured.trim()) {
    return configured
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET 或 NEXTAUTH_SECRET 未配置，生产环境禁止使用默认密钥')
  }

  return 'dev-only-change-me'
}
