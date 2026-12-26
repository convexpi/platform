import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { studyNames } from '@/lib/replication-citations'
import { activityHref, isTask, teamLink, type Activity } from '@/lib/replication-teams'
import { NetworkFeed } from '@/components/network-feed'
import { loginDestination } from '@/lib/login-destination'

const item: Activity = { id: 'answer', created_at: '2026-12-26T00:00:00Z', username:'ada', title:'Test costs',
  subject:'/replications/amihud_illiquidity', thread_id:'discussion', kind:'answer', accepted:true, slug:null, reason:'Team' }

describe('replication teams and activity', () => {
  it('preserves every study and private feed destination at login', () => {
    for (const id of studyNames) {
      const path = teamLink('/replications/'+id)
      expect(loginDestination(path)).toBe('/teams?study='+id)
    }
    expect(loginDestination('/community/activity')).toBe('/community/activity')
    expect(loginDestination('/teams?study=wrong&next=//example.org')).toBe('/')
    expect(isTask('constructor')).toBe(false)
    expect(isTask('stress')).toBe(true)
  })
  it('links to the exact answer and the team behind it', () => {
    render(<NetworkFeed rows={[item]}/>)
    expect(screen.getByText('Test costs →')).toHaveAttribute('href','/forum?thread=discussion&answer=answer#entry-answer')
    expect(screen.getByText('Your replication team →')).toHaveAttribute('href','/teams?study=amihud_illiquidity')
    expect(screen.getByText('@ada')).toHaveAttribute('href','/profile/ada')
  })
  it('routes project and evidence links to the public original', () => {
    expect(activityHref({...item,kind:'project',slug:'event-study'})).toBe('/projects/event-study')
    expect(activityHref({...item,kind:'result'})).toBe('/forum?thread=discussion')
  })
})
