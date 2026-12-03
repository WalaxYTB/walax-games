// VALHOOK — formes procédurales : chaque skin a SA silhouette (graine = id du skin)
import { THREE } from './core.js';
import { finishMaterial, spawnCentered, TINTS } from './assets.js';

export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; s ^= s >>> 13; return (s >>> 0) / 4294967296; }; }
const between = (R, a, b) => a + R() * (b - a);
const pickR = (R, arr) => arr[Math.floor(R() * arr.length)];
const WOODS = [0x6b4426, 0x8a5a2e, 0x4a2e18, 0xb08050, 0x3a2a20, 0xd8c09a, 0x5a3a2a, 0x2a1a14];
const lam = (c, em = 0, ei = 0) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, emissive: em, emissiveIntensity: ei });
function mats(skin, R) {
  const metal = skin.tint && TINTS[skin.tint] ? finishMaterial(skin.tint) : lam(pickR(R, [0x9aa3ad, 0x7a8088, 0xb8bcc4, 0x6a6e78]));
  const wood = R() < .25 && skin.tint ? finishMaterial(skin.tint) : lam(pickR(R, WOODS));
  const hue = R(); const glow = (skin.r || 0) >= 3;
  const accent = lam(new THREE.Color().setHSL(hue, .7, .5).getHex(), glow ? new THREE.Color().setHSL(hue, 1, .5).getHex() : 0, glow ? .8 : 0);
  const cloth = lam(new THREE.Color().setHSL(R(), .5 + R() * .4, .3 + R() * .3).getHex());
  return { metal, wood, accent, cloth, glow };
}
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
const cyl = (r1, r2, h, n, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m); o.position.set(x, y, z); return o; };
const cone = (r, h, n, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, n), m); o.position.set(x, y, z); return o; };
const gem = (r, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), m); o.position.set(x, y, z); return o; };

// ---------- Tête de grappin ----------
export function buildHook(skin) {
  const R = rng((skin.seed || 1) ^ 0x51ed); const M = mats(skin, R);
  const g = new THREE.Group();
  const np = 2 + Math.floor(R() * 5); const style = Math.floor(R() * 5);
  const shaftL = between(R, .1, .24), th = between(R, .016, .03);
  g.add(box(th, shaftL, th, M.metal, 0, shaftL / 2 - .03, 0));
  // œil / anneau du haut
  const eyeT = Math.floor(R() * 3);
  if (eyeT === 0) { const e = new THREE.Mesh(new THREE.TorusGeometry(.026, .008, 4, 6), M.metal); e.position.y = shaftL - .02; g.add(e); }
  else if (eyeT === 1) g.add(box(.05, .03, .03, M.metal, 0, shaftL - .02, 0));
  else g.add(gem(.03, M.accent, 0, shaftL - .01, 0));
  const pl = between(R, .06, .15), curve = between(R, .3, 1.1);
  for (let i = 0; i < np; i++) {
    const p = new THREE.Group(); p.rotation.y = i / np * Math.PI * 2 + (style === 4 ? .3 : 0); g.add(p);
    if (style === 0) { const a = box(.018, .018, pl * .6, M.metal, 0, -.03, pl * .3); a.rotation.x = curve * .6; p.add(a); const b = box(.016, pl * .6, .016, M.metal, 0, pl * .05, pl * .55); b.rotation.x = -.3; p.add(b); }
    else if (style === 1) { const a = cone(.014, pl * 1.2, 4, M.metal, 0, -.02, pl * .45); a.rotation.x = Math.PI / 2 - curve * .4; p.add(a); }
    else if (style === 2) { const a = box(.016, .016, pl * .7, M.metal, 0, -.03, pl * .35); a.rotation.x = curve * .5; p.add(a); const b = cone(.02, pl * .5, 3, M.metal, 0, pl * .15, pl * .62); p.add(b); const barb = cone(.012, pl * .3, 3, M.metal, 0, 0, pl * .45); barb.rotation.x = Math.PI; p.add(barb); }
    else if (style === 3) { const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(pl * .9, -.02); f.lineTo(pl * .7, pl * .5); f.closePath(); const fg = new THREE.ExtrudeGeometry(f, { depth: .012, bevelEnabled: false }); const m = new THREE.Mesh(fg, M.metal); m.rotation.y = -Math.PI / 2; m.position.y = -.04; p.add(m); }
    else { const a = box(.02, pl * 1.1, .02, M.metal, 0, pl * .3, pl * .4); a.rotation.x = .7 * curve; p.add(a); p.add(gem(.014, M.accent, 0, pl * .75, pl * .7)); }
  }
  if (R() < .35) { const cr = new THREE.Mesh(new THREE.TorusGeometry(.04, .006, 3, 8), M.accent); cr.rotation.x = Math.PI / 2; cr.position.y = shaftL * .5; g.add(cr); }
  if (R() < .3) for (let i = 0; i < 3; i++) { const s = cone(.008, .05, 3, M.metal, 0, shaftL * .7, 0); s.rotation.z = (i - 1) * .8; g.add(s); }
  if (M.glow && R() < .6) g.add(gem(.022, M.accent, 0, -.05, 0));
  return g;
}

