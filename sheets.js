'use strict';
/* ======================= الشيتات ======================= */
let sheetOpen = null;

function openSheet(html, id) {
  sheetOpen = id || true;
  const s = $('sheet');
  s.innerHTML = '<div class="sheet-grab"></div>' + html;
  $('sheetWrap').classList.add('open');
  $('sheetWrap').setAttribute('aria-hidden', 'false');
  s.scrollTop = 0;
}
function closeSheet() {
  sheetOpen = null;
  $('sheetWrap').classList.remove('open');
  $('sheetWrap').setAttribute('aria-hidden', 'true');
}

function head(id, title, sub, lvTxt) {
  return `<div class="sh-head">
    <div class="sh-ico">${iconOf(id)}</div>
    <div class="sh-title">
      <h2>${title}${lvTxt ? `<span class="lvl">${lvTxt}</span>` : ''}</h2>
      <p>${sub}</p>
    </div>
    <button class="sh-close" onclick="closeSheet()">✕</button>
  </div>`;
}

/* ---------- مبنى ---------- */
function openBuilding(id) {
  const cfg = B[id];
  const lv = S.b[id] || 0;
  const locked = id !== 'furnace' && S.b.furnace < cfg.unlock;
  const q = S.queue[id];
  const maxed = lv >= cfg.max;
  const atCap = id !== 'furnace' && lv >= S.b.furnace && lv > 0;
  const cost = costFor(id, lv);
  const t = timeFor(id, lv);

  let body = '';
  if (locked) {
    body = `<div class="row"><span class="k">مقفول</span><span class="v">يفتح عند الفرن مستوى ${ar(cfg.unlock)}</span></div>`;
  } else if (q) {
    const p = clamp((Date.now() - q.startedAt) / (q.endsAt - q.startedAt), 0, 1);
    body = `<div class="row"><span class="k">بيتبني للمستوى ${ar(q.to)}</span><span class="v">${fmtTime((q.endsAt - Date.now()) / 1000)}</span></div>
      <div class="progress-line"><i style="width:${(p * 100).toFixed(1)}%"></i></div>`;
  } else if (maxed) {
    body = `<div class="row"><span class="k">الحالة</span><span class="v">أقصى مستوى ✓</span></div>`;
  } else {
    body = `<div class="row"><span class="k">المستوى الجاي</span><span class="v">${ar(lv)} ← ${ar(lv + 1)}</span></div>
      <div class="row"><span class="k">التكلفة</span><span class="v"><span class="costs">${resLine(cost)}</span></span></div>
      <div class="row"><span class="k">الوقت</span><span class="v">${fmtTime(t)}</span></div>`;
    if (atCap) body += `<div class="note">لازم تطوّر الفرن الأول عشان تفتح المستوى ${ar(lv + 1)}.</div>`;
    if (cfg.prod) {
      const r = (S.jobs[id] || 0) * TUNE.prodPerMin[cfg.prod] * (1 + TUNE.prodLevelBonus * (Math.max(1, lv) - 1));
      body += `<div class="row"><span class="k">الإنتاج الحالي</span><span class="v">${RES[cfg.prod].ico} ${ar(Math.round(r * warmthMult()))}/د</span></div>`;
    }
  }

  if (cfg.prod && !locked) {
    const slots = lv;
    body += `<div class="row">
      <span class="k">ناجين شغالين</span>
      <span class="stepper">
        <button onclick="assign('${id}',-1)">−</button>
        <b>${ar(S.jobs[id] || 0)} من ${ar(slots)}</b>
        <button onclick="assign('${id}',1)">+</button>
      </span>
    </div>
    <div class="note">كل ناجى بيجيب ${ar(TUNE.prodPerMin[cfg.prod])} ${RES[cfg.prod].name} في الدقيقة، وبيتضاعف بسرعة الدفء.</div>`;
  }
  if (id === 'barracks') {
    body += `<div class="row"><span class="k">الجنود</span><span class="v">${ar(S.soldiers)} من ${ar(soldierCap())}</span></div>
      <div class="row"><span class="k">تكلفة الجندي</span><span class="v"><span class="costs">${resLine(TUNE.soldierCost)}</span></span></div>`;
    if (S.trainQ) body += `<div class="row"><span class="k">في التدريب</span><span class="v">${ar(S.trainQ)} · ${fmtTime((S.trainEnd - Date.now()) / 1000)}</span></div>`;
    body += `<button class="btn gold" onclick="trainSoldier();openBuilding('barracks')" ${(!canAfford(TUNE.soldierCost) || S.soldiers + S.trainQ >= soldierCap()) ? 'disabled' : ''}>درّب جندى</button>`;
  }
  if (id === 'furnace') {
    const nextUnlock = RING.filter(x => B[x].unlock === S.b.furnace + 1);
    if (nextUnlock.length) body += `<div class="note">الفرن الجاي بيفتح: ${nextUnlock.map(x => B[x].name).join('، ')}</div>`;
    body += `<div class="row"><span class="k">دفء المدينة</span><span class="v">${ar(Math.round(S.warmth))}٪</span></div>
      <div class="row"><span class="k">صحة المدينة</span><span class="v">${ar(Math.round(S.hp))} من ${ar(TUNE.furnaceHp)}</span></div>`;
  }

  let btn = '';
  if (!locked && !q && !maxed) {
    btn = `<button class="btn" onclick="upgrade('${id}')" ${(!canAfford(cost) || atCap) ? 'disabled' : ''}>${lv ? 'طوّر' : 'ابني'} · ${fmtTime(t)}</button>`;
  }
  if (id === 'furnace' && !q) {
    btn = `<button class="btn gold" onclick="burnCoal();openBuilding('furnace')" ${S.res.coal < TUNE.coalBurn ? 'disabled' : ''}>🔥 ولّع الفرن (${ar(TUNE.coalBurn)} فحم)</button>` + btn;
  }

  openSheet(head(id, cfg.name, cfg.desc, lv ? 'مستوى ' + ar(lv) : 'مقفول') +
    `<div class="sh-body">${body}${btn}</div>`, id);
}

