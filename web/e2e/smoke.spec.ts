/**
 * Smoke tests — cover the critical user journey end-to-end.
 *
 * These tests require a running Next.js server (started automatically locally
 * via playwright.config.ts webServer; in CI the server must be started separately
 * with a real Supabase project or a local Supabase stack).
 *
 * Skipped tests are marked with test.skip() and document what's needed before
 * they can run (e.g., a seeded test account).
 */

import { test, expect } from '@playwright/test'

// ---------------------------------------------------------------------------
// Public pages (no auth required)
// ---------------------------------------------------------------------------

test('landing page renders ConvexPi brand', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/ConvexPi/i)
  await expect(page.getByText(/ConvexPi/i).first()).toBeVisible()
})

test('landing page has a call-to-action link', async ({ page }) => {
  await page.goto('/')
  const cta = page.getByRole('link', { name: 'Begin with Mission 1', exact: true })
  await expect(cta).toBeVisible()
  await expect(cta).toHaveAttribute('href', '/getting-started')
})

test('nav reaches the competitions page', async ({ page }) => {
  await page.goto('/')
  const menu = page.getByRole('button', { name: 'Open menu' })
  if (await menu.isVisible()) {
    await menu.click()
    await expect(page.getByRole('dialog').getByRole('link', { name: 'Competitions' })).toHaveAttribute('href', '/compete')
    return
  }
  // /compete sits inside the "Practice" dropdown, which mounts its items on open. The items render
  // as role=menuitem (not link), and a regex `name` is matched against the WHOLE accessible name —
  // so the old `getByRole('link', { name: /Compete/i })` could never match the "Competitions" label.
  await page.getByRole('button', { name: 'Practice' }).click()
  const item = page.getByRole('menu').getByRole('menuitem', { name: 'Competitions' })
  await expect(item).toBeVisible()
  await expect(item).toHaveAttribute('href', '/compete')
})

test('/compete page renders leaderboard or redirect', async ({ page }) => {
  await page.goto('/compete')
  // Either shows leaderboard content or redirects to login — both acceptable
  const isLogin = page.url().includes('/login')
  const hasContent = await page.getByText(/leaderboard|compete|rank/i).first().isVisible().catch(() => false)
  expect(isLogin || hasContent).toBe(true)
})

test('login page renders email field', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByLabel(/email/i).first()).toBeVisible()
})

test('/getting-started page renders step headings', async ({ page }) => {
  await page.goto('/getting-started')
  await expect(page.getByText(/your first Lab strategy/i)).toBeVisible()
  await expect(page.getByText(/run mission 1/i)).toBeVisible()
  await expect(page.getByText(/read your report/i)).toBeVisible()
})

test('/getting-started keeps the public demo separate from classroom submission', async ({ page }) => {
  await page.goto('/getting-started')
  await expect(page.getByRole('link', { name: 'Check the public demo' })).toHaveAttribute('href', '/compete/demo-fall-2026')
  await expect(page.locator('a[href$="/submit"]')).toHaveCount(0)
  await expect(page.locator('a[href="/classroom/join"]').first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('/sdks practice works without a key or a submission', async ({ page }) => {
  await page.goto('/sdks')
  for (const language of ['Python', 'R', 'Julia']) {
    await page.getByText('Install for ' + language, { exact: true }).click()
  }
  await expect(page.locator('details[open]')).toHaveCount(3)
  await expect(page.locator('pre').filter({ hasText: /cpk_|submit\(|CONVEXPI_API_KEY/ })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Try the research timing exercise' })).toHaveAttribute('href', '/research/timing')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('/getting-started Colab link points to mission notebook', async ({ page }) => {
  await page.goto('/getting-started')
  const colabLink = page.getByRole('link', { name: /open mission 1 in colab/i })
  await expect(colabLink).toBeVisible()
  const href = await colabLink.getAttribute('href')
  expect(href).toContain('colab.research.google.com')
  expect(href).toContain('mission_01')
})

// ---------------------------------------------------------------------------
// Mobile nav (responsive layout)
// ---------------------------------------------------------------------------

test('mobile: hamburger menu button is visible', async ({ page }) => {
  // Force a small viewport
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const hamburger = page.getByRole('button', { name: /open menu/i })
  await expect(hamburger).toBeVisible()
})

test('mobile: drawer opens when hamburger clicked', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: /open menu/i }).click()
  // The drawer flattens every group into plain links, so scope to the drawer to avoid matching the
  // footer's copy of the same link.
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Competitions' })).toBeVisible()
})

// ---------------------------------------------------------------------------
// Authenticated flow (requires TEST_USER_EMAIL / TEST_USER_PASSWORD env vars)
// ---------------------------------------------------------------------------

const TEST_EMAIL    = process.env.TEST_USER_EMAIL    ?? ''
const TEST_PASSWORD = process.env.TEST_USER_PASSWORD ?? ''
const HAS_TEST_CREDS = Boolean(TEST_EMAIL && TEST_PASSWORD)

test.describe('authenticated user journey', () => {
  test.skip(!HAS_TEST_CREDS, 'Set TEST_USER_EMAIL and TEST_USER_PASSWORD to run auth tests')

  test('can log in', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel(/email/i).first().fill(TEST_EMAIL)
    await page.getByLabel(/password/i).first().fill(TEST_PASSWORD)
    await page.getByRole('button', { name: /sign in/i }).click()
    // Should land on dashboard or homepage after successful login
    await page.waitForURL(/dashboard|\/$/, { timeout: 10_000 })
    await expect(page.getByText(/sign out/i).first()).toBeVisible()
  })

  test('can navigate to submission editor', async ({ page }) => {
    // Assumes already logged in (storage state would be shared if configured)
    await page.goto('/compete')
    const editor = page.locator('.monaco-editor, [data-testid="code-editor"]').first()
    await expect(editor).toBeVisible({ timeout: 10_000 })
  })

  test('submit button is present on compete page', async ({ page }) => {
    await page.goto('/compete')
    const submitBtn = page.getByRole('button', { name: /submit/i })
    await expect(submitBtn).toBeVisible({ timeout: 10_000 })
  })

  test('leaderboard table renders after submission', async ({ page }) => {
    await page.goto('/compete')
    // Leaderboard should render immediately (even if empty)
    await expect(page.getByRole('table').first()).toBeVisible({ timeout: 10_000 })
  })
})

// ---------------------------------------------------------------------------
// API health checks
// ---------------------------------------------------------------------------

test('api routes respond correctly to unauthenticated requests', async ({ request }) => {
  // POST /api/submissions requires auth — should return 401, not 500
  const res = await request.post('/api/submissions', {
    failOnStatusCode: false,
    data: { strategy_name: 'test', code: 'class MyStrategy: pass', cohort_id: 'x' },
  })
  expect(res.status()).toBe(401)
})
