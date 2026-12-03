// Joueur : déplacement FPS, mains en blocs, objets tenus, animations de vue
import { THREE, G, clamp, damp, lerp, rand, emit } from './core.js';
import { spawn, spawnCentered, TINTS, finishMaterial } from './assets.js';
import { makeInspect, evalInspect } from './cosmetics.js';
import { buildHook, rodParams, buildSpear, bowParams, buildWeapon, gloveExtras, centerHandle } from './proc.js';
import { particle, burst } from './fx.js';
import { RARITY } from './core.js';
import { groundAt, inBounds, AX } from './world.js';
import { SKIN_BY_ID } from './data.js';
import { slotKind } from './rpg.js';
import { speciesSpec, buildFish } from './species.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { sfx } from './audio.js';

export const P = {
  pos: new THREE.Vector3(0, 3, 38), vel: new THREE.Vector3(), yaw: Math.PI, pitch: -.05,
  onGround: false, slot: 0, hp: 100, maxHp: 100, dead: false,
  bobT: 0, landDip: 0, trauma: 0, fovKick: 0, airTime: 0, stepT: 0,
  buff: 0, buffCd: 0, spearCd: 0, hurtFlash: 0, spinAccum: 0, lastYaw: Math.PI, regenT: 0,
};
G.player = P; G.makeFood = k => makeFood(k);

// ---------- Mains & objets ----------
const vm = { root: null, armR: null, armL: null, handMat: null, sleeveMat: null, items: {}, held: null,
  swap: 0, swapTo: null, action: null, actT: 0, charge: 0, sway: new THREE.Vector2(), swayV: new THREE.Vector2(),
  recoil: 0, inspect: 0, crank: 0, swingSide: 1, drawn: 0 };
export const VM = vm;

function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }

