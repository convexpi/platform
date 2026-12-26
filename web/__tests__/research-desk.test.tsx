import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Home from '@/app/page'
import { setPreference } from '@/components/research-desk/preferences'
import { Desk } from '@/components/research-desk/desk'
import { ResearchHome } from '@/components/research-desk/home'
import { loginDestination } from '@/lib/login-destination'
import { cumulative, filterFeed, forecastBoard, type Score, type Story } from '@/lib/research-desk'
import { createClient } from '@/lib/supabase/server'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock('@/components/research-desk/preferences', () => ({ setPreference: vi.fn() }))
vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))

describe('homepage routing', () => {
  it('uses the desk for a signed-in user and the public homepage for visitors', async () => {
    const query = {
      select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({ data: [] }),
    }
    const getUser = vi.fn().mockResolvedValueOnce({ data: { user: { id: 'reader' } } })
      .mockResolvedValueOnce({ data: { user: null } })
    const from = vi.fn(() => query)
    vi.mocked(createClient).mockResolvedValue({ auth: { getUser }, from } as unknown as Awaited<ReturnType<typeof createClient>>)
    const home = await Home()
    expect(home.type).toBe(ResearchHome)
    expect(home.props.userId).toBe('reader')
    expect(from).not.toHaveBeenCalled()
    expect((await Home()).type).toBe('div')
    expect(from).toHaveBeenCalledWith('posts')
  })

  it('lands on home except for explicit dashboard or classroom destinations', () => {
    for (const path of [null, '/', '//external.example', 'https://external.example', '/classroom/../admin']) {
      expect(loginDestination(path)).toBe('/')
    }
    for (const path of ['/dashboard', '/classroom/join', '/classroom/fall-26/submit']) {
      expect(loginDestination(path)).toBe(path)
    }
  })
})

const story: Story = { title: 'Timing test', date: '2026-12-20', summary: 'Lagged returns',
  by: 'Research', kind: 'Notebook', topics: ['Reversal'], href: '/test.ipynb' }
const project: Story = { ...story, kind: 'Project', href: '/projects/a', title: 'Risk', topics: [], followed: true }
const items = [story, project]

describe('research feed', () => {
  it('combines followed authors with chosen topics and searches within a view', () => {
    expect(filterFeed(items, 'Following', '', [], [])).toEqual([project])
    expect(filterFeed(items, 'Following', '', [], ['Reversal'])).toEqual(items)
    expect(filterFeed(items, 'Studies', ' REVERSAL lagged  ', [], [])).toEqual([story])
    expect(filterFeed(items, 'Projects', 'reversal', [], [])).toEqual([])
  })

  function desk(preferences: { saved: string[]; topics: string[] } | null) {
    return render(<Desk userId="reader" today="2026-12-26" items={items} preferences={preferences}
      factors={[]} month="2026-10" board={null} chart={[]} partial={false}
      daily={{ label: 'Value', question: 'What changed?', href: '/replications/value' }} />)
  }
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

  it('keeps older work in the saved list in bookmark order, separate from new releases', () => {
    const archived = { ...story, archived: true }
    const saved = [project.href, archived.href]
    expect(filterFeed([archived, project], 'Latest', '', saved, [])).toEqual([project])
    expect(filterFeed([archived, project], 'Saved', '', saved, [])).toEqual([project, archived])
  })

  it('loads account choices and confirms each individual change before showing it', async () => {
    desk({ saved: [story.href], topics: ['Reversal'] })
    click('Following')
    expect(screen.getAllByRole('article')).toHaveLength(2)
    click('Saved (1)')
    click('Remove bookmark for Timing test')
    expect(setPreference).toHaveBeenCalledWith('reader', 'saved', story.href, false)
    expect(await screen.findByText('Your reading list is empty')).toBeInTheDocument()
    click('Latest')
    click('Bookmark Timing test')
    expect(await screen.findByRole('button', { name: 'Saved (1)' })).toBeInTheDocument()
    click('My topics (1)')
    fireEvent.click(screen.getByRole('button', { name: 'Reversal', pressed: true }))
    expect(setPreference).toHaveBeenCalledWith('reader', 'topics', 'Reversal', false)
    await screen.findByRole('button', { name: 'My topics' })
    click('View following →')
    expect(screen.getAllByRole('article')).toHaveLength(1)
  })

  it('retains a bookmark when its removal fails and lets readers retry', async () => {
    vi.mocked(setPreference).mockRejectedValueOnce(new Error('Disconnected'))
    desk({ saved: [story.href], topics: [] })
    click('Saved (1)')
    click('Remove bookmark for Timing test')
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t confirm')
    click('Remove bookmark for Timing test')
    expect(await screen.findByText('Your reading list is empty')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('keeps withdrawn items removable without linking to unavailable content', async () => {
    desk({ saved: ['/projects/withdrawn'], topics: [] })
    click('Saved (1)')
    fireEvent.click(screen.getByText('Unavailable bookmarks (1)'))
    expect(screen.queryByRole('link', { name: '/projects/withdrawn' })).toBeNull()
    click('Remove bookmark for /projects/withdrawn')
    expect(await screen.findByText('Your reading list is empty')).toBeInTheDocument()
  })

  it('shows a read error instead of claiming that an unavailable list is empty', () => {
    desk(null)
    expect(screen.getByRole('button', { name: 'Bookmark Timing test' })).toBeDisabled()
    click('Saved')
    expect(screen.getByRole('alert')).toHaveTextContent('couldn’t load')
    expect(screen.queryByText('Your reading list is empty')).toBeNull()
  })
})

describe('research monitors', () => {
  it('compounds monthly returns', () => {
    expect(cumulative([0.1, -0.1]).at(-1)).toBeCloseTo(-0.01)
  })

  it('ranks only qualified forward scores for the latest active session', () => {
    const models = ['a', 'b', 'c'].map(id => ({ id, name: id }))
    const score: Score = { model_id: 'a', live_days: 60, last_date: '2026-09-29', live_sharpe: 0.5,
      sharpe: 12, hit_rate: null, cum_return: null, live_hit_rate: null, live_cum_return: null }
    const others = [{ ...score, model_id: 'b', last_date: '2026-09-28', live_sharpe: 4 },
      { ...score, model_id: 'c', live_days: 59, live_sharpe: 3 },
      { ...score, model_id: 'inactive', last_date: '2026-09-30' }]
    expect(forecastBoard(models, others)).toBeNull()
    expect(forecastBoard(models, [...others, score])).toEqual({
      date: score.last_date, models: [{ id: 'a', name: 'a', days: 60, score: 0.5 }],
    })
  })
})
