'use client'

import { useEffect, useState } from 'react'
import DashboardSidebar from '@/components/dashboard/dashboard-sidebar'
import DashboardHeader from '@/components/dashboard/dashboard-header'
import type { DashboardUser } from '@/components/dashboard/dashboard-sidebar'

type Props = {
  user: DashboardUser | null
  children: React.ReactNode
}

/** Dashboard 统一外壳：侧栏 + 顶栏 + 主内容，用户信息由服务端注入 */
export default function DashboardShell({ user, children }: Props) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('dashboard.sidebar.collapsed')
      if (saved === '0') setSidebarCollapsed(false)
      if (saved === '1') setSidebarCollapsed(true)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem('dashboard.sidebar.collapsed', sidebarCollapsed ? '1' : '0')
    } catch {
      // ignore
    }
  }, [sidebarCollapsed])

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
      <div className={`flex-shrink-0 transition-[width] duration-200 ${sidebarCollapsed ? 'w-[72px]' : 'w-64'}`}>
        <DashboardSidebar
          initialUser={user}
          collapsed={sidebarCollapsed}
        />
      </div>
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-shrink-0">
          <DashboardHeader
            collapsed={sidebarCollapsed}
            onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
          />
        </div>
        <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900">
          {children}
        </main>
      </div>
    </div>
  )
}
