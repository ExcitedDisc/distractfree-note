import { test, expect } from './helpers.js'

test('index page: preview tabs, theme choice carries into the editor', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1')).toHaveText('A quiet place to think.')
  await expect(page.locator('.mods li')).toHaveCount(43)
  await page.getByRole('radio', { name: 'Coding' }).check()
  await page.locator('#run').click()
  await expect(page.locator('#out')).toBeVisible()
  await page.getByRole('radio', { name: 'Studying' }).check()
  await page.locator('.ans').first().click()
  await expect(page.locator('.ans').first()).toHaveAttribute('aria-expanded', 'true')
  await page.locator('[data-th=paper]').click()
  await page.goto('/app/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'paper')
})

test('returning writers go straight to the editor', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('wb-index', '[]'))
  await page.goto('/')
  await expect(page).toHaveURL(/\/app\/$/)
})

test('the hero shader is never loaded by the editor, or with reduced motion', async ({ page }) => {
  const files = []
  page.on('request', (r) => files.push(r.url()))
  await page.goto('/app/')
  await page.waitForTimeout(500)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?home')
  await page.waitForTimeout(500)
  expect(files.filter((f) => /\/hero\./.test(f))).toEqual([])
})

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  for (const path of ['/?home', '/guides/exam-practice/', '/compare/']) {
    test(`${path} fits and its menu opens`, async ({ page }) => {
      await page.goto(path)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
      await page.locator('.mnav summary').click()
      await expect(page.locator('.mnav a', { hasText: 'Guides' })).toBeVisible()
    })
  }
})
