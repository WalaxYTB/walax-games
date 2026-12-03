/* Yeet Express — cosmetics factory: procedural skins (animated by rarity), weapon models (pistol, sniper, 8 knife styles),
   unique inspect choreographies, generated catalogue (~1000 items, every look and every inspect checked unique) */
(function () {
  const Y = window.Y, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const RN = seed => { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; };
  const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 2147483645 + 1; };
  const hsl = (h, s, l, a) => `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a == null ? 1 : a})`;
  const sm = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), clamp = cl;
  const TAU = Math.PI * 2;

  /* ---------- palettes ---------- */
  const HUES = ['Rouge', 'Vermillon', 'Orange', 'Ambre', 'Or', 'Citron', 'Lime', 'Chartreuse', 'Vert', 'Émeraude', 'Jade', 'Turquoise', 'Cyan', 'Azur', 'Bleu', 'Saphir', 'Indigo', 'Violet', 'Améthyste', 'Magenta', 'Fuchsia', 'Framboise', 'Rose', 'Corail'];
  const SCH = {
    mono: { n: '', f: h => [hsl(h, 55, 16), hsl(h, 62, 36), hsl(h, 72, 56), hsl(h, 60, 82)] },
    duel: { n: 'Duel', f: h => [hsl(h, 50, 18), hsl(h, 66, 44), hsl(h + 180, 82, 56), hsl(h + 180, 60, 82)] },
    tri: { n: 'Tri', f: h => [hsl(h, 55, 22), hsl(h + 120, 66, 48), hsl(h + 240, 72, 56), hsl(h, 22, 90)] },
    degrade: { n: 'Dégradé', f: h => [hsl(h, 62, 20), hsl(h + 25, 72, 44), hsl(h + 50, 82, 58), hsl(h + 15, 72, 82)] },
    neon: { n: 'Néon', f: h => ['#07080d', hsl(h, 100, 52), hsl(h + 40, 100, 62), '#ffffff'] },
    pastel: { n: 'Pastel', f: h => [hsl(h, 42, 76), hsl(h + 30, 56, 68), hsl(h - 30, 62, 62), '#ffffff'] },
    metal: { n: 'Métal', f: h => [hsl(h, 22, 20), hsl(44, 72, 52), hsl(h, 30, 64), '#fff7d6'] },
    contraste: { n: 'Contraste', f: h => ['#0d0f14', '#f1f2f5', hsl(h, 86, 52), hsl(h, 92, 70)] },
    ombre: { n: 'Ombre', f: h => ['#050507', hsl(h, 72, 26), hsl(h, 82, 44), hsl(h, 64, 66)] },
    glace: { n: 'Givré', f: h => [hsl(h, 40, 84), hsl(h, 62, 68), '#ffffff', hsl(h + 20, 82, 52)] }
  };
  const SCHK = Object.keys(SCH);
  const palette = L => L.pal || SCH[L.sch].f(L.h * 15);

  /* ---------- patterns (vector, smooth; every one reacts to time t for animated tiers) ---------- */
  const pc = document.createElement('canvas'); pc.width = pc.height = 40; const pcx = pc.getContext('2d'); const pimg = pcx.createImageData(40, 40);
  const hexRGB = c => { const d = document.createElement('canvas').getContext('2d'); d.fillStyle = c; return d.fillStyle; };
  const rgbCache = {}; const toRGB = c => { if (rgbCache[c]) return rgbCache[c]; const x = document.createElement('canvas'); x.width = x.height = 1; const g = x.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return (rgbCache[c] = [d[0], d[1], d[2]]); };
  const fr = (a, b) => ((Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1 + 1) % 1;
  const PAT = {
    bandes: { n: 'Bandes', f(x, S, C, r, t) { x.fillStyle = C[0]; x.fillRect(0, 0, S, S); x.translate(S / 2, S / 2); x.rotate(-Math.PI / 4); const o = (t * 18) % 48; for (let i = -S * 1.6; i < S * 1.6; i += 48) { x.fillStyle = C[1]; x.fillRect(i + o, -S, 18, S * 2); x.fillStyle = C[2]; x.fillRect(i + o + 22, -S, 8, S * 2); x.fillStyle = C[3]; x.fillRect(i + o + 34, -S, 3, S * 2); } } },
    tigre: { n: 'Tigre', f(x, S, C, r, t) { x.fillStyle = C[2]; x.fillRect(0, 0, S, S); for (let i = 0; i < 9; i++) { const y0 = r() * S, th = 4 + r() * 9, ph = r() * 6 + t * 1.4, am = 4 + r() * 7; x.fillStyle = C[0]; x.beginPath(); for (let X = -8; X <= S + 8; X += 4) x.lineTo(X, y0 + Math.sin(X * .06 + ph) * am - th * Math.abs(Math.sin(X * .035 + ph))); for (let X = S + 8; X >= -8; X -= 4) x.lineTo(X, y0 + Math.sin(X * .06 + ph) * am + th * .3); x.fill(); } x.globalAlpha = .45; x.strokeStyle = C[3]; x.lineWidth = 1; for (let i = 0; i < 5; i++) { const y = r() * S; x.beginPath(); for (let X = 0; X <= S; X += 6) x.lineTo(X, y + Math.sin(X * .08 + t) * 3); x.stroke(); } } },
    digital: { n: 'Digital', f(x, S, C, r, t) { const n = 16, c = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = r(); let k = v < .4 ? 0 : v < .7 ? 1 : v < .9 ? 2 : 3; if (t > 0 && fr(i + Math.floor(t * 5) * 7.1, j) < .08) k = (k + 1) % 4; x.fillStyle = C[k]; x.fillRect(i * c, j * c, c + .5, c + .5); } } },
    woodland: { n: 'Forêt', f(x, S, C, r, t) { x.fillStyle = C[1]; x.fillRect(0, 0, S, S); for (const col of [C[0], C[2], C[3]]) for (let n = 0; n < 9; n++) { const X = (r() * S + t * 8) % S, Yy = r() * S, a = 6 + r() * 15, b = 4 + r() * 10, ro = r() * 3; x.fillStyle = col; for (const o of [0, -S, S]) { x.beginPath(); x.ellipse(X + o, Yy, a, b, ro, 0, TAU); x.fill(); } } } },
    hexa: { n: 'Hexa', f(x, S, C, r, t) { x.fillStyle = C[0]; x.fillRect(0, 0, S, S); const R = S / 10, w = R * Math.sqrt(3); for (let j = -1; j < S / (R * 1.5) + 1; j++) for (let i = -1; i < S / w + 1; i++) { const cx = i * w + (j % 2 ? w / 2 : 0), cy = j * R * 1.5, ph = r() * 6, fill = r() < .3; x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(cx + Math.cos(a) * R * .92, cy + Math.sin(a) * R * .92); } x.closePath(); if (fill) { x.fillStyle = C[1]; x.fill(); } if (t > 0) { const g = Math.max(0, Math.sin(t * 3 + ph)); if (g > .2) { x.globalAlpha = g * .8; x.fillStyle = C[2]; x.fill(); x.globalAlpha = 1; } } x.strokeStyle = C[2]; x.lineWidth = 1.5; x.stroke(); } } },
    vagues: { n: 'Vagues', f(x, S, C, r, t) { for (let i = -1; i < 10; i++) { const y0 = i * S / 8, ph = i * .7 + t * 1.5; x.fillStyle = C[(i + 4) % 4]; x.beginPath(); x.moveTo(0, S); for (let X = 0; X <= S; X += 4) x.lineTo(X, y0 + Math.sin(X / S * TAU * 2 + ph) * 6); x.lineTo(S, S); x.fill(); } } },
    pois: { n: 'Pois', f(x, S, C, r, t) { x.fillStyle = C[1]; x.fillRect(0, 0, S, S); const st = S / 8; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const cx = i * st + (j % 2 ? st / 2 : 0), cy = j * st, rr = (j % 2 ? 3.2 : 4.6) * (1 + (t > 0 ? .3 * Math.sin(t * 3 + i + j) : 0)); x.fillStyle = C[3]; x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.fill(); x.strokeStyle = C[2]; x.lineWidth = 1.2; x.beginPath(); x.arc(cx, cy, rr + 2, 0, TAU); x.stroke(); } } },
    damier: { n: 'Damier', f(x, S, C, r, t) { const z = S / 8, o = (t * 10) % (z * 2); for (let j = -2; j < 10; j++) for (let i = -2; i < 10; i++) { x.fillStyle = (i + j) % 2 ? C[0] : C[1]; x.fillRect(i * z + o, j * z + o, z + .5, z + .5); if (r() < .15) { x.fillStyle = C[3]; x.fillRect(i * z + o + z * .35, j * z + o + z * .35, z * .3, z * .3); } } x.strokeStyle = C[2]; x.globalAlpha = .4; x.lineWidth = 1; for (let i = -2; i < 10; i++) { x.beginPath(); x.moveTo(i * z + o, 0); x.lineTo(i * z + o, S); x.stroke(); x.beginPath(); x.moveTo(0, i * z + o); x.lineTo(S, i * z + o); x.stroke(); } } },
    chevrons: { n: 'Chevrons', f(x, S, C, r, t) { x.fillStyle = C[0]; x.fillRect(0, 0, S, S); const h = S / 6, o = (t * 12) % h; x.lineWidth = S / 14; x.lineJoin = 'miter'; for (let j = -1; j < 8; j++) { x.strokeStyle = C[1 + (j + 3) % 3]; x.beginPath(); for (let i = 0; i <= 8; i++) x.lineTo(i * S / 4 - S / 8, j * h + o + (i % 2 ? S / 12 : -S / 12)); x.stroke(); } } },
    marbre: { n: 'Marbre', f(x, S, C, r, t) { x.fillStyle = C[3]; x.fillRect(0, 0, S, S); x.globalAlpha = .3; x.strokeStyle = C[2]; x.lineWidth = 14; x.beginPath(); x.moveTo(-10, r() * S); x.bezierCurveTo(S * .3, r() * S, S * .6, r() * S, S + 10, r() * S); x.stroke(); for (let i = 0; i < 14; i++) { x.globalAlpha = .25 + r() * .55; x.strokeStyle = i % 3 ? C[1] : C[0]; x.lineWidth = .6 + r() * 2; const d = Math.sin(t * .5 + i) * 4; x.beginPath(); x.moveTo(r() * S, -5); x.bezierCurveTo(r() * S + d, r() * S, r() * S - d, r() * S, r() * S, S + 5); x.stroke(); } } },
    carbone: { n: 'Carbone', f(x, S, C, r, t) { const z = 8; for (let j = 0; j < S / z; j++) for (let i = 0; i < S / z; i++) { const hz = (i + j) % 2; const g = hz ? x.createLinearGradient(i * z, 0, i * z + z, 0) : x.createLinearGradient(0, j * z, 0, j * z + z); g.addColorStop(0, C[0]); g.addColorStop(.5, C[1]); g.addColorStop(1, C[0]); x.fillStyle = g; x.fillRect(i * z, j * z, z, z); } const bx = t > 0 ? (t * 40) % (S * 2) - S / 2 : S / 3; const g = x.createLinearGradient(bx - 20, 0, bx + 20, S); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); x.fillStyle = C[2]; x.globalAlpha = .18; x.fillRect(0, 0, S, S); } },
    circuit: { n: 'Circuit', f(x, S, C, r, t) { x.fillStyle = C[0]; x.fillRect(0, 0, S, S); for (let p = 0; p < 14; p++) { let X = r() * S, Yy = r() * S; const pts = [[X, Yy]], n = 3 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { const L = 8 + r() * 26; if (k % 2) X += (r() < .5 ? -1 : 1) * L; else Yy += (r() < .5 ? -1 : 1) * L; pts.push([X, Yy]); } x.strokeStyle = C[1]; x.lineWidth = 2; x.beginPath(); pts.forEach(q => x.lineTo(q[0], q[1])); x.stroke(); x.fillStyle = C[2]; for (const q of [pts[0], pts[pts.length - 1]]) { x.beginPath(); x.arc(q[0], q[1], 2.6, 0, TAU); x.fill(); } if (t > 0) { const ph = r(), f = (t * .5 + ph) % 1, seg = f * (pts.length - 1), si = Math.floor(seg), u = seg - si, a = pts[si], b = pts[si + 1] || a; x.fillStyle = C[3]; x.shadowColor = C[3]; x.shadowBlur = 8; x.beginPath(); x.arc(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 2.4, 0, TAU); x.fill(); x.shadowBlur = 0; } else r(); } } },
    flammes: { n: 'Flammes', f(x, S, C, r, t) { const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, C[0]); g.addColorStop(1, C[1]); x.fillStyle = g; x.fillRect(0, 0, S, S); for (let l = 0; l < 2; l++) for (let i = 0; i < 9; i++) { const x0 = i * S / 8 + r() * 6 - 4, h = S * (.38 + r() * .45) * (1 + .14 * Math.sin(t * 6 + i * 1.7)) * (l ? .6 : 1), w = S / 9 * (l ? .6 : 1), sw = Math.sin(t * 3 + i) * 6; const gg = x.createLinearGradient(0, S, 0, S - h); gg.addColorStop(0, C[2]); gg.addColorStop(1, C[3]); x.fillStyle = gg; x.globalAlpha = l ? .8 : 1; x.beginPath(); x.moveTo(x0 - w, S); x.quadraticCurveTo(x0 - w * .6 + sw * .5, S - h * .5, x0 + sw, S - h); x.quadraticCurveTo(x0 + w * .7 + sw * .5, S - h * .45, x0 + w, S); x.fill(); } } },
    galaxie: { n: 'Galaxie', f(x, S, C, r, t) { x.fillStyle = C[0]; x.fillRect(0, 0, S, S); for (let i = 0; i < 5; i++) { const a = r() * TAU + t * .2, d = r() * S * .35, X = S / 2 + Math.cos(a) * d, Yy = S / 2 + Math.sin(a) * d, R = S * (.25 + r() * .3); const g = x.createRadialGradient(X, Yy, 0, X, Yy, R); g.addColorStop(0, i % 2 ? C[1] : C[2]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = .55; x.fillStyle = g; x.fillRect(0, 0, S, S); } for (let i = 0; i < 70; i++) { const X = r() * S, Yy = r() * S, s = r() * 1.6 + .4; x.globalAlpha = t > 0 ? .4 + .6 * Math.abs(Math.sin(t * 3 + i)) : .9; x.fillStyle = i % 5 ? '#ffffff' : C[3]; x.beginPath(); x.arc(X, Yy, s, 0, TAU); x.fill(); } } },
    fissures: { n: 'Lave', f(x, S, C, r, t) { x.fillStyle = C[0]; x.fillRect(0, 0, S, S); x.globalAlpha = .4; x.fillStyle = C[1]; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(r() * S, r() * S, 6 + r() * 16, 0, TAU); x.fill(); } x.globalAlpha = 1; const gl = t > 0 ? .55 + .45 * Math.sin(t * 2.5) : 1; const crack = (X, Yy, a, n, w) => { x.beginPath(); x.moveTo(X, Yy); for (let k = 0; k < n; k++) { a += (r() - .5) * 1.2; X += Math.cos(a) * 9; Yy += Math.sin(a) * 9; x.lineTo(X, Yy); if (r() < .2 && w > 1) { x.stroke(); crack(X, Yy, a + (r() - .5) * 2, 4, w * .6); x.beginPath(); x.moveTo(X, Yy); } } x.stroke(); }; x.shadowColor = C[2]; x.shadowBlur = 10 * gl; x.strokeStyle = C[2]; x.globalAlpha = .6 + .4 * gl; for (let i = 0; i < 6; i++) { x.lineWidth = 3; crack(r() * S, r() * S, r() * TAU, 9, 3); } x.shadowBlur = 0; x.strokeStyle = C[3]; x.lineWidth = 1; for (let i = 0; i < 4; i++) crack(r() * S, r() * S, r() * TAU, 6, 1); } },
    ecailles: { n: 'Écailles', f(x, S, C, r, t) { x.fillStyle = C[0]; x.fillRect(0, 0, S, S); const R = S / 10; for (let j = -1; j < S / (R * .8) + 1; j++) for (let i = -1; i < S / (R * 2) + 1; i++) { const cx = i * R * 2 + (j % 2 ? R : 0), cy = j * R * .8; x.fillStyle = r() < .25 ? C[2] : C[1]; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI); x.fill(); x.strokeStyle = C[0]; x.lineWidth = 1.2; x.stroke(); x.globalAlpha = t > 0 ? .25 + .6 * Math.max(0, Math.sin(t * 2 - (i + j) * .6)) : .5; x.strokeStyle = C[3]; x.beginPath(); x.arc(cx, cy, R * .7, .3, Math.PI - .3); x.stroke(); x.globalAlpha = 1; } } },
    plasma: { n: 'Plasma', f(x, S, C, r, t) { const A = [0, 1, 2, 3].map(i => toRGB(C[i])), o = r() * 10; for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) { let v = Math.sin(i * .25 + t + o) + Math.sin(j * .21 - t * 1.3) + Math.sin((i + j) * .15 + t * .7) + Math.sin(Math.hypot(i - 20, j - 20) * .3 - t * 2); v = (v + 4) / 8 * 3; const k = Math.min(2, Math.floor(v)), u = v - k, a = A[k], b = A[k + 1], p = (j * 40 + i) * 4; pimg.data[p] = a[0] + (b[0] - a[0]) * u; pimg.data[p + 1] = a[1] + (b[1] - a[1]) * u; pimg.data[p + 2] = a[2] + (b[2] - a[2]) * u; pimg.data[p + 3] = 255; } pcx.putImageData(pimg, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(pc, 0, 0, S, S); } },
    topo: { n: 'Topo', f(x, S, C, r, t) { x.fillStyle = C[0]; x.fillRect(0, 0, S, S); for (let c = 0; c < 3; c++) { const cx = r() * S, cy = r() * S, ph = r() * 6; for (let k = 0; k < 16; k++) { const rad = k * 7 + (t * 6) % 7; x.strokeStyle = k % 5 === 0 ? C[3] : k % 2 ? C[1] : C[2]; x.lineWidth = k % 5 === 0 ? 2 : 1; x.beginPath(); for (let a = 0; a <= 40; a++) { const an = a / 40 * TAU, rr = rad + Math.sin(an * 3 + ph) * 3; x.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); } x.stroke(); } } } },
    zebre: { n: 'Zèbre', f(x, S, C, r, t) { x.fillStyle = C[3]; x.fillRect(0, 0, S, S); for (let i = 0; i < 10; i++) { const x0 = i * S / 9 + r() * 4, w = 3 + r() * 6, ph = r() * 6 + t; x.fillStyle = C[0]; x.beginPath(); for (let Yy = -4; Yy <= S + 4; Yy += 4) x.lineTo(x0 + Math.sin(Yy * .07 + ph) * 6, Yy); for (let Yy = S + 4; Yy >= -4; Yy -= 4) x.lineTo(x0 + Math.sin(Yy * .07 + ph) * 6 + w * (1 + Math.sin(Yy * .05 + i)), Yy); x.fill(); } } },
    leopard: { n: 'Léopard', f(x, S, C, r, t) { x.fillStyle = C[2]; x.fillRect(0, 0, S, S); for (let i = 0; i < 24; i++) { const X = r() * S, Yy = r() * S, R = (4 + r() * 5) * (t > 0 ? 1 + .12 * Math.sin(t * 2 + i) : 1); x.fillStyle = C[1]; x.globalAlpha = .85; x.beginPath(); x.arc(X, Yy, R * .6, 0, TAU); x.fill(); x.globalAlpha = 1; x.strokeStyle = C[0]; x.lineWidth = 2.6; for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + r() * .5; x.beginPath(); x.arc(X, Yy, R, a, a + 1.1); x.stroke(); } } } },
    aquarelle: { n: 'Aquarelle', f(x, S, C, r, t) { x.fillStyle = C[3]; x.fillRect(0, 0, S, S); for (let i = 0; i < 26; i++) { const X = r() * S + Math.sin(t * .8 + i) * 4, Yy = r() * S + Math.cos(t * .7 + i) * 4, R = 10 + r() * 22; x.globalAlpha = .18 + r() * .2; x.fillStyle = C[Math.floor(r() * 3)]; x.beginPath(); x.arc(X, Yy, R, 0, TAU); x.fill(); } } },
    eclair: { n: 'Éclair', f(x, S, C, r, t) { const g = x.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S * .8); g.addColorStop(0, C[1]); g.addColorStop(1, C[0]); x.fillStyle = g; x.fillRect(0, 0, S, S); const r2 = RN(hash('e' + Math.floor(t * 3)) + Math.floor(r() * 99)); const fl = t > 0 ? .5 + .5 * Math.abs(Math.sin(t * 9)) : 1; for (let b = 0; b < 4; b++) { let X = r2() * S, Yy = -4; x.beginPath(); x.moveTo(X, Yy); while (Yy < S + 4) { X += (r2() - .5) * 18; Yy += 6 + r2() * 10; x.lineTo(X, Yy); } x.shadowColor = C[2]; x.shadowBlur = 10; x.globalAlpha = fl; x.strokeStyle = C[2]; x.lineWidth = 3; x.stroke(); x.shadowBlur = 0; x.strokeStyle = C[3]; x.lineWidth = 1; x.stroke(); } } },
    prisme: { n: 'Prisme', f(x, S, C, r, t) { const z = S / 6, sh = Math.floor(t * 1.5); for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) { const idx = (i + j + Math.floor(r() * 2) + k + sh) % 4; x.fillStyle = C[idx]; x.beginPath(); if (k) { x.moveTo(i * z, j * z); x.lineTo(i * z + z, j * z); x.lineTo(i * z + z, j * z + z); } else { x.moveTo(i * z, j * z); x.lineTo(i * z, j * z + z); x.lineTo(i * z + z, j * z + z); } x.closePath(); x.fill(); x.globalAlpha = .25; x.strokeStyle = C[3]; x.stroke(); x.globalAlpha = 1; } } },
    runes: { n: 'Runes', f(x, S, C, r, t) { x.fillStyle = C[0]; x.fillRect(0, 0, S, S); const z = S / 6; x.lineCap = 'round'; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const gl = t > 0 ? .3 + .7 * Math.max(0, Math.sin(t * 2 + (i * 6 + j) * 1.3)) : 1; x.globalAlpha = gl; x.strokeStyle = C[2]; x.shadowColor = C[3]; x.shadowBlur = 6 * gl; x.lineWidth = 1.8; const P = k => [i * z + z * (.22 + (k % 3) * .28), j * z + z * (.2 + Math.floor(k / 3) * .3)]; const n = 3 + Math.floor(r() * 2); x.beginPath(); for (let s = 0; s < n; s++) { const a = P(Math.floor(r() * 9)), b = P(Math.floor(r() * 9)); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); } x.stroke(); } x.shadowBlur = 0; } },
    glitch: { n: 'Glitch', f(x, S, C, r, t) { x.fillStyle = C[1]; x.fillRect(0, 0, S, S); const r2 = RN(hash('g' + Math.floor(t * 8)) + Math.floor(r() * 999)); for (let i = 0; i < 20; i++) { const Yy = r2() * S, h = 1 + r2() * 7, o = r2() * S * .3; x.fillStyle = C[Math.floor(r2() * 4)]; x.fillRect(o - S * .15, Yy, S * (.4 + r2() * .8), h); } x.globalAlpha = .5; x.fillStyle = '#ff2a6d'; x.fillRect(r2() * S, r2() * S, 20, 3); x.fillStyle = '#05d9e8'; x.fillRect(r2() * S, r2() * S, 26, 2); } },
    aurore: { n: 'Aurore', f(x, S, C, r, t) { const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#05060c'); g.addColorStop(1, C[0]); x.fillStyle = g; x.fillRect(0, 0, S, S); for (let i = 0; i < 5; i++) { const ph = r() * 6; for (let X = 0; X < S; X += 2) { const y0 = S * (.15 + .1 * Math.sin(X * .04 + ph + t * .6)), h = S * (.45 + .25 * Math.sin(X * .05 + i + t * .8)); const gg = x.createLinearGradient(0, y0, 0, y0 + h); gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(.5, C[1 + i % 3]); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = .28; x.fillStyle = gg; x.fillRect(X, y0, 2, h); } } x.globalAlpha = .8; x.fillStyle = '#fff'; for (let i = 0; i < 20; i++) x.fillRect(r() * S, r() * S * .4, 1, 1); } },
    nid: { n: 'Nid d’abeille', f(x, S, C, r, t) { x.fillStyle = C[2]; x.fillRect(0, 0, S, S); const R = S / 14, w = R * Math.sqrt(3); for (let j = -1; j < S / (R * 1.5) + 1; j++) for (let i = -1; i < S / w + 1; i++) { const cx = i * w + (j % 2 ? w / 2 : 0), cy = j * R * 1.5; const gr = x.createRadialGradient(cx, cy - R * .3, 0, cx, cy, R); gr.addColorStop(0, C[3]); gr.addColorStop(1, C[1]); x.fillStyle = gr; x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(cx + Math.cos(a) * R * .82, cy + Math.sin(a) * R * .82); } x.fill(); if (t > 0 && fr(i + Math.floor(t * 2), j) < .1) { x.globalAlpha = .7; x.fillStyle = C[0]; x.fill(); x.globalAlpha = 1; } } } },
    spirale: { n: 'Spirale', f(x, S, C, r, t) { x.fillStyle = C[0]; x.fillRect(0, 0, S, S); x.translate(S / 2, S / 2); x.rotate(t * .8 + r() * 6); for (let k = 0; k < 4; k++) { x.strokeStyle = C[1 + k % 3]; x.lineWidth = 6 - k; x.beginPath(); for (let a = 0; a < 26; a += .2) { const rr = a * 2.8; x.lineTo(Math.cos(a + k * Math.PI / 2) * rr, Math.sin(a + k * Math.PI / 2) * rr); } x.stroke(); } } },
    ruban: { n: 'Rubans', f(x, S, C, r, t) { x.fillStyle = C[3]; x.fillRect(0, 0, S, S); for (let i = 0; i < 7; i++) { const y0 = r() * S, ph = r() * 6 + t * 1.2, w = 5 + r() * 9; x.strokeStyle = C[i % 3]; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); for (let X = -10; X <= S + 10; X += 4) x.lineTo(X, y0 + Math.sin(X * .05 + ph) * 14 + Math.sin(X * .13 + ph * 2) * 4); x.stroke(); } } },
    acier: { n: 'Acier', f(x, S, C, r, t) { const g = x.createLinearGradient(0, 0, S, S); g.addColorStop(0, C[1]); g.addColorStop(.5, C[3]); g.addColorStop(1, C[0]); x.fillStyle = g; x.fillRect(0, 0, S, S); x.globalAlpha = .18; for (let i = 0; i < 90; i++) { x.strokeStyle = r() < .5 ? '#ffffff' : '#000000'; x.lineWidth = .5; const Yy = r() * S; x.beginPath(); x.moveTo(0, Yy); x.lineTo(S, Yy + (r() - .5) * 2); x.stroke(); } } }
  };
  const PATK = Object.keys(PAT).filter(k => k !== 'acier');
  const SIMPLE = ['bandes', 'tigre', 'digital', 'woodland', 'pois', 'damier', 'chevrons', 'marbre', 'carbone', 'zebre', 'leopard', 'ecailles', 'topo', 'vagues', 'hexa', 'prisme', 'aquarelle', 'nid', 'ruban'];
  const FANCY = ['galaxie', 'plasma', 'aurore', 'eclair', 'circuit', 'flammes', 'fissures', 'glitch', 'runes', 'spirale', 'hexa', 'prisme'];

  /* ---------- skins: canvas texture + materials + per-rarity animation ---------- */
  const FIN = { mat: { sh: 8, sp: 0x111111 }, gloss: { sh: 60, sp: 0x444444 }, metal: { sh: 110, sp: 0xbbbbbb } };
  function makeSkin(L, size) {
    size = size || 128; const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 4;
    const C = palette(L), seed = hash(L.key || (L.pat + L.h + L.sch));
    const hr = RN(seed * 7 + 13); const a0 = L.an || {}; const myth = a0.hue !== undefined || (a0.glow || 0) >= .24, leg = !myth && a0.redraw;
    const spd = a0.redraw ? (myth ? 2.6 + hr() * 1.8 : hr() < .55 ? 1.8 + hr() : 1) : 1, sweep = a0.redraw && (myth || hr() < .5), sweepC = C[3];
    const draw = t => { x.save(); x.globalAlpha = 1; x.shadowBlur = 0; x.clearRect(0, 0, size, size); (PAT[L.pat] || PAT.acier).f(x, size, C, RN(seed), t * spd); x.restore();
      if (sweep && t > 0) { x.save(); const p = ((t * (myth ? .9 : .6)) % 1.6 - .3) * size * 1.6; const g = x.createLinearGradient(p - 30, 0, p + 30, size); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, myth ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(0, 0, size, size);
        if (myth) { x.globalAlpha = .35 + .25 * Math.sin(t * 4); x.strokeStyle = sweepC; x.lineWidth = 3; x.strokeRect(1.5, 1.5, size - 3, size - 3); } x.restore(); }
      tex.needsUpdate = true; };
    draw(0);
    const sk = { L, C, canvas: c, tex, draw, last: -1, mats: [] };
    sk.mat = (o) => { const f = FIN[L.fin || 'gloss']; const m = new THREE.MeshPhongMaterial(Object.assign({ map: tex, color: '#ffffff', flatShading: true, shininess: f.sh, specular: f.sp }, o || {})); const a = L.an || {}; if (a.glow) { m.emissiveMap = tex; m.emissive = new THREE.Color('#ffffff'); m.emissiveIntensity = a.glow; } sk.mats.push(m); return m; };
    sk.update = t => { const a = L.an || {}; if (a.redraw && t - sk.last > 1 / 30) { sk.last = t; draw(t); } if (a.scroll) tex.offset.set(t * a.scroll[0], t * a.scroll[1]); for (const m of sk.mats) { if (a.pulse && a.glow) m.emissiveIntensity = a.glow * (.5 + .5 * Math.sin(t * a.pulse)); if (a.hue) m.color.setHSL((t * a.hue) % 1, .6, .8); } };
    return sk;
  }
  const skinCache = new Map();
  const skinOf = it => { if (!it || !it.look || !it.look.pat) return null; if (!skinCache.has(it.id)) skinCache.set(it.id, makeSkin(it.look)); return skinCache.get(it.id); };

  /* ---------- weapon models ---------- */
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const fl = (c, sh) => new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: sh == null ? 30 : sh, specular: 0x2a2a2a });
  const DM = { dark: fl('#3d434c'), black: fl('#24272d', 18), grip: fl('#2f3238', 8), steel: fl('#8d97a3', 70), wood: fl('#6b4423', 10), lens: new THREE.MeshPhongMaterial({ color: '#8fd3ff', emissive: '#1d4a66', shininess: 120, specular: 0xffffff, flatShading: true }), skin: new THREE.MeshLambertMaterial({ color: '#f1c27d' }), wrap: fl('#1b1b22', 5), gold: fl('#d9a93a', 90) };
  const oct = (r1, r2, l, m) => { const g = new THREE.CylinderGeometry(r1, r2, l, 8); g.rotateX(Math.PI / 2); return new THREE.Mesh(g, m); };
  const put = (par, mesh, x, y, z, rx, ry, rz) => { mesh.position.set(x, y, z); mesh.rotation.set(rx || 0, ry || 0, rz || 0); par.add(mesh); return mesh; };
  const ext = (pts, depth, holes) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); (holes || []).forEach(h => { const p = new THREE.Path(); p.absarc(h[0], h[1], h[2], 0, TAU, true); s.holes.push(p); }); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 }); g.rotateY(Math.PI / 2); g.translate(-depth / 2, 0, 0); return g; };
  const KSTY = {
    classique: { n: 'Couteau classique', L: .27, blade: true },
    karambit: { n: 'Karambit', L: .2, blade: true },
    katana: { n: 'Katana', L: .56, blade: true },
    hache: { n: 'Hache', L: .2, blade: false },
    papillon: { n: 'Papillon', L: .21, blade: true },
    couperet: { n: 'Couperet', L: .2, blade: false },
    machette: { n: 'Machette', L: .4, blade: true },
    dague: { n: 'Dague', L: .26, blade: true }
  };
  const KSTYK = Object.keys(KSTY);
  function buildKnife(style, body, hand) {
    const g = new THREE.Group(), BL = body, H = hand;
    const blade = m => { const me = new THREE.Mesh(m, BL); g.add(me); return me; };
    if (style === 'classique') { put(g, new THREE.Mesh(B(.034, .05, .15), H), 0, 0, .075); put(g, new THREE.Mesh(B(.06, .07, .02), DM.dark), 0, .004, 0); blade(ext([[0, -.018], [.2, -.014], [.27, .008], [.24, .022], [0, .024]], .011)); }
    else if (style === 'karambit') { put(g, new THREE.Mesh(B(.03, .045, .11), H), 0, -.004, .055); const ring = new THREE.Mesh(new THREE.TorusGeometry(.026, .007, 6, 14).rotateY(Math.PI / 2), DM.dark); put(g, ring, 0, -.01, .13); blade(ext([[0, .022], [.06, .03], [.12, .02], [.17, -.012], [.2, -.06], [.188, -.078], [.155, -.032], [.1, -.006], [.05, .002], [0, -.012]], .01)); }
    else if (style === 'katana') { const hd = put(g, new THREE.Mesh(B(.028, .034, .2), H), 0, 0, .1); for (let i = 0; i < 6; i++) put(g, new THREE.Mesh(B(.032, .02, .02), DM.wrap), 0, 0, .02 + i * .032, 0, 0, Math.PI / 4); put(g, oct(.036, .036, .012, DM.gold), 0, 0, 0); put(g, new THREE.Mesh(B(.014, .036, .03), DM.gold), 0, 0, -.02); blade(ext([[0, -.014], [.2, -.012], [.4, -.002], [.53, .016], [.565, .034], [.5, .028], [.3, .015], [0, .013]], .008)); }
    else if (style === 'hache') { const hd = new THREE.Mesh(new THREE.CylinderGeometry(.015, .018, .42, 8).rotateX(Math.PI / 2), H); put(g, hd, 0, 0, .05); const head = new THREE.Mesh(ext([[-.05, 0], [.035, 0], [.055, .08], [.085, .14], [-.11, .14], [-.075, .08]], .016), BL); head.rotation.x = 0; put(g, head, 0, -.035, -.12); put(g, new THREE.Mesh(B(.024, .04, .05), DM.dark), 0, -.02, -.12); put(g, new THREE.Mesh(B(.012, .03, .05), BL), 0, -.06, -.12); }
    else if (style === 'papillon') { blade(ext([[0, -.013], [.16, -.01], [.21, .006], [.18, .016], [0, .016]], .008)); const halves = []; for (const s of [-1, 1]) { const hp = new THREE.Group(); hp.position.set(s * .011, 0, 0); put(hp, new THREE.Mesh(B(.011, .028, .17), H), 0, 0, .085); for (let i = 0; i < 4; i++) put(hp, new THREE.Mesh(B(.013, .01, .016), DM.dark), 0, 0, .03 + i * .04); g.add(hp); halves.push(hp); } put(g, oct(.006, .006, .03, DM.dark), 0, 0, 0, 0, Math.PI / 2); g.userData.halves = halves; }
    else if (style === 'couperet') { put(g, new THREE.Mesh(B(.03, .04, .13), H), 0, .005, .066); blade(ext([[0, -.035], [.19, -.035], [.2, .045], [0, .045]], .008, [[.16, .028, .011]])); g.children[g.children.length - 1].position.y = -.012; }
    else if (style === 'machette') { put(g, new THREE.Mesh(B(.032, .045, .14), H), 0, 0, .07); put(g, new THREE.Mesh(B(.04, .055, .016), DM.dark), 0, 0, 0); blade(ext([[0, -.016], [.3, -.03], [.38, -.014], [.4, .02], [.34, .026], [0, .02]], .008)); }
    else { put(g, new THREE.Mesh(new THREE.CylinderGeometry(.014, .016, .1, 8).rotateX(Math.PI / 2), H), 0, 0, .06); put(g, new THREE.Mesh(B(.02, .1, .016), DM.gold), 0, 0, 0); put(g, new THREE.Mesh(new THREE.SphereGeometry(.02, 8, 6), DM.gold), 0, 0, .118); blade(ext([[0, -.018], [.18, -.012], [.26, 0], [.18, .012], [0, .018]], .009)); }
    return g;
  }
  function buildGun(kind, body) {
    const g = new THREE.Group(), WB = body;
    if (kind === 'pistol') {
      put(g, new THREE.Mesh(B(.068, .07, .23), WB), 0, .02, -.04); const sl = put(g, new THREE.Mesh(B(.074, .052, .27), WB), 0, .07, -.05);
      for (let i = 0; i < 5; i++) put(sl, new THREE.Mesh(B(.077, .036, .008), DM.dark), 0, 0, .065 + i * .014);
      put(g, oct(.017, .017, .05, DM.black), 0, .068, -.205); put(g, new THREE.Mesh(B(.018, .02, .02), DM.black), 0, .104, -.165); put(g, new THREE.Mesh(B(.034, .02, .02), DM.black), 0, .104, .065);
      put(g, new THREE.Mesh(B(.064, .17, .085), DM.grip), 0, -.085, .045, .25); put(g, new THREE.Mesh(B(.014, .05, .07), DM.dark), 0, -.035, -.025); put(g, new THREE.Mesh(B(.05, .14, .06), DM.black), 0, -.11, .05, .25);
    } else {
      put(g, new THREE.Mesh(B(.076, .092, .42), WB), 0, 0, -.05); put(g, oct(.046, .046, .36, WB), 0, -.005, -.43); put(g, oct(.02, .02, .5, DM.dark), 0, 0, -.82); put(g, oct(.036, .036, .09, DM.dark), 0, 0, -1.08); put(g, oct(.042, .042, .025, DM.black), 0, 0, -1.13);
      for (let i = 0; i < 10; i++) put(g, new THREE.Mesh(B(.05, .018, .026), DM.dark), 0, .056, -.2 + i * .036);
      const sc = new THREE.Group(); sc.position.set(0, .125, -.08); g.add(sc); put(sc, oct(.034, .034, .36, DM.black), 0, 0, 0); put(sc, oct(.034, .062, .08, DM.black), 0, 0, -.22); put(sc, oct(.064, .064, .05, DM.black), 0, 0, -.285); put(sc, oct(.045, .034, .06, DM.black), 0, 0, .2); put(sc, oct(.052, .052, .012, DM.lens), 0, 0, -.311);
      for (const z of [-.1, .08]) { put(sc, new THREE.Mesh(B(.05, .05, .035), DM.dark), 0, -.045, z); put(sc, oct(.041, .041, .03, WB), 0, 0, z); }
      put(g, new THREE.Mesh(B(.07, .1, .26), WB), 0, -.025, .28); put(g, new THREE.Mesh(B(.07, .17, .08), WB), 0, -.065, .42); put(g, new THREE.Mesh(B(.076, .18, .03), DM.black), 0, -.065, .47); put(g, new THREE.Mesh(B(.06, .15, .07), DM.grip), 0, -.1, .13, .3); put(g, new THREE.Mesh(B(.055, .1, .12), DM.black), 0, -.085, -.06);
    }
    return g;
  }
  const KIND = { camo_p: 'pistol', camo: 'sniper', knife: 'knife' };
  const BASEMAT = fl('#8d97a3', 60);
  /* full showcase model (shop inspector, icons, crate reveal) with fx rig */
  function buildWeapon(it, opts) {
    const kind = KIND[it.slot], sk = skinOf(it); const body = sk ? sk.mat() : (it.look && it.look.legacy ? legacyMat(it) : BASEMAT);
    const hand = sk ? sk.mat({ color: '#8a8a8a' }) : DM.grip;
    const g = kind === 'knife' ? buildKnife(it.look.style || 'classique', body, hand) : buildGun(kind, body);
    rig(g, kind, it, sk); return g;
  }
  function legacyMat(it) { return BASEMAT; }
  /* attach fx helpers: finger, glint, sparkles, center, size */
  function rig(g, kind, it, sk) {
    const bb = new THREE.Box3().setFromObject(g), c = bb.getCenter(V()), sz = bb.getSize(V());
    g.userData.center = c; g.userData.U = Math.max(sz.x, sz.y, sz.z); g.userData.kind = kind; g.userData.item = it; g.userData.skin = sk;
    g.userData.parts = g.children.slice();
    const L = kind === 'knife' ? (KSTY[(it.look || {}).style || 'classique'] || KSTY.classique).L : kind === 'pistol' ? .27 : 1.12;
    g.userData.L = L;
    const fin = new THREE.Mesh(B(.02, .018, .045), DM.skin); fin.visible = false; g.add(fin); g.userData.finger = fin;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(.03, Math.max(.08, sz.y * 1.4)), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); gl.rotation.y = Math.PI / 2; gl.position.set(sz.x * .6 + .002, c.y, 0); g.add(gl); g.userData.glint = gl;
    const rar = it.rar, n = rar === 'mythique' ? 40 : rar === 'legendaire' ? 18 : 0;
    if (n) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const col = sk ? sk.C[2] : '#ffd166'; const pm = new THREE.PointsMaterial({ color: col, size: rar === 'mythique' ? .02 : .014, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, map: dotTex() }); const pts = new THREE.Points(geo, pm); pts.frustumCulled = false; pts.visible = false; g.add(pts); g.userData.spark = pts; g.userData.sparkSeed = Array.from({ length: n }, (_, i) => [Math.random() * TAU, Math.random(), .5 + Math.random()]); }
  }
  let _dt = null; function dotTex() { if (_dt) return _dt; const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return (_dt = new THREE.CanvasTexture(c)); }

  /* ---------- inspect choreography ---------- */
  const MOVES = {
    show: { n: 'Présentation', d: 2.4, f(k, P, s) { s.ry += .95 * Math.sin(TAU * k) * P.d; s.rx += .25 * Math.sin(Math.PI * k); s.rz += .12 * Math.sin(Math.PI * k); }, ev: [[0, 'draw']] },
    spinY: { n: 'Rotation 360', d: 1.1, f(k, P, s) { s.ry += P.d * TAU * P.n * sm(k); s.py += .12 * Math.sin(Math.PI * k); }, ev: [[0, 'spin']] },
    spinX: { n: 'Salto', d: 1.1, f(k, P, s) { s.rx += P.d * TAU * P.n * sm(k); s.py += .35 * Math.sin(Math.PI * k); }, ev: [[0, 'whoosh'], [1, 'catchIt']] },
    spinZ: { n: 'Tonneau', d: 1, f(k, P, s) { s.rz += P.d * TAU * P.n * sm(k); }, ev: [[0, 'spin']] },
    toss: { n: 'Lancer en l’air', d: 1.15, f(k, P, s) { s.py += 2.4 * P.h * 4 * k * (1 - k); s.rx += P.d * TAU * P.n * k; s.pz -= .3 * Math.sin(Math.PI * k); }, ev: [[0, 'whoosh'], [1, 'catchIt']] },
    tossFlat: { n: 'Lancer toupie', d: 1.15, f(k, P, s) { s.py += 2.1 * P.h * 4 * k * (1 - k); s.ry += P.d * TAU * P.n * k; s.rz += .45 * Math.sin(Math.PI * k); }, ev: [[0, 'whoosh'], [1, 'catchIt']] },
    juggle: { n: 'Jonglage', d: 1.5, f(k, P, s) { s.py += 1.4 * P.h * Math.abs(Math.sin(TAU * k)); s.rx += P.d * 2 * TAU * k; s.rz += P.n * .2 * Math.sin(TAU * k); }, ev: [[0, 'whoosh'], [.5, 'catchIt'], [1, 'catchIt']] },
    orbit: { n: 'Orbite', d: 1.6, f(k, P, s) { s.px += Math.sin(TAU * k) * .9 * P.h; s.pz += (Math.cos(TAU * k) - 1) * .6 * P.h; s.ry += P.d * TAU * k; }, ev: [[0, 'shimmer']] },
    boomerang: { n: 'Boomerang', d: 1.5, f(k, P, s) { const b = Math.sin(Math.PI * k); s.pz -= 3.2 * P.h * b; s.px += P.d * .6 * Math.sin(TAU * k); s.ry += P.d * TAU * P.n * 2 * k; }, ev: [[0, 'whoosh'], [.5, 'spin'], [1, 'catchIt']] },
    pop: { n: 'Pop', d: 1, f(k, P, s) { s.sc *= k < .35 ? 1 - sm(k / .35) : 1 + Math.sin(sm((k - .35) / .65) * Math.PI) * .28 * P.h; s.ry += P.d * TAU * k; }, ev: [[0, 'ui'], [.36, 'shimmer']] },
    levitate: { n: 'Lévitation', d: 1.8, f(k, P, s) { const b = Math.sin(Math.PI * k); s.py += .8 * P.h * b; s.rz += .25 * Math.sin(4 * Math.PI * k) * b; s.gl = Math.max(s.gl, b); s.sp = Math.max(s.sp, b); s.ry += P.d * TAU * P.n * sm(k); }, ev: [[0, 'shimmer']] },
    dissolve: { n: 'Dissolution', d: 1.6, f(k, P, s) { const b = Math.sin(Math.PI * k); s.al *= 1 - b * .97; s.ry += P.d * TAU * sm(k); s.py += .2 * b; s.sp = Math.max(s.sp, b); }, ev: [[0, 'shimmer'], [.5, 'shimmer']] },
    glint: { n: 'Reflet', d: 1.2, f(k, P, s) { const b = Math.sin(Math.PI * k); s.gl = Math.max(s.gl, b); s.ry += P.d * .9 * b; s.rx += .3 * b; }, ev: [[.2, 'shimmer']] },
    spiral: { n: 'Spirale', d: 1.6, f(k, P, s) { const b = Math.sin(Math.PI * k); s.py += 1.2 * P.h * b; s.ry += P.d * TAU * (P.n + 1) * sm(k); s.px += .25 * Math.sin(4 * Math.PI * k) * b; s.sp = Math.max(s.sp, b * .7); }, ev: [[0, 'spin']] },
    drop: { n: 'Chute rattrapée', d: 1.1, f(k, P, s) { s.py -= 1.4 * P.h * (k < .6 ? (k / .6) ** 2 : 1 - sm((k - .6) / .4)); s.rz += P.d * TAU * sm(k); }, ev: [[.58, 'catchIt']] },
    figure8: { n: 'Huit', d: 1.6, f(k, P, s) { s.px += .5 * P.h * Math.sin(TAU * k); s.py += .25 * Math.sin(2 * TAU * k); s.rz += .6 * Math.sin(TAU * k) * P.d; s.ry += .5 * Math.sin(TAU * k); }, ev: [[0, 'whoosh']] },
    wobble: { n: 'Tremblement', d: .9, f(k, P, s) { const b = Math.sin(Math.PI * k); s.rz += .5 * Math.sin(6 * Math.PI * k) * b * P.d; s.rx += .3 * Math.sin(4 * Math.PI * k) * b; }, ev: [[0, 'tick']] },
    shatter: { n: 'Explosion en éclats', d: 1.7, f(k, P, s) { const b = Math.sin(Math.PI * k); s.ex = Math.max(s.ex, b * P.h); s.ry += P.d * TAU * sm(k); s.sp = Math.max(s.sp, b); }, ev: [[0, 'shatter'], [.9, 'catchIt']] },
    shatterSpin: { n: 'Éclats tourbillon', d: 1.9, f(k, P, s) { const b = Math.sin(Math.PI * k); s.ex = Math.max(s.ex, b * 1.4 * P.h); s.ry += P.d * TAU * P.n * sm(k); s.rx += .6 * b; s.sp = Math.max(s.sp, b); }, ev: [[0, 'shatter'], [.5, 'spin'], [.95, 'catchIt']] },
    twirl: { n: 'Rotation entre les doigts', d: 1.1, f(k, P, s) { s.rz += P.d * TAU * (P.n + 1) * sm(k); s.px += .12 * Math.sin(TAU * k * (P.n + 1)); }, ev: [[0, 'spin']] },
    throwStick: { n: 'Lancer planté', d: 1.7, f(k, P, s) { const o = k < .35 ? sm(k / .35) : k < .65 ? 1 : 1 - sm((k - .65) / .35); s.pz -= 3.6 * P.h * o; s.rx += -P.d * TAU * P.n * o; if (k > .35 && k < .65) s.rz += .12 * Math.sin((k - .35) * 60) * (1 - (k - .35) / .3); }, ev: [[0, 'whoosh'], [.35, 'knifeHit'], [.65, 'whoosh'], [1, 'catchIt']] },
    helicopter: { n: 'Hélicoptère', d: 1.6, f(k, P, s) { const b = Math.sin(Math.PI * k); s.py += 1.3 * P.h * b; s.rx += -Math.PI / 2 * sm(Math.min(1, b * 1.6)); s.ry += P.d * TAU * (P.n + 2) * sm(k); }, ev: [[0, 'spin'], [.5, 'spin'], [1, 'catchIt']] },
    fingerSlide: { n: 'Doigt sur la lame', d: 1.7, f(k, P, s) { const b = Math.sin(Math.PI * k); s.ry += -P.d * 1.15 * sm(Math.min(1, b * 1.5)); s.rx += .2 * b; s.fs = k; s.gl = Math.max(s.gl, b); }, ev: [[.15, 'knife'], [.6, 'shimmer']] },
    butterfly: { n: 'Ouverture papillon', d: 1.5, f(k, P, s) { s.bf = Math.abs(Math.sin(Math.PI * k * (P.n + 1))); s.rz += P.d * TAU * sm(k); }, ev: [[0, 'tick'], [.25, 'tick'], [.5, 'tick'], [.75, 'tick'], [1, 'tick']] },
    karaSpin: { n: 'Toupie karambit', d: 1.2, f(k, P, s) { const a = P.d * TAU * (P.n + 1) * sm(k), b = Math.sin(Math.PI * k); s.rz += a; s.px += .25 * Math.sin(a) * b; s.py += .25 * (1 - Math.cos(a)) * b; }, ev: [[0, 'spin'], [.5, 'spin']] },
    checkPart: { n: 'Vérification', d: 1.3, f(k, P, s) { const b = Math.sin(Math.PI * k); s.rz += P.d * 1.1 * b; s.py += .15 * b; s.rx += .3 * Math.sin(TAU * k) * b; s.px += .02 * Math.sin(60 * k) * b; }, ev: [[.3, 'slide'], [.7, 'magIn']] },
    flourish: { n: 'Arabesque', d: 1.3, f(k, P, s) { const b = Math.sin(Math.PI * k); s.rx += -.8 * b; s.rz += P.d * TAU * sm(k); s.py += .2 * b; }, ev: [[0, 'whoosh']] }
  };
  const SPECT = ['shatter', 'shatterSpin', 'dissolve', 'boomerang', 'orbit', 'spiral', 'levitate', 'pop'];
  const poolFor = (kind, style) => {
    const p = ['spinY', 'spinX', 'spinZ', 'toss', 'tossFlat', 'juggle', 'orbit', 'boomerang', 'pop', 'levitate', 'dissolve', 'glint', 'spiral', 'drop', 'figure8', 'wobble', 'shatter', 'shatterSpin', 'flourish'];
    if (kind === 'knife') { p.push('twirl', 'throwStick', 'helicopter'); if (KSTY[style].blade) p.push('fingerSlide'); if (style === 'papillon') p.push('butterfly', 'butterfly'); if (style === 'karambit') p.push('karaSpin', 'karaSpin'); if (style === 'hache') p.push('helicopter'); }
    else { p.push('checkPart'); if (kind === 'pistol') p.push('twirl'); }
    return p;
  };
  const usedInsp = new Set();
  function genInspect(r, rar, kind, style) {
    if (rar === 'commun' || rar === 'rare') return [{ m: 'show', d: 1 }];
    const pool = poolFor(kind, style), nM = rar === 'epique' ? 1 : rar === 'legendaire' ? 3 : 4;
    for (let tries = 0; tries < 400; tries++) {
      const seq = rar === 'epique' ? [{ m: 'show', d: r() < .5 ? 1 : -1 }] : [];
      const want = nM + (tries > 200 ? 1 : 0); const pk = pool.slice();
      if (rar === 'mythique') { const sp = SPECT.filter(x => pool.includes(x)); seq.push(mk(sp[Math.floor(r() * sp.length)], r)); }
      while (seq.filter(x => x.m !== 'show').length < want) { const m = pk[Math.floor(r() * pk.length)]; if (seq.length && seq[seq.length - 1].m === m) continue; seq.push(mk(m, r)); }
      if (rar === 'mythique') { const i = Math.floor(r() * seq.length); const t = seq[0]; seq[0] = seq[i]; seq[i] = t; }
      const sig = kind + '|' + (style || '') + '|' + seq.map(x => x.m + x.d + x.n + x.h).join(','); const gsig = seq.map(x => x.m + x.d + x.n + x.h).join(',');
      if (!usedInsp.has(gsig)) { usedInsp.add(gsig); return seq; }
    }
    return [{ m: 'show', d: 1 }];
  }
  const mk = (m, r) => ({ m, d: r() < .5 ? 1 : -1, n: 1 + Math.floor(r() * 3), h: [.7, .9, 1.1][Math.floor(r() * 3)] });
  /* airborne windows (in move-local k) — the weapon leaves the hands; a wind-up precedes and a catch follows */
  const AIR = { toss: [[.02, .96]], tossFlat: [[.02, .96]], spinX: [[.04, .94]], juggle: [[.04, .44], [.56, .96]], orbit: [[.04, .96]], boomerang: [[.03, .97]], pop: [[.05, .95]], levitate: [[.08, .92]], spiral: [[.04, .96]], drop: [[.02, .6]], shatter: [[.04, .96]], shatterSpin: [[.04, .96]], throwStick: [[.03, .97]], helicopter: [[.04, .96]], dissolve: [[.12, .88]] };
  const FING = { twirl: 'roll', karaSpin: 'ring', butterfly: 'flick', fingerSlide: 'slide', checkPart: 'grip', show: 'grip', spinY: 'roll', spinZ: 'roll', flourish: 'roll', figure8: 'grip', wobble: 'grip', glint: 'grip' };
  const airAt = (wins, k) => { let a = 0; for (const [x, y] of wins) { const e = .06; a = Math.max(a, sm((k - x) / e) * sm((y - k) / e)); } return a; };
  function timeline(seq) {
    let t = .35; const parts = seq.map(x => { const M = MOVES[x.m], main = M.d * (1 + .12 * ((x.n || 1) - 1)), air = AIR[x.m], pre = air ? .42 : 0, post = air ? .26 : 0; const p = { x, M, t0: t, pre, main, post, air, dur: pre + main + post }; t += p.dur; return p; });
    const dur = t + .4, evs = [];
    parts.forEach(p => { (p.M.ev || []).forEach(e => evs.push([p.t0 + p.pre + e[0] * p.main, e[1]])); if (p.air) evs.push([p.t0 + p.pre * .15, 'draw']); }); evs.sort((a, b) => a[0] - b[0]);
    const Z = () => ({ px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, sc: 1, ex: 0, al: 1, gl: 0, fs: -1, bf: 0, sp: 0 });
    return {
      dur, evs, parts,
      sample(tt) { const s = Z(); s.air = 0; s.fm = 'grip'; s.fk = 0; s.wind = 0; s.catchK = 0;
        for (const p of parts) { if (tt < p.t0) continue; const P = { d: p.x.d || 1, n: p.x.n || 1, h: p.x.h || 1 }; const lt = tt - p.t0;
          if (lt >= p.dur) { const z = Z(); p.M.f(1, P, z); s.rx += z.rx; s.ry += z.ry; s.rz += z.rz; continue; }
          if (lt < p.pre) { const kw = lt / p.pre; s.py -= .32 * Math.sin(Math.PI * Math.min(1, kw * 1.15)); s.pz += .12 * Math.sin(Math.PI * kw); s.rx += .45 * Math.sin(Math.PI * kw) * (p.x.m === 'throwStick' ? -1 : 1); s.wind = Math.sin(Math.PI * kw); s.fm = 'grip'; continue; }
          const k = Math.min(1, (lt - p.pre) / p.main);
          if (lt - p.pre > p.main) { const kp = (lt - p.pre - p.main) / p.post; const z = Z(); p.M.f(1, P, z); s.rx += z.rx; s.ry += z.ry; s.rz += z.rz; s.py -= .14 * Math.sin(Math.PI * kp); s.catchK = Math.sin(Math.PI * kp); continue; }
          p.M.f(k, P, s); if (p.air) { s.air = Math.max(s.air, airAt(p.air, k)); s.sp = Math.max(s.sp, s.air); } s.fm = p.air ? 'open' : (FING[p.x.m] || 'grip'); s.fk = k; s.mv = p.x.m; }
        const w = sm(Math.min(1, tt / .35)) * sm(Math.min(1, (dur - tt) / .35)); s.w = w; return s; }
    };
  }
  const descInspect = seq => seq.map(x => MOVES[x.m].n);

  /* apply fx part of a state (explode, alpha, glint, finger, butterfly, sparkles) */
  function applyFx(g, s, t, mythic) {
    const u = g.userData, c = u.center, U = u.U;
    for (const ch of u.parts) { if (!ch.userData.h0) { ch.userData.h0 = ch.position.clone(); ch.userData.r0 = ch.rotation.clone(); const d = ch.position.clone().sub(c); if (d.lengthSq() < 1e-6) d.set(Math.random() - .5, Math.random() - .5, Math.random() - .5); d.normalize(); d.x += (Math.random() - .5) * .8; d.y += (Math.random() - .5) * .8 + .3; ch.userData.ed = d.normalize(); ch.userData.es = V(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3); }
      const ud = ch.userData; if (s.ex > .001) { ch.position.copy(ud.h0).addScaledVector(ud.ed, s.ex * U * .55); ch.rotation.set(ud.r0.x + ud.es.x * s.ex, ud.r0.y + ud.es.y * s.ex, ud.r0.z + ud.es.z * s.ex); ud.exd = 1; } else if (ud.exd) { ch.position.copy(ud.h0); ch.rotation.copy(ud.r0); ud.exd = 0; } }
    if (u.alpha !== s.al) { u.alpha = s.al; g.traverse(o => { if (o.isMesh && o !== u.glint && o !== u.spark && o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m.userData.wasT === undefined) m.userData.wasT = m.transparent; if (m.userData.wasT) return; m.transparent = s.al < .999; m.opacity = s.al; }); } }); }
    if (u.glint) { u.glint.material.opacity = s.gl * .85; u.glint.position.z = c.z + (u.L * .5) - ((t * .9) % 1.2) * u.L * 1.1; u.glint.visible = s.gl > .01; }
    if (u.finger) { u.finger.visible = s.fs >= 0 && s.fs <= 1; if (u.finger.visible) u.finger.position.set(0, c.y + (u.item && u.item.look.style === 'karambit' ? .03 : .028), -u.L * (.08 + .85 * s.fs)); }
    if (u.halves) { const a = sm(Math.min(1, s.bf * 1.6)), b = sm(Math.max(0, Math.min(1, s.bf * 1.6 - .6))); u.halves[0].rotation.x = a * Math.PI; u.halves[1].rotation.x = -b * Math.PI; }
    if (u.spark) { const pos = u.spark.geometry.attributes.position, n = pos.count, R = u.sparkR || U * .55, amp = mythic ? .35 + .65 * s.sp : .25 + .75 * s.sp; for (let i = 0; i < n; i++) { const sd = u.sparkSeed[i], a = sd[0] + t * sd[2] * 1.4, yy = ((sd[1] + t * .25 * sd[2]) % 1) - .5; pos.setXYZ(i, c.x + Math.cos(a) * R * (.6 + .4 * sd[1]), c.y + yy * (u.sparkR ? u.sparkR * 1.2 : U * .5), c.z + Math.sin(a) * R * (.6 + .4 * sd[1]) * (u.kind === 'sniper' && !u.sparkR ? 1.6 : 1)); } pos.needsUpdate = true; u.spark.material.opacity = amp; u.spark.visible = true; }
  }
  /* compose final transform: base position/quaternion + view-space inspect rotation about the model center */
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = V(), _v2 = V();
  function compose(obj, basePos, baseQ, s, U, piv) {
    _e.set(s.rx, s.ry, s.rz, 'YXZ'); _q.setFromEuler(_e); const qF = _q.clone().multiply(baseQ); const bs = obj.userData.bs || 1;
    const c = (piv || obj.userData.center || V()).clone().multiplyScalar(bs);
    _v.copy(c).applyQuaternion(baseQ); _v2.copy(c).applyQuaternion(qF).multiplyScalar(s.sc);
    obj.position.copy(basePos).add(_v).sub(_v2).add(V(s.px, s.py, s.pz).multiplyScalar(U)); obj.quaternion.copy(qF); obj.scale.setScalar(s.sc * bs);
  }

  /* ---------- catalogue generation ---------- */
  const RARS = ['commun', 'rare', 'epique', 'legendaire', 'mythique'];
  const PRICE = { commun: [300, 500], rare: [600, 950], epique: [1100, 1600], legendaire: [1800, 2500], mythique: [2800, 3800] };
  const DIST = [.24, .22, .19, .17, .18];
  const PRE = ['Astra', 'Néo', 'Pyro', 'Cryo', 'Volt', 'Umbra', 'Nova', 'Zéphyr', 'Titan', 'Omni', 'Spectre', 'Onyx', 'Solar', 'Lunar', 'Chrono', 'Vortex', 'Hydra', 'Nexus', 'Prisma', 'Requiem', 'Valkyr', 'Obsidia', 'Helio', 'Aether', 'Ronin', 'Kaiju', 'Mirage', 'Phénix', 'Abyss', 'Stellar'];
  const SUF = ['Croc', 'Lance', 'Cœur', 'Tempête', 'Flux', 'Rage', 'Voile', 'Hexe', 'Couronne', 'Pulse', 'Dérive', 'Forge', 'Lame', 'Aile', 'Écho', 'Nova', 'Oracle', 'Rune', 'Comète', 'Sceau', 'Ombre', 'Zénith', 'Givre', 'Brasier', 'Mirage', 'Néant', 'Éclipse', 'Spirale', 'Trône', 'Venin'];
  const usedNames = new Set(), usedLook = new Set();
  function fancyName(r) { for (let i = 0; i < 500; i++) { const n = PRE[Math.floor(r() * PRE.length)] + ' ' + SUF[Math.floor(r() * SUF.length)]; if (!usedNames.has(n)) { usedNames.add(n); return n; } } return 'Prototype ' + usedNames.size; }
  function plainName(base, r) { if (!usedNames.has(base)) { usedNames.add(base); return base; } const ex = ['Prime', 'Alpha', 'Bêta', 'Delta', 'Oméga', 'Sigma', 'Mk II', 'Mk III', 'X', 'Zéro', 'Ultra', 'Rétro']; for (const e of ex) { const n = base + ' ' + e; if (!usedNames.has(n)) { usedNames.add(n); return n; } } return fancyName(r); }
  const price = (rar, r) => { const [a, b] = PRICE[rar]; return Math.round((a + r() * (b - a)) / 50) * 50; };
  function rarList(n, r) { const out = []; DIST.forEach((p, k) => { for (let i = 0; i < Math.round(n * p); i++) out.push(RARS[k]); }); while (out.length < n) out.push('commun'); out.length = n; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; }
  function skinLook(r, rar, scope) {
    for (let k = 0; k < 600; k++) {
      const hi = rar === 'legendaire' || rar === 'mythique'; const src = rar === 'commun' || rar === 'rare' ? SIMPLE : hi && r() < .7 ? FANCY : PATK;
      const pat = src[Math.floor(r() * src.length)], h = Math.floor(r() * 24), sch = SCHK[Math.floor(r() * SCHK.length)];
      const key = scope + pat + h + sch; if (usedLook.has(key)) continue; usedLook.add(key);
      const an = {}; let fin = 'mat';
      if (rar === 'rare') fin = r() < .5 ? 'gloss' : 'metal';
      if (rar === 'epique') { fin = 'gloss'; if (r() < .5) an.scroll = [(r() < .5 ? -1 : 1) * (.03 + r() * .06), (r() - .5) * .06]; else { an.glow = .14; an.pulse = 1.5 + r() * 2; } }
      if (rar === 'legendaire') { fin = 'metal'; an.redraw = 1; an.glow = .16 + r() * .08; an.pulse = 1.2 + r() * 2.2; }
      if (rar === 'mythique') { fin = 'metal'; an.redraw = 1; an.glow = .24 + r() * .1; an.pulse = 1.5 + r() * 2.5; if (r() < .45) an.hue = .04 + r() * .08; }
      return { pat, h, sch, fin, an, key };
    }
  }
  const ITEMS = [];
  const add = it => { ITEMS.push(it); return it; };
  const lookLabel = L => (PAT[L.pat] ? PAT[L.pat].n : '') + ' ' + HUES[L.h] + (SCH[L.sch].n ? ' ' + SCH[L.sch].n : '');
  function genWeapons(slot, prefix, n, style, r) {
    const rl = rarList(n, r); const kind = KIND[slot];
    for (let i = 0; i < n; i++) { const rar = rl[i], L = skinLook(r, rar, slot + (style || '')); L.style = style; L.insp = genInspect(r, rar, kind, style);
      const nm = (rar === 'legendaire' || rar === 'mythique') ? fancyName(r) : plainName(lookLabel(L), r);
      add({ id: prefix + String(i + 1).padStart(3, '0'), slot, name: nm, rar, price: price(rar, r), look: L, gen: 1 }); }
  }
  /* ---- trucks ---- */
  const FINP = { mat: 'mat', brillant: 'brillant', metal: 'métallisé', nacre: 'nacré', chrome: 'chromé' };
  function genPaints(n, r) {
    const rl = rarList(n, r); const used = new Set();
    for (let i = 0; i < n; i++) { const rar = rl[i]; let L, key;
      for (let k = 0; k < 400; k++) { const h = Math.floor(r() * 24), v = Math.floor(r() * 3), fin = rar === 'commun' ? (r() < .5 ? 'mat' : 'brillant') : rar === 'rare' ? 'metal' : rar === 'epique' ? (r() < .5 ? 'nacre' : 'metal') : r() < .5 ? 'chrome' : 'nacre'; key = h + '-' + v + '-' + fin + rar; if (used.has(key)) continue; used.add(key);
        const l = [30, 48, 66][v], c = hsl(h * 15, 72, l), c2 = hsl(h * 15 + 150 + r() * 60, 80, 55); const an = {};
        if (rar === 'epique' && fin === 'nacre') an.flow = .3 + r() * .4;
        if (rar === 'legendaire') { an.pulse = 1 + r() * 2; if (r() < .5) an.flow = .4 + r() * .5; }
        if (rar === 'mythique') { if (r() < .6) an.hue = .03 + r() * .07; else an.flow = .8 + r(); an.pulse = 1.5 + r() * 2; }
        L = { c, c2, h, v, fin, an, em: rar === 'mythique' || rar === 'legendaire' ? hsl(h * 15, 80, 18) : fin === 'nacre' ? hsl(h * 15 + 180, 50, 10) : '#000000' }; if (rar === 'mythique' || rar === 'legendaire') { const pk = Object.keys(PAT).filter(k => k !== 'acier'); L.pat = pk[Math.floor(r() * pk.length)]; L.sch = SCHK[Math.floor(r() * SCHK.length)]; L.an = Object.assign({}, an, { redraw: 1, glow: rar === 'mythique' ? .3 : .18 }); if (rar === 'mythique' && r() < .5) L.an.hue = .04 + r() * .06; L.key = 'paint' + key; } break; }
      const base = HUES[L.h] + ' ' + FINP[L.fin] + ([' sombre', '', ' clair'][L.v]);
      add({ id: 'pt' + String(i + 1).padStart(3, '0'), slot: 'paint', name: rar === 'mythique' || rar === 'legendaire' ? fancyName(r) : plainName(base, r), rar, price: price(rar, r), look: L, gen: 1 }); }
  }
  const RST = { droit: 'Droites', twist: 'Torsadées', disque: 'Disque', etoile: 'Étoile', maille: 'Maille', lame: 'Lames' };
  function genRims(n, r) {
    const rl = rarList(n, r); const used = new Set(); const RK = Object.keys(RST);
    for (let i = 0; i < n; i++) { const rar = rl[i]; let L;
      for (let k = 0; k < 400; k++) { const st = RK[Math.floor(r() * RK.length)], sp = 3 + Math.floor(r() * 6), h = Math.floor(r() * 26); const key = st + sp + h; if (used.has(key)) continue; used.add(key);
        const metal = h >= 24; const c = metal ? (h === 24 ? '#d9dee5' : '#2a2c31') : hsl(h * 15, 75, 52); const an = {};
        if (rar === 'epique') an.pulse = 1.5 + r() * 2; if (rar === 'legendaire') { an.pulse = 2 + r() * 2; an.glow = 1; } if (rar === 'mythique') { an.hue = .05 + r() * .1; an.glow = 1; an.pulse = 2 + r() * 3; }
        L = { c, h, st, sp, an, em: rar === 'commun' ? '#000' : metal ? '#222' : hsl(h * 15, 80, rar === 'rare' ? 8 : 22) }; break; }
      const base = 'Jantes ' + RST[L.st] + ' ' + (L.h === 24 ? 'Chrome' : L.h === 25 ? 'Graphite' : HUES[L.h]) + ' ×' + L.sp;
      add({ id: 'rm' + String(i + 1).padStart(3, '0'), slot: 'rims', name: rar === 'mythique' || rar === 'legendaire' ? 'Jantes ' + fancyName(r) : plainName(base, r), rar, price: price(rar, r), look: L, gen: 1 }); }
  }
  function genWraps(n, r) {
    const rl = rarList(n, r);
    for (let i = 0; i < n; i++) { const rar = rl[i], L = skinLook(r, rar, 'wrap'); L.wrap = 1;
      add({ id: 'wr' + String(i + 1).padStart(3, '0'), slot: 'decal', name: (rar === 'mythique' || rar === 'legendaire' ? fancyName(r) : plainName('Habillage ' + lookLabel(L), r)), rar, price: price(rar, r), look: L, gen: 1 }); }
  }
  const r0 = RN(20261201);
  genWeapons('camo_p', 'wp', 180, null, r0);
  genWeapons('camo', 'ws', 180, null, r0);
  KSTYK.forEach((st, i) => genWeapons('knife', 'k' + i + '_', 36, st, r0));
  genPaints(130, r0); genRims(130, r0); genWraps(110, r0);
  /* ---------- per-skin sound packs, reload & draw choreographies (seeded by item id, unique for epic+) ---------- */
  const usedSnd = new Set(), usedRel = new Set();
  const CHORDS = [[0, 4, 7], [0, 3, 7], [0, 5, 7], [0, 3, 6], [0, 4, 8], [0, 7, 12], [0, 4, 11], [0, 3, 10]], WAVES = ['square', 'sawtooth', 'triangle', 'sine'], SCALE = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15];
  function genSound(r, rar) { if (rar === 'commun') return null; for (let k = 0; k < 300; k++) { const S = { rar, root: Math.floor(r() * 12), wave: WAVES[Math.floor(r() * 4)], chord: CHORDS[Math.floor(r() * CHORDS.length)], phrase: [0, 1, 2, 3].map(() => SCALE[Math.floor(r() * SCALE.length)]), oct: 1 + Math.floor(r() * 2), sw: .4 + r() * .5 }; const key = rar + S.root + S.wave + S.chord + S.phrase + S.oct; if (rar === 'rare' || !usedSnd.has(key)) { usedSnd.add(key); return S; } } return null; }
  const RMOV = { pistol: ['magSpin', 'gunTilt', 'kick', 'slam', 'gunSpin', 'flip', 'twirl', 'magToss', 'holo', 'charge'], sniper: ['magSpin', 'gunTilt', 'kick', 'slam', 'gunSpin', 'magToss', 'holo', 'charge', 'boltFlick'] };
  const FANCY_R = ['holo', 'charge', 'magToss'], SPIN_R = { pistol: ['gunSpin', 'flip', 'twirl'], sniper: ['gunSpin', 'boltFlick'] };
  function genReload(r, rar, kind) { if (kind === 'knife' || rar === 'commun') return null; if (rar === 'rare') return [{ m: 'magSpin', d: r() < .5 ? 1 : -1, n: 1 }];
    const pool = RMOV[kind]; for (let k = 0; k < 300; k++) { const seq = [], d = () => (r() < .5 ? 1 : -1), n = () => 1 + Math.floor(r() * 2);
      if (rar === 'epique') seq.push({ m: ['gunTilt', 'slam', 'kick', 'magSpin'][Math.floor(r() * 4)], d: d(), n: n() });
      else { const sp = SPIN_R[kind]; seq.push({ m: sp[Math.floor(r() * sp.length)], d: d(), n: n() }); if (rar === 'mythique') seq.push({ m: FANCY_R[Math.floor(r() * 3)], d: d(), n: n() }); while (seq.length < (rar === 'mythique' ? 4 : 2)) { const m = pool[Math.floor(r() * pool.length)]; if (!seq.some(x => x.m === m)) seq.push({ m, d: d(), n: n() }); } }
      const key = kind + seq.map(x => x.m + x.d + x.n).sort().join(); if (rar === 'epique' || !usedRel.has(key)) { usedRel.add(key); return seq; } } return null; }
  const DMOV = ['flipIn', 'twirlIn', 'tossIn', 'spinIn', 'rollIn'];
  function genDraw(r, rar) { if (rar === 'commun') return null; const n = rar === 'rare' ? 1 : rar === 'epique' ? 1 : rar === 'legendaire' ? 2 : 3; const seq = []; while (seq.length < n) { const m = DMOV[Math.floor(r() * DMOV.length)]; if (!seq.some(x => x.m === m)) seq.push({ m, d: r() < .5 ? 1 : -1, n: 1 + Math.floor(r() * 2) }); } return seq; }
  function decorate(list) { list.forEach(it => { if (!KIND[it.slot] || !it.look) return; const r = RN(hash('fx' + it.id)); const k = KIND[it.slot]; const rr = it.def ? 'commun' : it.rar; it.look.snd = genSound(r, rr); it.look.rel = genReload(r, rr, k); it.look.drw = genDraw(r, rr); }); }

  /* default knife (base classic, plain steel) */
  ITEMS.unshift({ id: 'kn_base', slot: 'knife', name: 'Couteau de livreur', rar: 'commun', price: 0, def: 1, look: { style: 'classique', insp: [{ m: 'show', d: 1 }] } });
  ITEMS.unshift({ id: 'cp_base', slot: 'camo_p', name: 'Usine', rar: 'commun', price: 0, def: 1, look: { insp: [{ m: 'show', d: 1 }] } });
  decorate(ITEMS);

  /* legacy sniper camos get real skins + inspects */
  const LEG = {
    camo_base: null,
    camo_wood: { pat: 'vagues', pal: ['#3b2412', '#6b4423', '#a0703f', '#d4a373'], fin: 'mat', an: {} },
    camo_tiger: { pat: 'tigre', pal: ['#1b1209', '#ff8a1f', '#ffb347', '#fff1d6'], fin: 'gloss', an: {} },
    camo_gold: { pat: 'carbone', pal: ['#6b4b00', '#f2c14e', '#ffe08a', '#fff7d6'], fin: 'metal', an: { redraw: 1, glow: .3, pulse: 2 } },
    camo_diamond: { pat: 'prisme', pal: ['#7fe3ff', '#bff3ff', '#e8fbff', '#ffffff'], fin: 'metal', an: { redraw: 1, glow: .45, pulse: 2.5 } },
    camo_neon: { pat: 'circuit', pal: ['#0b0d18', '#1f6b4a', '#39ff9f', '#c8ffe6'], fin: 'gloss', an: { scroll: [.05, 0] } },
    camo_galaxy: { pat: 'galaxie', pal: ['#0d0524', '#6a2bd9', '#ff5fa2', '#ffe1f0'], fin: 'metal', an: { redraw: 1, glow: .45, pulse: 1.8, hue: 0 } }
  };
  Y.COS = {
    items: ITEMS, PAT, SCH, MOVES, KSTY, KIND, makeSkin, skinOf, buildWeapon, buildKnife, buildGun, timeline, applyFx, compose, descInspect, palette, hsl, RN, hash, sm,
    decorate,
    upgradeLegacy(list) { const r = RN(777); setTimeout(() => decorate(list.filter(i => i.slot === 'camo' && !i.gen)), 0); list.forEach(it => { if (it.slot !== 'camo' || !(it.id in LEG)) return; const L = LEG[it.id]; if (L) { Object.assign(L, { key: 'leg' + it.id }); it.look = Object.assign({}, L); } else it.look = {}; it.look.insp = genInspect(r, it.def ? 'commun' : it.rar, 'sniper'); }); },
    patName: L => L && PAT[L.pat] ? PAT[L.pat].n : 'Acier d’usine',
    animLabel(it) { const a = (it.look || {}).an || {}; if (a.hue) return 'Chromatique animé'; if (a.redraw) return 'Motif animé + lueur'; if (a.flow) return 'Reflets changeants'; if (a.scroll) return 'Motif défilant'; if (a.pulse) return 'Lueur pulsée'; return it.rar === 'rare' ? 'Fini brillant' : 'Statique'; }
  };

  /* ---------- in-game: weapon skins on the viewmodel + inspect ---------- */
  const P = Y.player;
  const live = { pistol: null, sniper: null, knife: null, trk: [] };
  function swapBody(root, mat) { root.traverse(o => { if (!o.isMesh) return; if (!o.userData.orig) o.userData.orig = o.material; const w = P.WM; const isBody = [w.steel, w.light, w.dark].includes(o.userData.orig); o.material = mat && isBody ? mat : o.userData.orig; }); }
  Y.COS.applyPlayer = (eq, byId) => {
    if (!P.vm) return;
    const ip = byId(eq.camo_p), is = byId(eq.camo), ik = byId(eq.knife) || byId('kn_base');
    const sp = skinOf(ip), ss = skinOf(is);
    swapBody(P.vm.gun, sp ? sp.mat() : null); swapBody(P.vm.sniper, ss ? ss.mat() : null);
    P.vm.gun.userData = Object.assign(P.vm.gun.userData, { center: V(0, .01, -.03), U: .3, kind: 'pistol', item: ip, L: .27 });
    P.vm.sniper.userData = Object.assign(P.vm.sniper.userData, { center: V(0, 0, -.35), U: 1.6, kind: 'sniper', item: is, L: 1.12 });
    const kv = P.vm.knife; while (kv.children.length) kv.remove(kv.children[0]);
    const kw = buildWeapon(ik); kw.userData.parts.forEach(p => kv.add(p)); [kw.userData.finger, kw.userData.glint, kw.userData.spark].forEach(p => p && kv.add(p)); kv.userData = Object.assign({}, kw.userData, { parts: kw.userData.parts, bs: 1.55 }); kv.scale.setScalar(1.55);
    for (const [vm, it] of [[P.vm.gun, ip], [P.vm.sniper, is]]) { if (vm.userData.fxAdded) vm.userData.fxAdded.forEach(o => vm.remove(o)); const tmp = new THREE.Group(); tmp.userData.dummy = 1; const parts = vm.children.slice(); rigFx(vm, it, parts); }
    for (const vm of [P.vm.gun, P.vm.sniper, P.vm.knife]) { vm.userData.sparkR = vm === P.vm.sniper ? .16 : .09; if (vm.userData.spark) vm.userData.spark.material.size = .006; }
    live.pistol = sp; live.sniper = ss; live.knife = skinOf(ik);
  };
  function rigFx(vm, it, parts) { const u = vm.userData; u.parts = parts.filter(p => !p.isLight && !(p.material && p.material.blending === THREE.AdditiveBlending)); const tmp = new THREE.Group(); rig(tmp, u.kind, it || { rar: 'commun', look: {} }, skinOf(it)); const add = [tmp.userData.finger, tmp.userData.glint, tmp.userData.spark].filter(Boolean); add.forEach(o => vm.add(o)); u.fxAdded = add; u.finger = tmp.userData.finger; u.glint = tmp.userData.glint; u.spark = tmp.userData.spark; u.sparkSeed = tmp.userData.sparkSeed; u.glint.position.set(.05, u.center.y, 0); }
  let INS = null;
  const PRES = { pistol: [V(.08, -.13, -.46), new THREE.Euler(.12, 1.3, .18)], sniper: [V(.34, -.17, -1.02), new THREE.Euler(.05, 1.42, .08)], knife: [V(.06, -.1, -.42), new THREE.Euler(.25, 1.25, .5)] };
  const KGRIP = { classique: .075, karambit: .05, katana: .1, hache: .17, papillon: .085, couperet: .065, machette: .07, dague: .06 };
  const gripOf = vm => { const u = vm.userData, k = u.kind; if (k === 'pistol') return { r: V(0, -.07, .05), l: V(-.035, -.1, .035) }; if (k === 'sniper') return { r: V(0, -.09, .15), l: V(0, -.05, -.42) }; return { r: V(0, 0, KGRIP[(u.item && u.item.look && u.item.look.style) || 'classique'] || .07), l: null }; };
  const vmFor = s => s === 2 ? P.vm.knife : s === 3 ? P.vm.gun : s === 4 ? P.vm.sniper : null;
  /* flight trail + aura (view-model space) */
  const TRN = 56; let trail = null, aura = null; const trBuf = [];
  function fxInit() { if (trail) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRN * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRN * 3), 3)); trail = new THREE.Points(g, new THREE.PointsMaterial({ size: .05, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: dotTex() })); trail.frustumCulled = false; P.vm.root.add(trail);
    aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: '#ffd166', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); P.vm.root.add(aura); }
  function fxStep(on, p, col, dt) { fxInit(); if (on) trBuf.unshift({ p: p.clone(), l: 1 }); trBuf.forEach(b => b.l -= dt * 2.2); while (trBuf.length && (trBuf.length > TRN || trBuf[trBuf.length - 1].l <= 0)) trBuf.pop();
    const pos = trail.geometry.attributes.position, cl = trail.geometry.attributes.color, C = new THREE.Color(col); for (let i = 0; i < TRN; i++) { const b = trBuf[i]; if (b) { pos.setXYZ(i, b.p.x, b.p.y, b.p.z); const k = Math.max(0, b.l) * (1 - i / TRN); cl.setXYZ(i, C.r * k, C.g * k, C.b * k); } else { pos.setXYZ(i, 0, -9, 0); cl.setXYZ(i, 0, 0, 0); } } pos.needsUpdate = cl.needsUpdate = true; }
  P.startInspect = () => { const vm = vmFor(P.slot); if (!vm || !vm.userData.item) return; const it = vm.userData.item; const sk = skinOf(it); INS = { vm, it, t: 0, tl: timeline((it.look && it.look.insp) || [{ m: 'show', d: 1 }]), ei: 0, myth: it.rar === 'mythique', col: sk ? sk.C[2] : ({ commun: '#cfd6de', rare: '#3d8bfd', epique: '#a259ff', legendaire: '#ffb020', mythique: '#ff3d6e' })[it.rar] }; Y.sfx(INS.myth ? 'shimmer' : 'draw'); };
  P.stopInspect = () => { if (!INS) return; const s = { ex: 0, al: 1, gl: 0, fs: -1, bf: 0, sp: 0 }; applyFx(INS.vm, s, 0, INS.myth); INS.vm.scale.setScalar(INS.vm.userData.bs || 1); for (const a of [P.vm.armL, P.vm.armR]) { a.userData.sleeve.scale.z = 1; a.userData.sleeve.position.z = .3; } if (aura) aura.material.opacity = 0; INS = null; };
  P.inspecting = () => !!INS;
  const _bq = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _bp = V(), _m = new THREE.Matrix4();
  const SH = { R: V(.4, -.66, .34), L: V(-.4, -.66, .34) };
  function placeArm(arm, hand, sh, w, roll) { const pos0 = arm.position.clone(), q0 = arm.quaternion.clone(); const root = P.vm.root; arm.position.copy(hand); const shw = root.localToWorld(sh.clone()); arm.lookAt(shw); arm.rotateZ(roll || 0); const q1 = arm.quaternion.clone(); arm.position.lerpVectors(pos0, hand, w); arm.quaternion.copy(q0).slerp(q1, w); }
  /* hand-on-grip frames (weapon-local): handle runs along hand X, fingers wrap it — the grip sits inside the curl */
  const nb = (x, y) => { const X = V(...x).normalize(), Yv = V(...y).normalize(); const Zv = X.clone().cross(Yv); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Yv, Zv)); };
  const t25 = .25, t30 = .3;
  const HF = {
    knife: { r: nb([0, 0, 1], [1, 0, 0]) },
    pistol: { r: nb([0, -Math.cos(t25), -Math.sin(t25)], [0, Math.sin(t25), -Math.cos(t25)]) },
    sniper: { r: nb([0, -Math.cos(t30), -Math.sin(t30)], [0, Math.sin(t30), -Math.cos(t30)]), l: nb([0, 0, -1], [0, -1, 0]) }
  };
  const GOFF = V(0, -.052, -.072);
  function attach(arm, vm, gp, hq, w) { if (w <= 0) return; vm.updateMatrix(); const q = vm.quaternion.clone().multiply(hq); const p = gp.clone().applyMatrix4(vm.matrix); p.sub(GOFF.clone().multiplyScalar(arm.scale.x).applyQuaternion(q)); arm.position.lerp(p, w); arm.quaternion.slerp(q, w); }
  P.postVM = (dt, arms) => {
    const t = performance.now() / 1000;
    for (const k of ['pistol', 'sniper', 'knife']) if (live[k]) live[k].update(t);
    const aR = P.vm.armR, aL = P.vm.armL, R = aR.userData, L = aL.userData;
    if (!INS) { P.drawFx(dt); if (trHold > 0) { trHold -= dt; fxStep(false, null, trCol, dt); } const vm = vmFor(P.slot); if (vm && vm.userData.spark && P.slot > 1) applyFx(vm, { ex: 0, al: 1, gl: 0, fs: -1, bf: 0, sp: 0 }, t, vm.userData.item && vm.userData.item.rar === 'mythique');
      const held = vm && vm.visible && !P.carry && P.slot > 1;
      if (held) { const G = gripOf(vm), kind = vm.userData.kind; attach(aR, vm, G.r, HF[kind].r, 1); if (kind === 'sniper' && !(arms && arms.busy)) attach(aL, vm, G.l, HF.sniper.l, 1); }
      const open = (P.slot === 1 && !P.carry); R.curl(open ? .35 : .95, open ? .5 : 0); L.curl(open ? .35 : held && vm.userData.kind === 'sniper' ? .9 : .85, open ? .5 : 0); R.thumb(open ? .2 : .85); L.thumb(open ? .2 : .7); if (trBuf.length && trHold <= 0) fxStep(false, null, '#fff', dt); return; }
    if (vmFor(P.slot) !== INS.vm || P.ads > .1 || P.carry) { P.stopInspect(); return; }
    INS.t += dt; const tl = INS.tl; if (INS.t >= tl.dur) { P.stopInspect(); return; }
    while (INS.ei < tl.evs.length && tl.evs[INS.ei][0] <= INS.t) { Y.sfx(tl.evs[INS.ei][1]); INS.ei++; }
    const s = tl.sample(INS.t), vm = INS.vm, kind = vm.userData.kind, pr0 = PRES[kind]; const pr = kind === 'knife' ? [V(.04, -.08, -.42 - vm.userData.U * .5), pr0[1]] : pr0;
    _bq.copy(vm.quaternion); _bp.copy(vm.position); _pq.setFromEuler(pr[1]);
    const w = s.w; const bp = _bp.clone().lerp(pr[0], w), bq = _bq.clone().slerp(_pq, w);
    const ss = Object.assign({}, s, { px: s.px * w, py: s.py * w, pz: s.pz * w, rx: s.rx * w, ry: s.ry * w, rz: s.rz * w, sc: 1 + (s.sc - 1) * w });
    const G = gripOf(vm), air = s.air * w; const piv = G.r.clone().lerp(vm.userData.center, air);
    compose(vm, bp, bq, ss, .12, piv); vm.updateMatrix();
    applyFx(vm, s, INS.t, INS.myth);
    const wc = vm.userData.center.clone().applyMatrix4(vm.matrix);
    fxStep(air > .25, wc, INS.col, dt); fxInit(); aura.position.copy(wc); const asz = (kind === 'sniper' ? .55 : .3) * (1 + .15 * Math.sin(t * 9)); aura.scale.set(asz, asz, 1); aura.material.color.set(INS.col); aura.material.opacity = Math.max(air * .75, s.sp * .25 * w);
    /* right hand wraps the grip; left hand on the foregrip (sniper), beside (pistol/knife) or tracing the blade */
    attach(aR, vm, G.r, HF[kind].r, 1);
    const slide = s.fm === 'slide' || s.fs >= 0;
    if (kind === 'sniper' && !slide) attach(aL, vm, G.l, HF.sniper.l, 1);
    else { let hL; if (slide) { const u = vm.userData; hL = V(0, u.center.y + .05, -u.L * (.08 + .85 * Math.max(0, s.fs))).applyMatrix4(vm.matrix); } else hL = aR.position.clone().add(V(-.22, -.08, .1)); placeArm(aL, hL, SH.L, w, .4); }
    const rdy = (sx) => V(clamp(wc.x + sx * .16, -.5, .55), clamp(wc.y - .22, -.42, -.05) + .03 * Math.sin(t * 6 + sx), clamp(wc.z + .2, -.85, -.32));
    if (air > .001) { placeArm(aR, rdy(1), SH.R, air, .2); placeArm(aL, rdy(-1), SH.L, air, -.2); }
    aL.visible = !P.lost.armL; aR.visible = !P.lost.armR;
    /* fingers: closed around the handle when held, wide open in flight */
    const op = Math.max(air, s.wind * .25);
    if (s.fm === 'roll') { R.curl([0, 1, 2, 3].map(i => .7 + .28 * Math.sin(t * 15 + i * 1.1)), .2); R.thumb(.6 + .3 * Math.sin(t * 15 + 2)); }
    else if (s.fm === 'ring') { R.curl([.98, .45 + .3 * Math.sin(t * 10), .45 + .3 * Math.sin(t * 10 + 1), .5], .5); R.thumb(.4); }
    else if (s.fm === 'flick') { const f = s.bf > .5 ? .35 : .98; R.curl([f, f, .95 - f * .4, .95], .2); R.thumb(1 - f * .6); }
    else { R.curl(.98 - .88 * op, op); R.thumb(.88 - .78 * op); }
    if (slide) { L.curl([.05, .92, .97, .97], 0); L.thumb(.75); } else { L.curl((kind === 'sniper' ? .92 : .55) - .5 * op, op); L.thumb(.75 - .65 * op); }
    if (u0(vm)) vm.userData.finger.visible = false;
  };
  const u0 = vm => vm.userData.finger;

  /* ---------- per-skin sounds (layered on top of the stock sound) ---------- */
  const NOTE = s => 220 * Math.pow(2, s / 12);
  function sndLayers(S, ev) {
    const f = NOTE(S.root) * S.oct, w = S.wave, R5 = S.rar, lv = { rare: 1, epique: 2, legendaire: 3, mythique: 4 }[R5] || 0, L = [];
    const chord = (base, t0, dur, vol) => S.chord.forEach((c, i) => L.push(['t', base * Math.pow(2, c / 12), t0 + i * .012, dur, w, vol]));
    const phrase = (t0, step, mul, vol) => S.phrase.forEach((p, i) => L.push(['t', f * mul * Math.pow(2, p / 12), t0 + i * step, step * 1.6, i % 2 ? 'triangle' : w, vol]));
    if (ev === 'fire') { L.push(['t', f * 4, 0, .04, 'square', .035]); if (lv >= 2) L.push(['t', f * 6, 0, .14, w, .05, f * 1.2 * S.sw]); if (lv >= 3) { L.push(['t', f * 6, .09, .12, w, .025, f * 1.2]); L.push(['t', f * 6, .18, .1, w, .012, f * 1.2]); } if (lv >= 4) { chord(f * 2, 0, .2, .04); L.push(['t', f / 2, 0, .28, 'sine', .22, f / 4]); L.push(['t', f * 8, .03, .14, 'sine', .03, f * 12]); L.push(['n', 0, .1, .2, 5200, 1.2, 1500]); } }
    if (ev === 'magOut') { L.push(['t', f * 5, 0, .03, 'square', .04]); if (lv >= 2) L.push(['t', f * 4, .02, .1, w, .04, f * 2]); if (lv >= 3) L.push(['t', f, .1, .45, 'sawtooth', .025, f * 3]); if (lv >= 4) L.push(['t', f * 2 * Math.pow(2, S.phrase[0] / 12), .05, .25, w, .05]); }
    if (ev === 'magIn') { L.push(['t', f * 6, 0, .03, 'square', .04]); if (lv >= 2) { L.push(['t', f * 3, 0, .06, w, .04]); L.push(['t', f * 4.5, .06, .08, w, .04]); } if (lv >= 3) chord(f * 4, .04, .3, .03); if (lv >= 4) { L.push(['t', f * 2 * Math.pow(2, S.phrase[1] / 12), .02, .2, w, .05]); L.push(['t', f * 2 * Math.pow(2, S.phrase[2] / 12), .14, .25, w, .05]); } }
    if (ev === 'rack') { if (lv >= 2) L.push(['t', f * 3, 0, .08, w, .04, f * 5]); if (lv >= 3) S.chord.forEach((cc, i) => L.push(['t', f * 4 * Math.pow(2, cc / 12), .05 + i * .07, .35, 'sine', .04])); if (lv >= 4) { phrase(.04, .09, 2, .045); L.push(['t', f / 2, 0, .4, 'sine', .25, f / 3]); L.push(['n', 0, .25, .15, 7000, .7, 1500]); } }
    if (ev === 'swing') { L.push(['t', f * 3, 0, .12, 'triangle', .035, f * 6]); if (lv >= 2) L.push(['n', 0, .2, .12, 1800 + S.root * 120, 2, 5000]); if (lv >= 3) chord(f * 3, 0, .14, .03); if (lv >= 4) { phrase(0, .035, 3, .03); L.push(['t', f / 2, 0, .2, 'sine', .15, f]); } }
    if (ev === 'hit') { L.push(['t', f, 0, .1, 'square', .07, f / 2]); if (lv >= 3) chord(f * 2, 0, .25, .04); if (lv >= 4) { L.push(['n', 0, .2, .3, 900, 1, 200]); L.push(['t', f * 8, .02, .3, 'sine', .04, f * 4]); } }
    if (ev === 'draw') { L.push(['t', f * 6, 0, .08, 'sine', .03, f * 9]); if (lv >= 3) phrase(.02, .05, 2, .035); if (lv >= 4) { chord(f * 2, .22, .5, .035); L.push(['n', .2, .5, .12, 6500, .6, 1200]); } }
    if (ev === 'burst') { L.push(['n', 0, .35, .3, 3000, 1, 400]); chord(f * 2, 0, .4, .045); L.push(['t', f / 2, 0, .45, 'sine', .3, f / 4]); }
    return L;
  }
  const curItem = () => { const vm = vmFor(P.slot); return vm && vm.userData.item; };
  P.sfxW = (ev, it) => { it = it || curItem(); const S = it && it.look && it.look.snd; if (S) Y.synth(sndLayers(S, ev)); };

  /* ---------- reload choreography (applied on top of the stock reload pose) ---------- */
  const Wn = (t, a, b) => sm((t - a) / (b - a));
  P.reloadFx = (vm, mag, home, t, kind) => {
    const it = vm.userData.item, seq = it && it.look && it.look.rel; if (!seq) return; const u = vm.userData; u.rl = u.rl || {}; const st = u.rl;
    if (t < st.t || st.t === undefined) { st.fired = {}; } st.t = t; const once = (k, at, fn) => { if (t >= at && !st.fired[k]) { st.fired[k] = 1; fn(); } };
    const col = (skinOf(it) || {}).C ? skinOf(it).C[2] : '#ffd166'; let glow = 0;
    for (const x of seq) { const d = x.d, n = x.n;
      if (x.m === 'magSpin') { mag.rotation.z = d * TAU * n * (t < .35 ? Wn(t, 0, .35) : t > .5 ? 1 - Wn(t, .5, .8) : 1); }
      if (x.m === 'gunTilt') vm.rotation.z += d * .9 * Math.sin(Math.PI * Wn(t, .08, .72));
      if (x.m === 'kick') { const k = Math.sin(Math.PI * Wn(t, 0, .16)); vm.position.z += .07 * k; vm.rotation.x += .25 * k; }
      if (x.m === 'slam') { const k = Math.sin(Math.PI * Wn(t, .74, .9)); vm.position.y += .06 * k; vm.rotation.x -= .2 * k; once('slam', .79, () => { burst(mag, col, 14); P.sfxW('burst', it); Y.shake && Y.shake(.15); }); }
      if (x.m === 'gunSpin') { vm.rotation.z += d * TAU * n * sm(Wn(t, .8, 1)); vm.position.y += .05 * Math.sin(Math.PI * Wn(t, .8, 1)); once('gs', .8, () => Y.sfx('spin')); }
      if (x.m === 'flip') { vm.rotation.x += -TAU * sm(Wn(t, .8, 1)); vm.position.y += .14 * Math.sin(Math.PI * Wn(t, .8, 1)); once('fl', .8, () => Y.sfx('whoosh')); once('fl2', .98, () => Y.sfx('catchIt')); }
      if (x.m === 'twirl') { vm.rotation.z += d * 2 * TAU * n * sm(Wn(t, .82, 1)); once('tw', .82, () => Y.sfx('spin')); }
      if (x.m === 'boltFlick') { vm.rotation.z += d * .6 * Math.sin(Math.PI * Wn(t, .8, 1)); once('bf', .86, () => burst(vm, col, 8, V(.06, .03, .08))); }
      if (x.m === 'magToss' && t > .5 && t < .8) { const k = Wn(t, .5, .8); mag.position.y += .45 * (1 - k) * (1 - k); mag.rotation.x = (kind === 'pistol' ? .25 : 0) + d * TAU * n * k; once('mt', .5, () => Y.sfx('whoosh')); once('mt2', .78, () => Y.sfx('catchIt')); }
      if (x.m === 'holo') { if (t > .15 && t < .38) mag.scale.setScalar(Math.max(.01, 1 - Wn(t, .18, .35))); else if (t >= .5 && t < .8) mag.scale.setScalar(Math.max(.01, Wn(t, .5, .75))); else mag.scale.setScalar(1); glow = Math.max(glow, Math.sin(Math.PI * Wn(t, .45, .85))); once('h1', .5, () => Y.sfx('shimmer')); }
      if (x.m === 'charge') { glow = Math.max(glow, Wn(t, .45, .93)); once('ch', .94, () => { burst(vm, col, 20); P.sfxW('burst', it); Y.shake && Y.shake(.12); }); }
    }
    fxInit(); if (glow > .01) { const p = mag.getWorldPosition(V()); P.vm.root.worldToLocal(p); aura.position.copy(p); aura.scale.setScalar(.12 + glow * .22); aura.material.color.set(col); aura.material.opacity = glow * .9; } else if (!INS) aura.material.opacity = 0;
    if (t > .97) mag.scale.setScalar(1);
  };
  function burst(obj, col, n, off) { fxInit(); const p = (off || V()).clone(); obj.localToWorld(p); P.vm.root.worldToLocal(p); for (let i = 0; i < n; i++) { const a = i / n * TAU; trBuf.unshift({ p: p.clone().add(V(Math.cos(a) * .06, Math.sin(a) * .06, (Math.random() - .5) * .04)), l: 1 }); } trCol = col; trHold = .5; }
  let trCol = '#fff', trHold = 0;

  /* ---------- draw-in flourish (equip) ---------- */
  let DRW = null;
  P.startDraw = s => { const vm = vmFor(s); const it = vm && vm.userData.item; const seq = it && it.look && it.look.drw; if (!seq) { DRW = null; return; } DRW = { vm, seq, t: 0, dur: .45 + seq.length * .3, it }; P.sfxW('draw', it); };
  P.drawFx = dt => { if (!DRW) return; if (vmFor(P.slot) !== DRW.vm || INS) { DRW = null; return; } DRW.t += dt; const k = Math.min(1, DRW.t / DRW.dur), vm = DRW.vm; const per = 1 / DRW.seq.length;
    DRW.seq.forEach((x, i) => { const kk = sm(Math.min(1, Math.max(0, (k - i * per) / per))), b = Math.sin(Math.PI * kk), d = x.d;
      if (x.m === 'flipIn') vm.rotation.x += -TAU * x.n * kk; if (x.m === 'twirlIn') vm.rotation.z += d * TAU * x.n * kk; if (x.m === 'spinIn') vm.rotation.y += d * TAU * kk;
      if (x.m === 'tossIn') { vm.position.y += .2 * b; vm.rotation.x += TAU * kk; } if (x.m === 'rollIn') { vm.position.x += d * .12 * b; vm.rotation.z += d * TAU * kk; } });
    if (DRW.it.rar === 'mythique' || DRW.it.rar === 'legendaire') { fxInit(); const p = vm.userData.center.clone(); vm.localToWorld(p); P.vm.root.worldToLocal(p); aura.position.copy(p); aura.scale.setScalar(.25 + .1 * Math.sin(k * 20)); aura.material.color.set((skinOf(DRW.it) || { C: [0, 0, '#ffd166'] }).C[2]); aura.material.opacity = Math.sin(Math.PI * k) * .85; }
    if (k >= 1) { DRW = null; if (!INS && aura) aura.material.opacity = 0; } };

  /* truck paint / rims animation (garage + in game) */
  Y.COS.truckAnim = (paint, rim, wrapSk) => { live.trk = [paint, rim, wrapSk]; };
  (function loop() { requestAnimationFrame(loop); const t = performance.now() / 1000; const [p, rm, wsk] = live.trk; const T = Y.truck; if (!T) return;
    if (p && p.look && p.look.pat) { const sk = skinOf(p); if (sk) sk.update(t); }
    else if (p && p.look) { const a = p.look.an || {}; if (a.hue) T.paintMat.color.setHSL((p.look.h / 24 + t * a.hue) % 1, .75, .5); else if (a.flow) { const k = .5 + .5 * Math.sin(t * a.flow * 2); T.paintMat.color.set(p.look.c).lerp(new THREE.Color(p.look.c2), k * .6); } if (a.pulse) T.paintMat.emissiveIntensity = .6 + .6 * Math.sin(t * a.pulse); }
    if (rm && rm.look) { const a = rm.look.an || {}; if (a.hue) { T.M.rim.color.setHSL((t * a.hue) % 1, .85, .55); T.M.rim.emissive.setHSL((t * a.hue) % 1, .9, .3); } if (a.pulse) T.M.rim.emissiveIntensity = (a.glow ? 1 : .6) * (.5 + .5 * Math.sin(t * a.pulse)) + .2; }
    if (wsk) wsk.update(t);
  })();
})();
