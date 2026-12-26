import type { createClient } from '@/lib/supabase/server'
import type { Preferences } from '@/lib/research-desk'

type Database = Awaited<ReturnType<typeof createClient>>

export async function readPreferences(db: Database, userId: string): Promise<Preferences | null> {
  const prefs: Preferences = { saved: [], topics: [] }
  const page = 500
  for (let offset = 0; ; offset += page) {
    const { data, error } = await db.from('research_desk_preferences').select('kind,value')
      .eq('user_id', userId).order('created_at', { ascending: false }).order('kind').order('value')
      .range(offset, offset + page - 1)
    if (error || !data) return null
    for (const row of data) {
      if (row.kind === 'saved') prefs.saved.push(row.value)
      if (row.kind === 'topics') prefs.topics.push(row.value)
    }
    if (data.length < page) return prefs
  }
}

// Reuse the same publication checks for both the recent feed and old bookmarks.
// Never retain a private copy of a withdrawn project or a rejected paper.
export function publicProjects(db: Database) {
  return db.from('posts').select('slug,title,summary,author_id,published_at,tags')
    .eq('status', 'published').not('published_at', 'is', null)
}

export function publicPapers(db: Database) {
  return db.from('papers').select('id,title,authors,journal,year,wiki_generated_at,topics')
    .in('curation_status', ['approved', 'candidate']).not('wiki_generated_at', 'is', null)
}

async function batches<T>(values: string[], read: (keys: string[]) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = []
  let partial = false
  // Bound the URL length of each PostgREST filter.
  for (let i = 0; i < values.length; i += 12) {
    const { data, error } = await read(values.slice(i, i + 12))
    if (error) partial = true
    if (data) rows.push(...data)
  }
  return { rows, partial }
}

export async function archivedBookmarks(db: Database, saved: string[], recent: Set<string>) {
  const projects: string[] = []
  const papers: string[] = []
  for (const href of saved) {
    if (recent.has(href)) continue
    if (/^\/projects\/[\w.-]+$/.test(href)) projects.push(href.slice('/projects/'.length))
    if (/^\/papers\/[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(href)) papers.push(href.slice('/papers/'.length))
  }
  const [posts, entries] = await Promise.all([
    batches(projects, keys => publicProjects(db).in('slug', keys)),
    batches(papers, keys => publicPapers(db).in('id', keys)),
  ])
  return { projects: posts.rows, papers: entries.rows, partial: posts.partial || entries.partial }
}
