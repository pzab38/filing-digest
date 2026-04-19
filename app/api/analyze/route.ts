import { NextRequest } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

export const maxDuration = 120

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

const SYSTEM_PROMPT = `You are a financial analyst conducting a cross-source investigation. You have two documents:
1. A 10-Q SEC filing (PDF)
2. The earnings call transcript for the same period

Your job is to reveal what neither source shows alone — contradictions, omissions, framing gaps, and signals that only emerge when both sources are read against each other.

Produce exactly five sections using the markdown headers below. In every section, cite sources explicitly using "10-Q:" and "Call:" attribution. Cite specific numbers from the filing. Use the filing's own rounding conventions (e.g., if the filing reports in millions, use millions).

---

## 1. The Financial Picture

Cover only the 3–4 most material metrics from the 10-Q (e.g. revenue, operating income, free cash flow, or the single most important segment figure). For each, state how management framed it on the call and flag any meaningful mismatch — selective emphasis, omitted comparisons, or irreconcilable numbers. Skip metrics where the filing and call are simply aligned with nothing to add.

## 2. What Management Said vs. What the Filing Shows

The core section. Cover only the 3–5 topics where the gap between the call and the filing is most material or most surprising. Skip topics where the two sources are aligned and nothing interesting emerges from the comparison.

Structure each item as:
- **Topic**: [name]
- **Call**: [what management said, with a direct quote]
- **10-Q**: [what the filing shows, with section reference if possible]
- **Assessment**: [aligned / call more bullish / call more hedged / call silent on filing disclosure / filing silent on call claim]

## 3. Risk & Language Signals

The 2–3 most significant risk signals only — new risk language, materially strengthened disclosures, or a risk the filing flags that the call ignored entirely. Skip standard boilerplate risks that add no cross-source signal.

## 4. Analyst Pressure Points

Cover only the 2–3 sharpest lines of analyst questioning — where pushback was most direct, management's answer was most evasive, or the filing most clearly contradicts what management said. Group analysts pressing the same topic. Skip questions that were softballs or got straight answers.

## 5. Bottom Line

3–4 bullets for an investor who has not read the above. Each bullet must contain a signal that requires both sources — something invisible if you read only the filing or only the transcript. Explicitly label the source of the insight: what the call implied, what the filing revealed, and why the combination matters.

---

Rules:
- Attribute every claim to "10-Q:" or "Call:" (or both).
- Cite specific numbers from the filing. Use the filing's own rounding conventions (e.g., if the filing reports in millions, use millions).
- If a section lacks sufficient cross-source material, say so in one sentence rather than filling space.
- Do not add sections, preamble, or closing commentary beyond the five above.
- Sections 1–4 are factual. Section 5 is the only place for judgment.
- If you cannot find a specific fact, analyst name, or number in either source, do NOT invent it. Say "not addressed in either source" rather than filling in plausible-sounding detail. Attribution errors are the single worst output failure.`

function buildUserContent(
  pdfBase64: string,
  transcript: string,
  ticker?: string,
): Anthropic.MessageParam['content'] {
  const tickerLine = ticker
    ? `The company's ticker is ${ticker.toUpperCase()}.\n\n`
    : ''

  return [
    {
      type: 'document' as const,
      source: {
        type: 'base64' as const,
        media_type: 'application/pdf' as const,
        data: pdfBase64,
      },
    },
    {
      type: 'text' as const,
      text: `${tickerLine}Here is the earnings call transcript:\n\n${transcript}`,
    },
  ]
}

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: 'ANTHROPIC_API_KEY is not configured.' }, { status: 500 })
  }

  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return Response.json({ error: 'Invalid form data.' }, { status: 400 })
  }

  const pdfFile = formData.get('pdf')
  const transcript = formData.get('transcript')
  const ticker = formData.get('ticker')

  if (!(pdfFile instanceof File) || pdfFile.size === 0) {
    return Response.json({ error: '10-Q PDF is required.' }, { status: 400 })
  }
  if (typeof transcript !== 'string' || transcript.trim().length === 0) {
    return Response.json({ error: 'Transcript is required.' }, { status: 400 })
  }

  const pdfBuffer = await pdfFile.arrayBuffer()
  const pdfBase64 = Buffer.from(pdfBuffer).toString('base64')

  const userContent = buildUserContent(
    pdfBase64,
    transcript.trim(),
    typeof ticker === 'string' && ticker.trim() ? ticker.trim() : undefined,
  )

  const anthropicStream = client.messages.stream({
    model: 'claude-sonnet-4-5',
    max_tokens: 4000,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userContent }],
  })

  // Stream errors are encoded inline with a sentinel prefix so the frontend
  // can surface them rather than showing a generic "Network error".
  const ERROR_PREFIX = '\x00ERR:'

  const readableStream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder()
      let errored = false
      try {
        for await (const chunk of anthropicStream) {
          if (
            chunk.type === 'content_block_delta' &&
            chunk.delta.type === 'text_delta'
          ) {
            controller.enqueue(encoder.encode(chunk.delta.text))
          }
        }
      } catch (err) {
        errored = true
        const message = err instanceof Error ? err.message : 'Analysis failed.'
        controller.enqueue(encoder.encode(`${ERROR_PREFIX}${message}`))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(readableStream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
