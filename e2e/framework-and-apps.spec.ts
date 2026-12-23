import { expect, test } from '@playwright/test'

/**
 * Regression guards for framework pillar pages and SAF app metadata.
 *
 * 1. Hero CTA buttons on all five framework pillar pages must sit consistently
 *    on a single row at desktop widths (>=1024px) and never overflow their
 *    content column.
 * 2. The Heimdall tool card on `/framework/visualize` must display the Heimdall
 *    logo (`/icons/heimdall.svg`), not the generic MITRE M logo.
 * 3. Vulcan's demo links on `/apps/` and `/apps/vulcan` must point to the
 *    deployed production app (`https://saf-vulcan.mitre.org`), and its
 *    documentation links on `/apps/vulcan` must point to the VitePress docs
 *    site (`https://vulcan.mitre.org`), not the old GitHub wiki.
 */

const FRAMEWORK_PILLARS = [
  '/framework/validate',
  '/framework/harden',
  '/framework/plan',
  '/framework/normalize',
  '/framework/visualize',
]

const DESKTOP_WIDTHS = [1024, 1280, 1440, 1920]

test.describe('framework pillar hero buttons stay on one line without overflowing', () => {
  for (const width of DESKTOP_WIDTHS) {
    test(`all five pillar pages fit hero buttons on one row at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })

      for (const route of FRAMEWORK_PILLARS) {
        await page.goto(route, { waitUntil: 'networkidle' })

        const layout = await page.evaluate(() => {
          const hero = document.querySelector('.page-section')
          const content = hero?.querySelector('.page-section-content')
          const buttons = [
            ...(hero?.querySelectorAll('.page-section-links a') ?? []),
          ]
          if (!content || buttons.length < 2)
            return null
          const contentRect = content.getBoundingClientRect()
          const rects = buttons.map((b) => {
            const r = b.getBoundingClientRect()
            return {
              label: b.textContent?.trim(),
              top: Math.round(r.top),
              left: Math.round(r.left),
              right: Math.round(r.right),
            }
          })
          return {
            contentLeft: Math.round(contentRect.left),
            contentRight: Math.round(contentRect.right),
            rects,
          }
        })

        expect(layout, `hero links missing on ${route} at ${width}px`).not.toBeNull()
        const firstTop = layout!.rects[0].top
        for (const rect of layout!.rects) {
          expect(
            Math.abs(rect.top - firstTop),
            `button "${rect.label}" wrapped onto a second line on ${route} at ${width}px`,
          ).toBeLessThanOrEqual(2)
          expect(
            rect.right,
            `button "${rect.label}" overflowed content column on ${route} at ${width}px`,
          ).toBeLessThanOrEqual(layout!.contentRight + 1)
        }
      }
    })
  }
})

test('visualize page displays the Heimdall logo rather than the MITRE M logo', async ({ page }) => {
  await page.goto('/framework/visualize', { waitUntil: 'networkidle' })

  const heimdallLogo = page.locator('a[href*="/apps/heimdall"] img.brand-icon-local').first()
  await expect(heimdallLogo).toBeVisible()
  await expect(heimdallLogo).toHaveAttribute('src', /\/icons\/heimdall\.svg$/)
})

test('vulcan demo and documentation links point to the right sites', async ({ page }) => {
  await page.goto('/apps/', { waitUntil: 'networkidle' })
  const appsDemoLink = page.locator('.app-card', { hasText: 'Vulcan' }).locator('a', { hasText: 'Try Demo' })
  await expect(appsDemoLink).toHaveAttribute('href', 'https://saf-vulcan.mitre.org')

  await page.goto('/apps/vulcan', { waitUntil: 'networkidle' })
  const detailDemoLink = page.locator('a', { hasText: 'Try Vulcan Demo' })
  await expect(detailDemoLink).toHaveAttribute('href', 'https://saf-vulcan.mitre.org')

  // Hero CTA, From Source deployment card, and Resources card all link to the VitePress docs site
  const docsLinks = page.locator('a', { hasText: /Documentation/ })
  const count = await docsLinks.count()
  expect(count).toBeGreaterThanOrEqual(3)
  for (let i = 0; i < count; i++)
    await expect(docsLinks.nth(i)).toHaveAttribute('href', 'https://vulcan.mitre.org')
})
