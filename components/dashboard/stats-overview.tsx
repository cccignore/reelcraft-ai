'use client'

import { useEffect, useState } from 'react'

type Project = { exportedAt?: string; updatedAt?: string; createdAt?: string }

type Stats = {
  total: number
  drafts: number
  recentWeek: number
}

function computeStats(projects: Project[]): Stats {
  const now = Date.now()
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000
  return {
    total: projects.length,
    drafts: projects.filter((p) => !p.exportedAt).length,
    recentWeek: projects.filter((p) => new Date(p.updatedAt || p.createdAt || 0).getTime() > weekAgo).length,
  }
}

export default function StatsOverview({ projects: initialProjects }: { projects?: Project[] }) {
  const [stats, setStats] = useState<Stats | null>(initialProjects ? computeStats(initialProjects) : null)

  useEffect(() => {
    if (initialProjects !== undefined) return
    fetch('/api/studio/projects')
      .then((r) => r.json())
      .then((data) => setStats(computeStats(data.projects || [])))
      .catch(() => {})
  }, [initialProjects])

  const items = [
    {
      id: 'total',
      name: '累计创建视频',
      value: stats ? String(stats.total) : '—',
      color: 'teal',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      ),
    },
    {
      id: 'drafts',
      name: '草稿中',
      value: stats ? String(stats.drafts) : '—',
      color: 'purple',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      ),
    },
    {
      id: 'recent',
      name: '近 7 天活跃',
      value: stats ? String(stats.recentWeek) : '—',
      color: 'indigo',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
    },
    {
      id: 'duration',
      name: '平均生成时长',
      value: '~3 分钟',
      color: 'pink',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
  ]

  const colorMap: Record<string, { bg: string; icon: string }> = {
    teal:   { bg: 'bg-teal-100 dark:bg-teal-600/10',   icon: 'text-teal-500' },
    purple: { bg: 'bg-purple-100 dark:bg-purple-600/10', icon: 'text-purple-500' },
    indigo: { bg: 'bg-indigo-100 dark:bg-indigo-600/10', icon: 'text-indigo-500' },
    pink:   { bg: 'bg-pink-100 dark:bg-pink-600/10',   icon: 'text-pink-500' },
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {items.map((item) => {
        const c = colorMap[item.color]
        return (
          <div key={item.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-lg ${c.bg}`}>
                <div className={c.icon}>{item.icon}</div>
              </div>
            </div>
            <div>
              <p className="text-2xl font-bold font-red-hat-display text-gray-900 dark:text-gray-100 mb-1">{item.value}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">{item.name}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
