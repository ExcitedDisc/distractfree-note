import { test, expect, open, type, command, saved, row, notes } from './helpers.js'

test('typing is saved and survives a reload', async ({ page }) => {
  await open(page)
  await type(page, '# Heading\nSome **bold** text')
  await expect(page.locator('#ed h1')).toHaveText('Heading')
  await expect(page.locator('#ed b')).toHaveText('bold')
  await saved(page)
  await page.reload()
  await expect(page.locator('#ed h1')).toHaveText('Heading')
  await expect(page.locator('#ed')).toContainText('Some bold text')
})

test('existing notes and preferences are kept', async ({ page }) => {
  await open(page, { ...notes, 'wb-set': { size: 21, width: 900, font: 'serif', lh: 1.6 }, 'writebox-theme': 'paper' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'paper')
  const css = await page.locator('#ed').evaluate((e) => { const c = getComputedStyle(e); return [c.fontSize, c.maxWidth, c.fontFamily] })
  expect(css[0]).toBe('21px')
  expect(css[1]).toBe('900px')
  expect(css[2]).toMatch(/serif/i)
  await expect(page.locator('#ed h1')).toHaveText('Electricity')
  for (const t of ['Electricity revision', 'Waves and light', 'Bonding', 'Loose note']) await expect(row(page, t).first()).toBeVisible()
})

test('Markdown survives import and export', async ({ page }) => {
  const md = '# Title\n\nSome **bold**, *italic*, ~~old~~, ==marked== and `code`.\n\n- one\n- two\n\n- [x] done\n- [ ] todo\n\n> [!TIP]\n> Remember this\n\n```python\nprint(1)\n```\n\n| A | B |\n| :---: | ---: |\n| 1 | 2 |\n\n---\n\n[link](https://example.com)\n'
  await open(page)
  await page.locator('#file').setInputFiles({ name: 'in.md', mimeType: 'text/markdown', buffer: Buffer.from(md) })
  await expect(page.locator('#ed h1')).toHaveText('Title')
  const [dl] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Control+s')])
  const out = (await (await dl.createReadStream()).toArray()).join('')
  expect(out.trim()).toBe(md.trim())
})

test('notes can be deleted, and the delete undone', async ({ page }) => {
  await open(page, notes)
  await command(page, 'Delete this note')
  await expect(row(page, 'Electricity revision')).toHaveCount(0)
  await page.locator('#tact').click()
  await expect(row(page, 'Electricity revision').first()).toBeVisible()
  await expect(page.locator('#ed h1')).toHaveText('Electricity')
})

test('trash restores a note', async ({ page }) => {
  await open(page, notes)
  await command(page, 'Delete this note')
  await command(page, 'Trash')
  await page.locator('#trash [data-r]').click()
  await expect(row(page, 'Electricity revision').first()).toBeVisible()
})

test('a note moves to a folder', async ({ page }) => {
  await open(page, { ...notes, 'wb-cur': 'n4' })
  await command(page, 'Set folder for this note')
  await page.locator('#dI').fill('Drafts/Today')
  await page.locator('#dO').click()
  await expect(page.locator('#docs button.grp', { hasText: 'Drafts' })).toBeVisible()
  await expect(row(page, 'Loose note').first()).toBeVisible()
})

test('search finds text inside notes', async ({ page }) => {
  await open(page, notes)
  await page.locator('#q').fill('ionic')
  await expect(page.locator('#docs .doc')).toHaveCount(1)
  await expect(row(page, 'Bonding')).toBeVisible()
})

test('version history restores an earlier version', async ({ page }) => {
  await open(page, { ...notes, 'wb-h-n1': [{ t: Date.now() - 864e5, h: '<h1>Old heading</h1><p>Before</p>' }] })
  await command(page, 'Version history')
  await page.locator('#hList button').last().click()
  await page.locator('#hRestore').click()
  await expect(page.locator('#ed h1')).toHaveText('Old heading')
  await page.locator('#tact').click()
  await expect(page.locator('#ed h1')).toHaveText('Electricity')
})

test('modules turn off and on, and the choice is stored', async ({ page }) => {
  await open(page, notes)
  await expect(page.locator('#ed [data-badge]')).toHaveCount(1)
  await command(page, 'Modules: turn features on or off')
  await page.locator('#mods input[data-k=exam]').click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage['wb-mods'] || '{}').exam)).toBe(false)
  await expect(page.locator('#ed [data-badge]')).toHaveCount(0)
  await page.locator('#mods input[data-k=exam]').click()
  await expect(page.locator('#ed [data-badge]')).toHaveCount(1)
})

test('keyboard shortcuts work', async ({ page }) => {
  await open(page, notes)
  await page.keyboard.press('Control+f')
  await expect(page.locator('#fq')).toBeVisible()
  await page.locator('#fq').fill('electrons')
  await expect(page.locator('#fcount')).toContainText('1')
  await page.keyboard.press('Escape')
  await expect(page.locator('#fq')).toBeHidden()
  await page.keyboard.press('Control+Shift+f')
  await expect(page.locator('#side')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.locator('#side')).toBeVisible()
  await page.keyboard.press('Control+\\')
  await expect(page.locator('#side')).toBeHidden()
})

test('Ctrl+K still adds a link to selected text', async ({ page }) => {
  await open(page)
  await type(page, 'website')
  await page.keyboard.press('Shift+Home')
  await page.keyboard.press('Control+k')
  await page.locator('#dI').fill('https://example.com')
  await page.locator('#dO').click()
  await expect(page.locator('#ed a')).toHaveAttribute('href', 'https://example.com')
})

test('slash menu inserts a table', async ({ page }) => {
  await open(page)
  await type(page, '/table')
  await expect(page.locator('#menu')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('#ed table')).toBeVisible()
  await expect(page.locator('#ed')).not.toContainText('/table')
})

test('undo and redo cover script edits', async ({ page }) => {
  await open(page, notes)
  await page.locator('#ed pre').click()
  await command(page, 'Duplicate block')
  await expect(page.locator('#ed pre')).toHaveCount(2)
  await page.keyboard.press('Control+z')
  await expect(page.locator('#ed pre')).toHaveCount(1)
})

test('works offline after the first visit', async ({ page, context }) => {
  await open(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await page.waitForTimeout(2500)
  await context.setOffline(true)
  await page.reload()
  await type(page, 'Written offline')
  await saved(page)
  await page.reload()
  await expect(page.locator('#ed')).toContainText('Written offline')
})
