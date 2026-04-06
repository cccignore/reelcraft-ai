import { extractArticleContent, isWechatArticleUrl } from '../lib/acquisition-provider/article-content'
import { FirecrawlProvider } from '../lib/acquisition-provider/firecrawl-provider'

process.env.FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY || 'fc-54b420cbb500485984b37a66811d3480'
process.env.FIRECRAWL_BASE_URL = process.env.FIRECRAWL_BASE_URL || 'https://api.firecrawl.dev'

const url = 'https://mp.weixin.qq.com/s/c6pn1ceowrV_885xQsog_g'
const provider = new FirecrawlProvider()

console.log('isWechat:', isWechatArticleUrl(url))
console.log('开始提取...\n')

const result = await extractArticleContent({
  provider,
  url,
  fallbackTitle: '测试',
  logLabel: 'test',
  prompt: 'Extract the main article body only.',
})

console.log('\n=== 最终结果 ===')
console.log('bodySource:', result.bodySource)
console.log('insufficient:', result.insufficient)
console.log('isWechat:', result.isWechat)
console.log('title:', result.title)
console.log('bodyLen:', result.body.length)
console.log('body preview:\n', result.body.slice(0, 600))
