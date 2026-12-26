import { ResearchActions } from '@/components/forum/interactions'
import Link from 'next/link'
import type { Metadata } from 'next'
import { selection, type Query } from '@/lib/compare-returns'
import { Explorer } from './explorer'

export const metadata: Metadata = {
  title: 'Compare replications on the same dates — ConvexPi',
  description: 'Pair two reconstructed portfolios, compare monthly returns and rolling Sharpe, and reproduce the results offline.',
}

export default async function ComparePage({ searchParams }: { searchParams: Promise<Query> }) {
  const initial = selection(await searchParams)
  return <article className="mx-auto px-4 max-w-5xl py-10">
    <nav className="flex flex-wrap gap-5 text-sm text-muted-foreground mb-7">
      <Link href="/research" className="hover:underline">← Research library</Link>
      <Link href="/research/publication" className="hover:underline">Before and after publication</Link>
      <Link href="/replications" className="hover:underline">All replications</Link>
    </nav>
    <header className="mb-6">
      <p className="text-xs font-semibold tracking-[0.16em] uppercase text-teal-800">Replication comparison</p>
      <h1 className="font-serif text-4xl sm:text-5xl mt-3">Two strategies, one calendar</h1>
      <p className="max-w-2xl mt-3 text-muted-foreground leading-relaxed">Choose a question or build your own pair.
        Compare returns in the same months, then change the dates to see which conclusions hold up.</p>
    </header>
    <ResearchActions path="/research/compare" />
    <Explorer key={JSON.stringify(initial)} initial={initial} />
  </article>
}
