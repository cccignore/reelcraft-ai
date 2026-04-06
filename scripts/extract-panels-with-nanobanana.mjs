import { mkdir, readFile, writeFile } from 'fs/promises'
import { existsSync, readFileSync } from 'fs'
import path from 'path'
import { GoogleGenAI } from '@google/genai'

function loadApiKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY
  const envPath = path.join(process.cwd(), '.env.local')
  if (!existsSync(envPath)) return ''
  const raw = readFileSync(envPath, 'utf-8')
  const line = raw.split(/\r?\n/).find((l) => l.startsWith('GEMINI_API_KEY='))
  return line ? line.slice('GEMINI_API_KEY='.length).trim() : ''
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function panelPrompt(index) {
  const row = Math.floor((index - 1) / 3) + 1
  const col = ((index - 1) % 3) + 1

  return [
    'You are extracting one single storyboard panel from a 3x3 storyboard image.',
    `Target panel is row ${row}, column ${col} (index ${index} of 9).`,
    'Regenerate ONLY that panel as a standalone cinematic frame, no grid, no borders, no collage.',
    'Keep identity consistency: same woman, same ancient Chinese clothing, same oil-paper umbrella.',
    'Keep scene consistency: rainy Jiangnan garden, white walls, dark tiles, corridor/bridge/wet ground.',
    'Do not add text or watermarks.',
    'Output one complete image only.',
  ].join(' ')
}

async function generateSingle(ai, sourceImagePath, outPath, prompt, retry = 3) {
  const imageBuffer = await readFile(sourceImagePath)

  for (let i = 1; i <= retry; i++) {
    try {
      const response = await ai.models.generateContent({
        model: 'nano-banana-pro-preview',
        contents: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: imageBuffer.toString('base64'),
            },
          },
          { text: prompt },
        ],
        config: {
          responseModalities: ['IMAGE', 'TEXT'],
          imageConfig: { aspectRatio: '16:9' },
        },
      })

      const parts = (((response || {}).candidates || [])[0]?.content?.parts || [])
      const imagePart = parts.find((p) => p?.inlineData?.data)
      if (!imagePart?.inlineData?.data) {
        throw new Error('Model returned no image data')
      }

      await writeFile(outPath, Buffer.from(imagePart.inlineData.data, 'base64'))
      return
    } catch (error) {
      if (i === retry) throw error
      await sleep(i * 2500)
    }
  }
}

async function main() {
  const sourceImagePath = process.argv[2]
  if (!sourceImagePath) {
    throw new Error('Usage: node scripts/extract-panels-with-nanobanana.mjs <source-3x3-image>')
  }

  const apiKey = loadApiKey()
  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY')
  }

  const ai = new GoogleGenAI({ apiKey })
  const outputDir = path.join(
    process.cwd(),
    'public',
    'generated-images',
    `nanobanana-panels-${Date.now()}`
  )
  await mkdir(outputDir, { recursive: true })

  for (let i = 1; i <= 9; i++) {
    const outPath = path.join(outputDir, `panel-${String(i).padStart(2, '0')}.png`)
    console.log(`Generating panel ${i}/9 ...`)
    await generateSingle(ai, sourceImagePath, outPath, panelPrompt(i), 3)
  }

  console.log(outputDir)
}

main().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
