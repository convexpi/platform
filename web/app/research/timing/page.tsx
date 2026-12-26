import { ResearchActions } from '@/components/forum/interactions'
import Link from 'next/link'
import type { Metadata } from 'next'
import { HASH, PANEL } from '@/lib/timing-lab'
import { TimingLab } from './timing-lab'

export const metadata: Metadata = {
  title: 'When does the trade happen? — ConvexPi',
  description: 'Reproduce a timing discrepancy in industry momentum. Inspect the trades and explain what changed.',
}

export default function TimingPage() {
  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <nav className="text-sm text-muted-foreground flex gap-4 mb-7">
        <Link className="hover:underline" href="/research">← Research library</Link>
        <Link className="hover:underline" href="/curriculum">Curriculum</Link>
      </nav>
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-800">Lab exercise 2 · Industry momentum · 15–20 min</p>
        <h1 className="font-serif text-4xl sm:text-5xl mt-3">When does the trade happen?</h1>
        <p className="text-muted-foreground leading-relaxed max-w-2xl mt-4">
          Two analysts use the same returns and choose the same monthly portfolios. Both try to avoid
          trading on information that arrives too late. Will they earn the same daily returns?
        </p>
      </header>
    <ResearchActions path="/research/timing" />
      <TimingLab />
      <section className="mt-8 border-t pt-6 text-sm leading-relaxed" aria-labelledby="repeat">
        <h2 className="font-serif text-2xl mb-2" id="repeat">Reproduce it in Python</h2>
        <p>Save <a download href="/research/timing.py" className="underline">timing.py</a> and the{' '}
          <a download href={PANEL} className="underline">12-industry CSV</a> together. With Python, NumPy and pandas installed,
          run <code>python timing.py</code> in that folder. Compare both Sharpe values, the count of different returns
          and the short positions on May 1. The script runs offline.</p>
        <details className="mt-3 text-muted-foreground">
          <summary className="cursor-pointer text-foreground font-medium">Portfolio rules and file verification</summary>
          <p className="mt-2">At each calendar month-end, compound the prior 11 months of returns, skipping the month just ended.
            Buy the top three industries and short the bottom three with equal weights on each side.
            The full file supplies the history needed before 1999. Both runs exclude costs.</p>
          <p className="mt-2">Gross Sharpe is the mean daily spread divided by its sample standard deviation, multiplied by √252.
            Daily returns count as different when the absolute gap exceeds 10⁻⁸ + 10⁻⁵ × |B| in decimal units.
            The January 1999 split can precede publication.</p>
          <p className="mt-2">Exercise v1 uses the bundled Kenneth French industry file through April 30, 2026.
            Its original download date is unknown. Both implementations check its SHA-256 digest.</p>
          <code className="break-all text-xs">{HASH}</code>
        </details>
      </section>
      <p className="mt-6 text-sm">After saving your report, <Link className="underline" href="/research?study=industry#studies">
        test the next-session rule with trading costs</Link>.</p>
    </article>
  )
}
