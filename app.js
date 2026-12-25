'use strict';
/* ======================= الحالة ======================= */
let S;

function freshState() {
  const now = Date.now();
  return {
    v: 1,
    res: { meat: 150, wood: 200, coal: 60, iron: 30 },
    b: { furnace: 1, shelter: 1, hunter: 1, sawmill: 1, coalmine: 0, smelter: 0, barracks: 0, infirmary: 0, tower: 0 },
    wall: 2,
    jobs: { hunter: 2, sawmill: 2, coalmine: 0, smelter: 0 },
    soldiers: 3,
    trainQ: 0, trainEnd: 0,
    queue: {},
    warmth: 100,
    hp: TUNE.furnaceHp,
    wave: 1,
    waveAt: now + TUNE.waveFirstDelay * 1000,
    seen: now, started: now,
    hero: false,
    won: false, over: false,
    muted: false,
    battles: 0
  };
}

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshState();
    const s = JSON.parse(raw);
    const d = freshState();
    const st = Object.assign(d, s);
    st.res = Object.assign(d.res, s.res || {});
    st.b = Object.assign(d.b, s.b || {});
    st.jobs = Object.assign(d.jobs, s.jobs || {});
    st.queue = s.queue || {};
    return st;
  } catch (e) { return freshState(); }
}

let saveTimer = 0;
function save(force) {
  const now = Date.now();
  if (!force && now - saveTimer < 4000) return;
  saveTimer = now;
  S.seen = now;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
}

/* ======================= الأرقام ======================= */
function pop() { return shelterCap(); }
function assigned() {
  return Object.values(S.jobs).reduce((a, b) => a + b, 0);
}
function freeWorkers() { return Math.max(0, pop() - assigned()); }

function warmthMult() {
  const w = S.warmth;
  if (w >= 70) return 1.15;
  if (w >= 40) return 1;
  if (w >= 20) return 0.7;
  if (w > 0) return 0.4;
  return 0;
}
function starving() { return S.res.meat <= 0; }

function prodRate(res) {
  let r = 0;
  for (const id in B) {
    if (B[id].prod !== res) continue;
    const lv = S.b[id] || 0;
    if (!lv) continue;
    r += (S.jobs[id] || 0) * TUNE.prodPerMin[res] * (1 + TUNE.prodLevelBonus * (lv - 1));
  }
  r = r / 60 * warmthMult();
  if (starving()) r *= 0.5;
  return r;
}
function rateOf(res) {
  if (res === 'meat') return prodRate('meat') - pop() * TUNE.foodPerSurvivor / 60;
  return prodRate(res);
}
function defenseParts() {
  const warmthDef = S.warmth >= 50 ? 1 : 0.75;
  const sold = S.soldiers * TUNE.soldierDef * (1 + 0.1 * Math.max(0, S.b.barracks - 1)) * warmthDef;
  const wall = S.wall * TUNE.wallDef;
  const tower = (S.b.tower || 0) * TUNE.towerDef;
  const hero = S.hero ? 1.12 : 1;
  return { sold, wall, tower, hero, total: Math.round((sold + wall + tower) * hero) };
}
function attackOf(wave) {
  const w = wave - 1;
  return Math.round(TUNE.waveBase * Math.pow(TUNE.waveGrow, w) * (1 + (Math.random() - 0.5) * 0.08));
}
function costFor(id, lv) {
  const c = B[id].cost, g = Math.pow(B[id].grow, lv);
  const out = {};
  for (const k in c) out[k] = Math.ceil(c[k] * g);
  return out;
}
function timeFor(id, lv) {
  return Math.round(B[id].time * Math.pow(B[id].grow, lv * 0.85));
}
function wallCost() {
  const g = Math.pow(TUNE.wallGrow, Math.max(0, S.wall - 1));
  const o = {};
  for (const k in TUNE.wallCost) o[k] = Math.ceil(TUNE.wallCost[k] * g);
  return o;
}
function canAfford(cost) {
  for (const k in cost) if ((S.res[k] || 0) < cost[k]) return false;
  return true;
}
function pay(cost) {
  for (const k in cost) S.res[k] = Math.max(0, (S.res[k] || 0) - cost[k]);
}
function resLine(cost) {
  return Object.keys(cost).map(k =>
    `<span class="cost ${(S.res[k] || 0) < cost[k] ? 'no' : ''}">${RES[k].ico} ${fmt(cost[k])}</span>`
  ).join('');
}

