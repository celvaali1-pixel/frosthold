'use strict';
/* ======================= مشهد الساحة (iso 2:1) ======================= */
const Scene = (() => {
  let cv, ctx, W = 0, H = 0, dpr = 1, raf = 0, t0 = 0;
  let hits = [], P = {}, K = 1;

  const C = {
    yardTop: '#fdf1e6', yardMid: '#f6ddcd', yardLow: '#e6bda9', yardSide: '#c9a08c',
    wood: ['#f2b96f', '#d9924a', '#b4712f'],
    blue: ['#7cc0ff', '#3b83e8', '#1f56b0'],
    fish: ['#ffb877', '#ff8a3d', '#ef5a17'],
    water: '#35cfe0', waterDeep: '#0f9fc4', foam: '#f2feff',
    skin: '#ffd6ad', ink: '#152736'
  };

  function init() {
    cv = document.getElementById('scene');
    ctx = cv.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    cv.addEventListener('pointerdown', onTap);
    loop();
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout();
  }

  function layout() {
    K = Math.min(W / 390, H / 640);
    const cx = W / 2, cy = H * 0.455;
    const s = K * 1.06;
    P = {
      yard: [
        [cx + 6 * s, cy - 186 * s],
        [cx + 262 * s, cy - 16 * s],
        [cx + 56 * s, cy + 238 * s],
        [cx - 206 * s, cy - 16 * s]
      ],
      machine: { x: cx - 74 * s, y: cy + 30 * s },
      pile: { x: cx + 40 * s, y: cy + 50 * s },
      fire: { x: cx - 118 * s, y: cy + 104 * s },
      crates: { x: cx + 150 * s, y: cy - 96 * s },
      angler: { x: cx - 138 * s, y: cy + 256 * s },
      queue: []
    };
    const q = [[110, -92], [118, -38], [120, 16], [116, 70], [104, 120]];
    for (let i = 0; i < 5; i++) P.queue.push({ x: cx + q[i][0] * s, y: cy + q[i][1] * s });

    hits = [
      { id: 'lake', x: P.angler.x, y: P.angler.y - 16 * s, r: 48 * s },
      { id: 'machine', x: P.machine.x + 10 * s, y: P.machine.y - 34 * s, r: 60 * s },
      { id: 'pile', x: P.pile.x, y: P.pile.y - 12 * s, r: 46 * s }
    ];
    for (let i = 0; i < 5; i++) hits.push({ id: 'q' + i, x: P.queue[i].x, y: P.queue[i].y - 30 * s, r: 36 * s });
  }

  function onTap(e) {
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, bd = 1e9;
    for (const h of hits) {
      const d = Math.hypot(h.x - x, h.y - y);
      if (d < h.r && d < bd) { bd = d; best = h; }
    }
    if (best) Game.tap(best.id);
  }

  /* ---------------- أدوات رسم ---------------- */
  function poly(g, pts, fill) {
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); }
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  }
  function shadow(g, x, y, rx, ry, a) {
    const gr = g.createRadialGradient(x, y, 1, x, y, rx);
    gr.addColorStop(0, 'rgba(90,110,130,' + (a || .2) + ')');
    gr.addColorStop(1, 'rgba(90,110,130,0)');
    g.save(); g.translate(x, y); g.scale(1, ry / rx); g.fillStyle = gr;
    g.beginPath(); g.arc(0, 0, rx, 0, 6.2832); g.fill(); g.restore();
  }
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------------- خلفية ---------------- */
  function drawBg(g, el) {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#ffffff'); sky.addColorStop(.45, '#eef9ff'); sky.addColorStop(1, '#d7ecf8');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);

    // تلال تلج ناعمة
    const hill = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.beginPath(); g.moveTo(x - w, y);
      g.bezierCurveTo(x - w * .45, y - h, x + w * .35, y - h * 1.05, x + w, y);
      g.closePath(); g.fill();
    };
    hill(W * .18, H * .30, W * .40, H * .13, 'rgba(196,224,242,.55)');
    hill(W * .82, H * .27, W * .34, H * .11, 'rgba(205,230,246,.5)');

    // بحيرة
    const ly = H * .845;
    g.fillStyle = C.water;
    g.beginPath();
    g.moveTo(-10, ly + 20);
    g.bezierCurveTo(W * .22, ly - 34, W * .55, ly + 26, W + 10, ly - 6);
    g.lineTo(W + 10, H + 10); g.lineTo(-10, H + 10); g.closePath(); g.fill();
    const wg = g.createLinearGradient(0, ly - 30, 0, H);
    wg.addColorStop(0, 'rgba(255,255,255,.5)'); wg.addColorStop(.4, 'rgba(70,220,235,.25)'); wg.addColorStop(1, 'rgba(6,120,160,.45)');
    g.fillStyle = wg;
    g.beginPath();
    g.moveTo(-10, ly + 20); g.bezierCurveTo(W * .22, ly - 34, W * .55, ly + 26, W + 10, ly - 6);
    g.lineTo(W + 10, H + 10); g.lineTo(-10, H + 10); g.closePath(); g.fill();
    // حواف الرغوة
    g.strokeStyle = C.foam; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-10, ly + 20); g.bezierCurveTo(W * .22, ly - 34, W * .55, ly + 26, W + 10, ly - 6); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      const yy = ly + 34 + i * 20;
      g.beginPath(); g.moveTo(W * .12 + i * 8, yy);
      g.quadraticCurveTo(W * .3, yy - 5, W * .52 + i * 4, yy + 2); g.stroke();
    }
  }

  /* ---------------- الأرض ---------------- */
  function drawYard(g) {
    const y = P.yard, d = 20 * K;
    // ظل أرضي
    shadow(g, (y[0][0] + y[2][0]) / 2 + 6, (y[0][1] + y[2][1]) / 2 + 26, 220 * K, 92 * K, .16);
    // سماكة
    poly(g, [y[3], y[2], [y[2][0], y[2][1] + d], [y[3][0], y[3][1] + d]], C.yardSide);
    poly(g, [y[2], y[1], [y[1][0], y[1][1] + d], [y[2][0], y[2][1] + d]], '#bb907c');
    const gr = g.createLinearGradient(y[0][0], y[0][1], y[2][0], y[2][1]);
    gr.addColorStop(0, C.yardTop); gr.addColorStop(.45, C.yardMid); gr.addColorStop(1, C.yardLow);
    poly(g, y, gr);
    // نقش الأرض
    g.save();
    g.beginPath(); g.moveTo(y[0][0], y[0][1]);
    for (let i = 1; i < 4; i++) g.lineTo(y[i][0], y[i][1]);
    g.closePath(); g.clip();
    const cx = (y[0][0] + y[2][0]) / 2, cy = (y[0][1] + y[2][1]) / 2;
    g.fillStyle = 'rgba(214,175,155,.45)';
    for (let i = 0; i < 42; i++) {
      const a = (i * 2.399), rr2 = 20 + (i * 37) % 150;
      const px = cx + Math.cos(a) * rr2 * 1.35, py = cy + Math.sin(a) * rr2 * .55;
      g.beginPath(); g.ellipse(px, py, 5 + (i % 4) * 2, 2.2 + (i % 3), 0, 0, 6.2832); g.fill();
    }
    // بقع تلج
    g.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 6; i++) {
      const a = i * 1.9, rr2 = 34 + (i * 43) % 120;
      g.beginPath(); g.ellipse(cx + Math.cos(a) * rr2 * 1.3, cy + Math.sin(a) * rr2 * .5, 26 - i * 2, 9 - i * .6, 0, 0, 6.2832); g.fill();
    }
    g.restore();
    // حد داخلي
    g.strokeStyle = 'rgba(200,150,130,.35)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(y[0][0], y[0][1]);
    for (let i = 1; i < 4; i++) g.lineTo(y[i][0], y[i][1]);
    g.closePath(); g.stroke();
  }

  /* ---------------- السور ---------------- */
  function fence(g, a, b, n, hgt) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
    }
    // عارضة أفقية
    for (let pass = 0; pass < 2; pass++) {
      const off = pass ? hgt * .72 : hgt * .34;
      g.strokeStyle = pass ? '#b4712f' : '#cf8c46';
      g.lineWidth = 5 * K; g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (i === 0) g.moveTo(p[0], p[1] - off); else g.lineTo(p[0], p[1] - off);
      }
      g.stroke();
    }
    // الأعمدة
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      const h = hgt * (0.94 + 0.14 * Math.sin(i * 1.9));
      g.fillStyle = 'rgba(120,80,50,.18)';
      g.beginPath(); g.ellipse(x + 4 * K, y + 2 * K, 8 * K, 3.4 * K, 0, 0, 6.2832); g.fill();
      const w = 13 * K;
      const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      gr.addColorStop(0, C.wood[2]); gr.addColorStop(.35, C.wood[0]); gr.addColorStop(.75, C.wood[1]); gr.addColorStop(1, C.wood[2]);
      g.fillStyle = gr;
      rr(g, x - w / 2, y - h, w, h, w * .45); g.fill();
      // قبعة تلج
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(x, y - h + 1.5 * K, w * .58, w * .26, 0, 0, 6.2832); g.fill();
    }
  }

  /* ---------------- الماكينة ---------------- */
  function drawMachine(g, el) {
    const s = K, m = P.machine, x = m.x, y = m.y;
    g.save(); g.translate(x, y); g.scale(1.18, 1.18); g.translate(-x, -y);
    shadow(g, x + 14 * s, y + 16 * s, 62 * s, 22 * s, .26);
    // قاعدة خشب
    poly(g, [[x - 46 * s, y + 10 * s], [x + 6 * s, y + 30 * s], [x + 58 * s, y + 10 * s], [x + 4 * s, y - 10 * s]], '#cf9f70');
    poly(g, [[x - 46 * s, y + 10 * s], [x + 6 * s, y + 30 * s], [x + 6 * s, y + 37 * s], [x - 46 * s, y + 17 * s]], '#a97a4e');

    const bw = 78 * s, bh = 66 * s, bx = x - 40 * s, by = y - 84 * s;
    // وش جانبي
    poly(g, [[bx + bw, by], [bx + bw + 18 * s, by + 11 * s], [bx + bw + 18 * s, by + bh - 4 * s], [bx + bw, by + bh]], C.blue[2]);
    // سقف
    poly(g, [[bx, by], [bx + 18 * s, by - 11 * s], [bx + bw + 18 * s, by - 11 * s], [bx + bw, by]], C.blue[0]);
    // جسم
    const gb = g.createLinearGradient(bx, by, bx + bw, by + bh);
    gb.addColorStop(0, C.blue[0]); gb.addColorStop(.55, C.blue[1]); gb.addColorStop(1, C.blue[2]);
    rr(g, bx, by, bw, bh, 11 * s); g.fillStyle = gb; g.fill();
    // لمعة
    g.fillStyle = 'rgba(255,255,255,.28)';
    rr(g, bx + 8 * s, by + 8 * s, 16 * s, bh - 26 * s, 8 * s); g.fill();
    // قمع فوق
    poly(g, [[x - 12 * s, by - 42 * s], [x + 26 * s, by - 42 * s], [x + 15 * s, by - 12 * s], [x + 1 * s, by - 12 * s]], '#dbe9f5');
    poly(g, [[x - 12 * s, by - 42 * s], [x + 26 * s, by - 42 * s], [x + 24 * s, by - 50 * s], [x - 10 * s, by - 50 * s]], '#f2f9ff');
    poly(g, [[x - 12 * s, by - 42 * s], [x - 10 * s, by - 50 * s], [x + 3 * s, by - 44 * s], [x + 1 * s, by - 36 * s]], '#b9cfe2');
    // سير ناقل
    g.fillStyle = '#1e2f42';
    rr(g, x - 22 * s, y - 24 * s, 74 * s, 14 * s, 7 * s); g.fill();
    g.fillStyle = '#41586f';
    const off = (el * 40) % 12;
    for (let i = 0; i < 7; i++) { rr(g, x - 19 * s + ((i * 11 * s + off * s) % (70 * s)), y - 21 * s, 7 * s, 8 * s, 3 * s); g.fill(); }
    // فتحة خروج
    g.fillStyle = '#12212e'; rr(g, x + 46 * s, y - 30 * s, 20 * s, 22 * s, 5 * s); g.fill();
    // لمبة
    const on = Game.state.machineOn;
    if (on) { g.fillStyle = 'rgba(125,255,176,.35)'; g.beginPath(); g.arc(x + 28 * s, by + 16 * s, 12 * s, 0, 6.2832); g.fill(); }
    g.fillStyle = on ? '#8dffbc' : '#54697c';
    g.beginPath(); g.arc(x + 28 * s, by + 16 * s, 5 * s, 0, 6.2832); g.fill();
    // مقبض
    g.strokeStyle = '#9fb6c9'; g.lineWidth = 4 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx + 14 * s, by + bh - 6 * s); g.lineTo(bx + 14 * s, by + bh + 14 * s); g.stroke();
    g.restore();
  }

  /* ---------------- برميل النار ---------------- */
  function drawFire(g, el) {
    const s = K, f = P.fire;
    shadow(g, f.x, f.y + 6 * s, 26 * s, 10 * s, .2);
    const glow = g.createRadialGradient(f.x, f.y - 16 * s, 2, f.x, f.y - 16 * s, 52 * s);
    glow.addColorStop(0, 'rgba(255,170,80,.42)'); glow.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(f.x, f.y - 16 * s, 52 * s, 0, 6.2832); g.fill();
    // برميل
    g.fillStyle = '#8a5b3a';
    rr(g, f.x - 14 * s, f.y - 22 * s, 28 * s, 24 * s, 4 * s); g.fill();
    g.fillStyle = '#a26c46';
    g.beginPath(); g.ellipse(f.x, f.y - 22 * s, 14 * s, 5 * s, 0, 0, 6.2832); g.fill();
    // لهب
    const fl = (n) => Math.sin(el * 6 + n) * 3 * s;
    g.fillStyle = '#ff9a3c';
    g.beginPath(); g.moveTo(f.x - 9 * s, f.y - 24 * s);
    g.quadraticCurveTo(f.x - 6 * s + fl(1), f.y - 40 * s, f.x, f.y - 52 * s + fl(2));
    g.quadraticCurveTo(f.x + 7 * s + fl(3), f.y - 38 * s, f.x + 9 * s, f.y - 24 * s);
    g.closePath(); g.fill();
    g.fillStyle = '#ffd166';
    g.beginPath(); g.moveTo(f.x - 5 * s, f.y - 24 * s);
    g.quadraticCurveTo(f.x + fl(4), f.y - 34 * s, f.x, f.y - 42 * s + fl(5));
    g.quadraticCurveTo(f.x + 5 * s, f.y - 32 * s, f.x + 5 * s, f.y - 24 * s);
    g.closePath(); g.fill();
  }

  /* ---------------- صناديق ---------------- */
  function drawCrates(g) {
    const s = K, c = P.crates;
    shadow(g, c.x, c.y + 10 * s, 32 * s, 12 * s, .18);
    const box = (x, y, w, h, col, top) => {
      poly(g, [[x, y], [x + w, y - w * .5], [x + w, y - w * .5 - h], [x, y - h]], col);
      poly(g, [[x, y - h], [x + w, y - w * .5 - h], [x + w * .72, y - w * .5 - h - w * .38], [x - w * .28, y - h - w * .38]], top);
      poly(g, [[x + w, y - w * .5], [x + w, y - w * .5 - h], [x + w * .72, y - w * .5 - h - w * .38], [x + w * .72, y - w * .5 - w * .38]], '#a97a4e');
    };
    box(c.x, c.y, 26 * s, 20 * s, '#d9a05e', '#efc188');
    box(c.x + 24 * s, c.y + 8 * s, 22 * s, 17 * s, '#c98f4e', '#e8b578');
  }

  /* ---------------- سمكة ---------------- */
  function drawFish(g, x, y, s, rot, c) {
    g.save(); g.translate(x, y); g.rotate(rot);
    const gr = g.createLinearGradient(0, -s * .5, 0, s * .5);
    gr.addColorStop(0, C.fish[0]); gr.addColorStop(1, c || C.fish[1]);
    poly(g, [[s * .48, 0], [s * .84, -s * .3], [s * .8, s * .3]], c || C.fish[2]);
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(0, 0, s * .6, s * .33, 0, 0, 6.2832); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.beginPath(); g.ellipse(-s * .05, -s * .12, s * .3, s * .1, -.2, 0, 6.2832); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(-s * .32, -s * .07, s * .11, 0, 6.2832); g.fill();
    g.fillStyle = C.ink;
    g.beginPath(); g.arc(-s * .34, -s * .07, s * .055, 0, 6.2832); g.fill();
    g.restore();
  }

  function drawPile(g, n) {
    const p = P.pile, s = K;
    if (n <= 0) return;
    const shown = Math.min(n, 15);
    shadow(g, p.x, p.y + 10 * s, 48 * s, 16 * s, .22);
    let k = 0;
    for (let row = 0; row < 5 && k < shown; row++) {
      const cnt = Math.min(5 - row, shown - k);
      const off = (5 - row - cnt) / 2;
      for (let c = 0; c < cnt; c++) {
        const px = p.x - (5 - row) * 9 * s + (off + c) * 18 * s + row * 0.5 * s;
        const py = p.y + 6 * s - row * 12 * s;
        drawFish(g, px, py, (19 + (k % 3) * 2) * s, -0.5 + (k % 3) * 0.22, k % 2 ? C.fish[1] : C.fish[2]);
        k++;
      }
    }
  }

  /* ---------------- ناجي ---------------- */
  function drawSurvivor(g, x, y, k, eatAnim, el, dir) {
    g.save(); g.translate(x, y); g.scale(k * (dir || 1), k);
    shadow(g, 0, 2, 17, 6, .22);
    const bob = Math.sin(el * 2.4 + x * .05) * 1.4;
    // رجلين
    g.fillStyle = '#2b3d54';
    rr(g, -7.5, -15, 6, 15, 3); g.fill();
    rr(g, 2, -15, 6, 15, 3); g.fill();
    // معطف
    const bg = g.createLinearGradient(0, -42, 0, -12);
    bg.addColorStop(0, '#79b4ff'); bg.addColorStop(.6, '#3d81e6'); bg.addColorStop(1, '#1f56b0');
    g.fillStyle = bg;
    rr(g, -12, -42 + bob, 24, 30, 10); g.fill();
    // حزام
    g.fillStyle = '#1b3f86';
    rr(g, -12, -26 + bob, 24, 5, 2.5); g.fill();
    // دراعات
    g.fillStyle = '#3d81e6';
    rr(g, -16.5, -38 + bob, 6.5, 18, 3.2); g.fill();
    rr(g, 10, -38 + bob, 6.5, 18, 3.2); g.fill();
    // راس
    g.fillStyle = C.skin;
    g.beginPath(); g.arc(0, -50 + bob, 10, 0, 6.2832); g.fill();
    // قبعة
    g.fillStyle = '#4f8ff0';
    g.beginPath(); g.arc(0, -52 + bob, 10.5, Math.PI * 1.02, Math.PI * 1.98); g.fill();
    rr(g, -11, -55 + bob, 22, 5.5, 2.7); g.fill();
    // وش
    g.fillStyle = C.ink;
    g.beginPath(); g.arc(-3.6, -49 + bob, 1.4, 0, 6.2832); g.fill();
    g.beginPath(); g.arc(3.6, -49 + bob, 1.4, 0, 6.2832); g.fill();
    if (eatAnim) {
      g.fillStyle = '#ff8a3d';
      g.beginPath(); g.arc(0, -43 + bob, 4.5, 0, 6.2832); g.fill();
    }
    g.restore();
  }

  function bubble(g, x, y, k, el) {
    const b = Math.sin(el * 3) * 2;
    g.save(); g.translate(x, y + b); g.scale(k, k);
    g.fillStyle = 'rgba(60,90,120,.16)';
    rr(g, -18, -14, 36, 32, 13); g.fill();
    g.fillStyle = '#ffffff';
    rr(g, -18, -17, 36, 32, 13); g.fill();
    poly(g, [[-7, 13], [0, 22], [7, 13]], '#ffffff');
    drawFish(g, 0, -1, 19, -0.28, C.fish[1]);
    g.restore();
  }

  function tag(g, x, y, k, txt, col) {
    g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = 'rgba(30,60,90,.2)';
    rr(g, -18, -9, 40, 26, 9); g.fill();
    g.fillStyle = '#ffffff';
    rr(g, -20, -12, 40, 26, 9); g.fill();
    g.fillStyle = col || '#2f9e57';
    rr(g, -20, -12, 40, 9, 5); g.fill();
    g.fillStyle = C.ink;
    g.font = '900 13px Cairo, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, 0, 4);
    g.restore();
  }

  /* ---------------- الحلقة ---------------- */
  function loop(t) {
    raf = requestAnimationFrame(loop);
    t = t || performance.now();
    if (!t0) t0 = t;
    const el = (t - t0) / 1000;
    if (!ctx || !W) return;
    const g = ctx;
    g.clearRect(0, 0, W, H);
    drawBg(g, el);
    drawYard(g);
    // سور خلفي
    fence(g, P.yard[0], P.yard[1], 13, 42 * K);
    fence(g, P.yard[0], P.yard[3], 12, 40 * K);
    // عناصر
    drawCrates(g);
    drawFire(g, el);
    (function rod(){
      const a = P.angler, s2 = K;
      g.strokeStyle = '#8a5b3a'; g.lineWidth = 2.6 * s2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(a.x + 12 * s2, a.y - 34 * s2);
      g.quadraticCurveTo(a.x + 40 * s2, a.y - 60 * s2, a.x + 52 * s2, a.y - 30 * s2); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.2 * s2;
      g.beginPath(); g.moveTo(a.x + 52 * s2, a.y - 30 * s2); g.lineTo(a.x + 56 * s2, a.y + 4 * s2); g.stroke();
      g.fillStyle = '#ff8a3d';
      g.beginPath(); g.ellipse(a.x + 56 * s2, a.y + 6 * s2, 5 * s2, 2.6 * s2, .3, 0, 6.2832); g.fill();
    })();
    drawSurvivor(g, P.angler.x, P.angler.y, K * 1.0, false, el, 1);
    drawMachine(g, el);
    drawPile(g, Game.state.fillets);
    for (let i = 0; i < 5; i++) {
      const q = Game.state.queue[i]; if (!q) continue;
      const p = P.queue[i];
      drawSurvivor(g, p.x, p.y, K * 1.0, q.eat > 0, el, -1);
      if (q.need > 0) bubble(g, p.x - 30 * K, p.y - 64 * K, K * 0.9, el);
    }
    // سور أمامي
    fence(g, P.yard[1], P.yard[2], 11, 40 * K);
    fence(g, P.yard[2], P.yard[3], 11, 38 * K);
    // وسم
    if (Game.state.fillets > 0) tag(g, P.pile.x - 18 * K, P.pile.y - 78 * K, K, '+' + Game.state.fillets * 5, '#2f9e57');
    // تلج
    g.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 30; i++) {
      const sx = ((i * 137 + el * 12) % (W + 40)) - 20;
      const sy = ((i * 71 + el * (16 + (i % 4) * 9)) % (H + 20));
      g.globalAlpha = .3 + (i % 3) * .2;
      g.beginPath(); g.arc(sx, sy, 1 + (i % 3) * .8, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;
  }

  return { init, resize, get P() { return P; } };
})();