function rbox(w, h, d, mat, x = 0, y = 0, z = 0, r = .035) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, r), mat); m.position.set(x, y, z); return m; }
// Main articulée low poly : paume + 4 doigts à 2 phalanges + pouce, qui se referment autour de la prise
// Le manche des objets passe verticalement (axe Y) au point de prise (0, 0, -0.2).
function makeArm(side) {
  const g = new THREE.Group(); const S = side; // 1 = droite, -1 = gauche
  const hand = new THREE.Group(); g.add(hand);
  const palm = rbox(.07, .19, .17, vm.handMat, .062 * S, 0, -.165, .03); hand.add(palm);
  const heel = rbox(.06, .16, .07, vm.handMat, .05 * S, -.01, -.075, .025); hand.add(heel);
  const fingers = [];
  const ys = [.068, .023, -.022, -.066], lens = [.075, .08, .076, .064];
  for (let i = 0; i < 4; i++) {
    const p1 = new THREE.Group(); p1.position.set(.062 * S, ys[i], -.245); hand.add(p1);
    const s1 = rbox(.045, .042, lens[i], vm.handMat, 0, 0, -lens[i] / 2 + .01, .016); p1.add(s1);
    const p2 = new THREE.Group(); p2.position.set(0, 0, -lens[i] + .012); p1.add(p2);
    const s2 = rbox(.042, .04, .058, vm.handMat, 0, 0, -.025, .016); p2.add(s2);
    fingers.push({ p1, p2, ph: i * .7 });
  }
  const tb = new THREE.Group(); tb.position.set(.03 * S, .07, -.11); hand.add(tb);
  const t1 = rbox(.05, .048, .08, vm.handMat, 0, 0, -.035, .018); tb.add(t1);
  const tb2 = new THREE.Group(); tb2.position.set(0, 0, -.07); tb.add(tb2);
  const t2 = rbox(.045, .044, .06, vm.handMat, 0, 0, -.025, .016); tb2.add(t2);
  if (vm.gloveSkin) hand.add(gloveExtras(vm.gloveSkin, vm.handMat, S));
  const grip = new THREE.Group(); grip.position.set(0, 0, -.2); g.add(grip);
  g.userData = { grip, fingers, tb, tb2, side: S, curl: .2, curlT: 1, squeeze: 0 };
  g.scale.setScalar(.8);
  return g;
}
// curl : 0 = main ouverte, 1 = serrée autour d'un manche, 1.25 = poing fermé vide
function poseFingers(arm, dt) {
  const u = arm.userData; const S = u.side; const t = G.time;
  u.curl = damp(u.curl, u.curlT, 16, dt);
  const c = u.curl + u.squeeze * .12;
  u.fingers.forEach((f, i) => {
    const lag = Math.min(1, Math.max(0, c - i * .04)); // les doigts se ferment en cascade
    const wob = Math.sin(t * 1.3 + f.ph) * .03;
    f.p1.rotation.y = S * (Math.min(c, 1.15) * 1.45 * (lag / Math.max(c, .001)) + wob); f.p2.rotation.y = S * (lag * 1.8 + wob * .5);
    f.p1.rotation.x = (i - 1.5) * .04 * (1 - lag);
  });
  u.tb.rotation.set(-.35 * Math.min(1, c), S * (.5 + Math.min(1, c) * .65), 0);
  u.tb2.rotation.y = S * Math.min(1, c) * .7;
}
export function makeGrappin(skin) {
  // construit le long de l'axe Y : la poignée passe dans le poing à l'origine
  const P2 = skin.proc ? rodParams(skin) : null;
  const len = P2 ? P2.len : 1.0, th = P2 ? P2.th : .012;
  const g = new THREE.Group(); const rodG = new THREE.Group(); g.add(rodG);
  const wood = P2 ? P2.rodMat : new THREE.MeshLambertMaterial({ color: 0x6b4426, flatShading: true });
  const dark = P2 ? P2.handleC : new THREE.MeshLambertMaterial({ color: 0x2a1a10, flatShading: true });
  const iron = skin.tint ? finishMaterial(skin.tint) : new THREE.MeshLambertMaterial({ color: skin.hook || 0x9aa3ad, flatShading: true });
  const rope = new THREE.MeshLambertMaterial({ color: skin.rope || 0xd8c39a, flatShading: true });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .3, 6), dark); handle.position.y = -.02; rodG.add(handle);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.042, .042, .04, 6), iron); cap.position.y = -.18; rodG.add(cap);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(th, th * 2.2, len, 6), wood); rod.position.y = .12 + len / 2; rodG.add(rod);
  const nr = P2 ? P2.rings : 3;
  for (let i = 0; i < nr; i++) { const y = .3 + (len - .1) * i / Math.max(1, nr - 1) * .9; const r = new THREE.Mesh(new THREE.TorusGeometry(.022, .007, 4, 8), iron); r.rotation.x = Math.PI / 2; r.position.set(0, y, .03); rodG.add(r); }
  const rs = P2 ? P2.reel : .065;
  const reel = new THREE.Group(); reel.position.set(0, .2, .075);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(rs, rs, P2 && P2.reelT === 1 ? .03 : .055, P2 && P2.reelT === 2 ? 6 : 8), iron); drum.rotation.z = Math.PI / 2; reel.add(drum);
  const coil = new THREE.Mesh(new THREE.CylinderGeometry(rs * .77, rs * .77, .057, 8), rope); coil.rotation.z = Math.PI / 2; reel.add(coil);
  const crank = new THREE.Group(); crank.position.x = .045; const arm = box(.014, .09, .014, iron, 0, .035, 0); crank.add(arm); const knob = box(.045, .028, .028, wood, .022, .075, 0); crank.add(knob); reel.add(crank);
  rodG.add(reel); g.userData.crank = crank;
  if (P2) {
    if (P2.beads) for (let i = 0; i < P2.beads; i++) { const b = new THREE.Mesh(new THREE.OctahedronGeometry(.02, 0), P2.M.accent); b.position.set(0, .45 + i * .14, 0); rodG.add(b); }
    if (P2.dragon) { const hd = box(.05, .05, .09, P2.M.metal, 0, .12 + len + .01, .02); rodG.add(hd); const jaw = box(.04, .015, .06, P2.M.metal, 0, .12 + len - .02, .04); rodG.add(jaw); const ey = new THREE.Mesh(new THREE.OctahedronGeometry(.012, 0), P2.M.accent); ey.position.set(.026, .12 + len + .02, .04); rodG.add(ey); }
    if (P2.feather) for (const sd of [-1, 1]) { const f = box(.006, .12, .04, P2.M.cloth, sd * .03, -.26, 0); f.rotation.z = sd * .4; rodG.add(f); }
  }
  const tipY = .12 + len;
  const hook = makeHookHead(skin); hook.position.set(0, tipY - .08, .1); hook.scale.setScalar(.7); rodG.add(hook); g.userData.hook = hook;
  const line = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .1, 3), rope); line.position.set(0, tipY - .02, .05); rodG.add(line); g.userData.line = line;
  g.userData.tipLocal = new THREE.Vector3(0, tipY, 0); g.userData.rodG = rodG; g.userData.handleR = .034;
  rodG.rotation.x = -1.2; rodG.rotation.z = .42; // la canne pointe vers l'avant, en diagonale
  return g;
}
export function makeHookHead(skin) {
  if (skin.proc) return buildHook(skin);
  const g = new THREE.Group();
  const iron = skin.tint ? finishMaterial(skin.tint) : new THREE.MeshLambertMaterial({ color: skin.hook, flatShading: true, emissive: skin.glow ? skin.hook : 0, emissiveIntensity: skin.glow ? .7 : 0 });
  const shaft = box(.025, .14, .025, iron, 0, .03, 0); g.add(shaft);
  const eye = new THREE.Mesh(new THREE.TorusGeometry(.025, .008, 4, 6), iron); eye.position.y = .11; g.add(eye);
  const np = skin.prongs || 3;
  for (let i = 0; i < np; i++) {
    const a = i / np * Math.PI * 2; const prong = new THREE.Group(); prong.rotation.y = a;
    const p1 = box(.018, .018, .08, iron, 0, -.03, .04); p1.rotation.x = .6; prong.add(p1);
    const p2 = box(.016, .06, .016, iron, 0, .0, .085); p2.rotation.x = -.3; prong.add(p2);
    g.add(prong);
  }
  return g;
}
// tous les objets sont construits avec la prise à l'origine (dans le poing)
function gripped(model, opts, length, gripFrac) {
  const m = spawnCentered(model, { ...opts, shadow: false }); const sz = m.userData.size;
  const k = length / Math.max(sz.y, .01); m.scale.setScalar(k);
  m.position.y = (.5 - gripFrac) * length; // place le point de prise à l'origine
  const w = new THREE.Group(); w.add(m); w.userData.handleR = centerHandle(w, m, 0, .045); return w;
}
// Arc procédural : branches articulées et vraie corde qui suit la main droite
export function makeBow(skin) {
  const BP = bowParams(skin);
  const len = BP.len, curve = BP.curve, recurve = BP.recurve, tk = BP.thick;
  const wood = skin.tint ? finishMaterial(skin.tint) : new THREE.MeshLambertMaterial({ color: BP.woodC, flatShading: true });
  const wrap = new THREE.MeshLambertMaterial({ color: BP.wrapC, flatShading: true });
  const strM = new THREE.MeshBasicMaterial({ color: 0xf2ead8 });
  const g = new THREE.Group(); const bow = new THREE.Group(); g.add(bow);
  bow.add(box(.045, .16, .05, wrap)); 
  const limbs = [];
  for (const side of [1, -1]) {
    let parent = new THREE.Group(); parent.position.y = .07 * side; bow.add(parent);
    const segs = []; const N = 5, L = (len / 2 - .07) / N;
    for (let i = 0; i < N; i++) {
      const w = (.042 - i * .005) * tk; const m = box(w, L + .006, (.028 - i * .002) * tk, wood, 0, side * L / 2, 0); parent.add(m);
      const next = new THREE.Group(); next.position.y = side * L; parent.add(next); segs.push(parent); parent = next;
    }
    limbs.push({ side, segs, tip: parent });
    if (BP.horns) { const h = new THREE.Mesh(new THREE.ConeGeometry(.02, .09, 4), new THREE.MeshLambertMaterial({ color: 0xe8e0c8, flatShading: true })); h.position.y = side * .04; if (side < 0) h.rotation.z = Math.PI; parent.add(h); }
    if (BP.spikes) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.012, .07, 3), wood); sp.position.set(0, 0, -.03); sp.rotation.x = -Math.PI / 2; parent.add(sp); }
    if (BP.feathers) { const f = box(.006, .1, .05, wrap, 0, -side * .06, .02); f.rotation.x = .4; parent.add(f); }
  }
  for (let i = 0; i < BP.gems; i++) { const gm = new THREE.Mesh(new THREE.OctahedronGeometry(.018, 0), skin.tint ? finishMaterial(skin.tint) : wood); gm.position.set(0, (i - (BP.gems - 1) / 2) * .045, -.032); bow.add(gm); }
  const strA = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, 1, 4), strM), strB = strA.clone(); bow.add(strA, strB);
  const arrow = spawnCentered('WP_Arrow_01', { shadow: false }); arrow.scale.setScalar(.9); arrow.rotation.x = -Math.PI / 2; bow.add(arrow);
  g.userData = { bow, limbs, strA, strB, arrow, curve, recurve, nock: new THREE.Vector3() };
  g.rotation.set(0, 0, .1);
  return g;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
