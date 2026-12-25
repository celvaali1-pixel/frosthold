'use strict';
/* ===================== منطق اللعبة ===================== */
const Game = (() => {
  const KEY = 'frostlake.v1';
  const UP = [
    { id: 'fishSpeed', nm: 'سرعة الصيد', max: 8, base: 30, mul: 1.72, ic: 'rod', lv: 1 },
    { id: 'machSpeed', nm: 'سرعة الماكينة', max: 8, base: 45, mul: 1.75, ic: 'gear', lv: 1 },
    { id: 'price', nm: 'سعر الفيليه', max: 8, base: 60, mul: 1.8, ic: 'coin', lv: 2 },
    { id: 'storage', nm: 'سعة المخزن', max: 6, base: 80, mul: 1.9, ic: 'box', lv: 2 },
    { id: 'second', nm: 'ماكينة تانية', max: 3, base: 220, mul: 2.2, ic: 'machine', lv: 3 },
    { id: 'worker', nm: 'صياد تاني', max: 3, base: 180, mul: 2.1, ic: 'person' }
  ];
  const ICONS = {
    rod: '<svg viewBox="0 0 24 24"><path d="M4 3v11a4 4 0 004 4h3" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="15" cy="16" r="2.6" fill="#fff"/><path d="M4 3l12 5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path d="M12 8.4A3.6 3.6 0 1012 15.6 3.6 3.6 0 0012 8.4zm9 3.6l-2 .5.6 1.9-1.5 1.5-1.8-.8-1.3 1.5.4 2-1.9 1-1.4-1.5-1.9.7-.4-2h-2l-.4 2-1.9-.7-1.4 1.5-1.9-1 .4-2L2.9 16l-1.8.8L-.4 15.3l.6-1.9-2-.5" fill="#fff" opacity="0"/><circle cx="12" cy="12" r="8.6" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3.4 2.2"/><circle cx="12" cy="12" r="3.4" fill="none" stroke="#fff" stroke-width="2.2"/></svg>',
    coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6" fill="#ffe27a" stroke="#fff" stroke-width="2"/><path d="M12 8v8" stroke="#a97b00" stroke-width="2.2" stroke-linecap="round"/></svg>',
    box: '<svg viewBox="0 0 24 24"><path d="M3 8l9-4 9 4v9l-9 4-9-4z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M3 8l9 4 9-4M12 12v9" stroke="#fff" stroke-width="1.6"/></svg>',
    machine: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="13" height="11" rx="2.4" fill="none" stroke="#fff" stroke-width="2"/><rect x="6" y="10" width="5" height="4" rx="1" fill="#fff"/><path d="M16 11h3.4a2 2 0 012 2v2a2 2 0 01-2 2H16" stroke="#fff" stroke-width="2" fill="none"/></svg>',
    person: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7.4" r="3.6" fill="#fff"/><path d="M5 20c0-3.8 3.1-6.4 7-6.4s7 2.6 7 6.4z" fill="#fff"/></svg>'
  };

  const S = {
    coins: 40, fillets: 6, raw: 3, level: 1, xp: 0, served: 0,
    machLvl: 1, machProg: 0, machRun: 0,
    queue: [], up: {}, tut: 1, mute: false, t: 0, lastSave: 0
  };
  let el = {}, cards = {}, catchCd = 0, workerT = 0, toastT = 0, tickT = 0;

  /* ---------------- حفظ ---------------- */
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
  }
  function load() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (o && typeof o === 'object') {
        Object.assign(S, o);
        S.queue = (o.queue || []).slice(0, 5);
        S.up = Object.assign({}, o.up);
      }
    } catch (e) { }
    if (!S.queue || S.queue.length !== 5) S.queue = newQueue();
    UP.forEach(u => { if (typeof S.up[u.id] !== 'number') S.up[u.id] = 0; });
    if (!S.tut && S.tut !== 0) S.tut = 1;
  }
  function newQueue() {
    const q = [];
    for (let i = 0; i < 5; i++) q.push({ need: 1, pat: 1, eat: 0, gone: 0 });
    return q;
  }

  /* ---------------- أرقام ---------------- */
  const upLvl = id => S.up[id] || 0;
  const fishValue = () => 5 + upLvl('price') * 4 + S.level * 2;
  const storageCap = () => 12 + upLvl('storage') * 8;
  const machRate = () => (0.85 + upLvl('machSpeed') * 0.22) * (1 + upLvl('second') * 0.75);
  const catchAmount = () => 1 + (upLvl('fishSpeed') >= 3 ? 1 : 0) + (upLvl('fishSpeed') >= 6 ? 1 : 0);
  const costOf = u => Math.round(u.base * Math.pow(u.mul, upLvl(u.id)));

  /* ---------------- أفعال ---------------- */
  function tap(id, x, y) {
    if (id === 'lake') return cast(x, y);
    if (id === 'machine' || id === 'pile') return boost(x, y);
    if (id && id[0] === 'q') return feed(+id.slice(1), x, y);
  }

  function cast(x, y) {
    if (catchCd > 0) { toast('استنى شوية…'); return; }
    if (S.raw >= storageCap()) { toast('المخزن مليان — شغّل الماكينة'); Sfx.no(); return; }
    catchCd = Math.max(.34, .8 - upLvl('fishSpeed') * .055);
    const n = catchAmount();
    S.raw = Math.min(storageCap(), S.raw + n);
    if (S.tut === 1) S.tut = 2;
    Scene.addNum('+' + n + ' 🐟', x || Scene.P.angler.x, (y || Scene.P.angler.y) - 40, '#1d6fb8');
    Sfx.pop();
    paint();
  }

  function boost(x, y) {
    if (S.raw <= 0 && S.machProg < .02) { toast('محتاج سمك من البحيرة'); Sfx.no(); return; }
    S.machProg = Math.min(.999, S.machProg + .34);
    S.machRun = .5;
    Sfx.gear();
    if (S.tut === 2) S.tut = 3;
    paint();
  }

  function feed(i, x, y) {
    const q = S.queue[i];
    if (!q || q.gone > 0) return;
    if (S.fillets <= 0) { toast('مفيش فيليه جاهز — شغّل الماكينة'); Sfx.no(); return; }
    S.fillets--;
    const gain = fishValue();
    S.coins += gain;
    S.served++; S.xp++;
    q.eat = .55; q.need = 0;
    if (S.tut === 3) S.tut = 0;
    Scene.addNum('+' + gain, x || Scene.P.queue[i].x, (y || Scene.P.queue[i].y) - 70, '#1f8f4a');
    Sfx.coin();
    levelCheck();
    setTimeout(() => {
      q.eat = 0; q.need = 1; q.pat = 1;
      paint();
    }, 900);
    paint();
  }

  function levelCheck() {
    const need = 6 + S.level * 4;
    if (S.xp >= need) {
      S.xp -= need; S.level++;
      S.coins += 25 * S.level;
      toast('مستوى ' + S.level + '! +' + 25 * S.level + ' عملة');
      Sfx.level();
      paint();
    }
  }

  /* ---------------- تطوير ---------------- */
  function buy(id) {
    const u = UP.find(v => v.id === id);
    if (!u) return;
    if (S.level < (u.lv || 1)) { toast('افتح المستوى ' + u.lv + ' الأول'); Sfx.no(); return; }
    if (upLvl(id) >= u.max) { toast('وصلت لآخر مستوى'); return; }
    const c = costOf(u);
    if (S.coins < c) { toast('محتاج ' + (c - S.coins) + ' عملة كمان'); Sfx.no(); return; }
    S.coins -= c;
    S.up[id] = upLvl(id) + 1;
    if (id === 'machSpeed' || id === 'second') S.machLvl++;
    toast(u.nm + ' → مستوى ' + S.up[id]);
    Sfx.coin();
    renderCards();
    paint();
  }

  /* ---------------- الحلقة ---------------- */
  function tick(dt) {
    S.t += dt;
    if (catchCd > 0) catchCd -= dt;
    if (S.machRun > 0) S.machRun -= dt;

    // ماكينة
    if (S.raw > 0 && S.fillets < storageCap() * 2) {
      S.machProg += machRate() * dt;
      if (S.machProg >= 1) {
        S.machProg -= 1; S.raw--; S.fillets++;
        if (S.tut === 2) S.tut = 3;
      }
    } else if (S.machProg > 0) {
      S.machProg = Math.max(0, S.machProg - dt * .5);
    }

    // صياد تلقائي
    if (upLvl('worker') > 0) {
      workerT += dt;
      const period = 4.2 / upLvl('worker');
      if (workerT >= period) {
        workerT = 0;
        if (S.raw < storageCap()) { S.raw++; Scene.addNum('+1', Scene.P.angler.x + 6, Scene.P.angler.y - 60, '#1d6fb8'); }
      }
    }

    // صبر الطابور
    for (const q of S.queue) {
      if (q.gone > 0) {
        q.gone -= dt;
        if (q.gone <= 0) { q.gone = 0; q.need = 1; q.pat = 1; q.eat = 0; }
        continue;
      }
      if (q.need > 0 && q.eat <= 0) {
        q.pat -= dt * (0.055 + S.level * 0.004);
        if (q.pat <= 0) {
          q.pat = 0; q.need = 0; q.gone = 2.2;
          Scene.addNum('مشي…', Scene.P.queue[S.queue.indexOf(q)].x, Scene.P.queue[S.queue.indexOf(q)].y - 96, '#b23a2a');
          Sfx.no();
        }
      }
    }

    S.lastSave += dt;
    if (S.lastSave > 4) { S.lastSave = 0; save(); }
  }

  /* ---------------- الواجهة ---------------- */
  function fmt(n) { return n >= 10000 ? Math.round(n / 100) / 10 + 'k' : String(Math.floor(n)); }

  function paint() {
    if (!el.coins) return;
    setNum(el.coins, fmt(S.coins));
    setNum(el.fillets, fmt(S.fillets));
    setNum(el.raw, fmt(S.raw));
    setNum(el.level, S.level);
    const xf = document.getElementById('xpfill');
    if (xf) xf.style.width = Math.min(100, (S.xp / (6 + S.level * 4)) * 100).toFixed(1) + '%';
    const tut = document.getElementById('tut');
    if (tut) {
      tut.classList.toggle('on', S.tut === 1);
    }
    for (const u of UP) {
      const c = cards[u.id]; if (!c) continue;
      const lv = upLvl(u.id), max = lv >= u.max, cost = costOf(u);
      const lock = S.level < (u.lv || 1);
      c.root.classList.toggle('locked', lock);
      c.root.classList.toggle('can', !lock && !max && S.coins >= cost);
      c.root.classList.toggle('off', max);
      c.price.textContent = lock ? 'مستوى ' + u.lv : (max ? 'مكتمل' : fmt(cost));
      c.price.classList.toggle('max', max);
      for (let i = 0; i < c.pips.length; i++) c.pips[i].classList.toggle('on', i < lv);
    }
  }
  function setNum(node, v) {
    if (node.textContent !== v) {
      node.textContent = v;
      const chip = node.parentElement;
      if (chip) { chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump'); }
    }
  }

  function renderCards() {
    const host = document.getElementById('cards');
    if (!host || host.dataset.done) return;
    host.dataset.done = '1';
    for (const u of UP) {
      const root = document.createElement('div');
      root.className = 'card';
      root.innerHTML = '<div class="top">' + ICONS[u.ic] + '</div>' +
        '<div class="nm">' + u.nm + '</div>' +
        '<div class="lv"></div>' +
        '<div class="price">0</div>';
      const lvHost = root.querySelector('.lv');
      const pips = [];
      for (let i = 0; i < u.max; i++) { const i2 = document.createElement('i'); lvHost.appendChild(i2); pips.push(i2); }
      const price = root.querySelector('.price');
      root.addEventListener('click', () => buy(u.id));
      host.appendChild(root);
      cards[u.id] = { root, pips, price };
    }
  }

  let toastT2 = 0;
  function toast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT2);
    toastT2 = setTimeout(() => t.classList.remove('show'), 1500);
  }

  /* ---------------- صوت ---------------- */
  const Sfx = {
    ctx: null,
    ac() {
      if (S.mute) return null;
      if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    beep(f, d, type, vol, slide) {
      const a = this.ac(); if (!a) return;
      const o = a.createOscillator(), g = a.createGain();
      o.type = type || 'sine'; o.frequency.value = f;
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, a.currentTime + d);
      g.gain.setValueAtTime(vol || .07, a.currentTime);
      g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d);
      o.connect(g); g.connect(a.destination);
      o.start(); o.stop(a.currentTime + d + .02);
    },
    pop() { this.beep(560, .1, 'sine', .08, 900); },
    gear() { this.beep(190, .1, 'square', .05, 260); },
    coin() { this.beep(880, .09, 'triangle', .07); setTimeout(() => this.beep(1280, .1, 'triangle', .05), 65); },
    no() { this.beep(160, .14, 'sawtooth', .04, 110); },
    level() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.beep(f, .16, 'triangle', .07), i * 90)); }
  };

  /* ---------------- تشغيل ---------------- */
  function init() {
    load();
    el = {
      coins: document.getElementById('coins'),
      fillets: document.getElementById('fillets'),
      raw: document.getElementById('raw'),
      level: document.getElementById('level')
    };
    renderCards();
    const m = document.getElementById('muteBtn');
    if (m) m.addEventListener('click', () => {
      S.mute = !S.mute; m.style.opacity = S.mute ? .45 : 1; save();
    });
    Scene.init();
    paint();
    let last = performance.now();
    (function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(.08, (now - last) / 1000); last = now;
      tick(dt);
      if (++tickT % 6 === 0) paint();
    })(last);
    setInterval(paint, 400);
  }

  return { init, state: S, tap, buy, fishValue, paint, save };
})();

window.addEventListener('DOMContentLoaded', () => Game.init());
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // السيرفس وركر الجديد هو اللي بيعيد تحميل الصفحة لما يمسك (بيشتغل حتى لو الصفحة القديمة شغالة)
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.update().catch(() => { });
      setInterval(() => reg.update().catch(() => { }), 30 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => { });
      });
    }).catch(() => { });
  });
}