// ---------- Canne du grappin (décor) ----------
export function rodParams(skin) {
  const R = rng((skin.seed || 1) ^ 0xa11ce); const M = mats(skin, R);
  return { R, M, len: between(R, .8, 1.25), th: between(R, .01, .02), rings: 2 + Math.floor(R() * 5), reel: between(R, .05, .09), reelT: Math.floor(R() * 3), handleC: lam(pickR(R, [0x2a1a10, 0x5a1a1a, 0x1a2a4a, 0x3a3a3a, 0x6a4a1a])), dragon: (skin.r || 0) >= 4 || R() < .1, feather: R() < .35, beads: (skin.r || 0) >= 2 ? 1 + Math.floor(R() * 4) : 0, rodMat: R() < .3 ? M.metal : M.wood };
}

// ---------- Lance ----------
export function buildSpear(skin) {
  const R = rng((skin.seed || 1) ^ 0x5bea); const M = mats(skin, R);
  const g = new THREE.Group(); const L = between(R, 1.45, 2.15), th = between(R, .018, .034);
  const y0 = -L * .42, y1 = L * .58;
  g.add(cyl(th, th * 1.1, L, 6, M.wood, 0, (y0 + y1) / 2, 0));
  const head = Math.floor(R() * 8); const hl = between(R, .16, .34), hw = between(R, .04, .1);
  const top = y1;
  if (head === 0) { const c = cone(hw, hl, 4, M.metal, 0, top + hl / 2, 0); c.scale.z = .35; g.add(c); }
  else if (head === 1) { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(hw * 1.6, hl * .4, 0, hl); s.quadraticCurveTo(-hw * 1.6, hl * .4, 0, 0); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .015, bevelEnabled: false }), M.metal); m.position.set(0, top, -.0075); g.add(m); }
  else if (head === 2) { for (const x of [-hw, 0, hw]) g.add(cone(.014, hl * (x ? .8 : 1), 4, M.metal, x, top + hl * .45, 0)); g.add(box(hw * 2.3, .025, .025, M.metal, 0, top + .01, 0)); }
  else if (head === 3) { g.add(cone(hw * .7, hl, 4, M.metal, 0, top + hl / 2, 0)); for (const sd of [-1, 1]) { const w = box(hw * 1.4, .02, .012, M.metal, sd * hw, top + .03, 0); w.rotation.z = sd * .5; g.add(w); } }
  else if (head === 4) { g.add(cone(hw * .6, hl, 4, M.metal, 0, top + hl / 2, 0)); const ax = new THREE.Shape(); ax.moveTo(0, 0); ax.lineTo(hl * .8, -hl * .25); ax.lineTo(hl * .9, hl * .45); ax.lineTo(0, hl * .2); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(ax, { depth: .014, bevelEnabled: false }), M.metal); m.position.set(th, top - hl * .1, -.007); g.add(m); }
  else if (head === 5) { g.add(cone(hw * .7, hl, 4, M.metal, 0, top + hl / 2, 0)); for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) { const b = cone(.01, hl * .25, 3, M.metal, sd * hw * .5, top + hl * (.15 + i * .2), 0); b.rotation.z = sd * 2.4; g.add(b); } }
  else if (head === 6) { let y = top; for (let i = 0; i < 5; i++) { const s = box(hw * .5, hl / 5, .02, M.metal, Math.sin(i * 1.4) * hw * .6, y + hl / 10, 0); g.add(s); y += hl / 5; } g.add(cone(hw * .4, hl * .3, 4, M.metal, 0, y + hl * .15, 0)); }
  else { for (const sd of [1, -1]) { const c = cone(hw * .7, hl, 4, M.metal, 0, sd > 0 ? top + hl / 2 : y0 - hl / 2, 0); if (sd < 0) c.rotation.z = Math.PI; c.scale.z = .4; g.add(c); } }
  // ornements
  const wraps = Math.floor(R() * 4); for (let i = 0; i < wraps; i++) g.add(cyl(th * 1.4, th * 1.4, .035, 6, M.cloth, 0, top - .05 - i * .06, 0));
  if (R() < .5) for (let i = 0; i < 3; i++) { const t = box(.012, between(R, .12, .25), .012, M.cloth, (i - 1) * .02, top - .17, .02); t.rotation.z = (i - 1) * .2; g.add(t); }
  if (R() < .5 && head !== 7) g.add(cone(th * 1.3, .08, 4, M.metal, 0, y0 - .04, 0)).rotation.z = Math.PI;
  if (M.glow) for (let i = 0; i < 2 + Math.floor(R() * 3); i++) g.add(gem(.018, M.accent, 0, y0 + L * (.15 + R() * .6), th));
  if (R() < .3) { const ring = new THREE.Mesh(new THREE.TorusGeometry(th * 2.4, .006, 3, 8), M.accent); ring.rotation.x = Math.PI / 2; ring.position.y = top - .02; g.add(ring); }
  g.userData.size = new THREE.Vector3(.1, L + hl, .1); g.userData.handleR = th;
  return g;
}

