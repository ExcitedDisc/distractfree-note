const CACHE = 'dfn-v7'
const SHELL = ['/app/', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png']

// Build files have hashed names, so find them by reading the editor page, then the files it loads.
const read = async (cache, path) => (await cache.match(path, { ignoreVary: true }))?.text() ?? ''
const paths = (found, from) => [...new Set(found.map((f) => new URL(f, new URL(from, location.origin)).pathname))]
const refs = async (cache, path) => paths((await read(cache, path)).match(/(?:\/_astro\/|\.\/)[\w.-]+\.(?:m?js|css|woff2|wasm|zip|json)\b/g) || [], path)
const staticImports = async (cache, path) => paths([...(await read(cache, path)).matchAll(/(?:from|import)\s*["'](\.\/[\w.-]+\.js)["']/g)].map((m) => m[1]), path)

// The editor itself. Optional modules are added by syncModules.
const precache = async () => {
  const cache = await caches.open(CACHE)
  await cache.addAll(SHELL)
  const direct = await refs(cache, '/app/')
  await cache.addAll(direct)
  for (const path of direct.filter((p) => p.endsWith('.js'))) await cache.addAll(await staticImports(cache, path))
}

// Keeps the files of modules the user has on, and drops the ones they turned off.
const owner = (path, all) => all.find((k) => path.includes(`/mod-${k}.`))
const syncModules = async ({ off, all, vendor = [] }) => {
  const cache = await caches.open(CACHE)
  const queue = await refs(cache, '/app/')
  const seen = new Set(queue)
  let complete = queue.length > 0
  while (queue.length) {
    const path = queue.shift()
    if (off.includes(owner(path, all))) { seen.delete(path); continue }
    if (path.includes('/analytics.')) continue
    // Saved the first time they are used instead.
    if (/-(cyrillic|cyrillic-ext|vietnamese)-.*\.woff2$/.test(path)) continue
    try {
      if (!(await cache.match(path, { ignoreVary: true }))) await cache.add(path)
    } catch { complete = false; continue }
    if (/\.(m?js|css)$/.test(path)) for (const p of await refs(cache, path)) if (!seen.has(p)) { seen.add(p); queue.push(p) }
  }
  // Anything not reached belongs only to modules that are off, including the extra files big libraries load.
  // A failed read could hide files that are still needed, so nothing is dropped then.
  if (!complete) return
  for (const req of await cache.keys()) {
    const path = new URL(req.url).pathname
    if (vendor.some((v) => path.startsWith(`/vendor/${v}/`))) await cache.delete(req)
    if (path.startsWith('/_astro/') && !seen.has(path) && !path.includes('/analytics.')) await cache.delete(req)
  }
}

self.addEventListener('message', (e) => {
  if (e.data?.type === 'modules') e.waitUntil(syncModules(e.data))
})

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(precache())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('dfn-') && k !== CACHE) await caches.delete(k)
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          if (res.ok) caches.open(CACHE).then((c) => c.put(req, copy))
          return res
        })
        .catch(() => caches.match(req, { ignoreVary: true }).then((hit) => hit || caches.match('/app/'))),
    )
    return
  }
  e.respondWith(
    caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone()
        caches.open(CACHE).then((c) => c.put(req, copy))
      }
      return res
    })),
  )
})
