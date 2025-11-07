const CACHE_NAME = 'story-app-zaky';
const RUNTIME = 'runtime-cache';
const API_BASE = 'https://story-api.dicoding.dev/v1';

// Files to precache (app shell)
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/public/favicon.png',
  '/public/images/logo.png',
  // tambahkan bundle CSS/JS build final jika ada
];

// install → precache shell
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

// activate → cleanup
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

// fetch → strategi:
// - untuk request API -> network-first lalu cache fallback (soal content dinamis)
// - untuk app shell -> cache-first
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // network-first for API calls
  if (url.origin === new URL(API_BASE).origin) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // cache a clone for offline
          return caches.open(RUNTIME).then(cache => {
            cache.put(event.request, response.clone());
            return response;
          });
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // cache-first for other requests
  event.respondWith(
    caches.match(event.request).then(matched => matched || fetch(event.request))
  );
});

// Push event -> show notification with payload data
self.addEventListener('push', event => {
  let data = { title: 'Notifikasi', body: 'You have a new message', url: '/' };
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data = { title: 'Message', body: event.data.text(), url: '/' };
    }
  }
  const options = {
    body: data.body,
    icon: data.icon || '/public/images/logo.png',
    data: { url: data.url || '/' },
    actions: [
      { action: 'open', title: 'Lihat' }
    ]
  };
  event.waitUntil(self.registration.showNotification(data.title, options));
});

// notificationclick -> navigate to url (or focus client)
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const targetUrl = event.notification.data && event.notification.data.url ? event.notification.data.url : '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      // focus existing
      for (const client of clientList) {
        if (client.url === targetUrl && 'focus' in client) return client.focus();
      }
      // otherwise open
      if (clients.openWindow) return clients.openWindow(targetUrl);
    })
  );
});
