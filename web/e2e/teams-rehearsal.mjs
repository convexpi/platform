// Run on a disposable local stack with all desk and community migrations applied.
import { chromium, expect } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'

const api = process.env.NEXT_PUBLIC_SUPABASE_URL
const site = process.env.NEXT_PUBLIC_SITE_URL
for (const url of [api, site]) assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/)
const connect = key => createClient(api, key, { auth: { persistSession: false, autoRefreshToken: false } })
const db = connect(process.env.SUPABASE_SERVICE_KEY)
const client = connect(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
const run = randomBytes(5).toString('hex')
const accounts = []
async function query(req) {
  const { data, error } = await req
  if (error) throw new Error(error.message)
  return data
}
const browser = await chromium.launch()
const button = (p, name) => p.getByRole('button', { name, exact: true })
const click = (p, name) => button(p, name).click({timeout:15000})
async function page(width = 1360) {
  const p = await browser.newPage({viewport: {width, height: 960}})
  p.setDefaultTimeout(60000)
  await p.route('**/*', route => [api, site].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort())
  return p
}
async function member(label, next, width) {
  const login = {email: label + run + '@example.com', password: randomBytes(24).toString('hex')}
  const { user } = await query(db.auth.admin.createUser({ ...login, email_confirm: true }))
  accounts.push(user.id)
  if (label === 'reader') await query(client.auth.signInWithPassword(login))
  const p = await page(width)
  await p.goto(site + '/login?next=' + encodeURIComponent(next))
  await p.waitForFunction(() => Object.keys(document.querySelector('#email') ?? {}).some(s => s.startsWith('__reactProps')))
  await p.locator('#email').fill(login.email)
  await p.locator('#password').fill(login.password)
  await p.locator('button[type=submit]').click()
  await p.waitForURL(site + next)
  // The destination may start streaming before the signed-in controls hydrate.
  await expect(button(p, 'Notifications')).toBeVisible({ timeout: 30000 })
  return p
}

try {
  const path = '/teams?study=amihud_illiquidity'
  const guest = await page(320)
  await guest.goto(site + path)
  await expect(guest.getByRole('link',{name:'Sign in to join this team →'})).toBeVisible()
  assert.equal(await guest.evaluate(()=>document.documentElement.scrollWidth),320)
  await guest.getByText('Check your notebook output').click()
  await guest.getByLabel('Observations').fill('299')
  await guest.getByLabel('Gross Sharpe').fill('0.691')
  await expect(guest.getByText(/count and gross Sharpe match/)).toBeVisible()
  await guest.getByLabel('Observations').fill('300')
  await expect(guest.getByText(/Observation count differs/)).toBeVisible()
  await guest.goto(site + '/community/activity')
  assert.equal(new URL(guest.url()).pathname, '/login')
  const contributor = await member('writer',path,390)
  const reader = await member('reader','/community')
  for (const table of ['research_people','research_activity','replication_members','replication_reviews'])
    assert.ok((await client.from(table).select('*')).error)
  assert.ok((await client.rpc('network_activity',{viewer:accounts[0]})).error)
  await contributor.getByLabel('Choose a task').selectOption('stress')
  await click(contributor,'Join team')
  await expect(contributor.getByText('My task · Test an assumption')).toBeVisible({timeout:20000})
  await reader.goto(site+'/community?view=teams&q=writer'+run)
  await expect(reader.getByText('Amihud team →')).toBeVisible()
  await click(reader,'Follow')
  await expect(button(reader,'Following')).toBeVisible({timeout:15000})
  const title = 'A change in assumed costs ' + run
  await contributor.getByLabel('What did you find?').fill(title)
  await contributor.getByLabel('Evidence and steps').fill('Local fixture for review. Check the assumptions against the same dates and source.')
  await click(contributor,'Publish for review')
  await contributor.waitForURL(url=>url.pathname==='/forum' && url.searchParams.has('thread'),{timeout:22000})
  const id = new URL(contributor.url()).searchParams.get('thread')
  const inspect = async () => (await query(db.rpc('network_activity',{viewer:accounts[1]}))).filter(r=>r.thread_id===id)
  assert.equal((await inspect())[0].reason, 'Researcher you follow')
  await reader.goto(site+'/')
  await click(reader,'Following')
  const network = reader.getByRole('region',{name:'My network'})
  await expect(network.getByText(new RegExp(title))).toBeVisible()
  await network.getByText('Full activity feed →').click()
  await reader.waitForURL(site+'/community/activity')
  await expect(reader.getByText(new RegExp(title))).toBeVisible()
  console.log('Mobile team, search, researcher follow, evidence, personalized feed and access checks passed')
  await expect(contributor.getByText('Other members can review your result.')).toBeVisible()
  await expect(contributor.getByLabel('Type of contribution')).toHaveCount(0)
  await reader.goto(site+'/teams/reviews')
  await reader.getByRole('link',{name:new RegExp(title)}).click()
  await reader.waitForURL(site+'/forum?thread='+id)
  await reader.getByLabel('Type of contribution').selectOption('different')
  await reader.getByLabel('Review evidence').fill('The first observation differs on the same archived inputs. I used 299 rows.')
  await click(reader,'Post review')
  await reader.waitForURL(url=>url.hash.startsWith('#entry-'))
  await expect(reader.getByText('1 differed')).toBeVisible({timeout:15000})
  await expect(reader.getByLabel('Type of contribution')).toHaveCount(0)
  await guest.goto(site+'/teams/reviews')
  await expect(guest.getByRole('link',{name:new RegExp(title)})).toHaveCount(0)
  await guest.getByRole('link',{name:'Differences',exact:true}).click()
  await expect(guest.getByRole('link',{name:new RegExp(title)})).toBeVisible({timeout:20000})
  assert.equal(await guest.evaluate(()=>document.documentElement.scrollWidth),320)
  await contributor.reload()
  await expect(contributor.getByText('Review · Different result',{exact:true})).toBeVisible()
  await click(contributor,'Accept answer')
  await expect(contributor.getByText('Accepted answer',{exact:true})).toBeVisible({timeout:15000})
  await expect(contributor.getByText('1 differed')).toBeVisible()
  await expect(contributor.getByText('✓ Solved')).toHaveCount(0)
  console.log('Baseline comparison, queue filters, reviewer access, disagreement and answer acceptance passed')
  await reader.goto(site+path)
  await click(reader,'Join team')
  await expect(reader.getByText('My task · Reproduce the baseline')).toBeVisible({timeout:15000})
  assert.equal((await inspect()).length, 1)
  assert.equal((await inspect())[0].reason, 'Team')
  await reader.goto(site+'/community?view=following')
  await click(reader,'Following')
  await expect(button(reader,'Follow')).toBeVisible({timeout:15000})
  assert.equal((await inspect())[0].reason, 'Team')
  await reader.goto(site+path)
  await click(reader,'Leave team')
  await expect(button(reader,'Join team')).toBeVisible({timeout:15000})
  assert.equal((await inspect()).length,0)
  await contributor.goto(site+path)
  await click(contributor,'Leave team')
  await expect(button(contributor,'Join team')).toBeVisible({timeout:15000})
  await expect(contributor.getByText(new RegExp(title))).toBeVisible()
  assert.ok((await db.from('forum_entries').insert({author_id:accounts[0],kind:'question',title,
    body:'Not a member',subject:'/replications/amihud_illiquidity',area:'research',replication_task:'stress'})).error)
  console.log('Deduplication, unfollow, leave, credit preservation and stale membership checks passed')
} finally {
  await browser.close()
  for (const id of accounts) await query(db.auth.admin.deleteUser(id))
}
