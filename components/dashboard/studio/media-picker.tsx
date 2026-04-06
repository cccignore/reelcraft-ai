'use client'

import { memo, useCallback, useRef, useState } from 'react'

interface MediaPickerProps {
  imageSrc?: string
  isGeneratingImage?: boolean
  onImageChange: (src: string, mimeType: string) => void
  onImageRemove: () => void
  onGenerateImage: () => void
}

function MediaPicker({
  imageSrc,
  isGeneratingImage,
  onImageChange,
  onImageRemove,
  onGenerateImage,
}: MediaPickerProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('请选择图片文件')
      return
    }
    if (file.size > 20 * 1024 * 1024) {
      alert('图片大小不能超过 20MB')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      onImageChange(result, file.type)
    }
    reader.readAsDataURL(file)
  }, [onImageChange])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }, [handleFile])

  const handleOpenFilePicker = useCallback(() => fileRef.current?.click(), [])
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    e.target.value = ''
  }, [handleFile])

  if (imageSrc) {
    return (
      <div className="relative group aspect-video rounded-lg overflow-hidden bg-gray-900">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc} alt="帧图片" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
          <button
            onClick={handleOpenFilePicker}
            className="bg-white/90 hover:bg-white text-gray-800 text-xs px-3 py-1.5 rounded-md font-medium transition-colors"
          >
            替换
          </button>
          <button
            onClick={onGenerateImage}
            disabled={isGeneratingImage}
            className="bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white text-xs px-3 py-1.5 rounded-md font-medium transition-colors flex items-center gap-1"
          >
            {isGeneratingImage ? (
              <>
                <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                生成中
              </>
            ) : (
              <>
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
                AI 重绘
              </>
            )}
          </button>
          <button
            onClick={onImageRemove}
            className="bg-red-500/90 hover:bg-red-500 text-white text-xs px-3 py-1.5 rounded-md font-medium transition-colors"
          >
            删除
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleInputChange}
        />
      </div>
    )
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setDragging((prev) => (prev ? prev : true))
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`aspect-video rounded-lg border-2 border-dashed transition-all flex flex-col items-center justify-center gap-3 cursor-pointer ${
        dragging
          ? 'border-teal-400 bg-teal-50 dark:bg-teal-900/20'
          : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 hover:border-teal-300 dark:hover:border-teal-600'
      }`}
      onClick={handleOpenFilePicker}
    >
      {isGeneratingImage ? (
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-teal-100 dark:bg-teal-900/40 flex items-center justify-center">
            <svg className="w-5 h-5 text-teal-500 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
          <p className="text-xs text-teal-600 dark:text-teal-400 font-medium">AI 正在生成图片…</p>
        </div>
      ) : (
        <>
          <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="text-center">
            <p className="text-xs text-gray-500 dark:text-gray-400">拖拽上传 或 点击选择</p>
            <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">支持 JPG / PNG / WebP，最大 20MB</p>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onGenerateImage()
            }}
            className="mt-1 flex items-center gap-1.5 bg-teal-500 hover:bg-teal-600 text-white text-xs px-3 py-1.5 rounded-md font-medium transition-colors"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
            AI 生成图片
          </button>
        </>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleInputChange}
      />
    </div>
  )
}

export default memo(MediaPicker)
