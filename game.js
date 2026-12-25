'use strict';
/* ======================= حالة اللعبة ======================= */
const Game = (() => {
  const KEY = 'frostyard.v2';
  const state = {
    raw: 2, fillets: 8, coins: 60, level: 1, served: 0,
    queue: [], machineOn: false, hint: true, mute: false, t: 0
  };
  let autoT = 0, saveT = 0;

  function freshQueue() {
    const q = [];
    for (let i = 0; i < 5; i++) q.push({ need: 1, eat: 0 });
    return q;
  }

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s) Object.assign(state, s);
    } catch (e) {}
    if (!state.queue || state.queue.length !== 5) state.queue = freshQueue();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ---------- أفعال ---------- */
  function tap(id) {
    if (id === 'lake') return catchFish();
    if (id === 'machine') return runMachine();
    if (id === 'pile') return runMachine();
    if (id && id[0] === 'q') return feed(+id.slice(1));
  }

  function catchFish() {
    const gain = 1 + (state.level >= 3 ? 1 : 0) + (state.level >= 6 ? 1 : 0);
    state.raw += gain;
    state.hint = false;
    Sfx.pop();
    toast('+ ' + gain + ' سمكة 🐟');
    paint();
  }

  function runMachine() {
    if (state.raw <= 0) { toast('روح اصطاد سمك من البحيرة'); Sfx.no(); return; }
    state.raw--;
    state.fillets++;
    state.machineOn = true;
    clearTimeout(runMachine._t);
    runMachine._t = setTimeout(() => { state.machineOn = false; paint(); }, 520);
    Sfx.chop();
    paint();
  }

  function feed(i) {
    const q = state.queue[i];
    if (!q) return;
    if (state.fillets <= 0) { toast('مفيش سمك جاهز، شغّل الماكينة'); Sfx.no(); return; }
    if (q.eat > 0) return;
    state.fillets--;
    const gain = 5 + state.level * 3;
    state.coins += gain;
    state.served++;
    q.eat = 1;
    Sfx.coin();
    toast('+ ' + gain + ' عملة 💰');
    setTimeout(() => { q.eat = 0; q.need = 1; paint(); }, 420);
    paint();
  }

  function upgrade() {
    const cost = upgradeCost();
    if (state.coins < cost) { toast('محتاج ' + (cost - state.coins) + ' عملة كمان'); Sfx.no(); return; }
    state.coins -= cost;
    state.level++;
    Sfx.coin();
    toast('الماكينة بقت مستوى ' + state.level + ' 🚀');
    paint();
  }
  function upgradeCost() { return Math.round(40 * Math.pow(1.55, state.level - 1)); }

  /* ---------- الحلقة ---------- */
  function tick(dt) {
    state.t += dt;
    // صيد تلقائي كل ما المستوى يعلى
    if (state.level >= 2) {
      autoT += dt;
      const period = Math.max(2.2, 6 - state.level * 0.5);
      if (autoT >= period) { autoT = 0; state.raw++; paint(); }
    }
    saveT += dt;
    if (saveT > 3) { saveT = 0; save(); }
  }

  /* ---------- واجهة ---------- */
  let el = {};
  function paint() {
    if (!el.coins) return;
    el.coins.textContent = fmt(state.coins);
    el.fish.textContent = fmt(state.fillets);
    el.raw.textContent = fmt(state.raw);
    el.level.textContent = state.level;
    const cost = upgradeCost();
    el.upBtn.textContent = state.coins >= cost ? 'طوّر الماكينة · ' + fmt(cost) : 'طوّر الماكينة · ' + fmt(cost);
    el.upBtn.classList.toggle('can', state.coins >= cost);
    el.rawWrap.classList.toggle('empty', state.raw <= 0);
  }
  function fmt(n) { return n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n); }

  let toastT = 0;
  function toast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), 1500);
  }

  /* ---------- صوت ---------- */
  const Sfx = {
    ctx: null,
    on() { return !state.mute; },
    ac() {
      if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    beep(f, d, type, vol) {
      if (!this.on()) return;
      const a = this.ac(); if (!a) return;
      const o = a.createOscillator(), g = a.createGain();
      o.type = type || 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(vol || .08, a.currentTime);
      g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d);
      o.connect(g); g.connect(a.destination);
      o.start(); o.stop(a.currentTime + d);
    },
    pop() { this.beep(520, .12, 'sine', .09); setTimeout(() => this.beep(780, .1, 'sine', .07), 60); },
    chop() { this.beep(180, .12, 'square', .06); },
    coin() { this.beep(880, .1, 'triangle', .08); setTimeout(() => this.beep(1320, .12, 'triangle', .06), 70); },
    no() { this.beep(150, .16, 'sawtooth', .05); }
  };

  function init() {
    load();
    el = {
      coins: document.getElementById('coins'),
      fish: document.getElementById('fish'),
      raw: document.getElementById('raw'),
      level: document.getElementById('level'),
      upBtn: document.getElementById('upBtn'),
      rawWrap: document.getElementById('rawWrap')
    };
    document.getElementById('upBtn').addEventListener('click', upgrade);
    const m = document.getElementById('muteBtn');
    if (m) m.addEventListener('click', () => {
      state.mute = !state.mute; m.textContent = state.mute ? '🔇' : '🔊'; save();
    });
    Scene.init();
    paint();
    let last = performance.now();
    (function loop(now) {
      requestAnimationFrame(loop);
      const dt = Math.min(.1, (now - last) / 1000); last = now;
      tick(dt);
      paint();
    })(last);
    setInterval(paint, 500);
  }

  return { init, state, tap, upgrade, toast, paint, save, upgradeCost };
})();

window.addEventListener('DOMContentLoaded', () => Game.init());
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
