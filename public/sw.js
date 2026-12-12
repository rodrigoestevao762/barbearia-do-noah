// Service Worker para Pedro Figueira Barbearia PWA (v2 - sem cache de HTML)
const CACHE_NAME = 'pedro-figueira-v2';
const ASSETS_TO_CACHE = [
  '/manifest.json',
  '/favicon.ico',
  '/icon.png?v=pf-2026-v1',
  '/icon-192.png?v=pf-2026-v1',
  '/icon-512.png?v=pf-2026-v1',
  '/apple-icon.png?v=pf-2026-v1'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (
    event.request.method !== 'GET' ||
    event.request.url.includes('/api/') ||
    event.request.url.includes('/dashboard') ||
    event.request.url.includes('/painel-cliente') ||
    event.request.url.includes('/login')
  ) {
    return;
  }

  // Navegação HTML sempre busca a versão mais recente da rede (evita tela antiga presa no cache)
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(() => caches.match('/'))
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request);
      })
  );
});
