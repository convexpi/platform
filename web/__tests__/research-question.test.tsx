import { describe, expect, it, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { clearDraft, draftDestination, questionBody, readDraft, saveDraft, sourceLink } from '@/lib/research-question'
import { useSharedChoice } from '@/components/forum/use-shared-choice'
import { loginDestination } from '@/lib/login-destination'
import { catalog } from '@/lib/forum-research'

const id = '12559cd2-835e-4410-866b-fe79bb7d0571'
const path = '/replications/amihud_illiquidity'
const draft = {
  path, title:'Why omit this year?', details:'  My observation.  ', include:true,
  evidence:'Gross return 1.5%', view:path+'?omit=2020#robustness',
}
afterEach(() => {
  sessionStorage.clear()
  window.history.replaceState(null,'','/')
})

describe('asking from a study', () => {
  it('provides a sign-in destination for every discussion without putting the text in the URL', () => {
    const destination = saveDraft(draft,id)
    expect(destination).toBe('/forum?research=%2Freplications%2Famihud_illiquidity&draft='+id)
    for (const item of [...catalog, {path:'/papers/'+id}]) {
      if (item.path.endsWith('.ipynb')) continue
      const next = draftDestination(item.path,id)
      expect(loginDestination(next)).toBe(next)
    }
    for (const next of [destination+'&extra=1', destination+'#comments', draftDestination('//example.org',id),
      draftDestination('/papers/..',id), draftDestination(path,'wrong'), destination+'&draft='+id]) {
      expect(loginDestination(next)).toBe('/')
    }
  })
  it('restores only the matching subject and discards stale or malformed data', () => {
    saveDraft(draft,id)
    expect(readDraft('/research/publication',id)).toBeNull()
    expect(readDraft(path,id)).toEqual(draft)
    clearDraft(id)
    expect(readDraft(path,id)).toBeNull()
    sessionStorage.setItem('research-question:'+id,'bad JSON')
    expect(readDraft(path,id)).toBeNull()
    saveDraft({...draft, title:'x'.repeat(161)},id)
    expect(readDraft(path,id)).toBeNull()
  })
  it('attaches the selected values and link together and omits both on request', () => {
    expect(questionBody(draft)).toBe('My observation.\n\nGross return 1.5%\n\nhttps://www.convexpi.ai'+draft.view)
    expect(questionBody({...draft,include:false})).toBe('My observation.\n\nhttps://www.convexpi.ai'+path)
    for(const view of ['//example.org', path+'?omit=2008 https://example.org', '/research/publication']) {
      expect(sourceLink({...draft, view})).toBe('https://www.convexpi.ai'+path)
    }
  })
  it('replays only listed choices and allows the reader to continue experimenting', () => {
    window.history.replaceState(null,'','/?year=2008')
    const {result} = renderHook(()=>useSharedChoice<number>('year',2020,[2008,2012,2020]))
    expect(result.current[0]).toBe(2008)
    act(()=>result.current[1](2012))
    expect(result.current[0]).toBe(2012)
    act(()=>{
      window.history.replaceState(null,'','/?year=9999')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(result.current[0]).toBe(2020)
  })
})
