'use client'

import { useState } from 'react'

const MILESTONES: Record<string, { title: string; desc: string }[]> = {
  '2025': [
    { title: '模板市场正式开放', desc: '创作者社区上线，支持模板上架、购买与克隆，共建内容生态。' },
    { title: '中文本土化视觉引擎', desc: '图片生成引擎加入中文场景识别，生成画面自动贴合国内风格与人物形象。' },
  ],
  '2024': [
    { title: 'Creative Agent 发布', desc: 'AI 自动完成从主题研究、关键帧规划到逐帧创作的全链路，彻底解放创作者双手。' },
    { title: '公众号文章一键转视频', desc: '粘贴微信公众号链接，AI 自动提取核心观点并生成结构化视频稿。' },
    { title: 'Studio 创作工具上线', desc: '关键帧编排、AI 配图、字幕、过渡特效全面上线，支持完整视频工程导出。' },
  ],
  '2023': [
    { title: '用图说正式创立', desc: '团队成立，聚焦 AI 短视频生成赛道，致力于降低专业内容创作门槛。' },
    { title: '内测版本发布', desc: '首个 AI 视频生成原型上线，支持关键词输入到视频关键帧的核心流程。' },
  ],
}

export default function Timeline() {
  const years = Object.keys(MILESTONES).sort((a, b) => Number(b) - Number(a))
  const [year, setYear] = useState<string>(years[0])

  return (
    <section>
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="py-12 md:py-20 border-t border-gray-200 dark:border-gray-800">

          {/* Section header */}
          <div className="max-w-3xl mx-auto text-center pb-12 md:pb-20">
            <h2 className="h2 font-red-hat-display mb-4">我们走过的路</h2>
            <p className="text-xl text-gray-600 dark:text-gray-400">从一个想法到服务数万创作者，用图说一直在路上。</p>
          </div>

          {/* Section content */}
          <div>
            <div className="flex items-start">

              {/* Year buttons */}
              <div className="relative mr-4 sm:mr-12 lg:mr-32">
                <div className="absolute inset-0 my-6 ml-16 pointer-events-none -z-1" aria-hidden="true">
                  <div className="absolute inset-0 w-0.5 h-full bg-gray-300 dark:bg-gray-700"></div>
                </div>
                {years.map((y) => (
                  <button
                    key={y}
                    className="flex items-center justify-between font-medium text-gray-500 dark:text-gray-400 w-20 py-3 pr-2 text-left"
                    onClick={() => setYear(y)}
                  >
                    <span className="block w-12 truncate">{y}</span>
                    <span className={`block w-3.5 h-3.5 bg-gray-400 dark:bg-gray-700 border-2 border-white dark:border-gray-900 rounded-full ${year === y && 'bg-teal-500 dark:bg-teal-500'}`}></span>
                  </button>
                ))}
              </div>

              {/* Articles */}
              <div className="grow">
                <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
                  {MILESTONES[year].map((item, idx) => (
                    <article key={idx} className="p-6 bg-white dark:bg-gray-800 shadow-2xl flex flex-col">
                      <header>
                        <h3 className="h4 font-red-hat-display mb-1">{item.title}</h3>
                      </header>
                      <div className="text-gray-600 dark:text-gray-400 grow">
                        <p>{item.desc}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  )
}
