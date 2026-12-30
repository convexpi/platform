import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { WeeklyOpening } from '@/components/forum/weekly-opening'
import { weeklyQuestion, questionForWeek, questionForThread } from '@/lib/weekly-question'
import { studyNames } from '@/lib/replication-citations'
import { weeklyChallenge } from '@/lib/community-challenge'
import { loginDestination } from '@/lib/login-destination'
import { isId } from '@/lib/forum'
import { participate } from '@/app/forum/actions'
import archive from '@/public/research/study-results.json'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({push}) }))
vi.mock('@/app/forum/actions', () => ({ participate: vi.fn() }))
const monday = Date.parse('2026-12-28T00:00:00Z')
const week = 7 * 86400000

describe('weekly research discussion', () => {
  it('rolls over with the existing challenge at midnight UTC across year boundaries', () => {
    const first = weeklyQuestion(new Date(monday))
    const sunday = weeklyQuestion(new Date(monday + week - 1))
    const next = weeklyQuestion(new Date(monday + week))
    expect(first.previous).toBeNull()
    expect(sunday).toEqual(first)
    expect(next.previous).toBe(first.href)
    expect(next.href).toBe('/forum?week=2027-01-04')
    expect(next.thread).not.toBe(first.thread)
  })

  it('ties every prompt to saved returns and a distinct thread even when a study repeats', () => {
    const threads = new Set<string>()
    for (let i = 0; i <= studyNames.length; i++) {
      const date = new Date(monday + week * i)
      const item = weeklyQuestion(date)
      const study = archive.studies[item.id as keyof typeof archive.studies]
      expect(item.id).toBe(weeklyChallenge(date).id)
      expect(item.question.length).toBeLessThanOrEqual(160)
      expect(isId(item.thread)).toBe(true)
      expect(questionForThread(item.thread,date)).toEqual(item)
      expect(item.chart).toBe(item.path + '?omit=' + item.year + '#robustness')
      expect(study.years.some(y => y.year === item.year)).toBe(true)
      expect(item.baseline).toBe(study.sharpe.toFixed(3))
      expect(Number.isFinite(Number(item.omitted))).toBe(true)
      expect(loginDestination(item.href)).toBe(item.href)
      threads.add(item.thread)
    }
    expect(threads.size).toBe(studyNames.length + 1)
  })

  it('rejects dates before launch, future or invalid weeks and unsafe return URLs', () => {
    const now = new Date('2027-05-01')
    for (const input of ['2026-12-21','2027-04-06','2027-05-03','2027-02-29','2027-13-01','2027-04-05T00:00Z',null,['2027-04-05']]) {
      expect(questionForWeek(input,now)).toBeNull()
    }
    for (const bad of ['/forum?week=2027-04-05&room=start','/forum?week=//elsewhere','/forum?week=2027-04-05#x']) {
      expect(loginDestination(bad)).toBe('/')
    }
  })

  it('keeps a simultaneous opener’s draft until they explicitly choose to reply', async () => {
    const item = weeklyQuestion(new Date(monday))
    vi.mocked(participate).mockResolvedValueOnce({existing:item.thread}).mockResolvedValueOnce({id:'reply'})
    render(<WeeklyOpening week={item.weekOf}/>)
    const body = 'Is this sensitive to market exposure?'
    fireEvent.change(screen.getByRole('textbox'),{target:{value:body}})
    fireEvent.click(screen.getByText('Post publicly'))
    expect(await screen.findByRole('status')).toHaveTextContent('already started')
    expect(screen.getByRole('textbox')).toHaveValue(body)
    expect(participate).toHaveBeenCalledTimes(1)
    expect(participate).toHaveBeenCalledWith({type:'weekly',week:item.weekOf,body})
    expect(push).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Post public reply'))
    await waitFor(()=>expect(push).toHaveBeenCalledWith('/forum?thread='+item.thread+'&answer=reply#entry-reply'))
    expect(participate).toHaveBeenLastCalledWith({type:'answer',parent:item.thread,body})
  })
})
