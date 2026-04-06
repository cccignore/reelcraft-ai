import type { AcquisitionCrawlResult, AcquisitionExtractResult, AcquisitionProvider } from './types'

const WALLED_GARDEN_PATTERNS = [
  '请在微信客户端打开',
  '微信扫一扫',
  'weixin://dl/',
  '打开微信',
  'Open in WeChat',
  'please enable javascript',
  '环境异常',
  '完成验证后即可继续访问',
  '去验证',
]

function joinArticleBody(parts: Array<string | undefined>): string {
  return parts
    .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
    .join('\n\n')
    .trim()
}

function getExtractBody(result: AcquisitionExtractResult): string {
  return joinArticleBody([result.content, result.markdown])
}

function getCrawlBody(result: AcquisitionCrawlResult | undefined): string {
  return joinArticleBody([result?.markdown, result?.html])
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#(\d+);/g, (_match, code) => {
      const value = Number.parseInt(code, 10)
      return Number.isFinite(value) ? String.fromCodePoint(value) : _match
    })
    .replace(/&#x([0-9a-f]+);/gi, (_match, code) => {
      const value = Number.parseInt(code, 16)
      return Number.isFinite(value) ? String.fromCodePoint(value) : _match
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
 }

function htmlToPlainText(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<\/div>/gi, '\n')
      .replace(/<\/section>/gi, '\n')
      .replace(/<\/h[1-6]>/gi, '\n\n')
      .replace(/<li[^>]*>/gi, '- ')
      .replace(/<\/li>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function extractMetaContent(html: string, key: string, attribute: 'property' | 'name' = 'property'): string {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`<meta[^>]+${attribute}=["']${escapedKey}["'][^>]+content=["']([\\s\\S]*?)["'][^>]*>`, 'i')
  const match = html.match(pattern)
  return match?.[1] ? decodeHtmlEntities(match[1]).trim() : ''
}

function isGenericWechatTitle(title: string): boolean {
  return /^(weixin official accounts platform|微信公众平台)$/i.test(title.trim())
}

function extractWechatContentHtml(html: string): string {
  const startMatch = html.match(/<([a-z0-9]+)[^>]*id=["']js_content["'][^>]*>/i)
  if (!startMatch || typeof startMatch.index !== 'number') return ''

  const contentStart = startMatch.index + startMatch[0].length
  const endCandidates = [
    html.indexOf('<div id="js_tags_preview_toast"', contentStart),
    html.indexOf('<div id="content_bottom_area"', contentStart),
    html.indexOf('<div class="rich_media_area_extra"', contentStart),
  ].filter((index) => index > contentStart)

  const contentEnd = endCandidates.length > 0 ? Math.min(...endCandidates) : html.length
  return html.slice(contentStart, contentEnd).trim()
}

async function fetchWechatArticleDirect(url: string): Promise<{ title: string; body: string }> {
  const response = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1 MicroMessenger/8.0.54',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      Referer: 'https://mp.weixin.qq.com/',
    },
    signal: AbortSignal.timeout(30000),
  })

  if (!response.ok) {
    throw new Error(`direct fetch failed (${response.status})`)
  }

  const html = await response.text()
  const title =
    extractMetaContent(html, 'og:title') ||
    extractMetaContent(html, 'twitter:title') ||
    extractMetaContent(html, 'description', 'name').slice(0, 80)

  const contentHtml = extractWechatContentHtml(html)
  const body = htmlToPlainText(contentHtml)

  return { title, body }
}

export function isWechatArticleUrl(url: string): boolean {
  return /https?:\/\/mp\.weixin\.qq\.com\//i.test(url)
}

export function isWalledGardenContent(body: string): boolean {
  const normalized = body.toLowerCase()
  return WALLED_GARDEN_PATTERNS.some((pattern) => normalized.includes(pattern.toLowerCase()))
}

export function buildArticleExtractionError(url: string): string {
  return isWechatArticleUrl(url)
    ? '微信公众号文章触发了防爬验证，无法自动抓取正文。请将文章内容复制后粘贴到描述框中使用'
    : '无法解析该链接的文章内容，请确认链接可公开访问，或将文章内容复制后手动输入'
}

export async function extractArticleContent(params: {
  provider: AcquisitionProvider
  url: string
  prompt?: string
  fallbackTitle?: string
  minBodyLength?: number
  logLabel?: string
}): Promise<{
  extracted: AcquisitionExtractResult
  title: string
  body: string
  bodySource: 'extract' | 'crawl' | 'wechat_direct'
  insufficient: boolean
  isWechat: boolean
}> {
  const { provider, url, prompt, fallbackTitle = '', minBodyLength = 200, logLabel = 'article-content' } = params

  const extracted = await provider.extract(
    { url },
    {
      prompt,
    }
  )

  let title = (extracted.title || fallbackTitle).trim()
  let body = getExtractBody(extracted)
  let bodySource: 'extract' | 'crawl' | 'wechat_direct' = 'extract'

  console.log(`[${logLabel}] extract 结果: title="${title}" bodyLen=${body.length} preview="${body.slice(0, 100)}"`)

  if (body.length < minBodyLength || isWalledGardenContent(body)) {
    console.log(`[${logLabel}] extract 内容不足，回退 crawl/scrape:`, url)
    try {
      const crawlResults = await provider.crawl(url, { maxDepth: 0, limit: 1 })
      const firstResult = crawlResults[0]
      const crawlBody = getCrawlBody(firstResult)
      console.log(`[${logLabel}] crawl 结果: bodyLen=${crawlBody.length} preview="${crawlBody.slice(0, 100)}"`)
      if (crawlBody.length > body.length) {
        body = crawlBody
        bodySource = 'crawl'
        if (!title) {
          title = (firstResult?.title || fallbackTitle).trim()
        }
      }
    } catch (error) {
      console.warn(`[${logLabel}] crawl 回退失败:`, error)
    }
  }

  if (isWechatArticleUrl(url) && (body.length < minBodyLength || isWalledGardenContent(body))) {
    console.log(`[${logLabel}] crawl 仍不足，尝试直连抓取微信正文:`, url)
    try {
      const directResult = await fetchWechatArticleDirect(url)
      console.log(
        `[${logLabel}] direct 结果: title="${directResult.title}" bodyLen=${directResult.body.length} preview="${directResult.body.slice(0, 100)}"`
      )
      if (directResult.body.length > body.length || !isWalledGardenContent(directResult.body)) {
        body = directResult.body
        bodySource = 'wechat_direct'
        if (!title || isGenericWechatTitle(title)) {
          title = (directResult.title || fallbackTitle).trim()
        }
      }
    } catch (error) {
      console.warn(`[${logLabel}] 微信直连抓取失败:`, error)
    }
  }

  console.log(`[${logLabel}] 最终 articleBody: len=${body.length}`)

  return {
    extracted,
    title,
    body,
    bodySource,
    insufficient: body.length < minBodyLength || isWalledGardenContent(body),
    isWechat: isWechatArticleUrl(url),
  }
}
