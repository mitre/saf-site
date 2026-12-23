import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'

const require = createRequire(import.meta.url)
const AXE_SOURCE_PATH = require.resolve('axe-core')

/**
 * Real-browser accessibility-tree checks.
 *
 * Playwright's role queries resolve against the browser's accessibility tree —
 * the same semantic model (landmarks, headings, accessible names) that a screen
 * reader exposes. These assert the structure AT relies on to navigate, which
 * axe rule-checking alone doesn't guarantee. This is the automated proxy for a
 * screen-reader pass; a real VoiceOver/NVDA review still belongs to the manual
 * conformance step (saf-site-vitepress-rrz).
 */

// Home (home layout, main landmark added in index.md) plus static doc pages.
const PAGES = ['/', '/privacy-policy', '/framework/validate']

for (const path of PAGES) {
  test(`${path} exposes the landmarks and headings a screen reader needs`, async ({ page }) => {
    await page.goto(path)

    // A main landmark lets AT users skip straight to content.
    await expect(page.getByRole('main')).toBeVisible()

    // Site navigation is reachable as a landmark.
    await expect(page.getByRole('navigation').first()).toBeVisible()

    // The page exposes a heading to anchor the document outline.
    await expect(page.getByRole('heading').first()).toBeVisible()
  })
}

test('home page navigation links have accessible names', async ({ page }) => {
  await page.goto('/')

  const links = page.getByRole('navigation').first().getByRole('link')
  // Wait for the nav to hydrate before counting, otherwise an early 0-count
  // makes the assertion flaky.
  await expect(links.first()).toBeVisible()

  // Every link must have a non-empty *accessible name*, otherwise a screen
  // reader announces it as an unlabeled "link". Assert against the computed
  // accessible name (covers aria-label/aria-labelledby), not just inner text.
  const count = await links.count()
  expect(count).toBeGreaterThan(0)
  for (let i = 0; i < count; i++)
    await expect(links.nth(i)).toHaveAccessibleName(/\S/)
})

// Full-page axe-core WCAG 2.1 A/AA checks in real browsers (complements the
// isolated happy-dom vitest-axe component tests by exercising VitePress chrome
// and real CSS color/layout computation).
const AXE_ROUTES = [
  '/',
  '/content/',
  '/apps/',
  '/framework/validate',
  '/resources/schema',
  '/training/',
  '/accessibility',
  '/privacy-policy',
]

test.describe('full-page axe-core WCAG 2.1 A/AA checks', () => {
  for (const route of AXE_ROUTES) {
    test(`${route} has no critical or serious axe violations`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'load' })
      // Wait for VitePress nav hydration (VPSwitchAppearance renders title="" in SSR
      // and populates title="Switch to dark theme" on mount) before auditing.
      await page.locator('.VPNavBarAppearance .VPSwitchAppearance[title]:not([title=""])').first().waitFor({ state: 'attached' })
      if (route === '/resources/schema')
        await expect(page.locator('.jv-container').first()).toBeVisible({ timeout: 10_000 })
      await page.addScriptTag({ path: AXE_SOURCE_PATH })

      const violations = await page.evaluate(async () => {
        const axe = (window as unknown as { axe: { run: (ctx: unknown, opts: unknown) => Promise<{ violations: Array<{ id: string, impact: string, help: string, nodes: Array<{ target: string[] }> }> }> } }).axe
        // Exclude third-party embeds (Osano cookie banner, YouTube iframes) that we do not control.
        const results = await axe.run(
          {
            exclude: [
              ['.osano-cm-window'],
              ['iframe'],
            ],
          },
          {
            runOnly: {
              type: 'tag',
              values: [
                'wcag2a',
                'wcag2aa',
                'wcag21a',
                'wcag21aa',
              ],
            },
          },
        )
        return results.violations
          .filter(v => v.impact === 'critical' || v.impact === 'serious')
          .map(v => ({
            id: v.id,
            impact: v.impact,
            help: v.help,
            targets: v.nodes.slice(0, 5).map(n => n.target.join(' ')),
          }))
      })

      expect(violations, `axe violations on ${route}:\n${JSON.stringify(violations, null, 2)}`).toEqual([])
    })
  }
})