/* ======================= أصوات ======================= */
let AC = null;
function ac() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(freq, dur, type, vol, slideTo) {
  if (S.muted) return;
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine';
  o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.value = vol == null ? 0.08 : vol;
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination);
  o.start(); o.stop(c.currentTime + dur + 0.02);
}
function sfx(kind) {
  if (S.muted) return;
  if (kind === 'tap') tone(520, 0.07, 'triangle', 0.05, 380);
  else if (kind === 'build') { tone(440, 0.12, 'triangle', 0.06); setTimeout(() => tone(660, 0.18, 'triangle', 0.06), 90); }
  else if (kind === 'done') { tone(523, 0.12, 'sine', 0.07); setTimeout(() => tone(784, 0.2, 'sine', 0.07), 100); setTimeout(() => tone(1046, 0.25, 'sine', 0.05), 200); }
  else if (kind === 'warn') { tone(180, 0.35, 'sawtooth', 0.06, 110); }
  else if (kind === 'fire') { tone(140, 0.3, 'sawtooth', 0.05, 90); setTimeout(() => tone(220, 0.2, 'triangle', 0.04), 80); }
  else if (kind === 'bad') { tone(220, 0.3, 'square', 0.05, 110); }
}

/* ======================= واجهة: العناصر ======================= */
const $ = id => document.getElementById(id);

function buildResRow() {
  const row = $('resRow');
  row.innerHTML = '';
  for (const k of ['meat', 'wood', 'coal', 'iron']) {
    const d = el('div', 'res');
    d.id = 'res-' + k;
    d.innerHTML = `<div class="res-h"><i class="ric">${RES[k].ico}</i><span>${RES[k].name}</span></div>
      <div class="res-b"><b class="res-v" id="v-${k}">٠</b><em class="res-r" id="r-${k}"></em></div>`;
    row.appendChild(d);
  }
}

const POS = [];
function buildRing() {
  const ring = $('ring');
  ring.innerHTML = '';
  RING.forEach((id, i) => {
    const ang = (-90 + i * 45) * Math.PI / 180;
    const x = 50 + 34 * Math.cos(ang);
    const y = 46 + 30 * Math.sin(ang);
    const t = el('button', 'b-tile');
    t.id = 'tile-' + id;
    t.style.left = x + '%';
    t.style.top = y + '%';
    t.style.setProperty('--s', (0.93 + (y - 24) * 0.0028).toFixed(3));
    t.style.zIndex = Math.round(y);
    t.innerHTML = `<div class="b-art">${iconOf(id)}<span class="b-lv" id="lv-${id}">١</span><div class="b-prog" id="pr-${id}" style="display:none"><i></i></div></div>
      <div class="b-name">${B[id].name}</div>`;
    t.onclick = () => { sfx('tap'); openBuilding(id); };
    ring.appendChild(t);
    POS.push(t);
  });
}

function buildFurnace() {
  const f = $('furnaceTile');
  f.innerHTML = `<div class="fx-glow"></div>
    <div class="fx-embers"><i></i><i></i><i></i><i></i><i></i></div>
    <div class="fx-body">${ART.furnace()}<div class="fx-badge" id="fxBadge">١</div></div>
    <div class="fx-meta"><b>الفرن</b><small id="fxLv">مستوى ١</small></div>
    <div class="fx-prog" id="fxProg" style="display:none"><i></i></div>`;
  f.onclick = () => { sfx('tap'); openBuilding('furnace'); };
}

