const CACHE_NAME = 'royal-oak-pool-v2';
const PRECACHE_ASSETS = self.__PRECACHE_MANIFEST__ || [];

const PRECACHE_URLS = Array.from(
  new Set([
    '/',
    '/index.html',
    '/manifest.json',
    '/favicon.ico',
    '/favicon.svg',
    '/favicon-16.png',
    '/favicon-32.png',
    '/favicon-48.png',
    '/favicon-192.png',
    '/favicon-512.png',
    '/icon-maskable-192.png',
    '/icon-maskable-512.png',
    '/apple-touch-icon.png',
    ...PRECACHE_ASSETS,
  ])
);

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        PRECACHE_URLS.map((url) =>
          cache.add(url).catch(() => {
            // Ignore a single missing optional asset so install never fails
          })
        )
      )
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept third-party requests (fonts, analytics, etc.)
  if (url.origin !== self.location.origin) return;

  // App navigations: network-first so updates land quickly, offline falls back to cached shell
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy)).catch(() => {});
          }
          return response;
        })
        .catch(() =>
          caches.match('/index.html').then((cached) => cached || caches.match('/'))
        )
    );
    return;
  }

  // Static assets: cache-first with background refresh (stale-while-revalidate)
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);

      if (cached) {
        event.waitUntil(networkFetch.catch(() => undefined));
        return cached;
      }
      return networkFetch;
    })
  );
});
