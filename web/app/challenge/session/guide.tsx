'use client'

import { useEffect, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import type { WindowChallenge } from '@/lib/window-challenge'

const stages = [
  { name: 'Predict', minutes: 3 }, { name: 'Compare', minutes: 5 },
  { name: 'Discuss', minutes: 4 }, { name: 'Verify', minutes: 3 },
]
const link = 'text-sm font-semibold text-teal-800 hover:underline'
const primary = 'rounded-lg bg-brand-navy text-white hover:bg-teal-900 px-4 py-2.5 text-sm font-medium'

function Timer({ minutes }: { minutes: number }) {
  const duration = minutes * 60_000
  const [remaining, setRemaining] = useState(duration)
  const [deadline, setDeadline] = useState<number | null>(null)
  useEffect(() => {
    if (deadline === null) return
    const interval = setInterval(() => {
      const left = Math.max(0, deadline - Date.now())
      setRemaining(left)
      if (!left) setDeadline(null)
    }, 250)
    return () => clearInterval(interval)
  }, [deadline])
  const seconds = Math.ceil(remaining / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return <div className="flex flex-wrap items-center gap-3 text-sm">
    <span role="timer" aria-label="Time remaining" className="font-medium text-2xl tabular-nums">{pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}</span>
    <button className="inline-flex items-center gap-1.5 border border-white/40 hover:bg-white/10 rounded-lg px-3 py-2" onClick={() => {
      if (deadline !== null) {
        setRemaining(Math.max(0, deadline - Date.now()))
        setDeadline(null)
      } else {
        setRemaining(remaining || duration)
        setDeadline(Date.now() + (remaining || duration))
      }
    }}>{deadline !== null ? <><Pause size={15}/>Pause</> : <><Play size={15}/>{remaining && remaining < duration ? 'Resume' : 'Start timer'}</>}</button>
    <button className="p-2 rounded-lg hover:bg-white/10" aria-label="Reset timer" onClick={() => { setDeadline(null); setRemaining(duration) }}><RotateCcw size={16}/></button>
    <span role="status" className="text-[#edd097]">{!remaining && 'Time’s up'}</span>
  </div>
}

function Comparison({ run }: { run: WindowChallenge }) {
  const results = [[run.first, run.dropFirst], [run.last, run.dropLast]] as const
  return <>
    <h2 className="text-3xl font-serif">Removing {run.winner} had the larger effect</h2>
    <p>Start with the full sample of {run.count} {run.frequency} returns. Its gross Sharpe ratio was {run.baseline.toFixed(3)}.</p>
    <div className="grid grid-cols-2 gap-3">
      {results.map(([year, result]) => <div key={year} className="border p-3 sm:p-5 rounded-lg">
        <p className="text-sm text-muted-foreground">Omit {year}</p>
        <p className="font-serif text-3xl sm:text-4xl tabular-nums my-1">{result.score.toFixed(3)}</p>
        <p className="text-sm text-teal-800 font-medium">{result.delta > 0 ? 'Up' : 'Down'} {Math.abs(result.delta).toFixed(3)}</p>
        <p className="text-xs text-muted-foreground mt-2">{result.count} returns left</p>
      </div>)}
    </div>
    <p>Did each change come from the average return, the variability, or both? Check how much data each year contains. The sample runs from {run.start} to {run.end}.</p>
    <details className="text-sm">
      <summary className="font-semibold cursor-pointer text-teal-800">What if we remove both years?</summary>
      <p className="mt-2">That leaves {run.dropBoth.count} returns and a ratio of {run.dropBoth.score.toFixed(3)}. Recalculate the mean and standard deviation together. Adding the two separate changes can give a different answer.</p>
    </details>
  </>
}

export function Guide({ run, question, prompt }: { run: WindowChallenge; question: string; prompt: string }) {
  const [step, setStep] = useState(0)
  const { id, first, last } = run
  return <section className="min-w-0 scroll-mt-24" id="guide">
    <header className="rounded-t-xl bg-brand-navy text-white p-5 sm:p-8">
      <p className="text-xs text-[#edd097] uppercase tracking-widest font-semibold">Host guide · 15 minutes · {run.label}</p>
      <h1 className="text-3xl sm:text-[2.6rem] font-serif leading-tight my-4">{question}</h1>
      <Timer key={step} minutes={stages[step].minutes}/>
    </header>
    <div className="border border-t-0 bg-card rounded-b-xl">
      <nav aria-label="Session stages" className="grid grid-cols-4 text-center border-b">
        {stages.map(({name, minutes}, i) => <button key={name} aria-current={step === i ? 'step' : undefined} onClick={() => setStep(i)}
          className="text-xs sm:text-sm py-3 border-b-2 border-transparent aria-[current=step]:bg-teal-50 aria-[current=step]:border-teal-800 aria-[current=step]:text-teal-900 hover:bg-secondary">
          <span className="font-semibold">{name}</span><span className="block mt-1 text-xs">{minutes} min</span>
        </button>)}
      </nav>
      <div className="p-5 sm:p-8">
        <div aria-live="polite" className="space-y-4 leading-relaxed">
          {step === 0 && <>
            <h2 className="text-3xl font-serif">Which year matters more?</h2>
            <p>Share the participant link or show the QR code. Give everyone a moment to choose privately before comparing answers.</p>
            <blockquote className="pl-4 border-l-2 border-brand-gold font-serif text-xl sm:text-2xl">“The gross Sharpe ratio compares average return with how much returns vary, before costs. Would removing {first} or {last} change it more in either direction? Why?”</blockquote>
            <p className="text-sm text-muted-foreground">Each person sees the result after choosing. This timer runs only on your screen. You control when the group sees the comparison here.</p>
          </>}
          {step === 1 && <Comparison run={run}/>}
          {step === 2 && <>
            <h2 className="text-3xl font-serif">What would you test next?</h2>
            <p>Ask one person to explain the result and another to challenge their explanation. Use this question to connect the numbers to the study.</p>
            <blockquote className="pl-4 border-l-2 border-brand-gold font-serif text-xl sm:text-2xl">{prompt}</blockquote>
            <p>Choose a question to discuss in public or ask a volunteer to draft a finding with these numbers. Joining a team makes their username and task public.</p>
            <div className="flex flex-wrap gap-4">
              <a className={link} target="_blank" rel="noopener" href={'/challenge?study=' + id + '#discussion'}>Study discussion ↗</a>
              <a className={link} target="_blank" rel="noopener" href={'/teams?study=' + id + '&check=years'}>Prepare a team finding ↗</a>
            </div>
          </>}
          {step === 3 && <>
            <h2 className="text-3xl font-serif">Who can check the result?</h2>
            <p>Ask a second person to repeat one calculation independently. Agree on a time to compare notes if they need longer.</p>
            <p>Exclude {first}. Check for {run.dropFirst.count} returns. Divide their mean by the sample standard deviation and multiply by √{run.periods}. Does the ratio round to {run.dropFirst.score.toFixed(3)}?</p>
            <div className="flex flex-wrap gap-4">
              <a className={link} download href={'/research/notebooks/' + id + '.ipynb'}>Download notebook ↓</a>
              {id === 'amihud_illiquidity' && <a className={link} download href="/research/amihud-review-kit.zip">Offline exercise kit ↓</a>}
            </div>
            <p>Leave the method, dates and any differences on the team’s finding. Follow the thread for replies.</p>
            <a className={link} target="_blank" rel="noopener" href="/teams/reviews">Open review queue ↗</a>
          </>}
        </div>
        <div className="mt-6 border-t pt-5 flex items-center justify-between gap-2">
          {step ? <button className={link} onClick={() => setStep(step - 1)}>← Back</button> : <span className="text-sm text-muted-foreground">Step 1 of 4</span>}
          <button className={primary} onClick={() => setStep((step + 1) % stages.length)}>
            {['Reveal results →', 'Discuss →', 'Verify →', 'Start over'][step]}
          </button>
        </div>
      </div>
    </div>
  </section>
}
