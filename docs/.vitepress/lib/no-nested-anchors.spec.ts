import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { globSync } from 'glob'
import { describe, expect, it } from 'vitest'

/**
 * Guard against nested `<a>` elements in markdown pages and Vue templates.
 *
 * HTML5 forbids interactive `<a>` descendants inside `<a>`. When VitePress
 * pre-renders pages to static HTML (SSR), the browser's HTML parser forcibly
 * closes the outer `<a>` upon seeing an inner `<a>`, producing a DOM tree that
 * diverges from Vue's virtual DOM and triggers production hydration mismatches.
 *
 * For cards with both a primary link and secondary links, use the stretched-link
 * pattern (`<div class="card">` + heading `<a class="card-link">` with an
 * `::after` inset overlay + `position: relative; z-index: 1` on secondary links).
 */

const DOCS_ROOT = resolve(__dirname, '../..')

function stripMarkdownCodeBlocks(source: string): string {
  const lines = source.split('\n')
  let activeFenceChar: '`' | '~' | null = null
  let activeFenceLen = 0

  return lines
    .map((line) => {
      const fenceMatch = line.match(/^(`{3,}|~{3,})/)
      if (fenceMatch) {
        const fence = fenceMatch[1]
        if (!activeFenceChar) {
          activeFenceChar = fence[0] as '`' | '~'
          activeFenceLen = fence.length
          return ''
        }
        if (fence[0] === activeFenceChar && fence.length >= activeFenceLen && line.trim() === fence) {
          activeFenceChar = null
          activeFenceLen = 0
          return ''
        }
      }
      if (activeFenceChar)
        return ''
      return line.replace(/`[^`\n]+`/g, '')
    })
    .join('\n')
}

function extractInspectableMarkup(source: string, isMarkdown: boolean): string {
  let cleaned = isMarkdown
    ? stripMarkdownCodeBlocks(source)
    : source
  if (!isMarkdown) {
    const match = cleaned.match(/<template\b[^>]*>([\s\S]*)<\/template>/)
    cleaned = match ? match[1] : ''
  }
  return cleaned.replace(/<!--[\s\S]*?-->/g, '')
}

function findNestedAnchors(markup: string): number[] {
  const violations: number[] = []
  let depth = 0
  const tagRe = /<\/?a(?=[\s>])[^>]*>/gi
  const lines = markup.split('\n')

  for (let i = 0; i < lines.length; i++) {
    for (const match of lines[i].matchAll(tagRe)) {
      const tag = match[0]
      if (tag.startsWith('</')) {
        depth = Math.max(0, depth - 1)
      }
      else if (!tag.endsWith('/>')) {
        if (depth > 0)
          violations.push(i + 1)
        depth++
      }
    }
  }
  return violations
}

describe('html validity — no nested anchor elements', () => {
  it('detects nested anchors in markup', () => {
    expect(findNestedAnchors('<a href="/a"><a href="/b">inner</a></a>')).toEqual([1])
    expect(findNestedAnchors('<div><a href="/a">a</a><a href="/b">b</a></div>')).toEqual([])
  })

  it('docs markdown pages and Vue component templates never nest <a> inside <a>', () => {
    const files = globSync(['**/*.md', '.vitepress/theme/**/*.vue'], {
      cwd: DOCS_ROOT,
      ignore: ['**/node_modules/**', '.vitepress/dist/**', '.vitepress/cache/**'],
    }).sort()

    expect(files.length).toBeGreaterThan(0)

    const failures: string[] = []
    for (const relPath of files) {
      const fullPath = resolve(DOCS_ROOT, relPath)
      const content = readFileSync(fullPath, 'utf-8')
      const markup = extractInspectableMarkup(content, relPath.endsWith('.md'))
      const lines = findNestedAnchors(markup)
      if (lines.length > 0)
        failures.push(`${relPath} (lines: ${lines.join(', ')})`)
    }

    expect(failures, `Nested <a> elements found:\n${failures.join('\n')}`).toEqual([])
  })
})
