export type Sentiment = 'bullish' | 'bearish' | 'neutral' | 'mixed' | 'doomsday'

export interface Headline {
  title: string
  summary: string       // ELI5 one-liner for collapsed view
  full_summary: string  // ELI5 full paragraph for expanded view
  source_url: string
  source_name: string
}

export interface TopicBriefing {
  id: string
  topic_id: string
  sentiment: Sentiment
  sentiment_label: string   // e.g. "Nervous", "Rallying"
  sentiment_emoji: string   // e.g. "😬", "🚀"
  headlines: Headline[]
  refreshed_at: string      // ISO timestamp
}

export interface Topic {
  id: string
  name: string
  created_at: string
  briefing?: TopicBriefing | null
}

export interface DailyPulse {
  id: string
  summary: string     // one sentence
  emoji: string
  created_at: string
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}
