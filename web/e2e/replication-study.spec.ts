import { test, expect } from '@playwright/test'
import { createHash } from 'node:crypto'
import archive from '../public/research/study-results.json'

test('open a study, change the omitted year and verify the offline notebook', async ({ page }) => {
  await page.goto('/replications')
  await page.getByRole('link', { name: 'Value (HML) →', exact: true }).click()
  await expect(page).toHaveURL(/\/replications\/fama_french_hml$/)
  const select = page.getByRole('combobox', { name: 'Omit one year' })
  await select.selectOption('2020')
  await expect(page.getByText('Without 2020')).toBeVisible()
  await page.getByRole('button', { name: 'Start the next January' }).click()
  await expect(select).toHaveValue('1993')
  const pending = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download notebook', exact: true }).click()
  const download = await pending
  const bytes = Buffer.concat(await (await download.createReadStream()).toArray())
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(archive.studies.fama_french_hml.notebook_sha256)
  expect(JSON.parse(bytes.toString()).metadata.convexpi.strategy).toBe('fama_french_hml')
  await page.getByText('Dates, input files and checksums').click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('a live study identifies changed inputs and an unknown strategy has no page', async ({ page }) => {
  await page.goto('/replications/moskowitz_ooi_pedersen_trend')
  await expect(page.getByText('Live inputs changed.')).toBeVisible()
  await expect(page.getByText(/18 continuous futures/)).toBeVisible()
  const response = await page.goto('/replications/not_a_replication')
  expect(response?.status()).toBe(404)
})