// ---------- Arc ----------
export function bowParams(skin) {
  if (!skin.seed || skin.shape !== undefined && !skin.proc) {
    const sh = skin.shape ?? 0;
    return { len: [.82, 1.12, .92, .88, 1.22][sh], curve: [.32, .22, .45, .36, .26][sh], recurve: [0, 0, .7, .45, .2][sh], thick: 1, horns: sh === 3, gems: 0, feathers: false, wrapC: 0x3a2214, woodC: sh === 3 ? 0xd8cfb8 : 0x7a4a24 };
  }
  const R = rng(skin.seed ^ 0xb0b);
  return { len: between(R, .78, 1.32), curve: between(R, .15, .55), recurve: R() < .5 ? between(R, .2, .9) : 0, thick: between(R, .7, 1.5), horns: R() < .35, gems: (skin.r || 0) >= 2 ? Math.floor(R() * 4) : 0, feathers: R() < .3, wrapC: pickR(R, [0x3a2214, 0x5a1a1a, 0x1a2a4a, 0x2a4a2a, 0xd8c8a0]), woodC: pickR(R, WOODS), spikes: R() < .25, asym: R() < .2 ? between(R, .8, 1.2) : 1 };
}

// Trouve le vrai manche (centre des sommets à hauteur de la prise) et le place pile dans le poing
const _v = new THREE.Vector3();
export function centerHandle(w, inner, bandY = 0, band = .05) {
  w.updateMatrixWorld(true); let sx = 0, sz = 0, n = 0; const pts = [];
  inner.traverse(o => {
    if (!o.isMesh) return; const pa = o.geometry.attributes.position; const step = Math.max(1, Math.floor(pa.count / 4000));
    for (let i = 0; i < pa.count; i += step) { _v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); if (Math.abs(_v.y - bandY) < band) { sx += _v.x; sz += _v.z; n++; pts.push(_v.x, _v.z); } }
  });
  if (!n) return .03;
  const cx = sx / n, cz = sz / n; inner.position.x -= cx; inner.position.z -= cz;
  let r = 0; for (let i = 0; i < pts.length; i += 2) r = Math.max(r, Math.hypot(pts[i] - cx, pts[i + 1] - cz));
  return Math.min(.08, r);
}
// ---------- Armes (haches, épées…) : déformation + ornements uniques ----------
export function buildWeapon(skin, length = .8, gripFrac = .12) {
  const R = rng((skin.seed || 1) ^ 0xa7e); const M = mats(skin, R);
  const inner = spawnCentered(skin.model, { tint: skin.tint, shadow: false }); const sz = inner.userData.size;
  const k = length / Math.max(sz.y, .01);
  const proc = !!skin.seed && skin.finish !== undefined;
  const sx = proc ? between(R, .75, 1.45) : 1, sy = proc ? between(R, .88, 1.18) : 1, sz2 = proc ? between(R, .8, 1.6) : 1;
  inner.scale.set(k * sx, k * sy, k * sz2);
  inner.position.y = (.5 - gripFrac) * length * sy;
  const w = new THREE.Group(); w.add(inner);
  w.userData.handleR = centerHandle(w, inner, 0, .045);
  if (proc) {
    const L = length * sy, top = L * (1 - gripFrac), bot = -L * gripFrac;
    const n = Math.floor(R() * (2 + (skin.r || 0)));
    for (let i = 0; i < n; i++) {
      const t = Math.floor(R() * 7);
      if (t === 0) w.add(gem(between(R, .02, .04), M.accent, 0, bot - .02, 0));                                      // pommeau gemme
      else if (t === 1) { const c = cone(.012, between(R, .05, .12), 4, M.metal, 0, top + .03, 0); w.add(c); }           // pointe au sommet
      else if (t === 2) for (let j = 0; j < 3; j++) w.add(new THREE.Mesh(new THREE.TorusGeometry(.024, .006, 3, 8), M.cloth)).position.set(0, bot + .05 + j * .045, 0), w.children[w.children.length - 1].rotation.x = Math.PI / 2; // poignée bandée
      else if (t === 3) { const r = new THREE.Mesh(new THREE.TorusGeometry(.05, .007, 3, 10), M.accent); r.position.y = top * .75; r.rotation.y = R() * 3; w.add(r); } // anneau runique
      else if (t === 4) { const rib = box(.01, between(R, .15, .3), .03, M.cloth, .02, bot + .02, 0); rib.rotation.z = .3; w.add(rib); } // ruban
      else if (t === 5) for (let j = 0; j < 2 + Math.floor(R() * 3); j++) { const s = cone(.01, .05, 3, M.metal, 0, top * (.4 + j * .12), .03); s.rotation.x = Math.PI / 2; w.add(s); } // épines
      else w.add(gem(.025, M.accent, 0, top * .7, .035));                                                         // gemme sur la lame
    }
  }
  return w;
}

// ---------- Accessoires des gants ----------
export function gloveExtras(skin, handMat, side) {
  const R = rng((skin.seed || 7) ^ 0x6106); const M = mats(skin, R); const g = new THREE.Group();
  if (!skin.seed || !skin.finish) return g;
  const studs = R() < .5, spikes = R() < .25 + (skin.r || 0) * .08, band = R() < .6, cuffGem = (skin.r || 0) >= 3 && R() < .7;
  if (studs) for (let i = 0; i < 4; i++) g.add(box(.022, .022, .022, M.metal, .095 * side, .068 - i * .045, -.24));
  if (spikes) for (let i = 0; i < 4; i++) { const c = cone(.012, .05, 4, M.metal, .02 * side, .068 - i * .045, -.32); c.rotation.x = -Math.PI / 2; g.add(c); }
  if (band) g.add(box(.21, .2, .05, R() < .5 ? M.cloth : M.metal, .02 * side, 0, -.06));
  if (cuffGem) g.add(gem(.025, M.accent, .11 * side, 0, -.09));
  return g;
}
