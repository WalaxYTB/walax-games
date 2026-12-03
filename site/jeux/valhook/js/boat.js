// VALHOOK — conduite du drakkar en première personne (physique douce : inertie, gîte, tangage, vagues)
import { THREE, G, clamp, damp, lerp, rand, emit } from './core.js';
import { groundAt, terrainH, waveH, W, ISLANDS } from './world.js';
import { P } from './player.js';
import { sfx } from './audio.js';
import { splash, particle, burst } from './fx.js';

export const B = {
  driving: false, anchored: true, pos: new THREE.Vector3(-8, 0, 64), yaw: 0, speed: 0, yawRate: 0, roll: 0, pitch: 0, heave: 0,
  look: 0, lookP: 0, throttle: 0, boostT: 0, home: new THREE.Vector3(-8, 0, 64), homeYaw: 0,
  deckH: .3, halfL: 4.8, halfW: 1.35, helm: new THREE.Vector3(0, 0, 1.6), // repère local du bateau (+z = proue)
};
G.boat = B;
const inner = new THREE.Group(); // pivot pour la gîte et le tangage

export function initBoat() {
  const m = W.boat; if (!m) return;
  G.scene.remove(m); B.root = new THREE.Group(); G.scene.add(B.root); B.root.add(inner);
  // le modèle est long sur X : on le tourne pour que la proue pointe vers +Z local
  m.position.set(0, .15, 0); m.rotation.set(0, -Math.PI / 2, 0); inner.add(m); W.boat = null;
  // barre (gouvernail) visible à la poupe
  const tiller = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, 1.6), new THREE.MeshLambertMaterial({ color: 0x5a3a1e, flatShading: true }));
  tiller.position.set(0, B.deckH + .55, B.helm.z + .9); tiller.scale.set(1, 1, .6); inner.add(tiller); B.tiller = tiller;
  // le bateau est une plateforme : sol praticable sur le pont
  W.deckTest = (x, z) => {
    if (!B.root) return null; const dx = x - B.pos.x, dz = z - B.pos.z; const c = Math.cos(B.yaw), s = Math.sin(B.yaw);
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    if (Math.abs(lx) < B.halfW && Math.abs(lz) < B.halfL) return B.pos.y + B.deckH; return null;
  };
  // collisions des rames et du bord retirées : le joueur marche sur le pont
  G.colliders = G.colliders.filter(c => !(Math.abs(c.x + 8) < 2 && c.z > 55 && c.z < 75));
  place();
}
function place() {
  B.root.position.set(B.pos.x, B.pos.y, B.pos.z); B.root.rotation.set(0, B.yaw, 0);
  inner.rotation.set(B.pitch, 0, B.roll);
}
// point de terre ferme le plus proche (pour débarquer)
export function shorePoint(from, maxR = 16) {
  let best = null, bd = 1e9;
  for (let r = 2; r <= maxR; r += 1) for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2; const x = from.x + Math.cos(a) * r, z = from.z + Math.sin(a) * r;
    const h = groundAt(x, z); if (h < .25 || (W.deckTest && W.deckTest(x, z) !== null)) continue;
    if (r < bd) { bd = r; best = new THREE.Vector3(x, h, z); }
  }
  return best;
}
export function boatPrompt() {
  if (!B.root || G.state !== 'play') return null;
  if (B.driving) { const land = Math.abs(B.speed) < 4 ? shorePoint(B.pos, 14) : null; return { label: land ? '[E] Jeter l\'ancre et débarquer' : '[E] Lâcher la barre (rester sur le pont)', action: leaveHelm }; }
  const d = Math.hypot(P.pos.x - B.pos.x, P.pos.z - B.pos.z);
  if (d < 9) return { label: '[E] Embarquer et prendre la barre du drakkar', action: takeHelm };
  return null;
}
function helmWorld() { const v = B.helm.clone().setY(B.deckH); v.applyAxisAngle(new THREE.Vector3(0, 1, 0), B.yaw); return v.add(B.pos); }
export function takeHelm() {
  if (G.hook && G.hook.busy()) G.hook.cancel();
  B.driving = true; B.anchored = false; B.look = 0; B.lookP = 0; sfx('horn'); emit('drive', true);
}
export function leaveHelm() {
  B.driving = false; B.anchored = true; B.throttle = 0; P.vel.set(0, 0, 0);
  const land = Math.abs(B.speed) < 4 ? shorePoint(B.pos, 14) : null;
  if (land) { P.pos.copy(land); P.pos.y += .1; P.yaw = Math.atan2(-(B.pos.x - land.x), -(B.pos.z - land.z)) + Math.PI; emit('toast', 'Tu as débarqué', 'good'); }
  else { const h = helmWorld(); P.pos.copy(h); P.pos.y += .1; P.yaw = B.yaw + Math.PI + B.look; }
  P.pitch = 0; sfx('splash'); emit('drive', false);
}
export function returnHome() { B.driving = false; B.anchored = true; B.speed = 0; B.pos.copy(B.home); B.yaw = B.homeYaw; emit('drive', false); }

