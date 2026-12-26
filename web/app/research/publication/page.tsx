import { ResearchActions } from '@/components/forum/interactions'
import type { Metadata } from 'next'
import Link from 'next/link'
import { firstYear, lastMonth, stamp, type Query } from '@/lib/compare-returns'
import { publicationOptions } from '@/lib/publication'
import { PublicationExplorer } from './explorer'

export const metadata: Metadata = {
  title: 'Before and after publication — ConvexPi',
  description: 'Compare annualized gross Sharpe ratios over equal periods around publication. Change the window or hold the set of strategies fixed.',
}

export default async function PublicationPage({ searchParams }: { searchParams: Promise<Query> }) {
  const initial = publicationOptions(await searchParams)
  return <article className="mx-auto max-w-5xl px-4 py-10">
    <nav className="flex flex-wrap gap-5 text-sm mb-8">
      <Link href="/research">← Research library</Link>
      <Link href="/replications">All replications</Link>
      <Link href="/research/compare">Compare two strategies</Link>
    </nav>
    <header className="max-w-3xl mb-7">
      <p className="text-xs font-semibold tracking-widest text-teal-800 uppercase">Before and after publication</p>
      <h1 className="mt-3 font-serif text-4xl sm:text-6xl text-balance">Which strategies lost ground after publication?</h1>
      <p className="mt-4 text-lg leading-relaxed">A strategy can weaken and still earn a positive average return.
        Compare equal stretches of time on either side of each paper, leaving out the year it appeared.</p>
    </header>
    <ResearchActions path="/research/publication" />
    <PublicationExplorer key={JSON.stringify(initial)} initial={initial} />
    <section className="mt-9 max-w-3xl space-y-4 text-sm leading-6">
      <h2 className="font-serif text-3xl">What changes when you look further back?</h2>
      <p>Try five years, then twenty. The longer window drops studies near either end of the data.
        Now keep the same strategies at every horizon and repeat. How much of the difference survives?</p>
      <p>For each paper we omit January through December of its publication year. Every other
        year must contain twelve monthly returns. We compound daily spreads within a month
        and use monthly spreads directly. Each annualized gross Sharpe ratio is the monthly mean
        divided by its sample standard deviation, multiplied by √12. We subtract the earlier
        ratio from the later one before rounding. The median gives each strategy one vote.</p>
      <p>The <Link href="/replications" className="underline">replication catalog</Link> uses the original return
        frequency, counts the publication year in the later period and lets the two samples differ in length.
        Trading costs are omitted here. Several portfolios share holdings, and some use proxies for the original
        signals. A decline could reflect market conditions, selection or prior circulation of a paper.
        This comparison cannot establish that publication caused it.</p>
      <p className="text-muted-foreground">Fixed monthly data from {firstYear}-01 through {lastMonth}, calculated {stamp} UTC.
        Six other catalog strategies use separate price histories.{' '}
        <a className="underline" href="/research/replications.json" download>Download source dates and input hashes</a>
      </p>
    </section>
  </article>
}
