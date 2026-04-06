/**
 * 迁移脚本：将 Studio 项目中内联的 base64 data URI 图片
 * 转存为磁盘文件，并更新项目 JSON 使用文件路径。
 *
 * 用法：
 *   npx tsx scripts/migrate-studio-images.ts
 *   npx tsx scripts/migrate-studio-images.ts --dry-run   # 只预览，不写入
 */

import { readdir, readFile, writeFile, mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'

const DATA_DIR = path.join(process.cwd(), '.data', 'studio-projects')
const IMAGE_DIR = path.join(process.cwd(), 'public', 'studio-frame-images')

const isDryRun = process.argv.includes('--dry-run')

async function ensureImageDir() {
  if (!existsSync(IMAGE_DIR)) {
    await mkdir(IMAGE_DIR, { recursive: true })
  }
}

function mimeToExt(mimeType: string): string {
  if (mimeType.includes('png')) return 'png'
  if (mimeType.includes('webp')) return 'webp'
  return 'jpg'
}

/** 从 data URI 解析出 mimeType 和 base64 数据 */
function parseDataUri(dataUri: string): { mimeType: string; base64Data: string } | null {
  const match = dataUri.match(/^data:([^;]+);base64,(.+)$/)
  if (!match) return null
  return { mimeType: match[1], base64Data: match[2] }
}

async function migrateProject(filePath: string) {
  const raw = await readFile(filePath, 'utf-8')
  const project = JSON.parse(raw) as {
    id: string
    keyframes: Array<{
      id: string
      imageSrc?: string
      imageMimeType?: string
      [key: string]: unknown
    }>
    [key: string]: unknown
  }

  let changed = false
  const updatedKeyframes = await Promise.all(
    project.keyframes.map(async (kf) => {
      // 修复旧的静态文件路径 → 改为 API 路径
      if (kf.imageSrc?.startsWith('/studio-frame-images/')) {
        const filename = kf.imageSrc.replace('/studio-frame-images/', '')
        const apiPath = `/api/studio/frame-image/${filename}`
        console.log(`  ↺ 路径修复: frame=${kf.id}  ${apiPath}`)
        changed = true
        return { ...kf, imageSrc: apiPath }
      }

      // 将 data URI 转存为文件
      if (!kf.imageSrc?.startsWith('data:')) return kf

      const parsed = parseDataUri(kf.imageSrc)
      if (!parsed) {
        console.warn(`  ⚠ 无法解析 data URI: frame=${kf.id}`)
        return kf
      }

      const ext = mimeToExt(parsed.mimeType)
      const filename = `${project.id}-${kf.id}-migrate.${ext}`
      const outPath = path.join(IMAGE_DIR, filename)
      const apiPath = `/api/studio/frame-image/${filename}`

      const sizeKb = Math.round(kf.imageSrc.length / 1024)
      console.log(`  → frame=${kf.id}  ${sizeKb}KB  ${filename}`)

      if (!isDryRun) {
        const buffer = Buffer.from(parsed.base64Data, 'base64')
        await writeFile(outPath, buffer)
      }

      changed = true
      return {
        ...kf,
        imageSrc: apiPath,
        imageMimeType: parsed.mimeType,
      }
    })
  )

  // 修复 finalVideoUrl 旧静态路径
  let finalVideoUrl: string | undefined = typeof project.finalVideoUrl === 'string' ? project.finalVideoUrl : undefined
  if (finalVideoUrl?.startsWith('/studio-videos/')) {
    const filename = finalVideoUrl.replace('/studio-videos/', '')
    finalVideoUrl = `/api/studio/video/${filename}`
    console.log(`  ↺ finalVideoUrl 修复: ${finalVideoUrl}`)
    changed = true
  }

  if (changed && !isDryRun) {
    const updated = { ...project, keyframes: updatedKeyframes, finalVideoUrl }
    await writeFile(filePath, JSON.stringify(updated, null, 2), 'utf-8')
  }

  return changed
}

async function main() {
  if (isDryRun) {
    console.log('🔍 Dry-run 模式，不会写入任何文件\n')
  }

  if (!existsSync(DATA_DIR)) {
    console.log('未找到项目目录，跳过迁移')
    return
  }

  await ensureImageDir()

  const files = (await readdir(DATA_DIR)).filter((f) => f.endsWith('.json'))
  if (files.length === 0) {
    console.log('没有找到项目文件')
    return
  }

  let migratedProjects = 0
  let totalImages = 0

  for (const file of files) {
    const filePath = path.join(DATA_DIR, file)
    const raw = await readFile(filePath, 'utf-8')
    const project = JSON.parse(raw)
    const dataUriCount = (project.keyframes || []).filter(
      (kf: any) => kf.imageSrc?.startsWith('data:')
    ).length
    const oldImagePathCount = (project.keyframes || []).filter(
      (kf: any) => kf.imageSrc?.startsWith('/studio-frame-images/')
    ).length
    const oldVideoUrl = project.finalVideoUrl?.startsWith('/studio-videos/') ? 1 : 0

    if (dataUriCount === 0 && oldImagePathCount === 0 && oldVideoUrl === 0) {
      console.log(`✓ ${file}（无需迁移）`)
      continue
    }

    const desc = [
      dataUriCount > 0 ? `${dataUriCount} 张 data URI 待提取` : '',
      oldImagePathCount > 0 ? `${oldImagePathCount} 条图片旧路径待修复` : '',
      oldVideoUrl > 0 ? `finalVideoUrl 旧路径待修复` : '',
    ].filter(Boolean).join('，')
    console.log(`\n📁 ${file}（${desc}）`)
    const changed = await migrateProject(filePath)
    if (changed) {
      migratedProjects++
      totalImages += dataUriCount
    }
  }

  console.log(
    `\n${ isDryRun ? '[dry-run] ' : '' }完成：迁移 ${migratedProjects} 个项目，共 ${totalImages} 张图片`
  )
  if (isDryRun) {
    console.log('实际执行请去掉 --dry-run 参数')
  }
}

main().catch((err) => {
  console.error('迁移失败:', err)
  process.exit(1)
})
