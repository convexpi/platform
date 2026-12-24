import { describe, expect, it } from 'vitest'
import { classroomDestination, classroomWindow, parseWindow, utcInput } from '@/lib/classroom'

const start_date = '2027-03-14T07:00:00.000Z'
const end_date = '2027-03-15T07:00:00.000Z'
const start = Date.parse(start_date)
const end = Date.parse(end_date)
const active = { status: 'active', start_date, end_date } as const

describe('classroom availability', () => {
  it('opens at the start and closes at the deadline', () => {
    expect(classroomWindow(active, start - 1).state).toBe('Scheduled')
    expect(classroomWindow(active, start).canSubmit).toBe(true)
    expect(classroomWindow(active, end - 1).canSubmit).toBe(true)
    expect(classroomWindow(active, end)).toMatchObject({ state: 'Closed', canSubmit: false, expired: true })
  })

  it('respects the owner even during a scheduled window', () => {
    expect(classroomWindow({ ...active, status: 'upcoming' }, start).state).toBe('Upcoming')
    expect(classroomWindow({ ...active, status: 'ended' }, start)).toMatchObject({ state: 'Closed', expired: false })
    expect(classroomWindow({ ...active, start_date: null, end_date: null }, end).state).toBe('Open')
  })

  it('round trips UTC inputs through daylight saving changes and supports clearing dates', () => {
    expect(utcInput('2027-03-14T03:00:00-04:00')).toBe('2027-03-14T07:00')
    expect(parseWindow(utcInput(start_date), utcInput(end_date))).toEqual({ dates: { start_date, end_date } })
    expect(parseWindow('', '')).toEqual({ dates: { start_date: null, end_date: null } })
  })

  it.each(['2027-02-29T07:00', '2027-03-14', '2027-03-14T24:00', '2027-03-14T07:00Z'])(
    'rejects invalid input %s', value => expect(parseWindow(value, '').error).toBeDefined(),
  )
  it('rejects a reversed or empty interval', () => {
    expect(parseWindow(utcInput(end_date), utcInput(start_date)).error).toBeDefined()
    expect(parseWindow(utcInput(end_date), utcInput(end_date)).error).toBeDefined()
  })
})

describe('classroom invitation redirects', () => {
  it('retains the private join route and code-only form', () => {
    for (const route of ['/classroom/spring-1/join', '/classroom/join', '/classroom/new']) {
      expect(classroomDestination(route)).toBe(route)
    }
  })

  it.each([null, '//example.com', '/classroom/../admin', '/classroom/%2Fexample.com', '/classroom/join?next=/other'])(
    'discards unsupported destinations such as %s', route => expect(classroomDestination(route)).toBeNull(),
  )
})
