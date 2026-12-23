import { expect, test } from '@playwright/test'

/**
 * E2E coverage for the Content Library (`/content/`) and Content Detail pages
 * (`/content/[slug]`), including fuzzy search, Reka UI filter selects, URL
 * query-param pre-filtering, and live Shiki-highlighted README rendering.
 */

test.describe('content library browse and filtering', () => {
  test('renders content cards and supports fuzzy search, empty state, and reset', async ({ page }) => {
    await page.goto('/content/', { waitUntil: 'networkidle' })

    const resultsCount = page.locator('.results-count')
    await expect(resultsCount).toBeVisible()
    const initialText = (await resultsCount.textContent())?.trim() ?? ''
    const match = initialText.match(/Showing (\d+) of (\d+) items/)
    expect(match, `unexpected results count text: "${initialText}"`).not.toBeNull()
    const total = Number(match![2])
    expect(total).toBeGreaterThan(50)
    expect(Number(match![1])).toBe(total)

    // Fuzzy search ("redhat" -> Red Hat profiles)
    const searchInput = page.getByPlaceholder('Search content...')
    await searchInput.fill('redhat')
    await expect(resultsCount).not.toHaveText(initialText)
    const filteredCount = await page.locator('.content-grid a').count()
    expect(filteredCount).toBeGreaterThan(0)
    expect(filteredCount).toBeLessThan(total)

    // Non-matching query displays empty state
    await searchInput.fill('zzzz-definitely-not-a-profile-9999')
    await expect(page.locator('.no-results')).toBeVisible()

    // Clear filters restores the full library
    const clearBtn = page.getByRole('button', { name: 'Clear filters' })
    await expect(clearBtn).toBeEnabled()
    await clearBtn.click()
    await expect(resultsCount).toHaveText(initialText)
    await expect(clearBtn).toBeDisabled()
  })

  test('filters via Reka UI dropdown and resets cleanly', async ({ page }) => {
    await page.goto('/content/', { waitUntil: 'networkidle' })

    const resultsCount = page.locator('.results-count')
    const initialText = (await resultsCount.textContent())?.trim() ?? ''

    // Open the Pillar select trigger and choose "Validate"
    const pillarTrigger = page.getByRole('combobox', { name: /Filter by pillar/i })
    await pillarTrigger.click()
    await page.getByRole('option', { name: 'Validate' }).click()

    await expect(resultsCount).not.toHaveText(initialText)
    const validateText = (await resultsCount.textContent())?.trim() ?? ''
    const m = validateText.match(/Showing (\d+) of (\d+) items/)
    expect(m).not.toBeNull()
    expect(Number(m![1])).toBeGreaterThan(0)
    expect(Number(m![1])).toBeLessThan(Number(m![2]))

    await page.getByRole('button', { name: 'Clear filters' }).click()
    await expect(resultsCount).toHaveText(initialText)
  })

  test('honors URL query parameters and framework pillar deep-links', async ({ page }) => {
    await page.goto('/framework/validate', { waitUntil: 'networkidle' })
    await page.getByRole('link', { name: 'Browse Validation Profiles' }).click()
    await expect(page).toHaveURL(/\/content\/\?pillar=validate/)

    const resultsCount = page.locator('.results-count')
    await expect(resultsCount).toBeVisible()
    const text = (await resultsCount.textContent())?.trim() ?? ''
    const m = text.match(/Showing (\d+) of (\d+) items/)
    expect(m).not.toBeNull()
    expect(Number(m![1])).toBeGreaterThan(0)
    expect(Number(m![1])).toBeLessThan(Number(m![2]))

    // Technology query param also pre-filters on load
    await page.goto('/content/?technology=Ansible', { waitUntil: 'networkidle' })
    const ansibleText = (await resultsCount.textContent())?.trim() ?? ''
    const am = ansibleText.match(/Showing (\d+) of (\d+) items/)
    expect(am).not.toBeNull()
    expect(Number(am![1])).toBeGreaterThan(0)
    expect(Number(am![1])).toBeLessThan(Number(am![2]))
  })
})

test.describe('content detail pages', () => {
  test('validation detail page renders metadata, breadcrumb, and Shiki-highlighted README without errors', async ({ page, baseURL }) => {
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

    // Stub third-party Osano consent script so its production-only CORS calls
    // to consent.api.osano.com don't emit 403 noise on localhost.
    await page.route('https://cmp.osano.com/**', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: '',
      }))

    await page.goto('/content/aws-cis', { waitUntil: 'load' })

    await expect(page.locator('h1.hero-title')).toContainText(/AWS CIS/i)
    await expect(page.locator('a[href*="/content/"]').first()).toBeVisible()
    await expect(page.locator('a[href*="github.com"]').first()).toBeVisible()

    // Async marked + Shiki Oniguruma WASM highlighter populates README & code blocks
    const readme = page.locator('.readme-content')
    await expect(readme).toBeVisible()
    await expect(readme.locator('pre.shiki').first()).toBeVisible({ timeout: 10_000 })

    expect(errors).toEqual([])
  })

  test('navigating from a hardening card opens its detail page cleanly', async ({ page }) => {
    await page.goto('/content/?pillar=harden', { waitUntil: 'networkidle' })

    const firstCard = page.locator('.content-grid a[href*="/content/"]').first()
    await expect(firstCard).toBeVisible()
    await firstCard.click()

    await expect(page).toHaveURL(/\/content\/.+/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })
})
