import { expect, test } from '@playwright/test'

/**
 * E2E coverage for SAF app detail pages (`/apps/[slug]`), image asset loading
 * (`naturalWidth > 0`), and dark-mode theme switching (including reactive
 * `BrandIcon` dark-variant swapping).
 */

const APP_DETAIL_ROUTES = [
  { route: '/apps/heimdall', heading: /Heimdall/i },
  { route: '/apps/saf-cli', heading: /SAF CLI/i },
  { route: '/apps/vulcan', heading: /Vulcan/i },
  { route: '/apps/emasser', heading: /eMASSer/i },
]

const IMAGE_CHECK_ROUTES = [
  '/',
  '/apps/',
  '/apps/heimdall',
  '/apps/saf-cli',
  '/apps/vulcan',
  '/apps/emasser',
  '/framework/validate',
  '/framework/visualize',
  '/training/',
]

test.describe('SAF app detail pages', () => {
  for (const { route, heading } of APP_DETAIL_ROUTES) {
    test(`${route} renders app details and GitHub link without errors`, async ({ page, baseURL }) => {
      const errors: string[] = []
      const appOrigin = baseURL
        ? new URL(baseURL).origin
        : ''
      page.on('pageerror', err => errors.push(`pageerror: ${err.message}`))
      page.on('console', (msg) => {
        if (msg.type() !== 'error')
          return
        const url = msg.location().url
        if (url && appOrigin && !url.startsWith(appOrigin))
          return
        errors.push(`console.error: ${msg.text()}`)
      })

      const res = await page.goto(route, { waitUntil: 'networkidle' })
      expect(res?.status()).toBeLessThan(400)
      await expect(page.locator('.page-section-title').first()).toContainText(heading)
      await expect(page.getByRole('link', { name: /View on GitHub/i }).first()).toBeVisible()
      expect(errors).toEqual([])
    })
  }
})

test('all visible images load cleanly across key pages', async ({ page }) => {
  test.setTimeout(60_000)
  for (const route of IMAGE_CHECK_ROUTES) {
    await page.goto(route, { waitUntil: 'load' })

    const brokenImages = await page.evaluate(async () => {
      const imgs = [
        ...document.querySelectorAll('img'),
      ]
      // Trigger lazy images inside the document to load before checking.
      await Promise.all(imgs.map(async (img) => {
        if (img.complete)
          return
        await new Promise<void>((resolve) => {
          img.addEventListener('load', () => resolve(), { once: true })
          img.addEventListener('error', () => resolve(), { once: true })
          setTimeout(resolve, 3000)
        })
      }))

      return imgs
        .filter((img) => {
          const style = getComputedStyle(img)
          if (style.display === 'none' || style.visibility === 'hidden')
            return false
          const rect = img.getBoundingClientRect()
          if (rect.width === 0 && rect.height === 0)
            return false
          return !img.complete || img.naturalWidth === 0
        })
        .map(img => img.getAttribute('src') || '(no src)')
    })

    expect(brokenImages, `broken images found on ${route}`).toEqual([])
  }
})

test('dark mode toggle updates document theme and swaps Cinc dark brand icon', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/framework/validate', { waitUntil: 'networkidle' })

  const cincImg = page.locator('a[href*="cinc.sh"] img.brand-icon-local').first()
  await expect(cincImg).toBeVisible()

  const html = page.locator('html')
  const initiallyDark = await html.evaluate(el => el.classList.contains('dark'))
  if (initiallyDark)
    await expect(cincImg).toHaveAttribute('src', /\/icons\/cinc-white\.svg$/)
  else
    await expect(cincImg).toHaveAttribute('src', /\/icons\/cinc\.svg$/)

  // Click VitePress appearance toggle button
  const toggle = page.locator('.VPNavBarAppearance .VPSwitchAppearance').first()
  await expect(toggle).toBeVisible()
  await toggle.click()

  if (initiallyDark) {
    await expect(html).not.toHaveClass(/\bdark\b/)
    await expect(cincImg).toHaveAttribute('src', /\/icons\/cinc\.svg$/)
  }
  else {
    await expect(html).toHaveClass(/\bdark\b/)
    await expect(cincImg).toHaveAttribute('src', /\/icons\/cinc-white\.svg$/)
  }

  // Verify the swapped icon finishes loading cleanly
  await expect.poll(() =>
    cincImg.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
  ).toBe(true)
})
