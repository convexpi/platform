import { expect, test } from '@playwright/test'
import { articles } from '../lib/blog'

test('read the blog from research, change the omission and open the study', async ({ page }) => {
  await page.goto('/research')
  await page.getByRole('navigation', { name: 'Research sections' }).getByRole('link', { name: /Blog/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The ConvexPi blog')
  await expect(page.getByRole('link', { name: 'RSS feed' })).toHaveAttribute('href', '/blog/feed.xml')
  const packet = page.getByRole('link', { name: 'Reading packet (PDF)' })
  await expect(packet).toHaveAttribute('href', '/blog/paper-walkthroughs.pdf')
  const pdf = await page.request.get('/blog/paper-walkthroughs.pdf')
  expect(pdf.status()).toBe(200)
  expect((await pdf.body()).subarray(0, 4).toString()).toBe('%PDF')
  for (const post of articles) {
    const date = post.issueDate ?? post.date
    const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: post.title }) })
    await expect(card.locator('time')).toHaveAttribute('datetime', date)
    const label = await card.locator('time').innerText()
    await page.getByRole('heading', { name: post.title }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(post.title)
    await expect(page.locator('article header time')).toHaveAttribute('datetime', date)
    await expect(page.locator('article header time')).toHaveText(label)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.getByRole('link', { name: /← The ConvexPi blog/ }).click()
  }
  await page.getByRole('heading', { name: 'Did one bad year sink value?' }).click()
  await page.getByRole('combobox', { name: 'Omit one year' }).selectOption('2022')
  await expect(page.getByText('Without 2022')).toBeVisible()
  await page.getByRole('link', { name: /Inspect the full value study/ }).click()
  await expect(page).toHaveURL(/\/replications\/fama_french_hml$/)
  expect((await page.goto('/blog/no-such-post'))?.status()).toBe(404)
})

test('trace citations and run the three paper exercises', async ({ page }) => {
  const papers = articles.filter(post => post.paper)
  expect(papers.length).toBeGreaterThanOrEqual(3)
  for (const post of papers) {
    await page.goto('/blog/' + post.slug)
    const source = page.getByRole('complementary', { name: 'Original paper' })
    await expect(source).toContainText(post.paper!.authors)
    await expect(source.getByRole('link').first()).toHaveAttribute('href', post.paper!.url)
    if (post.figure === 'discoveries') {
      await page.getByRole('button', { name: '23% pass' }).click()
      await expect(page.getByText('21.7%')).toBeVisible()
    } else if (post.figure === 'reversals') {
      await page.getByRole('slider').press('Home')
      await expect(page.getByText('29% · +2.9 bp')).toBeVisible()
    } else if (post.figure === 'earnings') {
      await page.getByRole('checkbox').uncheck()
      await expect(page.getByText('Gain of 3.4 percentage points')).toBeVisible()
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('reproduce the false discovery table and inspect its inputs', async ({ page }) => {
  await page.goto('/blog/how-many-signals-are-flukes')
  await page.getByRole('link', { name: /Reproduce all nine/ }).click()
  await expect(page).toHaveURL(/\/research\/false-discoveries$/)
  await expect(page.getByText('9 of 9')).toBeVisible()
  await page.getByRole('button', { name: 'Printed table' }).click()
  await expect(page.getByText('6 of 9')).toBeVisible()
  await expect(page.getByText('Rounds to 31%')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Workbook' }).click()
  await expect(page.getByText('9 of 9')).toBeVisible()
  for (const name of ['Download Python', 'Inputs and results (JSON)']) {
    const link = page.getByRole('link', { name })
    const response = await page.request.get((await link.getAttribute('href'))!)
    expect(response.ok()).toBe(true)
    if (name === 'Download Python') expect(await response.text()).toContain('def reproduce(')
    else expect((await response.json()).rows).toHaveLength(9)
  }
})

test('open paper exercises and compare daily and monthly timing', async ({ page }) => {
  await page.goto('/blog')
  await page.getByRole('link', { name: /Paper exercises/ }).click()
  await page.getByRole('link', { name: /Which daily moves/ }).click()
  await page.getByRole('slider', { name: 'Lag in trading days' }).press('Home')
  await expect(page.getByText(/Lag 1 · 0 of 420/)).toBeVisible()
  await page.getByRole('button', { name: 'Remove the skip' }).click()
  await expect(page.getByText(/Lag 1 · 1 of 420/)).toBeVisible()
  const link = page.getByRole('link', { name: /Download these weights/ })
  await expect(link).toHaveAttribute('download', 'reversal-adjacent.csv')
  expect(decodeURIComponent((await link.getAttribute('href'))!)).toContain('1,1,0.050000,0.238095')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('link', { name: 'ConvexPi reversal portfolio' }).click()
  await page.getByRole('link', { name: /See which daily moves/ }).click()
  await expect(page).toHaveURL(/\/research\/reversal-timing$/)
})

test('check Table 7 and move the first available price', async ({ page }) => {
  await page.goto('/blog/ai-and-the-earnings-clock')
  await page.getByRole('link', { name: /Check all four regressions/ }).click()
  await page.getByRole('button', { name: 'Rulebook' }).click()
  await expect(page.getByText('+3.4 percentage points')).toHaveCount(2)
  const price = page.getByRole('slider', { name: /First available price/ })
  await expect(page.getByText('-0.94%')).toBeVisible()
  for (let i = 0; i < 4; i++) await price.press('ArrowLeft')
  await expect(page.getByText('0.00%')).toBeVisible()
  await expect(page.getByText('+5.00%')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('link', { name: /Paper exercises/ }).click()
  await expect(page.locator('#papers h3')).toHaveCount(3)
  const link = page.getByRole('link', { name: /Download all three exercises/ })
  const response = await page.request.get((await link.getAttribute('href'))!)
  expect(response.ok()).toBe(true)
  const book = await response.json()
  expect(book.nbformat).toBe(4)
  expect(book.cells.filter((c: { cell_type: string }) => c.cell_type === 'code')).toHaveLength(3)
})
