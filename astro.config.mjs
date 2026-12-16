import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'

export default defineConfig({
  site: 'https://notes.prolytex.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap({ filter: (page) => !/\/(app|404)\/?$/.test(new URL(page).pathname) })],
  vite: { build: { target: 'es2022' } },
})
