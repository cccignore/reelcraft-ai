export type JsonBodyParseResult<T = Record<string, unknown>> =
  | { ok: true; data: T }
  | { ok: false; error: string }

export async function readJsonBody<T = Record<string, unknown>>(
  request: Request
): Promise<JsonBodyParseResult<T>> {
  let raw = ''
  try {
    raw = await request.text()
  } catch {
    return { ok: false, error: '读取请求体失败' }
  }

  if (!raw.trim()) {
    return { ok: true, data: {} as T }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: '请求体必须是合法 JSON' }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: '请求体必须是 JSON 对象' }
  }

  return { ok: true, data: parsed as T }
}
