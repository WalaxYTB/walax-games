/* Walax Games — effets animés des thèmes (fond de tout le site).
   WalaxFx.set(type, couleurs) / WalaxFx.stop(). Un seul petit canvas 2D derrière la page :
   30 images/s maximum, résolution réduite, pause quand l'onglet est caché ou pendant une partie,
   coupé si l'utilisateur préfère moins d'animations ou a désactivé les effets (localStorage 'walax-fx' = '0'). */
(() => {
  let cv = null, x = null, type = null, C = [], P = [], raf = 0, last = 0, W = 0, H = 0, t0 = 0, extra = {};
  const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const actif = () => { try { return localStorage.getItem('walax-fx') !== '0'; } catch (e) { return true; } };
  const R = (a, b) => a + Math.random() * (b - a);
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  function taille() { const s = Math.min(1, 1100 / Math.max(innerWidth, 1)); W = cv.width = Math.round(innerWidth * Math.max(.6, s)); H = cv.height = Math.round(innerHeight * Math.max(.6, s)); }
  const nb = k => Math.round(W * H / k);

  // ---------- chaque effet : init() remplit P, frame(dt, t) dessine ----------
  const FX = {
    neige: { init() { P = Array.from({ length: nb(5200) }, () => ({ x: R(0, W), y: R(0, H), r: R(.6, 2.4), v: R(10, 35), o: R(0, 6) })); },
      frame(dt, t) { x.clearRect(0, 0, W, H); for (const p of P) { p.y += p.v * dt; p.x += Math.sin(t * .6 + p.o) * 12 * dt; if (p.y > H + 4) { p.y = -4; p.x = R(0, W); }
        x.fillStyle = `rgba(255,255,255,${.35 + p.r / 5})`; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); } } },
    braises: { init() { P = Array.from({ length: nb(9000) }, () => this.n(true)); },
      n(any) { return { x: R(0, W), y: any ? R(0, H) : H + 5, r: R(.8, 2.6), v: R(18, 60), o: R(0, 6), l: R(.4, 1) }; },
      frame(dt, t) { x.clearRect(0, 0, W, H); const g = x.createLinearGradient(0, H, 0, H * .6); g.addColorStop(0, rgba(C[1], .22)); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, H * .6, W, H * .4);
        x.globalCompositeOperation = 'lighter';
        P.forEach((p, i) => { p.y -= p.v * dt; p.x += Math.sin(t * 1.3 + p.o) * 18 * dt; p.l -= dt * .08; if (p.y < -5 || p.l <= 0) P[i] = this.n();
          x.fillStyle = rgba(p.r > 1.8 ? C[0] : C[1], Math.max(0, p.l) * .9); x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); });
        x.globalCompositeOperation = 'source-over'; } },
    etoiles: { init() { P = Array.from({ length: nb(3500) }, () => ({ x: R(-1, 1), y: R(-1, 1), z: R(.05, 1) })); },
      frame(dt) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, W, H); const cx = W / 2, cy = H / 2;
        for (const p of P) { const px = cx + p.x / p.z * cx, py = cy + p.y / p.z * cy; p.z -= dt * .22; if (p.z < .03) { p.x = R(-1, 1); p.y = R(-1, 1); p.z = 1; continue; }
          const nx = cx + p.x / p.z * cx, ny = cy + p.y / p.z * cy; x.strokeStyle = rgba(p.z < .4 ? C[0] : '#ffffff', Math.min(1, (1 - p.z) * 1.4)); x.lineWidth = (1 - p.z) * 2.2; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); } } },
    matrice: { init() { const s = 16; extra.s = s; P = Array.from({ length: Math.ceil(W / s) }, (_, i) => ({ x: i * s, y: R(-H, H), v: R(60, 160) })); },
      frame(dt) { x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, 0, W, H); x.font = `bold ${extra.s - 2}px monospace`; const G = '01ABCDEF<>/{}#*+=WALAX';
        for (const p of P) { p.y += p.v * dt; if (p.y > H + 40 && Math.random() < .03) p.y = R(-200, 0);
          x.fillStyle = '#e8ffe8'; x.fillText(G[Math.random() * G.length | 0], p.x, p.y); x.fillStyle = rgba(C[1], .85); x.fillText(G[Math.random() * G.length | 0], p.x, p.y - extra.s); } } },
    synthwave: { init() { P = []; },
      frame(dt, t) { x.clearRect(0, 0, W, H); const hz = H * .62, cx = W / 2;
        const s = x.createLinearGradient(0, hz - H * .32, 0, hz); s.addColorStop(0, C[0]); s.addColorStop(1, C[1]); x.fillStyle = s; x.globalAlpha = .55; x.beginPath(); x.arc(cx, hz, H * .24, Math.PI, 0); x.fill();
        x.fillStyle = 'rgba(5,3,15,1)'; for (let i = 0; i < 6; i++) x.fillRect(cx - H * .25, hz - 8 - i * i * 3.2 - i * 6, H * .5, 2 + i * .8); x.globalAlpha = 1;
        const g = x.createLinearGradient(0, hz, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, rgba(C[3], .25)); x.fillStyle = g; x.fillRect(0, hz, W, H - hz);
        x.strokeStyle = rgba(C[1], .75); x.lineWidth = 1.3; const off = (t * .6) % 1;
        for (let i = 0; i < 18; i++) { const k = (i + off) / 18, y = hz + (H - hz) * k * k; x.globalAlpha = k; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
        x.globalAlpha = .8; for (let i = -14; i <= 14; i++) { x.beginPath(); x.moveTo(cx + i * 22, hz); x.lineTo(cx + i * W * .09, H); x.stroke(); } x.globalAlpha = 1; } },
    orage: { init() { P = Array.from({ length: nb(2600) }, () => ({ x: R(0, W), y: R(0, H), v: R(500, 800), l: R(8, 18) })); extra.f = 0; extra.n = 2; extra.eclair = null; },
      frame(dt) { x.clearRect(0, 0, W, H); x.strokeStyle = 'rgba(180,200,255,.35)'; x.lineWidth = 1; x.beginPath();
        for (const p of P) { p.y += p.v * dt; p.x -= p.v * dt * .15; if (p.y > H) { p.y = -20; p.x = R(0, W * 1.2); } x.moveTo(p.x, p.y); x.lineTo(p.x + p.l * .15, p.y - p.l); } x.stroke();
        extra.n -= dt; if (extra.n <= 0) { extra.n = R(2.5, 7); extra.f = 1; let px = R(W * .1, W * .9), py = 0; const L = [[px, py]]; while (py < H * R(.5, .85)) { px += R(-40, 40); py += R(20, 50); L.push([px, py]); } extra.eclair = L; }
        if (extra.f > 0) { x.fillStyle = `rgba(200,215,255,${extra.f * .18})`; x.fillRect(0, 0, W, H); if (extra.eclair && extra.f > .5) { x.strokeStyle = rgba(C[0], extra.f); x.lineWidth = 2.5; x.shadowColor = C[1]; x.shadowBlur = 18; x.beginPath(); extra.eclair.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); x.shadowBlur = 0; } extra.f -= dt * 2.2; } } },
    lucioles: { init() { P = Array.from({ length: nb(14000) }, () => ({ x: R(0, W), y: R(0, H), a: R(0, 6), v: R(8, 22), p: R(0, 6) })); },
      frame(dt, t) { x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
        for (const p of P) { p.a += R(-1, 1) * dt; p.x += Math.cos(p.a) * p.v * dt; p.y += Math.sin(p.a) * p.v * dt; if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10; if (p.y < -10) p.y = H + 10; if (p.y > H + 10) p.y = -10;
          const o = (Math.sin(t * 2 + p.p) + 1) / 2, g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9); g.addColorStop(0, rgba(C[0], .9 * o)); g.addColorStop(1, rgba(C[0], 0)); x.fillStyle = g; x.fillRect(p.x - 9, p.y - 9, 18, 18); }
        x.globalCompositeOperation = 'source-over'; } },
    bulles: { init() { P = Array.from({ length: nb(16000) }, () => ({ x: R(0, W), y: R(0, H), r: R(2, 9), v: R(15, 45), o: R(0, 6) })); },
      frame(dt, t) { x.clearRect(0, 0, W, H); const g = x.createRadialGradient(W * .7, -H * .2, 0, W * .7, -H * .2, H * 1.1); g.addColorStop(0, rgba(C[1], .18)); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        for (const p of P) { p.y -= p.v * dt; p.x += Math.sin(t + p.o) * 10 * dt; if (p.y < -12) { p.y = H + 12; p.x = R(0, W); }
          x.strokeStyle = rgba(C[0], .45); x.lineWidth = 1; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.stroke(); x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.arc(p.x - p.r * .35, p.y - p.r * .35, p.r * .22, 0, 7); x.fill(); } } },
    pixels: { init() { P = Array.from({ length: nb(15000) }, () => ({ x: R(0, W), y: R(0, H), s: R(4, 14), v: R(8, 26), a: R(0, 6), va: R(-.6, .6), c: Math.random() * 3 | 0 })); },
      frame(dt) { x.clearRect(0, 0, W, H);
        for (const p of P) { p.y -= p.v * dt; p.a += p.va * dt; if (p.y < -20) { p.y = H + 20; p.x = R(0, W); }
          x.save(); x.translate(p.x, p.y); x.rotate(p.a); const c = [C[0], C[1], C[3]][p.c]; x.fillStyle = rgba(c, .5); x.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .3); x.restore(); } } },
    confettis: { init() { P = Array.from({ length: nb(9000) }, () => this.n(true)); },
      n(any) { return { x: R(0, W), y: any ? R(-H, H) : R(-60, -10), w: R(4, 9), h: R(8, 14), v: R(40, 90), a: R(0, 6), va: R(-4, 4), o: R(0, 6), c: ['#ff3d6e', '#ffcf3a', '#38e6ff', '#3ee08a', '#b45cff', C[1]][Math.random() * 6 | 0] }; },
      frame(dt, t) { x.clearRect(0, 0, W, H); P.forEach((p, i) => { p.y += p.v * dt; p.x += Math.sin(t * 2 + p.o) * 30 * dt; p.a += p.va * dt; if (p.y > H + 20) P[i] = this.n();
        x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(Math.cos(t * 3 + p.o), 1); x.fillStyle = p.c; x.globalAlpha = .75; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore(); }); x.globalAlpha = 1; } },
    galaxie: { init() { P = Array.from({ length: nb(1500) }, () => { const b = Math.random() * 2 | 0, d = Math.pow(Math.random(), .7); return { d, a: b * Math.PI + d * 5 + R(-.35, .35), s: R(.4, 1.8), c: d < .3 ? '#ffffff' : Math.random() < .5 ? C[0] : C[3] }; }); },
      frame(dt, t) { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, W, H); const cx = W * .72, cy = H * .38, Rr = Math.min(W, H) * .55; x.globalCompositeOperation = 'lighter';
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, Rr * .3); g.addColorStop(0, rgba(C[0], .3)); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - Rr, cy - Rr, Rr * 2, Rr * 2);
        for (const p of P) { const a = p.a + t * (.12 / (p.d + .2)), r = p.d * Rr; x.fillStyle = rgba(p.c, .7); x.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .45, p.s, p.s); }
        x.globalCompositeOperation = 'source-over'; } },
    trounoir: { init() { P = Array.from({ length: nb(2000) }, () => this.n()); },
      n() { return { a: R(0, 6.3), r: R(.4, 1.1), s: R(.6, 2), c: Math.random() < .5 ? C[0] : C[3] }; },
      frame(dt, t) { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(0, 0, W, H); const cx = W * .5, cy = H * .45, M = Math.max(W, H) * .6; x.globalCompositeOperation = 'lighter';
        P.forEach((p, i) => { p.a += dt * (.25 / (p.r * p.r + .05)); p.r -= dt * .05 * (1.2 - p.r); if (p.r < .05) P[i] = this.n(); const r = p.r * M; x.fillStyle = rgba(p.c, Math.min(1, .3 + (1 - p.r))); x.fillRect(cx + Math.cos(p.a) * r, cy + Math.sin(p.a) * r * .38, p.s, p.s); });
        x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.beginPath(); x.ellipse(cx, cy, M * .05, M * .05, 0, 0, 7); x.fill();
        x.strokeStyle = rgba(C[1], .9); x.lineWidth = 2; x.shadowColor = C[1]; x.shadowBlur = 20; x.beginPath(); x.ellipse(cx, cy, M * .055, M * .055, 0, 0, 7); x.stroke(); x.shadowBlur = 0; } },
    // effets doux faits de grands dégradés (peu coûteux)
    aurore: { init() { }, frame(dt, t) { x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 3; k++) { x.beginPath(); for (let i = 0; i <= 40; i++) { const px = i / 40 * W, py = H * (.25 + k * .08) + Math.sin(i * .35 + t * (.5 + k * .2) + k) * H * .07; i ? x.lineTo(px, py) : x.moveTo(px, py); }
          const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, rgba(C[k % 4], 0)); g.addColorStop(.5, rgba(C[k % 4], .45)); g.addColorStop(1, rgba(C[(k + 1) % 4], 0)); x.strokeStyle = g; x.lineWidth = H * .09; x.filter = 'none'; x.stroke(); }
        x.globalCompositeOperation = 'source-over'; } },
    prisme: { init() { P = Array.from({ length: 5 }, (_, i) => ({ x: R(0, W), y: R(0, H), vx: R(-40, 40), vy: R(-30, 30), r: R(.25, .45), h: i * 72 })); },
      frame(dt, t) { x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
        for (const p of P) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; const r = p.r * Math.max(W, H), hh = (p.h + t * 40) % 360;
          const g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, `hsla(${hh},95%,60%,.35)`); g.addColorStop(1, `hsla(${hh},95%,60%,0)`); x.fillStyle = g; x.fillRect(p.x - r, p.y - r, r * 2, r * 2); }
        x.globalCompositeOperation = 'source-over'; } },
    lave: { init() { P = Array.from({ length: 7 }, () => ({ x: R(0, W), y: R(0, H), vy: R(-25, 25), vx: R(-10, 10), r: R(.12, .22) })); },
      frame(dt) { x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
        P.forEach((p, i) => { p.y += p.vy * dt; p.x += p.vx * dt; if (p.y < -50 || p.y > H + 50) p.vy *= -1; if (p.x < 0 || p.x > W) p.vx *= -1; const r = p.r * Math.max(W, H);
          const g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, rgba(i % 2 ? C[0] : C[1], .45)); g.addColorStop(.6, rgba(C[3], .12)); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(p.x - r, p.y - r, r * 2, r * 2); });
        x.globalCompositeOperation = 'source-over'; } },
  };

  function boucle(now) {
    raf = requestAnimationFrame(boucle);
    if (document.hidden || document.body.classList.contains('playing')) { last = now; return; }
    if (now - last < 33) return; const dt = Math.min(.1, (now - (last || now)) / 1000); last = now;
    try { FX[type].frame(dt, (now - t0) / 1000); } catch (e) { stop(); }
  }
  function set(t, couleurs) {
    if (!t || !FX[t] || reduit() || !actif()) return stop();
    C = (couleurs || ['#ff8a1f', '#ff3d6e', '#7c5cff', '#b44dff']).slice(); while (C.length < 4) C.push(C[C.length - 1]);
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'fxbg'; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv); x = cv.getContext('2d'); addEventListener('resize', () => { if (cv && type) { taille(); FX[type].init(); } }); }
    taille(); type = t; extra = {}; x.clearRect(0, 0, W, H); FX[t].init(); document.body.classList.add('hasfx');
    if (!raf) { t0 = performance.now(); last = 0; raf = requestAnimationFrame(boucle); }
  }
  function stop() { type = null; if (raf) cancelAnimationFrame(raf); raf = 0; if (cv) { cv.remove(); cv = null; x = null; } document.body && document.body.classList.remove('hasfx'); }
  window.WalaxFx = { set, stop, liste: Object.keys(FX), actif, basculer(on) { try { localStorage.setItem('walax-fx', on ? '1' : '0'); } catch (e) { } } };
})();
