/* Primero la red (para recibir mejoras) y, si no hay, la copia guardada: la app abre sin conexión. */
// Al publicar cambios, sube este número y los «?v=» de index.html a la vez.
const CACHE = 'ritmo-v26';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/logic.js', 'js/db.js', 'js/demo.js', 'js/ui.js', 'js/sync.js', 'js/ejercicios.js', 'js/views.js', 'js/resumen.js', 'js/semana.js', 'js/fotos.js', 'js/ideas.js', 'js/comida.js', 'js/app.js', 'js/registro.js', 'js/avisos.js', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ritmo-') && k !== CACHE && k !== 'ritmo-fotos').map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  if (e.request.url.includes('/img/')) return e.respondWith(caches.open('ritmo-fotos').then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) c.put(e.request, n.clone()); return n; })))); // las fotos no cambian: se guardan al verlas
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
// Avisos: el servicio manda título y texto ya cifrados para este dispositivo.
self.addEventListener('push', e => { let m = {}; try { m = e.data.json(); } catch (x) { /* sin texto */ } e.waitUntil(self.registration.showNotification(m.title || 'Ritmo', { body: m.body || 'Tienes hábitos por marcar.', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', lang: 'es' })); });
self.addEventListener('notificationclick', e => { e.notification.close(); const u = self.registration.scope + '#hoy'; e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l.length ? l[0].navigate(u).then(c => c && c.focus()).catch(() => l[0].focus()) : self.clients.openWindow(u))); });
