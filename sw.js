// Guarda la aplicación en el celular: abre sin internet y no vuelve a gastar datos en cada visita.
const V = 'minga-1';
const BASE = ['./', 'css/app.css', 'js/app.js', 'js/api.js', 'js/ui.js', 'js/cv.js', 'js/pdf.js', 'js/datos.js', 'js/config.js', 'img/iconos.svg', 'img/icono.svg', 'fonts/lilita.woff2', 'fonts/atkinson-400.woff2', 'fonts/atkinson-700.woff2', 'app.webmanifest'];
addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(BASE)).then(() => skipWaiting())); });
addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => clients.claim())); });
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // primero la red (para recibir mejoras) y, si tarda o falla, la copia guardada
  e.respondWith((async () => {
    const c = await caches.open(V), guardado = await c.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!guardado) return red; red.catch(() => {});
    return Promise.race([red.catch(() => guardado), new Promise(r => setTimeout(() => r(guardado), 2500))]);
  })());
});
