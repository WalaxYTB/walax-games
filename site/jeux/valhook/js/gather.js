// VALHOOK — récolte : arbres, minerais, cueillette, animaux, ennemis de nuit, feux de camp
import { THREE, G, rand, pick, clamp, damp, emit, on, lerp } from './core.js';
import { spawn } from './assets.js';
import { groundAt, terrainH, ISLANDS, AX, settle, PLAZA, inBounds } from './world.js';
import { P, hurt } from './player.js';
import { sfx } from './audio.js';
import { burst, particle, dmgText, addDebris } from './fx.js';
import { addRes, addSkill, skill, RES } from './rpg.js';

export const GA = { trees: [], ores: [], picks: [], fires: [], animals: [] };
G.gather = GA;

const islandOf = (x, z) => { for (const is of ISLANDS) if (Math.hypot(x - is.x, z - is.z) < is.R + 40) return is.id; if (x > 2000) return 9; return 0; };
const TREE_T = { 0: ['bois', 0], 1: ['bouleau', 1], 2: ['bouleau', 1], 3: ['chene', 2], 4: ['ygg', 3], 9: ['bois', 0] };
const ORE = {
  pierre: { c: 0x9a9a92, hp: 3, tier: 0, em: 0 }, fer: { c: 0xb0683a, hp: 4, tier: 0, em: 0 }, argent: { c: 0xdfe6ee, hp: 5, tier: 1, em: 0x223344 },
  or: { c: 0xffcc33, hp: 6, tier: 2, em: 0x553300 }, cristal: { c: 0x9a7bff, hp: 7, tier: 2, em: 0x5a2cff },
};
const TIER_N = ['pierre', 'fer', 'acier', 'runique'];

// un arbre ne doit jamais pousser dans une tente, une maison, un bâtiment ou un PNJ
export function treeBlockedAt(x, z, m = 1.6) {
  for (const c of G.colliders) {
    if (c.off || c.tree) continue;
    if (c.box) { const co = Math.cos(c.rot), sn = Math.sin(c.rot), dx = x - c.x, dz = z - c.z; const lx = dx * co - dz * sn, lz = dx * sn + dz * co; if (Math.abs(lx) < c.hw + m && Math.abs(lz) < c.hd + m) return true; }
    else if (Math.hypot(x - c.x, z - c.z) < c.r + m) return true;
  }
  for (const k in (G.world?.plots || {})) { const p = G.world.plots[k]; if (Math.hypot(p.x - x, p.z - z) < 7.5) return true; }
  for (const it of G.interactables) if (Math.hypot(it.pos.x - x, it.pos.z - z) < 2.5) return true;
  return false;
}
// après un agrandissement de la ville : on cache les arbres qui gêneraient les nouveaux bâtiments
export function refreshTrees() {
  for (const t of GA.trees) { const b = treeBlockedAt(t.x, t.z, 1.2); if (b === !!t.blocked) continue; t.blocked = b; if (b) { t.mesh.visible = false; if (t.mesh.userData.collider) t.mesh.userData.collider.off = true; } else if (t.state === 'up') { t.mesh.visible = true; if (t.mesh.userData.collider) t.mesh.userData.collider.off = false; } }
}