function placeString(m, a, b) { m.position.copy(a).add(b).multiplyScalar(.5); _n.subVectors(b, a); m.scale.set(1, _n.length(), 1); m.quaternion.setFromUnitVectors(_up, _n.normalize()); }
function updateBow(it, c, nockWorld) {
  const u = it.userData; if (!u.limbs) return;
  for (const l of u.limbs) l.segs.forEach((sg, i) => { sg.rotation.x = l.side * ((u.curve + c * .3) / l.segs.length * (i === 0 ? .5 : 1) - (i === l.segs.length - 1 ? u.recurve * (1 - c * .5) : 0)); });
  u.bow.updateMatrixWorld(true);
  const tA = u.limbs[0].tip.getWorldPosition(_a); u.bow.worldToLocal(tA); const tB = u.limbs[1].tip.getWorldPosition(_b); u.bow.worldToLocal(tB);
  if (nockWorld) { u.nock.copy(nockWorld); u.bow.worldToLocal(u.nock); u.nock.y = 0; u.nock.x = 0; u.nock.z = Math.max(u.nock.z, (tA.z + tB.z) / 2); }
  else u.nock.set(0, 0, (tA.z + tB.z) / 2);
  placeString(u.strA, tA, u.nock); placeString(u.strB, tB, u.nock);
  u.arrow.position.set(.012, 0, u.nock.z - .26);
}
function makeHeld(id) {
  const eq = G.profile.equipped;
  if (id === 'grappin') return makeGrappin(SKIN_BY_ID[eq.grappin]);
  if (id === 'arme') { const s = SKIN_BY_ID[eq.arme]; const w = buildWeapon(s, .8, .12); w.rotation.set(-.5, .2, -.25); return w; }
  if (id === 'arc') return makeBow(SKIN_BY_ID[eq.arc] || SKIN_BY_ID.b_base);
  if (id === 'lance') { const s = SKIN_BY_ID[eq.lance] || SKIN_BY_ID['l_WP_Spear_01_brut']; const w = s.proc ? (() => { const o = new THREE.Group(); const sp = buildSpear(s); o.add(sp); o.userData.handleR = sp.userData.handleR; return o; })() : gripped(s.model, { tint: s.tint }, 1.7, .42); w.rotation.set(-1.35, 0, 0); return w; }
  if (id === 'hydromel' && vm.foodKey && vm.foodKey !== 'hydromel') return makeFood(vm.foodKey);
  if (id === 'hydromel') { const m = spawnCentered('SM_Horn_01', { shadow: false }); m.scale.setScalar(1.15); m.rotation.set(0, Math.PI / 2, .35); m.position.set(0, .04, -.02); const w = new THREE.Group(); w.add(m); w.rotation.set(-1.1, .4, 0); return w; }
  return new THREE.Group(); // poings
}