// ---------- Physique ----------
const fwd = new THREE.Vector3();
export function updateBoat(dt) {
  if (!B.root) return;
  const t = G.time, k = G.input.keys, KB = G.settings.keys;
  if (B.driving && G.state === 'play') {
    const thr = (k[KB.avancer] ? 1 : 0) - (k[KB.reculer] ? 1 : 0);
    const steer = (k[KB.gauche] ? 1 : 0) - (k[KB.droite] ? 1 : 0);
    const boost = k[KB.sprint] && thr > 0;
    B.throttle = damp(B.throttle, thr, 3, dt);
    const own = (G.slot && G.slot.owned) || {}; const nav = 1 + ((G.slot && G.slot.skills && G.slot.skills.navigation && G.slot.skills.navigation.l) || 1) * .02 - .02;
    const up = (own.voile ? 1.25 : 1) * (own.coque ? 1.1 : 1) * nav;
    const maxF = (boost ? 34 : 22) * up, maxR = 6;
    if (Math.abs(B.speed) > 8 && Math.random() < dt) import('./rpg.js').then(r => r.addSkill('navigation', 2));
    const target = B.throttle > 0 ? B.throttle * maxF : B.throttle * maxR;
    const acc = (target > B.speed ? (boost ? 9 : 6) : 4);
    B.speed = damp(B.speed, target, acc / Math.max(4, Math.abs(target - B.speed) + 4) * 2.2, dt);
    const grip = clamp(Math.abs(B.speed) / 9, .25, 1) * (boost ? .8 : 1);
    B.yawRate = damp(B.yawRate, steer * .75 * grip * Math.sign(B.speed || 1), 2.4, dt);
    // regard libre
    const sens = .0022 * G.settings.sens;
    B.look = clamp(B.look - G.input.mouse.dx * sens, -1.9, 1.9); B.lookP = clamp(B.lookP - G.input.mouse.dy * sens * (G.settings.invertY ? -1 : 1), -1, .9);
    if (Math.abs(steer) > 0 && Math.abs(G.input.mouse.dx) < 1) B.look = damp(B.look, 0, 1.2, dt);
    P.fovKick = Math.max(P.fovKick, Math.max(0, B.speed - 14) * (boost ? .55 : .3));
    if (boost && Math.random() < .3) sfx('whoosh', .4);
    if (B.tiller) B.tiller.rotation.y = damp(B.tiller.rotation.y, -steer * .5, 6, dt);
  } else {
    B.speed = damp(B.speed, 0, B.anchored ? 1.6 : .8, dt); B.yawRate = damp(B.yawRate, 0, 2, dt);
  }
  B.yaw += B.yawRate * dt;
  fwd.set(Math.sin(B.yaw), 0, Math.cos(B.yaw));
  const next = B.pos.clone().addScaledVector(fwd, B.speed * dt);
  // collision : la proue ne doit pas toucher le fond ou un rocher
  const prow = next.clone().addScaledVector(fwd, Math.sign(B.speed || 1) * (B.halfL + .5));
  let hit = groundAt(prow.x, prow.z) > -1.3 && !W.deckOn;
  for (const c of G.colliders) { if (!c.bounce) continue; if (Math.hypot(prow.x - c.x, prow.z - c.z) < c.r + 1.2) hit = true; }
  if (hit && Math.abs(B.speed) > .5) {
    const s = Math.abs(B.speed); B.speed = -B.speed * .3; P.trauma = Math.min(1, (G.slot && G.slot.owned && G.slot.owned.coque ? .1 : .25) + s * (G.slot && G.slot.owned && G.slot.owned.coque ? .01 : .03)); sfx('hit'); sfx('bigsplash');
    splash(prow.x, prow.z, 1.2); burst(prow.x, .5, prow.z, 20, { color: [0x8a6a40, 0xdff6ff], speed: 4, up: 5, size: .15 });
  } else if (!hit) B.pos.copy(next);
  // flottaison
  const wy = waveH(B.pos.x, B.pos.z, t); const wf = waveH(B.pos.x + fwd.x * 4, B.pos.z + fwd.z * 4, t), wb = waveH(B.pos.x - fwd.x * 4, B.pos.z - fwd.z * 4, t);
  B.heave = damp(B.heave, wy * 1.4 + Math.sin(t * 1.7) * .05 * Math.min(1, B.speed / 10), 4, dt); B.pos.y = B.heave;
  B.pitch = damp(B.pitch, (wb - wf) * .18 - clamp(B.speed, 0, 34) * .004, 3, dt);
  B.roll = damp(B.roll, -B.yawRate * clamp(B.speed, 0, 34) * .028 + Math.sin(t * .9) * .025, 3, dt);
  place();
  // sillage et embruns
  const sp = Math.abs(B.speed);
  if (sp > 2) {
    const back = B.pos.clone().addScaledVector(fwd, -B.halfL);
    for (const sd of [-1, 1]) if (Math.random() < .5) { const sv = new THREE.Vector3(-fwd.z * sd, 0, fwd.x * sd); particle({ x: back.x + sv.x * 1.2, y: .1, z: back.z + sv.z * 1.2, vx: sv.x * 2 - fwd.x * 2, vy: rand(1, 2), vz: sv.z * 2 - fwd.z * 2, size: .18, life: 1.2, color: 0xeaffff, g: 5, floor: 0, optional: true }); }
    if (sp > 12 && Math.random() < sp / 40) { const bow = B.pos.clone().addScaledVector(fwd, B.halfL); for (const sd of [-1, 1]) particle({ x: bow.x, y: .4, z: bow.z, vx: -fwd.z * sd * rand(2, 5), vy: rand(3, 6), vz: fwd.x * sd * rand(2, 5), size: .14, life: .9, color: 0xffffff, g: 12, optional: true }); }
    if (Math.random() < dt * 3) import('./fx.js').then(f => f.ring(back.x, back.z, 0xffffff, 3 + sp * .1, 1.2));
  }
  // caméra à la barre
  if (B.driving) {
    const cam = G.camera; const h = B.helm.clone().setY(B.deckH + 1.75); h.x = .7;
    inner.updateMatrixWorld(true); const wpos = inner.localToWorld(h);
    cam.position.copy(wpos);
    const sh = P.trauma * P.trauma * G.settings.camShake;
    cam.rotation.set(0, 0, 0, 'YXZ');
    cam.rotation.y = B.yaw + Math.PI + B.look + (Math.random() - .5) * sh * .06;
    cam.rotation.x = B.lookP + B.pitch * .6 + (Math.random() - .5) * sh * .06;
    cam.rotation.z = -B.roll * .8;
    P.pos.set(wpos.x, B.pos.y + B.deckH, wpos.z);
    P.trauma = Math.max(0, P.trauma - dt * 1.6);
  }
}
// île la plus proche (pour la boussole et la chance)
export function nearestIsland(p) {
  let best = null, bd = 1e9; for (const is of ISLANDS) { const d = Math.hypot(p.x - is.x, p.z - is.z) - is.R; if (d < bd) { bd = d; best = is; } }
  return { is: best, d: bd };
}
