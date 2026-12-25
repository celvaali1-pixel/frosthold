'use strict';
/* ======================= المعركة ======================= */
let battleRAF = 0;

function runBattle(p, done) {
  const box = $('battle');
  const c = $('battleCanvas');
  const ctx = c.getContext('2d');
  box.classList.add('on');
  box.setAttribute('aria-hidden', 'false');
  $('battleResult').classList.remove('show');
  $('battleResult').innerHTML = '';
  $('battleWave').textContent = 'الموجة ' + ar(p.wave);
  $('vsDef').textContent = ar(p.def);
  $('vsAtk').textContent = ar(p.atk);
  sfx('warn');

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let W = box.clientWidth, H = box.clientHeight;
  const resize = () => { W = box.clientWidth; H = box.clientHeight; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  resize();

  const groundY = H * 0.58;
  const wallX = W * 0.33;
  const soldN = clamp(S.soldiers, 1, 6);
  const monN = clamp(2 + Math.floor(p.wave * 0.7), 2, 9);
  const ratio = p.def / Math.max(1, p.atk);
  const win = ratio >= 0.98 + (Math.random() - 0.5) * 0.06;
  const killed = win ? monN : Math.min(monN - 1, Math.floor(monN * clamp(ratio * 0.75, 0, 0.9)));

  const monsters = [];
  for (let i = 0; i < monN; i++) {
    monsters.push({
      i,
      y: groundY - 4 - (i % 3) * 11,
      x: W + 70 + i * 46,
      targetX: wallX + 62 + (i % 3) * 46,
      scale: 1.15 + ((i * 37) % 5) * 0.09 + (p.wave > 6 ? 0.18 : 0),
      dead: false,
      dieAt: 0,
      hitAt: 0
    });
  }
  // أوقات الموت
  for (let k = 0; k < killed; k++) {
    monsters[k].dieAt = 2.9 + k * (1.7 / Math.max(1, killed));
  }

  const shots = [];
  let shake = 0, flash = 0, clash = 0;
  const t0 = performance.now();
  const DUR = 6.6;
  const m = location.hash.match(/bt(\d+(?:\.\d+)?)/);
  const FREEZE = m ? parseFloat(m[1]) : null;
  let finished = false;

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0c2a3f'); g.addColorStop(0.45, '#123b52'); g.addColorStop(1, '#081521');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // قمر
    ctx.save();
    ctx.globalAlpha = 0.5;
    const mg = ctx.createRadialGradient(W * 0.78, H * 0.16, 4, W * 0.78, H * 0.16, 70);
    mg.addColorStop(0, 'rgba(220,245,255,.9)'); mg.addColorStop(1, 'rgba(220,245,255,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(W * 0.78, H * 0.16, 70, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#dff2ff';
    ctx.beginPath(); ctx.arc(W * 0.78, H * 0.16, 22, 0, 6.2832); ctx.fill();
    ctx.restore();
    // شفق
    ctx.save();
    ctx.globalAlpha = 0.22;
    const ag = ctx.createLinearGradient(0, H * 0.08, 0, H * 0.34);
    ag.addColorStop(0, 'rgba(55,214,198,.0)'); ag.addColorStop(.5, 'rgba(55,214,198,.9)'); ag.addColorStop(1, 'rgba(55,214,198,0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.30);
    ctx.bezierCurveTo(W * 0.3, H * 0.10, W * 0.6, H * 0.26, W, H * 0.12);
    ctx.lineTo(W, H * 0.22);
    ctx.bezierCurveTo(W * 0.6, H * 0.34, W * 0.3, H * 0.18, 0, H * 0.40);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    // تلال
    ctx.fillStyle = 'rgba(10,32,46,.9)';
    ctx.beginPath(); ctx.moveTo(0, groundY);
    for (let x = 0; x <= W; x += 30) ctx.lineTo(x, groundY - 40 - Math.sin(x / 90) * 22 - Math.cos(x / 47) * 12);
    ctx.lineTo(W, groundY); ctx.closePath(); ctx.fill();
    // أرض
    const gg = ctx.createLinearGradient(0, groundY, 0, H);
    gg.addColorStop(0, '#1c3f55'); gg.addColorStop(1, '#0a1a26');
    ctx.fillStyle = gg; ctx.fillRect(0, groundY, W, H - groundY);
    ctx.strokeStyle = 'rgba(220,245,255,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(W, groundY); ctx.stroke();
    // انجرافات ثلج
    for (let i = 0; i < 5; i++) {
      const dx = (i * 137) % W, dy = groundY + 30 + (i % 3) * 44;
      ctx.fillStyle = 'rgba(190,232,255,.10)';
      ctx.beginPath(); ctx.ellipse(dx, dy, 46 + (i % 3) * 22, 9 + (i % 2) * 5, 0, 0, 6.2832); ctx.fill();
    }
  }

  function drawWall(alpha, crack) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const top = groundY - 116;
    for (let i = 0; i < 7; i++) {
      const x = wallX - 22 + (i % 2) * 12;
      const y = top + i * 17;
      ctx.fillStyle = i % 2 ? '#b7d9ee' : '#9ec6de';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, y, 44, 18, 5) : ctx.rect(x, y, 44, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke();
    }
    if (crack > 0) {
      ctx.strokeStyle = 'rgba(255,120,120,' + crack + ')'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(wallX, top + 10);
      ctx.lineTo(wallX + 8, top + 40); ctx.lineTo(wallX - 4, top + 66); ctx.lineTo(wallX + 6, top + 92);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSoldier(x, y, s, firing, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // جسم
    ctx.fillStyle = '#2f5f58';
    ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.lineTo(5, -22); ctx.lineTo(-5, -22); ctx.closePath(); ctx.fill();
    // رأس وخوذة
    ctx.fillStyle = '#cfe0ea'; ctx.beginPath(); ctx.arc(0, -28, 6, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#7f98a8'; ctx.beginPath(); ctx.arc(0, -29, 6.6, Math.PI, 0); ctx.fill();
    // رمح
    ctx.strokeStyle = '#cfe9ff'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(4, -6); ctx.lineTo(22, -30); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(22, -30); ctx.lineTo(27, -33); ctx.lineTo(24, -27); ctx.closePath(); ctx.fill();
    if (firing) {
      ctx.fillStyle = 'rgba(255,220,120,.9)';
      ctx.beginPath(); ctx.arc(26, -32, 4 + Math.random() * 2, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(255,200,80,.35)';
      ctx.beginPath(); ctx.arc(26, -32, 10, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  }

  function drawWolf(x, y, s, t, dying) {
    ctx.save();
    ctx.globalAlpha = 0.25 * dying;
    ctx.fillStyle = '#04121b';
    ctx.beginPath(); ctx.ellipse(x, y + 2, 20 * s, 5 * s, 0, 0, 6.2832); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.globalAlpha = dying;
    const bob = Math.sin(t * 7 + x * 0.05) * 1.6;
    // جسم
    const g = ctx.createLinearGradient(0, -26, 0, 0);
    g.addColorStop(0, '#8fd8e8'); g.addColorStop(1, '#2c6f85');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, -14 + bob, 17, 10, 0, 0, 6.2832); ctx.fill();
    // راس
    ctx.beginPath(); ctx.ellipse(-15, -20 + bob, 8, 7, -0.2, 0, 6.2832); ctx.fill();
    // ودان
    ctx.beginPath(); ctx.moveTo(-19, -26 + bob); ctx.lineTo(-15, -33 + bob); ctx.lineTo(-12, -25 + bob); ctx.closePath(); ctx.fill();
    // أرجل
    ctx.strokeStyle = '#4e93a8'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const lx = -9 + i * 6;
      const sw = Math.sin(t * 9 + i) * 3;
      ctx.beginPath(); ctx.moveTo(lx, -6 + bob); ctx.lineTo(lx + sw, 0); ctx.stroke();
    }
    // ذيل
    ctx.strokeStyle = '#6fb8cc'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(16, -16 + bob); ctx.quadraticCurveTo(26, -20 + bob, 24, -28 + bob); ctx.stroke();
    // عين
    ctx.fillStyle = '#8ff7ff';
    ctx.beginPath(); ctx.arc(-17, -21 + bob, 1.9, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(140,247,255,.35)';
    ctx.beginPath(); ctx.arc(-17, -21 + bob, 5, 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  function frame(t) {
    const el = FREEZE != null ? FREEZE : (t - t0) / 1000;
    if (shake > 0) shake = Math.max(0, shake - 0.03);
    ctx.save();
    ctx.translate((Math.random() - 0.5) * shake * 18, (Math.random() - 0.5) * shake * 12);
    drawSky();

    // ثلج
    ctx.fillStyle = 'rgba(223,242,255,.55)';
    for (let i = 0; i < 46; i++) {
      const sx = ((i * 97 + el * 26) % (W + 40)) - 20;
      const sy = ((i * 53 + el * (30 + (i % 5) * 12)) % (H + 20));
      ctx.globalAlpha = 0.25 + (i % 5) * 0.08;
      ctx.beginPath(); ctx.arc(sx, sy, 1 + (i % 3) * 0.5, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // جنود (ورا السور)
    const firing = el > 2.6 && el < 4.9;
    for (let i = 0; i < soldN; i++) {
      const sx = wallX - 40 - i * 19;
      const sy = groundY - 2 + (i % 2) * 9;
      drawSoldier(sx, sy, 1.32, firing && (Math.floor(el * 8) + i) % 3 === 0, el);
    }

    drawWall(1, clash);

    // وحوش
    for (const m of monsters) {
      const arrive = 2.7;
      let mx = m.x, alpha = 1, dying = false;
      if (el < arrive) {
        const k = clamp((el - 0.5) / (arrive - 0.5), 0, 1);
        const ease = 1 - Math.pow(1 - k, 2);
        mx = m.x + (m.targetX - m.x) * ease;
      } else {
        mx = m.targetX;
        if (!win && el > 4.9) mx = m.targetX - Math.min(60, (el - 4.9) * 26);
      }
      if (m.dieAt && el >= m.dieAt) {
        const dk = clamp((el - m.dieAt) / 0.5, 0, 1);
        alpha = 1 - dk; dying = true;
        if (dk >= 1) continue;
        mx += dk * 16;
      }
      drawWolf(mx, m.y, m.scale, el, alpha);
    }

    // طلقات
    if (firing) {
      if (Math.floor(el * 7) !== Math.floor((el - 0.016) * 7)) {
        shots.push({ x: wallX + 26, y: groundY - 34, t: el });
      }
    }
    ctx.strokeStyle = 'rgba(255,230,150,.85)'; ctx.lineWidth = 2;
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      const life = el - s.t;
      if (life > 0.4) { shots.splice(i, 1); continue; }
      const px = s.x + life * 620;
      ctx.globalAlpha = 1 - life / 0.4;
      ctx.beginPath(); ctx.moveTo(px, s.y); ctx.lineTo(px + 16, s.y + 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // مصرف ثلج قدام
    ctx.fillStyle = '#081521';
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, groundY + 52);
    ctx.quadraticCurveTo(W * 0.3, groundY + 34, W * 0.55, groundY + 62);
    ctx.quadraticCurveTo(W * 0.8, groundY + 86, W, groundY + 56);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // وميض الاصطدام
    if (clash > 0) {
      ctx.fillStyle = 'rgba(255,120,90,' + clash * 0.25 + ')';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();

    // انتقال الوميض
    if (el > 4.9 && el < 5.05) clash = Math.min(1, clash + 0.2);
    else clash = Math.max(0, clash - 0.02);

    if (FREEZE != null) { battleRAF = 0; return; }
    if (el < DUR) {
      battleRAF = requestAnimationFrame(frame);
    } else if (!finished) {
      finished = true;
      showBattleResult(p, { wave: p.wave, atk: p.atk, def: p.def, win, killed }, done);
    }
  }
  cancelAnimationFrame(battleRAF);
  battleRAF = requestAnimationFrame(frame);

  function showBattleResult(p, r, cb) {
    const box2 = $('battleResult');
    const heal = 1 / (1 + 0.12 * (S.b.infirmary || 0));
    const losses = r.win ? Math.floor(S.soldiers * Math.min(0.45, (r.atk / Math.max(1, r.def)) * 0.3) * heal) : Math.floor(S.soldiers * 0.45);
    box2.innerHTML = `<div class="br-card ${r.win ? 'win' : 'lose'}">
      <h3>${r.win ? '✅ صدّيت الموجة' : '💥 السور اتكسر'}</h3>
      <p>${r.win ? 'الوحوش اتكسرت قدام السور والمدينة لسه واقفة.' : 'الوحوش دخلت المدينة وخدت موارد ونزّلت السور مستوى.'}</p>
      <div class="br-stats">
        <div class="br-stat"><b>${ar(r.def)}</b><small>دفاعك</small></div>
        <div class="br-stat"><b>${ar(r.atk)}</b><small>هجومهم</small></div>
        <div class="br-stat"><b>${ar(losses)}</b><small>جنود اتخسروا</small></div>
      </div>
      <button class="btn ${r.win ? '' : 'gold'}" id="brContinue">كمّل</button>
    </div>`;
    box2.classList.add('show');
    $('brContinue').onclick = () => {
      box2.classList.remove('show');
      box.classList.remove('on');
      box.setAttribute('aria-hidden', 'true');
      cancelAnimationFrame(battleRAF);
      cb(r);
    };
  }
}
