'use client'

import { useState, type ReactNode } from 'react'

type Entry = { text: string; costs: boolean; checked: boolean; comparable: boolean; row: ReactNode }

export function Catalog({ entries, children }: { entries: Entry[]; children: ReactNode }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const words = search.toLowerCase().trim().split(/\s+/)
  const shown = entries.filter(e => {
    if (filter === 'costs' && !e.costs || filter === 'checked' && !e.checked || filter === 'comparable' && !e.comparable) return false
    return words.every(w => e.text.toLowerCase().includes(w))
  })
  return <section aria-label="Strategy catalog">
    <div className="flex flex-wrap items-end gap-3 mb-4 text-sm">
      <label className="flex-1 min-w-48 text-xs font-medium">Find a replication
        <input type="search" placeholder="Strategy, paper or author" value={search}
          onChange={e => setSearch(e.target.value)} className="mt-1 block w-full bg-card border rounded-md p-2 text-sm font-normal" />
      </label>
      <label className="text-xs font-medium">Evidence
        <select className="block bg-card border rounded-md p-2 mt-1 text-sm font-normal" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All strategies</option>
          <option value="comparable">Matched months</option>
          <option value="costs">Cost estimate</option>
          <option value="checked">OSAP check</option>
        </select>
      </label>
      <span role="status" className="py-2 tabular-nums text-muted-foreground">{shown.length} of {entries.length}</span>
      {(search || filter !== 'all') && <button type="button" className="py-2 underline underline-offset-4"
        onClick={() => { setSearch(''); setFilter('all') }}>Clear filters</button>}
    </div>
    {shown.length === 0 ? <p className="rounded-md bg-card border p-5 text-sm">No replications match. Try a shorter search or clear the filters.</p>
      : <div className="overflow-x-auto">
        <table className="max-lg:block w-full text-sm border border-border rounded-lg overflow-hidden">
          {children}
          <tbody className="max-lg:block divide-y divide-border bg-card">{shown.map(e => e.row)}</tbody>
        </table>
      </div>}
  </section>
}
