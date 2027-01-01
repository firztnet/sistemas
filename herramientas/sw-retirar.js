// Solo para volver a la mesa antigua: copiar este archivo encima de sw.js y publicarlo.
// Quita la copia sin conexión de todos los navegadores; no toca las tareas guardadas.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('mesa-')) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
