import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { chatWithContext } from '@/lib/anthropic'
import type { ChatMessage } from '@/lib/types'

export async function POST(req: Request) {
  const { messages }: { messages: ChatMessage[] } = await req.json()

  // Fetch current topic names for context
  const { data: topics } = await supabaseAdmin.from('topics').select('name')
  const topicsContext = (topics ?? []).map(t => (t as { name: string }).name).join(', ')

  const reply = await chatWithContext(messages, topicsContext)

  // Check if the model wants to add a topic
  if (reply.includes('"action": "add_topic"') || reply.includes('"action":"add_topic"')) {
    try {
      const match = reply.match(/\{[^}]*"action"\s*:\s*"add_topic"[^}]*\}/)
      if (match) {
        const parsed = JSON.parse(match[0])
        if (parsed.name) {
          const { data: newTopic } = await supabaseAdmin
            .from('topics')
            .insert({ name: parsed.name })
            .select()
            .single()

          return NextResponse.json({
            reply: `Done! I've added **${parsed.name}** to your topics. It'll get its first briefing on the next refresh — or hit "Refresh now" on the card. 🎉`,
            newTopic,
          })
        }
      }
    } catch {
      // fall through to normal reply
    }
  }

  return NextResponse.json({ reply })
}