G.refreshTrees = () => refreshTrees();
// ---------- Initialisation ----------
export function initGather() {
  // arbres déjà posés dans le monde → abattables
  const kill = []; G.scene.children.forEach(o => { if (/^SM_Tree_0|^SM_Tree_Dead/.test(o.name) && (treeBlockedAt(o.position.x, o.position.z, 1.6) || !inBounds(o.position.x, o.position.z))) kill.push(o); });
  for (const o of kill) { G.scene.remove(o); if (o.userData.collider) o.userData.collider.off = true; }
  G.scene.traverse(o => { if (o.parent === G.scene && /^SM_Tree_0|^SM_Tree_Dead/.test(o.name)) { const isl = islandOf(o.position.x, o.position.z); const [res, tier] = TREE_T[isl] || TREE_T[0]; const t = { mesh: o, x: o.position.x, z: o.position.z, res, tier, hp: 5 + tier * 2, max: 5 + tier * 2, state: 'up', base: o.scale.x, ry: o.rotation.y, t: 0 }; if (res === 'bouleau') tintTree(o, 0xf0f0e0); if (res === 'chene') tintTree(o, 0xc8a0ff); if (res === 'ygg') tintTree(o, 0xffe08a); GA.trees.push(t); } });
  // filons de minerai
  const add = (type, n, cx, cz, R, minH = 1.5) => { for (let i = 0, k = 0; i < 200 && k < n; i++) { const a = rand(0, 6.28), r = rand(R * .15, R); const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (terrainH(x, z) < minH || !inBounds(x, z) || treeBlockedAt(x, z, 1.5)) continue; if (Math.hypot(x, z - 8) < 30 && Math.hypot(cx, cz) < 10) continue; makeOre(type, x, z); k++; } };
  add('pierre', 7, 0, -10, 70, 3); add('fer', 6, 0, -10, 70, 4);
  const I = id => ISLANDS.find(i => i.id === id);
  add('fer', 3, I(1).x, I(1).z, I(1).R, 2); add('argent', 4, I(1).x, I(1).z, I(1).R, 2);
  add('argent', 5, I(2).x, I(2).z, I(2).R, 2); add('pierre', 3, I(2).x, I(2).z, I(2).R, 2);
  add('or', 5, I(3).x, I(3).z, I(3).R, 3); add('pierre', 3, I(3).x, I(3).z, I(3).R, 3);
  add('cristal', 4, I(4).x, I(4).z, I(4).R, 4); add('or', 3, I(4).x, I(4).z, I(4).R, 4);
  // cueillette
  const addPick = (type, n, cx, cz, R) => { for (let i = 0, k = 0; i < 200 && k < n; i++) { const a = rand(0, 6.28), r = rand(R * .2, R); const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (terrainH(x, z) < 1.8 || !inBounds(x, z)) continue; if (Math.hypot(x, z - 8) < 26 && cx === 0) continue; makePick(type, x, z); k++; } };
  addPick('baie', 10, 0, -5, 70); addPick('champi', 8, 0, -5, 70); addPick('miel', 3, 0, -15, 60); addPick('plume', 5, 0, 0, 70);
  for (const is of ISLANDS) { addPick('baie', 4, is.x, is.z, is.R); addPick('champi', 3, is.x, is.z, is.R); addPick('miel', 3, is.x, is.z, is.R); addPick('plume', 4, is.x, is.z, is.R); }
  // sources de chaleur fixes du village
  GA.fires.push({ x: PLAZA.x, z: PLAZA.z, r: 6, fixed: true, cook: true });
  G.interactables.push({ pos: new THREE.Vector3(PLAZA.x, groundAt(PLAZA.x, PLAZA.z) + 1, PLAZA.z), r: 3.5, label: () => '[E] Cuisiner au feu', action: () => emit('panel', 'cook') });
  // établi du village
  const wb = spawn('SM_Table_01'); wb.position.set(12, 0, 31); wb.rotation.y = -.4; settle(wb); G.scene.add(wb);
  const tl = spawn('WP_Hammer_01'); tl.position.set(12, wb.position.y + .75, 31); tl.rotation.z = Math.PI / 2; G.scene.add(tl);
  const sw = spawn('SM_Shovel'); sw.position.set(12.4, wb.position.y + .75, 31.2); sw.rotation.z = Math.PI / 2; G.scene.add(sw);
  G.colliders.push({ x: 12, z: 31, r: 1, y: 2 });
  G.interactables.push({ pos: new THREE.Vector3(12, wb.position.y + 1, 31), r: 3, label: () => '[E] Établi : fabriquer', action: () => emit('panel', 'craft', { station: true }) });
}
function tintTree(o, col) { o.traverse(m => { if (m.isMesh && /Tree/.test(m.material.name)) { m.material = m.material.clone(); m.material.color = new THREE.Color(col); } }); }

