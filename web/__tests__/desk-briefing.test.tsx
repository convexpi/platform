import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Briefing } from '@/components/research-desk/briefing'
import { dismissBriefing, recordVisit } from '@/components/research-desk/visits'
import { newResearch, prepareVisit, standingsUpdate } from '@/lib/desk-briefing'
import type { Story } from '@/lib/research-desk'

vi.mock('@/components/research-desk/visits', () => ({
  recordVisit: vi.fn(async () => true), dismissBriefing: vi.fn(async () => true),
}))
afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

const study: Story = { kind: 'Study', date: '2026-12-25', href: '/research/study',
  title: 'Value and size', by: 'Research', topics: ['Value'], summary: '' }
const project: Story = { ...study, kind: 'Project', title: 'Returns by sector', href: '/projects/a', by: 'Jane', followed: true }
const archive: Story = { ...study, href: '/papers/old', archived: true }
const items = [study, project, archive]
const model = (id: string) => ({ id, name: id, days: 60, score: 1 })
const board = { date: '2026-12-21', models: [model('A'), model('B')] }
const first = prepareVisit(null, [study], board, '2026-12-25T10:00:00Z')
const second = prepareVisit(first, items, board, '2026-12-25T11:00:00Z')

describe('desk comparisons', () => {
  it('starts quietly and handles new work on the same date without counting archived bookmarks', () => {
    expect(newResearch([study], first, []).added).toEqual([])
    expect(standingsUpdate(first, board)).toBeNull()
    expect(newResearch(items, second, ['Value'])).toEqual({
      added: [project], followed: [project], matches: [project],
    })
    expect(second.latest.links).not.toContain(archive.href)
  })

  it('preserves a briefing across quick returns, then starts a new visit after 30 minutes', () => {
    const quick = prepareVisit(second, items, board, '2026-12-25T11:01:00Z')
    expect(newResearch(items, quick, []).added).toEqual([project])
    const later = prepareVisit(quick, items, board, '2026-12-25T11:31:00Z')
    expect(newResearch(items, later, []).added).toEqual([])
    const caughtUp = prepareVisit({ ...second, baseline: second.latest }, items, board, '2026-12-25T11:02:00Z')
    expect(newResearch(items, caughtUp, []).added).toEqual([])
  })

  it('only compares observed positions and ignores a missing or older scoreboard', () => {
    const moved = { date: '2026-12-22', models: [model('B'), model('A')] }
    expect(standingsUpdate(second, moved)).toBe('B rose from #2 to #1')
    expect(standingsUpdate(second, { ...moved, models: [model('C')] })).toBe('C entered at #1')
    expect(standingsUpdate(second, { ...board, date: moved.date })).toBe('A still leads')
    expect(standingsUpdate(second, { ...moved, date: '2026-12-20' })).toBeNull()
    expect(standingsUpdate(second, null)).toBeNull()
    expect(standingsUpdate(prepareVisit(null, items, null, second.seen_at), moved)).toBeNull()
  })

  it('waits for a visible tab, shows links, and only dismisses after a successful save', async () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    render(<Briefing userId="one" visit={second} items={items} topics={['Value']} board={board} />)
    expect(recordVisit).not.toHaveBeenCalled()
    visibility.mockReturnValue('visible')
    fireEvent(document, new Event('visibilitychange'))
    fireEvent(document, new Event('visibilitychange'))
    await waitFor(() => expect(screen.getByText('Mark as seen')).toBeEnabled())
    expect(recordVisit).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: /project from someone you follow/ }))
    expect(screen.getByRole('link', { name: /Returns by sector/ })).toHaveAttribute('href', project.href)
    fireEvent.click(screen.getByText('Mark as seen'))
    await waitFor(() => expect(screen.queryByText('Since your last visit')).toBeNull())
    expect(dismissBriefing).toHaveBeenCalledWith('one', second)
  })

  it('keeps links available when a stale tab cannot advance the account', async () => {
    vi.mocked(dismissBriefing).mockResolvedValueOnce(false)
    render(<Briefing userId="one" visit={second} items={items} topics={[]} board={board} />)
    await waitFor(() => expect(screen.getByText('Mark as seen')).toBeEnabled())
    fireEvent.click(screen.getByText('Mark as seen'))
    expect(await screen.findByRole('status')).toHaveTextContent('Refresh the desk')
    expect(screen.getByText('Since your last visit')).toBeVisible()
  })
})
