import { ResearchActions } from '@/components/forum/interactions'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Weights } from './weights'

export const metadata: Metadata = {
  title: 'How monthly tests weight daily reversals — ConvexPi',
  description: 'Reconstruct the timing weights in Appendix C of Asymmetric Reversals and see what changes when you remove the skipped day.',
}

const link = 'underline underline-offset-4 text-teal-800'

export default function ReversalTiming() {
  return <article className="mx-auto max-w-3xl px-5 py-12 space-y-8">
    <nav className="flex flex-wrap gap-4 text-sm">
      <Link href="/research#papers">← Paper exercises</Link>
      <Link href="/blog/reversals-on-two-clocks" className={link}>Read the walkthrough</Link>
    </nav>
    <header>
      <p className="text-teal-800 uppercase tracking-widest text-xs font-semibold">Asymmetric Reversals · Appendix C</p>
      <h1 className="mt-3 text-4xl sm:text-6xl font-serif text-balance">Where did the first day’s rebound go?</h1>
      <p className="mt-5 text-lg leading-relaxed">A stock drops on day 20 and bounces back on day 21.
        If the test starts measuring returns on day 22, it misses the rebound. Move the slider to
        one day, then remove the skip. How much of the monthly comparison can now capture a next-day move?</p>
    </header>
    <ResearchActions path="/research/reversal-timing" />
    <Weights />
    <section className="space-y-4 leading-7">
      <h2 className="font-serif text-3xl">One day gets one chance</h2>
      <p>The paper pairs 20 days of stock-specific shocks with 21 days of subsequent returns.
        Each pair has a lag equal to the return day minus the shock day. After the one-day skip,
        the shortest lag is two days. Removing the skip gives lag one just a single pair out of 420.</p>
      <p>With the skip, lags 21 and 22 each have 20 pairs. A response that persists for weeks
        can therefore dominate the monthly result even when the largest immediate response
        goes the other way. Try two full 21-day months to see the single peak in the authors’ simpler example.</p>
      <h2 className="font-serif text-3xl pt-3">Why two denominators?</h2>
      <p>Divide by 420 to find a lag’s share of all pairs in the paper’s calendar.
        Equation C.8 instead divides each count by 20. It averages across formation days
        and adds up returns over 21 holding days. Those coefficient weights sum to 21.</p>
      <p>The calculation assumes equally weighted formation days and adds daily returns without
        compounding. It recovers the timing weights in Figure 7. Estimating the response to positive
        and negative shocks also requires the authors’ stock-level data and regressions.</p>
    </section>
    <aside className="border-t pt-6 text-sm leading-relaxed space-y-4">
      <p>Federico Baldi-Lanfranchi, Pierre Collin-Dufresne and Kent Daniel,{' '}
        <a href="https://www.kentdaniel.net/papers/unpublished/BCD_20260922.pdf#page=74" className={link}>Asymmetric Reversals</a>,
        22 September 2026. See pages 35–36 and 72–74, especially equations C.7–C.9.</p>
      <p>The <Link className={link} href="/replications/jegadeesh_short_term_reversal">ConvexPi reversal portfolio</Link> uses{' '}
        <a className={link} href="https://mba.tuck.dartmouth.edu/pages/Faculty/ken.french/Data_Library/det_6_port_form_sz_pr_1_0_daily.html">Kenneth French’s daily sorts</a>.
        Those groups use recent total returns. They cannot isolate individual residual shocks.</p>
    </aside>
  </article>
}
