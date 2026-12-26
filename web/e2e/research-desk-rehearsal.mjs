// Use a disposable local database with the project, social, literature and research desk migrations.
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'

const site = process.env.NEXT_PUBLIC_SITE_URL
const api = process.env.NEXT_PUBLIC_SUPABASE_URL
for (const origin of [site, api]) assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/)
const connect = key => createClient(api, key, { auth: { persistSession: false, autoRefreshToken: false } })
const admin = connect(process.env.SUPABASE_SERVICE_KEY)
const anonymous = connect(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
const run = 'desk-' + randomBytes(5).toString('hex')
const table = 'research_desk_preferences'
const button = (page, name) => page.getByRole('button', { name, exact: true })
const click = (page, name) => button(page, name).click()
const browser = await chromium.launch()
const accounts = []

async function query(req) {
  const { data, error } = await req
  if (error) throw new Error(error.message)
  return data
}
async function account(label) {
  const login = { email: run + label + '@example.com', password: randomBytes(24).toString('hex') }
  const { user } = await query(admin.auth.admin.createUser({ ...login, email_confirm: true }))
  accounts.push(user.id)
  return { login, id: user.id }
}
async function signIn(user, width = 1360) {
  const page = await browser.newPage({ viewport: { width, height: 940 } })
  await page.route('**/*', route => [site, api].includes(new URL(route.request().url()).origin)
    ? route.continue() : route.abort())
  await page.goto(site + '/login')
  await page.waitForFunction(() => Object.keys(document.querySelector('#email') ?? {})
    .some(key => key.startsWith('__reactProps')))
  await page.locator('#email').fill(user.login.email)
  await page.locator('#password').fill(user.login.password)
  await page.locator('button[type=submit]').click()
  await page.waitForURL(site + '/', { timeout: 12000 })
  await expect(page.getByRole('heading', { name: 'Research desk' })).toBeVisible()
  await expect(page.locator('main [role=alert]')).toHaveCount(0)
  return page
}

const paperId = randomUUID()
const models = [randomUUID(), randomUUID()]
const visits = 'research_desk_visits'
const briefing = page => page.getByRole('region', { name: 'Since your last visit' })
const project = { slug: run, title: 'Archive test project', tags: ['Reversal'], repo_url: 'https://example.com',
  notebook_path: 'demo.ipynb', published_at: '2026-10-01T10:00:00Z', status: 'published' }
const paper = { title: 'Archive test paper', source: 'manual', source_id: run, curation_status: 'approved',
  wiki_generated_at: project.published_at, wiki_markdown: 'Test entry' }

try {
  const reader = await account('reader')
  const writer = await account('writer')
  await query(admin.from('follows').insert({ follower_id: reader.id, following_id: writer.id }))
  await query(admin.from('posts').insert({ ...project, author_id: writer.id }))
  await query(admin.from('papers').insert({ ...paper, id: paperId }))
  await query(admin.from('sp500_models').insert(models.map((id, index) => ({
    id, name: index ? 'Momentum' : 'Value', code: '# local test',
  }))))
  await query(admin.from('sp500_scores').insert(models.map((model_id, index) => ({
    model_id, last_date: '2026-10-01', live_days: 61, live_sharpe: 2 - index,
  }))))
  const desktop = await signIn(reader)
  await expect(briefing(desktop)).toHaveCount(0)
  await expect.poll(async () => (await query(admin.from(visits).select('user_id').eq('user_id', reader.id))).length).toBe(1)
  await click(desktop, 'Following')
  await click(desktop, 'Bookmark ' + project.title)
  await expect(button(desktop, 'Saved (1)')).toBeVisible()
  await click(desktop, 'Papers')
  await click(desktop, 'Bookmark ' + paper.title)
  await expect(button(desktop, 'Saved (2)')).toBeVisible()
  await click(desktop, 'My topics')
  await desktop.locator('button[aria-pressed]').filter({ hasText: /^Reversal$/ }).first().click()
  await expect(button(desktop, 'My topics (1)')).toBeVisible()
  console.log('Password sign-in, researcher follows, saving projects, papers and topics passed')

  const other = connect(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  await query(other.auth.signInWithPassword(writer.login))
  assert.deepEqual(await query(other.from(table).select('*')), [])
  assert.ok((await anonymous.from(table).select('*')).error)
  const foreign = { user_id: reader.id, kind: 'topics', value: 'Momentum' }
  assert.ok((await other.from(table).insert(foreign)).error)
  assert.deepEqual(await query(other.from(table).delete().eq('user_id', reader.id).select()), [])
  assert.deepEqual(await query(other.from(visits).select('*')), [])
  assert.ok((await anonymous.from(visits).select('*')).error)
  assert.deepEqual(await query(other.from(visits).update({ baseline: {} }).eq('user_id', reader.id).select()), [])
  const separate = await signIn(writer)
  await click(separate, 'Saved')
  await expect(separate.getByText('Your reading list is empty')).toBeVisible()
  console.log('Account isolation and anonymous access checks passed')

  // A new paper and a project may arrive on the same calendar date.
  await query(admin.from('posts').insert({ ...project, author_id: writer.id,
    slug: run + '-next', title: 'Reversal across sectors' }))
  await query(admin.from('papers').insert({ ...paper, source_id: run + '-next',
    title: 'Sector momentum and industry returns' }))
  await query(admin.from('sp500_scores').update({ live_sharpe: 2.5 }).eq('model_id', models[1]))
  await query(admin.from('sp500_scores').update({ last_date: '2026-10-02' }).in('model_id', models))
  const returning = await signIn(reader, 390)
  await expect(briefing(returning)).toContainText('Momentum rose from #2 to #1')
  await expect(button(returning, '2 new items')).toBeVisible()
  await expect(button(returning, '1 topic match')).toBeVisible()
  await click(returning, '1 project from someone you follow')
  await expect(briefing(returning).getByRole('link', { name: /Reversal across sectors/ })).toBeVisible()
  assert.equal(await returning.evaluate(() => document.documentElement.scrollWidth), 390)
  await returning.reload()
  await expect(button(returning, 'Mark as seen')).toBeEnabled()
  await click(returning, 'Mark as seen')
  await expect(briefing(returning)).toHaveCount(0)
  await returning.close()
  await click(desktop, 'Refresh research desk')
  await expect(button(desktop, 'Refresh research desk')).toBeEnabled()
  await expect(briefing(desktop)).toHaveCount(0)
  console.log('Private visits, same-day updates, rank change and cross-device dismissal passed')

  // Push both items beyond their respective feed windows.
  const newer = '2026-10-02T10:00:00Z'
  await query(admin.from('posts').insert(Array.from({ length: 61 }, (_, i) => ({
    ...project, slug: run + '-' + i, title: 'Recent project ' + i, author_id: writer.id, published_at: newer,
  }))))
  await query(admin.from('papers').insert(Array.from({ length: 31 }, (_, i) => ({
    ...paper, source_id: run + '-' + i, title: 'Recent paper ' + i, wiki_generated_at: newer,
  }))))
  const phone = await signIn(reader, 390)
  await expect(button(phone, 'My topics (1)')).toBeVisible()
  await click(phone, 'Saved (2)')
  await expect(phone.locator('article h2')).toHaveText([paper.title, project.title])
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 390)
  await click(phone, 'Remove bookmark for ' + paper.title)
  await expect(button(phone, 'Saved (1)')).toBeVisible()
  await click(desktop, 'View following →')
  await click(desktop, 'Studies')
  await desktop.locator('article button[aria-label^="Bookmark "]').first().click()
  await expect(button(desktop, 'Refresh research desk')).toBeEnabled()
  await desktop.getByRole('searchbox').fill('publication')
  await click(desktop, 'Refresh research desk')
  await expect(button(desktop, 'Saved (2)')).toBeVisible()
  await expect(button(desktop, 'Studies')).toHaveAttribute('aria-pressed', 'true')
  await expect(desktop.getByRole('searchbox')).toHaveValue('publication')
  await desktop.getByRole('searchbox').clear()
  await click(desktop, 'Saved (2)')
  await expect(desktop.locator('article h2').last()).toHaveText(project.title)
  await expect(desktop.getByText(paper.title)).toHaveCount(0)
  console.log('Older bookmarks, cross-device changes and independent concurrent writes passed')

  await query(admin.from('posts').update({ status: 'failed' }).eq('slug', run))
  await phone.reload()
  await click(phone, 'Saved (2)')
  await expect(phone.getByText(project.title)).toHaveCount(0)
  await phone.getByText('Unavailable bookmarks (1)').click()
  await click(phone, 'Remove bookmark for /projects/' + run)
  await expect(button(phone, 'Saved (1)')).toBeVisible()
  await click(desktop, 'Account menu')
  await desktop.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(desktop.getByRole('heading', { name: /Discover what works/ })).toBeVisible()
  console.log('Withdrawn items, cleanup and return to the public homepage passed')
} finally {
  await browser.close()
  await query(admin.from('sp500_models').delete().in('id', models))
  await query(admin.from('papers').delete().eq('source', 'manual').like('source_id', run + '%'))
  for (const id of accounts) await query(admin.auth.admin.deleteUser(id))
}
