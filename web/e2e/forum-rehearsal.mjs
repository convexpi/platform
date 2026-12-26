// Run on a disposable local stack with contributions, community and forum activity applied.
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
  await expect(p.getByRole('link', { name: 'Following', exact: true })).toBeVisible({ timeout: 30000 })
  return p
}

try {
  const guest = await page(320)
  await guest.goto(site + '/forum')
  await expect(guest.getByRole('link', {name:'Sign in to ask a question'})).toBeVisible()
  assert.equal(await guest.evaluate(() => document.documentElement.scrollWidth), 320)
  const subject = '/research/publication'
  const discussion = '/forum?research=' + encodeURIComponent(subject)
  const reader = await member('reader', discussion)
  for (const name of ['forum_entries','forum_votes','forum_reports','forum_listing','forum_scores']) {
    assert.ok((await client.from(name).select('*').limit(1)).error)
  }
  assert.ok((await client.from('forum_votes').insert({target:subject,value:1,user_id:accounts[0]})).error)
  const score = reader.getByLabel('Score for this research')
  const old = Number(await score.innerText())
  for (const [action, expected] of [['Upvote',1],['Downvote',-1],['Downvote',0]]) {
    await click(reader,action + ' this research')
    await expect(score).toHaveText(String(old + expected), {timeout:10000})
  }
  await reader.goto(site + subject)
  await click(reader,'Upvote this research')
  await expect(reader.getByLabel('Score for this research')).toHaveText(String(old + 1), {timeout:10000})
  await reader.getByRole('link',{name:/Discuss this research/}).click()
  await expect(score).toHaveText(String(old + 1), {timeout:10000})
  console.log('Guest access, direct DB restrictions and reversible cross-page votes passed')

  const title = 'How do the fixed windows work? ' + run
  await click(reader,'Ask a question')
  await reader.getByLabel('Question title').fill(title)
  await reader.getByLabel('Question details').fill('I tried five years and ten years. <b>Plain text</b>')
  await click(reader,'Post question')
  await reader.waitForURL('**/forum?thread=*')
  const path = '/forum' + new URL(reader.url()).search
  await expect(reader.getByText(/<b>Plain text<\/b>/)).toBeVisible()
  await expect(button(reader,'Upvote ' + title)).toBeDisabled()
  await expect(button(reader, 'Following question')).toBeVisible()
  const helper = await member('helper',path,390)
  const watcher = await member('watcher',path,390)
  await click(watcher, 'Follow question')
  await expect(button(watcher, 'Following question')).toBeVisible({ timeout: 20000 })
  await watcher.goto(site + '/forum?view=following')
  await expect(watcher.getByRole('link', {name: title})).toBeVisible()
  assert.equal((await query(client.from('forum_subscriptions').select('user_id'))).length,1)
  await click(helper,'Upvote ' + title)
  await expect(helper.getByLabel('Score for ' + title)).toHaveText('1',{timeout:10000})
  await helper.getByLabel('Your answer').fill('Hold the six strategies fixed across the windows.')
  await click(helper,'Post answer')
  await expect(helper.getByText('Hold the six strategies fixed across the windows.')).toBeVisible({timeout:12000})
  await expect(button(helper,'Accept answer')).toHaveCount(0)
  const inbox = async p => (await (await p.request.get(site + '/api/notifications')).json())
  const readerInbox = await inbox(reader)
  assert.equal(readerInbox.unread, 1)
  assert.equal(readerInbox.notifications[0].type, 'forum_reply')
  assert.equal((await inbox(helper)).unread, 0)
  const watcherInbox = await inbox(watcher)
  assert.equal(watcherInbox.unread, 1)
  const foreign = watcherInbox.notifications[0].id
  assert.deepEqual(await query(client.from('forum_alerts').select('id').eq('id',foreign)), [])
  assert.deepEqual(await query(client.from('forum_alerts').update({read:true}).eq('id',foreign).select()), [])
  assert.ok((await client.from('forum_alerts').update({type:'forum_accepted'}).eq('id',readerInbox.notifications[0].id)).error)
  await watcher.goto(site + '/notifications')
  await expect(watcher.getByText(/replied to/)).toBeVisible()
  assert.equal((await inbox(watcher)).unread, 1)
  await click(watcher,'Mark all read')
  await expect.poll(async () => (await inbox(watcher)).unread, {timeout:20000}).toBe(0)
  await watcher.goto(site + path)
  await click(watcher,'Following question')
  await expect(button(watcher,'Follow question')).toBeVisible({timeout:20000})
  await reader.goto(site + '/')
  const panel = reader.getByRole('region',{name:'Forum updates'})
  await expect(panel.getByText(/replied to/)).toBeVisible()
  await panel.getByText(/replied to/).click()
  await reader.waitForURL('**/forum?thread=**#entry-**')
  await expect.poll(async () => (await inbox(reader)).unread, {timeout:20000}).toBe(0)
  console.log('Question subscriptions, private inbox, read controls and Research Desk links passed')
  await click(reader,'Accept answer')
  await expect(reader.getByText('Accepted answer',{exact:true})).toBeVisible({timeout:10000})
  await click(reader,'Upvote answer by helper' + run)
  await expect(reader.getByLabel('Score for answer by helper' + run)).toHaveText('1',{timeout:10000})
  await click(helper,'Report')
  await expect(helper.getByText('Reported for review')).toBeVisible({timeout:10000})
  await click(helper,'Notifications')
  const notice = helper.getByRole('link',{name:/accepted your answer/})
  await expect(notice).toBeVisible({timeout:20000})
  await notice.click()
  await helper.waitForURL('**/forum?thread=**#entry-**')
  await helper.goto(site + '/profile/helper' + run)
  await expect(helper.getByText('Helper',{exact:true})).toBeVisible({timeout:20000})
  await expect(helper.getByRole('link',{name: title + ' →'})).toBeVisible()
  const stats = () => query(client.from('contributor_reputation').select('reputation,n_accepted').eq('user_id',accounts[1]))
  assert.deepEqual(await stats(), [{reputation:5,n_accepted:1}])
  await click(reader,'Undo acceptance')
  await expect.poll(stats,{timeout:20000}).toEqual([])
  assert.equal((await inbox(helper)).notifications.length,0)
  console.log('Mobile alert, profile attribution, reversal of credit and badge passed')
  assert.equal((await query(db.from('forum_reports').select('entry_id').eq('reporter_id',accounts[1]))).length,1)
  console.log('Research-linked question, answer, owner acceptance, vote and private report passed')
  await Promise.all([helper,reader].map(p=>p.goto(site + '/forum?room=code')))
  await reader.getByLabel('Message',{exact:true}).fill('Chat check ' + run)
  await click(reader,'Send')
  await expect(helper.getByText('Chat check ' + run)).toBeVisible({timeout:18000})
  await guest.goto(site + '/forum?room=start')
  await expect(guest.getByText('Updates every 4s')).toBeVisible({timeout:12000})
  await expect(guest.getByText('Chat check ' + run)).toHaveCount(0)
  reader.once('dialog',dialog=>dialog.accept())
  const line = reader.getByRole('log').locator(':scope > div').filter({hasText:run})
  await click(line,'Remove')
  await expect(helper.getByText('Chat check ' + run)).toHaveCount(0,{timeout:18000})
  console.log('Chat delivery, room separation and author removal passed')
} finally {
  await browser.close()
  for (const id of accounts) await query(db.auth.admin.deleteUser(id))
}
