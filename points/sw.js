// Offline cache: the app keeps working without signal once it has been opened once.
// Network first (so updates arrive), cache as the fallback: also after WAIT_MS, because a venue's
// Wi-Fi often looks connected and never answers.
const WAIT_MS = 3000
const CACHE = 'riftbound-points-v12'
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'colors.js', 'relay.js', 'rulesearch.js', 'rules-data.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png', 'manifest.webmanifest']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  const network = fetch(e.request).then((res) => {
    if (res.ok) {
      const copy = res.clone()
      e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)))
    }
    return res
  })
  const cached = () => caches.match(e.request, { ignoreSearch: true }).then((r) => r ?? caches.match('index.html'))
  const slow = new Promise((resolve) => setTimeout(resolve, WAIT_MS)).then(() => caches.match(e.request, { ignoreSearch: true }))
  e.respondWith(Promise.race([network.catch(cached), slow.then((r) => r ?? network)]).then((r) => r ?? Response.error()))
})
