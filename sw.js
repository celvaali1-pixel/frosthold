const VER = 'frosthold-2026-12-25-3';
const ASSETS = ['./','index.html','style.css?v=2','data.js?v=2','art.js?v=2','battle.js?v=2','sheets.js?v=2','app.js?v=2','Cairo.woff2','icon-192.png','icon-512.png','manifest.webmanifest'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()).catch(()=>{}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VER).then(c => c.put(req, copy)).catch(()=>{});
      return res;
    }).catch(() => caches.match('index.html')))
  );
});
