import { articles } from './blog'
import { FACTORS } from './research-data'
import { paperFor, studyNames } from './replication-citations'
import { isId, type Research } from './forum'
import type { createAdminClient } from './supabase/admin'

type Database = ReturnType<typeof createAdminClient>
const studies = [
  ['publication', 'Which strategies lost ground after publication?'],
  ['reversal-timing', 'Where did the first day’s rebound go?'],
  ['earnings-clock', 'What did the AI rulebook add?'],
  ['false-discoveries', 'Checking false discovery estimates'],
  ['timing', 'When does the trade happen?'],
  ['compare', 'Two strategies, one calendar'],
  ['three-paper-checks.ipynb', 'Three paper checks you can run offline'],
]
export const catalog: Research[] = [
  { path: '/research', title: 'Research library experiments', kind: 'Collection' },
  ...studies.map(([slug, title]) => ({ path: '/research/' + slug, title, kind: slug.endsWith('ipynb') ? 'Notebook' : 'Study' })),
  ...articles.map(a => ({ path: '/blog/' + a.slug, title: a.title, kind: a.paper ? 'Paper guide' : 'Article' })),
  ...studyNames.map(id => ({ path: '/replications/' + id, title: paperFor(id)!.question, kind: 'Replication' })),
  ...FACTORS.map(f => ({ path: '/research/' + f.slug, title: f.name, kind: 'Factor' })),
]

// Never render a user-supplied title or link as an official research item.
export async function resolveResearch(db: Database, path: string) {
  const known = catalog.find(item => item.path === path)
  if (known) return known
  const id = path.slice('/papers/'.length)
  if (!path.startsWith('/papers/') || !isId(id)) return null
  const { data } = await db.from('papers').select('title').eq('id', id)
    .in('curation_status', ['approved', 'candidate']).maybeSingle()
  return data ? { path, title: data.title as string, kind: 'Paper' } : null
}
