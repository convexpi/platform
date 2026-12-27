import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { discussion, isArea, validForumReturn } from '@/lib/forum'
import { loginDestination } from '@/lib/login-destination'
import { catalog } from '@/lib/forum-research'
import { Voting } from '@/components/forum/interactions'
import { participate } from '@/app/forum/actions'
import { Message } from '@/components/forum/message'

const refresh = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({refresh}) }))
vi.mock('@/app/forum/actions', () => ({ participate: vi.fn() }))

describe('community entry points', () => {
  it('returns to the right research, room or question after sign-in', () => {
    const destinations = ['/forum', '/forum?room=research', '/forum?area=start', '/forum?view=research',
      '/forum?thread=a4bf38b8-c939-4cf7-879d-b5ae408fb621', discussion('/research/publication')]
    for (const path of destinations) expect(loginDestination(path)).toBe(path)
  })
  it('rejects unexpected rooms and external redirects', () => {
    expect(isArea('constructor')).toBe(false)
    for (const path of ['//external.example', '/forum?room=wrong', '/forum?room=start&next=/dashboard',
      '/forum?thread=one', '/forum?research=https://example.com', '/forum?research=/papers/../../other']) {
      expect(validForumReturn(path)).toBe(false)
      expect(loginDestination(path)).toBe('/')
    }
  })
  it('has unique paths for the supported research collections', () => {
    expect(new Set(catalog.map(r => r.path)).size).toBe(catalog.length)
    for (const item of catalog) expect(validForumReturn(discussion(item.path))).toBe(true)
    expect(catalog.map(r => r.kind)).toEqual(expect.arrayContaining(['Study', 'Replication', 'Paper guide', 'Factor']))
  })
})

describe('social controls', () => {
  it('uses the confirmed score and allows undoing a vote', async () => {
    const respond = vi.mocked(participate)
    respond.mockResolvedValueOnce({ vote: { mine: 1, score: 7 } }).mockResolvedValueOnce({ vote: { mine: 0, score: 6 } })
    render(<Voting target="/research/timing" initial={{ mine: -1, score: 5 }} login={null} label="study" />)
    const up = screen.getByRole('button', { name: 'Upvote study' })
    fireEvent.click(up)
    expect(await screen.findByText('7')).toBeVisible()
    expect(up).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(up)
    await waitFor(() => expect(screen.getByText('6')).toBeVisible())
    expect(respond).toHaveBeenLastCalledWith({ type: 'vote', target: '/research/timing', value: 0 })
  })
  it('refreshes author credit when an answer crosses the two-vote threshold', async () => {
    const respond = vi.mocked(participate)
    respond.mockResolvedValueOnce({ vote: { mine: 1, score: 2 } }).mockResolvedValueOnce({ vote: { mine: 0, score: 1 } })
    render(<Voting answer target="answer" initial={{ mine: 0, score: 1 }} login={null} label="response" />)
    const up = screen.getByRole('button', {name: 'Upvote response'})
    fireEvent.click(up)
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    fireEvent.click(up)
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(2))
  })
  it('keeps the score on failure and tells the reader', async () => {
    vi.mocked(participate).mockResolvedValueOnce({ error: 'Please retry.' })
    render(<Voting target="/research/timing" initial={{ mine: 0, score: 5 }} login={null} label="study" />)
    fireEvent.click(screen.getByRole('button', {name: 'Downvote study'}))
    expect(await screen.findByRole('alert')).toHaveTextContent('Please retry.')
    expect(screen.getByText('5')).toBeVisible()
  })
  it('renders text literally and distinguishes external links', () => {
    render(<Message body={'<b>hello</b> https://example.com/notes'} />)
    expect(screen.getByText('<b>hello</b>')).toBeVisible()
    expect(screen.getByRole('link')).toHaveAttribute('rel', 'noopener noreferrer nofollow ugc')
  })
})
