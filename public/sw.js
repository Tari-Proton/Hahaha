const CACHE = 'hahaha-shell-v2'
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

function isShellRequest(request) {
  if (request.mode === 'navigate') return true
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return false
  return url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')
}

async function networkFirst(request) {
  try {
    return await fetch(request)
  } catch {
    const hit = await caches.match(request)
    if (hit) return hit
    return caches.match('./index.html')
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  if (isShellRequest(event.request)) {
    event.respondWith(networkFirst(event.request))
    return
  }
  event.respondWith(
    caches.match(event.request).then((hit) => {
      if (hit) return hit
      return fetch(event.request)
        .then((res) => {
          if (new URL(event.request.url).origin === self.location.origin && res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((cache) => cache.put(event.request, copy))
          }
          return res
        })
        .catch(() => caches.match('./index.html'))
    }),
  )
})
