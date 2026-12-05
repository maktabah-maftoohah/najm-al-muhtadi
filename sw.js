const CACHE_NAME = 'najm-muhtadi-v3';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './flipbook.html',
  './404.html',
  './css/main.css?v=2',
  './css/flipbook.css?v=1',
  './js/app.js?v=2',
  './js/flipbook.js?v=1',
  './js/search-utils.js',
  './data/collection.json',
  './data/search-index.json',
  './data/flipbook-manifest.json',
  './manifest.webmanifest',
  './icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // Only cache same-origin assets; let external scan images (iiif.archive.org / archive.org) go direct
  if (url.origin !== self.location.origin) return;

  // Stale-while-revalidate: serve cached response immediately if present, and refresh cache in background
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request).then((cachedResponse) => {
        const networkFetch = fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cachedResponse || cache.match('./index.html'));
        return cachedResponse || networkFetch;
      })
    )
  );
});
