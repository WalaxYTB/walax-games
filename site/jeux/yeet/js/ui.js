/* Yeet Express — UI fx: particle backdrop, screen wipes, 3D tilt, animated counters, level ring, featured card, countdown */
(function () {
  const Y = window.Y, { $, $$ } = Y;

  /* ---------- pro vector icon set (no emoji anywhere) ---------- */
  const S = (vb, body, cls) => `<svg class="ic ${cls || ''}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;
  { const d = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); d.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden'); d.setAttribute('aria-hidden', 'true'); d.innerHTML = `<defs><radialGradient id="icg" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#fff6cc"/><stop offset=".45" stop-color="#ffc53d"/><stop offset="1" stop-color="#c27a00"/></radialGradient>
    <linearGradient id="lgF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d6"/><stop offset=".42" stop-color="#ffb53d"/><stop offset="1" stop-color="#ff5a14"/></linearGradient>
    <linearGradient id="lgR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1b2a4d"/><stop offset="1" stop-color="#0e1730"/></linearGradient>
    <linearGradient id="lgB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf7a"/><stop offset="1" stop-color="#d9741c"/></linearGradient></defs>`; document.body.prepend(d); }
  Y.IC = {
    coin: S('0 0 32 32', '<circle cx="16" cy="16.6" r="15" fill="#7a4600"/><circle cx="16" cy="15.4" r="14.4" fill="url(#icg)"/><circle cx="16" cy="15.4" r="10.6" fill="none" stroke="#a86400" stroke-width="1.5" opacity=".75"/><path d="M10.6 9.6h3.1l2.3 3.6 2.3-3.6h3.1l-3.9 5.9v5.6h-3v-5.6z" fill="#8a5200" transform="translate(0 1)"/><path d="M10.6 9.6h3.1l2.3 3.6 2.3-3.6h3.1l-3.9 5.9v5.6h-3v-5.6z" fill="#fff8e0"/>', 'coin'),
    gem: S('0 0 32 32', '<polygon points="16,1.5 29,11 16,30.5 3,11" fill="#4a1a9a"/><polygon points="16,2.5 27.4,11 16,28.6 4.6,11" fill="#8f4bff"/><polygon points="16,2.5 21.6,11 10.4,11" fill="#efe0ff"/><polygon points="16,2.5 27.4,11 21.6,11" fill="#c69bff"/><polygon points="16,2.5 4.6,11 10.4,11" fill="#a874ff"/><polygon points="10.4,11 21.6,11 16,28.6" fill="#b88aff"/><polygon points="21.6,11 27.4,11 16,28.6" fill="#7a3be6"/><polygon points="4.6,11 10.4,11 16,28.6" fill="#9a5cff"/><polygon points="12,4.5 14,4.5 11.5,9 9.5,9" fill="#fff" opacity=".8"/>', 'gem'),
    lock: S('0 0 24 24', '<path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="currentColor"/><rect x="11" y="13.5" width="2" height="4" rx="1" fill="#0b1122"/>'),
    check: S('0 0 24 24', '<circle cx="12" cy="12" r="11" fill="#3ddc84"/><path d="M6.5 12.5l3.6 3.6 7.4-8" fill="none" stroke="#06240f" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'),
    heart: S('0 0 24 24', '<path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3.1A4.6 4.6 0 0 1 20 10c0 5.8-8 11-8 11z" fill="currentColor"/>'),
    bolt: S('0 0 24 24', '<path d="M13.5 2L4 14h6.5L9.5 22 20 9.5h-6.6z" fill="currentColor"/>'),
    truck: S('0 0 24 24', '<path d="M2 6h12v9H2zM14 9h4l3 3.5V15h-7z" fill="currentColor"/><circle cx="6.5" cy="17" r="2.2" fill="currentColor"/><circle cx="17" cy="17" r="2.2" fill="currentColor"/>'),
    x: S('0 0 24 24', '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
    clock: S('0 0 24 24', '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 7v5.5l3.5 2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
    crown: S('0 0 24 24', '<path d="M3 18l-1-11 6 5 4-7 4 7 6-5-1 11z" fill="#ffc53d" stroke="#7a4600" stroke-width="1.2"/>'),
    star: S('0 0 24 24', '<path d="M12 2l2.9 6.6 7.1.7-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.3l7.1-.7z" fill="currentColor"/>'),
    target: S('0 0 24 24', '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>'),
    box: S('0 0 24 24', '<path d="M12 2l9 4.5v11L12 22l-9-4.5v-11z" fill="currentColor" opacity=".9"/><path d="M3 6.5L12 11l9-4.5M12 11v11" fill="none" stroke="#0b1122" stroke-width="1.4" opacity=".5"/>'),
    dice: S('0 0 24 24', '<rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor"/><g fill="#0b1122"><circle cx="8" cy="8" r="1.6"/><circle cx="16" cy="16" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="16" cy="8" r="1.6"/><circle cx="8" cy="16" r="1.6"/></g>'),
    skull: S('0 0 24 24', '<path d="M12 2a8 8 0 0 0-8 8c0 3 1.6 4.8 3 5.6V19h2v2h2v-2h2v2h2v-2h2v-3.4c1.4-.8 3-2.6 3-5.6a8 8 0 0 0-8-8z" fill="currentColor"/><circle cx="9" cy="11" r="2" fill="#0b1122"/><circle cx="15" cy="11" r="2" fill="#0b1122"/>')
  };
  const fillIc = () => $$('[data-ic]').forEach(e => { if (!e.dataset.done) { e.innerHTML = Y.IC[e.dataset.ic] || ''; e.dataset.done = 1; } }); fillIc(); Y.fillIc = fillIc;
  Y.cur = (c) => c === 'gems' ? Y.IC.gem : Y.IC.coin;
  /* ---------- particle backdrop (floating parcels, sparks, light streaks) ---------- */
  const cv = $('#fxbg'), x = cv.getContext('2d'); let W = 0, H = 0, parts = [];
  function rs() { W = cv.width = innerWidth * Math.min(2, devicePixelRatio || 1); H = cv.height = innerHeight * Math.min(2, devicePixelRatio || 1); cv.style.width = '100%'; cv.style.height = '100%'; }
  addEventListener('resize', rs); rs();
  for (let i = 0; i < 46; i++) parts.push(np(true));
  function np(init) { const k = Math.random(); return { x: Math.random() * W, y: init ? Math.random() * H : H + 40, s: k < .25 ? 10 + Math.random() * 14 : 2 + Math.random() * 3, v: .2 + Math.random() * .6, r: Math.random() * 6, vr: (Math.random() - .5) * .02, t: k < .25 ? 'box' : k < .4 ? 'streak' : 'spark', a: .15 + Math.random() * .45, sw: Math.random() * 6 }; }
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(50, now - last) / 16.7; last = now;
    if (!document.body.classList.contains('menu')) return;
    x.clearRect(0, 0, W, H); const dpr = W / innerWidth;
    for (const p of parts) {
      p.y -= p.v * dt * dpr; p.r += p.vr * dt; p.sw += .01 * dt; const px = p.x + Math.sin(p.sw) * 20 * dpr;
      x.save(); x.globalAlpha = p.a; x.translate(px, p.y); x.rotate(p.r);
      if (p.t === 'box') { const s = p.s * dpr; x.fillStyle = '#c99a5e'; x.fillRect(-s / 2, -s / 2, s, s); x.fillStyle = '#f2d49b'; x.fillRect(-s * .1, -s / 2, s * .2, s); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = dpr; x.strokeRect(-s / 2, -s / 2, s, s); }
      else if (p.t === 'streak') { const g = x.createLinearGradient(0, -30 * dpr, 0, 30 * dpr); g.addColorStop(0, 'rgba(255,157,46,0)'); g.addColorStop(.5, 'rgba(255,157,46,.9)'); g.addColorStop(1, 'rgba(255,157,46,0)'); x.fillStyle = g; x.fillRect(-1 * dpr, -30 * dpr, 2 * dpr, 60 * dpr); }
      else { x.fillStyle = '#ffd166'; x.beginPath(); x.arc(0, 0, p.s * dpr * .5, 0, 7); x.fill(); x.globalAlpha = p.a * .3; x.beginPath(); x.arc(0, 0, p.s * dpr * 2, 0, 7); x.fill(); }
      x.restore(); if (p.y < -60) Object.assign(p, np(false));
    }
  }
  requestAnimationFrame(frame);
  /* ---------- screen wipe ---------- */
  const wipe = $('#wipe');
  Y.wipe = (fn) => { wipe.classList.remove('go'); void wipe.offsetWidth; wipe.classList.add('go'); Y.sfx && Y.sfx('draw'); setTimeout(fn, 230); };
  /* ---------- 3D tilt on cards ---------- */
  addEventListener('mousemove', e => { const c = e.target.closest && e.target.closest('.it,.hbig,.fcard,.crate,.hmini'); $$('.tilting').forEach(t => { if (t !== c) { t.classList.remove('tilting'); t.style.transform = ''; } }); if (!c) return; const r = c.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5; c.classList.add('tilting'); c.style.transform = `perspective(700px) rotateY(${px * 14}deg) rotateX(${-py * 14}deg) translateY(-4px)`; });
  /* ---------- animated counters ---------- */
  Y.countTo = (el, to) => { const from = +(el.dataset.v || 0); if (from === to) { el.textContent = to.toLocaleString('fr-CA'); return; } el.dataset.v = to; const t0 = performance.now(), d = 700; const st = now => { const k = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e).toLocaleString('fr-CA'); if (k < 1) requestAnimationFrame(st); else { el.animate([{ transform: 'scale(1.25)', color: '#ffd166' }, { transform: 'scale(1)' }], { duration: 300 }); } }; requestAnimationFrame(st); };
  /* ---------- level ring ---------- */
  Y.setLevelRing = (lvl, frac) => { const c = $('#lvfg'); if (!c) return; const L = 2 * Math.PI * 23; c.style.strokeDasharray = L; c.style.strokeDashoffset = L * (1 - frac); $('#lvnum').textContent = lvl; };
  /* ---------- vector wordmark ---------- */
  const LOGO = `<svg class="lgsvg" viewBox="0 0 420 118" role="img" aria-label="Yeet Express">
    <g transform="translate(6 10)"><g class="lg-box"><path d="M30 4l28 13v32L30 62 2 49V17z" fill="#7a3a06"/><path d="M30 0l28 13v32L30 58 2 45V13z" fill="url(#lgB)"/><path d="M2 13l28 13 28-13" fill="none" stroke="#7a3a06" stroke-width="2.4"/><path d="M30 26v32" stroke="#7a3a06" stroke-width="2.4"/><path d="M16 6.5l28 13v9l-6-3v-7L10 9.5z" fill="#fff1d1" opacity=".9"/></g>
    <g class="lg-spd" stroke="#ff9d2e" stroke-linecap="round"><path d="M-4 30h-0" stroke-width="0"/><path d="M-2 24h-0"/></g></g>
    <g transform="translate(78 0) skewX(-10)">
      <text x="4" y="66" font-family="'Lilita One',Impact,sans-serif" font-size="70" letter-spacing="2" fill="#0a0f1d" stroke="#0a0f1d" stroke-width="14" stroke-linejoin="round">YEET</text>
      <text x="4" y="62" font-family="'Lilita One',Impact,sans-serif" font-size="70" letter-spacing="2" fill="#7a2c00" stroke="#7a2c00" stroke-width="6" stroke-linejoin="round">YEET</text>
      <text x="4" y="58" font-family="'Lilita One',Impact,sans-serif" font-size="70" letter-spacing="2" fill="url(#lgF)">YEET</text>
      <path d="M8 22h150" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
    </g>
    <g transform="translate(250 14)" stroke="#ff9d2e" stroke-linecap="round" class="lg-lines"><path d="M0 8h46" stroke-width="5"/><path d="M14 22h62" stroke-width="5" stroke-opacity=".7"/><path d="M4 36h38" stroke-width="5" stroke-opacity=".45"/></g>
    <g transform="translate(80 78) skewX(-14)"><path d="M0 0h232l-10 30H-10z" fill="url(#lgR)" stroke="#ff9d2e" stroke-width="2"/><path d="M236 0h12l-10 30h-12z" fill="#ff9d2e"/><path d="M254 0h6l-10 30h-6z" fill="#ff9d2e" opacity=".55"/>
      <text x="112" y="22.5" text-anchor="middle" font-family="'Lilita One',Impact,sans-serif" font-size="21" letter-spacing="11" fill="#f5f2ea">EXPRESS</text></g>
  </svg>`;
  $$('.logo').forEach(l => { l.innerHTML = LOGO; l.classList.add('lgv'); });
  /* ---------- countdown to daily reset ---------- */
  Y.resetLeft = () => { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const s = Math.floor((m - n) / 1000); const h = Math.floor(s / 3600), mi = Math.floor(s % 3600 / 60), se = s % 60; return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}:${String(se).padStart(2, '0')}`; };
  setInterval(() => $$('.tleft').forEach(e => e.textContent = Y.resetLeft()), 1000);
  /* ---------- stagger helper ---------- */
  Y.stagger = sel => $$(sel).forEach((e, i) => e.style.setProperty('--i', i));
})();
