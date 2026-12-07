import { expect, test } from '@playwright/test'

/**
 * E2E coverage for mobile navigation drawer (`375px`) and cross-page horizontal
 * overflow checks across mobile, tablet, and desktop viewports.
 */

const OVERFLOW_ROUTES = [
  '/content/',
  '/apps/',
  '/apps/heimdall',
  '/framework/',
  '/framework/validate',
  '/framework/harden',
  '/framework/plan',
  '/framework/normalize',
  '/framework/visualize',
  '/training/',
  '/resources/',
  '/resources/schema',
]

test('mobile hamburger menu opens, navigates, and closes cleanly at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/', { waitUntil: 'networkidle' })

  const hamburger = page.locator('button.VPNavBarHamburger')
  await expect(hamburger).toBeVisible()
  await hamburger.click()

  const navScreen = page.locator('.VPNavScreen')
  await expect(navScreen).toBeVisible()

  // Navigate via a top-level link inside the mobile drawer
  const contentLink = navScreen.getByRole('link', { name: 'Content' }).first()
  await expect(contentLink).toBeVisible()
  await contentLink.click()

  await expect(page).toHaveURL(/\/content\/?/)
  await expect(navScreen).not.toBeVisible()
})

test.describe('no unintended horizontal overflow across key routes', () => {
  for (const width of [375, 768, 1280]) {
    test(`key routes have no horizontal scrollbar at ${width}px`, async ({ page }) => {
      test.setTimeout(60_000)
      await page.setViewportSize({ width, height: 900 })

      for (const route of OVERFLOW_ROUTES) {
        await page.goto(route, { waitUntil: 'load' })
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }))
        expect(
          scrollWidth,
          `${route} overflows horizontally at ${width}px (scrollWidth=${scrollWidth} > clientWidth=${clientWidth})`,
        ).toBeLessThanOrEqual(clientWidth)
      }
    })
  }
})
