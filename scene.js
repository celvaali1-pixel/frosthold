'use strict';
/* ======================= مشهد الساحة (iso 2:1) ======================= */
const Scene = (() => {
  let cv, ctx, W = 0, H = 0, dpr = 1, raf = 0, t0 = 0;
  let hits = [], P = {}, K = 1;

  const C = {
    sandHi: '#f8d8c0', sand: '#efc3a5', sandLo: '#dda07e', sandSide: '#bd7f61',
    wood: ['#f5bd74', '#dd954c', '#b4712f'],
    blue: ['#8ac7ff', '#3f86ea', '#1d55ad'], blueDk: '#153f86',
    fish: ['#ffc07d', '#ff8a3d', '#ef5a17'],
    water: '#1ecbdf', waterDeep: '#0a9dc4', foam: '#f4ffff',
    skin: '#ffd3a6', ink: '#152736'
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
    K = Math.min(W / 390, H / 660);
    const cx = W / 2, cy = H * 0.47;
    const s = K * 1.16;
    P = {
      yard: [
        [cx + 4 * s, cy - 208 * s],
        [cx + 162 * s, cy - 26 * s],
        [cx + 40 * s, cy + 244 * s],
        [cx - 162 * s, cy - 26 * s]
      ],
      machine: { x: cx - 50 * s, y: cy + 22 * s },
      pile: { x: cx + 30 * s, y: cy + 102 * s },
      fire: { x: cx - 104 * s, y: cy + 116 * s },
      crates: { x: cx + 88 * s, y: cy - 122 * s },
      angler: { x: cx - 132 * s, y: cy + 196 * s },
      queue: []
    };
    const q = [[86, -64], [98, -4], [102, 56], [96, 110], [86, 152]];
    for (let i = 0; i < 5; i++) P.queue.push({ x: cx + q[i][0] * s, y: cy + q[i][1] * s });

    hits = [
      { id: 'lake', x: P.angler.x, y: P.angler.y - 18 * s, r: 52 * s },
      { id: 'machine', x: P.machine.x + 12 * s, y: P.machine.y - 40 * s, r: 64 * s },
      { id: 'pile', x: P.pile.x, y: P.pile.y - 14 * s, r: 50 * s }
    ];
    for (let i = 0; i < 5; i++) hits.push({ id: 'q' + i, x: P.queue[i].x, y: P.queue[i].y - 42 * s, r: 44 * s });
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

  /* ---------------- أدوات ---------------- */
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
    gr.addColorStop(0, 'rgba(110,110,120,' + (a || .2) + ')');
    gr.addColorStop(1, 'rgba(110,110,120,0)');
    g.save(); g.translate(x, y); g.scale(1, ry / rx); g.fillStyle = gr;
    g.beginPath(); g.arc(0, 0, rx, 0, 6.2832); g.fill(); g.restore();
  }
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------------- خلفية ---------------- */
  function drawBg(g, el) {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#ffffff'); sky.addColorStop(.5, '#eef9ff'); sky.addColorStop(1, '#cfe8f7');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);

    const hill = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.beginPath(); g.moveTo(x - w, y);
      g.bezierCurveTo(x - w * .45, y - h, x + w * .35, y - h * 1.05, x + w, y);
      g.closePath(); g.fill();
    };
    hill(W * .16, H * .34, W * .42, H * .15, 'rgba(178,214,238,.6)');
    hill(W * .84, H * .30, W * .36, H * .12, 'rgba(196,226,244,.55)');

    // ظل أزرق ناعم على التلج حوالين الساحة
    const y0 = P.yard;
    g.save();
    g.globalAlpha = .5;
    poly(g, [[y0[0][0] - 6, y0[0][1] + 26], [y0[1][0] - 4, y0[1][1] + 26], [y0[2][0] + 8, y0[2][1] + 30], [y0[3][0] + 4, y0[3][1] + 30]], 'rgba(150,196,226,.55)');
    g.restore();

    // بحيرة
    const ly = H * .845;
    const shape = () => {
      g.beginPath();
      g.moveTo(-10, ly + 18);
      g.bezierCurveTo(W * .24, ly - 38, W * .56, ly + 28, W + 10, ly - 8);
      g.lineTo(W + 10, H + 10); g.lineTo(-10, H + 10); g.closePath();
    };
    g.fillStyle = C.waterDeep; shape(); g.fill();
    const wg = g.createLinearGradient(0, ly - 34, 0, H);
    wg.addColorStop(0, 'rgba(150,245,255,.95)');
    wg.addColorStop(.35, 'rgba(38,208,228,.9)');
    wg.addColorStop(1, 'rgba(8,140,180,.95)');
    g.fillStyle = wg; shape(); g.fill();
    // رغوة
    g.strokeStyle = C.foam; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-10, ly + 18); g.bezierCurveTo(W * .24, ly - 38, W * .56, ly + 28, W + 10, ly - 8); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.6;
    for (let i = 0; i < 5; i++) {
      const yy = ly + 30 + i * 18 + Math.sin(el * 1.4 + i) * 2;
      g.beginPath(); g.moveTo(W * .06 + i * 6, yy);
      g.quadraticCurveTo(W * .3, yy - 6, W * .58 + i * 3, yy + 3); g.stroke();
    }
    // لمعة
    g.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 4; i++) {
      g.beginPath(); g.ellipse(W * .2 + i * 46, ly + 60 + (i % 2) * 26, 14, 3.4, 0, 0, 6.2832); g.fill();
    }
  }

  /* ---------------- الأرض ---------------- */
  function drawYard(g) {
    const y = P.yard, d = 24 * K;
    shadow(g, (y[0][0] + y[2][0]) / 2 + 8, (y[0][1] + y[2][1]) / 2 + 30, 240 * K, 100 * K, .2);
    poly(g, [y[3], y[2], [y[2][0], y[2][1] + d], [y[3][0], y[3][1] + d]], C.sandSide);
    poly(g, [y[2], y[1], [y[1][0], y[1][1] + d], [y[2][0], y[2][1] + d]], '#b3714f');
    const gr = g.createLinearGradient(y[0][0], y[0][1], y[2][0], y[2][1]);
    gr.addColorStop(0, C.sandHi); gr.addColorStop(.5, C.sand); gr.addColorStop(1, C.sandLo);
    poly(g, y, gr);

    g.save();
    g.beginPath(); g.moveTo(y[0][0], y[0][1]);
    for (let i = 1; i < 4; i++) g.lineTo(y[i][0], y[i][1]);
    g.closePath(); g.clip();
    const cx = (y[0][0] + y[2][0]) / 2, cy = (y[0][1] + y[2][1]) / 2;
    // نتوءات رملية
    g.fillStyle = 'rgba(196,128,96,.35)';
    for (let i = 0; i < 54; i++) {
      const a = (i * 2.399), rad = 16 + (i * 41) % 170;
      const px = cx + Math.cos(a) * rad * 1.35, py = cy + Math.sin(a) * rad * .52;
      g.beginPath(); g.ellipse(px, py, 4 + (i % 4) * 2.2, 1.8 + (i % 3), 0, 0, 6.2832); g.fill();
    }
    // بقع تلج مداس
    g.fillStyle = 'rgba(255,252,248,.7)';
    for (let i = 0; i < 7; i++) {
      const a = i * 1.9, rad = 30 + (i * 47) % 130;
      g.beginPath(); g.ellipse(cx + Math.cos(a) * rad * 1.3, cy + Math.sin(a) * rad * .5, 30 - i * 2.4, 10 - i * .7, 0, 0, 6.2832); g.fill();
    }
    // مسار أقدام بين الماكينة والطابور
    g.fillStyle = 'rgba(180,116,84,.28)';
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      g.beginPath();
      g.ellipse(lerp(cx - 20, cx + 70, t), lerp(cy + 90, cy + 30, t), 3.4, 2.2, .3, 0, 6.2832); g.fill();
    }
    g.restore();
  }

  /* ---------------- السور ---------------- */
  function fence(g, a, b, n, hgt) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
    }
    for (let pass = 0; pass < 2; pass++) {
      const off = pass ? hgt * .74 : hgt * .36;
      g.strokeStyle = pass ? '#b4712f' : '#d08c46';
      g.lineWidth = 6 * K; g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (i === 0) g.moveTo(p[0], p[1] - off); else g.lineTo(p[0], p[1] - off);
      }
      g.stroke();
    }
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      const h = hgt * (0.94 + 0.14 * Math.sin(i * 1.9));
      g.fillStyle = 'rgba(140,96,66,.22)';
      g.beginPath(); g.ellipse(x + 5 * K, y + 2 * K, 9 * K, 3.6 * K, 0, 0, 6.2832); g.fill();
      const w = 15 * K;
      const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      gr.addColorStop(0, C.wood[2]); gr.addColorStop(.32, C.wood[0]); gr.addColorStop(.72, C.wood[1]); gr.addColorStop(1, C.wood[2]);
      g.fillStyle = gr;
      rr(g, x - w / 2, y - h, w, h, w * .45); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(x, y - h + 1.5 * K, w * .58, w * .27, 0, 0, 6.2832); g.fill();
    }
  }

  /* ---------------- ضوء النار على الأرض ---------------- */
  function fireGlow(g, el) {
    const f = P.fire, s = K;
    const pulse = .92 + Math.sin(el * 5) * .06;
    const gr = g.createRadialGradient(f.x, f.y - 6 * s, 4, f.x, f.y - 6 * s, 78 * s * pulse);
    gr.addColorStop(0, 'rgba(255,178,86,.5)');
    gr.addColorStop(.45, 'rgba(255,150,60,.24)');
    gr.addColorStop(1, 'rgba(255,150,60,0)');
    g.save(); g.translate(f.x, f.y - 6 * s); g.scale(1, .58); g.translate(-f.x, -(f.y - 6 * s));
    g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y - 6 * s, 78 * s * pulse, 0, 6.2832); g.fill();
    g.restore();
  }

  /* ---------------- الماكينة ---------------- */
  function drawMachine(g, el) {
    const s = K, m = P.machine, x = m.x, y = m.y;
    g.save(); g.translate(x, y); g.scale(1.34, 1.34); g.translate(-x, -y);
    shadow(g, x + 12 * s, y + 14 * s, 68 * s, 22 * s, .3);

    const bw = 82 * s, bh = 68 * s, bx = x - 42 * s, by = y - 88 * s;
    // وش جانبي + سقف
    poly(g, [[bx + bw, by], [bx + bw + 20 * s, by + 12 * s], [bx + bw + 20 * s, by + bh - 4 * s], [bx + bw, by + bh]], C.blueDk);
    poly(g, [[bx, by], [bx + 20 * s, by - 12 * s], [bx + bw + 20 * s, by - 12 * s], [bx + bw, by]], C.blue[0]);
    // جسم
    const gb = g.createLinearGradient(bx, by, bx + bw, by + bh);
    gb.addColorStop(0, '#9ad0ff'); gb.addColorStop(.42, C.blue[1]); gb.addColorStop(1, C.blueDk);
    rr(g, bx, by, bw, bh, 12 * s); g.fillStyle = gb; g.fill();
    // ألواح وبراغي
    g.strokeStyle = 'rgba(10,40,90,.35)'; g.lineWidth = 2 * s;
    g.beginPath(); g.moveTo(bx + 4 * s, by + bh * .55); g.lineTo(bx + bw - 4 * s, by + bh * .55); g.stroke();
    g.fillStyle = 'rgba(240,250,255,.75)';
    [[bx + 7, by + 7], [bx + bw - 7, by + 7], [bx + 7, by + bh - 7], [bx + bw - 7, by + bh - 7]].forEach(p => {
      g.beginPath(); g.arc(p[0] * 1, p[1] * 1, 2.2 * s, 0, 6.2832); g.fill();
    });
    // شباك دافي
    const wg = g.createLinearGradient(bx + 10 * s, by + 14 * s, bx + 10 * s, by + 34 * s);
    wg.addColorStop(0, '#ffd79a'); wg.addColorStop(1, '#ff9f45');
    g.fillStyle = wg; rr(g, bx + 10 * s, by + 14 * s, 24 * s, 20 * s, 5 * s); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; rr(g, bx + 12 * s, by + 16 * s, 8 * s, 15 * s, 3 * s); g.fill();
    // شارة المستوى
    const lv = Game.state.level;
    g.fillStyle = '#ffd166'; rr(g, bx + bw - 30 * s, by + 12 * s, 24 * s, 20 * s, 6 * s); g.fill();
    g.fillStyle = '#7a4a00'; g.font = '900 ' + (12 * s) + 'px Cairo, system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('L' + lv, bx + bw - 18 * s, by + 23 * s);
    // قمع استقبال
    poly(g, [[x - 14 * s, by - 34 * s], [x + 30 * s, by - 34 * s], [x + 16 * s, by - 4 * s], [x + 2 * s, by - 4 * s]], '#dceaf6');
    poly(g, [[x - 14 * s, by - 34 * s], [x + 30 * s, by - 34 * s], [x + 28 * s, by - 44 * s], [x - 12 * s, by - 44 * s]], '#f4fbff');
    poly(g, [[x - 14 * s, by - 34 * s], [x - 12 * s, by - 44 * s], [x + 2 * s, by - 36 * s], [x + 2 * s, by - 26 * s]], '#a9c6dd');
    // ماسورة
    g.strokeStyle = '#c2d7e8'; g.lineWidth = 6 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx + bw - 4 * s, by + 40 * s); g.lineTo(bx + bw - 4 * s, by - 20 * s); g.lineTo(bx + bw - 22 * s, by - 20 * s); g.stroke();
    // سير ناقل يمين
    g.fillStyle = '#22323f'; rr(g, x - 6 * s, y - 26 * s, 76 * s, 15 * s, 7 * s); g.fill();
    g.fillStyle = '#4a6377';
    const off = (el * 44) % 12;
    for (let i = 0; i < 7; i++) { rr(g, x - 3 * s + ((i * 11 * s + off * s) % (70 * s)), y - 23 * s, 7 * s, 9 * s, 3 * s); g.fill(); }
    // فتحة خروج
    g.fillStyle = '#101f2b'; rr(g, x + 52 * s, y - 34 * s, 22 * s, 24 * s, 6 * s); g.fill();
    // لمبة
    const on = Game.state.machineOn;
    if (on) { g.fillStyle = 'rgba(140,255,190,.45)'; g.beginPath(); g.arc(x + 34 * s, by + 46 * s, 13 * s, 0, 6.2832); g.fill(); }
    g.fillStyle = on ? '#9dffc6' : '#5c7183';
    g.beginPath(); g.arc(x + 34 * s, by + 46 * s, 5.5 * s, 0, 6.2832); g.fill();
    g.restore();
  }

  /* ---------------- برميل النار ---------------- */
  function drawFire(g, el) {
    const s = K, f = P.fire;
    shadow(g, f.x, f.y + 6 * s, 26 * s, 10 * s, .22);
    g.fillStyle = '#8a5b3a';
    rr(g, f.x - 15 * s, f.y - 24 * s, 30 * s, 26 * s, 4 * s); g.fill();
    g.fillStyle = '#a26c46';
    g.beginPath(); g.ellipse(f.x, f.y - 24 * s, 15 * s, 5.4 * s, 0, 0, 6.2832); g.fill();
    g.fillStyle = '#6f4526';
    rr(g, f.x - 15 * s, f.y - 16 * s, 30 * s, 3 * s, 1.5 * s); g.fill();
    const fl = (n) => Math.sin(el * 6 + n) * 3.4 * s;
    g.fillStyle = '#ff8a2b';
    g.beginPath(); g.moveTo(f.x - 11 * s, f.y - 26 * s);
    g.quadraticCurveTo(f.x - 7 * s + fl(1), f.y - 46 * s, f.x, f.y - 62 * s + fl(2));
    g.quadraticCurveTo(f.x + 8 * s + fl(3), f.y - 44 * s, f.x + 11 * s, f.y - 26 * s);
    g.closePath(); g.fill();
    g.fillStyle = '#ffc451';
    g.beginPath(); g.moveTo(f.x - 6 * s, f.y - 26 * s);
    g.quadraticCurveTo(f.x + fl(4), f.y - 38 * s, f.x, f.y - 50 * s + fl(5));
    g.quadraticCurveTo(f.x + 6 * s, f.y - 36 * s, f.x + 6 * s, f.y - 26 * s);
    g.closePath(); g.fill();
  }

  /* ---------------- صناديق ---------------- */
  function drawCrates(g) {
    const s = K, c = P.crates;
    shadow(g, c.x, c.y + 12 * s, 34 * s, 13 * s, .2);
    const box = (x, y, w, h, col, top) => {
      poly(g, [[x, y], [x + w, y - w * .5], [x + w, y - w * .5 - h], [x, y - h]], col);
      poly(g, [[x, y - h], [x + w, y - w * .5 - h], [x + w * .72, y - w * .5 - h - w * .38], [x - w * .28, y - h - w * .38]], top);
      poly(g, [[x + w, y - w * .5], [x + w, y - w * .5 - h], [x + w * .72, y - w * .5 - h - w * .38], [x + w * .72, y - w * .5 - w * .38]], '#a97a4e');
    };
    box(c.x, c.y, 28 * s, 22 * s, '#dba463', '#f2c68e');
    box(c.x + 26 * s, c.y + 9 * s, 24 * s, 19 * s, '#c98f4e', '#e8b578');
    // برميل جنبها
    g.fillStyle = '#7fa6c9'; rr(g, c.x - 20 * s, c.y - 30 * s, 22 * s, 30 * s, 7 * s); g.fill();
    g.fillStyle = '#a9c8e2'; g.beginPath(); g.ellipse(c.x - 9 * s, c.y - 30 * s, 11 * s, 4 * s, 0, 0, 6.2832); g.fill();
  }

  /* ---------------- سمكة ---------------- */
  function drawFish(g, x, y, s, rot, c) {
    g.save(); g.translate(x, y); g.rotate(rot);
    const gr = g.createLinearGradient(0, -s * .5, 0, s * .5);
    gr.addColorStop(0, C.fish[0]); gr.addColorStop(1, c || C.fish[1]);
    poly(g, [[s * .46, 0], [s * .86, -s * .32], [s * .82, s * .32]], c || C.fish[2]);
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(0, 0, s * .6, s * .34, 0, 0, 6.2832); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)';
    g.beginPath(); g.ellipse(-s * .04, -s * .12, s * .3, s * .1, -.2, 0, 6.2832); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(-s * .32, -s * .07, s * .11, 0, 6.2832); g.fill();
    g.fillStyle = C.ink;
    g.beginPath(); g.arc(-s * .34, -s * .07, s * .055, 0, 6.2832); g.fill();
    g.restore();
  }

  /* ---------------- كوم السمك ---------------- */
  function drawPile(g, n) {
    const p = P.pile, s = K;
    if (n <= 0) return;
    const shown = Math.min(n, 22);
    const grow = Math.min(1.25, .8 + shown / 12);
    shadow(g, p.x, p.y + 10 * s, 54 * s * grow, 18 * s * grow, .24);
    // كومة برتقالية
    const hg = g.createRadialGradient(p.x - 10 * s, p.y - 16 * s, 4, p.x, p.y - 6 * s, 46 * s * grow);
    hg.addColorStop(0, '#ffb271'); hg.addColorStop(.6, '#ff8a3d'); hg.addColorStop(1, '#e2561a');
    g.fillStyle = hg;
    g.beginPath(); g.ellipse(p.x, p.y - 2 * s, 40 * s * grow, 15 * s * grow, 0, 0, 6.2832); g.fill();
    // سمك فوق الكومة
    let k = 0;
    for (let row = 0; row < 5 && k < shown; row++) {
      const cnt = Math.min(5 - row, shown - k);
      for (let c = 0; c < cnt; c++) {
        const px = p.x - (5 - row) * 9.5 * s + (c + (5 - cnt - row) / 2) * 19 * s;
        const py = p.y + 8 * s - row * 12 * s;
        drawFish(g, px, py, (23 + (k % 3) * 2.5) * s, -0.5 + (k % 3) * 0.24, k % 2 ? C.fish[1] : C.fish[2]);
        k++;
      }
    }
  }

  /* ---------------- ناجي ---------------- */
  function drawSurvivor(g, x, y, k, eatAnim, el, dir) {
    g.save(); g.translate(x, y); g.scale(k * (dir || 1), k);
    shadow(g, 0, 2, 20, 7, .24);
    const bob = Math.sin(el * 2.2 + x * .05) * 1.6;
    // رجلين
    g.fillStyle = '#26374d';
    rr(g, -9, -16, 7.5, 16, 3.6); g.fill();
    rr(g, 2.5, -16, 7.5, 16, 3.6); g.fill();
    // معطف سميك
    const bg = g.createLinearGradient(0, -46, 0, -12);
    bg.addColorStop(0, '#8cc3ff'); bg.addColorStop(.55, '#3f86ea'); bg.addColorStop(1, '#1d55ad');
    g.fillStyle = bg;
    rr(g, -15, -46 + bob, 30, 34, 14); g.fill();
    // ياقة
    g.fillStyle = '#eaf4ff';
    rr(g, -9, -47 + bob, 18, 7, 3.5); g.fill();
    // حزام
    g.fillStyle = '#153f86';
    rr(g, -15, -28 + bob, 30, 6, 3); g.fill();
    // دراعات
    g.fillStyle = '#3576d8';
    rr(g, -20, -42 + bob, 7.5, 21, 3.8); g.fill();
    rr(g, 12.5, -42 + bob, 7.5, 21, 3.8); g.fill();
    // إيدين
    g.fillStyle = C.skin;
    g.beginPath(); g.arc(-16.2, -21 + bob, 4.2, 0, 6.2832); g.fill();
    g.beginPath(); g.arc(16.2, -21 + bob, 4.2, 0, 6.2832); g.fill();
    // راس
    g.fillStyle = C.skin;
    g.beginPath(); g.arc(0, -56 + bob, 11.5, 0, 6.2832); g.fill();
    // هود
    g.fillStyle = '#4f8ff0';
    g.beginPath(); g.arc(0, -58 + bob, 12.2, Math.PI * 1.0, Math.PI * 2.0); g.fill();
    rr(g, -12.6, -61 + bob, 25.2, 6, 3); g.fill();
    // وش
    g.fillStyle = C.ink;
    g.beginPath(); g.arc(-4, -55 + bob, 1.6, 0, 6.2832); g.fill();
    g.beginPath(); g.arc(4, -55 + bob, 1.6, 0, 6.2832); g.fill();
    g.fillStyle = 'rgba(240,140,110,.35)';
    g.beginPath(); g.arc(-6.5, -51 + bob, 2.4, 0, 6.2832); g.fill();
    g.beginPath(); g.arc(6.5, -51 + bob, 2.4, 0, 6.2832); g.fill();
    if (eatAnim) {
      g.fillStyle = '#ff8a3d';
      g.beginPath(); g.arc(0, -49 + bob, 5, 0, 6.2832); g.fill();
    }
    g.restore();
  }

  function bubble(g, x, y, k, el) {
    const b = Math.sin(el * 3) * 2.2;
    g.save(); g.translate(x, y + b); g.scale(k, k);
    g.fillStyle = 'rgba(60,90,120,.18)';
    rr(g, -20, -14, 40, 34, 14); g.fill();
    g.fillStyle = '#ffffff';
    rr(g, -20, -17, 40, 34, 14); g.fill();
    poly(g, [[-8, 15], [0, 25], [8, 15]], '#ffffff');
    drawFish(g, 0, -1, 21, -0.28, C.fish[1]);
    g.restore();
  }

  function tag(g, x, y, k, txt, col) {
    g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = 'rgba(30,60,90,.22)';
    rr(g, -18, -9, 44, 28, 9); g.fill();
    g.fillStyle = '#ffffff';
    rr(g, -21, -13, 44, 28, 9); g.fill();
    g.fillStyle = col || '#2f9e57';
    rr(g, -21, -13, 44, 10, 5); g.fill();
    g.fillStyle = C.ink;
    g.font = '900 14px Cairo, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, 1, 5);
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
    fireGlow(g, el);
    fence(g, P.yard[0], P.yard[1], 13, 44 * K);
    fence(g, P.yard[0], P.yard[3], 12, 42 * K);
    drawCrates(g);
    drawFire(g, el);
    (function rod() {
      const a = P.angler, q = K;
      g.strokeStyle = '#8a5b3a'; g.lineWidth = 2.8 * q; g.lineCap = 'round';
      g.beginPath(); g.moveTo(a.x + 14 * q, a.y - 42 * q);
      g.quadraticCurveTo(a.x + 44 * q, a.y - 74 * q, a.x + 58 * q, a.y - 40 * q); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.3 * q;
      g.beginPath(); g.moveTo(a.x + 58 * q, a.y - 40 * q); g.lineTo(a.x + 62 * q, a.y + 16 * q); g.stroke();
      g.fillStyle = '#ff8a3d';
      g.beginPath(); g.ellipse(a.x + 62 * q, a.y + 20 * q, 6 * q, 3 * q, .3, 0, 6.2832); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(a.x + 62 * q, a.y + 20 * q, 2 * q, 1 * q, .3, 0, 6.2832); g.fill();
    })();
    drawSurvivor(g, P.angler.x, P.angler.y, K * 1.2, false, el, 1);
    drawMachine(g, el);
    drawPile(g, Game.state.fillets);
    const order = [0,1,2,3,4].sort((a,b) => P.queue[a].y - P.queue[b].y);
    for (const i of order) {
      const q = Game.state.queue[i]; if (!q) continue;
      const p = P.queue[i];
      drawSurvivor(g, p.x, p.y, K * 1.16, q.eat > 0, el, -1);
    }
    for (let i = 0; i < 5; i++) {
      const q = Game.state.queue[i]; if (!q || !q.need) continue;
      const p = P.queue[i];
      bubble(g, p.x - 60 * K, p.y - 80 * K, K * 1.06, el);
    }
    fence(g, P.yard[1], P.yard[2], 11, 42 * K);
    fence(g, P.yard[2], P.yard[3], 11, 40 * K);
    if (Game.state.fillets > 0) tag(g, P.pile.x + 6 * K, P.pile.y - 96 * K, K, '+' + Game.state.fillets * 5, '#2f9e57');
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
