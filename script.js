/* ==========================================================================
   ARQ1.A Diseño y Construcción — script.js
   Sin librerías. Un solo bucle rAF. Todo el contenido es visible por defecto:
   los efectos solo lo mejoran y cada revelado tiene respaldo por geometría.
   ========================================================================== */
(function () {
  'use strict';

  /* ---- Datos de contacto: UNA sola constante para WhatsApp ---- */
  const WHATSAPP = "526624234729";
  const TEL2 = "526624636736";

  const doc = document.documentElement;
  doc.classList.add('js');
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.prototype.slice.call((c || document).querySelectorAll(s));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ramp = (x, a, b) => clamp((x - a) / (b - a));
  const easeIO = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const safe = (fn, name) => { try { fn(); } catch (err) { if (window.console) console.warn('[ARQ1.A] ' + (name || '') + ':', err); } };
  const pad = (n, l) => String(n).padStart(l, '0');

  let vw = window.innerWidth, vh = window.innerHeight;
  let scrollY = window.scrollY, lastScrollY = scrollY;
  let ready = false;
  const pointer = { tx: 0, ty: 0, x: 0, y: 0, cx: -100, cy: -100 };

  /* ======================================================================
     1 · WhatsApp
     ====================================================================== */
  safe(function () {
    const year = $('#year'); if (year) year.textContent = new Date().getFullYear();
    if (!WHATSAPP) {
      const fl = $('#waFloat'); if (fl) fl.classList.add('is-off');
      return;
    }
    $$('[data-wa]').forEach(function (a) {
      const msg = a.getAttribute('data-msg') || 'Hola ARQ1.A, vi su página y quiero cotizar mi obra.';
      a.setAttribute('href', 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg));
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });
    const t2 = $('#tel2Link'); if (t2 && TEL2) t2.setAttribute('href', 'https://wa.me/' + TEL2);
  }, 'whatsapp');

  /* ======================================================================
     2 · Cargador (≤ 2.3 s) y arranque
     ====================================================================== */
  const loader = $('#loader');
  const t0 = performance.now();
  let loaderState = 0; // 0 cargando · 1 saliendo · 2 fuera
  function setReady() {
    if (ready) return; ready = true;
    doc.classList.remove('is-loading'); doc.classList.add('is-ready');
    heroStart = performance.now();
    $$('#inicio [data-reveal]').forEach(function (el) { el.classList.add('in'); });
  }
  function finishLoader() {
    if (loaderState === 2) return; loaderState = 2;
    if (loader) { loader.classList.add('is-leaving', 'is-out'); setTimeout(function () { loader.classList.add('is-done'); }, 900); }
    setReady();
  }
  function loaderTick(now) {
    if (loaderState !== 0 || !loader) return;
    const el = now - t0;
    const pct = Math.min(100, Math.round(el / 1500 * 100));
    const pc = $('#loaderPct'), lb = $('#loaderLabel');
    if (pc) pc.textContent = pad(pct, 3);
    if (lb) lb.textContent = pct < 34 ? 'Trazando ejes' : pct < 68 ? 'Calculando cargas' : 'Levantando muros';
    if (el >= 1550) {
      loaderState = 1;
      loader.classList.add('is-leaving');
      setTimeout(function () { loader.classList.add('is-out'); setReady(); }, 180);
      setTimeout(function () { loader.classList.add('is-done'); loaderState = 2; }, 1100);
    }
  }
  setTimeout(finishLoader, 2300); // tope duro
  if (!loader) setReady();

  /* ======================================================================
     3 · Revelado con IntersectionObserver + respaldo por geometría
     ====================================================================== */
  const revealEls = $$('[data-reveal],[data-in]');
  function show(el) { el.classList.add('in'); }
  safe(function () {
    // los hijos del hero se revelan al terminar el cargador
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      revealEls.forEach(function (el) { if (!el.closest('#inicio')) io.observe(el); });
    }
  }, 'reveal');
  function geoReveal() {
    revealEls.forEach(function (el) {
      if (el.classList.contains('in')) return;
      if (el.closest('#inicio') && !ready) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) show(el);
    });
  }
  setTimeout(geoReveal, 2000);
  setTimeout(function () { revealEls.forEach(show); }, 5000);

  /* ======================================================================
     4 · Header, menú móvil
     ====================================================================== */
  const header = $('#siteHeader'), burger = $('#burger'), menu = $('#menu');
  function setMenu(open) {
    if (!menu || !burger) return;
    menu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    doc.classList.toggle('menu-open', open);
    doc.style.overflow = open ? 'hidden' : '';
  }
  safe(function () {
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }, 'menu');

  /* ======================================================================
     5 · Cursor retícula, parallax de puntero
     ====================================================================== */
  const cursor = $('#cursor');
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  safe(function () {
    window.addEventListener('pointermove', function (e) {
      pointer.tx = (e.clientX / vw) * 2 - 1; pointer.ty = (e.clientY / vh) * 2 - 1;
      pointer.cx = e.clientX; pointer.cy = e.clientY;
      if (cursor && finePointer) cursor.classList.add('on');
    }, { passive: true });
    window.addEventListener('deviceorientation', function (e) {
      if (finePointer || e.gamma == null) return;
      pointer.tx = clamp(e.gamma / 30, -1, 1); pointer.ty = clamp((e.beta - 45) / 30, -1, 1);
    });
    if (cursor && finePointer) {
      const lab = $('#cursorLabel');
      document.addEventListener('pointerover', function (e) {
        const t = e.target.closest ? e.target.closest('a,button,[data-cursor],summary,.card') : null;
        if (!t) { cursor.classList.remove('is-big', 'has-label'); return; }
        let txt = t.getAttribute('data-cursor') || (t.classList.contains('card') ? 'Ver' : (t.tagName === 'A' || t.tagName === 'BUTTON' || t.tagName === 'SUMMARY') ? 'Abrir' : '');
        lab.textContent = txt; cursor.classList.add('is-big'); cursor.classList.toggle('has-label', !!txt);
      });
      document.addEventListener('mouseleave', function () { cursor.classList.remove('on'); });
    }
  }, 'cursor');

  /* ======================================================================
     6 · Motor «Casa isométrica» (canvas 2D)
     ====================================================================== */
  const PAL = { top: '#FFFFFF', front: '#E9E1D2', side: '#D7CCB8', glass: '#1B2430', warm: '#FFC98A', or: '#FF5B1F', ink: '#0B0B0D', paper: '#F4F1EA' };
  const bx = function (x0, y0, z0, x1, y1, z1) { return { x0: x0, y0: y0, z0: z0, x1: x1, y1: y1, z1: z1 }; };
  const FQ = function (u0, u1, z0, z1, o) { o = o || 0; return [[9 + o, 12 - u0, z0], [9 + o, 12 - u1, z0], [9 + o, 12 - u1, z1], [9 + o, 12 - u0, z1]]; };
  const SQ = function (x0, x1, z0, z1) { return [[x0, 12.02, z0], [x1, 12.02, z0], [x1, 12.02, z1], [x0, 12.02, z1]]; };
  const finBoxes = [6.6, 8, 9.4, 10.8].map(function (u) { const y = 12 - u; return bx(9, y - .125, .3, 9.3, y + .125, 3.1); });
  const PARTS = [
    { id: 'slab', boxes: [bx(-.4, -.4, 0, 9.4, 12.4, .3)], l: { e: [0, .9], f: [8.5, 9.2] }, s: { e: [.12, .28], f: [.8, .84] } },
    { id: 'walls', boxes: [bx(0, 0, .3, 9, 12, 3.4)], l: { e: [.9, 2.1], f: [8.8, 9.8] }, s: { e: [.5, .6], f: [.8, .87] },
      det: [{ q: FQ(6.2, 11.2, .3, 2.9, .02), st: 'dark' }, { q: FQ(.8, 3.6, 1, 2.6, .02), st: 'glass' }, { q: SQ(1.5, 3.6, 1, 2.6), st: 'glass' }, { q: SQ(5.4, 7.5, 1, 2.6), st: 'glass' }] },
    { id: 'fins', boxes: finBoxes, l: { e: [2, 2.6], f: [9.4, 9.9] }, s: { e: [.6, .63], f: [.84, .88] } },
    { id: 'mezz', boxes: [bx(-.2, -.2, 3.4, 9.5, 12.2, 3.7)], l: { e: [2.1, 2.7], f: [9.6, 10.1] }, s: { e: [.6, .64], f: [.84, .88] } },
    { id: 'volB', boxes: [bx(0, 0, 3.7, 9, 9, 6.7)], l: { e: [2.6, 3.5], f: [10, 11] }, s: { e: [.64, .68], f: [.87, .92] },
      det: [{ q: FQ(3.6, 6.4, 4.4, 6.2, .02), st: 'glass' }, { q: FQ(7, 11.5, 3.9, 6.5, .02), st: 'stone' }] },
    { id: 'volC', boxes: [bx(0, 9, 3.7, 9, 12, 5.9)], l: { e: [3, 3.8], f: [10.6, 11.2] }, s: { e: [.65, .68], f: [.88, .92] },
      det: [{ q: FQ(.6, 2.4, 4.3, 5.4, .02), st: 'glass' }, { q: SQ(1.5, 4.5, 4.3, 5.4), st: 'glass' }] },
    { id: 'roofC', boxes: [bx(-.25, 8.9, 5.9, 9.25, 12.25, 6.15)], l: { e: [3.4, 4], f: [11.2, 11.8] }, s: { e: [.66, .68], f: [.9, .94] },
      det: [{ q: FQ(.1, 2.9, 6.15, 6.95, .02), st: 'rail' }] },
    { id: 'roofB', boxes: [bx(-.25, -.25, 6.7, 9.25, 9.25, 6.95)], l: { e: [3.6, 4.5], f: [11, 11.7] }, s: { e: [.66, .68], f: [.9, .95] } }
  ];
  const COLS = (function () {
    const a = [];
    [.3, 8.7].forEach(function (x) { [.3, 4.1, 7.9, 11.7].forEach(function (y) { a.push([x, y, .3, 3.4]); }); });
    [.3, 8.7].forEach(function (x) { [.3, 4.5, 8.7].forEach(function (y) { a.push([x, y, 3.7, 6.7]); }); });
    return a;
  })();
  const INSTA_E = [[8.7, 11.3, .9], [8.7, 6, .9], [8.7, 6, 2.6], [8.7, 1, 2.6], [8.7, 1, 4.5], [8.7, 7, 4.5], [8.7, 7, 6.2]];
  const INSTA_E2 = [[1, 11.7, .9], [6, 11.7, .9], [6, 11.7, 2.4], [8.5, 11.7, 2.4]];
  const INSTA_H = [[.4, 10, .4], [.4, 10, 3.5], [.4, 4, 3.5], [.4, 4, 6.2], [.4, 1, 6.2]];
  const COTAS = [
    { a: [9, 12, 0], b: [9, 0, 0], o: [2.2, 0, 0], t: '12.00' },
    { a: [0, 12, 0], b: [9, 12, 0], o: [0, 2.2, 0], t: '9.00' },
    { a: [9, 0, .3], b: [9, 0, 3.4], o: [1.8, 0, 0], t: '3.40' },
    { a: [0, 12, 0], b: [0, 12, 6.7], o: [0, 2, 0], t: 'N+6.70' }
  ];
  const BLOCKS = [[10.4, 1.5], [11.2, 3.4], [10.6, 5.5], [11.4, 7.6], [10.5, 9.6], [11.3, 11.2], [1.5, 13.3], [3.6, 13.8], [5.7, 13.2], [7.8, 13.9], [9.6, 13.4], [12, 13.3]];
  const FORMULAS = ['ΣF=0', 'M=wL²/8', 'ΣM=0'];

  function Casa(canvas, opt) {
    this.c = canvas; this.ctx = canvas.getContext('2d');
    this.mode = opt.mode; this.dark = opt.theme === 'dark';
    this.visible = false; this.az = 0; this.tip = null;
    this.dust = [];
    for (let i = 0; i < 40; i++) this.dust.push({ x: Math.random(), y: Math.random(), vx: (Math.random() - .5) * .012, vy: -Math.random() * .01 - .002, s: 1.5 + Math.random() * 2, a: .15 + Math.random() * .25 });
    this.resize();
  }
  Casa.prototype.resize = function () {
    const r = this.c.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(10, r.width); this.h = Math.max(10, r.height);
    this.c.width = Math.round(this.w * this.dpr); this.c.height = Math.round(this.h * this.dpr);
    this.S = Math.min(this.w / 19.5, this.h / 18.5);
  };
  Casa.prototype.proj = function (x, y, z) {
    const a = this.az, dx = x - 4.5, dy = y - 6;
    const rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a);
    return [this.ox + (rx - ry) * .866 * this.S, this.oy + (rx + ry) * .5 * this.S - (z - 3.2) * this.S];
  };
  Casa.prototype.P = function (p) { return this.proj(p[0], p[1], p[2]); };
  Casa.prototype.poly = function (pts, fill) {
    const c = this.ctx; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
  };
  Casa.prototype.strokeCol = function (fa) { return (this.dark && fa < .5) ? PAL.paper : PAL.ink; };

  Casa.prototype.drawBox = function (b, e, f, fm, em) {
    const c = this.ctx, P = this.proj.bind(this);
    const A = P(b.x0, b.y1, b.z0), B = P(b.x1, b.y1, b.z0), C = P(b.x1, b.y0, b.z0);
    const A2 = P(b.x0, b.y1, b.z1), B2 = P(b.x1, b.y1, b.z1), C2 = P(b.x1, b.y0, b.z1), D2 = P(b.x0, b.y0, b.z1);
    const fa = f * fm;
    if (fa > .002) {
      c.globalAlpha = fa;
      this.poly([D2, C2, B2, A2], PAL.top);
      this.poly([C, B, B2, C2], PAL.front);
      this.poly([A, B, B2, A2], PAL.side);
    }
    if (e <= 0 || em <= 0) return;
    const segs = [[A, B], [B, C], [A, A2], [B, B2], [C, C2], [A2, B2], [B2, C2], [C2, D2], [D2, A2]];
    let total = 0; const lens = segs.map(function (s) { const l = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]); total += l; return l; });
    let target = e * total, acc = 0;
    c.globalAlpha = em; c.strokeStyle = this.strokeCol(fa); c.lineWidth = 1.25; c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i], l = lens[i];
      if (acc >= target) break;
      c.moveTo(s[0][0], s[0][1]);
      if (acc + l <= target) { c.lineTo(s[1][0], s[1][1]); }
      else { const k = (target - acc) / l; const x = lerp(s[0][0], s[1][0], k), y = lerp(s[0][1], s[1][1], k); c.lineTo(x, y); this.tip = [x, y]; }
      acc += l;
    }
    c.stroke();
  };

  Casa.prototype.bil = function (q, u, v) {
    return [(1 - u) * (1 - v) * q[0][0] + u * (1 - v) * q[1][0] + u * v * q[2][0] + (1 - u) * v * q[3][0],
            (1 - u) * (1 - v) * q[0][1] + u * (1 - v) * q[1][1] + u * v * q[2][1] + (1 - u) * v * q[3][1]];
  };
  Casa.prototype.drawQuad = function (d, e, f, fm, em, light) {
    const c = this.ctx, q = d.q.map(this.P.bind(this)), fa = f * fm;
    if (fa > .002) {
      c.globalAlpha = fa;
      this.poly(q, d.st === 'glass' ? PAL.glass : d.st === 'dark' ? '#14110E' : d.st === 'stone' ? '#CDBBA0' : 'rgba(150,190,220,.35)');
      c.lineWidth = .8;
      if (d.st === 'glass') {
        c.strokeStyle = 'rgba(255,255,255,.16)'; c.beginPath();
        let a = this.bil(q, .2, 0), b = this.bil(q, .55, 1); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]);
        a = this.bil(q, .5, 0); b = this.bil(q, .85, 1); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      } else if (d.st === 'stone') {
        c.strokeStyle = 'rgba(110,90,60,.55)'; c.beginPath();
        for (let i = 1; i < 4; i++) { const a = this.bil(q, i / 4, 0), b = this.bil(q, i / 4, 1); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
        for (let j = 1; j < 5; j++) { const a = this.bil(q, 0, j / 5), b = this.bil(q, 1, j / 5); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
        c.stroke();
      } else if (d.st === 'rail') {
        c.strokeStyle = PAL.ink; c.beginPath();
        for (let i = 0; i <= 5; i++) { const a = this.bil(q, i / 5, 0), b = this.bil(q, i / 5, 1); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
        c.stroke();
      }
    }
    if ((d.st === 'glass' || d.st === 'dark') && light > 0.01) {
      c.save(); c.globalAlpha = clamp(light * fm * (d.st === 'dark' ? .4 : .9));
      c.shadowColor = PAL.warm; c.shadowBlur = 20; this.poly(q, PAL.warm); c.restore();
    }
    const eo = em * ramp(e, .55, 1);
    if (eo > .01) { c.globalAlpha = eo; c.strokeStyle = this.strokeCol(fa); c.lineWidth = 1; this.poly(q); c.stroke(); }
  };

  Casa.prototype.drawCube = function (x, y, z, s, alpha) {
    const c = this.ctx, P = this.proj.bind(this);
    const A = P(x, y + s, z), B = P(x + s, y + s, z), C = P(x + s, y, z), A2 = P(x, y + s, z + s), B2 = P(x + s, y + s, z + s), C2 = P(x + s, y, z + s), D2 = P(x, y, z + s);
    c.globalAlpha = alpha;
    this.poly([D2, C2, B2, A2], '#CFC8B8'); this.poly([C, B, B2, C2], '#B5AD9C'); this.poly([A, B, B2, A2], '#9E9686');
    c.strokeStyle = PAL.ink; c.lineWidth = 1;
    this.poly([D2, C2, B2, A2]); c.stroke(); this.poly([C, B, B2, C2]); c.stroke(); this.poly([A, B, B2, A2]); c.stroke();
  };

  Casa.prototype.strokePath = function (pts3, frac, dash) {
    const c = this.ctx, pts = pts3.map(this.P.bind(this));
    let total = 0, lens = [];
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(l); total += l; }
    let target = frac * total, acc = 0;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const l = lens[i - 1];
      if (acc >= target) break;
      if (acc + l <= target) c.lineTo(pts[i][0], pts[i][1]);
      else { const k = (target - acc) / l; c.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)); }
      acc += l;
    }
    c.stroke();
  };

  Casa.prototype.drawCota = function (k, prog, alpha, txtCol) {
    const c = this.ctx, a = COTAS[k], P = this.proj.bind(this);
    const A = P(a.a[0], a.a[1], a.a[2]), B = P(a.b[0], a.b[1], a.b[2]);
    const A2 = P(a.a[0] + a.o[0], a.a[1] + a.o[1], a.a[2] + a.o[2]), B2 = P(a.b[0] + a.o[0], a.b[1] + a.o[1], a.b[2] + a.o[2]);
    c.strokeStyle = PAL.or; c.lineWidth = 1;
    c.globalAlpha = alpha * .45; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(A2[0], A2[1]); c.moveTo(B[0], B[1]); c.lineTo(B2[0], B2[1]); c.stroke();
    c.globalAlpha = alpha; c.beginPath(); c.moveTo(A2[0], A2[1]);
    const ex = lerp(A2[0], B2[0], prog), ey = lerp(A2[1], B2[1], prog); c.lineTo(ex, ey);
    c.moveTo(A2[0] - 4, A2[1] + 4); c.lineTo(A2[0] + 4, A2[1] - 4);
    if (prog > .98) { c.moveTo(B2[0] - 4, B2[1] + 4); c.lineTo(B2[0] + 4, B2[1] - 4); }
    c.stroke();
    if (prog > .9) {
      const mx = (A2[0] + B2[0]) / 2, my = (A2[1] + B2[1]) / 2;
      c.font = '500 10px "IBM Plex Mono",monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(a.t).width + 10;
      c.globalAlpha = alpha * .92; c.fillStyle = this.dark ? PAL.ink : PAL.paper; c.fillRect(mx - w / 2, my - 8, w, 16);
      c.globalAlpha = alpha; c.fillStyle = txtCol; c.fillText(a.t, mx, my + .5);
    }
  };

  Casa.prototype.draw = function (arg) {
    const c = this.ctx, loop = this.mode === 'loop', t = arg, p = arg;
    const now = performance.now() / 1000;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h);
    this.tip = null;
    this.az = (loop ? (Math.sin(now * .35) * 8 + pointer.x * 3) : pointer.x * 2) * Math.PI / 180;
    this.ox = this.w / 2 + pointer.x * (loop ? 10 : 5); this.oy = this.h * .54 + pointer.y * (loop ? 5 : 3);
    const txtCol = this.dark ? PAL.or : '#C4390B';
    // línea de tiempo
    let fm = 1, em = 1, grid, cota, cotaP, nodes, pulse, insta, level, lvAlpha, blocksU, light, formulas;
    if (loop) {
      fm = 1 - ramp(t, 12.5, 13.5); em = 1 - ramp(t, 13.5, 14);
      grid = ramp(t, 0, .8) * em;
      cota = ramp(t, 4.5, 5.3) * (1 - ramp(t, 8.3, 8.9)) * em; cotaP = ramp(t, 4.5, 5.7);
      nodes = ramp(t, 4.8, 5.4) * (1 - ramp(t, 8.3, 8.9)) * em;
      pulse = (t > 5.6 && t < 8.4) ? (t - 5.6) : -1;
      formulas = ramp(t, 4.8, 5.2) * (1 - ramp(t, 8.2, 8.6));
      insta = ramp(t, 6, 7) * (1 - .8 * ramp(t, 8.5, 9.2)) * em;
      level = clamp((t - 8.5) / 4); lvAlpha = ramp(t, 8.5, 8.8) * (1 - ramp(t, 12.3, 12.7));
      blocksU = (t - 8.7) / 3.7;
      light = ramp(t, 11.6, 12.4) * (1 - ramp(t, 13.1, 13.7));
    } else {
      grid = ramp(p, 0, .12);
      cota = ramp(p, .28, .34) * (1 - ramp(p, .66, .7)); cotaP = ramp(p, .28, .4);
      nodes = ramp(p, .3, .36) * (1 - ramp(p, .66, .7));
      pulse = (p > .4 && p < .68) ? now * 1.2 : -1;
      formulas = ramp(p, .3, .36) * (1 - ramp(p, .5, .56));
      insta = ramp(p, .66, .72) * (1 - .75 * ramp(p, .8, .86));
      level = clamp((p - .8) / .15); lvAlpha = ramp(p, .8, .83) * (1 - ramp(p, .94, .97));
      blocksU = (p - .5) / .18;
      light = ramp(p, .95, 1);
    }
    const lineCol = this.dark ? PAL.paper : PAL.ink;
    // retícula de suelo
    if (grid > .01) {
      c.lineWidth = 1; c.strokeStyle = lineCol;
      for (let i = 0; i <= 14; i++) {
        for (let j = 0; j < 14; j++) {
          let x = -2.5 + i, y = -1 + j;
          let d1 = Math.hypot(x - 4.5, y + .5 - 6) / 9.5, d2 = Math.hypot(y - 6 + 1 - 1, 0);
          let a1 = clamp(1 - d1); a1 = a1 * a1 * .5 * grid;
          if (a1 > .01) { c.globalAlpha = a1; const A = this.proj(x, y, 0), B = this.proj(x, y + 1, 0); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke(); }
          let xx = -2.5 + j, yy = -1 + i;
          let d3 = Math.hypot(xx + .5 - 4.5, yy - 6) / 9.5; let a3 = clamp(1 - d3); a3 = a3 * a3 * .5 * grid;
          if (a3 > .01) { c.globalAlpha = a3; const A = this.proj(xx, yy, 0), B = this.proj(xx + 1, yy, 0); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke(); }
        }
      }
    }
    // polvo
    const dt = .016;
    c.fillStyle = lineCol;
    for (let i = 0; i < this.dust.length; i++) {
      const d = this.dust[i]; d.x += d.vx * dt * 6; d.y += d.vy * dt * 6;
      if (d.y < -.05) { d.y = 1.05; d.x = Math.random(); } if (d.x < -.05) d.x = 1.05; if (d.x > 1.05) d.x = -.05;
      c.globalAlpha = d.a * em * .7; c.fillRect(d.x * this.w, d.y * this.h, d.s, d.s);
    }
    // partes
    for (let i = 0; i < PARTS.length; i++) {
      const pt = PARTS[i], r = loop ? pt.l : pt.s, v = loop ? t : p;
      const e = ramp(v, r.e[0], r.e[1]), f = ramp(v, r.f[0], r.f[1]);
      if (e <= 0) continue;
      for (let k = 0; k < pt.boxes.length; k++) this.drawBox(pt.boxes[k], e, f, fm, em);
      if (pt.det) for (let k = 0; k < pt.det.length; k++) this.drawQuad(pt.det[k], e, f, fm, em, light);
    }
    // columnas fantasma
    {
      const r = loop ? [.6, 1.6] : [.28, .5], e = ramp(loop ? t : p, r[0], r[1]);
      const fAll = loop ? ramp(t, 8.8, 11) : ramp(p, .8, .92);
      if (e > 0) {
        c.strokeStyle = lineCol; c.lineWidth = 1; c.globalAlpha = (.5 - .32 * fAll) * em; c.setLineDash([3, 3]);
        for (let i = 0; i < COLS.length; i++) { const k = COLS[i]; const A = this.proj(k[0], k[1], k[2]), B = this.proj(k[0], k[1], lerp(k[2], k[3], e)); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke(); }
        c.setLineDash([]);
      }
    }
    // instalaciones fantasma
    if (insta > .01) {
      c.setLineDash([6, 5]); c.lineDashOffset = -now * 22; c.lineWidth = 1.6; c.lineCap = 'round';
      c.globalAlpha = insta * .95; c.strokeStyle = PAL.or;
      const fe = loop ? ramp(t, 6, 7) : ramp(p, .66, .74);
      this.strokePath(INSTA_E, fe); this.strokePath(INSTA_E2, fe);
      c.strokeStyle = this.dark ? PAL.paper : 'rgba(11,11,13,.62)';
      this.strokePath(INSTA_H, fe);
      c.setLineDash([]);
    }
    // bloques que caen
    if (blocksU > 0) {
      for (let i = 0; i < BLOCKS.length; i++) {
        const s = (i / BLOCKS.length) * .8, tau = clamp((blocksU - s) / .12);
        if (tau <= 0) continue;
        const z = (1 - tau * tau) * 9;
        const g = this.proj(BLOCKS[i][0] + .35, BLOCKS[i][1] + .35, 0);
        c.globalAlpha = .12 * fm; c.fillStyle = PAL.ink; c.beginPath(); c.ellipse(g[0], g[1], 9, 4, 0, 0, 7); c.fill();
        this.drawCube(BLOCKS[i][0], BLOCKS[i][1], z, .7, loop ? fm : 1);
      }
    }
    // línea de nivel
    if (lvAlpha > .01) {
      const z = .3 + level * 6.9;
      const q = [this.proj(-.3, -.3, z), this.proj(9.3, -.3, z), this.proj(9.3, 12.3, z), this.proj(-.3, 12.3, z)];
      c.globalAlpha = lvAlpha * .07; this.poly(q, PAL.or);
      c.globalAlpha = lvAlpha * .95; c.strokeStyle = PAL.or; c.lineWidth = 1.6; this.poly(q); c.stroke();
      c.font = '500 10px "IBM Plex Mono",monospace'; c.textAlign = 'left'; c.fillStyle = txtCol;
      c.fillText('N+' + (z - .3).toFixed(2), q[1][0] + 8, q[1][1] - 2);
    }
    // cotas
    if (cota > .01) for (let k = 0; k < COTAS.length; k++) this.drawCota(k, clamp(cotaP * 1.3 - k * .15), cota, txtCol);
    // nodos y pulso de carga
    if (nodes > .01) {
      const nb = [[.3, .3], [8.7, .3], [.3, 11.7], [8.7, 11.7], [.3, 4.1], [8.7, 4.1], [8.7, 7.9], [.3, 7.9]];
      for (let i = 0; i < nb.length; i++) {
        const q = this.proj(nb[i][0], nb[i][1], .3), ph = (now * 1.4 + i * .5) % 1;
        c.globalAlpha = nodes * (1 - ph) * .7; c.strokeStyle = PAL.or; c.lineWidth = 1.2; c.beginPath(); c.arc(q[0], q[1], 3 + ph * 11, 0, 7); c.stroke();
        c.globalAlpha = nodes; c.fillStyle = PAL.or; c.beginPath(); c.arc(q[0], q[1], 3.2, 0, 7); c.fill();
      }
    }
    if (pulse >= 0) {
      const cols = [[.3, .3], [8.7, .3], [.3, 11.7], [8.7, 11.7], [8.7, 7.9], [.3, 4.1]];
      for (let i = 0; i < cols.length; i++) {
        const k = ((pulse * .55 + i * .17) % 1), z = lerp(6.9, .3, k);
        const a = this.proj(cols[i][0], cols[i][1], z), b = this.proj(cols[i][0], cols[i][1], Math.min(6.9, z + 1.2));
        const g = c.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, 'rgba(255,91,31,.9)'); g.addColorStop(1, 'rgba(255,91,31,0)');
        c.globalAlpha = 1; c.strokeStyle = g; c.lineWidth = 2.4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
        c.fillStyle = PAL.or; c.beginPath(); c.arc(a[0], a[1], 2.6, 0, 7); c.fill();
      }
    }
    // fórmulas flotantes
    if (formulas > .01) {
      c.font = '400 11px "IBM Plex Mono",monospace'; c.textAlign = 'center'; c.fillStyle = txtCol;
      const anchors = [[.5, 11, 7.2], [9.5, 4, 7.6], [4, 13.5, 4]];
      for (let i = 0; i < FORMULAS.length; i++) {
        const fr = (now * .22 + i / 3) % 1, al = Math.sin(Math.PI * fr) * formulas;
        const q = this.proj(anchors[i][0], anchors[i][1], anchors[i][2]);
        c.globalAlpha = al * .9; c.fillText(FORMULAS[i], q[0], q[1] - fr * 34);
      }
    }
    // lápiz
    if (this.tip && loop) {
      const g = c.createRadialGradient(this.tip[0], this.tip[1], 0, this.tip[0], this.tip[1], 16);
      g.addColorStop(0, 'rgba(255,91,31,.55)'); g.addColorStop(1, 'rgba(255,91,31,0)');
      c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(this.tip[0], this.tip[1], 16, 0, 7); c.fill();
      c.fillStyle = PAL.or; c.beginPath(); c.arc(this.tip[0], this.tip[1], 3.4, 0, 7); c.fill();
    }
    // destello de entrega (scrub)
    if (!loop && p > .985) {
      const q = this.proj(4.5, 6, 5), k = ramp(p, .985, 1), g = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], this.S * 9);
      g.addColorStop(0, 'rgba(255,201,138,' + (.35 * k) + ')'); g.addColorStop(1, 'rgba(255,201,138,0)');
      c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, this.w, this.h);
    }
    c.globalAlpha = 1;
  };

  /* ---- Instancias ---- */
  let hero = null, proc = null, heroStart = performance.now();
  const heroCanvas = $('#casaHero'), procCanvas = $('#casaProc');
  const heroSec = $('#inicio'), procGrid = $('#procGrid'), procStage = $('#procStage');
  safe(function () {
    if (heroCanvas && heroCanvas.getContext) {
      hero = new Casa(heroCanvas, { mode: 'loop', theme: 'light' });
    }
    if (procCanvas && procCanvas.getContext) {
      proc = new Casa(procCanvas, { mode: 'scrub', theme: 'dark' });
    }
    if ('IntersectionObserver' in window) {
      const vio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.target === heroCanvas && hero) hero.visible = e.isIntersecting; if (e.target === procCanvas && proc) proc.visible = e.isIntersecting; });
      }, { rootMargin: '80px' });
      if (heroCanvas) vio.observe(heroCanvas); if (procCanvas) vio.observe(procCanvas);
    } else { if (hero) hero.visible = true; if (proc) proc.visible = true; }
  }, 'casa');

  /* ---- Hero: sincronía H1 / fase ---- */
  const hls = $$('.hl'), segs = $$('.phase__segs i');
  const PHASE_NAMES = ['Dibujo', 'Cálculo', 'Obra'];
  let curPhase = -1;
  hls.forEach(function (h, i) { const inner = $('.hl__inner', h); if (inner) inner.style.setProperty('--k', i); });
  function setPhase(ph, t) {
    if (ph !== curPhase) {
      curPhase = ph;
      hls.forEach(function (h, i) { h.classList.toggle('is-active', i === ph); });
      const n = $('#phaseN'), nm = $('#phaseName');
      if (n) n.textContent = ph + 1; if (nm) nm.textContent = PHASE_NAMES[ph];
    }
    const ranges = [[0, 4.5], [4.5, 8.5], [8.5, 14]];
    segs.forEach(function (s, i) { s.style.setProperty('--f', i < ph ? 1 : i === ph ? ramp(t, ranges[i][0], ranges[i][1]) : 0); });
  }
  if (reduced) { hls.forEach(function (h) { h.classList.add('is-active'); }); }

  /* ======================================================================
     7 · Efectos ligados al scroll
     ====================================================================== */
  const rel = function (el) { const r = el.getBoundingClientRect(); return r; };
  const progOf = function (el, extra) { const r = el.getBoundingClientRect(); const span = r.height - vh - (extra || 0) ; return span > 0 ? clamp(-r.top / span) : 0; };

  /* Manifiesto */
  const man = $('#manifiesto'), manText = $('#manText');
  let manWords = [], manChips = [];
  safe(function () {
    if (!manText) return;
    const kids = Array.prototype.slice.call(manText.childNodes);
    manText.textContent = '';
    kids.forEach(function (n) {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(function (tok) {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { manText.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span'); s.className = 'w'; s.textContent = tok; manText.appendChild(s); manWords.push(s);
        });
      } else if (n.nodeType === 1) {
        if (n.classList.contains('chip')) { manChips.push({ el: n, idx: manWords.length - 1 }); manText.appendChild(n); }
        else { n.classList.add('w'); manText.appendChild(n); manWords.push(n); }
      }
    });
  }, 'manifiesto');
  function updateManifesto() {
    if (!man || !manWords.length) return;
    const p = progOf(man), N = manWords.length;
    const fill = $('#manFill'); if (fill) fill.style.transform = 'scaleX(' + p + ')';
    if (reduced) return;
    for (let i = 0; i < N; i++) { const o = clamp(p * 1.12 * N - i); manWords[i].style.opacity = (.14 + .86 * o).toFixed(3); }
    manChips.forEach(function (ch) { ch.el.style.setProperty('--cw', clamp((p * 1.12 * N - ch.idx) / 1.5).toFixed(3)); });
  }

  /* Portal Λ */
  const portal = $('#portal'), portalWin = $('#portalWin'), portalImg = $('#portalImg'), portalPoly = $('#portalPoly');
  const A0 = [50, 38, 58, 62, 42, 62], A1 = [50, -70, 175, 160, -75, 160];
  function updatePortal() {
    if (!portal || !portalWin) return;
    const p = reduced ? 1 : progOf(portal), e = easeIO(clamp(p / .85));
    const v = A0.map(function (a, i) { return lerp(a, A1[i], e); }).map(function (n) { return n.toFixed(2); });
    const poly = 'polygon(' + v[0] + '% ' + v[1] + '%,' + v[2] + '% ' + v[3] + '%,' + v[4] + '% ' + v[5] + '%)';
    portalWin.style.clipPath = poly; portalWin.style.webkitClipPath = poly;
    if (portalImg) portalImg.style.transform = 'scale(' + lerp(1.25, 1, e).toFixed(3) + ')';
    if (portalPoly) { portalPoly.setAttribute('points', v[0] + ',' + v[1] + ' ' + v[2] + ',' + v[3] + ' ' + v[4] + ',' + v[5]); portalPoly.style.opacity = (1 - ramp(p, .55, .75)).toFixed(3); }
    const l = $('#pwL'), r = $('#pwR'), hint = $('#portalHint'), copy = $('#portalCopy');
    if (l) l.style.transform = 'translateX(' + (-p * 38) + 'vw)'; if (r) r.style.transform = 'translateX(' + (p * 38) + 'vw)';
    if (hint) hint.style.opacity = (1 - ramp(p, 0, .22)).toFixed(3);
    if (copy) { const o = ramp(p, .6, .78); copy.style.opacity = o.toFixed(3); copy.style.transform = 'translateY(' + ((1 - o) * 30).toFixed(1) + 'px)'; }
  }

  /* Láminas apiladas */
  const laminas = $$('.lamina');
  laminas.forEach(function (l) { const s = document.createElement('div'); s.className = 'lamina__shade'; s.setAttribute('aria-hidden', 'true'); l.appendChild(s); l._shade = s; });
  function updateLaminas() {
    if (reduced) return;
    for (let i = 0; i < laminas.length - 1; i++) {
      const next = laminas[i + 1], top = 76 + i * 14;
      const t = clamp((vh * .9 - next.getBoundingClientRect().top) / (vh * .9 - top));
      laminas[i].style.transform = t > 0 ? 'scale(' + (1 - .05 * t).toFixed(4) + ')' : '';
      laminas[i]._shade.style.opacity = (t * .35).toFixed(3);
    }
  }

  /* Antes y después */
  const ba = $('#antes-despues'), baTop = $('#baTop'), baEdge = $('#baEdge');
  function updateBA() {
    if (!ba || !baTop) return;
    const p = reduced ? .5 : progOf(ba), x = 100 * (1 - clamp(p * 1.05));
    baTop.style.clipPath = 'inset(' + x.toFixed(2) + '% 0 0 0)'; baTop.style.webkitClipPath = baTop.style.clipPath;
    if (baEdge) { baEdge.style.top = x + '%'; baEdge.style.opacity = (x > 99 || x < 1) ? 0 : 1; }
    const pc = $('#baPct'); if (pc) pc.textContent = 'Acabados +' + pad(Math.round((1 - x / 100) * 64), 2) + '%';
    const a = $('#baLabA'), b = $('#baLabB'); if (a) a.style.opacity = x > 50 ? 1 : 0; if (b) b.style.opacity = x > 50 ? 0 : 1;
    const st = $('#baStage'); if (st) st.textContent = x > 66 ? 'Obra negra' : x > 25 ? 'Acabados' : 'Entrega';
  }

  /* Proceso */
  const steps = $$('.step');
  let procActive = -1;
  function updateProceso() {
    if (!procGrid || !procStage) return;
    const r = procGrid.getBoundingClientRect();
    const span = r.height - procStage.offsetHeight;
    const p = reduced ? 1 : (span > 0 ? clamp(-r.top / span) : 0);
    procGrid.style.setProperty('--p', p.toFixed(4));
    const lvl = $('#procLvl'); if (lvl) lvl.textContent = '+' + (p * 18).toFixed(2).padStart(5, '0');
    const sb = procStage.getBoundingClientRect().bottom, center = vw >= 1024 ? vh / 2 : sb + (vh - sb) / 2;
    let best = 0, bd = 1e9;
    steps.forEach(function (s, i) { const sr = s.getBoundingClientRect(), d = Math.abs((sr.top + sr.bottom) / 2 - center); if (d < bd) { bd = d; best = i; } });
    if (best !== procActive) {
      procActive = best; steps.forEach(function (s, i) { s.classList.toggle('is-active', i === best); });
      const nm = $('#procStageName'); if (nm) nm.textContent = steps[best].getAttribute('data-stage') || '';
    }
    if (proc && (proc.visible || reduced)) { proc.draw(p); }
  }

  /* Galería horizontal */
  const hs = $('#hscroll'), hsTrack = $('#hsTrack'), cards = $$('.card');
  const mqHS = window.matchMedia('(min-width: 1024px)');
  let hsOn = false, hsW = 0;
  function setupHS() {
    if (!hs || !hsTrack) return;
    hsOn = mqHS.matches;
    hs.classList.toggle('is-pinned', hsOn);
    if (hsOn) {
      hsTrack.style.transform = '';
      hsW = hsTrack.scrollWidth;
      hs.style.height = Math.max(vh, hsW - vw + vh) + 'px';
    } else { hs.style.height = ''; hsTrack.style.transform = ''; cards.forEach(function (c) { c.style.setProperty('--px', 0); }); }
  }
  function updateHS() {
    if (!hsOn || !hs) return;
    const r = hs.getBoundingClientRect(), span = r.height - vh, p = span > 0 ? clamp(-r.top / span) : 0;
    const x = p * Math.max(0, hsW - vw);
    hsTrack.style.transform = 'translate3d(' + (-x).toFixed(1) + 'px,0,0)';
    let near = 0, nd = 1e9;
    cards.forEach(function (c, i) {
      const cr = c.getBoundingClientRect(), cx = (cr.left + cr.right) / 2, d = (cx - vw / 2) / vw;
      c.style.setProperty('--px', (clamp(d, -1, 1) * -8).toFixed(2)); c.style.setProperty('--sc', 1.18);
      if (Math.abs(d) < nd) { nd = Math.abs(d); near = i; }
    });
    const now = $('#hsNow'); if (now) now.textContent = pad(near + 1, 2);
    const bar = $('#hsBar'); if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  }
  safe(function () {
    setupHS();
    if (mqHS.addEventListener) mqHS.addEventListener('change', setupHS);
    // el video solo se reproduce cuando entra en vista
    const vid = $('video', hsTrack);
    if (vid && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { if (!vid.getAttribute('src') && vid.dataset.src) { vid.src = vid.dataset.src; vid.load(); } const pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); } else { vid.pause(); } });
      }, { threshold: .4 }).observe(vid);
    }
  }, 'galeria');

  /* Regla de nivel, progreso, header */
  const ruler = $('#ruler'), rulerMarker = $('#rulerMarker'), rulerLvl = $('#rulerLvl'), rulerSec = $('#rulerSec'), progBar = $('#progressBar');
  const namedSecs = $$('section[data-name]');
  let lastSecName = '';
  function updateChrome() {
    const docH = Math.max(1, doc.scrollHeight - vh), prog = clamp(scrollY / docH);
    if (progBar) progBar.style.transform = 'scaleX(' + prog.toFixed(4) + ')';
    if (ruler && vw >= 1100) {
      if (rulerMarker) rulerMarker.style.transform = 'translateY(' + (prog * (vh - 40) + 20).toFixed(1) + 'px)';
      if (rulerLvl) rulerLvl.textContent = 'N+' + (prog * 18).toFixed(2).padStart(5, '0') + ' m';
      let cur = null;
      for (let i = 0; i < namedSecs.length; i++) { const r = namedSecs[i].getBoundingClientRect(); if (r.top <= vh * .45 && r.bottom > vh * .45) { cur = namedSecs[i]; break; } }
      if (cur) {
        const nm = cur.getAttribute('data-name');
        if (nm !== lastSecName) { lastSecName = nm; if (rulerSec) rulerSec.textContent = nm; }
        doc.setAttribute('data-ruler', cur.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
      } else if (scrollY > docH - 200) { doc.setAttribute('data-ruler', 'dark'); }
    }
    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 80);
      const goingDown = scrollY > lastScrollY + 2, goingUp = scrollY < lastScrollY - 2;
      if (goingDown && scrollY > 300 && !(menu && menu.classList.contains('is-open'))) header.classList.add('is-hidden');
      else if (goingUp || scrollY < 300) header.classList.remove('is-hidden');
    }
  }

  /* ======================================================================
     8 · Interacciones sueltas
     ====================================================================== */
  /* Tilt 3D del bento */
  safe(function () {
    if (!finePointer) return;
    $$('[data-tilt]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--rx', ((.5 - y) * 12).toFixed(2) + 'deg'); el.style.setProperty('--ry', ((x - .5) * 12).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }, 'tilt');

  /* Lupa */
  const lupaMedia = $('#lupaMedia'), lupa = $('#lupa');
  let lupaVisible = false, lupaInside = false, lupaTx = 0, lupaTy = 0, lupaX = 0, lupaY = 0, lupaGeo = null;
  function lupaMeasure() {
    if (!lupaMedia || !lupa) return;
    const img = $('img', lupaMedia), w = lupaMedia.clientWidth, h = lupaMedia.clientHeight;
    const iw = img.naturalWidth || 1600, ih = img.naturalHeight || 1200, sc = Math.max(w / iw, h / ih);
    lupaGeo = { w: w, h: h, dw: iw * sc, dh: ih * sc, ox: (w - iw * sc) / 2, oy: (h - ih * sc) / 2 };
    lupa.style.backgroundImage = 'url("' + img.getAttribute('src') + '")';
    lupa.style.backgroundSize = (lupaGeo.dw * 2) + 'px ' + (lupaGeo.dh * 2) + 'px';
  }
  safe(function () {
    if (!lupaMedia) return;
    lupaMeasure();
    lupaMedia.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      const r = lupaMedia.getBoundingClientRect(); lupaInside = true; lupaTx = e.clientX - r.left; lupaTy = e.clientY - r.top;
    });
    lupaMedia.addEventListener('pointerleave', function () { lupaInside = false; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { lupaVisible = es[0].isIntersecting; }).observe(lupaMedia);
    window.addEventListener('load', lupaMeasure);
  }, 'lupa');
  function updateLupa(now) {
    if (!lupaVisible || !lupaGeo) return;
    if (!lupaInside) { const t = now / 1000; lupaTx = lupaGeo.w / 2 + Math.sin(t * .7) * lupaGeo.w * .3; lupaTy = lupaGeo.h / 2 + Math.sin(t * .9 + 1) * lupaGeo.h * .28; }
    lupaX = lerp(lupaX, lupaTx, .14); lupaY = lerp(lupaY, lupaTy, .14);
    lupa.style.transform = 'translate(' + (lupaX - 60).toFixed(1) + 'px,' + (lupaY - 60).toFixed(1) + 'px)';
    lupa.style.backgroundPosition = (-((lupaX - lupaGeo.ox) * 2 - 60)).toFixed(1) + 'px ' + (-((lupaY - lupaGeo.oy) * 2 - 60)).toFixed(1) + 'px';
  }

  /* Reloj de Hermosillo */
  safe(function () {
    const clock = $('#clock'); if (!clock) return;
    const f = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Hermosillo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    const tick = function () { clock.textContent = f.format(new Date()); };
    tick(); setInterval(tick, 1000);
  }, 'reloj');

  /* FAQ con altura animada */
  safe(function () {
    $$('.faq details').forEach(function (d) {
      const s = $('summary', d), c = $('.faq__a', d);
      s.addEventListener('click', function (e) {
        if (reduced || !c.animate) return;
        e.preventDefault();
        if (d.getAttribute('data-anim')) return;
        d.setAttribute('data-anim', '1');
        const opts = { duration: 380, easing: 'cubic-bezier(.76,0,.24,1)' };
        if (d.open) {
          const h = c.offsetHeight, a = c.animate({ height: [h + 'px', '0px'] }, opts);
          a.onfinish = function () { d.open = false; d.removeAttribute('data-anim'); };
          a.oncancel = function () { d.removeAttribute('data-anim'); };
        } else {
          d.open = true; const h = c.offsetHeight, a = c.animate({ height: ['0px', h + 'px'] }, opts);
          a.onfinish = function () { d.removeAttribute('data-anim'); }; a.oncancel = a.onfinish;
        }
      });
    });
  }, 'faq');

  /* Formulario → WhatsApp */
  safe(function () {
    const form = $('#form'); if (!form) return;
    const nombre = $('#f-nombre'), err = $('#e-nombre'), ok = $('#formOk');
    nombre.addEventListener('input', function () { err.textContent = ''; nombre.parentNode.classList.remove('has-err'); nombre.removeAttribute('aria-invalid'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); ok.textContent = '';
      if (!nombre.value.trim()) {
        err.textContent = 'Escribe tu nombre para saber con quién platicamos.'; nombre.parentNode.classList.add('has-err'); nombre.setAttribute('aria-invalid', 'true'); nombre.focus(); return;
      }
      if (!WHATSAPP) { ok.textContent = 'Por ahora llámanos al 662 423 4729 o al 662 463 6736.'; return; }
      const serv = $('#f-servicio').value, zona = $('#f-zona').value.trim(), proy = $('#f-msg').value.trim();
      let msg = 'Hola ARQ1.A, soy ' + nombre.value.trim() + '. Me interesa: ' + serv + '.';
      if (zona) msg += ' Zona: ' + zona + '.';
      if (proy) msg += ' Mi proyecto: ' + proy + '.';
      msg += ' Vi su página y quiero una cotización.';
      window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
      ok.textContent = 'Listo, se abrió WhatsApp. ¡Hablamos pronto!';
    });
  }, 'form');

  /* Globo del botón flotante */
  safe(function () {
    const fl = $('#waFloat'); if (!fl || !WHATSAPP) return;
    setTimeout(function () { fl.classList.add('show-bubble'); setTimeout(function () { fl.classList.remove('show-bubble'); }, 5000); }, 6000);
  }, 'burbuja');

  /* Lluvia de rastros: marquesina que se acelera con el scroll */
  let cintaAnim = null, cintaRate = 1;
  safe(function () {
    const tr = $('#cintaTrack'); if (!tr || !tr.getAnimations) return;
    setTimeout(function () { const a = tr.getAnimations(); if (a.length) cintaAnim = a[0]; }, 600);
  }, 'cinta');

  /* ======================================================================
     9 · Bucle maestro + eventos
     ====================================================================== */
  let needScroll = true, geoQueued = false, cx = -100, cy = -100;
  function onScroll() { needScroll = true; if (!geoQueued) { geoQueued = true; requestAnimationFrame(function () { geoQueued = false; geoReveal(); }); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    vw = window.innerWidth; vh = window.innerHeight;
    if (hero) hero.resize(); if (proc) proc.resize();
    setupHS(); lupaMeasure(); needScroll = true; requestAnimationFrame(geoReveal);
  });
  window.addEventListener('load', function () { setupHS(); needScroll = true; setTimeout(function () { setupHS(); needScroll = true; }, 800); });
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(function () { if (hero) hero.resize(); if (proc) proc.resize(); });
    if (heroCanvas) ro.observe(heroCanvas); if (procCanvas) ro.observe(procCanvas);
  }

  let lastFrame = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(64, now - lastFrame); lastFrame = now;
    scrollY = window.scrollY;
    loaderTick(now);
    // suavizado del puntero
    pointer.x = lerp(pointer.x, pointer.tx, .06); pointer.y = lerp(pointer.y, pointer.ty, .06);
    if (cursor && finePointer) {
      cx = lerp(cx, pointer.cx, .18); cy = lerp(cy, pointer.cy, .18);
      cursor.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
    }
    if (heroSec) { heroSec.style.setProperty('--lx', (pointer.x * -26).toFixed(1) + 'px'); heroSec.style.setProperty('--ly', (pointer.y * -16).toFixed(1) + 'px'); }
    let didScroll = false;
    if (needScroll || scrollY !== lastScrollY) {
      didScroll = true;
      safe(updateManifesto, 'man'); safe(updatePortal, 'portal'); safe(updateLaminas, 'laminas'); safe(updateBA, 'ba');
      safe(updateProceso, 'proceso'); safe(updateHS, 'hs'); safe(updateChrome, 'chrome');
      // velocidad de la cinta
      if (cintaAnim && cintaAnim.updatePlaybackRate && !reduced) {
        const v = Math.abs(scrollY - lastScrollY), target = 1 + Math.min(3, v * .12);
        cintaRate = lerp(cintaRate, target, .15); cintaAnim.updatePlaybackRate(cintaRate);
      }
      lastScrollY = scrollY; needScroll = false;
    } else if (cintaAnim && cintaRate > 1.02 && !reduced) {
      cintaRate = lerp(cintaRate, 1, .1); cintaAnim.updatePlaybackRate(cintaRate);
    }
    // canvas
    if (!document.hidden) {
      if (hero && (hero.visible || reduced)) {
        if (reduced) { hero.draw(12.2); }
        else { const t = ready ? ((now - heroStart) / 1000) % 14 : 0; hero.draw(t); if (ready) setPhase(t < 4.5 ? 0 : t < 8.5 ? 1 : 2, t); }
      }
      if (proc && proc.visible && !didScroll && !reduced) { /* se dibuja en updateProceso; aquí solo animaciones continuas */ proc.draw(proc._p === undefined ? 0 : proc._p); }
      updateLupa(now);
    }
  }
  // guardamos p del proceso para el redibujado continuo
  const _updateProceso = updateProceso;
  updateProceso = function () {
    if (!procGrid || !procStage) return;
    const r = procGrid.getBoundingClientRect(), span = r.height - procStage.offsetHeight;
    if (proc) proc._p = reduced ? 1 : (span > 0 ? clamp(-r.top / span) : 0);
    _updateProceso();
  };
  requestAnimationFrame(frame);
  safe(function () { updateManifesto(); updatePortal(); updateBA(); updateChrome(); }, 'init');
})();
