// Use only with a disposable local Supabase instance and local production build.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'

const api = process.env.NEXT_PUBLIC_SUPABASE_URL
const site = process.env.NEXT_PUBLIC_SITE_URL
for (const url of [api,site]) assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/)
const db = createClient(api, process.env.SUPABASE_SERVICE_KEY, { auth: { persistSession:false } })
const browser = await chromium.launch()
const users = []
async function query(request) {
  const {data,error} = await request
  if (error) throw new Error(error.message)
  return data
}
const card = page => page.getByRole('region',{name:'Question of the week'})
const text = 'How would this change after costs?'
async function viewer(width) {
  const credentials = {email:'weekly'+randomBytes(8).toString('hex')+'@example.com',password:randomBytes(20).toString('hex')}
  const {user} = await query(db.auth.admin.createUser({...credentials,email_confirm:true}))
  users.push(user.id)
  const page = await browser.newPage({viewport:{width,height:950}})
  await page.route('**/*', route => [api,site].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort())
  await page.goto(site)
  const prompt = card(page).getByRole('heading')
  const title = await prompt.innerText()
  const href = await prompt.locator('a').getAttribute('href')
  await card(page).getByText('Start the discussion').click()
  await page.waitForURL(site+href)
  await expect(page.getByRole('heading',{level:1})).toHaveText(title)
  await page.getByText('Sign in to start the discussion',{exact:false}).click()
  await page.waitForFunction(()=>Object.keys(document.querySelector('#email')??{}).some(k=>k.startsWith('__reactProps')))
  await page.locator('#email').fill(credentials.email)
  await page.locator('#password').fill(credentials.password)
  await page.locator('button[type=submit]').click()
  await page.waitForURL(site+href)
  await expect(page.getByRole('textbox',{name:'Start the discussion'})).toBeVisible()
  return {page,href,title}
}

try {
  const {page:a,href,title} = await viewer(1360)
  const {page:b} = await viewer(390)
  const entries = () => query(db.from('forum_entries').select('id,parent_id,title,subject,body,kind').in('author_id',users))
  await a.goto(site)
  await expect(a.getByRole('heading',{name:'Research desk',exact:true})).toBeVisible()
  await expect(card(a).getByRole('heading')).toHaveText(title)
  await expect(card(a).getByText('Start the discussion')).toHaveAttribute('href',href)
  if (process.env.CAPTURE_WEEKLY) await a.screenshot({path:'../desk.png'})
  await card(a).getByText('Start the discussion').click()
  const post = page => page.getByRole('button',{name:'Post publicly'})
  await a.getByRole('textbox',{name:'Start the discussion'}).fill('What about the year before?')
  await b.getByRole('textbox',{name:'Start the discussion'}).fill(text)
  assert.deepEqual(await entries(),[])
  await post(a).click()
  await a.waitForURL(/forum\?thread=/)
  await expect(a.getByText('What about the year before?')).toBeVisible()
  await post(b).click()
  await expect(b.getByText(/already started/)).toBeVisible()
  assert.equal((await entries()).length,1)
  await expect(b.getByRole('textbox',{name:'Your reply'})).toHaveValue(text)
  await b.getByRole('button',{name:'Post public reply'}).click()
  await b.waitForURL(/forum\?thread=.*&answer=/)
  await expect(b.getByText(text,{exact:true})).toBeVisible({timeout:15000})
  const rows = await entries()
  const question = rows.find(row=>row.kind==='question')
  assert.equal(rows.length,2)
  assert.equal(question.title,title)
  assert(question.subject.startsWith('/replications/'))
  assert.equal(rows.find(row=>row.kind==='answer')?.parent_id,question.id)
  for (const page of [a,b]) {
    await page.goto(site)
    await expect(card(page).getByText('Join discussion · 2 posts')).toBeVisible()
    await card(page).getByText('Join discussion · 2 posts').click()
    await expect(page.getByText(text,{exact:true})).toBeVisible()
    await expect(page.getByText('Check the research behind this question')).toBeVisible()
  }
  console.log('Guest sign-in, desk, explicit posts, competing starts, replies, shared thread and counts passed.')
} finally {
  await browser.close()
  for (const id of users.reverse()) await query(db.auth.admin.deleteUser(id))
}
