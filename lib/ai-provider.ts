import { GoogleGenAI } from '@google/genai'
import { GoogleAuth } from 'google-auth-library'
import { writeFile } from 'fs/promises'

/**
 * 支持的 AI 供应商
 * - gemini: Google AI Studio (通过 GEMINI_API_KEY)
 * - vertex: Google Cloud Vertex AI (通过服务账号/ADC)
 */
export type AIProvider = 'gemini' | 'vertex'

/**
 * 创建 GoogleGenAI 客户端实例
 *
 * 通过环境变量 AI_PROVIDER 控制使用哪个供应商：
 *   AI_PROVIDER=gemini  → 使用 GEMINI_API_KEY（默认）
 *   AI_PROVIDER=vertex  → 使用 Vertex AI（需配置 VERTEX_PROJECT_ID）
 *
 * Vertex AI 认证方式（优先级从高到低）：
 *   1. GOOGLE_APPLICATION_CREDENTIALS 指向服务账号 JSON 文件
 *   2. gcloud auth application-default login（本地开发）
 *   3. GCE/Cloud Run 实例默认服务账号（云端部署）
 */
export function createAIClient(overrideProvider?: AIProvider): GoogleGenAI {
  const provider = overrideProvider || (process.env.AI_PROVIDER as AIProvider) || 'gemini'

  // 打印完整环境诊断信息，便于定位问题
  console.log('[ai-provider] ── 环境诊断 ──────────────────────────')
  console.log('[ai-provider] AI_PROVIDER          :', process.env.AI_PROVIDER ?? '(未设置，默认 gemini)')
  console.log('[ai-provider] 实际使用供应商        :', provider)
  console.log('[ai-provider] GEMINI_API_KEY        :', process.env.GEMINI_API_KEY ? `已设置 (${process.env.GEMINI_API_KEY.slice(0, 8)}...)` : '(未设置)')
  console.log('[ai-provider] VERTEX_PROJECT_ID     :', process.env.VERTEX_PROJECT_ID ?? '(未设置)')
  console.log('[ai-provider] VERTEX_LOCATION       :', process.env.VERTEX_LOCATION ?? '(未设置)')
  console.log('[ai-provider] GOOGLE_APPLICATION_CREDENTIALS:', process.env.GOOGLE_APPLICATION_CREDENTIALS ?? '(未设置)')
  console.log('[ai-provider] GOOGLE_CLOUD_PROJECT  :', process.env.GOOGLE_CLOUD_PROJECT ?? '(未设置)')
  console.log('[ai-provider] GOOGLE_GENAI_USE_VERTEXAI:', process.env.GOOGLE_GENAI_USE_VERTEXAI ?? '(未设置)')
  console.log('[ai-provider] ──────────────────────────────────────')

  if (provider === 'vertex') {
    const project = process.env.VERTEX_PROJECT_ID
    const location = process.env.VERTEX_LOCATION || 'us-central1'

    if (!project) {
      throw new Error(
        'Vertex AI 需要配置 VERTEX_PROJECT_ID 环境变量，请在 .env.local 中添加。' +
          '获取方式：Google Cloud Console → 项目选择器 → 复制项目 ID'
      )
    }

    console.log(`[ai-provider] 创建 Vertex AI 客户端 project=${project} location=${location}`)
    return new GoogleGenAI({
      vertexai: true,
      project,
      location,
    })
  }

  // 默认：使用 Gemini Developer API (AI Studio)
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error(
      '缺少 GEMINI_API_KEY。\n' +
        '方案一：在 .env.local 中配置 GEMINI_API_KEY（从 https://aistudio.google.com/apikey 获取）\n' +
        '方案二：切换到 Vertex AI，在 .env.local 中设置 AI_PROVIDER=vertex 并配置 VERTEX_PROJECT_ID'
    )
  }

  console.log('[ai-provider] 创建 Gemini API 客户端 (AI Studio)')
  return new GoogleGenAI({ apiKey })
}

/**
 * 返回当前配置的供应商名称（用于日志）
 */
export function getActiveProvider(): AIProvider {
  return (process.env.AI_PROVIDER as AIProvider) || 'gemini'
}

/**
 * Gemini API (AI Studio) → Vertex AI 模型名映射表
 *
 * AI Studio 使用内部代号（如 nano-banana-pro-preview），
 * Vertex AI 使用正式发布名称，两者不互通，需要手动映射。
 */
