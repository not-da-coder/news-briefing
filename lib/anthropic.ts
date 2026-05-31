import Anthropic from '@anthropic-ai/sdk'
import type { Sentiment, Headline, TopicBriefing } from './types'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SENTIMENT_MAP: Record<string, { emoji: string; label: string; sentiment: Sentiment }> = {
  bullish:  { emoji: '🚀', label: 'Rallying',  sentiment: 'bullish'  },
  bearish:  { emoji: '😬', label: 'Nervous',   sentiment: 'bearish'  },
  neutral:  { emoji: '🦉', label: 'Quiet',     sentiment: 'neutral'  },
  mixed:    { emoji: '🤔', label: 'Mixed bag',  sentiment: 'mixed'    },
  doomsday: { emoji: '💀', label: 'Doomsday',  sentiment: 'doomsday' },
}

export async function fetchTopicBriefing(
  topicId: string,
  topicName: string
): Promise<Omit<TopicBriefing, 'id' | 'refreshed_at'>> {
  const prompt = `You are a friendly morning news assistant. Search the web for the latest news (last 24–48 hours) about: "${topicName}".

Return a JSON object with this exact shape (no markdown fences, raw JSON only):
{
  "sentiment": "bullish" | "bearish" | "neutral" | "mixed" | "doomsday",
  "headlines": [
    {
      "title": "Short punchy headline",
      "summary": "One ELI5 sentence (max 20 words, plain English, no jargon)",
      "full_summary": "2–3 ELI5 sentences explaining what happened, why it matters, and what it means for regular people. Casual, warm tone.",
      "source_url": "https://...",
      "source_name": "Publisher name"
    }
  ]
}

Rules:
- Include 2–3 headlines max (pick the most important)
- ELI5 means explain like I'm five — zero jargon, use analogies
- sentiment must reflect the overall mood of the news
- source_url must be real URLs from your search results
- Return ONLY the JSON, nothing else`

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1500,
    tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 } as never],
    messages: [{ role: 'user', content: prompt }],
  })

  // Extract text content from response (may follow tool use blocks)
  let jsonText = ''
  for (const block of response.content) {
    if (block.type === 'text') {
      jsonText = block.text.trim()
      break
    }
  }

  // Strip accidental markdown fences
  jsonText = jsonText.replace(/^```json?\n?/, '').replace(/\n?```$/, '').trim()

  let parsed: { sentiment: string; headlines: Headline[] }
  try {
    parsed = JSON.parse(jsonText)
  } catch {
    // Fallback if model wrapped in extra text
    const match = jsonText.match(/\{[\s\S]*\}/)
    if (!match) throw new Error(`Could not parse briefing JSON for ${topicName}`)
    parsed = JSON.parse(match[0])
  }

  const sentimentKey = parsed.sentiment in SENTIMENT_MAP ? parsed.sentiment : 'neutral'
  const { emoji, label, sentiment } = SENTIMENT_MAP[sentimentKey]

  return {
    topic_id: topicId,
    sentiment,
    sentiment_label: label,
    sentiment_emoji: emoji,
    headlines: parsed.headlines ?? [],
  }
}

export async function generateDailyPulse(
  topics: Array<{ name: string; sentiment: string; sentiment_label: string }>
): Promise<{ summary: string; emoji: string }> {
  const topicList = topics.map(t => `- ${t.name}: ${t.sentiment_label}`).join('\n')

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 200,
    messages: [
      {
        role: 'user',
        content: `Here are today's topic moods:\n${topicList}\n\nWrite ONE casual sentence (max 20 words) summarising the overall day — which topics stand out, and what's the general vibe? Also pick ONE dominant emoji that captures the overall mood.\n\nReturn raw JSON only:\n{"summary": "...", "emoji": "..."}`,
      },
    ],
  })

  const text = (response.content[0] as { type: string; text: string }).text.trim()
  const clean = text.replace(/^```json?\n?/, '').replace(/\n?```$/, '').trim()
  try {
    return JSON.parse(clean)
  } catch {
    return { summary: 'Mix of news across your topics today — tap a card to dive in.', emoji: '📰' }
  }
}

export async function chatWithContext(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  topicsContext: string
): Promise<string> {
  const systemPrompt = `You are a casual, friendly news assistant helping someone understand their morning briefing. Current topics being tracked: ${topicsContext}.

Keep answers short, warm, and ELI5. Use web search when you need fresh info. If the user asks to add a topic, respond with JSON: {"action": "add_topic", "name": "Topic Name"}.`

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 800,
    system: systemPrompt,
    tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 2 } as never],
    messages,
  })

  for (const block of response.content) {
    if (block.type === 'text') return block.text
  }
  return 'Hmm, something went sideways on my end. Try again?'
}
