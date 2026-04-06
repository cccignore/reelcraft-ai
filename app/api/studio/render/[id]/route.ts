import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import { mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { readStudioProject, patchStudioProject } from '@/lib/studio/store'
import { createStreamToken } from '@/lib/studio/stream-token'

export const runtime = 'nodejs'

const OUTPUT_DIR = path.join(process.cwd(), 'public', 'studio-videos')
const REMOTION_ENTRY = path.join(process.cwd(), 'lib', 'remotion', 'index.ts')
const SHOULD_CACHE_BUNDLE = process.env.NODE_ENV === 'production'

type BundleFn = typeof import('@remotion/bundler').bundle

declare global {
  var __studioRemotionBundlePromise: Promise<string> | undefined
}

async function ensureOutputDir() {
  if (!existsSync(OUTPUT_DIR)) await mkdir(OUTPUT_DIR, { recursive: true })
}

/**
 * 获取 Remotion 服务端渲染时访问本地 API 的基地址。
 *
 * Remotion 渲染在同一进程/容器内执行，必须用本机地址，
 * 不能使用对外的 APP_URL（否则请求会走公网，访问到不同实例）。
 *
 * 优先级：RENDER_BASE_URL > http://127.0.0.1:{PORT}
 */
function getRenderBaseUrl(): string {
  const explicit = process.env.RENDER_BASE_URL
  if (explicit) return explicit.replace(/\/$/, '')
  const port = process.env.PORT || '3000'
  return `http://127.0.0.1:${port}`
}

async function getBundleLocation(bundle: BundleFn): Promise<string> {
  if (!SHOULD_CACHE_BUNDLE) {
    return bundle({
      entryPoint: REMOTION_ENTRY,
      webpackOverride: (config: unknown) => config as any,
      enableCaching: false,
    })
  }

  if (!globalThis.__studioRemotionBundlePromise) {
    globalThis.__studioRemotionBundlePromise = bundle({
      entryPoint: REMOTION_ENTRY,
      webpackOverride: (config: unknown) => config as any,
      enableCaching: true,
    }).catch((error) => {
      globalThis.__studioRemotionBundlePromise = undefined
      throw error
    })
  }

  return globalThis.__studioRemotionBundlePromise
}

/** POST /api/studio/render/[id] — 触发 Remotion 渲染 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const { id } = await params
  const project = await readStudioProject(id)
  if (!project) return NextResponse.json({ error: '项目不存在' }, { status: 404 })
  if (project.userId !== user.id) return NextResponse.json({ error: '无权限' }, { status: 403 })

  if (project.keyframes.length === 0) {
    return NextResponse.json({ error: '项目无关键帧，无法渲染' }, { status: 400 })
  }

  if (project.status === 'rendering') {
    return NextResponse.json({ error: '渲染进行中，请稍候' }, { status: 409 })
  }

  // 标记为渲染中
  await patchStudioProject(id, { status: 'rendering', renderError: undefined })

  // 异步渲染，立即返回
  renderAsync(id).catch(async (error) => {
    console.error('[studio/render] 渲染失败:', error)
    await patchStudioProject(id, {
      status: 'failed',
      renderError: error?.message || '渲染失败',
    })
  })

  return NextResponse.json({ success: true, message: '渲染已开始' })
}

async function renderAsync(projectId: string) {
  await ensureOutputDir()

  const project = await readStudioProject(projectId)
  if (!project) throw new Error('项目不存在')

  const outputFilename = `${projectId}-${Date.now()}.mp4`
  const outputPath = path.join(OUTPUT_DIR, outputFilename)

  // Remotion 渲染时 Chrome 只能访问完整 URL，需将所有相对路径转为绝对 URL
  const baseUrl = getRenderBaseUrl()
  const keyframes = project.keyframes.map((kf) => {
    // 视频：帧视频需附加签名令牌通过鉴权
    let videoSrc = kf.videoSrc
    if (videoSrc?.startsWith('/api/studio/frame-video/stream/')) {
      const filename = videoSrc.split('/').pop()?.split('?')[0]
      if (filename) {
        const token = createStreamToken(projectId, filename)
        const sep = videoSrc.includes('?') ? '&' : '?'
        videoSrc = `${baseUrl}${videoSrc}${sep}t=${token}`
      } else {
        videoSrc = `${baseUrl}${videoSrc}`
      }
    } else if (videoSrc?.startsWith('/')) {
      videoSrc = `${baseUrl}${videoSrc}`
    }

    // 图片：相对路径（/api/studio/frame-image/... 或 /studio-frame-images/...）
    // 转为完整 URL，让 Remotion 的 Chrome 从应用服务器加载，而非 bundle server
    let imageSrc = kf.imageSrc
    if (imageSrc?.startsWith('/') && !imageSrc.startsWith('data:')) {
      imageSrc = `${baseUrl}${imageSrc}`
    }

    // 图层系统：转换 layers 内 image/video content 的相对 src
    let layers = kf.layers
    if (layers && layers.length > 0) {
      layers = layers.map((layer) => {
        const c = layer.content
        if (c.type === 'image' && c.src?.startsWith('/') && !c.src.startsWith('data:')) {
          return { ...layer, content: { ...c, src: `${baseUrl}${c.src}` } }
        }
        if (c.type === 'video' && c.src?.startsWith('/')) {
          let src = c.src
          if (src.startsWith('/api/studio/frame-video/stream/')) {
            const filename = src.split('/').pop()?.split('?')[0]
            if (filename) {
              const token = createStreamToken(projectId, filename)
              const sep = src.includes('?') ? '&' : '?'
              src = `${baseUrl}${src}${sep}t=${token}`
            } else {
              src = `${baseUrl}${src}`
            }
          } else {
            src = `${baseUrl}${src}`
          }
          return { ...layer, content: { ...c, src } }
        }
        return layer
      })
    }

    return { ...kf, videoSrc, imageSrc, layers }
  })

  const inputProps = {
    title: project.title,
    keyframes,
    transitions: project.transitions || [],
    aspectRatio: project.aspectRatio,
    style: project.style,
    sceneKits: project.sceneKits,
  }

  // 计算尺寸
  let width = 1920
  let height = 1080
  if (project.aspectRatio === '9:16') { width = 1080; height = 1920 }
  else if (project.aspectRatio === '1:1') { width = 1080; height = 1080 }

  const fps = 30
  const durationInFrames = project.keyframes.reduce(
    (acc, kf) => acc + (kf.durationFrames ?? Math.round((kf.durationSeconds || 4) * fps)),
    0
  )

  // CJS 模块通过 serverExternalPackages 在 Node.js 运行时加载
  const bundlerMod = await import('@remotion/bundler')
  const bundle: typeof import('@remotion/bundler').bundle =
    (bundlerMod as any).bundle ?? (bundlerMod as any).default?.bundle

  const rendererMod = await import('@remotion/renderer')
  const renderMedia: typeof import('@remotion/renderer').renderMedia =
    (rendererMod as any).renderMedia ?? (rendererMod as any).default?.renderMedia
  const selectComposition: typeof import('@remotion/renderer').selectComposition =
    (rendererMod as any).selectComposition ?? (rendererMod as any).default?.selectComposition

  // 生产环境复用进程内 bundle，降低导出冷启动；开发环境保持无缓存，避免热更新失效/写缓存干扰
  const bundleLocation = await getBundleLocation(bundle)

  // 若构建阶段已预下载 Chrome，跳过下载；否则允许下载并打印进度
  const onBrowserDownload = (options: { chromeMode: 'headless-shell' | 'chrome-for-testing' }) => {
    console.log(`[studio/render] 正在下载 Chrome (${options.chromeMode})，建议在 Docker 构建阶段预下载`)
    return {
      version: null, // 使用 Remotion 默认版本
      onProgress: (progress: { downloadedBytes: number; totalSizeInBytes: number }) => {
        const pct = Math.round((progress.downloadedBytes / progress.totalSizeInBytes) * 100)
        if (pct % 20 === 0) {
          console.log(`[studio/render] Chrome 下载进度: ${pct}%`)
        }
      },
    }
  }

  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: 'StudioVideo',
    inputProps,
    onBrowserDownload,
  })

  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: 'h264',
    outputLocation: outputPath,
    inputProps,
    timeoutInMilliseconds: 300_000,
    onBrowserDownload,
    chromiumOptions: {
      // 允许加载 data: URL（base64 图片）及跨域资源
      disableWebSecurity: true,
      ignoreCertificateErrors: true,
      // macOS 用 angle（Metal），Docker/Linux 无 GPU 时改为 egl 或 swiftshader
      gl: (process.env.REMOTION_GL as 'angle' | 'swiftshader' | 'egl' | null) ?? 'angle',
    },
  })

  // 通过 API 路由提供视频访问，避免 Next.js standalone 无法服务 CFS 挂载卷的静态文件
  const finalVideoUrl = `/api/studio/video/${outputFilename}`
  await patchStudioProject(projectId, {
    status: 'completed',
    finalVideoUrl,
  })
}