function makeOre(type, x, z) {
  const O = ORE[type]; const g = new THREE.Group();
  const rock = spawn(pick(['SM_Rock_02_A', 'SM_Rock_03_A'])); rock.scale.setScalar(rand(1, 1.4)); g.add(rock);
  if (type !== 'pierre') { const vm = new THREE.MeshLambertMaterial({ color: O.c, emissive: O.em, emissiveIntensity: O.em ? .8 : 0, flatShading: true }); for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(rand(.1, .22), 0), vm); c.position.set(rand(-.4, .4), rand(.2, .8), rand(-.4, .4)); c.rotation.set(rand(0, 3), rand(0, 3), 0); g.add(c); } }
  g.position.set(x, 0, z); settle(g, .15); G.scene.add(g);
  GA.ores.push({ mesh: g, x, z, type, hp: O.hp, max: O.hp, tier: O.tier, state: 'up', t: 0, y: g.position.y });
  G.colliders.push({ x, z, r: .9, y: 1.5 });
}
const PICK_M = { baie: () => { const g = spawn('SM_Bush_Flower_01_A'); g.scale.setScalar(1.3); const m = new THREE.MeshLambertMaterial({ color: 0x3a3aff, emissive: 0x10104a, flatShading: true }); for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 0), m); b.position.set(rand(-.35, .35), rand(.25, .55), rand(-.35, .35)); g.add(b); } return g; },
  champi: () => { const g = spawn(pick(['SM_Mushroom_01_A', 'SM_Mushroom_02_A'])); g.scale.setScalar(2.2); return g; },
  miel: () => { const g = new THREE.Group(); const hv = new THREE.Mesh(new THREE.CylinderGeometry(.25, .32, .5, 7), new THREE.MeshLambertMaterial({ color: 0xd8a040, flatShading: true })); hv.position.y = 1.6; g.add(hv); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.31 - i * .02, .31 - i * .02, .04, 7), new THREE.MeshLambertMaterial({ color: 0x5a3a10 })); s.position.y = 1.45 + i * .14; g.add(s); } const post = new THREE.Mesh(new THREE.BoxGeometry(.1, 1.4, .1), new THREE.MeshLambertMaterial({ color: 0x5a3a20 })); post.position.y = .7; g.add(post); return g; },
  plume: () => { const g = new THREE.Group(); const m = new THREE.MeshLambertMaterial({ color: 0xf8f8f0, flatShading: true }); for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(.04, .02, .35), m); f.position.set(rand(-.2, .2), .03, rand(-.2, .2)); f.rotation.y = rand(0, 3); g.add(f); } return g; },
};
function makePick(type, x, z) {
  const g = PICK_M[type](); g.position.set(x, groundAt(x, z), z); G.scene.add(g);
  const p = { mesh: g, x, z, type, up: true, t: 0 };
  G.interactables.push({ pos: new THREE.Vector3(x, g.position.y + .6, z), r: 2.4, label: () => p.up ? `[E] Ramasser : ${RES[type].n}` : '', action: () => pickUp(p), avail: () => p.up });
  GA.picks.push(p);
}
function pickUp(p) {
  if (!p.up) return; p.up = false; p.t = 70; p.mesh.visible = false;
  const n = p.type === 'baie' ? 3 + Math.floor(Math.random() * 3) : p.type === 'plume' ? 2 + Math.floor(Math.random() * 2) : 1 + (Math.random() < .3 ? 1 : 0);
  addRes(p.type, n); sfx('coin'); burst(p.x, groundAt(p.x, p.z) + .5, p.z, 12, { color: 0x8aff6a, speed: 2, up: 3, size: .08 });
  dmgText(new THREE.Vector3(p.x, groundAt(p.x, p.z) + 1.4, p.z), `+${n} ${RES[p.type].n}`, '#a8ff8a', true);
}

