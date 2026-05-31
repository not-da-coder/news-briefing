'use client'

import { useState, useRef, useEffect } from 'react'
import type { ChatMessage, Topic } from '@/lib/types'

interface Props {
  onTopicAdded: (topic: Topic) => void
}

export default function ChatPanel({ onTopicAdded }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: "Hey! 👋 Ask me anything about today's news, or say something like \"add crypto to my topics\" to track a new one.",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send() {
    const text = input.trim()
    if (!text || loading) return

    const newMessages: ChatMessage[] = [...messages, { role: 'user', content: text }]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages }),
      })
      const data = await res.json()

      setMessages(prev => [...prev, { role: 'assistant', content: data.reply }])

      if (data.newTopic) {
        onTopicAdded(data.newTopic as Topic)
      }
    } catch {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: "Ugh, hit a snag there. Give it another go?" },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 bg-[#0f1117]/95 backdrop-blur border-t border-gray-800">
      <div className="max-w-6xl mx-auto px-4 py-3">
        {/* Message thread — scrollable, max height */}
        <div className="max-h-48 overflow-y-auto space-y-2 mb-3 pr-1">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] text-xs rounded-xl px-3 py-2 leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-blue-600/80 text-white rounded-br-sm'
                    : 'bg-gray-800 text-gray-200 rounded-bl-sm'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-gray-800 text-gray-400 text-xs rounded-xl px-3 py-2 rounded-bl-sm">
                <span className="animate-pulse">Thinking…</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input row */}
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && send()}
            placeholder="Ask anything… or try 'add crypto to my topics'"
            className="flex-1 bg-gray-800 text-gray-100 text-sm rounded-xl px-4 py-2.5 outline-none focus:ring-1 focus:ring-blue-500/50 placeholder-gray-500"
          />
          <button
            onClick={send}
            disabled={loading || !input.trim()}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm font-medium rounded-xl transition-colors"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  )
}
