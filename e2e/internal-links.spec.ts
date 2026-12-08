import { expect, test } from '@playwright/test'

/**
 * Internal link integrity check.
 *
 * Crawls internal `<a href="/...">` links rendered across all key pages and
 * verifies every unique internal route or static asset (e.g. PDF downloads)
 * responds with HTTP < 400.
 */

const SEED_ROUTES = [
  '/',
  '/framework/',
  '/framework/plan',
  '/framework/harden',
  '/framework/validate',
  '/framework/normalize',
  '/framework/visualize',
  '/apps/',
  '/apps/heimdall',
  '/apps/saf-cli',
  '/apps/vulcan',
  '/apps/emasser',
  '/content/',
  '/training/',
  '/resources/',
  '/resources/schema',
  '/resources/media',
  '/accessibility',
  '/privacy-policy',
]

test('all internal links on key pages resolve without 4xx/5xx responses', async ({ page, request, baseURL }) => {
  test.setTimeout(60_000)
  expect(baseURL).toBeTruthy()
  const origin = new URL(baseURL!).origin
  const linkSources = new Map<string, string>()

  for (const route of SEED_ROUTES) {
    await page.goto(route, { waitUntil: 'load' })
    const hrefs = await page.locator('a[href]').evaluateAll(els =>
      els.map(a => a.getAttribute('href') || ''),
    )

    for (const raw of hrefs) {
      if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('javascript:'))
        continue
      let parsed: URL
      try {
        parsed = new URL(raw, origin)
      }
      catch {
        continue
      }
      if (parsed.origin !== origin)
        continue
      const pathname = parsed.pathname
      if (!linkSources.has(pathname))
        linkSources.set(pathname, route)
    }
  }

  expect(linkSources.size).toBeGreaterThan(20)

  const entries = [
    ...linkSources.entries(),
  ]
  const broken: string[] = []
  const BATCH_SIZE = 10
  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = entries.slice(i, i + BATCH_SIZE)
    await Promise.all(batch.map(async ([pathname, foundOn]) => {
      const res = await request.get(`${origin}${pathname}`)
      if (res.status() >= 400)
        broken.push(`${pathname} -> HTTP ${res.status()} (linked from ${foundOn})`)
    }))
  }

  expect(broken, `Broken internal links:\n${broken.join('\n')}`).toEqual([])
})