// ---------- Coups de hache / marteau ----------
const _d = new THREE.Vector3();
export function hitGather(origin, dir, fist) {
  const tier = G.slot?.tools?.tier || 0;
  let best = null, bd = 3.4;
  for (const t of GA.trees) { if (t.state !== 'up' || t.blocked) continue; _d.set(t.x - origin.x, 0, t.z - origin.z); const d = _d.length(); if (d < bd && _d.normalize().dot(new THREE.Vector3(dir.x, 0, dir.z).normalize()) > .4) { bd = d; best = { kind: 'tree', o: t }; } }
  for (const o of GA.ores) { if (o.state !== 'up') continue; _d.set(o.x - origin.x, 0, o.z - origin.z); const d = _d.length(); if (d < bd && _d.normalize().dot(new THREE.Vector3(dir.x, 0, dir.z).normalize()) > .4) { bd = d; best = { kind: 'ore', o }; } }
  if (!best) return false;
  const o = best.o;
  if (fist && (o.tier > 0 || (best.kind === 'ore' && o.type !== 'pierre'))) { sfx('error'); dmgText(new THREE.Vector3(o.x, groundAt(o.x, o.z) + 2, o.z), 'Il te faut une hache !', '#ff8a7a', true); P.trauma = .2; return true; }
  if (o.tier > tier) { sfx('error'); dmgText(new THREE.Vector3(o.x, groundAt(o.x, o.z) + 2, o.z), `Il faut une hache de ${TIER_N[o.tier]}`, '#ff8a7a', true); P.trauma = .2; return true; }
  const dmg = (fist ? .55 : 1 + tier * .5) * (1 + (skill(best.kind === 'tree' ? 'bucheron' : 'minage') - 1) * .08);
  o.hp -= dmg; o.shake = 1; P.trauma = Math.max(P.trauma, .18); G.hitstop = .04;
  const y = groundAt(o.x, o.z);
  if (best.kind === 'tree') { sfx('hit'); burst(o.x, y + 1.3, o.z, 14, { color: [0x8a5a2e, 0xc89a5a, 0x5a8a3a], speed: 4, up: 4, size: .09 }); }
  else { sfx('hit'); burst(o.x, y + .6, o.z, 16, { color: [ORE[o.type].c, 0x777777], speed: 5, up: 5, size: .1, glow: ORE[o.type].em ? 1.5 : 1 }); }
  if (o.hp <= 0) best.kind === 'tree' ? fell(o) : breakOre(o);
  return true;
}
function fell(t) {
  t.state = 'falling'; t.t = 0; sfx('death');
  const away = new THREE.Vector3(t.x - P.pos.x, 0, t.z - P.pos.z).normalize(); t.fallAxis = new THREE.Vector3(away.z, 0, -away.x); t.fallQ0 = t.mesh.quaternion.clone();
  addSkill('bucheron', 10 + t.tier * 6);
}
function breakOre(o) {
  o.state = 'down'; o.t = 120; o.mesh.visible = false; sfx('bigsplash'); P.trauma = .4;
  o.mesh.updateMatrixWorld(true);
  o.mesh.traverse(m => { if (m.isMesh) { const c = m.clone(); m.getWorldPosition(c.position); c.scale.multiplyScalar(.6); addDebris(c, new THREE.Vector3(rand(-3, 3), rand(4, 7), rand(-3, 3)), new THREE.Vector3(rand(-6, 6), rand(-6, 6), rand(-6, 6)), 2); } });
  let n = 2 + Math.floor(Math.random() * 2) + (Math.random() < (skill('minage') - 1) * .05 ? 1 : 0);
  addRes(o.type, n); if (o.type !== 'pierre' && Math.random() < .5) addRes('pierre', 1);
  dmgText(new THREE.Vector3(o.x, o.y + 1.5, o.z), `+${n} ${RES[o.type].n}`, '#ffe08a', true);
  addSkill('minage', 12 + o.tier * 8);
}

