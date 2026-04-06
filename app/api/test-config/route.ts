import { NextResponse } from 'next/server'
import { getCurrentUserFromRequest } from '@/lib/auth/request'

/**
 * 测试配置 API
 * 访问 http://localhost:3000/api/test-config 来检查配置状态
 */
export async function GET(request: Request) {
  const currentUser = await getCurrentUserFromRequest(request)
  if (!currentUser) {
    return NextResponse.json({ error: '未登录或会话已过期' }, { status: 401 })
  }

  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: '该接口仅在非生产环境可用' }, { status: 403 })
  }

  const checks = {
    timestamp: new Date().toISOString(),
    results: [] as any[],
  }

  // 1. 检查 API Key
  const apiKey = process.env.GEMINI_API_KEY
  if (apiKey) {
    const isAIStudioKey = apiKey.startsWith('AIza')
    checks.results.push({
      name: 'API Key',
      status: '✅ 已配置',
      value: apiKey.substring(0, 10) + '...' + apiKey.substring(apiKey.length - 4),
      hint: isAIStudioKey 
        ? 'AI Studio API Key（推荐格式）' 
        : '⚠️ 非 AI Studio Key，可能需要启用 Project API'
    })
  } else {
    checks.results.push({
      name: 'API Key',
      status: '❌ 未配置',
      value: null,
      hint: '请在 .env.local 文件中添加 GEMINI_API_KEY'
    })
  }

  // 2. 检查依赖包
  try {
    require('@google/genai')
    checks.results.push({
      name: '@google/genai 包',
      status: '✅ 已安装',
      hint: 'SDK 包已正确安装'
    })
  } catch (e) {
    checks.results.push({
      name: '@google/genai 包',
      status: '❌ 未安装',
      hint: '请运行: pnpm add @google/genai'
    })
  }

  // 3. 检查环境
  checks.results.push({
    name: 'Node.js 环境',
    status: '✅',
    value: process.version,
    hint: 'Node.js 版本正常'
  })

  // 4. 检查环境变量加载
  checks.results.push({
    name: '环境变量',
    status: Object.keys(process.env).length > 0 ? '✅' : '❌',
    value: `共 ${Object.keys(process.env).length} 个环境变量`,
  })

  // 总结
  const allPassed = checks.results.every(r => r.status.includes('✅'))
  
  return NextResponse.json({
    success: allPassed,
    message: allPassed 
      ? '🎉 所有配置检查通过！' 
      : '⚠️ 部分配置有问题，请查看详情',
    ...checks,
    nextSteps: allPassed 
      ? [
          '✅ 配置完成',
          '📌 现在可以开始生成视频了',
          '🔗 访问 /dashboard/create/text-to-video'
        ]
      : [
          '1. 确保 .env.local 文件存在',
          '2. 检查 GEMINI_API_KEY 是否正确',
          '3. 重启开发服务器 (Ctrl+C 然后 pnpm dev)',
          '4. 再次访问此页面验证'
        ]
  }, {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
    }
  })
}
