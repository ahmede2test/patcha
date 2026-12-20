/* Patcha — offline-first service worker.
   The whole site is one HTML file, so a single cached document is enough
   for the menu, photos and phone/WhatsApp links to work offline. */
const V = 'patcha-v3';
const SHELL = ['./', './index.html', './menu/patcha-menu.pdf'];
const FALLBACK = './index.html';

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(V).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== V).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  /* documents: network first (fresh content), cache as the offline copy */
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(V).then((c) => c.put(FALLBACK, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match(FALLBACK)))
    );
    return;
  }

  /* everything else: cache first */
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(V).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => hit))
  );
});