// ---------- Animaux ----------
const AT = {
  cerf: { body: 0x8a5a32, hp: 40, speed: 7.5, flee: true, dmg: 0, size: 1, drops: { viande: 2, cuir: 2, os: 1 } },
  sanglier: { body: 0x4a3426, hp: 60, speed: 6, aggro: 7, dmg: 8, size: .8, drops: { viande: 3, cuir: 1, os: 1 } },
  loup: { body: 0x7a7a80, hp: 55, speed: 7, aggro: 18, dmg: 9, size: .85, drops: { fourrure: 2, os: 1, viande: 1 } },
  ours: { body: 0x5a3a22, hp: 240, speed: 5, aggro: 12, dmg: 22, size: 1.8, drops: { fourrure: 4, viande: 4, cuir: 2, os: 2 } },
};
const bxm = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c, flatShading: true, emissive: 0, emissiveIntensity: 1 })); m.position.set(x, y, z); m.castShadow = true; return m; };
class Animal {
  constructor(kind, pos) {
    const A = AT[kind]; this.kind = kind; this.A = A; this.pos = pos.clone(); this.vel = new THREE.Vector3(); this.yaw = rand(0, 6); this.t = rand(0, 5);
    this.maxHp = A.hp * (1 + G.zone * .5); this.hp = this.maxHp; this.dead = false; this.flash = 0; this.wander = 0; this.atk = 0;
    const g = new THREE.Group(); const s = A.size; const mats = [];
    const body = bxm(.55 * s, .5 * s, 1.1 * s, A.body, 0, .75 * s, 0); g.add(body);
    const head = new THREE.Group(); head.position.set(0, 1 * s, .62 * s); g.add(head);
    head.add(bxm(.34 * s, .34 * s, .4 * s, A.body, 0, 0, .1 * s)); head.add(bxm(.2 * s, .18 * s, .22 * s, kind === 'cerf' ? 0x2a1a10 : 0x2a2020, 0, -.06 * s, .38 * s));
    for (const x of [-.1, .1]) head.add(bxm(.05 * s, .05 * s, .02, 0x080808, x * s, .07 * s, .3 * s));
    if (kind === 'cerf') for (const sd of [-1, 1]) { const a = bxm(.04, .45, .04, 0xd8c8a0, sd * .14, .35, -.02); a.rotation.z = sd * .3; head.add(a); const b = bxm(.04, .2, .04, 0xd8c8a0, sd * .22, .5, .05); b.rotation.x = .6; head.add(b); }
    if (kind === 'sanglier') for (const sd of [-1, 1]) { const tk = bxm(.04, .14, .04, 0xf0e8d0, sd * .1 * s, -.1 * s, .5 * s); tk.rotation.x = -.6; head.add(tk); }
    if (kind === 'loup' || kind === 'ours') for (const sd of [-1, 1]) head.add(bxm(.08 * s, .14 * s, .06 * s, A.body, sd * .12 * s, .22 * s, 0));
    const legs = []; for (const [x, z] of [[-.18, .4], [.18, .4], [-.18, -.4], [.18, -.4]]) { const l = new THREE.Group(); l.position.set(x * s, .55 * s, z * s); l.add(bxm(.14 * s, .55 * s, .14 * s, A.body, 0, -.27 * s, 0)); g.add(l); legs.push(l); }
    const tail = bxm(.08 * s, .08 * s, .3 * s, A.body, 0, .9 * s, -.62 * s); tail.rotation.x = .5; g.add(tail);
    g.traverse(o => { if (o.isMesh) mats.push(o.material); });
    this.mesh = g; this.legs = legs; this.head = head; this.mats = mats; g.position.copy(pos); G.scene.add(g);
  }
  hitboxes() { return [{ p: this.pos.clone().setY(this.pos.y + .8 * this.A.size), r: .9 * this.A.size }]; }
  damage(d, dir, at) {
    if (this.dead) return; d = Math.round(d); this.hp -= d; this.flash = 1; this.vel.addScaledVector(dir.clone().setY(0).normalize(), 4);
    dmgText(at.clone().add(new THREE.Vector3(0, .5, 0)), '' + d, '#ffffff'); burst(at.x, at.y, at.z, 10, { color: [0xaa2222, 0x661111], speed: 3, up: 3, size: .08 });
    this.scared = 6; if (this.hp <= 0) this.die(dir);
  }
  die(dir) {
    this.dead = true; G.scene.remove(this.mesh); sfx('death');
    const mult = 1 + (skill('chasse') - 1) * .1; let txt = [];
    for (const k in this.A.drops) { const n = Math.max(1, Math.round(this.A.drops[k] * mult * rand(.8, 1.3))); addRes(k, n); txt.push(`+${n} ${RES[k].n}`); }
    dmgText(this.pos.clone().setY(this.pos.y + 1.6), txt.join('  '), '#ffe08a', true);
    this.mesh.traverse(m => { if (m.isMesh) { const c = m.clone(); m.getWorldPosition(c.position); addDebris(c, dir.clone().multiplyScalar(3).add(new THREE.Vector3(rand(-2, 2), rand(3, 6), rand(-2, 2))), new THREE.Vector3(rand(-5, 5), rand(-5, 5), rand(-5, 5)), 2.5); } });
    addSkill('chasse', 25 + this.A.hp / 4); emit('hunted', this.kind); if (this.A.aggro) emit('kill', this, 0);
  }
  update(dt) {
    if (this.dead) return; this.t += dt; const A = this.A;
    const toP = P.pos.clone().sub(this.pos).setY(0); const dP = toP.length();
    let want = new THREE.Vector3();
    if (A.flee && (dP < 12 || this.scared > 0)) want = toP.clone().normalize().multiplyScalar(-A.speed);
    else if (A.aggro && (dP < A.aggro || this.scared > 0) && !P.dead && !(G.boat && G.boat.driving)) { want = toP.clone().normalize().multiplyScalar(A.speed); if (dP < 1.6 * A.size) { want.set(0, 0, 0); this.atk += dt; if (this.atk > .8) { this.atk = 0; hurt(A.dmg * (1 + G.zone * .3) * (1 - defense()), this.pos); } } }
    else { this.wander -= dt; if (this.wander <= 0) { this.wander = rand(2, 6); this.wdir = Math.random() < .4 ? null : new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)).normalize().multiplyScalar(A.speed * .25); } if (this.wdir) want = this.wdir; }
    if (this.scared > 0) this.scared -= dt;
    this.vel.x = damp(this.vel.x, want.x, 5, dt); this.vel.z = damp(this.vel.z, want.z, 5, dt);
    const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
    if (groundAt(nx, nz) > -.3) { this.pos.x = nx; this.pos.z = nz; } else { this.vel.multiplyScalar(-.5); this.wdir = null; }
    this.pos.y = groundAt(this.pos.x, this.pos.z);
    const sp = Math.hypot(this.vel.x, this.vel.z); if (sp > .3) this.yaw = Math.atan2(this.vel.x, this.vel.z);
    this.mesh.position.copy(this.pos); this.mesh.rotation.y = damp(this.mesh.rotation.y, this.yaw, 8, dt);
    const w = Math.sin(this.t * sp * 2.2) * Math.min(1, sp / 2) * .7; this.legs.forEach((l, i) => l.rotation.x = (i % 2 ? w : -w) * (i < 2 ? 1 : -1));
    this.head.rotation.x = sp < .3 ? Math.sin(this.t * .7) * .3 + .25 : 0;
    this.flash = Math.max(0, this.flash - dt * 6); this.mats.forEach(m => m.emissive.setRGB(this.flash, this.flash * .3, this.flash * .3));
    if (dP > 140) { this.dead = true; G.scene.remove(this.mesh); }
  }
}
export const defense = () => { let d = 0; const S = G.slot; if (!S) return 0; for (const s in S.equip) { const id = S.equip[s]; if (id) d += ({ armure_cuir: .15, armure_fer: .35, armure_rune: .5, casque_os: .08, casque_fer: .15 })[id] || 0; } return Math.min(.8, d); };

