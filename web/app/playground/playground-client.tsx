'use client'

import { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { PyodideRunner } from '@/components/pyodide-runner'

interface Example { name: string; blurb: string; id: string; colab: string }

const COLAB = 'https://colab.research.google.com/github/convexpi/lab/blob/main'

const EXAMPLES: Example[] = [
  {
    name: 'Value (HML)',
    blurb: 'Reconstruct the value factor from the 6 size×B/M building-block portfolios',
    colab: `${COLAB}/notebooks/factor_reconstruction.ipynb`,
    id: 'value',
  },
  {
    name: 'Size (SMB)',
    blurb: 'Reconstruct the size factor from the same 6 portfolios (small minus big)',
    colab: `${COLAB}/notebooks/factor_reconstruction.ipynb`,
    id: 'size',
  },
  {
    name: 'Momentum (WML)',
    blurb: 'Reconstruct momentum from the 6 size×prior-return portfolios (winners minus losers)',
    colab: `${COLAB}/notebooks/factor_reconstruction.ipynb`,
    id: 'momentum',
  },
  {
    name: 'Industry momentum',
    blurb: 'FORM a long-short book by ranking the 12 industries each month (rebalanced)',
    colab: 'https://colab.research.google.com/github/convexpi/replications/blob/main/notebooks/moskowitz_grinblatt_industry_momentum.ipynb',
    id: 'industry',
  },
]

export function Playground({ examples, initial }: { examples: Record<string, string>; initial?: string }) {
  const [idx, setIdx] = useState(() => Math.max(0, EXAMPLES.findIndex(e => e.id === initial)))
  const ex = EXAMPLES[idx]
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((e, i) => (
          <button
            key={e.name}
            onClick={() => setIdx(i)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors text-left ${
              i === idx
                ? 'bg-foreground text-background border-foreground'
                : 'border-border text-muted-foreground hover:border-foreground hover:text-foreground'
            }`}
            title={e.blurb}
          >
            {e.name}
          </button>
        ))}
      </div>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs text-muted-foreground">{ex.blurb}</p>
        <a
          href={ex.colab}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
        >
          <ExternalLink className="h-3 w-3" /> Open in Colab (full data)
        </a>
      </div>
      {/* key forces a fresh editor when switching examples */}
      <PyodideRunner key={idx} initialCode={examples[ex.id]} />
    </div>
  )
}
