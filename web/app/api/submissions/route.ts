import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { resolveRequestUser, hasScope } from '@/lib/api-auth'
import { validateForLanguage } from '@/lib/safety'
import { submissionLimiter } from '@/lib/rate-limit'

const MAX_CODE_BYTES = 50_000   // 50 KB — generous for any real strategy

// List the caller's own submissions (newest first). Optional ?slug= filters to one competition.
// Owner-only (cookie session or API key) — you only ever see your own rows.
export async function GET(request: Request) {
  const actor = await resolveRequestUser(request)
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const slug = new URL(request.url).searchParams.get('slug')
  const db = createAdminClient()
  let cohortId: string | null = null
  if (slug) {
    const { data: cohort } = await db.from('cohorts').select('id').eq('slug', slug).maybeSingle()
    if (!cohort) return NextResponse.json({ submissions: [] })
    cohortId = cohort.id
  }

  let q = db
    .from('submissions')
    .select('id, strategy_name, language, status, submitted_at, submitted_via, cohort_id')
    .eq('user_id', actor.userId)
    .order('submitted_at', { ascending: false })
    .limit(200)
  if (cohortId) q = q.eq('cohort_id', cohortId)

  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ submissions: data ?? [] })
}

export async function POST(request: Request) {
  // Accepts either a browser cookie session or an `Authorization: Bearer cpk_…`
  // API key. Same validation / dedup / rate-limit / insert for every path, so
  // the web editor, the notebook helper, and AI agents can't diverge.
  const actor = await resolveRequestUser(request)
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasScope(actor, 'submit')) {
    return NextResponse.json({ error: 'This API key lacks the "submit" scope.' }, { status: 403 })
  }

  // Rate limit: 5 submissions per user per minute (shared across all keys).
  const rateResult = submissionLimiter.check(actor.userId)
  if (!rateResult.ok) {
    return NextResponse.json({ error: rateResult.error }, { status: 429 })
  }

  const body = await request.json().catch(() => ({}))
  const { cohortId, slug, strategyName, code, githubUrl } = body
  const language = String(body.language ?? 'python').toLowerCase()

  if ((!cohortId && !slug) || !strategyName || !code) {
    return NextResponse.json(
      { error: 'Missing required fields: (cohortId or slug), strategyName, code' },
      { status: 400 },
    )
  }

  if (!['python', 'r', 'julia'].includes(language)) {
    return NextResponse.json({ error: `Unsupported language: ${language} (python | r | julia).` }, { status: 400 })
  }

  if (Buffer.byteLength(code, 'utf8') > MAX_CODE_BYTES) {
    return NextResponse.json(
      { error: `Code exceeds the ${MAX_CODE_BYTES / 1000} KB limit.` },
      { status: 400 },
    )
  }

  const validation = validateForLanguage(code, language)
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 })
  }

  // We use the service client for reads/writes and scope every query by the
  // authenticated user id — RLS is not relied on here because API-key callers
  // have no Supabase session.
  const db = createAdminClient()

  // Resolve and authorize both identifiers before any service-role write. Use the
  // same database predicate as RLS so cookie and API-key callers obey identical rules.
  const { data: cohort, error: cohortError } = await db.from('cohorts')
    .select('id, type')
    .eq(cohortId ? 'id' : 'slug', cohortId || slug)
    .maybeSingle()
  if (cohortError) return NextResponse.json({ error: 'Could not load competition.' }, { status: 500 })
  if (!cohort) return NextResponse.json({ error: 'Unknown cohort.' }, { status: 404 })
  const resolvedCohortId = cohort.id
  const { data: allowed, error: authorizationError } = await db.rpc('can_submit_to_cohort', {
    p_cohort_id: resolvedCohortId, p_user_id: actor.userId,
  })
  if (authorizationError) return NextResponse.json({ error: 'Could not verify submission eligibility.' }, { status: 503 })
  if (!allowed) {
    return NextResponse.json({ error: 'This cohort is closed or you do not have permission to submit.' }, { status: 403 })
  }

  // Deduplication: reject identical code submitted within 10 minutes.
  const dedupeWindow = new Date(Date.now() - 10 * 60 * 1000).toISOString()
  const { data: recent } = await db
    .from('submissions')
    .select('id')
    .eq('user_id', actor.userId)
    .eq('cohort_id', resolvedCohortId!)
    .eq('code', code)
    .gte('submitted_at', dedupeWindow)
    .limit(1)

  if (recent && recent.length > 0) {
    return NextResponse.json(
      { error: 'Identical strategy submitted recently. Make a change before resubmitting.' },
      { status: 409 },
    )
  }

  const { data: submission, error } = await db
    .from('submissions')
    .insert({
      cohort_id: resolvedCohortId,
      user_id: actor.userId,
      strategy_name: strategyName,
      code,
      language,
      submitted_via: actor.via,
      ...(actor.via === 'agent' ? { agent_name: actor.key?.name } : {}),
      ...(githubUrl ? { github_url: githubUrl } : {}),
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Auto-enroll competitors so the competition shows on their dashboard (and they get member-level
  // read access to its board). Competitions only — classroom membership is managed explicitly.
  if (cohort.type === 'competition') {
    const { data: member } = await db.from('cohort_members')
      .select('user_id').eq('cohort_id', resolvedCohortId!).eq('user_id', actor.userId).maybeSingle()
    if (!member) {
      await db.from('cohort_members').insert({ cohort_id: resolvedCohortId, user_id: actor.userId, role: 'member' })
    }
  }

  return NextResponse.json({ submission })
}
