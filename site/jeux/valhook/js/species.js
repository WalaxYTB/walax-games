// VALHOOK — générateur de prises : des milliers d'espèces de poissons uniques + trésors déclinés
import { THREE } from './core.js';
import { finishMaterial } from './assets.js';
import { FINISHES } from './cosmetics.js';

const SHAPES = [
  { id: 'poisson', names: ['Hareng', 'Morue', 'Saumon', 'Truite', 'Lieu', 'Merlan', 'Églefin', 'Sébaste', 'Omble', 'Lingue'], L: 1, H: .32, W: .16 },
  { id: 'brochet', names: ['Brochet', 'Barracuda', 'Aiguillat', 'Orphie', 'Lançon'], L: 1.35, H: .2, W: .14 },
  { id: 'globe', names: ['Lompe', 'Poisson-globe', 'Môle', 'Baliste', 'Grondin'], L: .75, H: .55, W: .45 },
  { id: 'raie', names: ['Raie', 'Pastenague', 'Torpille', 'Ange de mer'], L: .9, H: .1, W: .9 },
  { id: 'anguille', names: ['Anguille', 'Murène', 'Congre', 'Lamproie'], L: 1.8, H: .14, W: .13 },
  { id: 'requin', names: ['Requin', 'Roussette', 'Émissole', 'Taupe'], L: 1.5, H: .3, W: .25 },
  { id: 'baudroie', names: ['Baudroie', 'Lotte', 'Grand-gosier', 'Dragon des abysses'], L: .95, H: .48, W: .4 },
  { id: 'sole', names: ['Sole', 'Flétan', 'Turbot', 'Plie', 'Limande'], L: .9, H: .1, W: .55 },
];
const ADJ = ['doré', 'argenté', 'pourpre', 'tacheté', 'rayé', 'cendré', 'écarlate', 'givré', 'sombre', 'pâle', 'cuivré', 'nacré', 'fantôme', 'royal', 'géant', 'nain', 'barbu', 'cornu', 'épineux', 'lumineux', 'jaspé', 'vert-de-gris', 'azur', 'charbon', 'sanguin', 'ambré', 'tigré', 'marbré', 'rouillé', 'céleste'];
const EPI = ['du fjord', 'des glaces', 'de Niflheim', 'de Muspel', 'd\'Asgard', 'de Rán', 'd\'Ægir', 'd\'Ymir', 'de Fenrir', 'de Loki', 'des brumes', 'du nord', 'des récifs', 'des profondeurs', 'de la tempête', 'du Bifröst', 'des skalds', 'de Freyja', 'de Njörd', 'des noyés', 'du crépuscule', 'de l\'aube', 'des marées', 'de Thor', 'd\'Odin', 'du Kraken', 'des runes', 'des corbeaux', 'de Hel', 'de Midgard'];
export const PER_RARITY = [220, 160, 110, 70, 35, 12];
export const ZONE_COUNT = 6;
export const TOTAL_SPECIES = PER_RARITY.reduce((a, b) => a + b, 0) * ZONE_COUNT;
const BASE_V = [7, 32, 140, 620, 2900, 24000];

function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; s ^= s >>> 13; return (s >>> 0) / 4294967296; }; }
const cache = {};
export function speciesSpec(zone, r, i) {
  const id = `f_${zone}_${r}_${i}`; if (cache[id]) return cache[id];
  const R = rng(zone * 1000003 + r * 10007 + i * 131 + 7);
  const shape = SHAPES[Math.floor(R() * SHAPES.length)];
  const hue = R(), hue2 = (hue + .15 + R() * .5) % 1;
  const name = `${shape.names[Math.floor(R() * shape.names.length)]} ${ADJ[Math.floor(R() * ADJ.length)]} ${EPI[(Math.floor(R() * EPI.length) + zone * 5) % EPI.length]}`;
  const spec = {
    id, name, r, zone, kind: 'fish', shape: shape.id,
    L: shape.L * (.8 + R() * .5), H: shape.H * (.75 + R() * .6), W: shape.W * (.8 + R() * .5),
    c1: new THREE.Color().setHSL(hue, .35 + R() * .55, .35 + R() * .3).getHex(),
    c2: new THREE.Color().setHSL(hue2, .4 + R() * .5, .25 + R() * .5).getHex(),
    belly: new THREE.Color().setHSL(hue, .2, .75 + R() * .2).getHex(),
    pattern: Math.floor(R() * 4), stripes: 2 + Math.floor(R() * 5),
    tail: Math.floor(R() * 4), dorsal: Math.floor(R() * 4), eyes: R() < .08 + r * .05 ? 3 + Math.floor(R() * 3) : 2, eyeSize: .05 + R() * .07,
    teeth: R() < .2 + r * .1, horns: R() < .08 + r * .08, spikes: Math.floor(R() * (r + 1) * 2.2), lure: shape.id === 'baudroie' || R() < r * .04,
    glow: r >= 3 ? (R() < .3 + r * .15) : false, glowC: new THREE.Color().setHSL(R(), 1, .6).getHex(),
    v: BASE_V[r] * (.8 + R() * .5), finish: r >= 4 && R() < .5 ? FINISHES.filter(f => f.r === r)[Math.floor(R() * 4)]?.id : null,
  };
  return cache[id] = spec;
}

