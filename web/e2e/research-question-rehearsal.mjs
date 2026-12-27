// Run only with local Supabase and a disposable database.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'

const api = process.env.NEXT_PUBLIC_SUPABASE_URL
const site = process.env.NEXT_PUBLIC_SITE_URL
for (const url of [api,site]) assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/)
const db = createClient(api, process.env.SUPABASE_SERVICE_KEY, { auth: {persistSession:false} })
const run = randomBytes(6).toString('hex')
const login = {email:'draft'+run+'@example.com', password:randomBytes(20).toString('hex')}
async function query(req) {
  const {data, error} = await req
  if (error) throw new Error(error.message)
  return data
}
const b = await chromium.launch()
let user, paper
try {
  user = (await query(db.auth.admin.createUser({...login,email_confirm:true}))).user
  paper = await query(db.from('papers').insert({source:'example',source_id:run,title:'Window sensitivity '+run,
    authors:['A. Reader'],year:2025,doi:'10.0000/example',curation_status:'approved'}).select('id').single())
  const p = await b.newPage({viewport:{width:390,height:920}})
  p.setDefaultTimeout(30000)
  await p.route('**/*', route => [api,site].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort())
  const button = name => p.getByRole('button',{name,exact:true})
  const dialog = p.getByRole('dialog')
  const click = name => button(name).click()
  const mine = () => query(db.from('forum_entries').select('subject,title,body,area').eq('author_id',user.id))
  const title = 'Which year matters most? '+run
  const details = 'I compared the archived monthly returns.'
  const path = '/replications/amihud_illiquidity'
  await p.goto(site+path)
  await expect(p.getByLabel('Score for this research')).toBeVisible()
  await p.getByRole('combobox',{name:'Omit one year'}).selectOption('2008')
  await click('Ask about this year')
  await expect(dialog.getByText(/Omit 2008/)).toBeVisible()
  await dialog.getByLabel('Question title').fill(title)
  await dialog.getByLabel('Your details').fill(details)
  await click('Sign in to continue')
  await p.waitForURL(/\/login\?next=/)
  const next = new URL(p.url()).searchParams.get('next')
  assert(next.startsWith('/forum?research='+encodeURIComponent(path)+'&draft='))
  assert(!next.includes(run))
  await p.waitForFunction(()=>Object.keys(document.querySelector('#email')??{}).some(k=>k.startsWith('__reactProps')))
  await p.locator('#email').fill(login.email)
  await p.locator('#password').fill(login.password)
  await p.locator('button[type=submit]').click()
  await p.waitForURL(site+next)
  await expect(dialog.getByLabel('Your details')).toHaveValue(details,{timeout:15000})
  await expect(dialog.getByLabel('Question title')).toHaveValue(title)
  await expect(dialog.getByText(/Omit 2008/)).toBeVisible()
  assert.deepEqual(await mine(),[])
  await dialog.getByLabel('Question title').fill(title+' edited')
  await dialog.getByRole('button',{name:'Post question'}).click()
  await p.waitForURL(/forum\?thread=/)
  const [posted] = await mine()
  assert.equal(posted.title,title+' edited')
  assert.equal(posted.subject,path)
  assert.equal(posted.area,'research')
  assert(posted.body.startsWith(details))
  assert(posted.body.includes('Omit 2008'))
  assert(posted.body.endsWith(path+'?omit=2008#robustness'))
  assert.equal(await p.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith('research-question:')).length),0)
  await p.goto(site+path)
  await expect(p.getByLabel('Score for this research')).toBeVisible()
  await click('Ask about this result')
  await dialog.locator('summary').click()
  await expect(dialog.getByText(title+' edited')).toBeVisible()
  await click('Close question')
  console.log('Guest draft, sign-in, review, explicit post, source, clearing and recent questions passed')
  const paperPath = '/papers/'+paper.id
  await p.goto(site+paperPath)
  await expect(p.getByLabel('Score for this research')).toBeVisible()
  await click('Ask about this paper')
  await expect(dialog.getByText(/A. Reader/)).toBeVisible()
  await dialog.getByLabel('Include these details').uncheck()
  await dialog.getByRole('button',{name:'Post question'}).click()
  await expect(dialog.getByRole('alert')).toBeVisible()
  assert.equal((await mine()).length,1)
  await dialog.getByLabel('Your details').fill(details)
  await dialog.getByRole('button',{name:'Post question'}).click()
  await p.waitForURL(/forum\?thread=/)
  const paperPost = (await mine()).find(r=>r.subject===paperPath)
  assert.equal(paperPost.body,details+'\n\nhttps://www.convexpi.ai'+paperPath)
  console.log('Paper citation, optional details, validation and posting passed')
  await p.goto(site+'/research?study=industry&offset=1&costs=true#studies')
  await expect(p.getByRole('checkbox',{name:/Charge 10 bps/})).toBeChecked()
  await click('Ask about this chart')
  await dialog.getByLabel('Your details').fill(details)
  await dialog.getByRole('button',{name:'Post question'}).click()
  await p.waitForURL(/forum\?thread=/)
  await expect(p.getByText('Research library experiments',{exact:true})).toBeVisible()
  await expect(p.getByLabel('Score for this research')).toHaveCount(0)
  const chart = (await mine()).find(r=>r.subject==='/research')
  assert(chart.body.endsWith('/research?study=industry&offset=1&costs=true#studies'))
  console.log('Library discussion, selected chart and cost settings passed')
} finally {
  await b.close()
  if (user) await query(db.auth.admin.deleteUser(user.id))
  if (paper) await query(db.from('papers').delete().eq('id',paper.id))
}
