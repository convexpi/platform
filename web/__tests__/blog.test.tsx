import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { articles, blogUrl, issueLabel } from '@/lib/blog'
import { scoreYears } from '@/lib/replication-sensitivity'
import archive from '@/public/research/study-results.json'
import { compareTiming, PANEL } from '@/lib/timing-lab'
import { GET } from '@/app/blog/feed.xml/route'
import { Figure } from '@/app/blog/figures'
import { generateStaticParams } from '@/app/blog/[slug]/page'
import { Bounds } from '@/app/research/false-discoveries/bounds'
import { rows } from '@/public/research/chen-table1.json'
import sitemap from '@/app/sitemap'

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    from: (name: string) => ({
      select: () => ({
        data: [],
        eq: (column: string, value: string) => ({
          data: name === 'posts' && column === 'status' && value === 'published'
            ? [{ slug: 'community-example', published_at: '2026-11-01' }] : [],
        }),
      }),
    }),
  }),
}))

describe('blog', () => {
  it('keeps weekly issue labels separate from publication and feed dates', () => {
    const issues = articles.filter(a => a.issueDate && a.date === '2026-12-24')
    expect(issues.map(post => issueLabel(post).date)).toEqual([
      '2026-12-24', '2026-12-17', '2026-12-10', '2026-12-03', '2026-11-26', '2026-11-19',
    ])
    expect(issueLabel({ ...issues[0], issueDate: undefined }).label).toBe('24 December 2026')
  })

  it('lists the same dated editorial articles in RSS, static routes and the sitemap', async () => {
    const response = GET()
    expect(response.headers.get('Content-Type')).toContain('application/rss+xml')
    const feed = new DOMParser().parseFromString(await response.text(), 'application/xml')
    expect(feed.querySelector('parsererror')).toBeNull()
    const items = Array.from(feed.querySelectorAll('item'))
    const paths = (await sitemap()).map(entry => new URL(entry.url).pathname)
    expect(paths).toContain('/blog')
    expect(paths).toContain('/research/false-discoveries')
    expect(paths).toContain('/projects/community-example')
    expect(items).toHaveLength(articles.length)
    expect(generateStaticParams().map(p => p.slug)).toEqual(articles.map(a => a.slug))
    expect(new Set(articles.map(a => a.slug)).size).toEqual(articles.length)
    for (const [i, post] of articles.entries()) {
      expect(post.slug).toMatch(/^[a-z0-9-]+$/)
      expect(paths).toContain('/blog/' + post.slug)
      expect(items[i].querySelector('link')?.textContent).toBe(blogUrl + '/' + post.slug)
      expect(items[i].querySelector('title')?.textContent).toBe(post.title)
      expect(items[i].querySelector('pubDate')?.textContent).toBe(new Date(post.date).toUTCString())
    }
  })

  it('reproduces the two equal periods and both year omissions in the article', () => {
    const years = archive.studies.fama_french_hml.years
    const score = scoreYears(years.filter(r => r.year >= 1994 && r.year <= 2009), 252)
    expect(score.score?.toFixed(3)).toBe('0.434')
    render(<Figure kind="value" />)
    expect(screen.getAllByText('-0.091').length).toBeGreaterThan(0)
    const select = screen.getByLabelText('Omit one year')
    expect(select).toHaveValue('2020')
    expect(screen.getByText('Without 2020').nextSibling).toHaveTextContent('0.093')
    fireEvent.change(select, { target: { value: '2022' } })
    expect(screen.getByText('Without 2022').nextSibling).toHaveTextContent('-0.257')
  })

  it('checks the five-attempt gains against the score archive', () => {
    render(<Figure kind="attempts" />)
    for (const gain of ['0.934', '0.087', '0.000']) expect(screen.getByText(gain)).toBeVisible()
  })

  it('checks the timing article against the April panel', () => {
    const run = compareTiming(readFileSync('public' + PANEL, 'utf8'))
    expect(run.days).toHaveLength(6873)
    expect(run.changed).toBe(5582)
    const may = run.days.find(d => d.date === '2000-05-01')!
    expect(may.monthly.shorts).toBe('NoDur, Durbl, Money')
    expect(may.session.shorts).toBe('NoDur, Durbl, Chems')
    expect([may.monthly, may.session].map(r => (r.value * 100).toFixed(4))).toEqual(['0.6233', '1.1033'])
    const june = run.days.find(d => d.date === '2000-06-01')!
    expect([june.monthly.signal, june.session.signal]).toEqual(['2000-04-30', '2000-05-31'])
  })
})

describe('paper walkthroughs', () => {
  it('reproduces the nine Python results and identifies all three rounding differences', () => {
    render(<Bounds />)
    expect(screen.getByText('9 of 9')).toBeVisible()
    const check = (key: 'calculated' | 'fromPrint') => {
      const actual = screen.getAllByRole('row').filter(row => row.querySelector('td'))
      expect(actual).toHaveLength(9)
      actual.forEach((tr, i) => {
        const [input, result, target] = tr.querySelectorAll('td')
        const row = rows[i]
        expect(input).toHaveTextContent(String(key === 'calculated' ? row.workbook : row.printed))
        expect(result).toHaveTextContent(row[key].toFixed(3) + '%')
        expect(target).toHaveTextContent(row.target + '%')
      })
    }
    check('calculated')
    fireEvent.click(screen.getByRole('button', { name: 'Printed table' }))
    check('fromPrint')
    expect(screen.getByText('6 of 9')).toBeVisible()
    expect(screen.getAllByText('Rounds to 17%')).toHaveLength(2)
    expect(screen.getByText('Rounds to 31%')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Workbook' }))
    expect(screen.getByText('9 of 9')).toBeVisible()
  })

  it('matches the worked examples in Chen’s Table 1 and keeps the bound within 100%', () => {
    render(<Figure kind="discoveries" />)
    expect(screen.getByText('25%')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: '23% pass' }))
    expect(screen.getByText('21.7%')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: '5% pass' }))
    expect(screen.getByText('100%')).toBeVisible()
    fireEvent.change(screen.getByRole('slider'), { target: { value: '50' } })
    expect(screen.getByText('10%')).toBeVisible()
  })

  it('scales eventual reversal magnitudes with opposite signs on the first day', () => {
    render(<Figure kind="reversals" />)
    expect(screen.getByText('29% · +29 bp')).toBeVisible()
    expect(screen.getByText('4% · −4 bp')).toBeVisible()
    fireEvent.change(screen.getByRole('slider'), { target: { value: '50' } })
    expect(screen.getByText('29% · +14.5 bp')).toBeVisible()
    expect(screen.getByText('4% · −2 bp')).toBeVisible()
  })

  it('pairs the correct Table 7 regressions when toggling the earnings surprise', () => {
    render(<Figure kind="earnings" />)
    expect(screen.getByText('14.1%')).toBeVisible()
    expect(screen.getByText('17.1%')).toBeVisible()
    expect(screen.getByText('Gain of 3.0 percentage points')).toBeVisible()
    fireEvent.click(screen.getByRole('checkbox'))
    expect(screen.getByText('10.3%')).toBeVisible()
    expect(screen.getByText('13.7%')).toBeVisible()
    expect(screen.getByText('Gain of 3.4 percentage points')).toBeVisible()
  })
})
