export const metadata = {
  title: '工作台 - 用图说',
  description: 'AI智能视频创作工作台',
}

import { getCurrentUser } from '@/lib/auth/request'
import { listStudioProjects } from '@/lib/studio/store'
import QuickCreateCard from '@/components/dashboard/quick-create-card'
import RecentVideos from '@/components/dashboard/recent-videos'
import StatsOverview from '@/components/dashboard/stats-overview'

export default async function Dashboard() {
  const user = await getCurrentUser()
  const projects = user ? await listStudioProjects(user.id).catch(() => []) : []
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-red-hat-display text-gray-900 dark:text-gray-100 mb-2">
          欢迎回来！
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          让我们开始创作你的下一个爆款视频
        </p>
      </div>

      <StatsOverview projects={projects} />

      <div className="mb-8">
        <h2 className="text-2xl font-bold font-red-hat-display text-gray-900 dark:text-gray-100 mb-4">
          快速创作
        </h2>
        <QuickCreateCard />
      </div>

      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold font-red-hat-display text-gray-900 dark:text-gray-100">
            我的作品
          </h2>
          <a href="/dashboard/videos" className="text-teal-500 hover:text-teal-400 font-medium">
            查看全部 →
          </a>
        </div>
        <RecentVideos projects={projects} />
      </div>
    </div>
  )
}