// Nourriture tenue en main : un petit modèle low poly par plat
function makeFood(k) {
  const w = new THREE.Group(); const L = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  const add = (geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, L(c)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); w.add(m); return m; };
  if (k === 'poisson_cru' || k === 'poisson_grille' || k === 'saumon_fume') {
    const f = buildFish(speciesSpec(0, k === 'saumon_fume' ? 2 : 0, k === 'poisson_cru' ? 3 : 11)); f.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(f); const sz = b.getSize(new THREE.Vector3()); f.scale.multiplyScalar(.34 / Math.max(sz.x, sz.z, .01));
    if (k !== 'poisson_cru') f.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.set(k === 'saumon_fume' ? 0xffa070 : 0xa8703a); } });
    f.rotation.set(.15, .35, 0); f.position.set(-.04, .05, -.02); w.add(f);
    
  } else if (k === 'baie') { for (let i = 0; i < 7; i++) add(new THREE.IcosahedronGeometry(.032, 0), [0x4a3aa8, 0x6a2a9a, 0x3a5ac8][i % 3], rand(-.04, .04), .03 + rand(0, .05), rand(-.04, .04)); add(new THREE.BoxGeometry(.12, .012, .1), 0x4a8a3a, 0, 0, 0); }
  else if (k === 'champi') { add(new THREE.CylinderGeometry(.022, .03, .12, 6), 0xf0e8d0, 0, .04, 0); add(new THREE.ConeGeometry(.08, .07, 7), 0xc8302a, 0, .12, 0); }
  else if (k === 'viande') { add(new THREE.DodecahedronGeometry(.07, 0), 0xc83a3a, 0, .08, 0).scale.set(1, 1.3, 1); add(new THREE.CylinderGeometry(.015, .015, .1, 5), 0xf0e8d8, 0, -.02, 0); }
  else if (k === 'brochette') { add(new THREE.CylinderGeometry(.008, .008, .4, 4), 0x8a6a3a, 0, .1, 0); for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(.06, .05, .06), i % 2 ? 0x7a3a1a : 0x9a5a2a, 0, .05 + i * .065, 0, 0, i * .7, 0); }
  else if (k === 'ragout' || k === 'soupe_abysses') { add(new THREE.CylinderGeometry(.09, .06, .07, 9, 1, true), 0x6a4a2a, 0, .04, 0).material.side = THREE.DoubleSide; add(new THREE.CylinderGeometry(.06, .06, .01, 9), 0x6a4a2a, 0, .005, 0); add(new THREE.CylinderGeometry(.085, .085, .01, 9), k === 'ragout' ? 0xb06a2a : 0x2ac8c0, 0, .06, 0); }
  else if (k === 'tourte') { add(new THREE.CylinderGeometry(.1, .085, .05, 10), 0xd8a050, 0, .02, 0); add(new THREE.CylinderGeometry(.09, .1, .02, 10), 0xe8b868, 0, .055, 0); for (let i = 0; i < 4; i++) add(new THREE.IcosahedronGeometry(.018, 0), 0x6a2a9a, Math.cos(i * 1.6) * .04, .07, Math.sin(i * 1.6) * .04); }
  else add(new THREE.BoxGeometry(.08, .08, .08), 0xcccccc);
  w.rotation.set(-.25, .2, 0); w.position.set(0, .02, 0); w.userData.handleR = .05; return w;
}

// ---------- Inspection ----------
export function startInspect() {
  if (!vm.root || vm.action || vm.swap > 0 || (G.hook && G.hook.busy())) return;
  if (vm.insp) { stopInspect(); return; }
  const eq = G.profile.equipped; const slot = { grappin: 'grappin', arme: 'arme', arc: 'arc', lance: 'lance', poings: 'gants', hydromel: null }[vm.held];
  const skin = slot ? SKIN_BY_ID[eq[slot]] : { id: 'food_' + vm.foodKey, r: 0, seed: 7, name: 'Nourriture' };
  if (!skin) return;
  vm.insp = { an: makeInspect(skin), t: 0, skin, left: vm.held === 'arc' }; emit('inspect', skin);
  if (skin.r >= 4) { sfx(skin.r >= 5 ? 'legend' : 'rare'); }
}
export function stopInspect() {
  if (!vm.insp) return; const it = vm.items[vm.held];
  if (it && it.userData.basePos) { it.position.copy(it.userData.basePos); it.rotation.copy(it.userData.baseRot); }
  vm.insp = null; emit('inspect', null);
}
const _w = new THREE.Vector3();
function itemWorld(it) { it.getWorldPosition(_w); G.camera.updateMatrixWorld(); return G.camera.localToWorld(_w); }

export function buildViewmodel() {
  if (vm.root) G.vmScene.remove(vm.root);
  const sk = SKIN_BY_ID[G.profile.equipped.gants]; vm.gloveSkin = sk;
  vm.handMat = new THREE.MeshLambertMaterial({ color: sk.color, flatShading: true, emissive: sk.emissive || 0, emissiveIntensity: sk.emissive ? .5 : 0 });
  vm.sleeveMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(sk.color).multiplyScalar(.88), flatShading: true, emissive: sk.emissive || 0, emissiveIntensity: sk.emissive ? .4 : 0 });
  vm.root = new THREE.Group(); vm.root.position.set(.0, .15, -.1); G.vmScene.add(vm.root);
  vm.armR = makeArm(1); vm.armL = makeArm(-1); vm.root.add(vm.armR, vm.armL);
  vm.items = {};
  vm.foodKey = slotKind(P.slot).food || null;
  for (const id of ['grappin', 'arme', 'arc', 'lance', 'hydromel', 'poings']) { const h = { id }; const it = makeHeld(h.id); it.visible = false; vm.armR.userData.grip.add(it); vm.items[h.id] = it; it.userData.basePos = it.position.clone(); it.userData.baseRot = it.rotation.clone(); }
  // l'arc se tient de la main gauche
  vm.armR.userData.grip.remove(vm.items.arc); vm.armL.userData.grip.add(vm.items.arc);
  setHeld(P.slot, true);
}
export function rebuildHeld(id) {
  const old = vm.items[id]; const parent = old.parent; parent.remove(old);
  stopInspect(); const it = makeHeld(id); parent.add(it); vm.items[id] = it; it.visible = vm.held === id;
  it.userData.basePos = it.position.clone(); it.userData.baseRot = it.rotation.clone();
  if (it.visible) setTimeout(startInspect, 50);
}
function setHeld(i, instant) {
  for (const k in vm.items) vm.items[k].visible = false;
  const sk = slotKind(i);
  if (sk.kind === 'hydromel' && sk.food !== vm.foodKey) { vm.foodKey = sk.food; const old = vm.items.hydromel; const parent = old.parent; parent.remove(old); const nw = makeHeld('hydromel'); parent.add(nw); vm.items.hydromel = nw; nw.userData.basePos = nw.position.clone(); nw.userData.baseRot = nw.rotation.clone(); }
  const it = vm.items[sk.kind]; if (it) it.visible = true; vm.held = sk.kind;
  if (vm.held === 'lance' && P.spearCd > 0) it.visible = false;
  if (!instant) { vm.swap = 1; }
}
export function showHeld() { setHeld(P.slot, true); }
export function selectSlot(i) {
  if (vm.action === 'drink') return;
  if (i === P.slot) { if (i >= 0) { i = -1; } else return; } // re-appuyer sur la touche range l'objet
  stopInspect();
  if (G.hook && ['flying', 'fishing', 'bite', 'reel'].includes(G.hook.state)) G.hook.cancel();
  P.slot = i; vm.action = null; vm.charge = 0; vm.swapTo = i; vm.swap = 1; sfx('equip'); emit('slot', i);
}

