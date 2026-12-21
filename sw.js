/* Service worker do Ouvidos Surdos do Ruba — deixa o app instalável e offline. */
const CACHE_VERSION = 'ouvidos-surdos-v1.0.0';
const APP_SHELL = [
  '/',
  '/index.html',
  '/styles.css',
  '/manifest.webmanifest',
  '/assets/mark.svg',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',
  '/assets/icons/apple-touch-icon.png',
  '/assets/icons/icon-maskable-512.png',
  '/assets/fonts/dm-sans-latin.woff2',
  '/assets/fonts/dm-sans-italic-latin.woff2',
  '/assets/fonts/sora-latin.woff2',
  '/js/app.js',
  '/js/audio.js',
  '/js/components.js',
  '/js/content.js',
  '/js/dsp.js',
  '/js/earAudio.js',
  '/js/music.js',
  '/js/pages/dashboard.js',
  '/js/pages/ear.js',
  '/js/pages/theory.js',
  '/js/pages/theoryWidgets.js',
  '/js/pages/dj.js',
  '/js/pages/music.js',
  '/js/pages/progress.js',
  '/js/store.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);
      // Se algum arquivo novo ainda não existir durante o desenvolvimento, não derrube a instalação inteira.
      await Promise.allSettled(APP_SHELL.map((url) => cache.add(new Request(url, { cache: 'reload' }))));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          const cache = await caches.open(CACHE_VERSION);
          cache.put('/index.html', response.clone()).catch(() => {});
          return response;
        } catch {
          const cache = await caches.open(CACHE_VERSION);
          return (await cache.match('/index.html')) || Response.error();
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);
      const cached = await cache.match(request);
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
          return response;
        })
        .catch(() => null);
      if (cached) {
        network.catch(() => {});
        return cached;
      }
      const response = await network;
      return response || Response.error();
    })(),
  );
});
