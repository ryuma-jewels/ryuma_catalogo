/* Service worker: prima la rete (così vedi sempre il catalogo aggiornato),
   la copia salvata si usa solo se sei offline. */
const CACHE = 'rj-' + self.registration.scope;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('rj-') && k !== CACHE && k.indexOf(self.registration.scope) !== -1).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true }) ||
                  (req.mode === 'navigate' ? await cache.match(self.registration.scope) || await cache.match(self.registration.scope + 'index.html') : null);
      if (hit) return hit;
      throw err;
    }
  })());
});