/* ======================= رسم الحالة ======================= */
let lastRes = {};
function render() {
  const now = Date.now();
  for (const k of ['meat', 'wood', 'coal', 'iron']) {
    const v = $('v-' + k); if (!v) continue;
    const val = Math.floor(S.res[k]);
    v.textContent = fmt(val);
    $('res-' + k).classList.toggle('low', val < 40);
    const r = rateOf(k) * 60;
    const rr = $('r-' + k);
    rr.innerHTML = IC.up + ' ' + ar(Math.abs(r) < 10 ? Math.abs(r).toFixed(1) : Math.round(Math.abs(r)));
    rr.style.color = r < 0 ? '#ff9b9b' : '';
    rr.style.transform = r < 0 ? 'rotate(180deg)' : '';
    rr.style.display = 'flex'; rr.style.alignItems = 'center'; rr.style.gap = '3px';
  }

  const wf = $('warmFill');
  wf.style.width = (100 - clamp(S.warmth, 0, 100)) + '%';
  $('warmTxt').textContent = ar(Math.round(S.warmth)) + '٪';
  $('warmMeter').classList.toggle('cold', S.warmth < 25);

  const left = Math.max(0, (S.waveAt - now) / 1000);
  $('waveNum').textContent = 'الموجة ' + ar(S.wave);
  $('waveTime').textContent = fmtTime(left);
  $('waveChip').classList.toggle('soon', left < 12);

  $('seasonLine').textContent = 'اليوم ' + ar(1 + Math.floor((now - S.started) / 600000)) + ' · الفرن مستوى ' + ar(S.b.furnace);
  $('wallLv').textContent = ar(S.wall);
  const dp = defenseParts();
  const atk = Math.round(attackOf(S.wave));
  $('wcAtk').textContent = ar(atk);
  $('wcDef').textContent = ar(dp.total);
  const pct = clamp(dp.total / Math.max(1, atk) * 50, 6, 100);
  $('wcBar').style.width = pct + '%';
  $('wcBar').style.background = dp.total >= atk ? 'linear-gradient(90deg,#5be08a,#37d6c6)' : 'linear-gradient(90deg,#ff8a3d,#ff6b6b)';
  $('fxBadge').textContent = ar(S.b.furnace);
  $('fxLv').textContent = 'مستوى ' + ar(S.b.furnace);

  // الفرن قيد التطوير
  const fq = S.queue.furnace;
  const fp = $('fxProg');
  if (fq) {
    const total = fq.endsAt - fq.startedAt;
    const p = clamp((now - fq.startedAt) / total, 0, 1);
    fp.style.display = 'block';
    fp.firstElementChild.style.width = (p * 100) + '%';
  } else fp.style.display = 'none';

  RING.forEach(id => {
    const t = $('tile-' + id); if (!t) return;
    const lv = S.b[id] || 0;
    const unlock = B[id].unlock;
    const locked = S.b.furnace < unlock;
    t.classList.toggle('locked', locked);
    $('lv-' + id).textContent = ar(lv);
    $('lv-' + id).style.opacity = lv ? 1 : 0.35;
    const q = S.queue[id];
    const pr = $('pr-' + id);
    if (q) {
      const p = clamp((now - q.startedAt) / (q.endsAt - q.startedAt), 0, 1);
      pr.style.display = 'block';
      pr.firstElementChild.style.width = (p * 100) + '%';
      t.classList.add('busy');
      t.classList.remove('ready');
    } else {
      pr.style.display = 'none';
      t.classList.remove('busy');
      t.classList.toggle('ready', lv > 0 && canAfford(costFor(id, lv)) && lv < S.b.furnace && lv < B[id].max);
    }
    const old = t.querySelector('.b-lock');
    if (locked && !old) t.querySelector('.b-art').insertAdjacentHTML('beforeend', '<div class="b-lock">' + IC.lock + '</div>');
    if (!locked && old) old.remove();
  });

  const canWarm = S.res.coal >= TUNE.coalBurn;
  $('btnWarm').classList.toggle('off', !canWarm);
  $('armyTxt').textContent = S.b.barracks
    ? ar(S.soldiers) + ' من ' + ar(soldierCap()) + (S.trainQ ? ' · بيتدرّب ' + ar(S.trainQ) : '')
    : 'ابني الثكنة';
  $('peopleTxt').textContent = ar(assigned()) + ' من ' + ar(pop());
  $('btnArmy').classList.toggle('off', !S.b.barracks);

  // تلميح الخطوة الجاية
  $('hintLine').textContent = nextHint();
}

