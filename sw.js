const VER = 'frosthold-2026-12-25-11';
const ASSETS = ['./','index.html','style.css?v=34','scene.js?v=34','game.js?v=34','Cairo.woff2','icon-192.png','icon-512.png','manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()).catch(() => { }));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => {
        const old = keys.filter(k => k !== VER);
        return Promise.all(old.map(k => caches.delete(k))).then(() => old.length > 0);
      })
      .then(hadOld => self.clients.claim().then(() => hadOld))
      .then(hadOld => {
        if (!hadOld) return null;                       // أول تنصيب: مفيش صفحة قديمة نعيد تحميلها
        return self.clients.matchAll({ type: 'window' }).then(list => {
          list.forEach(c => { try { c.navigate(c.url); } catch (_) { } });  // نعيد تحميل التابات المفتوحة مرة واحدة
        });
      })
      .catch(() => { })
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VER).then(c => c.put(req, copy)).catch(() => { });
      return res;
    }).catch(() => caches.match('index.html')))
  );
});
