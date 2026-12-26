import { ResearchActions } from '@/components/forum/interactions'
import type { Metadata } from 'next'
import Link from 'next/link'
import { EarningsExperiment } from './experiment'

export const metadata: Metadata = {
  title: 'Earnings calls and entry prices — ConvexPi',
  description: 'Check the four regressions in Koijen and Levy’s Table 7 and test how an entry price changes the return on an illustrative earnings trade.',
}

const link = 'underline underline-offset-4 text-teal-800'

export default function EarningsClock() {
  return <article className="mx-auto max-w-3xl px-5 py-12 space-y-8">
    <nav className="flex flex-wrap gap-4 text-sm">
      <Link href="/research#papers">← Paper exercises</Link>
      <Link href="/blog/ai-and-the-earnings-clock" className={link}>Read the walkthrough</Link>
    </nav>
    <header>
      <p className="text-xs uppercase tracking-widest font-semibold text-teal-800">Koijen and Levy · Table 7</p>
      <h1 className="mt-3 text-4xl sm:text-6xl font-serif text-balance">What did the AI rulebook add?</h1>
      <p className="mt-5 text-lg leading-relaxed">Koijen and Levy use earlier earnings calls to
        teach a model how to read later ones. Their best result also includes the gap between
        reported earnings and analysts’ expectations. Follow the two changes separately.</p>
    </header>
    <ResearchActions path="/research/earnings-clock" />
    <EarningsExperiment />
    <aside className="border-t pt-6 text-sm leading-relaxed space-y-4">
      <p>Ralph S. J. Koijen and Bradford Levy,{' '}
        <a href="https://bfi.uchicago.edu/wp-content/uploads/2026/07/BFI_WP_2026-100.pdf#page=37" className={link}>
          Assessing the Benefits of Optimized Agentic AI Systems for Asset Pricing</a>, July 2026.
        Table 7 reports the late sample from the fourth quarter of 2025.
        The exercise checks arithmetic on published estimates. A fresh regression would require the
        announcement data and model predictions.</p>
      <Link href="/research/earnings-revisions" className={link}>Read the earnings drift guide →</Link>
    </aside>
  </article>
}
