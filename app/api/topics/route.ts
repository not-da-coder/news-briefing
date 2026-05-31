import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('topics')
    .select(`
      id, name, created_at,
      briefings (
        id, sentiment, sentiment_label, sentiment_emoji, headlines, refreshed_at
      )
    `)
    .order('created_at', { ascending: true })
    .order('refreshed_at', { ascending: false, foreignTable: 'briefings' })
    .limit(1, { foreignTable: 'briefings' })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Flatten: attach only the latest briefing per topic
  const topics = (data ?? []).map((t: Record<string, unknown>) => ({
    ...t,
    briefing: Array.isArray(t.briefings) ? (t.briefings[0] ?? null) : null,
    briefings: undefined,
  }))

  return NextResponse.json(topics)
}

export async function POST(req: Request) {
  const { name } = await req.json()
  if (!name?.trim()) return NextResponse.json({ error: 'Name required' }, { status: 400 })

  const { data, error } = await supabaseAdmin
    .from('topics')
    .insert({ name: name.trim() })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(req: Request) {
  const { id } = await req.json()
  const { error } = await supabaseAdmin.from('topics').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
