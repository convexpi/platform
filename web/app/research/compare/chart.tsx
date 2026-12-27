'use client'

import { AskResearch } from '@/components/forum/ask-research'
import { useSharedChoice } from '@/components/forum/use-shared-choice'
import type { compare } from '@/lib/compare-returns'

const fmt = (v: number | null) => v == null ? '—' : v.toFixed(2)

export function Chart({ points, left, right, view, summary }: {
  points: ReturnType<typeof compare>['rolling']; left: string; right: string; view: string; summary: string
}) {
  const [cursor, setCursor] = useSharedChoice('cursor', points.length - 1, points.map((_, i) => i))
  const point = points[cursor]
  const values = points.flatMap(p => [p.a ?? 0, p.b ?? 0])
  const max = Math.max(1, Math.ceil(Math.max(...values)))
  const min = Math.min(-1, Math.floor(Math.min(...values)))
  const x = (i: number) => 6 + i * 708 / (points.length - 1)
  const y = (v: number) => 7 + 196 * (max - v) / (max - min)
  function path(key: 'a' | 'b') {
    return points.map((p, i) => p[key] === null ? '' :
      `${i && points[i - 1][key] !== null ? 'L' : 'M'}${x(i).toFixed(2)},${y(p[key]).toFixed(2)}`).join(' ')
  }

  return <figure id="rolling" className="border-t pt-5 mt-5 scroll-mt-24">
    <figcaption>
      <h2 className="text-xl font-serif">How stable was the spread?</h2>
      <p className="text-xs text-muted-foreground mt-1">Annualized gross Sharpe over the trailing 36 months. Move along the chart or use the slider to inspect a window.</p>
    </figcaption>
    <div className="mt-4 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm tabular-nums font-medium">
      <span className="text-teal-800"><span className="inline-block w-5 border-t-[3px] mr-1 align-middle" /> A · {left} {fmt(point.a)}</span>
      <span className="text-amber-800"><span className="inline-block w-5 border-t-[3px] border-dashed mr-1 align-middle" /> B · {right} {fmt(point.b)}</span>
      <span className="ml-auto font-mono text-xs">{point.month}</span>
    </div>
    <div className="mt-3 relative pl-7">
      {[max, 0, min].map(v => <span key={v} className="absolute left-0 text-xs text-muted-foreground -translate-y-1/2 tabular-nums"
        style={{ top: (y(v) * 100 / 210) + '%' }}>{v}</span>)}
      <svg className="w-full h-44 sm:h-56 cursor-crosshair touch-pan-y" viewBox="0 0 720 210" preserveAspectRatio="none"
        role="img" aria-label={`Rolling Sharpe for ${left} and ${right}. Exact monthly values in the table below.`}
        onPointerMove={e => {
          const box = e.currentTarget.getBoundingClientRect()
          const t = ((e.clientX - box.left) * 720 / box.width - 6) / 708
          setCursor(Math.round(Math.max(0, Math.min(1, t)) * (points.length - 1)))
        }}>
        {[max, 0, min].map(v => <line key={v} x1="6" x2="714" y1={y(v)} y2={y(v)} stroke={v ? '#dde4e5' : '#9aa7b0'} />)}
        <line x1={x(cursor)} x2={x(cursor)} y1="0" y2="210" stroke="#82909a" strokeDasharray="3 4" />
        {(['a', 'b'] as const).map(key => <g key={key} color={key === 'a' ? '#07756b' : '#a25912'}>
          <path d={path(key)} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke"
            strokeLinejoin="round" strokeDasharray={key === 'b' ? '6 3' : undefined} />
          {point[key] != null && <circle cx={x(cursor)} cy={y(point[key])} r="5" fill="currentColor" stroke="white" />}
        </g>)}
      </svg>
    </div>
    <div className="ml-7 flex justify-between text-xs tabular-nums text-muted-foreground">
      {[0, Math.floor(points.length / 2), points.length - 1].map(i => <span key={i}>{points[i].month}</span>)}
    </div>
    <input type="range" min={0} max={points.length - 1} value={cursor} onChange={e => setCursor(Number(e.target.value))}
      aria-label="Rolling window end" aria-valuetext={`${point.month}, A ${fmt(point.a)}, B ${fmt(point.b)}`}
      className="block mt-2 w-full accent-teal-800 cursor-pointer" />
    <div className="mt-4">
      <AskResearch label="Ask about this window" path="/research/compare" view={view + '&cursor=' + cursor + '#rolling'}
        suggestion={'How should I interpret the 36-month window ending ' + point.month + '?'}
        evidence={'36-month gross Sharpe through ' + point.month + '\n' + left + ' ' + fmt(point.a) + ' · ' + right + ' ' + fmt(point.b) +
          '\nFull comparison · ' + summary}/>
    </div>
    <details className="mt-3 text-xs">
      <summary className="cursor-pointer underline underline-offset-4">Monthly rolling Sharpe values</summary>
      <div className="max-h-56 overflow-auto mt-2" tabIndex={0}>
        <table className="w-full text-right tabular-nums">
          <thead className="sticky top-0 bg-secondary"><tr><th className="p-2 text-left">End</th><th>A · {left}</th><th>B · {right}</th></tr></thead>
          <tbody>{points.map(p => <tr key={p.month} className="border-b">
            <td className="py-1 text-left">{p.month}</td><td>{fmt(p.a)}</td><td>{fmt(p.b)}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </details>
  </figure>
}