/* ---------- السور ---------- */
function openWall() {
  const cost = wallCost();
  const q = S.queue.wall;
  const maxed = S.wall >= TUNE.wallMax;
  let body = `<div class="row"><span class="k">مستوى السور</span><span class="v">${ar(S.wall)}</span></div>
    <div class="row"><span class="k">دفاع السور</span><span class="v">${ar(S.wall * TUNE.wallDef)}</span></div>`;
  if (q) {
    body += `<div class="row"><span class="k">بيتبني</span><span class="v">${fmtTime((q.endsAt - Date.now()) / 1000)}</span></div>`;
  } else if (maxed) {
    body += `<div class="row"><span class="k">الحالة</span><span class="v">أقصى مستوى ✓</span></div>`;
  } else {
    body += `<div class="row"><span class="k">التكلفة</span><span class="v"><span class="costs">${resLine(cost)}</span></span></div>
      <div class="row"><span class="k">الوقت</span><span class="v">${fmtTime(TUNE.wallTime)}</span></div>`;
    if (S.wall >= S.b.furnace + 1) body += `<div class="note">لازم تطوّر الفرن عشان السور يزيد.</div>`;
  }
  const dis = q || maxed || S.wall >= S.b.furnace + 1 || !canAfford(cost);
  body += `<button class="btn" onclick="upgradeWall()" ${dis ? 'disabled' : ''}>قوّي السور</button>`;
  openSheet(head('wall', 'السور', 'الجدار التلجي اللي بيمنع الوحوش تدخل المدينة.', 'مستوى ' + ar(S.wall)) +
    `<div class="sh-body">${body}</div>`, 'wall');
}

/* ---------- الجيش ---------- */
function openArmy() {
  const p = defenseParts();
  let body = `<div class="row"><span class="k">الجنود</span><span class="v">${ar(S.soldiers)} من ${ar(soldierCap())}</span></div>
    <div class="row"><span class="k">دفاع الجنود</span><span class="v">${ar(Math.round(p.sold))}</span></div>
    <div class="row"><span class="k">السور</span><span class="v">${ar(Math.round(p.wall))}</span></div>
    <div class="row"><span class="k">البرج</span><span class="v">${ar(Math.round(p.tower))}</span></div>
    <div class="row"><span class="k">القائد</span><span class="v">${S.hero ? '+١٢٪' : 'لسه مجاش'}</span></div>
    <div class="row"><span class="k">إجمالي الدفاع</span><span class="v" style="color:#5be08a">${ar(p.total)}</span></div>`;
  if (S.warmth < 50) body += `<div class="note">البرد بيقلل قوة الجنود ٢٥٪ — ولّع الفرن.</div>`;
  if (!S.b.barracks) {
    body += `<div class="note">ابني الثكنة من القاعدة الأول (محتاجة الفرن مستوى ٢).</div>`;
  } else {
    body += `<div class="row"><span class="k">تكلفة الجندي</span><span class="v"><span class="costs">${resLine(TUNE.soldierCost)}</span></span></div>`;
    if (S.trainQ) body += `<div class="row"><span class="k">في التدريب</span><span class="v">${ar(S.trainQ)} · ${fmtTime((S.trainEnd - Date.now()) / 1000)}</span></div>`;
    body += `<button class="btn gold" onclick="trainSoldier();openArmy()" ${(!canAfford(TUNE.soldierCost) || S.soldiers + S.trainQ >= soldierCap()) ? 'disabled' : ''}>درّب جندى (${ar(TUNE.soldierTime)}ث)</button>`;
  }
  body += `<div class="note">الموجة ${ar(S.wave)} هجومها حوالي ${ar(attackOf(S.wave))}، وفاضل ${fmtTime((S.waveAt - Date.now()) / 1000)}.</div>`;
  openSheet(head('soldier', 'الجيش', 'جنود الثكنة بيدافعوا عن المدينة في كل موجة.', '') +
    `<div class="sh-body">${body}</div>`, 'army');
}

