import { test, expect } from './helpers.js'

const KINDS = {
  flowchart: 'flowchart TD\n  A[Start] --> B{Ready?}\n  B -->|Yes| C[Go]',
  sequence: 'sequenceDiagram\n  Browser->>Server: Request\n  Server-->>Browser: Response',
  gantt: 'gantt\n  title Plan\n  dateFormat YYYY-MM-DD\n  section Research\n  Read papers :a1, 2026-01-05, 7d',
  mindmap: 'mindmap\n  root((Topic))\n    Idea one\n    Idea two',
}

test('diagrams draw, and the whole editor stays under 30 scripts', async ({ page, context }) => {
  const scripts = new Set()
  context.on('request', (r) => { if (/\/_astro\/.*js$/.test(r.url())) scripts.add(r.url()) })
  await page.addInitScript((kinds) => {
    if (top !== self) return
    localStorage.setItem('wb-mods', '{"diagrams":true}')
    localStorage.setItem('wb-index', JSON.stringify([{ id: 'n1', name: 'Diagrams', folder: '', updated: 1 }]))
    localStorage.setItem('wb-d-n1', kinds.map((t) => `<pre data-lang="mermaid">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>`).join('<p>x</p>'))
    localStorage.setItem('wb-cur', 'n1')
  }, Object.values(KINDS))
  await page.goto('/app/')
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('#ed *')].filter((e) => e.shadowRoot?.querySelector('svg')).length), { timeout: 15000 }).toBe(4)
  await expect.poll(() => page.evaluate(async () => (await (await caches.open((await caches.keys()).find((k) => k.startsWith('dfn-')))).keys()).some((r) => r.url.includes('/mod-diagrams.')))).toBe(true)
  await page.waitForTimeout(1500)
  expect(scripts.size).toBeLessThan(30)
})
