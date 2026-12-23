import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 20_000,
  workers: process.env.CI ? 2 : 4,
  use: { baseURL: 'http://localhost:4321', viewport: { width: 1280, height: 800 }, locale: 'en-GB', colorScheme: 'dark' },
  webServer: { command: 'npm run preview -- --port 4321 --ignore-lock', url: 'http://localhost:4321/app/', reuseExistingServer: true },
})
