import { test, expect } from '@playwright/test'

test('check equal periods, hold the group fixed and export both files', async ({ page }) => {
  await page.goto('/research/publication')
  await expect(page.getByText('11 of 16', { exact: true })).toBeVisible()
  await expect(page.getByText(/9 of the 11 strategies/)).toBeVisible()
  await page.getByRole('checkbox', { name: /Keep the same strategies/ }).check()
  await page.getByRole('button', { name: /^5 years/ }).click()
  await expect(page.getByText(/2 of the 3 strategies/)).toBeVisible()
  await page.getByRole('link', { name: 'Link to this view' }).click()
  await expect(page).toHaveURL(/years=5&fixed=1/)
  await page.reload()
  await expect(page.getByRole('checkbox', { name: /Keep the same strategies/ })).toBeChecked()
  await page.getByText('Why 10 strategies are missing').click()
  await expect(page.getByText('Earnings yield', { exact: true }).first()).toBeVisible()
  for (const [name, count] of [[/Download results/, 7], [/Monthly inputs/, 17]] as const) {
    const pending = page.waitForEvent('download')
    await page.getByRole('button', { name }).click()
    const file = await pending
    const body = Buffer.concat(await (await file.createReadStream()).toArray()).toString('utf8')
    expect(body.trim().split('\n')).toHaveLength(count)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('link', { name: 'Book-to-market', exact: true }).click()
  await page.getByRole('link', { name: /Compare equal windows around/ }).click()
  await expect(page.locator('#fama_french_hml')).toContainText('1983–1992')
  await expect(page.locator('#fama_french_hml')).toContainText('1994–2003')
})
