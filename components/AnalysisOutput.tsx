import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface AnalysisOutputProps {
  ticker: string
  analysis: string
  streaming: boolean
}

export function AnalysisOutput({ ticker, analysis, streaming }: AnalysisOutputProps) {
  return (
    <div className="mt-16 border-t border-neutral-800 pt-12">
      <div className="flex items-baseline gap-4 mb-10">
        {ticker && (
          <span className="font-mono text-amber-500 text-base font-bold tracking-wide">
            {ticker}
          </span>
        )}
        <span className="font-mono text-xs text-neutral-600 uppercase tracking-widest">
          Filing Digest
        </span>
        {streaming && (
          <span className="font-mono text-xs text-neutral-600 animate-pulse">
            — receiving…
          </span>
        )}
      </div>

      <div
        className="
          prose prose-invert max-w-none
          prose-h2:font-mono prose-h2:text-xs prose-h2:text-amber-500
          prose-h2:uppercase prose-h2:tracking-widest prose-h2:font-bold
          prose-h2:mb-5 prose-h2:mt-12 prose-h2:border-b prose-h2:border-neutral-800 prose-h2:pb-3
          prose-p:text-neutral-300 prose-p:leading-relaxed prose-p:font-serif prose-p:text-base
          prose-li:text-neutral-300 prose-li:font-serif prose-li:text-base prose-li:leading-relaxed
          prose-strong:text-neutral-100 prose-strong:font-semibold
          prose-hr:border-neutral-800
          prose-blockquote:border-l-amber-500 prose-blockquote:border-l-2
          prose-blockquote:text-neutral-400 prose-blockquote:font-mono prose-blockquote:text-sm
          prose-blockquote:not-italic prose-blockquote:pl-4
          prose-code:text-amber-400 prose-code:font-mono prose-code:text-sm
          prose-code:bg-transparent prose-code:before:content-none prose-code:after:content-none
        "
      >
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{analysis}</ReactMarkdown>
      </div>
    </div>
  )
}
