/* No authenticated pages, API responses, sessions or task data are cached. */
const CACHE = 'encamotados-static-v1';
const STATIC = ['/offline.html', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/maskable-512.png', '/icons/badge.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(STATIC))));
self.addEventListener('activate', event => event.waitUntil(Promise.all([caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('encamotados-static-') && key !== CACHE).map(key => caches.delete(key)))), self.clients.claim()])));
self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE_UPDATE') self.skipWaiting();
  if (event.data?.type === 'CLEAR_PRIVATE_NOTIFICATIONS') event.waitUntil(self.registration.getNotifications().then(items => items.forEach(item => item.close())));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate') { event.respondWith(fetch(new Request(event.request, { cache: 'no-store' })).catch(async () => (await caches.match('/offline.html')) || new Response('Sin conexión. Vuelve a intentarlo cuando tengas internet.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))); return; }
  if (STATIC.includes(url.pathname)) event.respondWith(caches.match(url.pathname).then(cached => cached || fetch(event.request)));
});
self.addEventListener('push', event => event.waitUntil((async () => {
  let data; try { data = event.data?.json(); } catch { return; }
  if (data?.type === 'PUSH_TEST') {
    if (typeof data.expiresAt !== 'number' || data.expiresAt < Date.now() || data.expiresAt > Date.now() + 65_000) return;
    await self.registration.showNotification('Encamotados · prueba', { body: '¡Aquí está tu camote! Este dispositivo recibe notificaciones push.', icon: '/icons/icon-192.png', badge: '/icons/badge.png', tag: 'encamotados-push-test', data: { url: '/app' } });
    return;
  }
  if (typeof data?.token !== 'string' || data.token.length > 100) return;
  // Validate the current authenticated owner and task state at display time.
  // Queued messages from a logged-out account or cancelled reminder are dropped.
  const response = await fetch(`/api/push/message?token=${encodeURIComponent(data.token)}`, { credentials: 'include', cache: 'no-store' });
  if (!response.ok) return;
  const message = await response.json();
  await self.registration.showNotification(message.title, { body: message.body, icon: '/icons/icon-192.png', badge: '/icons/badge.png', tag: message.tag, renotify: false, data: { url: message.url } });
  await fetch('/api/push/message', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: data.token }) }).catch(() => {});
})().catch(() => {})));
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const url = new URL(event.notification.data?.url || '/app', self.location.origin);
    if (url.origin !== self.location.origin || url.pathname !== '/app') return;
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = windows.find(client => new URL(client.url).origin === self.location.origin);
    if (existing) { await existing.navigate(url.href); await existing.focus(); } else await self.clients.openWindow(url.href);
  })());
});