function nextHint() {
  if (!S.b.coalmine) return 'افتح منجم الفحم — الفرن محتاج فحم';
  if (S.b.furnace < 2) return 'طوّر الفرن لمستوى ٢';
  if (!S.b.barracks) return 'ابني الثكنة — الموجات جاية';
  if (S.warmth < 35) return 'الدفء قل — ولّع الفرن';
  if (S.soldiers < Math.min(soldierCap(), 6)) return 'درّب جنود في الثكنة';
  if (S.b.furnace < 3) return 'طوّر الفرن لمستوى ٣';
  if (!S.b.smelter) return 'ابني مصهر الحديد';
  if (freeWorkers() > 0) return 'في ' + ar(freeWorkers()) + ' ناجى من غير شغل';
  if (S.wall < S.b.furnace + 1) return 'قوّي السور';
  return 'طوّر المباني قبل الموجة الجاية';
}

/* ======================= التيك ======================= */
let lastTick = Date.now();
function tick() {
  const now = Date.now();
  let dt = (now - lastTick) / 1000;
  lastTick = now;
  if (dt < 0) dt = 0;
  if (dt > 2) dt = 2;

  // إنتاج
  for (const k of ['meat', 'wood', 'coal', 'iron']) {
    S.res[k] = Math.max(0, (S.res[k] || 0) + rateOf(k) * dt);
  }
  // دفء
  const drain = Math.max(0.06, TUNE.warmDrainBase - TUNE.warmDrainPerLevel * (S.b.furnace - 1)) * (starving() ? 1.6 : 1);
  S.warmth = clamp(S.warmth - drain * dt, 0, 100);
  if (S.warmth <= 0) S.hp = Math.max(0, S.hp - 0.4 * dt);

  // تطويرات
  for (const id in S.queue) {
    const q = S.queue[id];
    if (now >= q.endsAt) {
      delete S.queue[id];
      S.b[id] = q.to;
      if (id === 'shelter') { /* السعة زادت */ }
      sfx('done');
      toast('خلص: ' + B[id].name + ' مستوى ' + ar(q.to), 'good');
      if (id === 'furnace') {
        const unlocked = RING.filter(x => B[x].unlock === q.to && !S.b[x]);
        if (unlocked.length) toast('الفرن فتح: ' + unlocked.map(x => B[x].name).join('، '), 'good');
      }
      render(); save(true);
    }
  }

  // تدريب
  if (S.trainQ > 0) {
    if (!S.trainEnd) S.trainEnd = now + TUNE.soldierTime * 1000;
    if (now >= S.trainEnd) {
      S.soldiers = Math.min(soldierCap(), S.soldiers + 1);
      S.trainQ--;
      S.trainEnd = S.trainQ > 0 ? now + TUNE.soldierTime * 1000 : 0;
      if (!S.trainQ) { toast('الجندي جاهز في الثكنة', 'good'); sfx('done'); }
      render();
    }
  }

  // الموجة
  const left = (S.waveAt - now) / 1000;
  if (!S.over && !battleActive && left < 10 && left > 0 && !S.warned) {
    S.warned = true;
    toast('الموجة ' + ar(S.wave) + ' جاية بعد ' + ar(Math.round(left)) + ' ثانية', 'bad');
    sfx('warn');
  }
  if (!S.over && !battleActive && now >= S.waveAt) {
    startWave();
  }

  if (S.hp <= 0 && !S.over) gameOver();
  save();
}

