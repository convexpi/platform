import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { studyNames } from '@/lib/replication-citations'
import { windowChallenge } from '@/lib/window-challenge'
import { teamSteps } from '@/lib/desk-teams'
import { loginDestination } from '@/lib/login-destination'
import { Experiment } from '@/app/challenge/experiment'

const id = 'amihud_illiquidity'
describe('weekly challenge', () => {
  it('reproduces every window from the individual notebook rows', () => {
    for (const name of studyNames) {
      const run = windowChallenge(name)!
      const notebook = JSON.parse(readFileSync(join(process.cwd(),'public/research/notebooks',name+'.ipynb'),'utf8'))
      const source = notebook.cells.map((cell:{source:string|string[]})=>Array.isArray(cell.source)?cell.source.join(''):cell.source).join('\n')
      const raw = source.match(/returns_csv = """([\s\S]+?)"""/)[1].trim().split('\n') as string[]
      const periods = Number(source.match(/periods = (\d+)/)[1])
      const samples: [number[],{count:number;score:number}][] = [
        [[],{count:run.count, score:run.baseline}],[[run.first],run.dropFirst],[[run.last],run.dropLast],[[run.first,run.last],run.dropBoth],
      ]
      for (const [omit, expected] of samples) {
        const x = raw.filter(row=>!omit.includes(Number(row.slice(0,4)))).map(row=>Number(row.split(',')[1]))
        const mean = x.reduce((a,b)=>a+b,0)/x.length
        const variance = x.reduce((s,v)=>s+(v-mean)**2,0)/(x.length-1)
        expect(x.length).toBe(expected.count)
        expect(mean*Math.sqrt(periods/variance)).toBeCloseTo(expected.score,10)
      }
      expect(run.winner).toBe(Math.abs(run.dropFirst.delta)>Math.abs(run.dropLast.delta)?run.first:run.last)
    }
    expect(windowChallenge('constructor')).toBeNull()
  })
  it('reveals the result, keeps the prediction private and permits another try', () => {
    render(<Experiment run={windowChallenge(id)!}/>)
    fireEvent.click(screen.getByRole('button',{name:/Omit 2026/}))
    expect(screen.getByRole('status')).toHaveTextContent('2002 had the larger effect')
    expect(screen.getByText('0.645')).toBeVisible()
    const link = screen.getByText('Prepare a team finding →').getAttribute('href')
    expect(link).toBe('/teams?study='+id+'&check=years')
    expect(loginDestination(link)).toBe(link)
    expect(loginDestination(link+'&next=//example.org')).toBe('/')
    expect(loginDestination('/teams?study='+id+'&check=other')).toBe('/')
    fireEvent.click(screen.getByText('Try again'))
    expect(screen.queryByRole('table')).toBeNull()
  })
  it('points to open work, follow-ups and another contributor’s result', () => {
    const subject='/replications/'+id
    const team = {subject, task:'stress' as const}
    const report = {id:'post',subject,replication_task:team.task, reviews:1, different:1, blocked:0}
    expect(teamSteps([team],[],{subject,id:'help'}).map(s=>s.href)).toEqual(['/teams?study='+id,'/forum?thread=help'])
    expect(teamSteps([team],[report])[0].detail).toBe('Compare different results')
    expect(teamSteps([team],[{...report,replication_task:'inputs'}])[0].detail).toBe('Resume your team task')
    expect(teamSteps([],[])).toEqual([])
  })
})
