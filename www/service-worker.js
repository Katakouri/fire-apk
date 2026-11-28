/* Fire Rescue Mobile Command Center V5 - service worker.
   Strategy: precache the whole app shell (cache-first); navigation falls back to the cached index.html.
   Requires HTTPS or http://localhost - it is NOT active when the page is opened via file://. */
const VERSION = 'frmcc-v5.7.0';
const CORE = [
  './', 'index.html', 'manifest.json', 'css/styles.css', 'css/pro-ux.css',
  'js/app.js', 'js/engine.js', 'js/map-builder.js', 'js/tools.js', 'js/reports.js', 'js/shifts.js', 'js/pro-ux.js', 'js/database.js',
  'js/translations-ar.js', 'js/translations-en.js',
  'js/map-core.js',
  'assets/icon.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable-512.png'
];
self.addEventListener('install', (e) => {
  /* the new worker WAITS; the app shows an "update ready" prompt and sends SKIP_WAITING (no surprise reloads mid-incident) */
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('frmcc-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;   /* sync POSTs / cross-origin are never intercepted */
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => {
    if (hit) return hit;
    return fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => (req.mode === 'navigate' ? caches.match('index.html') : Response.error()));
  }));
});
