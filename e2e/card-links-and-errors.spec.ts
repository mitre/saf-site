import { expect, test } from '@playwright/test'

/**
 * Regression guards for interactive card links and browser console hygiene.
 *
 * Background: `docs/index.md` (.tool-card) and `docs/apps/index.md` (.app-card)
 * previously wrapped the whole card in an `<a>` while also placing child `<a>`
 * links inside it. HTML5 forbids nested anchors and auto-closes the outer `<a>`
 * during SSR parsing, causing Vue hydration mismatches in production builds and
 * broken screen-reader/keyboard navigation. Both cards now use the stretched-link
 * pattern (a card container with a heading link stretched via `::after`, and
 * sibling secondary links elevated with `z-index: 1`).
 */

const KEY_ROUTES = [
  '/',
  '/apps/',
  '/content/',
  '/framework/',
  '/training/',
  '/resources/',
]

test.describe('console hygiene and valid anchor nesting', () => {
  for (const route of KEY_ROUTES) {
    test(`${route} loads without console errors, page errors, or nested anchors`, async ({ page, baseURL }) => {
      const consoleErrors: string[] = []
      const pageErrors: string[] = []
      const appOrigin = baseURL
        ? new URL(baseURL).origin
        : ''

      page.on('console', (msg) => {
        if (msg.type() !== 'error')
          return
        // Ignore console noise emitted by third-party embeds (e.g. YouTube iframes on /training/).
        const locUrl = msg.location().url
        if (locUrl && appOrigin && !locUrl.startsWith(appOrigin))
          return
        consoleErrors.push(msg.text())
      })
      page.on('pageerror', (err) => {
        pageErrors.push(err.message)
      })

      // Stub third-party Osano consent script so its production-only CORS calls
      // to consent.api.osano.com don't emit 403 noise on localhost.
      await page.route('https://cmp.osano.com/**', route =>
        route.fulfill({
          status: 200,
          contentType: 'application/javascript',
          body: '',
        }))

      const response = await page.goto(route, { waitUntil: 'load' })
      expect(response?.status(), `HTTP status for ${route}`).toBeLessThan(400)

      const nestedAnchors = await page.locator('a a').count()
      expect(nestedAnchors, `nested <a> elements found on ${route}`).toBe(0)
      expect(consoleErrors, `console.error on ${route}`).toEqual([])
      expect(pageErrors, `pageerror on ${route}`).toEqual([])
    })
  }
})

test.describe('stretched-link cards preserve both primary and secondary navigation', () => {
  test('home page tool cards link to the tool and their pillar icons link to framework pillars', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })

    const firstCard = page.locator('.tool-card').first()
    await expect(firstCard).toBeVisible()

    // Primary card link is a heading link inside a non-anchor card container.
    expect(await firstCard.evaluate(el => el.tagName)).not.toBe('A')
    const primaryLink = firstCard.locator('a.tool-card-link')
    await expect(primaryLink).toHaveAttribute('href', /\/apps\/saf-cli/)

    // Secondary pillar icon link sits above the stretched overlay and navigates independently.
    const pillarLink = firstCard.locator('a.pillar-icon-link').first()
    const pillarHref = await pillarLink.getAttribute('href')
    expect(pillarHref).toMatch(/\/framework\//)
    await pillarLink.click()
    await expect(page).toHaveURL(/\/framework\//)

    // Clicking the card description (outside secondary links) hits the stretched primary link overlay.
    await page.goto('/', { waitUntil: 'networkidle' })
    const desc = page.locator('.tool-card').first().locator('.tool-card-description')
    await desc.evaluate(el => el.scrollIntoView({ block: 'center' }))
    const box = await desc.boundingBox()
    expect(box).not.toBeNull()
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2)
    await expect(page).toHaveURL(/\/apps\/saf-cli/)
  })

  test('apps page cards link to the app and their footer links navigate independently', async ({ page }) => {
    await page.goto('/apps/', { waitUntil: 'networkidle' })

    const firstCard = page.locator('.app-card').first()
    await expect(firstCard).toBeVisible()

    expect(await firstCard.evaluate(el => el.tagName)).not.toBe('A')
    const primaryLink = firstCard.locator('a.app-card-link')
    await expect(primaryLink).toHaveAttribute('href', /\/apps\/heimdall/)

    // Secondary links remain clickable above the stretched overlay.
    const viewDetailsLink = firstCard.locator('.card-links a', { hasText: 'View Details' })
    await viewDetailsLink.evaluate(el => el.scrollIntoView({ block: 'center' }))
    await expect(viewDetailsLink).toBeVisible()
    await viewDetailsLink.click()
    await expect(page).toHaveURL(/\/apps\/heimdall/)

    // Clicking the card description hits the stretched primary link overlay.
    await page.goto('/apps/', { waitUntil: 'networkidle' })
    const desc = page.locator('.app-card').first().locator('.card-description')
    await desc.evaluate(el => el.scrollIntoView({ block: 'center' }))
    const box = await desc.boundingBox()
    expect(box).not.toBeNull()
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2)
    await expect(page).toHaveURL(/\/apps\/heimdall/)
  })
})
