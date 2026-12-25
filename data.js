'use strict';
/* ======================= إعدادات اللعبة ======================= */
const SAVE_KEY = 'frosthold.save.v1';
const BUILD = '2026-12-25-1';

const RES = {
  meat:  { name: 'لحمة', ico: '🍖' },
  wood:  { name: 'خشب', ico: '🪵' },
  coal:  { name: 'فحم', ico: '⛏️' },
  iron:  { name: 'حديد', ico: '⛓️' }
};

/* المباني: unlock = مستوى الفرن المطلوب، slots = عدد الناجين لكل مستوى */
const B = {
  furnace: { name: 'الفرن', unlock: 0, max: 10, cost: { wood: 60, coal: 20, iron: 4 }, grow: 1.52, time: 24,
    desc: 'قلب المدينة. بيدفّيها، وكل مستوى بيفتح مباني ومستويات جديدة.' },
  shelter: { name: 'بيت الناجين', unlock: 1, max: 10, cost: { wood: 45, meat: 20 }, grow: 1.46, time: 16,
    desc: 'كل مستوى بيزوّد ناجى واحد يشتغل في المباني.' },
  hunter:  { name: 'حظيرة اللحمة', unlock: 1, max: 10, cost: { wood: 30, meat: 10 }, grow: 1.42, time: 14,
    desc: 'ناجين بيصطادوا لحمة للجنود والطعام.', prod: 'meat' },
  sawmill: { name: 'منشرة الخشب', unlock: 1, max: 10, cost: { wood: 35, meat: 12 }, grow: 1.42, time: 14,
    desc: 'ناجين بيقطعوا خشب للبناء.', prod: 'wood' },
  coalmine:{ name: 'منجم الفحم', unlock: 2, max: 10, cost: { wood: 70, meat: 30 }, grow: 1.46, time: 20,
    desc: 'فحم للفرن وللمصهر. من غيره المدينة هتتجمد.', prod: 'coal' },
  smelter: { name: 'مصهر الحديد', unlock: 3, max: 10, cost: { wood: 90, coal: 35, meat: 35 }, grow: 1.48, time: 26,
    desc: 'حديد للجنود وتطوير المباني.', prod: 'iron' },
  barracks:{ name: 'الثكنة', unlock: 2, max: 10, cost: { wood: 80, meat: 45 }, grow: 1.46, time: 22,
    desc: 'بتدرّب جنود يدافعوا عن المدينة في موجات الصقيع.' },
  infirmary:{ name: 'المستشفى', unlock: 3, max: 10, cost: { wood: 60, meat: 35, coal: 15 }, grow: 1.46, time: 22,
    desc: 'بيرجّع الجنود المصابين بعد كل معركة.' },
  tower:   { name: 'برج المراقبة', unlock: 4, max: 10, cost: { wood: 100, coal: 45, iron: 18 }, grow: 1.5, time: 28,
    desc: 'بيشوف العاصفة بدري، وبيضرب الوحوش من بعيد.' }
};

const RING = ['hunter', 'sawmill', 'shelter', 'coalmine', 'smelter', 'barracks', 'infirmary', 'tower'];

const TUNE = {
  prodPerMin: { meat: 9, wood: 11, coal: 6, iron: 4 },
  prodLevelBonus: 0.12,
  foodPerSurvivor: 0.25,          // لحمة/دقيقة لكل ناجى
  warmDrainBase: 0.30,            // دفء/ثانية عند فرن 1
  warmDrainPerLevel: 0.021,
  coalBurn: 15,
  warmPerBurn: 30,
  wallCost: { wood: 55, coal: 25, iron: 6 },
  wallGrow: 1.5,
  wallTime: 18,
  wallMax: 10,
  soldierCost: { meat: 16, wood: 5, iron: 7 },
  soldierTime: 7,
  soldierDef: 12,
  wallDef: 14,
  towerDef: 11,
  waveFirstDelay: 120,            // ثانية لأول موجة
  waveGap: 150,
  waveBase: 35,
  waveGrow: 1.335,
  winWave: 12,
  furnaceHp: 100,
  breachHp: 28
};

function soldierCap() { return 6 * Math.max(0, S.b.barracks); }
function shelterCap() { return 3 + 2 * S.b.shelter; }   // ناجين
function prodSlots(id) { return S.b[id] || 0; }

/* ======================= أدوات ======================= */
const AR = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
function ar(n) { return String(n).replace(/[0-9]/g, d => AR[+d]); }
function fmt(n) {
  n = Math.floor(n);
  if (n >= 1000000) return ar((n / 1000000).toFixed(1)) + 'م';
  if (n >= 10000) return ar(Math.round(n / 1000)) + 'ألف';
  return ar(n);
}
function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  const m = Math.floor(s / 60), ss = s % 60;
  return m > 0 ? ar(m) + ':' + (ss < 10 ? '٠' : '') + ar(ss) : ar(ss) + 'ث';
}
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function rand(a, b) { return a + Math.random() * (b - a); }
function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
}
