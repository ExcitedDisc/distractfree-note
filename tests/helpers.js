import { test as base, expect } from '@playwright/test'

export { expect }

// Analytics never runs in tests, and any uncaught page error fails the test.
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(() => { try { localStorage.setItem('dfn-analytics', 'off') } catch {} })
    await use(page)
    expect(errors).toEqual([])
  },
})

export const open = async (page, data = {}) => {
  await page.addInitScript((d) => {
    if (top !== self || sessionStorage.seeded) return
    sessionStorage.seeded = 1
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
  }, data)
  await page.goto('/app/')
  await expect(page.locator('#ed > *').first()).toBeAttached()
}

export const type = async (page, text) => {
  await page.locator('#ed').click()
  await page.keyboard.type(text)
}

// Runs an action through the command palette, which does not depend on where its button lives.
export const command = async (page, name) => {
  await page.keyboard.press('Control+p')
  await page.locator('#pq').fill(name)
  await page.locator('#pl button', { hasText: name }).first().click()
}

export const saved = (page) => page.waitForTimeout(600)
export const row = (page, title) => page.locator('#docs .doc', { hasText: title })

const now = Date.now()
export const notes = {
  'wb-index': [
    { id: 'n1', name: 'Electricity revision', folder: 'Physics', pin: true, first: 'Electricity', updated: now - 1e6 },
    { id: 'n2', name: '', folder: 'Physics/Waves', pin: false, first: 'Waves and light', updated: now - 2e6 },
    { id: 'n3', name: 'Bonding', folder: 'Chemistry', pin: false, first: 'Ionic bonds', updated: now - 3e6 },
    { id: 'n4', name: 'Loose note', folder: '', pin: false, first: 'Hello', updated: now - 4e6 },
  ],
  'wb-d-n1': '<h1>Electricity</h1><p><b>Q1. (3 marks)</b></p><p>Friction transfers electrons from the cloth to the rod.</p><pre data-lang="py">print(12 / 4)</pre>',
  'wb-d-n2': '<p>Waves and light</p>',
  'wb-d-n3': '<p>Ionic bonds</p>',
  'wb-d-n4': '<p>Hello</p>',
  'wb-cur': 'n1',
}
