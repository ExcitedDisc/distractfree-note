import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import { fileURLToPath } from 'node:url'
import { wgslVitePlugin } from '@vgpu/wgsl/loader-vite'
import vendor from './vendor.mjs'
import { PAGE_DATES } from './src/consts.js'

export default defineConfig({
  site: 'https://notes.prolytex.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [vendor(), sitemap({
    filter: (page) => !/\/(app|404)\/?$/.test(new URL(page).pathname),
    serialize: (item) => ({ ...item, lastmod: PAGE_DATES[new URL(item.url).pathname] }),
  })],
  // Optional modules get a "mod-" prefix so the service worker can tell them from library files with the same name.
  vite: {
    plugins: [wgslVitePlugin()],
    build: { target: 'es2022' },
    // The default build pulls in WebAssembly files too large for some static hosts.
    resolve: { alias: { 'onnxruntime-web/webgpu': fileURLToPath(new URL('./node_modules/onnxruntime-web/dist/ort.wasm.min.mjs', import.meta.url)) } },
    worker: { format: 'es' },
    environments: { client: { build: { rolldownOptions: { output: {
      chunkFileNames: (c) => `_astro/${/\/src\/scripts\/modules\//.test(c.facadeModuleId || '') ? 'mod-' : ''}[name].[hash].js`,
    } } } } },
  },
})
