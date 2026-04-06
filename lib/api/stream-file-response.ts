import { createReadStream } from 'fs'
import { stat } from 'fs/promises'
import { NextResponse } from 'next/server'
import { Readable } from 'stream'

type StreamFileResponseOptions = {
  filePath: string
  contentType: string
  cacheControl: string
  rangeHeader?: string | null
}

function toWebStream(filePath: string, start?: number, end?: number) {
  return Readable.toWeb(createReadStream(filePath, start === undefined ? undefined : { start, end })) as ReadableStream
}

export async function streamFileResponse({
  filePath,
  contentType,
  cacheControl,
  rangeHeader,
}: StreamFileResponseOptions) {
  const { size } = await stat(filePath)

  if (rangeHeader?.startsWith('bytes=')) {
    const [startStr, endStr] = rangeHeader.replace('bytes=', '').split('-')
    const start = Number(startStr)
    const end = endStr ? Number(endStr) : size - 1

    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end < start || end >= size) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          'Content-Range': `bytes */${size}`,
          'Accept-Ranges': 'bytes',
          'Cache-Control': cacheControl,
        },
      })
    }

    return new NextResponse(toWebStream(filePath, start, end), {
      status: 206,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(end - start + 1),
        'Content-Range': `bytes ${start}-${end}/${size}`,
        'Accept-Ranges': 'bytes',
        'Cache-Control': cacheControl,
      },
    })
  }

  return new NextResponse(toWebStream(filePath), {
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(size),
      'Accept-Ranges': 'bytes',
      'Cache-Control': cacheControl,
    },
  })
}
