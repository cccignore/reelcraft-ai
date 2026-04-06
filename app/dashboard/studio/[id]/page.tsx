'use client'

import { useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'

export default function StudioProjectPage() {
  const router = useRouter()
  const params = useParams<{ id: string }>()

  useEffect(() => {
    if (params.id) {
      router.replace(`/dashboard/studio?projectId=${encodeURIComponent(params.id)}`)
    }
  }, [params.id, router])

  return (
    <div className="flex items-center justify-center h-screen">
      <div className="flex flex-col items-center gap-3 text-gray-500">
        <div className="w-6 h-6 border-2 border-gray-300 border-t-violet-500 rounded-full animate-spin" />
        <p className="text-sm">正在加载项目…</p>
      </div>
    </div>
  )
}
