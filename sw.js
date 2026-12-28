/* Bitcycling — service worker for the offline shell
   strategy: network first (fresh content), fall back to cache when offline.
   All runtime assets are self-hosted under vendor/, so the precache below is
   enough to boot the PWA and the landing page with no network at all. */
const CACHE = 'bitcycling-v10';
const ASSETS = [
  './', './index.html', './styles.css', './app.js', './api.js', './native.js', './i18n.js',
  './web.html', './web.css', './web.js', './three-scene.js', './pixel-video.js',
  './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png',
  './icon-maskable-512.png', './apple-touch-icon.png', './favicon-32.png', './privacy.html',
  './vendor/fonts.css', './vendor/leaflet/leaflet.css', './vendor/leaflet/leaflet.js',
  './vendor/jsqr/jsQR.js', './vendor/three/three.min.js',
  './vendor/leaflet/images/marker-icon.png', './vendor/leaflet/images/marker-icon-2x.png',
  './vendor/leaflet/images/marker-shadow.png',
  './vendor/fonts/manrope-400-latin.woff2', './vendor/fonts/manrope-400-latin-ext.woff2',
  './vendor/fonts/manrope-500-latin.woff2', './vendor/fonts/manrope-500-latin-ext.woff2',
  './vendor/fonts/manrope-600-latin.woff2', './vendor/fonts/manrope-600-latin-ext.woff2',
  './vendor/fonts/manrope-700-latin.woff2', './vendor/fonts/manrope-700-latin-ext.woff2',
  './vendor/fonts/manrope-800-latin.woff2', './vendor/fonts/manrope-800-latin-ext.woff2',
  './vendor/fonts/space-grotesk-500-latin.woff2', './vendor/fonts/space-grotesk-500-latin-ext.woff2',
  './vendor/fonts/space-grotesk-600-latin.woff2', './vendor/fonts/space-grotesk-600-latin-ext.woff2',
  './vendor/fonts/space-grotesk-700-latin.woff2', './vendor/fonts/space-grotesk-700-latin-ext.woff2'
];

self.addEventListener('push', e => {
  let data = { title: 'Bitcycling', body: '' };
  try { data = Object.assign(data, e.data.json()); } catch {}
  e.waitUntil(self.registration.showNotification(data.title || 'Bitcycling', {
    body: data.body || '', icon: 'icon-192.png', badge: 'icon-192.png'
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return clients.openWindow('./index.html');
  }));
});

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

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
  // map tiles live on tile.openstreetmap.org; never cache them into the app shell
  if (!req.url.startsWith(self.location.origin)) return;

  e.respondWith(
    fetch(req).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() =>
      caches.match(req).then(hit =>
        hit ||
        (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())
      )
    )
  );
});
