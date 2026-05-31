'use client'

import { useState } from 'react'
import type { Topic } from '@/lib/types'

interface Props {
  topic: Topic
  onRefresh: (topicId: string, topicName: string) => Promise<void>
  onDelete: (topicId: string) => void
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function toSGT(iso: string) {
  return new Date(iso).toLocaleTimeString('en-SG', {
    timeZone: 'Asia/Singapore',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function TopicCard({ topic, onRefresh, onDelete }: Props) {
  const [expanded, setExpanded] = useState<number | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [showDelete, setShowDelete] = useState(false)

  const { briefing } = topic
  const tintClass = briefing ? `tint-${briefing.sentiment}` : 'tint-neutral'

  async function handleRefresh(e: React.MouseEvent) {
    e.stopPropagation()
    setRefreshing(true)
    await onRefresh(topic.id, topic.name)
    setRefreshing(false)
  }

  return (
    <div
      className={`relative rounded-2xl border p-4 cursor-pointer transition-all duration-200 hover:scale-[1.01] ${tintClass}`}
      onClick={() => setExpanded(null)}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-gray-100 text-sm leading-tight truncate">
            {topic.name}
          </h2>
          {briefing && (
            <p className="text-xs text-gray-400 mt-0.5">
              {briefing.sentiment_emoji} {briefing.sentiment_label}
              <span className="mx-1 text-gray-600">·</span>
              <span className="text-gray-500">{timeAgo(briefing.refreshed_at)} · {toSGT(briefing.refreshed_at)} SGT</span>
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="text-gray-500 hover:text-gray-300 text-xs px-2 py-1 rounded-md hover:bg-white/5 disabled:opacity-40 transition-colors"
            title="Refresh"
          >
            {refreshing ? <span className="animate-spin inline-block">⟳</span> : '⟳'}
          </button>
          <button
            onClick={e => { e.stopPropagation(); setShowDelete(v => !v) }}
            className="text-gray-600 hover:text-red-400 text-xs px-1.5 py-1 rounded-md hover:bg-white/5 transition-colors"
            title="Remove topic"
          >
            ×
          </button>
        </div>
      </div>

      {/* Delete confirm */}
      {showDelete && (
        <div
          className="mb-3 flex items-center gap-2 text-xs"
          onClick={e => e.stopPropagation()}
        >
          <span className="text-gray-400">Remove this topic?</span>
          <button
            onClick={() => onDelete(topic.id)}
            className="text-red-400 hover:text-red-300 font-medium"
          >
            Yes, remove
          </button>
          <button
            onClick={() => setShowDelete(false)}
            className="text-gray-500 hover:text-gray-300"
          >
            Cancel
          </button>
        </div>
      )}

      {/* No briefing yet */}
      {!briefing && (
        <p className="text-xs text-gray-500 mt-2">
          No briefing yet — hit ⟳ to fetch the latest.
        </p>
      )}

      {/* Headlines */}
      {briefing && briefing.headlines.length > 0 && (
        <ul className="space-y-2 mt-1" onClick={e => e.stopPropagation()}>
          {briefing.headlines.map((h, i) => (
            <li key={i} className="group">
              <button
                className="w-full text-left"
                onClick={() => setExpanded(expanded === i ? null : i)}
              >
                <div className="flex gap-2 items-baseline">
                  <span className="text-gray-500 text-xs mt-0.5 shrink-0">
                    {expanded === i ? '▾' : '▸'}
                  </span>
                  <div>
                    <p className="text-sm text-gray-200 leading-snug font-medium">
                      {h.title}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                      {h.summary}
                    </p>
                  </div>
                </div>
              </button>

              {/* Expanded detail */}
              {expanded === i && (
                <div className="mt-2 ml-4 pl-3 border-l border-gray-700">
                  <p className="text-xs text-gray-300 leading-relaxed">
                    {h.full_summary}
                  </p>
                  {h.source_url && (
                    <a
                      href={h.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={e => e.stopPropagation()}
                      className="inline-flex items-center gap-1 mt-2 text-xs text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      Read more at {h.source_name || 'source'} →
                    </a>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
