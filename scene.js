'use strict';
/* ===================== مشهد بحيرة السمك ===================== */
const Scene = (() => {
  let cv, ctx, W = 0, H = 0, dpr = 1, raf = 0, t0 = 0;
  let hits = [], P = {}, K = 1;
  const fx = [];            // جزيئات
  const nums = [];          // أرقام طايرة
  const smoke = [];         // دخان المدخنة
  const birds = [];

  const C = {
    sandA: '#f3c48f', sandB: '#e4a869', sandC: '#cd8850', sandD: '#b06f42', sandEdge: '#96542f',
    woodA: '#e0a869', woodB: '#c08245', woodC: '#96561f', woodD: '#6f3c12',
    metA: '#a8d2ff', metB: '#4a8fe0', metC: '#2b62b8', metD: '#153f86', metE: '#0d2a5c',
    fishA: '#ffb072', fishB: '#ff8a3d', fishC: '#e2561a', fishD: '#a83c0c',
    waterA: '#3fd8e8', waterB: '#12a9c9', waterC: '#0a7fa6', waterD: '#055c7c',
    skin: '#ffd2a4', skinD: '#e8a877', ink: '#12222f',
    coatA: '#7fbaff', coatB: '#3f86ea', coatC: '#1f57b0', coatD: '#123a7c'
  };

  /* ---------------- تهيئة ---------------- */
  function init() {
    cv = document.getElementById('scene');
    ctx = cv.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    cv.addEventListener('pointerdown', onTap);
    for (let i = 0; i < 3; i++) birds.push({ x: Math.random() * 300, y: 40 + Math.random() * 60, s: .6 + Math.random() * .5, v: 8 + Math.random() * 8 });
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
    K = Math.min(W / 390, H / 660);
    const cx = W / 2, cy = H * 0.42, s = K;
    P = {
      yard: [
        [cx + 4 * s, cy - 178 * s],
        [cx + 186 * s, cy - 24 * s],
        [cx + 14 * s, cy + 200 * s],
        [cx - 186 * s, cy - 24 * s]
      ],
      machine: { x: cx - 76 * s, y: cy + 10 * s },
      pile: { x: cx - 22 * s, y: cy + 56 * s },
      fire: { x: cx + 118 * s, y: cy + 150 * s },
      crates: { x: cx + 92 * s, y: cy - 122 * s },
      angler: { x: cx - 158 * s, y: cy + 196 * s },
      lakeY: H * 0.795,
      queue: []
    };
    const q = [[38, 70], [80, 44], [108, 2], [106, -46], [76, -92]];
    for (let i = 0; i < 5; i++) P.queue.push({ x: cx + q[i][0] * s, y: cy + q[i][1] * s });

    hits = [
      { id: 'lake', x: P.angler.x + 10 * s, y: P.angler.y - 6 * s, r: 62 * s },
      { id: 'machine', x: P.machine.x + 14 * s, y: P.machine.y - 44 * s, r: 62 * s },
      { id: 'pile', x: P.pile.x, y: P.pile.y - 16 * s, r: 46 * s }
    ];
    for (let i = 0; i < 5; i++) hits.push({ id: 'q' + i, x: P.queue[i].x, y: P.queue[i].y - 40 * s, r: 44 * s });
  }

  function onTap(e) {
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (y > P.lakeY - 4) { Game.tap('lake', x, y); burst(x, y, 'lake'); return; }
    let best = null, bd = 1e9;
    for (const h of hits) {
      const d = Math.hypot(h.x - x, h.y - y);
      if (d < h.r && d < bd) { bd = d; best = h; }
    }
    if (best) { Game.tap(best.id, x, y); burst(x, y, best.id); }
    else burst(x, y, 'none');
  }

  /* ---------------- أدوات ---------------- */
  function poly(g, pts, fill, stroke, lw) {
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); }
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  }
  function shadow(g, x, y, rx, ry, a, col) {
    const gr = g.createRadialGradient(x, y, 1, x, y, rx);
    gr.addColorStop(0, 'rgba(' + (col || '72,58,44') + ',' + (a || .28) + ')');
    gr.addColorStop(.65, 'rgba(' + (col || '72,58,44') + ',' + (a || .28) * .45 + ')');
    gr.addColorStop(1, 'rgba(' + (col || '72,58,44') + ',0)');
    g.save(); g.translate(x, y); g.scale(1, ry / rx); g.fillStyle = gr;
    g.beginPath(); g.arc(0, 0, rx, 0, 6.2832); g.fill(); g.restore();
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------------- خلفية ---------------- */
  function drawSky(g, el) {
    const sky = g.createLinearGradient(0, 0, 0, H * .7);
    sky.addColorStop(0, '#8fd4f7'); sky.addColorStop(.45, '#c3e9fb'); sky.addColorStop(1, '#eaf8ff');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);

    // شمس خفيفة
    const sg = g.createRadialGradient(W * .82, H * .06, 4, W * .82, H * .06, 120);
    sg.addColorStop(0, 'rgba(255,246,210,.9)'); sg.addColorStop(1, 'rgba(255,246,210,0)');
    g.fillStyle = sg; g.beginPath(); g.arc(W * .82, H * .06, 120, 0, 6.2832); g.fill();

    // سحاب
    const cloud = (x, y, s, a) => {
      g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(-22, 4, 15, 0, 6.2832); g.arc(-4, -4, 20, 0, 6.2832);
      g.arc(18, 2, 15, 0, 6.2832); g.arc(34, 6, 11, 0, 6.2832);
      g.fill();
      g.fillStyle = 'rgba(196,226,244,.55)';
      g.beginPath(); g.ellipse(4, 14, 34, 7, 0, 0, 6.2832); g.fill();
      g.restore();
    };
    const drift = (el * 6) % (W + 220);
    cloud(((drift + 40) % (W + 220)) - 110, H * .07, 1, .95);
    cloud(((drift * .7 + 220) % (W + 220)) - 110, H * .13, .72, .8);

    // جبال تلج
    const hill = (x, y, w, h, c1, c2) => {
      const gr = g.createLinearGradient(x, y - h, x, y);
      gr.addColorStop(0, c1); gr.addColorStop(1, c2);
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(x - w, y);
      g.lineTo(x - w * .35, y - h); g.lineTo(x + w * .1, y - h * .72);
      g.lineTo(x + w * .45, y - h * .95); g.lineTo(x + w, y);
      g.closePath(); g.fill();
    };
    hill(W * .18, H * .34, W * .40, H * .17, '#e9f6ff', '#c7e2f4');
    hill(W * .84, H * .32, W * .34, H * .14, '#e2f2fe', '#bcdcf1');
    // ثلج على القمم
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.beginPath(); g.moveTo(W * .18 - W * .35, H * .34 - H * .17);
    g.lineTo(W * .18 - W * .2, H * .34 - H * .09); g.lineTo(W * .18 - W * .45, H * .34 - H * .08);
    g.closePath(); g.fill();

    // طيور
    for (const b of birds) {
      b.x += b.v * .016;
      if (b.x > W + 20) { b.x = -20; b.y = 40 + Math.random() * 70; }
      const yy = b.y + Math.sin(el * 2 + b.x * .05) * 3;
      g.strokeStyle = 'rgba(40,80,110,.5)'; g.lineWidth = 1.6 * b.s; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(b.x - 6 * b.s, yy); g.quadraticCurveTo(b.x - 3 * b.s, yy - 4 * b.s, b.x, yy);
      g.quadraticCurveTo(b.x + 3 * b.s, yy - 4 * b.s, b.x + 6 * b.s, yy);
      g.stroke();
    }
  }

  /* ---------------- البحيرة ---------------- */
  function lakePath(g) {
    const ly = P.lakeY;
    g.beginPath();
    g.moveTo(-12, ly + 26);
    g.bezierCurveTo(W * .26, ly - 44, W * .58, ly + 22, W + 12, ly - 12);
    g.lineTo(W + 12, H + 12); g.lineTo(-12, H + 12); g.closePath();
  }
  function drawLake(g, el) {
    const ly = P.lakeY;
    // شط رملي مبلول
    g.save(); g.globalAlpha = .55; g.fillStyle = '#e8c8a6';
    g.beginPath(); g.moveTo(-12, ly + 26);
    g.bezierCurveTo(W * .26, ly - 44, W * .58, ly + 22, W + 12, ly - 12);
    g.lineTo(W + 12, ly + 22); g.lineTo(-12, ly + 58); g.closePath(); g.fill();
    g.restore();
    // مية
    const wg = g.createLinearGradient(0, ly - 40, 0, H);
    wg.addColorStop(0, '#5fe4ee'); wg.addColorStop(.28, C.waterA);
    wg.addColorStop(.62, C.waterB); wg.addColorStop(1, C.waterC);
    lakePath(g); g.fillStyle = wg; g.fill();
    // عمق
    const dg = g.createLinearGradient(0, H * .88, 0, H);
    dg.addColorStop(0, 'rgba(5,92,124,0)'); dg.addColorStop(1, 'rgba(5,92,124,.55)');
    lakePath(g); g.fillStyle = dg; g.fill();
    // رغوة الحافة
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-12, ly + 26);
    g.bezierCurveTo(W * .26, ly - 44, W * .58, ly + 22, W + 12, ly - 12); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-12, ly + 34);
    g.bezierCurveTo(W * .26, ly - 34, W * .58, ly + 30, W + 12, ly - 4); g.stroke();
    // تموّجات
    g.save(); lakePath(g); g.clip();
    for (let i = 0; i < 9; i++) {
      const yy = ly + 18 + i * 17;
      const off = Math.sin(el * 1.1 + i) * 9;
      g.strokeStyle = 'rgba(255,255,255,' + (.22 + (i % 3) * .07) + ')';
      g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(-10 + off, yy);
      g.quadraticCurveTo(W * .3 + off, yy - 5, W * .62 + off, yy + 2);
      g.quadraticCurveTo(W * .8, yy + 5, W + 10, yy - 2);
      g.stroke();
    }
    // لمعة
    for (let i = 0; i < 7; i++) {
      const px = (W * .1 + i * 47 + Math.sin(el + i) * 8) % W;
      const py = ly + 34 + (i % 4) * 22;
      g.fillStyle = 'rgba(255,255,255,' + (.25 + .2 * Math.sin(el * 2 + i)) + ')';
      g.beginPath(); g.ellipse(px, py, 11, 2.2, 0, 0, 6.2832); g.fill();
    }
    // سمك بيعوم
    for (let i = 0; i < 4; i++) {
      const dir = i % 2 ? 1 : -1;
      const span = W + 130;
      let px = ((el * (13 + i * 6) * dir + i * 103) % span + span) % span - 65;
      const py = ly + 44 + i * 26 + Math.sin(el * 1.3 + i) * 7;
      g.globalAlpha = .5;
      g.save(); g.translate(px, py); g.scale(dir * 1, 1);
      fishShape(g, 0, 0, 15 + i, 'rgba(255,190,140,.95)', 'rgba(200,90,45,.95)');
      g.restore();
      g.globalAlpha = 1;
    }
    // سمك بيقفز
    const jt = (el % 3.4) / 3.4;
    if (jt < .3) {
      const p = jt / .3, jx = W * .34 + p * 34, jy = ly + 46 - Math.sin(p * Math.PI) * 26;
      g.save(); g.translate(jx, jy); g.rotate(-.7 + p * 1.4);
      fishShape(g, 0, 0, 17, C.fishB, C.fishC);
      g.restore();
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath(); g.ellipse(W * .34 + 17, ly + 50, 13 + p * 8, 3, 0, 0, 6.2832); g.fill();
    }
    g.restore();
  }

  /* ---------------- الأرض ---------------- */
  function drawGround(g, el) {
    const y = P.yard, s = K, d = 22 * s;
    shadow(g, (y[0][0] + y[2][0]) / 2 + 10, (y[0][1] + y[2][1]) / 2 + 34, 210 * s, 96 * s, .3, '60,72,88');
    // سماكة
    poly(g, [y[3], y[2], [y[2][0], y[2][1] + d], [y[3][0], y[3][1] + d]], C.sandEdge);
    poly(g, [y[2], y[1], [y[1][0], y[1][1] + d], [y[2][0], y[2][1] + d]], '#8d5334');
    // سطح
    const gr = g.createLinearGradient(y[0][0], y[0][1], y[2][0], y[2][1]);
    gr.addColorStop(0, C.sandA); gr.addColorStop(.42, C.sandB); gr.addColorStop(1, C.sandC);
    poly(g, y, gr);

    g.save();
    g.beginPath(); g.moveTo(y[0][0], y[0][1]);
    for (let i = 1; i < 4; i++) g.lineTo(y[i][0], y[i][1]);
    g.closePath(); g.clip();
    const cx = (y[0][0] + y[2][0]) / 2, cy = (y[0][1] + y[2][1]) / 2;

    // بقع أغمق
    for (let i = 0; i < 16; i++) {
      const a = i * 2.399, rad = 20 + (i * 53) % 160;
      const px = cx + Math.cos(a) * rad * 1.25, py = cy + Math.sin(a) * rad * .5;
      const rr2 = 26 + (i % 4) * 12;
      const pg = g.createRadialGradient(px, py, 2, px, py, rr2);
      pg.addColorStop(0, 'rgba(176,112,74,.22)'); pg.addColorStop(1, 'rgba(176,112,74,0)');
      g.fillStyle = pg; g.beginPath(); g.ellipse(px, py, rr2, rr2 * .42, 0, 0, 6.2832); g.fill();
    }
    // بقع فاتحة
    for (let i = 0; i < 10; i++) {
      const a = i * 1.7 + .6, rad = 26 + (i * 61) % 140;
      const px = cx + Math.cos(a) * rad * 1.25, py = cy + Math.sin(a) * rad * .5;
      g.fillStyle = 'rgba(255,240,222,.4)';
      g.beginPath(); g.ellipse(px, py, 24 + (i % 3) * 9, 9 + (i % 2) * 3, 0, 0, 6.2832); g.fill();
    }
    // حصى
    for (let i = 0; i < 46; i++) {
      const a = i * 2.399, rad = 14 + (i * 41) % 165;
      const px = cx + Math.cos(a) * rad * 1.3, py = cy + Math.sin(a) * rad * .52;
      g.fillStyle = i % 3 ? 'rgba(150,96,64,.4)' : 'rgba(255,246,236,.55)';
      g.beginPath(); g.ellipse(px, py, 2.4 + (i % 3), 1.6 + (i % 2) * .6, i, 0, 6.2832); g.fill();
    }
    // حبيبات رمل
    for (let i = 0; i < 90; i++) {
      const a = i * 2.399, rad = 8 + (i * 37) % 172;
      const px = cx + Math.cos(a) * rad * 1.32, py = cy + Math.sin(a) * rad * .53;
      g.fillStyle = i % 4 ? 'rgba(150,92,56,.16)' : 'rgba(255,246,232,.3)';
      g.beginPath(); g.ellipse(px, py, 1.4 + (i % 3) * .7, 1 + (i % 2) * .5, a, 0, 6.2832); g.fill();
    }
    // خطوط حركة
    for (let i = 0; i < 5; i++) {
      const px = cx - 120 + i * 62, py = cy - 20 + (i % 3) * 54;
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 16, py - 3, px + 32, py + 1); g.stroke();
    }
    // حواف تلج مداس
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const px = lerp(y[3][0] + 26, y[2][0] - 30, t), py = lerp(y[3][1] + 30, y[2][1] - 26, t);
      g.fillStyle = 'rgba(255,255,255,.5)';
      g.beginPath(); g.ellipse(px + 8, py, 18, 6, .3, 0, 6.2832); g.fill();
    }
    // آثار أقدام
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const px = lerp(cx - 46, cx + 96, t) + Math.sin(i) * 5;
      const py = lerp(cy + 96, cy + 6, t);
      g.fillStyle = 'rgba(150,92,60,.22)';
      g.beginPath(); g.ellipse(px, py, 3.6, 2.2, .5, 0, 6.2832); g.fill();
      g.beginPath(); g.ellipse(px + 7, py - 4, 3.2, 2, .5, 0, 6.2832); g.fill();
    }
    g.restore();

    // حافة علوية أغمق
    g.strokeStyle = 'rgba(150,90,58,.35)'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(y[0][0], y[0][1]);
    for (let i = 1; i < 4; i++) g.lineTo(y[i][0], y[i][1]);
    g.closePath(); g.stroke();
  }

  /* ---------------- السور ---------------- */
  function drawFence(g, a, b, n, hgt, seed) {
    const s = K, pts = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
    }
    // عارضتين
    for (let pass = 0; pass < 2; pass++) {
      const off = pass ? hgt * .78 : hgt * .38;
      g.strokeStyle = pass ? '#8a4f1c' : '#9c5c22';
      g.lineWidth = 7.5 * s; g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (i === 0) g.moveTo(p[0], p[1] - off); else g.lineTo(p[0], p[1] - off);
      }
      g.stroke();
      g.strokeStyle = pass ? '#c98a4b' : '#e0a869';
      g.lineWidth = 5 * s;
      g.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (i === 0) g.moveTo(p[0], p[1] - off - 1.2 * s); else g.lineTo(p[0], p[1] - off - 1.2 * s);
      }
      g.stroke();
    }
    // أعمدة
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      const h = hgt * (0.95 + 0.13 * Math.sin(i * 1.9 + (seed || 0)));
      const w = 15 * s;
      g.fillStyle = 'rgba(90,58,32,.3)';
      g.beginPath(); g.ellipse(x + 5 * s, y + 2.5 * s, 9 * s, 3.4 * s, 0, 0, 6.2832); g.fill();
      const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      gr.addColorStop(0, C.woodD); gr.addColorStop(.22, C.woodC);
      gr.addColorStop(.5, C.woodA); gr.addColorStop(.78, C.woodB); gr.addColorStop(1, C.woodD);
      g.fillStyle = gr;
      rr(g, x - w / 2, y - h, w, h, w * .42); g.fill();
      // خطوط الخشب
      g.strokeStyle = 'rgba(110,64,26,.4)'; g.lineWidth = 1;
      for (let k = 1; k < 3; k++) {
        g.beginPath(); g.moveTo(x - w * .28 + k * w * .28, y - h + 5 * s);
        g.lineTo(x - w * .28 + k * w * .28, y - 3 * s); g.stroke();
      }
      // قبعة تلج
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(x, y - h + 1.5 * s, w * .62, w * .3, 0, 0, 6.2832); g.fill();
      g.fillStyle = 'rgba(198,224,242,.8)';
      g.beginPath(); g.ellipse(x, y - h + 4 * s, w * .5, w * .16, 0, 0, 6.2832); g.fill();
    }
  }

  /* ---------------- سمكة ---------------- */
  function fishShape(g, x, y, s, c1, c2) {
    g.save(); g.translate(x, y);
    poly(g, [[s * .42, 0], [s * .92, -s * .34], [s * .86, s * .34]], c2 || C.fishC);
    const gr = g.createLinearGradient(0, -s * .5, 0, s * .5);
    gr.addColorStop(0, C.fishA); gr.addColorStop(.5, c1 || C.fishB); gr.addColorStop(1, c2 || C.fishC);
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(0, 0, s * .62, s * .36, 0, 0, 6.2832); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)';
    g.beginPath(); g.ellipse(-s * .05, -s * .14, s * .3, s * .09, -.18, 0, 6.2832); g.fill();
    g.strokeStyle = 'rgba(168,60,12,.45)'; g.lineWidth = s * .06;
    g.beginPath(); g.arc(s * .1, 0, s * .3, -1.1, 1.1); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-s * .34, -s * .09, s * .13, 0, 6.2832); g.fill();
    g.fillStyle = C.ink; g.beginPath(); g.arc(-s * .37, -s * .09, s * .065, 0, 6.2832); g.fill();
    g.restore();
  }

  /* ---------------- الماكينة ---------------- */
  function drawMachine(g, el) {
    const s = K * 1.14, m = P.machine, x = m.x - 10 * K, y = m.y + 3 * K, st = Game.state;
    shadow(g, x + 16 * s, y + 16 * s, 74 * s, 24 * s, .34);
    const bw = 84 * s, bh = 66 * s, bx = x - 42 * s, by = y - 92 * s;


    // جسم
    poly(g, [[bx + bw, by], [bx + bw + 20 * s, by + 13 * s], [bx + bw + 20 * s, by + bh - 2 * s], [bx + bw, by + bh]], C.metE);
    poly(g, [[bx, by], [bx + 20 * s, by - 13 * s], [bx + bw + 20 * s, by - 13 * s], [bx + bw, by]], C.metA);
    const gb = g.createLinearGradient(bx, by, bx + bw, by + bh);
    gb.addColorStop(0, '#8cc0f7'); gb.addColorStop(.35, C.metB); gb.addColorStop(.75, C.metC); gb.addColorStop(1, C.metD);
    rr(g, bx, by, bw, bh, 9 * s); g.fillStyle = gb; g.fill();
    // براغي
    g.fillStyle = 'rgba(226,242,255,.9)';
    [[bx + 7, by + 7], [bx + bw - 7, by + 7], [bx + 7, by + bh - 7], [bx + bw - 7, by + bh - 7], [bx + bw / 2, by + 7]].forEach(p => {
      g.beginPath(); g.arc(p[0] * s + x * 0, p[1], 2.1 * s, 0, 6.2832); g.fill();
    });
    // ألواح
    g.strokeStyle = 'rgba(12,44,92,.4)'; g.lineWidth = 2 * s;
    g.beginPath(); g.moveTo(bx + 3 * s, by + bh * .58); g.lineTo(bx + bw - 3 * s, by + bh * .58); g.stroke();

    // شباك دافي
    const wgd = g.createLinearGradient(bx + 10 * s, by + 12 * s, bx + 10 * s, by + 36 * s);
    wgd.addColorStop(0, '#ffe3ae'); wgd.addColorStop(1, '#ff9d3d');
    g.fillStyle = wgd; rr(g, bx + 9 * s, by + 12 * s, 26 * s, 22 * s, 5 * s); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6 * s;
    rr(g, bx + 9 * s, by + 12 * s, 26 * s, 22 * s, 5 * s); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.4)';
    g.beginPath(); g.moveTo(bx + 12 * s, by + 32 * s); g.lineTo(bx + 22 * s, by + 14 * s);
    g.lineTo(bx + 27 * s, by + 14 * s); g.lineTo(bx + 17 * s, by + 32 * s); g.closePath(); g.fill();

    // عداد
    const cxg = bx + bw - 22 * s, cyg = by + 22 * s;
    g.fillStyle = '#eef6ff'; g.beginPath(); g.arc(cxg, cyg, 9 * s, 0, 6.2832); g.fill();
    g.strokeStyle = '#2a4a6a'; g.lineWidth = 1.8 * s;
    g.beginPath(); g.arc(cxg, cyg, 9 * s, 0, 6.2832); g.stroke();
    const ang = -2.2 + (st.machProg || 0) * 4.4;
    g.beginPath(); g.moveTo(cxg, cyg); g.lineTo(cxg + Math.cos(ang) * 6.4 * s, cyg + Math.sin(ang) * 6.4 * s); g.stroke();
    g.fillStyle = '#d33'; g.beginPath(); g.arc(cxg, cyg, 1.7 * s, 0, 6.2832); g.fill();

    // شارة المستوى
    g.fillStyle = '#ffd166'; rr(g, bx + bw - 34 * s, by + 40 * s, 26 * s, 17 * s, 5 * s); g.fill();
    g.strokeStyle = '#b98200'; g.lineWidth = 1.3 * s; rr(g, bx + bw - 34 * s, by + 40 * s, 26 * s, 17 * s, 5 * s); g.stroke();
    g.fillStyle = '#6b4400'; g.font = '900 ' + (11 * s) + 'px Cairo, system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('L' + st.machLvl, bx + bw - 21 * s, by + 49 * s);

    // قمع استقبال
    poly(g, [[x - 18 * s, by - 40 * s], [x + 28 * s, by - 40 * s], [x + 15 * s, by - 6 * s], [x + 1 * s, by - 6 * s]], '#cfe2f2');
    poly(g, [[x - 18 * s, by - 40 * s], [x + 28 * s, by - 40 * s], [x + 26 * s, by - 49 * s], [x - 16 * s, by - 49 * s]], '#eaf5ff');
    poly(g, [[x - 18 * s, by - 40 * s], [x - 16 * s, by - 49 * s], [x + 1 * s, by - 42 * s], [x + 1 * s, by - 32 * s]], '#9fbed6');

    // مدخنة ودخان
    const chx = bx + bw - 8 * s, chy = by - 4 * s;
    g.fillStyle = '#7c93a8'; rr(g, chx - 6 * s, chy - 30 * s, 12 * s, 30 * s, 3 * s); g.fill();
    g.fillStyle = '#9fb5c8'; rr(g, chx - 7 * s, chy - 33 * s, 14 * s, 5 * s, 2 * s); g.fill();
    if (Math.random() < .12) smoke.push({ x: chx + rnd(-2, 2) * s, y: chy - 33 * s, r: rnd(3, 6) * s, a: .5, v: rnd(10, 20) });

    // ماسورة
    g.strokeStyle = '#b9cfe0'; g.lineWidth = 6 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx + 3 * s, by + bh - 4 * s); g.lineTo(bx - 12 * s, by + bh - 4 * s);
    g.lineTo(bx - 12 * s, by + bh - 26 * s); g.stroke();
    g.strokeStyle = '#7f97ad'; g.lineWidth = 2 * s;
    g.beginPath(); g.moveTo(bx + 3 * s, by + bh - 1 * s); g.lineTo(bx - 12 * s, by + bh - 1 * s); g.stroke();

    // سير ناقل
    const by2 = y - 30 * s;
    g.fillStyle = '#22323f'; rr(g, x - 40 * s, by2, 76 * s, 14 * s, 7 * s); g.fill();
    g.fillStyle = '#3d5367'; rr(g, x - 38 * s, by2 + 2 * s, 72 * s, 5.5 * s, 3 * s); g.fill();
    const off = (el * (st.machLvl >= 2 ? 52 : 34)) % 12;
    for (let i = 0; i < 6; i++) {
      g.fillStyle = '#5d7a92';
      rr(g, x - 37 * s + ((i * 11 * s + off * s) % (68 * s)), by2 + 3 * s, 6 * s, 6.5 * s, 3 * s); g.fill();
    }
    // فتحة خروج ملتحمة بالجسم
    g.fillStyle = '#16232e';
    poly(g, [[x + 34 * s, by2 - 5 * s], [x + 50 * s, by2 - 2 * s], [x + 50 * s, by2 + 13 * s], [x + 34 * s, by2 + 10 * s]], '#16232e');
    g.fillStyle = 'rgba(0,0,0,.35)';
    rr(g, x + 36 * s, by2 + 1 * s, 12 * s, 7 * s, 3 * s); g.fill();
    // لمبة
    const on = st.machRun > 0;
    if (on) {
      const lg = g.createRadialGradient(x + 40 * s, by + 52 * s, 1, x + 40 * s, by + 52 * s, 14 * s);
      lg.addColorStop(0, 'rgba(140,255,190,.7)'); lg.addColorStop(1, 'rgba(140,255,190,0)');
      g.fillStyle = lg; g.beginPath(); g.arc(x + 40 * s, by + 52 * s, 14 * s, 0, 6.2832); g.fill();
    }
    g.fillStyle = on ? '#8dffbc' : '#4a6172';
    g.beginPath(); g.arc(x + 40 * s, by + 52 * s, 5 * s, 0, 6.2832); g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)';
    g.beginPath(); g.arc(x + 38.5 * s, by + 50 * s, 1.6 * s, 0, 6.2832); g.fill();

    // عجلة سير دوّارة
    const wa = el * (on ? 6 : .8);
    g.fillStyle = '#2b3f52'; g.beginPath(); g.arc(x - 40 * s, by2 + 7 * s, 8.5 * s, 0, 6.2832); g.fill();
    g.fillStyle = '#9fb8cc'; g.beginPath(); g.arc(x - 40 * s, by2 + 7 * s, 5.2 * s, 0, 6.2832); g.fill();
    g.strokeStyle = '#3f5568'; g.lineWidth = 1.6 * s;
    for (let i = 0; i < 3; i++) {
      const a2 = wa + i * 2.094;
      g.beginPath(); g.moveTo(x - 40 * s, by2 + 7 * s);
      g.lineTo(x - 40 * s + Math.cos(a2) * 5 * s, by2 + 7 * s + Math.sin(a2) * 5 * s); g.stroke();
    }
  }

  /* ---------------- نار وبراميل ---------------- */
  function drawFire(g, el) {
    const s = K, f = P.fire;
    const pulse = .9 + Math.sin(el * 5) * .08;
    const gl = g.createRadialGradient(f.x, f.y - 8 * s, 4, f.x, f.y - 8 * s, 86 * s * pulse);
    gl.addColorStop(0, 'rgba(255,186,96,.55)');
    gl.addColorStop(.4, 'rgba(255,150,60,.26)');
    gl.addColorStop(1, 'rgba(255,150,60,0)');
    g.save(); g.translate(f.x, f.y - 8 * s); g.scale(1, .55); g.translate(-f.x, -(f.y - 8 * s));
    g.fillStyle = gl; g.beginPath(); g.arc(f.x, f.y - 8 * s, 86 * s * pulse, 0, 6.2832); g.fill();
    g.restore();

    shadow(g, f.x + 3 * s, f.y + 4 * s, 26 * s, 9 * s, .3);
    const bg = g.createLinearGradient(f.x - 15 * s, 0, f.x + 15 * s, 0);
    bg.addColorStop(0, '#5c3a22'); bg.addColorStop(.4, '#96603a'); bg.addColorStop(1, '#4a2d18');
    g.fillStyle = bg; rr(g, f.x - 15 * s, f.y - 26 * s, 30 * s, 28 * s, 4 * s); g.fill();
    g.fillStyle = '#2e1c0e'; rr(g, f.x - 15 * s, f.y - 18 * s, 30 * s, 3.4 * s, 1.5 * s); g.fill();
    rr(g, f.x - 15 * s, f.y - 8 * s, 30 * s, 3.4 * s, 1.5 * s); g.fill();
    g.fillStyle = '#a8734a'; g.beginPath(); g.ellipse(f.x, f.y - 26 * s, 15 * s, 5.4 * s, 0, 0, 6.2832); g.fill();
    g.fillStyle = '#2a1a0d'; g.beginPath(); g.ellipse(f.x, f.y - 26 * s, 12 * s, 4.2 * s, 0, 0, 6.2832); g.fill();
    const fl = n => Math.sin(el * 7 + n) * 3.6 * s;
    g.fillStyle = 'rgba(255,110,30,.95)';
    g.beginPath(); g.moveTo(f.x - 11 * s, f.y - 28 * s);
    g.quadraticCurveTo(f.x - 8 * s + fl(1), f.y - 52 * s, f.x + fl(2) * .6, f.y - 70 * s);
    g.quadraticCurveTo(f.x + 9 * s + fl(3), f.y - 48 * s, f.x + 11 * s, f.y - 28 * s);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,196,81,.98)';
    g.beginPath(); g.moveTo(f.x - 7 * s, f.y - 28 * s);
    g.quadraticCurveTo(f.x + fl(4), f.y - 42 * s, f.x + fl(5) * .5, f.y - 56 * s);
    g.quadraticCurveTo(f.x + 7 * s, f.y - 40 * s, f.x + 7 * s, f.y - 28 * s);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,245,200,.95)';
    g.beginPath(); g.ellipse(f.x, f.y - 34 * s, 4 * s, 8 * s, 0, 0, 6.2832); g.fill();
  }


  function drawTree(g, x, y, sc, el, ph) {
    const sway = Math.sin(el * .8 + ph) * 1.6 * sc;
    shadow(g, x + 3 * sc, y + 2 * sc, 22 * sc, 7 * sc, .18);
    g.fillStyle = '#5b3a1c';
    g.fillRect(x - 2.4 * sc, y - 12 * sc, 4.8 * sc, 13 * sc);
    const layer = (cy, hw, hh, col, snow) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x + sway * (cy / 60), cy - hh);
      g.lineTo(x + hw, cy);
      g.quadraticCurveTo(x, cy + 5 * sc, x - hw, cy);
      g.closePath(); g.fill();
      g.fillStyle = snow;
      g.beginPath();
      g.moveTo(x + sway * (cy / 60), cy - hh);
      g.lineTo(x + hw * .52, cy - hh * .34);
      g.quadraticCurveTo(x, cy - hh * .16, x - hw * .52, cy - hh * .34);
      g.closePath(); g.fill();
    };
    layer(y - 10 * sc, 21 * sc, 34 * sc, '#1f6a52', '#f4fbff');
    layer(y - 28 * sc, 17 * sc, 30 * sc, '#237a5c', '#f4fbff');
    layer(y - 44 * sc, 12.5 * sc, 26 * sc, '#2a8b68', '#fbfeff');
  }

  function drawBarrel(g, x, y, w, h, c1, c2) {
    shadow(g, x + 2, y + 3, w * .8, h * .22, .26);
    const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    gr.addColorStop(0, c2); gr.addColorStop(.35, c1); gr.addColorStop(1, c2);
    g.fillStyle = gr; rr(g, x - w / 2, y - h, w, h, w * .26); g.fill();
    g.fillStyle = 'rgba(0,0,0,.16)';
    rr(g, x - w / 2, y - h * .66, w, h * .1, 2); g.fill();
    rr(g, x - w / 2, y - h * .3, w, h * .1, 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath(); g.ellipse(x - w * .16, y - h * .78, w * .16, h * .1, 0, 0, 6.2832); g.fill();
  }


  function drawCart(g, x, y, s) {
    shadow(g, x + 4 * s, y + 4 * s, 44 * s, 13 * s, .28);
    // صندوق
    const wg = g.createLinearGradient(0, y - 30 * s, 0, y);
    wg.addColorStop(0, '#b07a42'); wg.addColorStop(1, '#7d4e24');
    g.fillStyle = wg;
    poly(g, [[x - 26 * s, y - 4 * s], [x + 18 * s, y - 16 * s], [x + 18 * s, y - 34 * s], [x - 26 * s, y - 22 * s]], '#8a5a2c');
    g.strokeStyle = 'rgba(60,34,14,.45)'; g.lineWidth = 1.4;
    for (let i = 1; i < 3; i++) {
      const t = i / 3;
      g.beginPath(); g.moveTo(x - 26 * s + t * 44 * s, y - 22 * s - t * 12 * s); g.lineTo(x - 26 * s + t * 44 * s, y - 4 * s - t * 12 * s); g.stroke();
    }
    // حمل تلج
    g.fillStyle = '#fdfeff';
    g.beginPath();
    g.moveTo(x - 24 * s, y - 24 * s);
    g.quadraticCurveTo(x - 12 * s, y - 46 * s, x + 6 * s, y - 40 * s);
    g.quadraticCurveTo(x + 18 * s, y - 38 * s, x + 17 * s, y - 26 * s);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(198,226,244,.75)';
    g.beginPath(); g.ellipse(x - 4 * s, y - 28 * s, 13 * s, 3.4 * s, -.1, 0, 6.2832); g.fill();
    // عجل
    const wheel = (wx, wy, r) => {
      g.fillStyle = '#4a3320'; g.beginPath(); g.arc(wx, wy, r, 0, 6.2832); g.fill();
      g.fillStyle = '#c8a06a'; g.beginPath(); g.arc(wx, wy, r * .52, 0, 6.2832); g.fill();
      g.strokeStyle = '#7a5a34'; g.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) { const a = i * .785 + .4; g.beginPath(); g.moveTo(wx - Math.cos(a) * r * .8, wy - Math.sin(a) * r * .8); g.lineTo(wx + Math.cos(a) * r * .8, wy + Math.sin(a) * r * .8); g.stroke(); }
    };
    wheel(x - 18 * s, y - 2 * s, 9 * s);
    wheel(x + 11 * s, y - 12 * s, 7.5 * s);
  }

  function drawRack(g, x, y, s, el) {
    shadow(g, x + 2 * s, y + 3 * s, 30 * s, 9 * s, .24);
    g.strokeStyle = '#8a5a2c'; g.lineWidth = 3.4 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 20 * s, y); g.lineTo(x - 15 * s, y - 44 * s); g.stroke();
    g.beginPath(); g.moveTo(x + 20 * s, y); g.lineTo(x + 15 * s, y - 44 * s); g.stroke();
    g.lineWidth = 3 * s;
    g.beginPath(); g.moveTo(x - 16 * s, y - 42 * s); g.lineTo(x + 16 * s, y - 42 * s); g.stroke();
    g.beginPath(); g.moveTo(x - 17 * s, y - 22 * s); g.lineTo(x + 17 * s, y - 22 * s); g.stroke();
    // سمك معلق
    for (let i = 0; i < 3; i++) {
      const fx = x - 10 * s + i * 10 * s, fy = y - 30 * s + Math.sin(el * 1.6 + i) * 1.2 * s;
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = .9 * s;
      g.beginPath(); g.moveTo(fx, y - 42 * s); g.lineTo(fx, fy - 6 * s); g.stroke();
      g.save(); g.translate(fx, fy); g.rotate(1.5708);
      fishShape(g, 0, 0, 15 * s, i % 2 ? '#8fd0e8' : '#6fb8d8', '#3f7f9e');
      g.restore();
    }
  }

  function drawProps(g, el) {
    const s = K, c = P.crates;
    shadow(g, c.x + 6 * s, c.y + 12 * s, 34 * s, 12 * s, .26);
    const box = (x, y, w, h, col, top, side) => {
      poly(g, [[x, y], [x + w, y - w * .48], [x + w, y - w * .48 - h], [x, y - h]], col);
      poly(g, [[x, y - h], [x + w, y - w * .48 - h], [x + w * .74, y - w * .48 - h - w * .36], [x - w * .26, y - h - w * .36]], top);
      poly(g, [[x + w, y - w * .48], [x + w, y - w * .48 - h], [x + w * .74, y - w * .48 - h - w * .36], [x + w * .74, y - w * .48 - w * .36]], side);
      g.strokeStyle = 'rgba(90,52,20,.45)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x, y - h * .5); g.lineTo(x + w, y - w * .48 - h * .5); g.stroke();
    };
    box(c.x, c.y, 26 * s, 20 * s, '#c08245', '#e0a869', '#8a5220');
    box(c.x + 25 * s, c.y + 9 * s, 22 * s, 17 * s, '#a86a32', '#cf9350', '#7d4a1e');
    drawBarrel(g, c.x - 18 * s, c.y + 4 * s, 18 * s, 24 * s, '#7fa6c9', '#3f6d96');
    drawBarrel(g, P.machine.x - 54 * s, P.machine.y + 26 * s, 16 * s, 21 * s, '#c9a06a', '#8a5b2a');
    drawCart(g, c.x - 92 * s, c.y + 22 * s, s);
    drawBarrel(g, P.machine.x - 12 * s, P.machine.y + 96 * s, 17 * s, 23 * s, '#c9a06a', '#8a5b2a');
    drawBarrel(g, P.machine.x + 12 * s, P.machine.y + 108 * s, 14 * s, 19 * s, '#9fc2dd', '#4c7ea6');
    drawRack(g, P.machine.x - 4 * s, P.machine.y - 100 * s, s, el);
    g.fillStyle = 'rgba(255,255,255,.92)';
    g.beginPath(); g.ellipse(P.yard[3][0] + 40 * s, P.yard[3][1] + 26 * s, 34 * s, 11 * s, 0, 0, 6.2832); g.fill();
    g.fillStyle = 'rgba(196,224,242,.7)';
    g.beginPath(); g.ellipse(P.yard[3][0] + 40 * s, P.yard[3][1] + 30 * s, 28 * s, 7 * s, 0, 0, 6.2832); g.fill();
  }

  /* ---------------- كوم السمك ---------------- */
  function drawPile(g, n) {
    const p = P.pile, s = K;
    if (n <= 0) return;
    const shown = Math.min(n, 20);
    const grow = Math.min(1.24, .92 + shown / 15);
    shadow(g, p.x + 2 * s, p.y + 9 * s, 54 * s * grow, 17 * s * grow, .32);
    const hg = g.createRadialGradient(p.x - 9 * s, p.y - 26 * s, 3, p.x, p.y - 5 * s, 52 * s * grow);
    hg.addColorStop(0, '#ffc48b'); hg.addColorStop(.55, '#ff9a4d'); hg.addColorStop(1, '#d9560f');
    g.fillStyle = hg;
    g.beginPath(); g.ellipse(p.x, p.y - 5 * s, 45 * s * grow, 23 * s * grow, 0, 0, 6.2832); g.fill();
    let k = 0;
    for (let row = 0; row < 5 && k < shown; row++) {
      const cnt = Math.min(5 - row, shown - k);
      for (let c = 0; c < cnt; c++) {
        const px = p.x - (5 - row) * 10.5 * s + (c + (5 - cnt - row) / 2) * 21 * s * grow;
        const py = p.y + 5 * s - row * 13 * s * grow;
        g.save(); g.translate(px, py); g.rotate(-.35 + (k % 3) * .18);
        fishShape(g, 0, 0, (19 + (k % 3) * 2.2) * s * grow, k % 2 ? C.fishB : C.fishA, k % 2 ? C.fishC : C.fishB);
        g.restore();
        k++;
      }
    }
  }
  /* ---------------- الناجي ---------------- */
  const PALS = [
    ['#7fbaff', '#3f86ea', '#1f57b0', '#ffd166'],
    ['#7fe0d4', '#33b8ab', '#1c7f79', '#ff9f5a'],
    ['#b3a6ff', '#7b6be0', '#4c3fa8', '#ffe08a'],
    ['#ffb2a8', '#e8735f', '#a8402f', '#9fe6ff']
  ];
  function drawPerson(g, x, y, k, o) {
    o = o || {};
    const el = o.el || 0;
    g.save(); g.translate(x, y); g.scale(k * (o.face || 1), k);
    const bob = Math.sin(el * 2.1 + x * .04) * 1.5;
    shadow(g, 2, 2, 21, 7, .3);

    g.fillStyle = '#1d2c3d';
    rr(g, -10, -13, 9, 14, 4); g.fill();
    rr(g, 2, -13, 9, 14, 4); g.fill();
    g.fillStyle = '#2c3f55';
    rr(g, -10, -13, 9, 4, 2); g.fill();
    rr(g, 2, -13, 9, 4, 2); g.fill();

    g.fillStyle = '#25436b';
    rr(g, -10, -26, 8.5, 15, 3.5); g.fill();
    rr(g, 2, -26, 8.5, 15, 3.5); g.fill();

    const pal = o.pal || [C.coatA, C.coatB, C.coatC, '#ffd166'];
    const bg = g.createLinearGradient(-16, -50, 16, -14);
    bg.addColorStop(0, pal[0]); bg.addColorStop(.5, pal[1]); bg.addColorStop(1, pal[2]);
    g.fillStyle = bg;
    rr(g, -16, -52 + bob, 32, 30, 12); g.fill();
    g.fillStyle = '#f2f8ff';
    rr(g, -16, -27 + bob, 32, 6, 3); g.fill();
    g.fillStyle = '#123a7c';
    rr(g, -16, -35 + bob, 32, 5, 2.5); g.fill();
    g.fillStyle = pal[3];
    rr(g, -3, -36 + bob, 6, 7, 2); g.fill();

    g.fillStyle = pal[1];
    rr(g, -21, -48 + bob, 7.5, 19, 3.6); g.fill();
    rr(g, 13.5, -48 + bob, 7.5, 19, 3.6); g.fill();
    g.fillStyle = '#f2f8ff';
    g.beginPath(); g.arc(-17.2, -28 + bob, 4.6, 0, 6.2832); g.fill();
    g.beginPath(); g.arc(17.2, -28 + bob, 4.6, 0, 6.2832); g.fill();

    if (o.fish) {
      g.save(); g.translate(17, -34 + bob); g.rotate(.5);
      fishShape(g, 0, 0, 15, C.fishB, C.fishC);
      g.restore();
    }

    g.fillStyle = C.skin;
    g.beginPath(); g.arc(0, -62 + bob, 11.5, 0, 6.2832); g.fill();
    const hg = g.createLinearGradient(0, -76 + bob, 0, -56 + bob);
    hg.addColorStop(0, pal[0]); hg.addColorStop(1, pal[1]);
    g.fillStyle = hg;
    g.beginPath(); g.arc(0, -64 + bob, 12.6, Math.PI * 1.02, Math.PI * 1.98); g.fill();
    rr(g, -13, -67 + bob, 26, 6, 3); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)';
    g.beginPath(); g.arc(-4, -70 + bob, 3.4, 0, 6.2832); g.fill();

    g.fillStyle = C.ink;
    g.beginPath(); g.ellipse(-4.2, -61 + bob, 1.7, 2, 0, 0, 6.2832); g.fill();
    g.beginPath(); g.ellipse(4.2, -61 + bob, 1.7, 2, 0, 0, 6.2832); g.fill();
    g.fillStyle = 'rgba(255,255,255,.9)';
    g.beginPath(); g.arc(-4.7, -62 + bob, .7, 0, 6.2832); g.fill();
    g.beginPath(); g.arc(3.7, -62 + bob, .7, 0, 6.2832); g.fill();
    g.fillStyle = 'rgba(240,140,110,.3)';
    g.beginPath(); g.arc(-7, -57 + bob, 2.6, 0, 6.2832); g.fill();
    g.beginPath(); g.arc(7, -57 + bob, 2.6, 0, 6.2832); g.fill();
    if (o.eat) {
      g.fillStyle = '#c25a3a';
      g.beginPath(); g.ellipse(0, -55 + bob, 3.4, 2.6, 0, 0, 6.2832); g.fill();
    } else {
      g.strokeStyle = '#b9663f'; g.lineWidth = 1.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-2.6, -55.5 + bob); g.quadraticCurveTo(0, -53.6 + bob, 2.6, -55.5 + bob); g.stroke();
    }
    g.fillStyle = '#ff8a3d';
    rr(g, -9, -52 + bob, 18, 5.5, 2.6); g.fill();
    g.fillStyle = '#ffab6d';
    rr(g, -9, -52 + bob, 18, 2.4, 1.2); g.fill();
    g.restore();
  }

  function drawPatience(g, x, y, k, v) {
    if (v >= 1) return;
    const w = 30 * k, h = 5.2 * k, px = x - w / 2, py = y;
    g.fillStyle = 'rgba(10,30,45,.45)';
    rr(g, px - 1, py - 1, w + 2, h + 2, 3.4 * k); g.fill();
    g.fillStyle = '#e9f4fb';
    rr(g, px, py, w, h, 3 * k); g.fill();
    const col = v > .6 ? '#3ddc84' : v > .3 ? '#ffc53d' : '#ff5a4d';
    g.fillStyle = col;
    rr(g, px + w * (1 - v), py, w * v, h, 3 * k); g.fill();
  }

  function drawBubble(g, x, y, k, el) {
    const b = Math.sin(el * 3 + x) * 2.4;
    g.save(); g.translate(x, y + b); g.scale(k, k);
    g.fillStyle = 'rgba(20,50,75,.2)';
    rr(g, -20, -13, 40, 34, 14); g.fill();
    const bg = g.createLinearGradient(0, -18, 0, 16);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#e8f3fb');
    g.fillStyle = bg;
    rr(g, -20, -16, 40, 34, 14); g.fill();
    g.strokeStyle = 'rgba(150,190,215,.8)'; g.lineWidth = 1.2;
    rr(g, -20, -16, 40, 34, 14); g.stroke();
    poly(g, [[-8, 16], [0, 26], [8, 16]], '#ffffff');
    fishShape(g, 0, 0, 21, C.fishB, C.fishC);
    g.restore();
  }

  function drawTag(g, x, y, k, txt, col) {
    g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = 'rgba(20,50,75,.24)';
    rr(g, -19, -10, 46, 30, 10); g.fill();
    g.fillStyle = '#ffffff';
    rr(g, -22, -14, 46, 30, 10); g.fill();
    const bg = g.createLinearGradient(0, -14, 0, 0);
    bg.addColorStop(0, col || '#54d98c'); bg.addColorStop(1, '#2f9e57');
    g.fillStyle = bg;
    rr(g, -22, -14, 46, 12, 6); g.fill();
    g.fillStyle = '#143a2a';
    g.font = '900 14px Cairo, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, 1, 6);
    g.restore();
  }

  /* ---------------- جزيئات وأرقام ---------------- */
  const swim = [], fly = [], rings = [];
  function burst(x, y, kind) {
    if (kind === 'lake') {
      rings.push({ x, y, t: 0, dur: .62 });
      for (let i = 0; i < 2; i++) {
        swim.push({ x: x + rnd(-14, 14), y: y + rnd(6, 26), vx: rnd(-30, 30), vy: rnd(-6, 6), t: 0, life: 2.4 + Math.random(), ph: Math.random() * 6, sz: rnd(9, 13) });
      }
      fly.push({ x0: x, y0: y, t: 0, dur: .58, spin: rnd(-2, 2) });
    }
    const cols = kind === 'lake' ? ['#bff4ff', '#8fe6ff', '#ffffff']
      : kind === 'machine' ? ['#ffd166', '#ffe9a8', '#fff']
        : kind === 'q' ? ['#9df0bb', '#54d98c', '#fff']
          : ['#ffffff', '#d9eefb'];
    for (let i = 0; i < 8; i++) {
      fx.push({
        x, y, vx: rnd(-42, 42), vy: rnd(-90, -26), r: rnd(1.6, 3.6),
        a: 1, c: cols[i % cols.length], g: 210
      });
    }
  }
  function addNum(txt, x, y, col) {
    nums.push({ t: txt, x, y, a: 1, vy: -34, c: col || '#1f8f4a', sz: 17 });
  }
  function drawFx(g, dt, el) {
    // حلقات ماء
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i]; r.t += dt;
      const k = r.t / r.dur;
      if (k >= 1) { rings.splice(i, 1); continue; }
      g.globalAlpha = (1 - k) * .8;
      g.strokeStyle = '#ffffff'; g.lineWidth = 2.4 * (1 - k) + .6;
      g.beginPath(); g.ellipse(r.x, r.y, 8 + k * 34, (8 + k * 34) * .34, 0, 0, 6.2832); g.stroke();
    }
    g.globalAlpha = 1;
    // سمك بيعوم
    for (let i = swim.length - 1; i >= 0; i--) {
      const f = swim[i]; f.t += dt;
      if (f.t > f.life) { swim.splice(i, 1); continue; }
      f.x += f.vx * dt; f.y += Math.sin(f.t * 6 + f.ph) * 10 * dt + f.vy * dt;
      if (f.x < 12 || f.x > W - 12) f.vx *= -1;
      const a = f.t > f.life - .6 ? (f.life - f.t) / .6 : 1;
      g.globalAlpha = Math.max(0, a) * .95;
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.ellipse(f.x, f.y + f.sz * .5, f.sz * 1.1, f.sz * .3, 0, 0, 6.2832); g.fill();
      g.save(); g.translate(f.x, f.y); g.scale(f.vx >= 0 ? 1 : -1, 1); g.rotate(Math.sin(f.t * 7 + f.ph) * .12);
      fishShape(g, 0, 0, f.sz * 2, '#ff8a3d', '#e05a12');
      g.restore();
    }
    g.globalAlpha = 1;
    // سمكة طايرة للحوش
    for (let i = fly.length - 1; i >= 0; i--) {
      const f = fly[i]; f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      if (k >= 1) { fly.splice(i, 1); continue; }
      const e = k * k * (3 - 2 * k);
      const x = f.x0 + (P.pile.x - f.x0) * e;
      const y = f.y0 + (P.pile.y - 26 * K - f.y0) * e - Math.sin(k * Math.PI) * 54 * K;
      g.save(); g.translate(x, y); g.rotate(f.spin * k * 2.2);
      fishShape(g, 0, 0, 15 * K, '#ff9a4d', '#d9560f');
      g.restore();
    }
    for (let i = fx.length - 1; i >= 0; i--) {
      const p = fx[i];
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * 1.5;
      if (p.a <= 0) { fx.splice(i, 1); continue; }
      g.globalAlpha = Math.max(0, p.a);
      g.fillStyle = p.c;
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;
    for (let i = nums.length - 1; i >= 0; i--) {
      const n = nums[i];
      n.y += n.vy * dt; n.vy *= .96; n.a -= dt * .75;
      if (n.a <= 0) { nums.splice(i, 1); continue; }
      g.globalAlpha = Math.max(0, n.a);
      g.font = '900 ' + n.sz + 'px Cairo, system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 3.6; g.strokeStyle = 'rgba(255,255,255,.95)';
      g.strokeText(n.t, n.x, n.y);
      g.fillStyle = n.c;
      g.fillText(n.t, n.x, n.y);
    }
    g.globalAlpha = 1;
    for (let i = smoke.length - 1; i >= 0; i--) {
      const p = smoke[i];
      p.y -= p.v * dt; p.r += 9 * dt; p.a -= dt * .5;
      if (p.a <= 0) { smoke.splice(i, 1); continue; }
      g.globalAlpha = Math.max(0, p.a * .8);
      g.fillStyle = '#e9f2fa';
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;
    // تلج
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 26; i++) {
      const sx = ((i * 137 + el * 11) % (W + 40)) - 20;
      const sy = ((i * 71 + el * (14 + (i % 4) * 8)) % (H + 20));
      g.globalAlpha = .28 + (i % 3) * .18;
      g.beginPath(); g.arc(sx, sy, 1 + (i % 3) * .7, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;
  }

  /* ---------------- الحلقة ---------------- */
  let last = 0;
  function loop(t) {
    raf = requestAnimationFrame(loop);
    t = t || performance.now();
    if (!t0) { t0 = t; last = t; }
    const el = (t - t0) / 1000;
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    if (!ctx || !W) return;
    const g = ctx, st = Game.state;

    g.clearRect(0, 0, W, H);
    drawSky(g, el);
    const ccy = P.yard[0][1] + 178 * K;
    drawTree(g, 12, ccy - 46 * K, .92 * K, el, .3);
    drawTree(g, 42, ccy - 76 * K, 1.06 * K, el, 1.7);
    drawTree(g, 70, ccy - 104 * K, .78 * K, el, 2.9);
    drawTree(g, W - 8, ccy - 42 * K, .9 * K, el, 4.1);
    drawTree(g, W - 38, ccy - 70 * K, 1.02 * K, el, 5.3);
    drawLake(g, el);
    drawGround(g, el);
    drawFire(g, el);
    drawFence(g, P.yard[0], P.yard[1], 12, 42 * K, 0);
    drawFence(g, P.yard[0], P.yard[3], 11, 40 * K, 2);
    drawProps(g, el);

    // الصياد
    (function rod() {
      const a = P.angler, q = K;
      g.strokeStyle = '#6f4423'; g.lineWidth = 3 * q; g.lineCap = 'round';
      g.beginPath(); g.moveTo(a.x + 14 * q, a.y - 46 * q);
      g.quadraticCurveTo(a.x + 46 * q, a.y - 84 * q, a.x + 62 * q, a.y - 44 * q); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.3 * q;
      g.beginPath(); g.moveTo(a.x + 62 * q, a.y - 44 * q);
      g.lineTo(a.x + 70 * q, a.y + 62 * q); g.stroke();
      g.fillStyle = '#ff5a3d';
      g.beginPath(); g.arc(a.x + 62 * q, a.y - 44 * q, 2.6 * q, 0, 6.2832); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(a.x + 70 * q, a.y + 66 * q, 5 * q, 2 * q, .3, 0, 6.2832); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath(); g.ellipse(a.x + 70 * q, a.y + 66 * q, 13 * q, 3.4 * q, 0, 0, 6.2832); g.fill();
    })();
    drawPerson(g, P.angler.x, P.angler.y, K * 1.16, { el, fish: st.raw > 0 });

    drawMachine(g, el);
    drawPile(g, st.fillets);

    // شريط تقدم الماكينة
    if (st.machProg > 0.02) {
      const m = P.machine, s = K;
      const bw = 52 * s, bx = m.x - bw / 2 + 6 * s, by = m.y - 128 * s;
      g.fillStyle = 'rgba(10,30,45,.4)'; rr(g, bx - 1.5, by - 1.5, bw + 3, 10 * s + 3, 5 * s); g.fill();
      g.fillStyle = '#e8f3fb'; rr(g, bx, by, bw, 10 * s, 5 * s); g.fill();
      const pg = g.createLinearGradient(bx, 0, bx + bw, 0);
      pg.addColorStop(0, '#7fe3ff'); pg.addColorStop(1, '#2fa8d8');
      g.fillStyle = pg; rr(g, bx, by, bw * st.machProg, 10 * s, 5 * s); g.fill();
    }

    // الطابور
    const order = [0, 1, 2, 3, 4].sort((a, b) => P.queue[a].y - P.queue[b].y);
    for (const i of order) {
      const q = st.queue[i]; if (!q) continue;
      const p = P.queue[i];
      const sc = 1.12 + (i % 3) * .04;
      drawPerson(g, p.x, p.y, K * sc, { el, eat: q.eat > 0, fish: false, pal: PALS[i % PALS.length] });
      drawPatience(g, p.x, p.y - 82 * K, K * .85, q.pat);
      if (q.need > 0) drawBubble(g, p.x, p.y - 106 * K, K * .78, el);
    }

    drawFence(g, P.yard[1], P.yard[2], 11, 42 * K, 1);
    drawFence(g, P.yard[2], P.yard[3], 11, 40 * K, 3);

    if (st.fillets > 0) drawTag(g, P.pile.x + 8 * K, P.pile.y - 92 * K, K, '+' + (st.fillets * Game.fishValue()), '#54d98c');

    drawFx(g, dt, el);

    // سهم تعليمي
    if (st.tut === 1) {
      const a = P.angler, s = K;
      const bx = a.x + 70 * s, by = a.y + 66 * s;
      const pulse = (el * 1.1) % 1;
      g.strokeStyle = 'rgba(255,255,255,' + (0.85 - pulse * .85) + ')';
      g.lineWidth = 3 * s;
      g.beginPath(); g.ellipse(bx, by, (10 + pulse * 34) * s, (10 + pulse * 34) * s * .38, 0, 0, 6.2832); g.stroke();
      const yy = by - 52 * s + Math.sin(el * 3) * 6 * s;
      g.fillStyle = 'rgba(255,209,102,.97)';
      g.beginPath();
      g.moveTo(bx, yy + 26 * s); g.lineTo(bx - 14 * s, yy); g.lineTo(bx + 14 * s, yy);
      g.closePath(); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.stroke();
    }
  }

  return { init, resize, burst, addNum, get P() { return P; } };
})();
