import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Guide } from '@/app/challenge/session/guide'
import { Invitation } from '@/app/challenge/session/invitation'
import { sessionCalendar } from '@/lib/challenge-invite'
import { loginDestination } from '@/lib/login-destination'
import { notes } from '@/lib/replication-notes'
import { studyNames } from '@/lib/replication-citations'
import { windowChallenge } from '@/lib/window-challenge'
import { Composer } from '@/components/forum/interactions'
import { participate } from '@/app/forum/actions'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/app/forum/actions', () => ({ participate: vi.fn() }))
const id = 'amihud_illiquidity'
const participant = '/challenge?study=' + id
const prompt = notes[id].question
const run = windowChallenge(id)!
const guide = <Guide run={run} question="Study question" prompt={prompt}/>
const click = (name: string) => fireEvent.click(screen.getByRole('button', {name}))

afterEach(() => vi.useRealTimers())

describe('group research sessions', () => {
  it('pauses, resumes and waits for the host to reveal results even after expiry', () => {
    vi.useFakeTimers()
    render(guide)
    click('Start timer')
    act(() => vi.advanceTimersByTime(12_000))
    click('Pause')
    act(() => vi.advanceTimersByTime(30_000))
    expect(screen.getByRole('timer')).toHaveTextContent('02:48')
    click('Resume')
    act(() => vi.advanceTimersByTime(168_000))
    expect(screen.getByText('Time’s up')).toBeVisible()
    expect(screen.queryByText(/larger effect/)).toBeNull()
    click('Reset timer')
    expect(screen.getByRole('timer')).toHaveTextContent('03:00')
    click('Start timer')
    click('Reveal results →')
    act(() => vi.advanceTimersByTime(3_000))
    expect(screen.getByRole('timer')).toHaveTextContent('05:00')
    expect(screen.getByText('Down 0.065')).toBeVisible()
    expect(screen.getByText('Up 0.023')).toBeVisible()
    click('Discuss →')
    expect(screen.getByText(prompt)).toBeVisible()
    expect(screen.getByText(/Prepare a team/)).toHaveAttribute('href','/teams?study='+id+'&check=years')
    click('Verify →')
    expect(screen.getByText(/Download notebook/)).toHaveAttribute('href','/research/notebooks/'+id+'.ipynb')
    click('Start over')
    expect(screen.queryByText(/Download notebook/)).toBeNull()
  })
  it('provides a stable participant invitation when clipboard access is unavailable', async () => {
    render(<Invitation sheet={1} id={id} label={run.label} participant={participant}/>)
    expect(screen.getByText(/Participant cards/)).toHaveAttribute('href','/research/session-cards.pdf#page=1')
    click('Copy invitation')
    const manual = await screen.findByLabelText('Copy invitation manually') as HTMLTextAreaElement
    expect(manual.value).toContain('https://www.convexpi.ai' + participant)
    expect(manual.value).not.toContain('/session')
  })
  it('keeps the two printed discussion links per sheet in study picker order', () => {
    const pdf = readFileSync('public/research/session-cards.pdf', 'latin1')
    const links = [...pdf.matchAll(/\/URI \(https:\/\/www\.convexpi\.ai\/challenge\?study=([a-z0-9_]+)#discussion\)/g)]
    expect(links.map(match => match[1])).toEqual(studyNames.flatMap(name => [name, name]))
  })
  it('exports a portable 15-minute event in UTC with escaped text and folded lines', () => {
    const url = 'https://www.convexpi.ai' + participant
    const ics = sessionCalendar('A, B; '+ 'Δ'.repeat(55), url, new Date('2027-01-01T23:55:00-05:00'))
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    const content = ics.replaceAll('\r\n ', '')
    expect(content).toContain('DTSTART:20270102T045500Z\r\nDTEND:20270102T051000Z')
    expect(content).toContain('A\\, B\\; ' + 'Δ'.repeat(55))
    expect(content).toContain('URL:' + url)
    expect(content).not.toMatch(/ATTENDEE|ORGANIZER/)
  })
  it('only accepts the fixed discussion destination after sign-in', () => {
    for (const name of studyNames) {
      const path = '/challenge?study=' + name + '#discussion'
      expect(loginDestination(path)).toBe(path)
      expect(notes[name].question.length).toBeLessThanOrEqual(160)
    }
    for (const suffix of ['#other','&next=https://example.org#discussion','#discussion//example.org','%23discussion'])
      expect(loginDestination(participant + suffix)).toBe('/')
  })
  it('requires an explicit post with the member’s own details and editable title', async () => {
    vi.mocked(participate).mockResolvedValueOnce({id:'test-thread'})
    render(<Composer area="research" subject={'/replications/'+id} signedIn back={participant+'#discussion'} initialTitle={prompt}/>)
    click('Ask a question')
    expect(screen.getByLabelText('Question title')).toHaveValue(prompt)
    expect(screen.getByLabelText('Question details')).toBeRequired()
    fireEvent.change(screen.getByLabelText('Question title'), {target:{value:'What changed in 2002?'}})
    fireEvent.change(screen.getByLabelText('Question details'), {target:{value:'I checked the full sample.'}})
    expect(participate).not.toHaveBeenCalled()
    click('Post question')
    expect(participate).toHaveBeenCalledWith({type:'question', area:'research', subject:'/replications/'+id,
      title:'What changed in 2002?', body:'I checked the full sample.'})
    await waitFor(() => expect(push).toHaveBeenCalledWith('/forum?thread=test-thread'))
  })
})
