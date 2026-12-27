'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { invitation, sessionCalendar } from '@/lib/challenge-invite'

export function Invitation({ id, label, participant, sheet }: { id: string; label: string; participant: string; sheet: number }) {
  const url = 'https://www.convexpi.ai' + participant
  const message = invitation(label, url)
  const [copied, setCopied] = useState<'done' | 'manual' | null>(null)
  return <aside id="invite" className="scroll-mt-24 rounded-xl border bg-card p-5 text-center min-w-0">
    <h2 className="font-serif text-2xl">Join the challenge</h2>
    <p className="text-muted-foreground mt-1 text-sm">Scan to play on your own device.</p>
    <QRCodeSVG value={url} title={'Open the ' + label + ' challenge'} level="M" size={236} marginSize={4} className="mx-auto max-w-full h-auto my-2"/>
    <a className="block text-sm text-teal-800 hover:underline [overflow-wrap:anywhere]" href={participant} target="_blank" rel="noopener">convexpi.ai{participant}</a>
    <button type="button" className="mt-4 w-full inline-flex items-center justify-center gap-2 text-sm font-semibold bg-teal-800 text-white hover:bg-teal-900 rounded-lg py-3" onClick={async () => {
      try { await navigator.clipboard.writeText(message); setCopied('done') }
      catch { setCopied('manual') }
    }}>
      {copied === 'done' ? <Check size={16}/> : <Copy size={16}/>}
      <span aria-live="polite">{copied === 'done' ? 'Invitation copied' : 'Copy invitation'}</span>
    </button>
    {copied === 'manual' && <textarea readOnly className="w-full border rounded-lg p-2 text-sm mt-3" rows={7} aria-label="Copy invitation manually" onFocus={e => e.target.select()} value={message}/>}
    <p className="text-xs text-muted-foreground leading-relaxed my-4">The link stays on this study when the weekly challenge changes. Anyone can try it without signing in.</p>
    <div className="border-t py-4 text-left">
      <a className="text-sm font-semibold text-teal-800 hover:underline" target="_blank" rel="noopener" href={'/research/session-cards.pdf#page=' + sheet}>Participant cards · PDF ↗</a>
      <p className="mt-1 text-xs text-muted-foreground">Print page {sheet} for {label}. Two cards per sheet.</p>
    </div>
    <details className="border-t pt-4 text-left text-sm">
      <summary className="cursor-pointer font-medium">Plan a session for later</summary>
      <form className="mt-4 grid gap-3 min-w-0" onSubmit={event => {
        event.preventDefault()
        const input = event.currentTarget.elements.namedItem('start') as HTMLInputElement
        const start = new Date(input.value)
        if (start.getHours() !== Number(input.value.slice(11, 13))) {
          input.setCustomValidity('Choose a valid local time after the clock change.')
          input.reportValidity()
          return
        }
        const calendar = sessionCalendar(label, url, start)
        const a = document.createElement('a')
        a.href = URL.createObjectURL(new Blob([calendar], { type: 'text/calendar;charset=utf-8' }))
        a.download = 'convexpi-' + id + '.ics'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      }}>
        <label className="min-w-0">Start in your local time
          <input required type="datetime-local" name="start" max="9999-12-31T23:59" onChange={e => e.target.setCustomValidity('')} className="mt-2 w-full min-w-0 border p-2 rounded-md"/>
        </label>
        <p className="text-xs text-muted-foreground leading-relaxed">Download a 15-minute calendar event with the participant link. Add your meeting location and guests in your calendar. Nothing is sent here.</p>
        <button className="border rounded-lg py-2 text-sm font-medium text-teal-800 hover:bg-teal-50">Download calendar file ↓</button>
      </form>
    </details>
    <a className="mt-5 block lg:hidden text-sm font-medium text-teal-800 hover:underline" href="#guide">Back to the guide ↑</a>
  </aside>
}
