import { tryCreateAdminClient } from '@/lib/supabase/admin'
import { isArea } from '@/lib/forum'

export async function GET(request: Request) {
  const area = new URL(request.url).searchParams.get('room')
  if (!isArea(area)) return new Response(null, { status: 400 })
  const db = tryCreateAdminClient()
  if (!db) return new Response(null, { status: 503 })
  const { data, error } = await db.from('forum_entries')
    .select('id,author_id,body,created_at').eq('kind', 'chat').eq('area', area)
    .order('created_at', { ascending: false }).limit(50)
  if (error) return new Response(null, { status: 503 })
  const ids = [...new Set(data.map(m => m.author_id))]
  const profiles = ids.length ? await db.from('profiles').select('id,username').in('id', ids) : { data: [] }
  const names = new Map((profiles.data ?? []).map(p => [p.id, p.username]))
  return Response.json(data.reverse().map(m => ({ ...m, username: names.get(m.author_id) ?? null })),
    { headers: { 'Cache-Control': 'no-store' } })
}
