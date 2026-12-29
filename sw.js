/* Guarda la app para abrirla sin internet. Los datos no pasan por aquí.
   Al publicar cambios, sube el número de VERSION. */
const VERSION = 'rfpanel-app-11';
const ARCHIVOS = ['./', 'index.html', 'estilos.css', 'nucleo.js', 'correo.js', 'pdf.js', 'app.js', 'pdf/jspdf.umd.min.js', 'pdf/recursos.js', 'img/logo-correo.png', 'manifest.webmanifest', 'img/logo.webp', 'img/rf-fuego.webp', 'img/icono-512.png', 'img/icono-192.png', 'img/favicon.png',
  'fuentes/montserrat-latin-wght-normal.woff2', 'fuentes/montserrat-latin-ext-wght-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Solo borra cachés de RF Panel: otras apps pueden compartir el mismo dominio.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('rfpanel-app-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const g = await c.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (g) { e.waitUntil(red.catch(() => {})); return g; }
    return red;
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const ir = (e.notification.data || {}).ir || '#inicio';
  e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l.length ? l[0].focus().then(c => c.postMessage({ ir })) : clients.openWindow('./index.html' + ir)));
});
