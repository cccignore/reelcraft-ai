'use client'

import { useEffect, useState } from 'react'

type Listing = {
  id: string
  template_name?: string
  price: number
  category?: string
  license_type?: string
  creator_id: string
}

export default function MarketplacePage() {
  const [listings, setListings] = useState<Listing[]>([])

  async function loadListings() {
    const res = await fetch('/api/marketplace/listings')
    if (!res.ok) return
    const data = await res.json()
    setListings(data.listings || [])
  }

  useEffect(() => {
    loadListings().catch(() => {})
  }, [])

  async function handleBuy(listingId: string) {
    await fetch('/api/marketplace/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId }),
    })
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">模板 Marketplace</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">创作者上架、平台审核、买家购买与克隆闭环。</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {listings.map((item) => (
          <div key={item.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{item.template_name || '未命名模板'}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              分类 {item.category || 'general'} · License {item.license_type || 'standard'}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">创作者: {item.creator_id}</p>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm font-bold text-teal-600">${Number(item.price || 0).toFixed(2)}</span>
              <button onClick={() => handleBuy(item.id)} className="px-3 py-1.5 rounded-md bg-teal-600 text-white text-xs">
                购买并克隆
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
