// La mesa sin conexión. VERSION y ARCHIVOS los escribe herramientas/version.mjs.
const VERSION = '12cbbf3788';
const ARCHIVOS = ["apple-touch-icon.png","css/base.css","css/mesa.css","fuentes/geist-latin-ext.woff2","fuentes/geist-latin.woff2","fuentes/geist-mono-latin.woff2","icon-192.png","img/tarjeta-qr.svg","index.html","js/almacen.js","js/app.js","js/asistente.js","js/catalogo.js","js/comprobaciones.js","js/config.js","js/ejemplo.js","js/estadisticas.js","js/estado.js","js/lectura.js","js/modelo.js","js/prioridad.js","js/sano.js","js/sincro.js","js/tema-inicio.js","js/textos-estado.js","js/ui/bandeja.js","js/ui/dom.js","js/ui/foco.js","js/ui/hoy.js","js/ui/paleta.js","js/ui/sistemas.js","js/ui/tema.js","js/ui/ventanas.js","js/util.js","logo-firztnet.svg","manifest.webmanifest"];
const CAJA = 'mesa-' + VERSION;

self.addEventListener('install', (e) => e.waitUntil(caches.open(CAJA).then((c) => c.addAll(ARCHIVOS.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('mesa-') && k !== CAJA).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'ya') self.skipWaiting(); });
// Solo lo propio y conocido sale de la caja. Comprobaciones y sincronización van siempre a la red.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), base = new URL('./', self.location).pathname;
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  const f = u.pathname.slice(base.length) || 'index.html';
  if (!u.pathname.startsWith(base) || !ARCHIVOS.includes(f)) return;
  e.respondWith(caches.open(CAJA).then((c) => c.match(f)).then((r) => r || fetch(e.request)));
});
