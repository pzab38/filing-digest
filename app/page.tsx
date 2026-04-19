'use client'

import { useState } from 'react'
import { FilingForm } from '@/components/FilingForm'
import { AnalysisOutput } from '@/components/AnalysisOutput'

export default function Home() {
  const [loading, setLoading] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [analysis, setAnalysis] = useState<string | null>(null)
  const [submittedTicker, setSubmittedTicker] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (pdf: File, transcript: string, ticker: string) => {
    setLoading(true)
    setStreaming(false)
    setError(null)
    setAnalysis(null)
    setSubmittedTicker(ticker)

    const formData = new FormData()
    formData.append('pdf', pdf)
    formData.append('transcript', transcript)
    if (ticker) formData.append('ticker', ticker)

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error || `Request failed (${res.status}).`)
        return
      }

      if (!res.body) {
        setError('No response body received.')
        return
      }

      setStreaming(true)
      setAnalysis('')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      const ERROR_PREFIX = '\x00ERR:'
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        buffer += chunk

        if (buffer.includes(ERROR_PREFIX)) {
          const errMsg = buffer.slice(buffer.indexOf(ERROR_PREFIX) + ERROR_PREFIX.length)
          setAnalysis(null)
          setError(errMsg || 'Analysis failed.')
          return
        }

        setAnalysis(buffer)
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
      setStreaming(false)
    }
  }

  return (
    <main className="min-h-screen px-6 py-16 max-w-3xl mx-auto">
      <header className="mb-14">
        <p className="font-mono text-xs text-amber-500 uppercase tracking-widest mb-4">
          Filing Digest
        </p>
        <h1 className="font-serif text-3xl text-neutral-100 font-normal leading-tight">
          10-Q × Earnings Call Analysis
        </h1>
        <p className="mt-3 font-mono text-sm text-neutral-600">
          Upload the filing. Paste the transcript. Get what neither shows alone.
        </p>
      </header>

      <FilingForm onSubmit={handleSubmit} loading={loading} />

      {error && (
        <div className="mt-8 font-mono text-sm text-red-400 border border-red-900/50 rounded-sm px-4 py-3">
          {error}
        </div>
      )}

      {loading && !streaming && (
        <div className="mt-14 font-mono text-sm text-neutral-600 animate-pulse">
          Uploading and analyzing…
        </div>
      )}

      {analysis !== null && (
        <AnalysisOutput
          ticker={submittedTicker}
          analysis={analysis}
          streaming={streaming}
        />
      )}
    </main>
  )
}
