'use client'

import { useState, useEffect, useCallback } from 'react'
import TopBar from '@/components/TopBar'
import TopicCard from '@/components/TopicCard'
import ChatPanel from '@/components/ChatPanel'
import type { Topic, DailyPulse } from '@/lib/types'

export default function Home() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [pulse, setPulse] = useState<DailyPulse | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchTopics = useCallback(async () => {
    const res = await fetch('/api/topics')
    if (res.ok) setTopics(await res.json())
  }, [])

  const fetchPulse = useCallback(async () => {
    const res = await fetch('/api/briefing')
    if (res.ok) {
      const data = await res.json()
      if (data) setPulse(data)
    }
  }, [])

  useEffect(() => {
    Promise.all([fetchTopics(), fetchPulse()]).finally(() => setLoading(false))
  }, [fetchTopics, fetchPulse])

  async function handleRefreshAll() {
    await fetch('/api/briefing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ all: true }),
    })
    await Promise.all([fetchTopics(), fetchPulse()])
  }

  async function handleRefreshOne(topicId: string, topicName: string) {
    const res = await fetch('/api/briefing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topicId, topicName }),
    })
    if (!res.ok) return
    const newBriefing = await res.json()
    setTopics(prev =>
      prev.map(t => (t.id === topicId ? { ...t, briefing: newBriefing } : t))
    )
  }

  async function handleDelete(topicId: string) {
    await fetch('/api/topics', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: topicId }),
    })
    setTopics(prev => prev.filter(t => t.id !== topicId))
  }

  function handleTopicAdded(newTopic: Topic) {
    setTopics(prev => [...prev, newTopic])
  }

  return (
    <div className="flex flex-col min-h-screen">
      <TopBar pulse={pulse} onRefreshAll={handleRefreshAll} />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 pt-6 pb-64">
        {/* Page title */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-100">Morning Briefing</h1>
          <p className="text-sm text-gray-500 mt-1">
            {new Date().toLocaleDateString('en-SG', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
              timeZone: 'Asia/Singapore',
            })}
          </p>
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="rounded-2xl border border-gray-800 p-4 animate-pulse">
                <div className="h-4 bg-gray-800 rounded w-3/4 mb-3" />
                <div className="h-3 bg-gray-800 rounded w-1/2 mb-4" />
                <div className="space-y-2">
                  <div className="h-3 bg-gray-800 rounded w-full" />
                  <div className="h-3 bg-gray-800 rounded w-5/6" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Topic grid */}
        {!loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {topics.map(topic => (
              <TopicCard
                key={topic.id}
                topic={topic}
                onRefresh={handleRefreshOne}
                onDelete={handleDelete}
              />
            ))}

            {topics.length === 0 && (
              <div className="col-span-full text-center py-20 text-gray-600">
                <p className="text-4xl mb-3">🌅</p>
                <p className="text-sm">No topics yet. Check your Supabase setup, then hit Refresh all.</p>
              </div>
            )}
          </div>
        )}
      </main>

      <ChatPanel onTopicAdded={handleTopicAdded} />
    </div>
  )
}