const GEMINI_TO_VERTEX_MODEL_MAP: Record<string, string> = {
  // 图像生成模型：AI Studio 代号 → Vertex AI 正式名称
  'nano-banana-pro-preview': 'gemini-2.0-flash-preview-image-generation',
  'imagen-3.0-generate-002': 'imagen-3.0-generate-001',
}

/**
 * 支持通过环境变量覆盖特定模型名（优先级高于内置映射表）
 * 例如：VERTEX_MODEL_nano_banana_pro_preview=gemini-2.0-flash-exp
 */
const VERTEX_MODEL_OVERRIDE: Record<string, string> = (() => {
  const overrides: Record<string, string> = {}
  for (const [key, val] of Object.entries(process.env)) {
    if (key.startsWith('VERTEX_MODEL_') && val) {
      // VERTEX_MODEL_nano_banana_pro_preview → nano-banana-pro-preview
      const modelKey = key.replace('VERTEX_MODEL_', '').replace(/_/g, '-').toLowerCase()
      overrides[modelKey] = val
    }
  }
  return overrides
})()

/**
 * 根据当前供应商解析实际使用的模型名
 *
 * - gemini 供应商：直接使用传入名称
 * - vertex 供应商：查表转换为 Vertex AI 兼容名称，无映射则原样返回
 */
export function resolveModelName(model: string, overrideProvider?: AIProvider): string {
  const provider = overrideProvider || getActiveProvider()
  if (provider !== 'vertex') return model

  const mapped = VERTEX_MODEL_OVERRIDE[model] ?? GEMINI_TO_VERTEX_MODEL_MAP[model]
  if (mapped) {
    console.log(`[ai-provider] 模型映射: ${model} → ${mapped} (Vertex AI)`)
    return mapped
  }
  return model
}

/**
 * 下载 AI 生成的视频文件到本地路径
 *
 * - Gemini API：使用 SDK 的 ai.files.download()（调用 Files API）
 * - Vertex AI：视频存储在 GCS，需要用 Google Auth 认证后直接 HTTP 下载
 *
 * @param ai        GoogleGenAI 客户端实例
 * @param fileObj   operation.response.generatedVideos[0].video 对象
 * @param outPath   本地保存路径
 */
export async function downloadGeneratedVideo(
  ai: GoogleGenAI,
  fileObj: any,
  outPath: string
): Promise<void> {
  console.log('[ai-provider] fileObj keys:', Object.keys(fileObj ?? {}))

  // 优先处理内联 base64 数据（Vertex AI 默认返回方式）
  const videoBytes: string | undefined = fileObj?.videoBytes
  if (videoBytes) {
    console.log(`[ai-provider] 内联 base64 写入 → ${outPath}`)
    await writeFile(outPath, Buffer.from(videoBytes, 'base64'))
    return
  }

  const uri: string = fileObj?.uri ?? fileObj?.videoUri ?? ''
  console.log(`[ai-provider] 视频 URI=${uri}`)

  // Gemini API Files API 路径（uri 指向 generativelanguage.googleapis.com）
  if (!uri || uri.includes('generativelanguage.googleapis.com') || getActiveProvider() !== 'vertex') {
    await ai.files.download({ file: fileObj, downloadPath: outPath } as any)
    return
  }

  // Vertex AI GCS 路径或其他 HTTPS 路径，用认证 fetch 下载
  const downloadUrl = uri.startsWith('gs://')
    ? (() => {
        const withoutScheme = uri.slice(5)
        const slashIdx = withoutScheme.indexOf('/')
        const bucket = withoutScheme.slice(0, slashIdx)
        const object = encodeURIComponent(withoutScheme.slice(slashIdx + 1))
        return `https://storage.googleapis.com/download/storage/v1/b/${bucket}/o/${object}?alt=media`
      })()
    : uri

  const auth = new GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  })
  const client = await auth.getClient()
  const tokenResponse = await client.getAccessToken()
  const token = tokenResponse.token
  if (!token) throw new Error('Vertex AI 视频下载失败：无法获取 access token')

  const res = await fetch(downloadUrl, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`Vertex AI 视频下载失败 HTTP ${res.status}: ${body.slice(0, 200)}`)
  }

  const arrayBuffer = await res.arrayBuffer()
  await writeFile(outPath, Buffer.from(arrayBuffer))
  console.log(`[ai-provider] GCS 视频下载完成 → ${outPath}`)
}