// ---------- Feux de camp ----------
const fireMats = [new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: .9 }), new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: .9 })];
export function placeCampfire() {
  const S = G.slot; if (!S || !(S.owned.feu > 0)) { emit('toast', 'Fabrique un feu de camp à l\'établi (5 bois + 3 pierres)', 'warn'); sfx('error'); return; }
  const f = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)).multiplyScalar(2.2).add(P.pos); f.y = groundAt(f.x, f.z);
  if (f.y < .1) { emit('toast', 'Pas sur l\'eau !', 'warn'); return; }
  S.owned.feu--;
  const g = spawn('SM_Firepit_01'); g.position.copy(f); g.scale.setScalar(1.2); G.scene.add(g);
  const light = new THREE.PointLight(0xff8a3a, 3, 12, 1.6); light.position.set(f.x, f.y + 1.2, f.z); G.scene.add(light);
  const fire = { x: f.x, z: f.z, y: f.y, r: 6, t: 300, mesh: g, light, cook: true };
  GA.fires.push(fire); sfx('build');
  const it = { pos: new THREE.Vector3(f.x, f.y + 1, f.z), r: 3, label: () => fire.t > 0 ? `[E] Cuisiner au feu de camp (${Math.ceil(fire.t)} s)` : '', action: () => emit('panel', 'cook'), avail: () => fire.t > 0 };
  G.interactables.push(it); fire.it = it;
}
export function nearFire(p) { for (const f of GA.fires) if ((f.t === undefined || f.t > 0) && Math.hypot(p.x - f.x, p.z - f.z) < f.r) return f; return null; }

