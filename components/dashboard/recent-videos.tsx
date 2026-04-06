'use client'

import { useEffect, useState } from 'react'

type Project = {
  id: string
  title: string
  updatedAt?: string
  createdAt?: string
  exportedAt?: string
  keyframes?: any[]
}

function timeAgo(dateStr?: string): string {
  if (!dateStr) return '未知时间'
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return '刚刚'
  if (mins < 60) return `${mins} 分钟前`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} 小时前`
  const days = Math.floor(hours / 24)
  return `${days} 天前`
}

function sortRecent(all: Project[]): Project[] {
  return all
    .slice()
    .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime())
    .slice(0, 4)
}

export default function RecentVideos({ projects: initialProjects }: { projects?: Project[] }) {
  const [projects, setProjects] = useState<Project[]>(initialProjects ? sortRecent(initialProjects) : [])
  const [loading, setLoading] = useState(initialProjects === undefined)

  useEffect(() => {
    if (initialProjects !== undefined) return
    fetch('/api/studio/projects')
      .then((r) => r.json())
      .then((data) => setProjects(sortRecent(data.projects || [])))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [initialProjects])

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 animate-pulse">
            <div className="aspect-video bg-gray-200 dark:bg-gray-700 rounded-lg mb-3" />
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2" />
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
          </div>
        ))}
      </div>
    )
  }

  if (projects.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500 dark:text-gray-400">
        <svg className="w-12 h-12 mx-auto mb-3 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
        <p className="text-sm">还没有创作记录，<a href="/dashboard/studio" className="text-teal-500 hover:underline">立即开始创作</a></p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {projects.map((project) => {
        const isDraft = !project.exportedAt
        const frameCount = project.keyframes?.length ?? 0
        return (
          <a
            key={project.id}
            href={`/dashboard/studio?projectId=${encodeURIComponent(project.id)}`}
            className="group bg-white dark:bg-gray-800 rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden"
          >
            {/* Thumbnail placeholder */}
            <div className="relative aspect-video bg-gradient-to-br from-teal-400/20 to-purple-500/20 dark:from-teal-900/40 dark:to-purple-900/40">
              {isDraft && (
                <div className="absolute top-2 left-2 px-2 py-0.5 bg-yellow-500 text-white text-xs rounded">草稿</div>
              )}
              {frameCount > 0 && (
                <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-black/60 text-white text-xs rounded">{frameCount} 帧</div>
              )}
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center">
                  <svg className="w-5 h-5 text-teal-500 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Info */}
            <div className="p-4">
              <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-1 line-clamp-2 group-hover:text-teal-500 transition-colors text-sm">
                {project.title || '未命名项目'}
              </h3>
              <p className="text-xs text-gray-400">{timeAgo(project.updatedAt || project.createdAt)}</p>
            </div>
          </a>
        )
      })}
    </div>
  )
}