/* ======================= أفعال ======================= */
function burnCoal() {
  if (S.res.coal < TUNE.coalBurn) { toast('مش فيه فحم كفاية', 'bad'); sfx('bad'); return; }
  if (S.warmth >= 99) { toast('الدفء كامل أصلاً'); return; }
  S.res.coal -= TUNE.coalBurn;
  S.warmth = clamp(S.warmth + TUNE.warmPerBurn, 0, 100);
  sfx('fire');
  toast('الفرن ولّع +' + ar(TUNE.warmPerBurn) + ' دفء', 'good');
  render(); save(true);
}

function upgrade(id) {
  const lv = S.b[id] || 0;
  if (S.queue[id]) { toast('بيتطور بالفعل'); return; }
  if (lv >= B[id].max) { toast('وصل أقصى مستوى'); return; }
  if (id !== 'furnace' && S.b.furnace < B[id].unlock) { toast('محتاج الفرن مستوى ' + ar(B[id].unlock), 'bad'); return; }
  if (id !== 'furnace' && lv >= S.b.furnace) { toast('طوّر الفرن الأول', 'bad'); return; }
  const cost = costFor(id, lv);
  if (!canAfford(cost)) { toast('الموارد مش كفاية', 'bad'); sfx('bad'); return; }
  pay(cost);
  const t = timeFor(id, lv);
  S.queue[id] = { to: lv + 1, startedAt: Date.now(), endsAt: Date.now() + t * 1000 };
  sfx('build');
  toast(B[id].name + ' بيتبني · ' + fmtTime(t));
  closeSheet(); render(); save(true);
}

function upgradeWall() {
  if (S.wall >= TUNE.wallMax) { toast('السور وصل أقصى مستوى'); return; }
  if (S.wall >= S.b.furnace + 1) { toast('طوّر الفرن الأول', 'bad'); return; }
  if (S.queue.wall) { toast('السور بيتطور بالفعل'); return; }
  const cost = wallCost();
  if (!canAfford(cost)) { toast('الموارد مش كفاية', 'bad'); sfx('bad'); return; }
  pay(cost);
  S.queue.wall = { to: S.wall + 1, startedAt: Date.now(), endsAt: Date.now() + TUNE.wallTime * 1000 };
  sfx('build'); closeSheet(); render(); save(true);
}

function trainSoldier() {
  if (!S.b.barracks) { toast('ابني الثكنة الأول', 'bad'); return; }
  if (S.soldiers + S.trainQ >= soldierCap()) { toast('الثكنة مليانة — طوّرها', 'bad'); return; }
  if (!canAfford(TUNE.soldierCost)) { toast('محتاج ' + Object.keys(TUNE.soldierCost).map(k => RES[k].name).join(' و'), 'bad'); sfx('bad'); return; }
  pay(TUNE.soldierCost);
  S.trainQ++;
  if (!S.trainEnd) S.trainEnd = Date.now() + TUNE.soldierTime * 1000;
  sfx('tap');
  toast('جندى جديد في التدريب');
  render(); save(true);
}

function assign(id, delta) {
  const lv = S.b[id] || 0;
  if (!lv) return;
  const cur = S.jobs[id] || 0;
  const next = cur + delta;
  if (next < 0) return;
  if (next > lv) { toast('المبنى بيشيل ' + ar(lv) + ' ناجين بس — طوّره'); return; }
  if (delta > 0 && freeWorkers() <= 0) { toast('مفيش ناجين فاضيين — طوّر بيت الناجين', 'bad'); return; }
  S.jobs[id] = next;
  sfx('tap'); render(); save(true);
  if (sheetOpen === 'people' || sheetOpen === id) openPeople();
}

function autoAssign() {
  let free = freeWorkers();
  const order = ['hunter', 'sawmill', 'coalmine', 'smelter'];
  for (const id of order) {
    const lv = S.b[id] || 0;
    if (!lv) continue;
    while (free > 0 && (S.jobs[id] || 0) < lv) { S.jobs[id] = (S.jobs[id] || 0) + 1; free--; }
  }
  sfx('tap'); render(); save(true); openPeople();
}

/* ======================= الموجات ======================= */
let battleActive = false;
let pendingWave = null;

