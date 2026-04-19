'use client'

import { useRef, useState } from 'react'

interface FilingFormProps {
  onSubmit: (pdf: File, transcript: string, ticker: string) => void
  loading: boolean
}

export function FilingForm({ onSubmit, loading }: FilingFormProps) {
  const [ticker, setTicker] = useState('')
  const [transcript, setTranscript] = useState('')
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const canSubmit = !loading && pdfFile !== null && transcript.trim().length > 0

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (canSubmit) {
      onSubmit(pdfFile!, transcript, ticker)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    setPdfFile(file)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block font-mono text-xs text-amber-500 uppercase tracking-widest mb-2">
          Ticker{' '}
          <span className="text-neutral-600 normal-case tracking-normal">— optional</span>
        </label>
        <input
          type="text"
          value={ticker}
          onChange={(e) => setTicker(e.target.value.toUpperCase())}
          placeholder="NFLX"
          maxLength={10}
          className="w-28 bg-neutral-900 border border-neutral-800 text-neutral-100 font-mono text-sm px-3 py-2 rounded-sm focus:outline-none focus:border-amber-500 placeholder:text-neutral-700 transition-colors"
        />
      </div>

      <div>
        <label className="block font-mono text-xs text-amber-500 uppercase tracking-widest mb-2">
          10-Q Filing{' '}
          <span className="text-neutral-600 normal-case tracking-normal">— PDF</span>
        </label>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="font-mono text-xs uppercase tracking-widest px-4 py-2 border border-neutral-700 text-neutral-400 rounded-sm hover:border-amber-500 hover:text-amber-500 transition-colors"
          >
            {pdfFile ? 'Replace file' : 'Choose PDF'}
          </button>
          {pdfFile && (
            <span className="font-mono text-xs text-neutral-400 truncate max-w-xs">
              {pdfFile.name}{' '}
              <span className="text-neutral-600">
                ({(pdfFile.size / 1024 / 1024).toFixed(1)} MB)
              </span>
            </span>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      <div>
        <label className="block font-mono text-xs text-amber-500 uppercase tracking-widest mb-2">
          Earnings Call Transcript
        </label>
        <textarea
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="Paste the earnings call transcript here…"
          rows={20}
          className="w-full bg-neutral-900 border border-neutral-800 text-neutral-200 font-mono text-sm px-4 py-3 rounded-sm focus:outline-none focus:border-amber-500 placeholder:text-neutral-700 resize-y leading-relaxed transition-colors"
        />
      </div>

      <button
        type="submit"
        disabled={!canSubmit}
        className="font-mono text-xs uppercase tracking-widest px-6 py-3 bg-amber-500 text-neutral-950 font-bold rounded-sm hover:bg-amber-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Analyzing…' : 'Run Analysis'}
      </button>
    </form>
  )
}
