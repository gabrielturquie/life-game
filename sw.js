/* Life Game 2027 — optional service worker for offline use.
   Put this file next to index.html on your web host. The page registers it
   automatically. Strategy: serve the cached page instantly, refresh the cache
   in the background, so a new version shows up on the next launch.
   Your data is never here — it lives in the app's localStorage. */
const CACHE = 'lifegame-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPage = req.mode === 'navigate';
  const isFont = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!isPage && !isFont && url.origin !== location.origin) return;

  // Pages are cached without their query string (?date=... etc.).
  const key = isPage ? url.origin + url.pathname : req;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(key);
    const fresh = fetch(req)
      .then(res => { if (res && (res.ok || res.type === 'opaque')) cache.put(key, res.clone()); return res; })
      .catch(() => cached);
    if (cached) { e.waitUntil(fresh); return cached; }
    return fresh;
  }));
});
