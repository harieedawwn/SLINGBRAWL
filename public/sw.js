/* SLINGBRAWL offline cache. Navigations: network first (fresh build), fallback to cache.
   Same-origin assets: cache first (Vite hashes file names). Bump VERSION to drop old caches. */
/* The build fills PRECACHE (every file of dist/) and VERSION (hash of that list), so the first visit leaves the whole game offline-ready. */
const PRECACHE = /*__PRECACHE__*/[];
const VERSION = /*__VERSION__*/'sb-dev';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(['./', './index.html', './boot.js', './manifest.webmanifest', ...PRECACHE].map((u) => c.add(u).catch(() => undefined)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put('./index.html', copy)); return res; })
      .catch(() => caches.match('./index.html', { ignoreVary: true })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  })));
});