function startWave() {
  const atk = attackOf(S.wave);
  const def = defenseParts().total;
  pendingWave = { wave: S.wave, atk, def };
  battleActive = true;
  save(true);
  runBattle(pendingWave, (result) => {
    battleActive = false;
    resolveWave(result);
  });
}

function resolveWave(r) {
  const { wave, atk, def, win, killed } = r;
  const parts = defenseParts();
  let msg = '';
  if (win) {
    const ratio = atk / Math.max(1, def);
    let losses = Math.floor(S.soldiers * Math.min(0.45, ratio * 0.3));
    const heal = 1 / (1 + 0.12 * (S.b.infirmary || 0));
    losses = Math.floor(losses * heal);
    S.soldiers = Math.max(0, S.soldiers - losses);
    S.res.meat = Math.max(0, S.res.meat - 8 - wave * 2);
    S.warmth = clamp(S.warmth - 6, 0, 100);
    S.battles++;
    msg = losses ? 'خسّرت ' + ar(losses) + ' جنود' : 'من غير خساير';
    toast('صدّيت الموجة ' + ar(wave) + ' — ' + msg, 'good');
  } else {
    const lost = Math.floor(S.soldiers * 0.45);
    S.soldiers = Math.max(0, S.soldiers - lost);
    for (const k in S.res) S.res[k] = Math.max(0, Math.floor(S.res[k] * 0.78));
    S.wall = Math.max(0, S.wall - 1);
    S.warmth = clamp(S.warmth - 18, 0, 100);
    S.hp = Math.max(0, S.hp - TUNE.breachHp);
    msg = 'خسّرت ' + ar(lost) + ' جنود والسور نزل مستوى';
    toast('السور اتكسر! ' + msg, 'bad');
    sfx('bad');
  }
  S.wave++;
  S.warned = false;
  S.waveAt = Date.now() + TUNE.waveGap * 1000;
  if (S.wave >= 3 && !S.hero) { S.hero = true; toast('وصل القائد سيف — دفاع +١٢٪', 'good'); }
  if (S.hp <= 0) { gameOver(); }
  else if (win && wave >= TUNE.winWave && !S.won) { S.won = true; showVictory(); }
  render(); save(true);
}

function gameOver() {
  S.over = true;
  save(true);
  showDefeat();
}

/* ======================= إشعارات ======================= */
function toast(text, kind) {
  const box = $('toasts');
  const t = el('div', 'toast ' + (kind || ''), text);
  box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 2400);
  while (box.children.length > 3) box.firstChild.remove();
}

/* ======================= بدء ======================= */
let snowCtx, snowFlakes = [], snowW, snowH, snowDpr;

