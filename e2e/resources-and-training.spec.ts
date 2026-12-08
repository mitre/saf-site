import { expect, test } from '@playwright/test'

/**
 * E2E coverage for Resources (HDF Schema Viewer, Media & Downloads), Training,
 * and Accessibility statement pages.
 */

test('HDF Schema Viewer loads schema JSON and switches sub-schema tabs', async ({ page }) => {
  const pageErrors: string[] = []
  page.on('pageerror', err => pageErrors.push(err.message))

  // Stub third-party Osano consent script so its production-only CORS calls
  // to consent.api.osano.com don't emit 403 noise on localhost.
  await page.route('https://cmp.osano.com/**', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: '',
    }))

  await page.goto('/resources/schema', { waitUntil: 'networkidle' })

  // Wait for async fetch of /exec-json-schema.json and vue3-json-viewer mount
  await expect(page.locator('.schema-viewer-error')).toHaveCount(0)
  const tablist = page.getByRole('tablist', { name: 'HDF schema sections' })
  await expect(tablist).toBeVisible({ timeout: 10_000 })

  const fullTab = page.getByRole('tab', { name: 'Full Schema' })
  const platformTab = page.getByRole('tab', { name: 'Platform' })
  await expect(fullTab).toHaveAttribute('data-state', 'active')

  await platformTab.click()
  await expect(platformTab).toHaveAttribute('data-state', 'active')
  await expect(page.locator('.schema-tabpanel[data-state="active"] .jv-container')).toBeVisible()
  await expect(page.locator('.schema-tabpanel[data-state="active"]')).toContainText('target_id')

  expect(pageErrors).toEqual([])
})

test('Media & Downloads page renders downloadable PDFs and external links', async ({ page }) => {
  await page.goto('/resources/media', { waitUntil: 'networkidle' })

  await expect(page.getByRole('heading', { name: /Media & Downloads/i })).toBeVisible()
  const pdfLinks = page.locator('a[href$=".pdf"]')
  expect(await pdfLinks.count()).toBeGreaterThanOrEqual(5)
})

test('Training page renders training links, upcoming sessions, and class list', async ({ page }) => {
  await page.goto('/training/', { waitUntil: 'load' })

  await expect(page.getByRole('link', { name: /Training Site - GitHub/i })).toBeVisible()
  await expect(page.locator('#upcoming-classes')).toBeVisible()
  await expect(page.locator('#classes')).toBeVisible()
})

test('Accessibility page loads cleanly with landmarks and heading', async ({ page }) => {
  const res = await page.goto('/accessibility', { waitUntil: 'networkidle' })
  expect(res?.status()).toBeLessThan(400)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})
