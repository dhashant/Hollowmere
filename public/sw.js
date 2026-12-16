// Offline support: keep the app shell ready and refresh cached content in the background.
// Bump VERSION to drop old caches.
const VERSION = 'hollowmere-v3';

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const response = await fetch('./index.html', { cache: 'no-cache' });
      if (!response.ok) throw new Error('Could not fetch the offline app shell');
      const html = await response.text();
      const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map((match) => match[1]);
      if (!assets.some((asset) => asset.endsWith('.js'))) throw new Error('Offline app shell has no game script');
      const cache = await caches.open(VERSION);
      await cache.addAll([
        './', './index.html', './manifest.webmanifest',
        './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
        ...assets,
      ]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const cache = caches.open(VERSION);
  const cached = cache.then((c) => c.match(req, { ignoreSearch: true }));
  const network = fetch(req).then(async (res) => {
    if (res.ok) {
      try { await (await cache).put(req, res.clone()); } catch (err) { console.warn('Offline cache update failed', err); }
    }
    return res;
  }).catch(async () => (await cached) ?? Response.error());
  e.waitUntil(network.then(() => undefined));
  e.respondWith(req.mode === 'navigate' ? network : cached.then((res) => res || network));
});
