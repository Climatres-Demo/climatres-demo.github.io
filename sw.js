/* Service worker — Climatres C3 Terreno
 * Guarda la app completa en el teléfono para que abra sin señal.
 * Al publicar cambios, sube el número de CACHE_VERSION para que los teléfonos se actualicen.
 */
const CACHE_VERSION = 'c3-terreno-demo-v1';
const PRECACHE = [
    './',
    './icons/apple-touch-icon.png',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-192.png',
    './icons/icon-maskable-512.png',
    './icons/logo-climatres-blanco.png',
    './config.js',
    './index.html',
    './manifest.webmanifest',
    './vendor/c3.css',
    './vendor/fontawesome/css/all.min.css',
    './vendor/fontawesome/webfonts/fa-brands-400.woff2',
    './vendor/fontawesome/webfonts/fa-regular-400.woff2',
    './vendor/fontawesome/webfonts/fa-solid-900.woff2',
    './vendor/fontawesome/webfonts/fa-v4compatibility.woff2',
    './vendor/fonts/inter-latin-400-normal.woff2',
    './vendor/fonts/inter-latin-500-normal.woff2',
    './vendor/fonts/inter-latin-600-normal.woff2',
    './vendor/fonts/inter-latin-700-normal.woff2',
    './vendor/fonts/inter-latin-800-normal.woff2',
    './vendor/fonts/jetbrains-mono-latin-400-normal.woff2',
    './vendor/fonts/jetbrains-mono-latin-500-normal.woff2',
    './vendor/html5-qrcode.min.js',
    './vendor/jspdf.plugin.autotable.min.js',
    './vendor/jspdf.umd.min.js',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  // Solo GET del mismo origen. Los POST a Google Apps Script pasan directo a la red.
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  // Página: primero red (para recibir actualizaciones), si no hay señal, la copia guardada.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => { const copy = res.clone(); caches.open(CACHE_VERSION).then(c => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // config.js: primero red, así un cambio de dirección llega sin reinstalar la app.
  if (new URL(req.url).pathname.endsWith('/config.js')) {
    event.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE_VERSION).then(c => c.put(req, copy)); return res; }).catch(() => caches.match(req)));
    return;
  }

  // Archivos estáticos: primero la copia guardada.
  event.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