function initSnow() {
  const c = $('snow');
  snowCtx = c.getContext('2d');
  const resize = () => {
    snowDpr = Math.min(2, window.devicePixelRatio || 1);
    snowW = c.clientWidth; snowH = c.clientHeight;
    c.width = snowW * snowDpr; c.height = snowH * snowDpr;
    snowCtx.setTransform(snowDpr, 0, 0, snowDpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);
  snowFlakes = [];
  const n = Math.round(clamp(snowW / 6, 40, 70));
  for (let i = 0; i < n; i++) {
    snowFlakes.push({
      x: Math.random() * snowW, y: Math.random() * snowH,
      r: rand(0.7, 2.3), s: rand(8, 26), d: rand(-9, 9), a: rand(0.25, 0.8), ph: Math.random() * 6.28
    });
  }
  let t0 = performance.now();
  function frame(t) {
    const dt = Math.min(0.05, (t - t0) / 1000); t0 = t;
    snowCtx.clearRect(0, 0, snowW, snowH);
    for (const f of snowFlakes) {
      f.y += f.s * dt; f.x += (f.d + Math.sin((t / 1000) + f.ph) * 6) * dt;
      if (f.y > snowH + 4) { f.y = -4; f.x = Math.random() * snowW; }
      if (f.x < -4) f.x = snowW + 4; if (f.x > snowW + 4) f.x = -4;
      snowCtx.globalAlpha = f.a;
      snowCtx.fillStyle = '#dff2ff';
      snowCtx.beginPath(); snowCtx.arc(f.x, f.y, f.r, 0, 6.2832); snowCtx.fill();
    }
    snowCtx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function offlineGains() {
  const now = Date.now();
  const away = (now - (S.seen || now)) / 1000;
  if (away < 60) return;
  const capped = Math.min(away, 3 * 3600);
  let gained = 0;
  for (const k of ['meat', 'wood', 'coal', 'iron']) {
    const add = Math.max(0, rateOf(k)) * capped;
    S.res[k] += add; gained += add;
  }
  S.warmth = clamp(S.warmth - 0.1 * Math.min(capped, 1200), 0, 100);
  S.waveAt = Math.max(S.waveAt, now + 20000);
  if (gained > 5) toast('وانت غايب الناجين جمعوا موارد', 'good');
}

function boot() {
  S = load();
  if (location.hash.indexOf('noanim') >= 0) {
    const st = document.createElement('style');
    st.textContent = '*{animation:none!important;transition:none!important}';
    document.head.appendChild(st);
  }
  buildResRow(); buildRing(); buildFurnace();
  $('btnWarm').onclick = () => { sfx('tap'); burnCoal(); };
  $('btnArmy').onclick = () => { sfx('tap'); openArmy(); };
  $('btnPeople').onclick = () => { sfx('tap'); openPeople(); };
  $('wallBadge').onclick = () => { sfx('tap'); openWall(); };
  $('btnHelp').onclick = () => { sfx('tap'); openHelp(); };
  $('btnSound').onclick = () => {
    S.muted = !S.muted; save(true);
    $('btnSound').textContent = S.muted ? '🔇' : '🔊';
  $('wvIco').innerHTML = IC.snow; $('wallIco').innerHTML = IC.wall;
  $('icoFire').innerHTML = IC.fire; $('icoSword').innerHTML = IC.sword; $('icoPeople').innerHTML = IC.people;
    if (!S.muted) sfx('tap');
  };
  $('btnSound').textContent = S.muted ? '🔇' : '🔊';
  $('wvIco').innerHTML = IC.snow; $('wallIco').innerHTML = IC.wall;
  $('icoFire').innerHTML = IC.fire; $('icoSword').innerHTML = IC.sword; $('icoPeople').innerHTML = IC.people;
  $('sheetBack').onclick = closeSheet;

  offlineGains();
  initSnow();
  render();
  setInterval(() => { tick(); render(); }, 500);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); else lastTick = Date.now(); });
  window.addEventListener('beforeunload', () => save(true));

  if (location.hash.indexOf('nofirst') < 0 && (!S.seen || Date.now() - S.started < 3000)) setTimeout(() => openHelp(true), 500);
  if (location.hash.indexOf('demo') >= 0) demoState();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

function demoState() {
  S.b = { furnace: 4, shelter: 3, hunter: 3, sawmill: 3, coalmine: 2, smelter: 1, barracks: 2, infirmary: 1, tower: 0 };
  S.jobs = { hunter: 3, sawmill: 2, coalmine: 2, smelter: 1 };
  S.wall = 4; S.soldiers = 9; S.warmth = 72; S.wave = 4; S.hp = 92;
  S.res = { meat: 340, wood: 520, coal: 210, iron: 96 };
  S.waveAt = Date.now() + 74000;
  render();
  if (location.hash.indexOf('sheet') >= 0) setTimeout(() => openBuilding('furnace'), 300);
  if (location.hash.indexOf('sheet2') >= 0) setTimeout(() => openArmy(), 300);
  if (location.hash.indexOf('battle') >= 0) setTimeout(() => startWave(), 400);
}

window.addEventListener('error', (e) => {
  const box = document.createElement('div');
  box.id = 'errbox';
  box.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:999;background:#300;color:#fff;font-size:10px;padding:4px;white-space:pre-wrap';
  box.textContent = 'ERR: ' + (e.message || '') + ' @' + (e.filename || '') + ':' + (e.lineno || '');
  document.body.appendChild(box);
});

document.addEventListener('DOMContentLoaded', boot);