// ---------- Mise à jour ----------
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), wish = new THREE.Vector3();
export function updatePlayer(dt) {
  const inp = G.input, k = inp.keys, S = G.settings, KB = S.keys;
  if (G.boat && G.boat.driving) { updateViewmodel(dt, 0, false); return; }
  const canMove = G.state === 'play' && !P.dead;
  // regard
  if (canMove) {
    const sens = .0022 * S.sens;
    P.yaw -= inp.mouse.dx * sens; P.pitch -= inp.mouse.dy * sens * (S.invertY ? -1 : 1);
    P.pitch = clamp(P.pitch, -1.5, 1.5);
    vm.swayV.x += -inp.mouse.dx * .00025; vm.swayV.y += inp.mouse.dy * .00025;
  }
  // spin detection (trick 360)
  let dy = P.yaw - P.lastYaw; P.lastYaw = P.yaw; P.spinAccum += dy; P.spinAccum *= Math.pow(.25, dt);
  // déplacement
  fwd.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); right.set(-fwd.z, 0, fwd.x);
  wish.set(0, 0, 0);
  if (canMove) {
    if (k[KB.avancer]) wish.add(fwd); if (k[KB.reculer]) wish.sub(fwd);
    if (k[KB.droite]) wish.add(right); if (k[KB.gauche]) wish.sub(right);
  }
  const sv = G.slot && G.slot.surv; const tired = sv && sv.stam < 4;
  const sprint = canMove && k[KB.sprint] && wish.lengthSq() > 0 && !tired && (P.crouch || 0) < .5; P.sprinting = sprint; P.moving = wish.lengthSq() > 0;
  P.crouch = damp(P.crouch || 0, canMove && k[KB.accroupir] ? 1 : 0, 10, dt);
  let speed = (sprint && P.crouch < .5 ? 8.6 : 5.4) * (P.buff > 0 ? 1.3 : 1) * (1 - P.crouch * .5);
  if (G.hook && G.hook.reeling()) speed *= .45;
  if (sv && sv.hunger < 15) speed *= .85; if (G.slot && G.slot.buffs && G.slot.buffs.hydromel > 0) speed *= 1.3;
  if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed);
  const acc = P.onGround ? 14 : 4;
  P.vel.x = damp(P.vel.x, wish.x, acc, dt); P.vel.z = damp(P.vel.z, wish.z, acc, dt);
  if (canMove && k[KB.sauter] && P.onGround && (!sv || sv.stam > 5)) { if (sv) sv.stam -= 6; P.vel.y = 7.2; P.onGround = false; sfx('jump'); k[KB.sauter] = false; P.jumpedAt = G.time; }
  P.vel.y -= 21 * dt;
  // déplacement + collisions
  const ox = P.pos.x, oz = P.pos.z;
  const nx = P.pos.x + P.vel.x * dt, nz = P.pos.z + P.vel.z * dt;
  const deep = (x, z) => groundAt(x, z) < (x > 2000 ? -4 : -.04) || !inBounds(x, z); // on ne marche pas dans l'eau ; dans les abysses, seul le gouffre bloque
  if (!deep(nx, P.pos.z)) P.pos.x = nx; else P.vel.x = 0;
  if (!deep(P.pos.x, nz)) P.pos.z = nz; else P.vel.z = 0;
  P.pos.y += P.vel.y * dt;
  for (let pass = 0; pass < 2; pass++) for (const c of G.colliders) {
    if (c.off) continue; if (c.base === undefined) c.base = groundAt(c.x, c.z);
    if (P.pos.y > c.base + (c.y ?? 4)) continue;
    const dx = P.pos.x - c.x, dz = P.pos.z - c.z;
    if (c.box) {
      const co = Math.cos(c.rot), sn = Math.sin(c.rot);
      let lx = dx * co - dz * sn, lz = dx * sn + dz * co; const ex = c.hw + .35, ez = c.hd + .35;
      if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
        if (ex - Math.abs(lx) < ez - Math.abs(lz)) lx = Math.sign(lx || 1) * ex; else lz = Math.sign(lz || 1) * ez;
        P.pos.x = c.x + lx * co + lz * sn; P.pos.z = c.z - lx * sn + lz * co;
      }
      continue;
    }
    const d2 = dx * dx + dz * dz, rr = c.r + .35;
    if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2); P.pos.x = c.x + dx / d * rr; P.pos.z = c.z + dz / d * rr; }
  }
  if (deep(P.pos.x, P.pos.z)) { P.pos.x = ox; P.pos.z = oz; } // une collision ne doit jamais pousser dans l'eau profonde
  const gh = groundAt(P.pos.x, P.pos.z);
  // tombé à l'eau (bord du drakkar, chute…) : retour au point de départ
  if (P.pos.x < 2000 && P.pos.x > -2000 && gh < -.3 && P.pos.y < -.25 && G.state === 'play') { const sp = G.slot && G.slot.spawn; if (sp) P.pos.set(sp.x, groundAt(sp.x, sp.z) + .2, sp.z); else { P.pos.set(0, groundAt(0, 36) + .2, 36); P.yaw = Math.PI; } P.vel.set(0, 0, 0); emit('toast', 'Les vikings ne nagent pas dans l\'eau glacée : retour au village', 'warn'); emit('flash'); return; }
  if (P.pos.y <= gh) {
    if (!P.onGround && P.airTime > .25) { P.landDip = Math.min(.25, -P.vel.y * .018); sfx('land', Math.min(1, -P.vel.y / 12)); }
    P.pos.y = gh; P.vel.y = 0; P.onGround = true; P.airTime = 0;
  } else { if (P.pos.y - gh > .08) P.onGround = false; P.airTime += dt; }
  // pas
  const hs = Math.hypot(P.vel.x, P.vel.z);
  if (P.onGround && hs > 1) { P.bobT += dt * hs * 1.25; P.stepT += dt * hs; if (P.stepT > 2.3) { P.stepT = 0; sfx('step'); } }
  else P.bobT = damp(P.bobT, Math.round(P.bobT / Math.PI) * Math.PI, 6, dt);
  // caméra
  P.landDip = damp(P.landDip, 0, 7, dt);
  const bob = S.headBob ? Math.sin(P.bobT * 2) * .045 * Math.min(1, hs / 5) : 0;
  const cam = G.camera;
  cam.position.set(P.pos.x, P.pos.y + 1.65 - (P.crouch || 0) * .65 + bob - P.landDip, P.pos.z);
  P.trauma = Math.max(0, P.trauma - dt * 1.6);
  const sh = P.trauma * P.trauma * S.camShake;
  cam.rotation.set(0, 0, 0, 'YXZ');
  cam.rotation.y = P.yaw + (Math.random() - .5) * sh * .08; cam.rotation.x = P.pitch + (Math.random() - .5) * sh * .08; cam.rotation.z = (Math.random() - .5) * sh * .05 + (S.headBob ? Math.sin(P.bobT) * .006 * Math.min(1, hs / 5) : 0);
  const targetFov = S.fov + (sprint ? 6 : 0) + P.fovKick;
  P.fovKick = damp(P.fovKick, 0, 4, G.rdt);
  if (Math.abs(cam.fov - targetFov) > .01) { cam.fov = damp(cam.fov, targetFov, 8, G.rdt); cam.updateProjectionMatrix(); }
  // timers
  if (P.buff > 0) P.buff -= dt; if (P.buffCd > 0) P.buffCd -= dt;
  if (P.spearCd > 0) { P.spearCd -= dt; if (P.spearCd <= 0 && vm.held === 'lance') { vm.items.lance.visible = true; vm.swap = .6; } }
  P.hurtFlash = Math.max(0, P.hurtFlash - dt * 2);
  if (!P.dead && P.hp < P.maxHp) { P.regenT += dt; const fed = !sv || (sv.hunger > 30 && sv.warmth > 30); if (P.regenT > 4 && fed) P.hp = Math.min(P.maxHp, P.hp + dt * 6); }
  updateViewmodel(dt, hs, sprint);
}