// Construit un poisson low poly unique à partir de sa fiche
export function buildFish(sp) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const L = sp.L, H = sp.H, W = sp.W;
  const mat = (c, em = 0, ei = 0) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, emissive: em, emissiveIntensity: ei });
  // corps : profil (lathe) aplati, couleurs par bandes
  const prof = [];
  const n = 9; for (let i = 0; i <= n; i++) { const t = i / n; let rr = Math.sin(Math.pow(t, sp.shape === 'globe' ? .9 : .7) * Math.PI); if (sp.shape === 'anguille') rr = Math.min(1, Math.sin(t * Math.PI) * 2.2); prof.push(new THREE.Vector2(Math.max(.001, rr * .5), (t - .5) * L)); }
  let geo = new THREE.LatheGeometry(prof, 7); geo.rotateZ(Math.PI / 2); geo.scale(1, H * 2, W * 2);
  geo = geo.toNonIndexed(); const pos = geo.attributes.position; const cols = new Float32Array(pos.count * 3); const c = new THREE.Color();
  const C1 = new THREE.Color(sp.c1), C2 = new THREE.Color(sp.c2), CB = new THREE.Color(sp.belly);
  for (let i = 0; i < pos.count; i += 3) {
    const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3, z = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const u = x / L + .5;
    if (y < -H * .25) c.copy(CB);
    else if (sp.pattern === 1 && Math.floor(u * sp.stripes * 2) % 2) c.copy(C2);
    else if (sp.pattern === 2 && Math.sin(x * 37 + z * 23) * Math.cos(y * 29) > .45) c.copy(C2);
    else if (sp.pattern === 3) c.copy(C1).lerp(C2, u);
    else c.copy(C1);
    for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const bm = sp.finish ? finishMaterial(sp.finish) : new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: sp.glow ? sp.glowC : 0, emissiveIntensity: sp.glow ? .25 : 0 });
  const bodyM = new THREE.Mesh(geo, bm); bodyM.castShadow = true; body.add(bodyM);
  if (sp.shape === 'raie' || sp.shape === 'sole') { bodyM.scale.set(1, 1, 1); }
  const finM = mat(sp.c2, sp.glow ? sp.glowC : 0, sp.glow ? .6 : 0);
  // nageoire caudale
  const tail = new THREE.Shape(); const ts = H * 1.6;
  if (sp.tail === 0) { tail.moveTo(0, 0); tail.lineTo(-ts, ts * .8); tail.lineTo(-ts * .6, 0); tail.lineTo(-ts, -ts * .8); }
  else if (sp.tail === 1) { tail.moveTo(0, 0); tail.lineTo(-ts * 1.1, ts * .5); tail.lineTo(-ts * 1.1, -ts * .5); }
  else if (sp.tail === 2) { tail.moveTo(0, 0); tail.lineTo(-ts * .5, ts * 1.1); tail.lineTo(-ts * .9, ts * .2); tail.lineTo(-ts * .9, -ts * .2); tail.lineTo(-ts * .5, -ts * 1.1); }
  else { tail.moveTo(0, 0); tail.lineTo(-ts * 1.4, ts * .15); tail.lineTo(-ts * 1.4, -ts * .15); }
  tail.closePath();
  const tg = new THREE.ExtrudeGeometry(tail, { depth: .02, bevelEnabled: false }); tg.translate(0, 0, -.01);
  const tailM = new THREE.Mesh(tg, finM); tailM.position.x = -L * .47; body.add(tailM); g.userData.tail = tailM;
  if (sp.shape === 'raie') tailM.scale.set(2, .3, 1);
  // nageoire dorsale
  if (sp.dorsal > 0 && sp.shape !== 'raie') {
    const d = new THREE.Shape(); const dl = L * (.2 + sp.dorsal * .12), dh = H * (.5 + sp.dorsal * .3);
    d.moveTo(-dl / 2, 0); d.lineTo(dl * (sp.dorsal === 3 ? .5 : .1), dh); d.lineTo(dl / 2, 0); d.closePath();
    const dg = new THREE.ExtrudeGeometry(d, { depth: .015, bevelEnabled: false }); dg.translate(0, H * .85, -.0075); body.add(new THREE.Mesh(dg, finM));
  }
  // nageoires latérales
  for (const sd of [1, -1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(L * .18, .015, W * .7), finM); f.position.set(L * .12, -H * .3, sd * W * .7); f.rotation.set(sd * .4, sd * .5, 0); body.add(f); }
  if (sp.shape === 'raie' || sp.shape === 'sole') { for (const sd of [1, -1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(L * .7, .02, W * .9), finM); w.position.set(0, 0, sd * W * .7); body.add(w); } }
  // yeux
  const eyeW = mat(0xffffff, sp.glow ? 0xffffff : 0, sp.glow ? .4 : 0), eyeB = mat(0x080808);
  const ex = L * .36, es = sp.eyeSize * (sp.shape === 'globe' ? 1.4 : 1);
  for (let i = 0; i < sp.eyes; i++) {
    const sd = i % 2 ? -1 : 1; const row = Math.floor(i / 2);
    const e = new THREE.Mesh(new THREE.BoxGeometry(es, es, es * .5), eyeW); e.position.set(ex - row * es * 1.6, H * .25 + row * es * .3, sd * W * .78); body.add(e);
    const pu = new THREE.Mesh(new THREE.BoxGeometry(es * .5, es * .55, es * .55), eyeB); pu.position.copy(e.position); pu.position.z += sd * es * .12; body.add(pu);
  }
  // dents
  if (sp.teeth) { const tm = mat(0xffffff); for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(.012, .05, 3), tm); t.position.set(L * .49, -H * .05, (i - 2) * W * .22); t.rotation.z = Math.PI; body.add(t); } }
  // cornes
  if (sp.horns) { const hm = mat(0xe8e0c8); for (const sd of [1, -1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(.03, H * 1.2, 4), hm); h.position.set(L * .3, H * .9, sd * W * .4); h.rotation.set(sd * -.4, 0, -.5); body.add(h); } }
  // épines
  for (let i = 0; i < sp.spikes; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(.02, H * .5, 3), finM); s.position.set(L * (.25 - i * .09), H * .8, 0); body.add(s); }
  // leurre lumineux
  if (sp.lure) { const lm = new THREE.MeshBasicMaterial({ color: sp.glowC, toneMapped: false }); const st = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, H * 1.3, 3), mat(sp.c2)); st.position.set(L * .42, H * 1.1, 0); st.rotation.z = -.6; body.add(st); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.05, 0), lm); b.position.set(L * .7, H * 1.5, 0); body.add(b); }
  g.userData.size = new THREE.Vector3(L, H * 2, W * 2);
  return g;
}

// ---------- Trésors : objets du pack déclinés en finitions ----------
export function treasureVariant(base, R) {
  const pool = FINISHES.filter(f => f.r <= base.r + 1 && f.r >= Math.max(0, base.r - 1));
  const f = pool[Math.floor(R * pool.length)];
  if (!f || !f.r) return { ...base, vid: base.id };
  return { ...base, vid: base.id + '_' + f.id, name: base.name + ' ' + f.adj, tint: base.tint || f.id, r: Math.min(5, Math.max(base.r, f.r)), v: base.v * (1 + f.r * .35) };
}
