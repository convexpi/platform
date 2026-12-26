import { ResearchActions } from '@/components/forum/interactions'
import type { Metadata } from 'next'
import Link from 'next/link'
import { source, sheet, sha256 } from '@/public/research/chen-table1.json'
import { Bounds } from './bounds'

export const metadata: Metadata = {
  title: 'Reproducing Chen’s false discovery bounds — ConvexPi',
  description: 'Rebuild all nine estimates in Andrew Chen’s Table 1 and see why rounding the inputs changes three results. Includes Python and data.',
}

const link = 'text-teal-800 underline underline-offset-4'

export default function FalseDiscoveries() {
  return <article className="mx-auto max-w-3xl px-5 py-12">
    <nav className="flex flex-wrap gap-4 text-sm">
      <Link href="/research#papers">← Paper exercises</Link>
      <Link href="/blog/how-many-signals-are-flukes" className={link}>Read the paper walkthrough</Link>
    </nav>
    <header className="mt-9">
      <p className="text-teal-800 text-xs uppercase tracking-widest font-semibold">Table 1 · Andrew Y. Chen</p>
      <h1 className="font-serif text-4xl sm:text-6xl mt-3 text-balance">Why do three estimates change when you check the math?</h1>
      <p className="mt-5 text-lg leading-relaxed">
        Chen asks how many apparent stock predictors could be false discoveries. Eight of nine
        studies give an estimated upper bound of 25% or less. Try rebuilding those bounds with
        the numbers you can see in the paper, then check the spreadsheet behind it.
      </p>
    </header>
    <ResearchActions path="/research/false-discoveries" />
    <Bounds />
    <section className="mt-9 border-t pt-7 space-y-4 leading-7">
      <h2 className="font-serif text-3xl">Where the denominator comes from</h2>
      <p>Suppose a signal has no predictive power. Chen assumes it has about a 5% chance of
        producing an absolute t-statistic above 2. If at least 20% of all signals pass that test,
        the estimated upper bound on the false discovery rate is 0.05 ÷ 0.20 = 25%.</p>
      <p>Panel A uses broad searches as a benchmark. Applying the result to published findings
        assumes researchers do at least as well as those searches at avoiding false discoveries.</p>
      <p>Panel B starts with published results. The unsuccessful attempts are missing.
        Chen models the distribution of absolute t-statistics as exponential and treats published
        signals as those above 2. Subtracting 2 from the published mean gives the estimated scale.
        The smaller that scale, the fewer signals the model predicts will pass.</p>
      <p className="rounded-lg bg-secondary px-4 py-3 text-sm">
        Estimated passing share = exp(−2 ÷ (mean |t| − 2))<br />
        Estimated upper bound = 5% ÷ passing share
      </p>
      <p>For the last study, changing 3.08 to 3.1 increases the estimated passing share.
        That lowers the bound by just over one percentage point. The conclusion about eight
        studies still holds with either set of inputs.</p>
    </section>
    <section className="mt-9 border-t pt-7 space-y-4 text-sm leading-relaxed">
      <h2 className="font-serif text-3xl">Check the workbook in Python</h2>
      <p>These calculations reproduce the arithmetic in <a className={link} href="https://arxiv.org/pdf/2206.15365v10#page=5">Table 1 of the November 2025 draft</a>,
        equations 7 and 9. They take the nine studies’ summary statistics as given. Rebuilding the
        underlying portfolios or the histogram in Figure 2 would require different data.</p>
      <div className="flex flex-wrap gap-x-6 gap-y-3 font-medium">
        <a className={link} download href="/research/chen_table1.py">Download Python</a>
        <a className={link} download href="/research/chen-table1.json">Inputs and results (JSON)</a>
        <a className={link} href={source}>Chen’s workbook (XLSX)</a>
      </div>
      <p>Run these commands in your download folder. The script retrieves the pinned workbook,
        verifies its checksum, reads column E of <code>{sheet}</code> and compares the results with
        column F before rounding. For offline use, install the dependency first and pass
        <code> ez-table.xlsx</code> after the script name.</p>
      <pre className="bg-secondary rounded-lg px-4 py-3 text-xs sm:text-sm overflow-auto"><code>{'python3 -m pip install openpyxl\npython3 chen_table1.py'}</code></pre>
      <details>
        <summary className="cursor-pointer">Source and checksum</summary>
        <p className="mt-2"><a className={link} href="https://github.com/chenandrewy/mostly-true/tree/c8d8ae080b8bb7835c3ab4454248a255fab27cd4">Andrew Y. Chen’s replication archive</a> · workbook SHA-256</p>
        <code className="break-all text-xs">{sha256}</code>
      </details>
      <p className="pt-4"><Link href="/research#attempts" className={link}>Try selecting the best of five strategies by chance →</Link></p>
    </section>
  </article>
}
