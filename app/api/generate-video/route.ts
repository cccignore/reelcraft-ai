import { NextRequest, NextResponse } from 'next/server'
import { createAIClient, getActiveProvider } from '@/lib/ai-provider'
import { getCurrentUserFromRequest } from '@/lib/auth/request'
import { ProxyAgent, setGlobalDispatcher } from 'undici';

// Replace with your proxy URL
const proxyUrl = process.env.HTTP_PROXY || process.env.HTTPS_PROXY || '';

if (proxyUrl) {
  const proxyAgent = new ProxyAgent(proxyUrl);
  setGlobalDispatcher(proxyAgent);
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUserFromRequest(request)
    if (!currentUser) {
      return NextResponse.json({ error: '未登录或会话已过期' }, { status: 401 })
    }

    const { prompt, image, settings } = await request.json()

    // 验证输入：必须提供 prompt 或 image
    if (!prompt && !image) {
      return NextResponse.json(
        { error: '请提供视频文案或参考图片' },
        { status: 400 }
      )
    }

    const provider = getActiveProvider()
    console.log('🔑 AI Provider:', provider)

    const ai = createAIClient()

    // 准备视频生成参数
    const model = settings?.model || 'veo-3.1-fast-generate-preview'

    console.log('🎬 Starting video generation with Veo 3.1...', {
      model,
      promptLength: prompt?.length || 0,
      hasImage: !!image,
      settings
    })

    // 构建 API 参数
    const noTextConstraint =
      'Hard constraint: no subtitles, no captions, no logo, no watermark, no letters, no numbers, no headline bar, no lower-third, no ticker, no caption strip, no poster, no signage, no document text, no screen text, no UI overlay, and no on-screen text of any kind.'

    const generateParams: any = {
      model,
      config: {
        negativePrompt:
          'text, subtitles, captions, watermark, logo, title card, lower-third, ticker, headline, caption strip, poster, signage, document text, screen text, UI overlay, on-screen text, words, letters, characters, numbers, symbols, typography',
      },
    }

    // 添加 prompt（如果有）
    if (prompt) {
      generateParams.prompt = `${prompt}\n\n${noTextConstraint}`
    }

    // 添加 image（如果有）
    if (image) {
      generateParams.image = {
        imageBytes: image.imageBytes,
        mimeType: image.mimeType || 'image/jpeg',
      }
      console.log('🖼️ Image included in generation:', {
        mimeType: image.mimeType,
        dataLength: image.imageBytes?.length || 0
      })
    }

    // 调用 Gemini API 生成视频（按照官方示例）
    let operation = await ai.models.generateVideos(generateParams)

    console.log('✅ Video generation started:', operation.name)

    // 服务端轮询直到完成
    console.log('⏳ Polling for completion...')
    let attempts = 0
    const maxAttempts = 60 // 最多 10 分钟
    
    while (!operation.done && attempts < maxAttempts) {
      console.log(`   [${attempts + 1}/${maxAttempts}] Waiting for video generation to complete...`)
      await new Promise((resolve) => setTimeout(resolve, 10000)) // 等待 10 秒
      
      // 重新查询状态（传递完整的 operation 对象）
      operation = await ai.operations.getVideosOperation({
        operation: operation,
      })
      
      attempts++
    }

    // 检查是否超时
    if (!operation.done) {
      throw new Error('视频生成超时，请稍后重试')
    }

    console.log('✅ Video generation completed!')

    // 获取生成的视频
    const generatedVideo = operation.response?.generatedVideos?.[0]
    
    if (!generatedVideo || !generatedVideo.video) {
      console.error('❌ No video found in response:', operation.response)
      throw new Error('未找到生成的视频')
    }

    console.log('📹 Video object:', generatedVideo.video)

    // 立即下载视频到本地
    console.log('📥 Downloading video to local server...')
    
    // 生成唯一的文件名
    const timestamp = Date.now()
    const filename = `video-${timestamp}.mp4`
    
    // 设置下载路径
    const path = await import('path')
    const { mkdir } = await import('fs/promises')
    const { existsSync } = await import('fs')
    
    const videosDir = path.join(process.cwd(), 'public', 'generated-videos')
    const downloadPath = path.join(videosDir, filename)

    // 确保目录存在
    if (!existsSync(videosDir)) {
      await mkdir(videosDir, { recursive: true })
      console.log('📁 Created videos directory:', videosDir)
    }

    // 使用 SDK 下载视频（按照官方示例）
    await ai.files.download({
      file: generatedVideo.video,  // 传递完整的 video 对象
      downloadPath: downloadPath,
    })

    console.log('✅ Video downloaded to:', downloadPath)

    // 返回本地视频URL
    const publicUrl = `/generated-videos/${filename}`
    
    return NextResponse.json({
      success: true,
      video: {
        uri: generatedVideo.video.uri,
        url: publicUrl,
        filename: filename,
      },
      message: '视频生成并下载完成！',
      totalTime: `${attempts * 10}秒`
    })

  } catch (error: any) {
    console.error('❌ Video generation error:', error)
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      cause: error.cause
    })
    
    return NextResponse.json(
      { 
        error: '视频生成失败',
        details: error.message,
        hint: error.message.includes('fetch') 
          ? '网络请求失败，请检查 API Key 是否有效，以及是否能访问 Google API'
          : '请检查错误信息'
      },
      { status: 500 }
    )
  }
}
