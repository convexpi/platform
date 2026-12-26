import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isId } from '@/lib/forum'
import { loadInbox, readNotices } from '@/lib/inbox-server'

export async function GET() {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  const data = user ? await loadInbox(db, user.id, 20) : { notifications: [], unread: 0 }
  return NextResponse.json(data, { headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(req: NextRequest) {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => null)
  if (!body || (body.id !== undefined ? !isId(body.id) : body.all !== true)) {
    return NextResponse.json({ error: 'Choose a notification or mark all read.' }, { status: 400 })
  }
  const ok = await readNotices(db, user.id, body.id)
  return NextResponse.json({ ok }, { status: ok ? 200 : 503 })
}
