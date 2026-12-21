// Guarda la app en el dispositivo para que abra sin internet.
// Los datos (canciones y servicios) los guarda Firebase por su cuenta.
const CACHE = 'jireh-v2';
const SHELL = ['./', './index.html', './app.js', './firebase-config.js', './manifest.webmanifest', './icon.svg', './icon-192.png', './seed.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const cacheable = url.origin === location.origin || url.hostname === 'www.gstatic.com' || url.hostname.startsWith('fonts.');
  if (!cacheable) return; // Firestore y Auth van directo a la red
  // Red primero (siempre la versión más nueva), y la copia guardada si no hay internet.
  e.respondWith(fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
});