export function hurt(dmg, from) {
  if (P.dead || G.state !== 'play') return;
  dmg *= 1 - (G.defenseFn ? G.defenseFn() : 0);
  P.hp -= dmg; P.regenT = 0; P.trauma = Math.min(1, P.trauma + .5); P.hurtFlash = 1; sfx('hurt');
  if (from) { const d = P.pos.clone().sub(from).setY(0).normalize(); P.vel.addScaledVector(d, 6); P.vel.y = 3; }
  if (P.hp <= 0) { P.hp = 0; P.dead = true; emit('death'); }
}
export function respawn() { P.dead = false; P.hp = P.maxHp; P.vel.set(0, 0, 0); P.pitch = -.05;
  if (G.zone === 5) { P.pos.set(AX, groundAt(AX, 28) + .2, 28); P.yaw = 0; } // les Abysses ont leur propre point d'arrivée
  else { P.pos.set(0, groundAt(0, 36) + .1, 36); P.yaw = Math.PI; } }

// ---------- Animations de la vue ----------
const tmp = new THREE.Vector3();
function updateViewmodel(dt, hs, sprint) {
  if (!vm.root) return;
  const t = G.time;
  vm.swayV.multiplyScalar(Math.pow(.0008, dt)); vm.sway.add(vm.swayV.clone().multiplyScalar(dt * 60)); vm.sway.multiplyScalar(Math.pow(.002, dt));
  vm.sway.x = clamp(vm.sway.x, -.12, .12); vm.sway.y = clamp(vm.sway.y, -.1, .1);
  // swap anim
  if (vm.swap > 0) { const prev = vm.swap; vm.swap = Math.max(0, vm.swap - dt * 4.5); if (prev > .5 && vm.swap <= .5 && vm.swapTo !== null) { setHeld(vm.swapTo, true); vm.swapTo = null; } }
  if (vm.swap <= 0 && !vm.action && !vm.insp && G.slot) { const sk = slotKind(P.slot); if (sk.kind !== vm.held || (sk.kind === 'hydromel' && sk.food !== vm.foodKey)) { vm.swapTo = P.slot; vm.swap = 1; } }
  const swapK = vm.swap > .5 ? (1 - vm.swap) * 2 : vm.swap * 2; // 0 → 1 → 0
  const bobAmp = Math.min(1, hs / 5) * (sprint ? 1.6 : 1);
  const bx = Math.sin(P.bobT) * .018 * bobAmp, by = Math.abs(Math.cos(P.bobT)) * .02 * bobAmp;
  const breathe = Math.sin(t * 1.6) * .006;
  const R = vm.armR, L = vm.armL, held = vm.held; G.vmHeld = held; G.vmAction = vm.action || '';
  // positions de base par objet
  let rp = [.27, -.32, -.5], rr = [0, 0, 0], lp = [-.3, -.3, -.55], lr = [.35, .3, -1.35], lVis = true;
  const c = vm.charge;
  if (held === 'grappin') {
    rp = [.24, -.34, -.5]; rr = [.12, .05, 0];
    if (vm.action === 'charge') { rp = [.3 + c * .06, -.3 + c * .05, -.48 + c * .1]; rr = [.12 + c * .75, .05 - c * .35, -c * .25]; rp[0] += (Math.random() - .5) * c * c * .012; rp[1] += (Math.random() - .5) * c * c * .012; }
    if (vm.action === 'throw') { const k = vm.actT; const e = k < .25 ? k / .25 : 1 - (k - .25) / .55; rp = [.3, -.28 - e * .1, -.42 - e * .25]; rr = [1.2 - Math.min(1, k / .2) * 1.7 + Math.max(0, (k - .25)) * .5, 0, 0]; }
    if (G.hook && G.hook.state === 'fishing') { rr = [.35 + Math.sin(t * 2) * .02, 0, 0]; rp = [.24, -.32, -.5]; }
    if (G.hook && G.hook.reeling()) { lVis = true; vm.crank += dt * (G.input.mouse.l ? 22 : 3); lp = [-.02 + Math.cos(vm.crank) * .05, -.43 + Math.sin(vm.crank) * .05, -.42]; lr = [.2, -.6, 0]; rr = [.45 + G.hook.tension * .3 + Math.sin(t * 30) * G.hook.tension * .02, (G.hook.pullDir || 0) * .2, (G.hook.pullDir || 0) * -.2]; }
    const it = vm.items.grappin; if (it) { it.userData.crank.rotation.x = -vm.crank; it.userData.hook.visible = !(G.hook && G.hook.busy()); it.userData.line.visible = it.userData.hook.visible; it.userData.hook.rotation.z = Math.sin(t * 2) * .25; it.userData.hook.rotation.x = Math.cos(t * 1.6) * .2; }
  } else if (held === 'arme') {
    rp = [.28, -.38, -.5]; rr = [.15, 0, 0];
    if (vm.action === 'swing') {
      const k = vm.actT / .42; const s = vm.swingSide;
      const wind = k < .2 ? k / .2 : 0, strike = k >= .2 && k < .45 ? (k - .2) / .25 : k >= .45 ? 1 : 0, back = k > .55 ? (k - .55) / .45 : 0;
      const e = strike * (1 - back);
      rp = [.28 + s * (.18 * wind - .5 * e), -.38 + .2 * wind - .18 * e, -.5 - .05 * wind - .2 * e];
      rr = [.15 + wind * .9 - e * 1.6, s * (wind * .6 - e * 1.1), s * (-wind * .9 + e * 1.4)];
    }
  } else if (held === 'arc') {
    lVis = true; lp = [-.17, -.27, -.6]; lr = [0, .1, .1]; rp = [.26, -.34, -.55]; rr = [.35, -.3, 1.3];
    if (vm.action === 'draw') { lp = [-.08, -.2, -.66]; lr = [0, .05, .06]; rp = [-.02, -.21, -.56 + c * .3]; rr = [.1, -.2, 1.45]; }
  } else if (held === 'poings') {
    rp = [.24, -.3, -.52]; rr = [.35, -.3, 1.35]; lp = [-.26, -.31, -.54];
    if (vm.action === 'punch') { const k = vm.actT / .32; const e = k < .35 ? k / .35 : 1 - (k - .35) / .65; if (vm.punchSide > 0) { rp = [.1, -.2, -.52 - e * .38]; rr = [.2, -.1, 1.35]; } else { lp = [-.1, -.21, -.54 - e * .38]; } }
  } else if (held === 'lance') {
    rp = [.3, -.36, -.45]; rr = [.05, 0, 0];
    if (vm.action === 'aim') { rp = [.36, -.08 + c * .04, -.05 + c * .2]; rr = [-.25 - c * .1, -.1, -.1]; }
    if (vm.action === 'throwspear') { const k = vm.actT; rp = [.32, -.15 - k, -.6 - k * .3]; rr = [.6, 0, 0]; }
  } else if (held === 'hydromel') {
    rp = [.27, -.37, -.5]; rr = [.2, -.2, 0];
    if (vm.action === 'drink') { const k = vm.actT / 1.6; const e = k < .25 ? k / .25 : k > .8 ? (1 - k) / .2 : 1; rp = [.3 - .28 * e, -.35 + .25 * e, -.42 + .2 * e]; rr = [.2 + e * .9, -.2 - .3 * e, -e * .9]; }
  }
  if (vm.inspect > 0) { vm.inspect -= dt; const k = 1 - vm.inspect / 1.2; const e = Math.sin(Math.min(1, k) * Math.PI); rp = [rp[0] - .14 * e, rp[1] + .1 * e, rp[2] + .05 * e]; rr = [rr[0] + .3 * e, rr[1] - e * 1.2 + Math.sin(k * Math.PI * 2) * .6 * e, rr[2] + e * .5]; }
  if (G.boat && G.boat.driving) {
    for (const k2 in vm.items) vm.items[k2].visible = false;
    const st = G.boat.yawRate * .25; rp = [.13 - st, -.38, -.52]; lp = [-.13 - st, -.38, -.52]; rr = [.3, -.2, 1.35]; lr = [.3, .2, -1.35];
  }
  // ---- inspection animée ----
  let insO = null;
  if (vm.insp) {
    const I = vm.insp; I.t += G.rdt;
    if (I.t >= I.an.dur || vm.action || G.input.mouse.lPressed) stopInspect();
    else {
      insO = evalInspect(I.an, I.t);
      const tgt = I.left ? [lp, lr] : [rp, rr]; const sx2 = I.left ? -1 : 1;
      tgt[0][0] += insO.arm[0] * sx2; tgt[0][1] += insO.arm[1]; tgt[0][2] += insO.arm[2];
      tgt[1][0] += insO.armR[0]; tgt[1][1] += insO.armR[1] * sx2; tgt[1][2] += insO.armR[2] * sx2;
      if (held === 'poings') { lp[0] -= insO.arm[0]; lp[1] += insO.arm[1]; lp[2] += insO.arm[2]; lr[0] += insO.armR[0]; lr[1] -= insO.armR[1]; lr[2] -= insO.armR[2] * .5; }
      if (insO.left && !I.left) { lp = [-.08, -.22, -.55]; lr = [.2, .4, -.3]; }
      const it = vm.items[held];
      if (it && it.userData.basePos) { const o = insO.item; it.position.set(it.userData.basePos.x + o[0] / .8, it.userData.basePos.y + o[1] / .8, it.userData.basePos.z + o[2] / .8); it.rotation.set(it.userData.baseRot.x + o[3], it.userData.baseRot.y + o[4], it.userData.baseRot.z + o[5]); }
      // effets selon la rareté
      const col = RARITY[I.an.r].color; const lvl = I.an.r;
      if (lvl >= 2 && insO.trail && it) { const w = itemWorld(it); if (Math.random() < .3 + lvl * .12) particle({ x: w.x, y: w.y, z: w.z, size: .025 + lvl * .006, life: .45, color: col, g: 0, glow: 2, drag: 2 }); }
      if (insO.aura || lvl >= 4) { const h = (I.left ? L : R); const w = itemWorld(held === 'poings' ? h : (it || h)); if (Math.random() < .25 + lvl * .05) particle({ x: w.x + rand(-.15, .15), y: w.y + rand(-.15, .15), z: w.z + rand(-.15, .15), vy: .6, size: .02, life: .8, color: lvl >= 5 ? new THREE.Color().setHSL(Math.random(), 1, .6).getHex() : col, g: 0, glow: 2.2 }); }
      if (insO.impact && !I.imp) { I.imp = true; P.trauma = Math.max(P.trauma, .5); const w = itemWorld(it || R); burst(w.x, w.y, w.z, 30, { color: [col, 0xffffff], speed: 3, up: 2, size: .04, g: 2, glow: 2 }); sfx('hit'); }
      if (!insO.impact) I.imp = false;
      if (insO.catchShake) { vm.recoil = Math.max(vm.recoil, .3); }
    }
  }
  const swapOff = swapK * .5;
  const sx = vm.sway.x, sy = vm.sway.y;
  const kk = 18;
  R.position.x = damp(R.position.x, rp[0] + bx + sx, kk, dt); R.position.y = damp(R.position.y, rp[1] + by + breathe - swapOff + sy - vm.recoil * .05, kk, dt); R.position.z = damp(R.position.z, rp[2] + vm.recoil * .08, kk, dt);
  R.rotation.x = damp(R.rotation.x, rr[0] - swapOff * 1.2 + sy * 2, kk, dt); R.rotation.y = damp(R.rotation.y, rr[1] + sx * 2, kk, dt); R.rotation.z = damp(R.rotation.z, rr[2] + sx, kk, dt);
  L.visible = lVis || L.position.y > -.75;
  const ly = lVis ? lp[1] - by * .8 + breathe * 1.3 - swapOff * .4 + sy : -.95;
  L.position.x = damp(L.position.x, lp[0] - bx + sx, kk, dt); L.position.y = damp(L.position.y, ly, 14, dt); L.position.z = damp(L.position.z, lp[2], kk, dt);
  L.rotation.x = damp(L.rotation.x, lr[0], kk, dt); L.rotation.y = damp(L.rotation.y, lr[1], kk, dt); L.rotation.z = damp(L.rotation.z, lr[2], kk, dt);
  vm.recoil = damp(vm.recoil, 0, 10, dt);
  // doigts : la main s'ouvre pendant le changement d'objet puis se referme sur la prise
  const ru = R.userData, lu = L.userData;
  const hR = (vm.items[held] && vm.items[held].userData.handleR) || .034;
  const gripCurl = clamp(1.12 - (hR - .02) * 4, .82, 1.18); // manche fin = doigts plus serrés
  ru.curlT = vm.swap > .15 ? .05 : (held === 'arc' ? (vm.action === 'draw' ? .85 : 1.1) : held === 'poings' ? 1.2 : held === 'hydromel' ? .95 : gripCurl + Math.sin(t * .9) * .015);
  if (insO) { if (insO.open) { if (vm.insp.left) lu.openT = .1; else ru.curlT = .1; } if (held === 'poings') { const w = Math.sin(vm.insp.t * 5); ru.curlT = .6 + w * .6; } }
  ru.squeeze = (vm.action === 'swing' || vm.action === 'charge' || vm.action === 'aim' || (G.hook && G.hook.reeling() && G.input.mouse.l)) ? 1 : 0;
  lu.curlT = held === 'arc' ? 1 : (G.hook && G.hook.reeling()) ? 1 : vm.action === 'drink' ? 1 : 1.2;
  if (lu.openT) { lu.curlT = lu.openT; lu.openT = 0; }
  if (insO && held === 'poings') { lu.curlT = .6 - Math.sin(vm.insp.t * 5) * .6; }
  poseFingers(R, dt); poseFingers(L, dt);
  // corde de l'arc tirée par la main droite
  if (held === 'arc' && vm.items.arc) {
    const drawing = vm.action === 'draw';
    vm.root.updateMatrixWorld(true);
    updateBow(vm.items.arc, drawing ? c : 0, drawing ? R.userData.grip.getWorldPosition(new THREE.Vector3()) : null);
    vm.items.arc.userData.arrow.visible = drawing || !vm.action;
  }
}

// Position monde du bout de la canne
export function rodTipWorld(out = new THREE.Vector3()) {
  const it = vm.items.grappin; if (!it || !vm.root) return out.copy(G.camera.position);
  it.updateWorldMatrix(true, true);
  out.copy(it.userData.tipLocal); it.userData.rodG.localToWorld(out); // espace vue
  out.z *= 1; G.camera.updateMatrixWorld(); return G.camera.localToWorld(out);
}
