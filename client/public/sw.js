// FlowChat Service Worker — Offline-first
const CACHE_NAME = 'flowchat-v3';
const STATIC_CACHE = 'flowchat-static-v3';
const API_CACHE = 'flowchat-api-v3';

// Assets to pre-cache on install
const PRECACHE_URLS = [
  '/',
  '/index.html',
];

// Install: pre-cache critical assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch(() => {
        // Individual items might fail (like / depends on SPA routing), that's ok
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== STATIC_CACHE && name !== API_CACHE)
          .map((name) => caches.delete(name))
      );
    }).then(() => clients.claim())
  );
});

// Fetch: cache-first for static, network-first for API
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin requests
  if (url.origin !== self.location.origin) return;

  // API requests: Network First, fallback to cache
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirstWithCache(request, API_CACHE));
    return;
  }

  // Static assets (JS, CSS, images, fonts): Cache First
  if (
    request.destination === 'script' ||
    request.destination === 'style' ||
    request.destination === 'font' ||
    request.destination === 'image' ||
    url.pathname.match(/\.(js|css|woff2?|png|jpg|jpeg|gif|svg|ico|webp)$/i)
  ) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Navigation requests: Network First (app shell)
  if (request.mode === 'navigate') {
    event.respondWith(networkFirstWithCache(request, STATIC_CACHE));
    return;
  }
});

// Cache First strategy
async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    // If network fails and no cache, return offline fallback for navigations
    if (request.mode === 'navigate') {
      const fallback = await caches.match('/');
      if (fallback) return fallback;
    }
    throw error;
  }
}

// Network First strategy
async function networkFirstWithCache(request, cacheName) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      // Clone because response body can only be used once
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;

    // For API calls with no cache, return a synthetic error response
    if (request.url.includes('/api/')) {
      return new Response(
        JSON.stringify({ error: 'You are offline. This data is not available.' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    throw error;
  }
}

// ====== PUSH NOTIFICATIONS ======

self.addEventListener('push', (event) => {
  if (!event.data) return;

  try {
    const data = event.data.json();
    const { notification } = data;

    if (!notification) return;

    const options = {
      body: notification.body || '',
      icon: notification.icon || '/icon-192.png',
      badge: notification.badge || '/icon-192.png',
      tag: notification.tag || 'flowchat-message',
      data: notification.data || {},
      actions: notification.actions || [],
      requireInteraction: notification.requireInteraction ?? true,
      vibrate: notification.vibrate || [200, 100, 200],
      silent: notification.silent ?? false,
    };

    event.waitUntil(
      self.registration.showNotification(notification.title || 'FlowChat', options)
    );
  } catch (err) {
    const text = event.data.text();
    if (text) {
      event.waitUntil(
        self.registration.showNotification('FlowChat', { body: text })
      );
    }
  }
});

self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const data = notification.data || {};
  notification.close();

  let url = '/chat';
  if (data.type === 'message' && data.channelId) {
    url = `/chat?channel=${data.channelId}`;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes('/chat') && 'focus' in client) {
          client.postMessage({
            type: 'navigate',
            channelId: data.channelId,
          });
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    })
  );
});

// Handle messages from client
self.addEventListener('message', (event) => {
  if (event.data?.type === 'skip-waiting') {
    self.skipWaiting();
  }
});
