'use client'

import { useEffect, useState } from 'react'

type TemplateItem = {
  id: string
  name: string
  ownerUserId: string
  isOwner?: boolean
  category?: string
  scenarioType?: string
  status: 'draft' | 'published' | 'archived'
  updatedAt: string
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<TemplateItem[]>([])
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [creatingFromTemplateId, setCreatingFromTemplateId] = useState<string | null>(null)

  async function loadTemplates() {
    const res = await fetch('/api/templates')
    if (!res.ok) return
    const data = await res.json()
    setTemplates(data.templates || [])
  }

  useEffect(() => {
    loadTemplates().catch(() => {})
  }, [])

  async function handleCreate() {
    if (!name.trim() || loading) return
    setLoading(true)
    try {
      const res = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), category: 'scenario', scenarioType: 'source-backed-brief' }),
      })
      if (res.ok) {
        setName('')
        await loadTemplates()
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleClone(id: string) {
    const res = await fetch(`/api/templates/${id}/clone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      alert(data?.error || '克隆模板失败')
      return
    }
    await loadTemplates()
  }

  async function handlePublish(id: string) {
    const res = await fetch('/api/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'publish', templateId: id }),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      alert(data?.error || '发布模板失败')
      return
    }
    await loadTemplates()
  }

  async function handleUseTemplateCreateVideo(item: TemplateItem) {
    if (creatingFromTemplateId) return
    setCreatingFromTemplateId(item.id)
    try {
      const res = await fetch('/api/studio/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${item.name} 项目`,
          templateId: item.id,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data?.error || '使用模板创建视频失败')
      }
      const projectId = data?.project?.id
      if (!projectId) throw new Error('服务端未返回 projectId')
      window.location.href = `/dashboard/studio?projectId=${encodeURIComponent(projectId)}`
    } catch (error: any) {
      alert(error?.message || '使用模板创建视频失败')
    } finally {
      setCreatingFromTemplateId(null)
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">模板库</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">支持模板创建、发布、克隆与版本沉淀。</p>
      </div>

      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-4 flex gap-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="输入模板名称，例如：AI 资讯快报"
          className="flex-1 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-gray-50 dark:bg-gray-800"
        />
        <button
          onClick={handleCreate}
          disabled={loading || !name.trim()}
          className="px-4 py-2 rounded-lg bg-teal-600 text-white text-sm disabled:opacity-50"
        >
          创建模板
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {templates.map((item) => (
          <div key={item.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{item.name}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {item.category || 'uncategorized'} · {item.scenarioType || 'general'}
                </p>
              </div>
              <span className="text-[11px] px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                {item.status}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-3">更新于 {new Date(item.updatedAt).toLocaleString('zh-CN')}</p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => handleUseTemplateCreateVideo(item)}
                disabled={creatingFromTemplateId !== null}
                className="px-3 py-1.5 rounded-md bg-violet-600 text-white text-xs disabled:opacity-50"
              >
                {creatingFromTemplateId === item.id ? '创建中…' : '使用模板创建视频'}
              </button>
              <button onClick={() => handleClone(item.id)} className="px-3 py-1.5 rounded-md bg-gray-100 dark:bg-gray-800 text-xs">
                克隆
              </button>
              {(item.isOwner ?? false) && item.status !== 'published' && (
                <button onClick={() => handlePublish(item.id)} className="px-3 py-1.5 rounded-md bg-teal-600 text-white text-xs">
                  发布
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