// ---------- Mise à jour ----------
let spawnT = 0;
export function updateGather(dt, night) {
  const t = G.time;
  for (const tr of GA.trees) {
    if (tr.shake > 0) { tr.shake -= dt * 3; tr.mesh.rotation.z = Math.sin(t * 50) * tr.shake * .06; }
    if (tr.state === 'falling') {
      tr.t += dt; const k = Math.min(1, tr.t / 1.4); const e = k * k * k;
      tr.mesh.quaternion.copy(tr.fallQ0).premultiply(new THREE.Quaternion().setFromAxisAngle(tr.fallAxis, e * 1.5));
      if (k >= 1 && !tr.landed) {
        tr.landed = true; P.trauma = Math.max(P.trauma, .35); sfx('land', 1); const tip = new THREE.Vector3(tr.x, 0, tr.z).add(new THREE.Vector3(tr.fallAxis.z, 0, -tr.fallAxis.x).multiplyScalar(-3)); burst(tip.x, groundAt(tip.x, tip.z) + .3, tip.z, 30, { color: [0x5a8a3a, 0x8a5a2e], speed: 5, up: 4, size: .14 });
        const n = 3 + tr.tier + (Math.random() < (skill('bucheron') - 1) * .06 ? 2 : 0);
        for (let i = 0; i < Math.min(4, n); i++) { const lg = spawn('SM_Tree_Log_02'); lg.scale.setScalar(.45); lg.position.set(tr.x + rand(-1.5, 1.5), groundAt(tr.x, tr.z) + 1, tr.z + rand(-1.5, 1.5)); addDebris(lg, new THREE.Vector3(rand(-2, 2), rand(3, 5), rand(-2, 2)), new THREE.Vector3(rand(-3, 3), rand(-3, 3), rand(-3, 3)), 1.6); }
        addRes(tr.res, n); dmgText(new THREE.Vector3(tr.x, groundAt(tr.x, tr.z) + 2, tr.z), `+${n} ${RES[tr.res].n}`, '#ffe08a', true);
      }
      if (tr.t > 2.4) { if (tr.mesh.userData.collider) tr.mesh.userData.collider.off = true; tr.state = 'down'; tr.t = 90; tr.mesh.visible = false; tr.landed = false; }
    } else if (tr.state === 'down') {
      tr.t -= dt; if (tr.t <= 0 && !tr.blocked) { tr.state = 'grow'; tr.t = 0; tr.mesh.quaternion.setFromEuler(new THREE.Euler(0, tr.ry, 0)); tr.mesh.visible = true; tr.hp = tr.max; }
    } else if (tr.state === 'grow') { tr.t += dt; const k = Math.min(1, tr.t / 2); tr.mesh.scale.setScalar(tr.base * (k < 1 ? k * (1 + Math.sin(k * Math.PI) * .2) : 1)); if (k >= 1) { tr.state = 'up'; if (tr.mesh.userData.collider) tr.mesh.userData.collider.off = false; } }
  }
  for (const o of GA.ores) {
    if (o.shake > 0) { o.shake -= dt * 4; o.mesh.position.x = o.x + Math.sin(t * 60) * o.shake * .05; }
    if (o.state === 'down') { o.t -= dt; if (o.t <= 0) { o.state = 'up'; o.hp = o.max; o.mesh.visible = true; o.mesh.scale.setScalar(.01); o.grow = 0; } }
    if (o.grow !== undefined) { o.grow += dt; o.mesh.scale.setScalar(Math.min(1, o.grow)); if (o.grow >= 1) delete o.grow; }
  }
  for (const p of GA.picks) if (!p.up) { p.t -= dt; if (p.t <= 0) { p.up = true; p.mesh.visible = true; } }
  for (const f of GA.fires) {
    if (f.t !== undefined) { f.t -= dt; if (f.light) f.light.intensity = (night ? 4 : 2) * (.85 + Math.sin(t * 13 + f.x) * .15) * Math.min(1, f.t / 10); if (f.t <= 0 && f.mesh) { G.scene.remove(f.mesh); G.scene.remove(f.light); f.mesh = null; } }
    if ((f.t === undefined || f.t > 0) && Math.random() < .5) particle({ x: f.x + rand(-.3, .3), y: (f.y ?? groundAt(f.x, f.z)) + .4, z: f.z + rand(-.3, .3), vy: rand(1.5, 3), g: -1, size: rand(.08, .16), life: rand(.5, .9), color: pick([0xff5a1a, 0xffb02a, 0xffe060]), glow: 1.8, optional: true });
  }
  GA.fires = GA.fires.filter(f => f.t === undefined || f.t > -1);
  // apparition d'animaux et d'ennemis de nuit
  if (!G.slot || G.state !== 'play' || G.zone === 5 || P.pos.x < -2000) return;
  spawnT -= dt; if (spawnT > 0) return; spawnT = 6;
  const alive = G.enemies.filter(e => !e.dead && e instanceof Animal); const nearVillage = Math.hypot(P.pos.x - PLAZA.x, P.pos.z - PLAZA.z) < 34;
  const max = night ? 3 : 4;
  if (alive.length < max && !(G.boat && G.boat.driving)) {
    const isl = islandOf(P.pos.x, P.pos.z);
    const kinds = night ? ['loup', 'loup', isl >= 3 ? 'ours' : 'loup'] : isl === 4 || isl === 3 ? ['ours', 'sanglier', 'cerf'] : ['cerf', 'cerf', 'sanglier'];
    for (let tries = 0; tries < 15; tries++) {
      const a = rand(0, 6.28), r = rand(28, 55); const x = P.pos.x + Math.cos(a) * r, z = P.pos.z + Math.sin(a) * r;
      if (terrainH(x, z) < 2 || Math.hypot(x - PLAZA.x, z - PLAZA.z) < 30) continue;
      if (nearVillage && night && Math.random() < .5) break;
      const an = new Animal(pick(kinds), new THREE.Vector3(x, groundAt(x, z), z)); G.enemies.push(an); break;
    }
  }
  // draugr la nuit loin du village
  if (night && !nearVillage && Math.random() < .35 && G.enemies.filter(e => !e.dead && e.kind === 'draugr').length < 3) {
    import('./combat.js').then(c => { for (let k = 0; k < 10; k++) { const a = rand(0, 6.28), r = rand(25, 40); const x = P.pos.x + Math.cos(a) * r, z = P.pos.z + Math.sin(a) * r; if (terrainH(x, z) < 1.5) continue; c.spawnEnemy('draugr', new THREE.Vector3(x, groundAt(x, z), z), { fromWater: false }); break; } });
  }
}
