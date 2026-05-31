import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { fetchTopicBriefing, generateDailyPulse } from '@/lib/anthropic'

// POST /api/briefing  — body: { topicId, topicName } for single refresh
//                        OR  { all: true }             for full refresh
export async function POST(req: Request) {
  const body = await req.json()

  if (body.all) {
    // Full refresh — fetch all topics, re-brief each, regenerate pulse
    const { data: topics, error } = await supabaseAdmin.from('topics').select('id, name')
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const results = await Promise.allSettled(
      (topics ?? []).map(t => refreshOneTopic(t.id, t.name))
    )

    // Generate daily pulse from latest briefings
    const { data: briefings } = await supabaseAdmin
      .from('briefings')
      .select('topic_id, sentiment, sentiment_label, topics(name)')
      .order('refreshed_at', { ascending: false })

    const topicMoods: Array<{ name: string; sentiment: string; sentiment_label: string }> = []
    const seen = new Set<string>()
    for (const b of briefings ?? []) {
      const bRecord = b as Record<string, unknown>
      const topicsField = bRecord.topics as Record<string, unknown> | null
      if (!seen.has(bRecord.topic_id as string) && topicsField) {
        seen.add(bRecord.topic_id as string)
        topicMoods.push({
          name: topicsField.name as string,
          sentiment: bRecord.sentiment as string,
          sentiment_label: bRecord.sentiment_label as string,
        })
      }
    }

    if (topicMoods.length > 0) {
      const pulse = await generateDailyPulse(topicMoods)
      await supabaseAdmin.from('daily_pulse').insert(pulse)
    }

    return NextResponse.json({ refreshed: results.length })
  }

  // Single topic refresh
  const { topicId, topicName } = body
  if (!topicId || !topicName)
    return NextResponse.json({ error: 'topicId and topicName required' }, { status: 400 })

  const briefing = await refreshOneTopic(topicId, topicName)
  return NextResponse.json(briefing)
}

async function refreshOneTopic(topicId: string, topicName: string) {
  const briefingData = await fetchTopicBriefing(topicId, topicName)

  const { data, error } = await supabaseAdmin
    .from('briefings')
    .insert({ ...briefingData, refreshed_at: new Date().toISOString() })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

// GET /api/briefing — fetch latest daily pulse
export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('daily_pulse')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== 'PGRST116')
    return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json(data ?? null)
}
