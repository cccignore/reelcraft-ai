'use client'

import { useState } from 'react'
import Image, { StaticImageData } from 'next/image'
import CarouselImage01 from '@/public/images/carousel-item-01.jpg'
import CarouselImage02 from '@/public/images/carousel-item-02.jpg'
import CarouselImage03 from '@/public/images/carousel-item-03.jpg'
import CarouselImage04 from '@/public/images/carousel-item-04.jpg'
import CarouselImage05 from '@/public/images/carousel-item-05.jpg'

interface VideoCase {
  id: number
  title: string
  category: string
  thumbnail: StaticImageData
  video: string
}

const VIDEO_CASES: VideoCase[] = [
  { id: 1, title: 'AI资讯速递：一键生成行业日报', category: '资讯科技', thumbnail: CarouselImage01, video: '/videos/video.mp4' },
  { id: 2, title: '网红探店：3分钟出一条小红书视频', category: '美食探店', thumbnail: CarouselImage02, video: '/videos/video.mp4' },
  { id: 3, title: '个人IP打造：AI帮你做每日知识分享', category: '个人IP', thumbnail: CarouselImage03, video: '/videos/video.mp4' },
  { id: 4, title: '产品测评：快速剪辑评测短片', category: '产品测评', thumbnail: CarouselImage04, video: '/videos/video.mp4' },
  { id: 5, title: '旅游Vlog：用AI把游记变成爆款', category: '旅游记录', thumbnail: CarouselImage05, video: '/videos/video.mp4' },
  { id: 6, title: '财经解读：数据可视化视频秒出', category: '财经商业', thumbnail: CarouselImage01, video: '/videos/video.mp4' },
]

function VideoModal({ video, onClose }: { video: string; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute -top-10 right-0 text-white/70 hover:text-white text-sm"
          onClick={onClose}
        >
          关闭 ✕
        </button>
        <video
          className="w-full rounded-xl shadow-2xl"
          src={video}
          controls
          autoPlay
          playsInline
        />
      </div>
    </div>
  )
}

export default function Carousel() {
  const [activeVideo, setActiveVideo] = useState<string | null>(null)

  return (
    <section className="border-t border-transparent dark:border-gray-800">
      <div className="py-12 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">

          {/* Section header */}
          <div className="max-w-3xl mx-auto text-center pb-12 md:pb-16">
            <h2 className="h2 font-red-hat-display mb-4">精选创作案例</h2>
            <p className="text-xl text-gray-600 dark:text-gray-400">看看用户们用用图说创作的精彩视频</p>
          </div>

          {/* Video grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {VIDEO_CASES.map((item) => (
              <div
                key={item.id}
                className="group relative rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 cursor-pointer shadow-md hover:shadow-xl transition-shadow duration-300"
                onClick={() => setActiveVideo(item.video)}
              >
                {/* Thumbnail */}
                <div className="relative aspect-video">
                  <Image
                    src={item.thumbnail}
                    alt={item.title}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {/* Play overlay */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/40 transition-colors duration-300">
                    <div className="w-14 h-14 flex items-center justify-center rounded-full bg-white/90 shadow-lg group-hover:scale-110 transition-transform duration-200">
                      <svg className="w-6 h-6 text-teal-500 ml-1" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Card info */}
                <div className="p-4">
                  <span className="inline-block text-xs font-medium text-teal-500 bg-teal-50 dark:bg-teal-900/30 px-2 py-0.5 rounded-full mb-2">
                    {item.category}
                  </span>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 line-clamp-2">
                    {item.title}
                  </h3>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>

      {/* Video modal */}
      {activeVideo && (
        <VideoModal video={activeVideo} onClose={() => setActiveVideo(null)} />
      )}
    </section>
  )
}
