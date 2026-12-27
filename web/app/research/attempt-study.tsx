'use client'

import { AskResearch } from '@/components/forum/ask-research'
import { useSharedChoice } from '@/components/forum/use-shared-choice'
import snapshot from '@/public/research/attempts.json'
import { selectionHurdle } from '@/lib/lab-scoring'

const groups = Object.entries(snapshot.scores)
const sets = groups[0][1].length
const maxAttempts = groups[0][1][0].length

export function AttemptStudy() {
  const [count, setCount] = useSharedChoice('attempts',maxAttempts,Array.from({length:maxAttempts},(_,i)=>i+1))
  const deduction = selectionHurdle(count, snapshot.days)
  const rows = groups.map(([name, scores]) => {
    const gain = scores.reduce((sum, set) =>
      sum + (Math.max(...set.slice(0, count)) - set[0]), 0) / sets
    return { name, gain }
  })

  return (
    <section id="attempts" aria-labelledby="attempt-title" className="scroll-mt-24 my-12 border-y py-7">
      <p className="text-xs font-semibold tracking-widest uppercase text-teal-800">Lab experiment · Synthetic data</p>
      <h2 id="attempt-title" className="font-serif text-3xl mt-2">How much does picking the winner help?</h2>
      <p className="text-sm leading-relaxed max-w-2xl text-muted-foreground mt-3">
        Start with a random portfolio. Try fresh portfolios, small changes to the first one or exact copies.
        How much does the best holdout Sharpe improve over the first try when the market has no planted signals?
      </p>
      <div className="grid md:grid-cols-[1fr_2fr] gap-6 my-6 items-center">
        <div>
          <label htmlFor="attempt-count" className="font-medium text-sm flex justify-between">
            Attempts per set <span className="font-mono">{count}</span>
          </label>
          <input id="attempt-count" className="w-full accent-teal-700 mt-3" type="range"
            min="1" max={maxAttempts} step="1" value={count} onChange={e => setCount(Number(e.target.value))} />
          <div className="flex justify-between text-xs text-muted-foreground"><span>1</span><span>{maxAttempts}</span></div>
        </div>
        <div aria-live="polite" className="space-y-3 text-sm">
          {rows.map(({ name, gain }) => (
            <div key={name} className="grid grid-cols-[7.5rem_1fr_3rem] items-center gap-2">
              <span>{name}</span>
              <div aria-hidden className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full rounded-full bg-teal-700" style={{ width: `${gain * 100}%` }} />
              </div>
              <span className="font-mono text-right">{gain.toFixed(3)}</span>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">
            Mean Sharpe gain across {sets} sets. The Lab’s experimental deduction for {count === 1 ? 'one attempt' : `${count} attempts`} is {deduction.toFixed(3)}.
          </p>
        </div>
      </div>
      <p className="text-sm leading-relaxed">
        A copy gives you no new chance to find a lucky winner. The experimental deduction assumes independent
        attempts, so it can overcorrect for similar strategies. All sets share one market. A different market can change the result.
      </p>
      <div className="mt-4">
        <AskResearch path="/research" label="Ask about these attempts" view={'/research?attempts=' + count + '#attempts'}
          suggestion="How should the deduction change when the attempts are similar?"
          evidence={'Synthetic market · ' + count + ' attempts per set · Mean Sharpe gain across ' + sets + ' sets\n' +
            rows.map(r => r.name + ' ' + r.gain.toFixed(3)).join(' · ') + '\nExperimental deduction ' + deduction.toFixed(3)}/>
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium">Reproduce the calculation in Python</summary>
        <p className="my-3 leading-relaxed">
          We used a 200-stock practice market (seed 42), {snapshot.days} holdout returns and Lab v2. Each set
          uses five independent normal vectors (NumPy seed 1337). Small changes add one tenth of each
          new vector to the first. We center each vector, scale absolute weights to sum to one and hold the
          targets fixed after paying 10 basis points at entry.
        </p>
        <a className="underline" href="/research/attempts.json" download>Download the scores (JSON)</a>
        <p className="my-2">Run this code in the download folder. Move the slider to change the number of attempts.</p>
        <pre className="rounded-md bg-muted p-4 text-xs overflow-auto"><code>{`import json
from statistics import mean
with open("attempts.json") as f:
    scores = json.load(f)["scores"]
for name, sets in scores.items():
    gains = [max(s[:${count}]) - s[0] for s in sets]
    print(name, round(mean(gains), 3))`}</code></pre>
      </details>
    </section>
  )
}
