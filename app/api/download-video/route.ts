import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'
import { writeFile, mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { ProxyAgent, setGlobalDispatcher } from 'undici'

// 配置代理
const proxyUrl = process.env.HTTP_PROXY || process.env.HTTPS_PROXY || ''
if (proxyUrl) {
  const proxyAgent = new ProxyAgent(proxyUrl)
  setGlobalDispatcher(proxyAgent)
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUserFromRequest(request)
    if (!currentUser) {
      return NextResponse.json({ error: '未登录或会话已过期' }, { status: 401 })
    }

    const { videoFile } = await request.json()

    if (!videoFile || !videoFile.uri) {
      return NextResponse.json(
        { error: '请提供视频文件对象' },
        { status: 400 }
      )
    }

    console.log('📥 Downloading video from:', videoFile.uri)

    // 初始化 Gemini AI 客户端
    const ai = new GoogleGenAI({})

    // 生成唯一的文件名
    const timestamp = Date.now()
    const filename = `video-${timestamp}.mp4`
    
    // 设置下载路径（public/videos目录）
    const videosDir = path.join(process.cwd(), 'public', 'generated-videos')
    const downloadPath = path.join(videosDir, filename)

    // 确保目录存在
    if (!existsSync(videosDir)) {
      await mkdir(videosDir, { recursive: true })
      console.log('📁 Created videos directory:', videosDir)
    }

    // 使用 SDK 下载视频（按照官方示例）
    await ai.files.download({
      file: videoFile,  // 传递完整的 video 对象
      downloadPath: downloadPath,
    })

    console.log('✅ Video downloaded to:', downloadPath)

    // 返回可访问的 URL
    const publicUrl = `/generated-videos/${filename}`
    
    return NextResponse.json({
      success: true,
      filename: filename,
      url: publicUrl,
      path: downloadPath,
      message: '视频下载成功！'
    })

  } catch (error: any) {
    console.error('❌ Video download error:', error)
    console.error('Error details:', {
      message: error.message,
      stack: error.stack
    })
    
    return NextResponse.json(
      { 
        error: '视频下载失败',
        details: error.message 
      },
      { status: 500 }
    )
  }
}
