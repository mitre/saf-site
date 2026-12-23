import { expect, test } from '@playwright/test'

/**
 * Navbar dropdown clipping guard.
 *
 * Historically, VitePress 2.0.0-alpha.15 set `overflow-x: clip` on `.VPNav`
 * (VPNav.vue). WebKit applies that clip to the Y axis as well, cutting off the
 * flyout menus positioned below the 64px header (vuejs/vitepress#5050).
 *
 * Upstream removed `overflow-x: clip` from `.VPNav` in 2.0.0-alpha.16+ and
 * handles narrow-viewport overflow in VPNavBar instead, so custom.css no longer
 * carries a workaround. These tests guard against regressions from either side:
 * `.VPNav` must keep `overflow-x: visible` (no WebKit flyout clip) and the
 * document must never gain a horizontal scrollbar at narrow or wide viewports.
 *
 * NOTE ON COVERAGE: these run under both chromium and webkit (see
 * playwright.config.ts). Under WebKit the computed-style assertions run on the
 * engine affected by #5050. Every assertion reads computed style or layout
 * boxes, never pixels.
 */

const NARROW = [375, 640, 768, 850]
const WIDE = [960, 1024, 1180, 1280, 1440, 1920]

async function navOverflowX(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const nav = document.querySelector('.VPNav')
    return nav
      ? getComputedStyle(nav).overflowX
      : null
  })
}

test.describe('navbar dropdown is not clipped by the nav', () => {
  for (const width of WIDE) {
    test(`does not clip the dropdown at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      await page.waitForSelector('.VPNavBarMenu .VPFlyout')

      // No horizontal clip on .VPNav so WebKit does not clip dropdown flyouts on Y.
      expect(await navOverflowX(page)).toBe('visible')
    })
  }

  for (const width of [
    ...NARROW,
    ...WIDE,
  ]) {
    test(`no horizontal scrollbar at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      await page.waitForSelector('.VPNav')

      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }))
      expect(scrollWidth, `document scrolls horizontally at ${width}px`).toBeLessThanOrEqual(clientWidth)
    })
  }

  test('the open dropdown opens and is laid out below the navbar', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/')

    const flyout = page.locator('.VPNavBarMenu .VPFlyout', { hasText: 'Framework' }).first()
    await flyout.hover()

    // The menu fades in over 0.25s; wait for the transition to settle rather
    // than sampling mid-flight and reading the start-of-transition opacity.
    await page.waitForFunction(() => {
      const fly = [
        ...document.querySelectorAll('.VPNavBarMenu .VPFlyout'),
      ]
        .find(f => f.textContent?.trim().startsWith('Framework'))
      const menu = fly?.querySelector('.menu')
      return !!menu && getComputedStyle(menu).opacity === '1'
    }, undefined, { timeout: 5000 })

    const geometry = await page.evaluate(() => {
      const fly = [
        ...document.querySelectorAll('.VPNavBarMenu .VPFlyout'),
      ]
        .find(f => f.textContent?.trim().startsWith('Framework'))
      const menu = fly?.querySelector('.menu')
      const nav = document.querySelector('.VPNav')
      if (!menu || !nav)
        return null
      const style = getComputedStyle(menu)
      return {
        opacity: style.opacity,
        visibility: style.visibility,
        menuBottom: menu.getBoundingClientRect().bottom,
        navBottom: nav.getBoundingClientRect().bottom,
      }
    })

    expect(geometry).not.toBeNull()
    expect(geometry!.opacity).toBe('1')
    expect(geometry!.visibility).toBe('visible')
    // This asserts LAYOUT, not painting. getBoundingClientRect() reports the
    // layout box, which clipping does not affect, so this assertion does NOT
    // detect a reintroduced Y-axis clip — it still passes with the clip in
    // place (verified under Chromium across 20 observables, incl. hit-testing
    // and a screenshot hash). Its value is as a guard that the flyout still
    // opens and is positioned below the header. The overflow-x assertions
    // above are what pin the fix, and under the webkit project they do so on
    // the engine that actually has the bug.
    expect(
      geometry!.menuBottom,
      'dropdown should be laid out below the navbar',
    ).toBeGreaterThan(geometry!.navBottom)
  })
})
