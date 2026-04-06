import { readFile, mkdir, readdir, writeFile } from 'fs/promises'
import { existsSync, readFileSync } from 'fs'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { GoogleGenAI } from '@google/genai'

const execFileAsync = promisify(execFile)

function loadEnvKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY
  const envPath = path.join(process.cwd(), '.env.local')
  if (!existsSync(envPath)) return ''
  const raw = readFileSync(envPath, 'utf-8')
  const line = raw
    .split(/\r?\n/)
    .find((l) => l.trim().startsWith('GEMINI_API_KEY='))
  return line ? line.slice('GEMINI_API_KEY='.length).trim() : ''
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function generateClip(ai, model, imagePath, outputPath, index, total, durationSeconds) {
  const imageBuffer = await readFile(imagePath)
  const prompt = [
    `这是第 ${index}/${total} 段视频。`,
    '同一位古代女子，服饰与油纸伞保持一致。',
    '江南园林雨景，镜头自然轻微运动，避免静态照片放大效果。',
    '动作要短小自然，像真实摄影镜头。',
  ].join(' ')

  let operation
  let startAttempts = 0
  while (startAttempts < 3) {
    try {
      operation = await ai.models.generateVideos({
        model,
        prompt,
        image: {
          imageBytes: imageBuffer.toString('base64'),
          mimeType: 'image/png',
        },
        config: {
          durationSeconds,
          aspectRatio: '16:9',
          resolution: '720p',
        },
      })
      break
    } catch (error) {
      startAttempts += 1
      if (startAttempts >= 3) throw error
      await sleep(5000 * startAttempts)
    }
  }

  let pollAttempts = 0
  while (!operation.done && pollAttempts < 120) {
    await sleep(6000)
    operation = await ai.operations.getVideosOperation({ operation })
    pollAttempts += 1
  }

  if (!operation.done) {
    throw new Error(`Clip ${index} generation timeout`)
  }
  if (operation.error) {
    throw new Error(`Clip ${index} generation failed: ${JSON.stringify(operation.error)}`)
  }

  const generated = operation.response?.generatedVideos?.[0]?.video
  if (!generated) {
    throw new Error(`Clip ${index} missing generated video`) 
  }

  await ai.files.download({
    file: generated,
    downloadPath: outputPath,
  })
}

async function concatWithFfmpeg(clipPaths, outputPath, workingDir) {
  const listPath = path.join(workingDir, 'concat-list.txt')
  const lines = clipPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n')
  await writeFile(listPath, lines, 'utf-8')

  await execFileAsync('ffmpeg', [
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    listPath,
    '-c',
    'copy',
    outputPath,
  ])
}

async function main() {
  const key = loadEnvKey()
  if (!key) {
    throw new Error('Missing GEMINI_API_KEY in env or .env.local')
  }

  const inputDir = process.argv[2]
  if (!inputDir) {
    throw new Error('Usage: node scripts/ninegrid-to-video.mjs <tiles-dir>')
  }

  const outputRoot = path.join(process.cwd(), 'public', 'generated-videos', `ninegrid-${Date.now()}`)
  const clipsDir = path.join(outputRoot, 'clips')
  await mkdir(clipsDir, { recursive: true })

  const files = (await readdir(inputDir))
    .filter((f) => /^tile-\d+\.png$/i.test(f) || /^panel-\d+\.png$/i.test(f))
    .sort()

  if (files.length !== 9) {
    throw new Error(`Expected 9 tiles, got ${files.length}`)
  }

  const ai = new GoogleGenAI({ apiKey: key })
  const model = process.argv[3] || 'veo-2.0-generate-001'
  const durationSeconds = Number(process.argv[4] || '5')
  const clipPaths = []

  for (let i = 0; i < files.length; i++) {
    const inPath = path.join(inputDir, files[i])
    const outPath = path.join(clipsDir, `clip-${String(i + 1).padStart(2, '0')}.mp4`)
    console.log(`Generating clip ${i + 1}/9 from ${files[i]} ...`)
    await generateClip(ai, model, inPath, outPath, i + 1, files.length, durationSeconds)
    clipPaths.push(outPath)
  }

  const finalPath = path.join(outputRoot, 'final.mp4')
  await concatWithFfmpeg(clipPaths, finalPath, outputRoot)

  console.log(JSON.stringify({
    outputRoot,
    clips: clipPaths,
    finalPath,
    finalUrl: finalPath.replace(path.join(process.cwd(), 'public'), ''),
  }, null, 2))
}

main().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
