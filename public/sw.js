const CACHE = 'dfn-v3'
const SHELL = ['/app/', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png']

// Build files have hashed names, so find them by reading the editor page, then the scripts and styles it loads.
const refs = async (cache, path) => {
  const text = await (await cache.match(path)).text()
  const found = text.match(/(?:\/_astro\/|\.\/)[\w.-]+\.(?:js|css|woff2)\b/g) || []
  return [...new Set(found.map((f) => new URL(f, new URL(path, location.origin)).pathname))]
}

const precache = async () => {
  const cache = await caches.open(CACHE)
  await cache.addAll(SHELL)
  const direct = await refs(cache, '/app/')
  await cache.addAll(direct)
  // Loaded on demand (maths, italic fonts): a failure here must not block the install.
  const nested = await Promise.all(direct.filter((p) => /\.(js|css)$/.test(p)).map((p) => refs(cache, p)))
  await Promise.allSettled([...new Set(nested.flat())].filter((p) => !direct.includes(p)).map((p) => cache.add(p)))
}

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(precache())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k)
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
