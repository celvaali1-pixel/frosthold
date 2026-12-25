const VER = 'frosthold-2026-12-25-14';
const ASSETS = ['./','index.html','style.css?v=37','scene.js?v=37','game.js?v=37','Cairo.woff2','icon-192.png','icon-512.png','manifest.webmanifest'];

self.addEventListener('install', e => {
  // cache:'reload' عشان نجيب الملفات من الشبكة مش من كاش المتصفح (جيت هاب بيعمل كاش 10 دقايق)
  const REQS = ASSETS.map(u => new Request(u, { cache: 'reload' }));
  e.waitUntil(caches.open(VER).then(c => c.addAll(REQS)).then(() => self.skipWaiting()).catch(() => { }));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => {
        // نمسح كاش اللعبة بس — الـ Cache Storage مشترك على مستوى الـ origin
        const old = keys.filter(k => k.indexOf('frosthold-') === 0 && k !== VER);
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
    caches.open(VER).then(c => c.match(req)).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VER).then(c => c.put(req, copy)).catch(() => { });
      return res;
    }).catch(() => caches.open(VER).then(c => c.match('index.html'))))
  );
});
