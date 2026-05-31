'use client'

import { useState } from 'react'
import type { DailyPulse } from '@/lib/types'

interface Props {
  pulse: DailyPulse | null
  onRefreshAll: () => Promise<void>
}

export default function TopBar({ pulse, onRefreshAll }: Props) {
  const [loading, setLoading] = useState(false)

  async function handleRefresh() {
    setLoading(true)
    await onRefreshAll()
    setLoading(false)
  }

  return (
    <div className="sticky top-0 z-20 bg-[#0f1117]/90 backdrop-blur border-b border-gray-800">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
        <span className="text-2xl">{pulse?.emoji ?? '📰'}</span>
        <div className="flex-1">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-0.5">
            Today&apos;s Pulse
          </p>
          <p className="text-sm text-gray-200 leading-snug">
            {pulse?.summary ?? 'Hit Refresh to fetch your first briefing ✨'}
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="shrink-0 text-xs px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 disabled:opacity-50 transition-colors"
        >
          {loading ? (
            <span className="flex items-center gap-1.5">
              <span className="animate-spin">⟳</span> Fetching…
            </span>
          ) : (
            '⟳ Refresh all'
          )}
        </button>
      </div>
    </div>
  )
}
