// Offline spielen: immer zuerst die neueste Fassung aus dem Netz, ohne Netz die zuletzt geladene.
const LAGER = 'festungs-schlacht';
const DATEIEN = ['./', 'sim.js', 'art.js', 'profil.js', 'freunde.js', 'game.js', 'freunde.css', 'manifest.webmanifest', 'icon-192.png',
  'schrift/baloo-2-latin-600-normal.woff2', 'schrift/baloo-2-latin-800-normal.woff2', 'schrift/lilita-one-latin-400-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(LAGER).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || u.pathname === '/api') return;
  e.respondWith(fetch(q).then(r => {
    if (r.ok) { const kopie = r.clone(); e.waitUntil(caches.open(LAGER).then(c => c.put(q, kopie))); }
    return r;
  }).catch(async () => (await caches.match(q, { ignoreSearch: true })) || (q.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