/* ---------- الناجين ---------- */
function openPeople() {
  let body = `<div class="row"><span class="k">الناجين</span><span class="v">${ar(assigned())} شغالين من ${ar(pop())}</span></div>
    <div class="row"><span class="k">فاضلين</span><span class="v" style="color:${freeWorkers() ? '#5be08a' : '#ff9b9b'}">${ar(freeWorkers())}</span></div>
    <div class="people-grid">`;
  for (const id of ['hunter', 'sawmill', 'coalmine', 'smelter']) {
    const lv = S.b[id] || 0;
    body += `<div class="p-card">
      <div class="n">${B[id].name} ${lv ? '· مستوى ' + ar(lv) : '· مقفول'}</div>
      <div class="c" style="display:flex;align-items:center;justify-content:space-between">
        <span>${ar(S.jobs[id] || 0)} من ${ar(lv)}</span>
        <span class="stepper" style="gap:5px">
          <button style="width:26px;height:26px;font-size:15px" onclick="assign('${id}',-1)">−</button>
          <button style="width:26px;height:26px;font-size:15px" onclick="assign('${id}',1)">+</button>
        </span>
      </div>
    </div>`;
  }
  body += `</div>
    <button class="btn ghost" onclick="autoAssign()">وزّع الناجين تلقائي</button>
    <div class="note">الناجين بياكلوا ${ar(TUNE.foodPerSurvivor * 60)} لحمة في الدقيقة لكل واحد. لو اللحمة خلصت الإنتاج بيقل والدفء بينزل أسرع.</div>`;
  openSheet(head('people', 'الناجين', 'كل ناجى بيشتغل في مبنى إنتاج وبيجيب موارد.', '') +
    `<div class="sh-body">${body}</div>`, 'people');
}

/* ---------- طريقة اللعب ---------- */
function openHelp(first) {
  const html = head('furnace', 'قلعة الصقيع', 'مدينة على التلج، عاصفة جاية، وناس لازم تعيش.', '') +
    `<div class="sh-body">
      <ol class="ov-list" style="margin:0;padding-inline-start:16px">
        <li>الفرن في النص هو كل حاجة: طوّره بيفتح مباني ومستويات، وكل ما يعلّى الدفء يقل أبطأ.</li>
        <li>وزّع الناجين على اللحمة والخشب والفحم والحديد — كل ناجى بيجيب موارد كل دقيقة.</li>
        <li>افتح منجم الفحم، وولّع الفرن بالفحم لما الدفء يقل، وإلا الإنتاج بيقف.</li>
        <li>ابني الثكنة ودرّب جنود، وقوّي السور — الموجات بتيجي كل شوية وبتحاول تكسر المدينة.</li>
        <li>صمد ١٢ موجة تبقى نجيت من الشتاء. لو صحة المدينة خلصت، المدينة سقطت.</li>
      </ol>
      <div class="note">التقدم بيتحفظ على تليفونك، واللعبة بتشتغل من غير نت بعد أول فتحة.</div>
      <button class="btn" onclick="closeSheet()">${first ? 'يلا نبدأ' : 'تمام'}</button>
      <div class="note" style="text-align:center;opacity:.5">نسخة ${ar(BUILD.replace(/[^0-9]/g, '').slice(-6))}</div>
    </div>`;
  openSheet(html, 'help');
}

/* ---------- فوز/خسارة ---------- */
function overlay(html) {
  const o = el('div', 'overlay', `<div class="ov-card">${html}</div>`);
  document.body.appendChild(o);
  return o;
}
function showVictory() {
  const o = overlay(`<div class="big">🏆</div>
    <h2>نجيت من الشتاء</h2>
    <p>صمدت ${ar(TUNE.winWave)} موجة والمدينة لسه واقفة. الفرن مستوى ${ar(S.b.furnace)} والجنود ${ar(S.soldiers)}.</p>
    <button class="btn gold" onclick="this.closest('.overlay').remove()">كمّل لآخر</button>`);
  o.querySelector('button').onclick = () => { o.remove(); };
  sfx('done');
}
function showDefeat() {
  const o = overlay(`<div class="big">❄️</div>
    <h2>المدينة سقطت</h2>
    <p>الفرن انطفى والبرد خد المدينة عند الموجة ${ar(S.wave)}. ابدأ من جديد وخلّي الدفء والجنود أولوية.</p>
    <button class="btn" id="restartBtn">ابدأ من جديد</button>`);
  o.querySelector('#restartBtn').onclick = () => {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
  };
}
