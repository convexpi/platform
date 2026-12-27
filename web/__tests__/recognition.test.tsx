import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CreditList, Recognition } from '@/components/forum/recognition'
import { badgesFor, type RepRow } from '@/lib/reputation'

describe('research recognition', () => {
  it('recognizes every review outcome without stacking lower tiers', () => {
    for (const [count, name] of [[1,'Reviewer'],[3,'Regular reviewer'],[10,'Senior reviewer']] as const) {
      expect(badgesFor({ n_reviews:count } as RepRow).map(b=>b.label)).toEqual([name])
    }
  })
  it('keeps a community badge when an answer is also accepted and shows its total once', () => {
    const row = { n_accepted:1, n_popular:1, reputation:5 } as RepRow
    expect(badgesFor(row).map(b=>b.label)).toEqual(['Community pick','Helper'])
    render(<Recognition row={row}/>)
    expect(screen.getByText('5 rep')).toBeVisible()
    expect(screen.getByRole('link')).toHaveAttribute('href','/contributors#rules')
  })
  it('links to specific answers and distinguishes reviews without point awards', () => {
    const item = { thread_id:'question', title:'Which dates?', username:'reader', review_outcome:'different' as const }
    render(<CreditList showAuthors items={[
      { ...item, answer_id:'review', points:0 },
      { ...item, answer_id:'reply', title:'What changed?', review_outcome:null, points:3 },
    ]}/>)
    expect(screen.getByText('Review · Different result')).toBeVisible()
    expect(screen.queryByText(/\+0 rep/)).toBeNull()
    expect(screen.getByText('Community pick · +3 rep')).toBeVisible()
    expect(screen.getByText('Which dates? →')).toHaveAttribute('href','/forum?thread=question&answer=review#entry-review')
    expect(screen.getAllByText('@reader')[0]).toHaveAttribute('href','/profile/reader')
  })
})
