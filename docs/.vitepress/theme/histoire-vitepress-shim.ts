/**
 * VitePress client runtime shim for Histoire stories.
 *
 * Inside VitePress, `vitepress` is aliased to `vitepress/client` and backed by
 * virtual modules (`@siteData`). Histoire runs components outside VitePress, so
 * `histoire.config.ts` aliases `vitepress` here instead of pulling VitePress's
 * Node server bundle (`dist/node/index.js`) into the story client build.
 */

import { ref } from 'vue'

export const inBrowser = typeof document !== 'undefined'

export function withBase(url: string): string {
  return url
}

export function useData() {
  const isDark = ref(
    inBrowser && document.documentElement.classList.contains('dark'),
  )

  return {
    isDark,
    frontmatter: ref<Record<string, unknown>>({}),
    page: ref({ relativePath: '' }),
    site: ref({ title: 'MITRE SAF™', base: '/' }),
    theme: ref<Record<string, unknown>>({}),
    lang: ref('en-US'),
    localePath: ref('/'),
  }
}

export function useRoute() {
  return {
    path: '/',
    data: {},
  }
}
