import { test, expect } from '@playwright/test'

test('Teaching materials open without signing in', async ({ page, request }) => {
  await page.goto('/teach')
  await expect(page.getByRole('heading', { name: 'The Overfitting Game' })).toBeVisible()
  for (const [name, filename, signature] of [
    ['Student packet · ZIP', 'student.zip', 'PK'],
    ['Instructor guide · PDF', 'instructor.pdf', '%PDF'],
    ['assignment and sample report', 'assignment.pdf', '%PDF'],
  ]) {
    const link = page.getByRole('link', { name })
    const url = '/course/mission-1/' + filename
    await expect(link).toHaveAttribute('href', url)
    const response = await request.get(url)
    expect(response.status()).toBe(200)
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('link', { name: /open the timing exercise/i }).click()
  await expect(page).toHaveURL(/\/research\/timing$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('When does the trade happen?')
})
