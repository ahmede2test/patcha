/* Patcha — offline-first service worker.
   Caches the page, its stylesheet, script, fonts and photos on first visit,
   so the menu, gallery and phone/WhatsApp links all work offline. */
const V = 'patcha-v4';
const SHELL = [
  './',
  './index.html',
  './assets/app.css',
  './assets/app.js',
  './assets/fonts/el-messiri-arabic.woff2',
  './assets/fonts/el-messiri-latin.woff2',
  './assets/fonts/cairo-arabic.woff2',
  './assets/fonts/cairo-latin.woff2',
  './assets/fonts/playfair-latin.woff2',
  './assets/img/opt/hero-sign-crop-760.webp',
  './assets/img/opt/hero-sign-crop-480.webp',
  './assets/img/opt/about-560.webp',
  './assets/img/opt/facade-640.webp',
  './assets/img/opt/seat-640.webp',
  './assets/img/opt/mains-560.webp',
  './assets/img/opt/pizza-560.webp',
  './assets/img/opt/burger-560.webp',
  './assets/img/opt/iced-560.webp',
  './assets/img/opt/dessert-560.webp'
];
const FALLBACK = './index.html';

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(V)
      .then((c) => Promise.allSettled(SHELL.map((u) =>
        fetch(u, { cache: 'no-cache' }).then((res) => { if (res.ok) return c.put(u, res); })
      )))
      .then(() => self.skipWaiting())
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

  /* everything else (css, js, fonts, photos): cache first, then fill the cache */
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(V).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => hit))
  );
});
