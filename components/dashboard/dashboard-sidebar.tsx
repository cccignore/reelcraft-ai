'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import Logo from '@/components/ui/logo'

export type DashboardUser = { id: string; email: string; displayName?: string }

type Props = {
  /** 服务端注入的用户信息，有则不再前端请求 */
  initialUser?: DashboardUser | null
  collapsed: boolean
}

export default function DashboardSidebar({ initialUser, collapsed }: Props) {
  const pathname = usePathname()
  const [me, setMe] = useState<DashboardUser | null>(initialUser ?? null)

  // 仅当服务端未注入用户时才在前端请求
  useEffect(() => {
    if (initialUser !== undefined) return
    let mounted = true
    ;(async () => {
      try {
        const response = await fetch('/api/auth/me')
        const data = await response.json()
        if (!response.ok) return
        if (mounted) {
          setMe(data.user || null)
        }
      } catch {
        // ignore
      }
    })()
    return () => {
      mounted = false
    }
  }, [initialUser])
  
  // 根据当前路径设置 active tab
  const getActiveTab = () => {
    if (pathname === '/dashboard') return 'overview'
    if (pathname?.startsWith('/dashboard/studio') || pathname?.startsWith('/dashboard/create')) return 'create'
    if (pathname?.startsWith('/dashboard/templates') || pathname?.startsWith('/templates')) return 'templates'
    if (pathname?.startsWith('/dashboard/marketplace') || pathname?.startsWith('/marketplace')) return 'marketplace'
    if (pathname?.startsWith('/dashboard/analytics')) return 'analytics'
    return 'overview'
  }

  const activeTab = getActiveTab()

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      window.location.href = '/auth/login'
    }
  }

  const navItems = [
    {
      id: 'overview',
      name: '概览',
      href: '/dashboard',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
    },
    {
      id: 'create',
      name: '视频创作',
      href: '/dashboard/studio',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      ),
    },
    {
      id: 'templates',
      name: '模板库',
      href: '/templates',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-3zM14 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1h-4a1 1 0 01-1-1v-3z" />
        </svg>
      ),
    },
    {
      id: 'marketplace',
      name: '模板市场',
      href: '/marketplace',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7l1.664 9.152A2 2 0 006.632 18h10.736a2 2 0 001.968-1.848L21 7M7 7V5a5 5 0 0110 0v2M9 11h.01M15 11h.01" />
        </svg>
      ),
    },
    {
      id: 'analytics',
      name: '数据分析',
      href: '/dashboard/analytics',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
    },
  ]

  return (
    <aside
      className="w-full h-screen bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700"
    >
      <div className="h-full flex flex-col overflow-hidden">
        {/* Logo */}
        <div className={`flex items-center h-16 px-3 border-b border-gray-200 dark:border-gray-700 ${collapsed ? 'justify-center' : 'justify-start'}`}>
          <Link className="inline-flex items-center leading-none" href="/">
            <Logo variant={collapsed ? 'icon' : 'full'} />
          </Link>
        </div>

        {/* Navigation - Scrollable */}
        <nav className={`flex-1 py-6 space-y-2 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600 ${collapsed ? 'px-2' : 'px-4'}`}>
          {navItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              title={collapsed ? item.name : undefined}
              className={`w-full flex items-center py-3 rounded-lg transition duration-150 ease-in-out ${
                collapsed ? 'justify-center px-2' : 'px-4'
              } ${
                activeTab === item.id
                  ? 'bg-teal-500 text-white dark:bg-teal-600/25 dark:text-teal-400'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              <span className={collapsed ? '' : 'mr-3'}>{item.icon}</span>
              {!collapsed && <span className="font-medium">{item.name}</span>}
            </Link>
          ))}
        </nav>

        {/* User Section - Fixed at bottom */}
        <div className="flex-shrink-0 p-4 border-t border-gray-200 dark:border-gray-700">
          <div className={`flex items-center ${collapsed ? 'justify-center' : ''}`}>
            <div className="w-10 h-10 rounded-full bg-teal-500 flex items-center justify-center text-white font-bold">
              {(me?.displayName || me?.email || 'U').slice(0, 1).toUpperCase()}
            </div>
            {!collapsed && (
              <>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{me?.displayName || '未登录用户'}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{me?.email || '请先登录'}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="ml-2 text-xs text-teal-600 hover:underline cursor-pointer"
                >
                  退出
                </button>
              </>
            )}
          </div>
          {collapsed && (
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 w-full text-[11px] text-teal-600 hover:underline cursor-pointer"
            >
              退出
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
