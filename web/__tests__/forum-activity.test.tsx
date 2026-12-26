import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { FollowQuestion } from '@/components/forum/interactions'
import { participate } from '@/app/forum/actions'
import { formatNotification, mergeInbox, type Notice } from '@/lib/inbox'
import { loginDestination } from '@/lib/login-destination'
import { weeklyChallenge } from '@/lib/community-challenge'
import { studyNames } from '@/lib/replication-citations'
import { badgesFor, type RepRow } from '@/lib/reputation'

vi.mock('@/app/forum/actions', () => ({ participate: vi.fn() }))

const question = '12559cd2-835e-4410-866b-fe79bb7d0571'
const answer = 'e4115f96-4496-4c08-b480-7271afee6ce3'
const reply: Notice = {
  type: 'forum_reply', id: '1', created_at: '2026-12-25T10:00:00Z', read: false,
  payload: { actor: 'dev', title: 'Which dates?', question, answer },
}

describe('forum inbox', () => {
  it('points both types of alerts at the answer and validates the IDs', () => {
    expect(formatNotification(reply)).toEqual({
      text: '@dev replied to “Which dates?”',
      href: '/forum?thread=' + question + '&answer=' + answer + '#entry-' + answer,
    })
    expect(formatNotification({ ...reply, type: 'forum_accepted' }).text).toContain('accepted your answer')
    expect(formatNotification({ ...reply, payload: { question: 'https://invalid.example', answer } }).href).toBe('/forum')
  })

  it('combines grades, follows and replies before applying the display limit', () => {
    const grade = { ...reply, type: 'submission_graded', created_at: '2026-12-26T09:00:00Z',
      payload: { strategy_name: 'Momentum', oos_sharpe: 0.23 } }
    const follow = { ...reply, type: 'new_follower', created_at: '2026-12-23T00:00:00Z',
      payload: { follower_username: 'alice' } }
    expect(mergeInbox([[grade, follow], [reply]], 2)).toEqual([grade, reply])
    expect(formatNotification(grade).text).toContain('+0.230')
    expect(formatNotification(follow).href).toBe('/profile/alice')
    expect(loginDestination('/notifications')).toBe('/notifications')
    expect(loginDestination('/forum?view=following')).toBe('/forum?view=following')
  })

  it('waits for confirmation and preserves the previous choice on a failed change', async () => {
    vi.mocked(participate).mockResolvedValueOnce({}).mockResolvedValueOnce({ error: 'Try later' })
    render(<FollowQuestion id={question} initial={false} />)
    fireEvent.click(screen.getByText('Follow question'))
    expect(participate).toHaveBeenCalledWith({ type: 'follow', id: question })
    fireEvent.click(await screen.findByText('Following question'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Try later')
    expect(screen.getByText('Following question')).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('community contributions', () => {
  it('recognizes accepted answers without stacking multiple levels of the same badge', () => {
    for (const [n, label] of [[0, null], [1, 'Helper'], [3, 'Guide'], [10, 'Mentor']] as const) {
      expect(badgesFor({ n_accepted: n } as RepRow).map(b => b.label)).toEqual(label ? [label] : [])
    }
  })

  it('rotates each Monday UTC with a real notebook for every study', () => {
    const week = 7 * 86400000
    const monday = Date.parse('2026-12-21T00:00:00Z')
    const challenges = studyNames.map((_, i) => weeklyChallenge(new Date(monday + i * week)))
    expect(new Set(challenges.map(c => c.id)).size).toBe(studyNames.length)
    expect(weeklyChallenge(new Date(monday + week - 1))).toEqual(challenges[0])
    expect(weeklyChallenge(new Date(monday - 1)).id).toBe(challenges.at(-1)?.id)
    for (const item of challenges) {
      expect(item.test.length).toBeGreaterThan(0)
      expect(existsSync(join(process.cwd(), 'public', item.notebook))).toBe(true)
    }
  })
})
