// Le grappin : lancer, trick shots, ricochets, touche, combat de remontée
import { THREE, G, clamp, rand, pick, lerp, damp, emit, RARITY } from './core.js';
import { spawnCentered } from './assets.js';
import { speciesSpec, buildFish, PER_RARITY, treasureVariant } from './species.js';
import { ISLANDS } from './world.js';
import { useBait, skill, stat, buff } from './rpg.js';
import { groundAt, waveH } from './world.js';
import { P, VM, rodTipWorld, makeHookHead } from './player.js';
import { CATCHES, ZONES, SKIN_BY_ID } from './data.js';
import { sfx } from './audio.js';
import { splash, burst, particle, ring, dmgText } from './fx.js';

const N = 26;
export const H = {
  state: 'idle', pos: new THREE.Vector3(), vel: new THREE.Vector3(), mesh: null, rope: null,
  pts: [], prev: [], ropeLen: 0, tricks: [], skips: 0, banks: 0, hitTarget: false, castFrom: new THREE.Vector3(),
  biteT: 0, nibbleT: 0, window: 0, catch: null, stamina: 1, tension: 0, pullDir: 0, pullT: 0, tugT: 0,
  flyObj: null, flyT: 0, flyFrom: new THREE.Vector3(), targets: [], targetT: 0, dist: 0, airborne: false,
  busy() { return this.state !== 'idle'; },
  reeling() { return this.state === 'reel'; },
  cancel() { retract(); },
};
G.hook = H;

let ropeGeo, ropeMat, bobberRing, excl;
export function initHook(scene) {
  ropeGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 6 * 3); ropeGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ropeGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 6 * 3), 3));
  const idx = []; for (let i = 0; i < N - 1; i++) for (let k = 0; k < 6; k++) { const a = i * 6 + k, b = i * 6 + (k + 1) % 6, c = a + 6, d = b + 6; idx.push(a, c, b, b, c, d); }
  ropeGeo.setIndex(idx); ropeMat = new THREE.MeshLambertMaterial({ color: 0xd8c39a });
  H.rope = new THREE.Mesh(ropeGeo, ropeMat); H.rope.frustumCulled = false; H.rope.visible = false; scene.add(H.rope);
  for (let i = 0; i < N; i++) { H.pts.push(new THREE.Vector3()); H.prev.push(new THREE.Vector3()); }
  rebuildHookMesh();
  excl = document.getElementById('bite');
}
export function rebuildHookMesh() {
  const skin = SKIN_BY_ID[G.profile.equipped.grappin];
  if (H.mesh) G.scene.remove(H.mesh);
  H.mesh = makeHookHead(skin); H.mesh.scale.setScalar(3); H.mesh.visible = false; G.scene.add(H.mesh);
  if (ropeMat) ropeMat.color.set(skin.rope);
  H.skin = skin;
}

function upg(id) { return (G.slot && G.slot.upgrades[id]) || 0; }

// ---------- Entrées ----------
export function hookInput(dt) {
  const m = G.input.mouse;
  if (VM.held !== 'grappin' || VM.swap > 0) return;
  if (H.state === 'idle') {
    if (m.l && VM.action !== 'throw') { VM.action = 'charge'; VM.charge = Math.min(1, VM.charge + dt / 1.05); if (Math.random() < .2) sfx('draw'); }
    if (m.lReleased && VM.action === 'charge') cast();
  } else if (H.state === 'fishing') {
    if (m.lPressed) { retract(); }
  } else if (H.state === 'bite') {
    if (m.lPressed) startReel();
  }
}

function cast() {
  const c = Math.max(.15, VM.charge); VM.charge = 0; VM.action = 'throw'; VM.actT = 0;
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(G.camera.quaternion);
  dir.y += .28; dir.normalize();
  const speed = (11 + 25 * c) * (1 + upg('portee') * .06);
  setTimeout(() => {
    if (H.state !== 'idle') return;
    rodTipWorld(H.pos); H.castFrom.copy(P.pos);
    H.vel.copy(dir).multiplyScalar(speed).add(new THREE.Vector3(P.vel.x * .6, Math.max(0, P.vel.y) * .5, P.vel.z * .6));
    H.state = 'flying'; H.tricks = []; H.skips = 0; H.banks = 0; H.hitTarget = false; H.bait = useBait();
    H.airborne = !P.onGround && P.airTime > .12;
    H.spin = Math.abs(P.spinAccum);
    H.mesh.visible = true; H.rope.visible = true; initRope();
    sfx('whoosh', .6 + c * .8);
    if (c > .95) { P.fovKick = 4; burst(H.pos.x, H.pos.y, H.pos.z, 6, { color: H.skin.hook, speed: 2, up: 2, size: .08, life: .4, g: 0 }); }
  }, 110);
}

function initRope() {
  const tip = rodTipWorld(new THREE.Vector3());
  for (let i = 0; i < N; i++) { H.pts[i].copy(tip).lerp(H.pos, i / (N - 1)); H.prev[i].copy(H.pts[i]); }
}

function retract() {
  if (H.flyObj) { G.scene.remove(H.flyObj); H.flyObj = null; }
  H.state = 'retract'; H.retractT = 0; H.catch = null; excl.classList.remove('on');
  emit('struggleEnd');
}

function landInWater() {
  H.state = 'fishing'; H.vel.set(0, 0, 0);
  H.dist = Math.hypot(H.pos.x - H.castFrom.x, H.pos.z - H.castFrom.z);
  splash(H.pos.x, H.pos.z, 1 + H.dist / 50, G.zone === 3 ? 0xffa060 : 0xdff6ff); sfx('splash');
  H.trickMult = 1;
  const baseWait = rand(2.5, 7.5) / (1 + upg('appat') * .12);
  H.biteT = baseWait * (P.buff > 0 ? .6 : 1); H.nibbleT = rand(.6, 1.6);
}

// Où pêche-t-on ? (île proche ou haute mer → espèces et chance différentes)
function fishingSpot() {
  let best = null, bd = 1e9; for (const is of ISLANDS) { const d = Math.hypot(H.pos.x - is.x, H.pos.z - is.z) - is.R; if (d < bd) { bd = d; best = is; } }
  const home = Math.hypot(H.pos.x, H.pos.z);
  if (best && bd < 160) return { key: best.id, luck: best.luck, name: best.name };
  if (home > 230 && H.pos.x < 2000) return { key: 9, luck: Math.min(.6, home / 1500), name: 'Haute mer' };
  return { key: 0, luck: 0, name: '' };
}
function rollCatch() {
  const zone = G.zone; const Z = ZONES[zone]; const spot = fishingSpot();
  const luck = upg('chance') * .05 + Z.luck + spot.luck + (P.buff > 0 ? .25 : 0) + Math.min(.4, H.dist / 140) + (G.slot ? G.slot.valhalla * .03 : 0) + (H.bait ? H.bait.luck : 0) + (G.evLuck || 0) + (skill('peche') - 1) * .02 + stat('luck') + (buff('chance') ? .25 : 0) + (G.world && G.world.night ? .1 : 0);
  const w = [62, 24, 9.5, 3.6, .8, .1].map((x, r) => r === 0 ? x : x * (1 + luck * r * 1.3));
  let tot = w.reduce((a, b) => a + b, 0), x = Math.random() * tot, r = 0;
  for (; r < 5; r++) { if (x < w[r]) break; x -= w[r]; }
  const inZone = c => zone === 5 ? (c.zone === 5 || c.type === 'boss') : c.zone !== 5;
  const roll = Math.random(); let c;
  const bossBusy = G.enemies.some(e => e.boss);
  if (r === 5 && roll < .4 && !bossBusy) c = pick(CATCHES.filter(k => k.type === 'boss'));
  else if ((r === 1 || r === 2) && roll < .1 && zone !== 5) c = pick(CATCHES.filter(k => k.type === 'creature' && k.r === r));
  else if (roll < .64) {
    const sp = speciesSpec(zone * 10 + spot.key, r, Math.floor(Math.random() * PER_RARITY[r]));
    c = { id: sp.id, name: sp.name, r, v: sp.v, kind: 'fish', spec: sp };
  } else {
    let pool = CATCHES.filter(k => !k.type && k.model && k.r === r && inZone(k));
    if (!pool.length) pool = CATCHES.filter(k => !k.type && k.model && inZone(k) && k.r <= r);
    if (!pool.length) pool = CATCHES.filter(k => !k.type && k.model && inZone(k));
    if (pool.length) { const base = pick(pool); const v = treasureVariant(base, Math.random()); c = { ...v, id: v.vid, base: base.id, kind: 'item' }; }
    else { const sp = speciesSpec(zone * 10 + spot.key, r, Math.floor(Math.random() * PER_RARITY[r])); c = { id: sp.id, name: sp.name, r, v: sp.v, kind: 'fish', spec: sp }; }
  }
  const q = Math.pow(Math.random(), 2.2);
  const stars = 1 + Math.floor(q * 4.99);
  const value = c.v * Z.mult * (1 + upg('valeur') * .08) * (.8 + q * .9) * (1 + (G.slot ? G.slot.valhalla : 0) * .5) * (1 + spot.luck * .5) * (1 + (H.bait && H.bait.value || 0));
  return { ...c, stars, value: Math.floor(value), zone, trick: 1, xp: Math.floor((10 + c.r * c.r * 30)), spot: spot.name };
}

function startReel() {
  excl.classList.remove('on');
  H.catch = rollCatch(); H.state = 'reel';
  const d = 1 + H.catch.r * .55 + G.zone * .12;
  H.diff = d; H.stamina = 1; H.tension = .15; H.pullDir = 0; H.pullT = rand(.8, 1.6); H.tugT = rand(1, 2.5);
  H.reelStart = H.pos.clone();
  emit('struggleStart', H.catch); sfx('bite'); P.trauma = .35;
  splash(H.pos.x, H.pos.z, 1.2);
}

function caught() {
  const c = H.catch; H.state = 'caught'; emit('struggleEnd');
  sfx(c.r >= 4 ? 'legend' : c.r >= 2 ? 'rare' : 'catch');
  splash(H.pos.x, H.pos.z, 1.6 + c.r * .3, 0xffffff); sfx('bigsplash');
  if (c.type === 'boss') { emit('boss', c, H.pos.clone()); finishLine(); return; }
  if (c.type === 'creature') { emit('creature', c, H.pos.clone()); finishLine(); return; }
  const obj = c.kind === 'fish' ? buildFish(c.spec) : spawnCentered(c.model, { shadow: true, tint: c.tint }); const sz = obj.userData.size; const k = 1.3 / Math.max(sz.x, sz.y, sz.z, .1); obj.scale.setScalar(Math.max(1, k));
  obj.position.copy(H.pos); G.scene.add(obj); H.flyObj = obj;
  // la prise jaillit de l'eau, haut dans le ciel, au ralenti : c'est le moment du trick shot
  // trajectoire : la prise vole près de toi, haut dans le ciel ; plus elle est rare, plus elle est loin, rapide et agitée
  const r = c.r || 0; const toH = H.pos.clone().sub(P.pos).setY(0); if (toH.lengthSq() < .01) toH.set(0, 0, 1); toH.normalize();
  const dist = 5.5 + r * 1.6, up = 4.5 + r * .9;
  const apex = P.pos.clone().addScaledVector(toH, dist); apex.y = P.pos.y + 1.6 + up;
  H.fly = { from: H.pos.clone(), apex, rise: Math.max(.45, .95 - r * .08), hang: Math.max(1.6, 3.6 - r * .4), wob: r * .55, ws: 1.5 + r * .9, sink: .15 + r * .1, side: new THREE.Vector3(-toH.z, 0, toH.x) };
  H.airVel = new THREE.Vector3();
  H.state = 'airborne'; H.airT = 0; H.mesh.visible = false; H.rope.visible = false;
  G.slowmo = G.tutoSlow ? 4 : Math.max(1.6, 3.2 - (c.r || 0) * .3); P.fovKick = 3 + c.r * 2;
  { const S = G.slot, hb = S.hotbar, has = S.tools.has; const key = id => hb.indexOf(id) >= 0 ? `[${G.settings.keys['slot' + (hb.indexOf(id) + 1)].replace('Key', '').replace('Digit', '')}] ` : '';
    const opts = [has.arc && `${key('arc')}Arc`, has.lance && `${key('lance')}Lance`, has.arme && `${key('arme')}Hache`, 'Poings'].filter(Boolean);
    const el = document.getElementById('shoot'); el.querySelector('b').textContent = has.arc || has.lance ? 'TIRE DESSUS !' : 'FRAPPE-LA !'; el.querySelector('span').textContent = opts.join(' · '); el.classList.add('on'); }
}
// position de la prise en vol (pour les flèches, la lance et la hache)
H.airTarget = () => H.state === 'airborne' && H.flyObj ? { p: H.flyObj.position, r: Math.max(1.2, 2.8 - (H.catch?.r || 0) * .3) } : null;
H.shotHit = (meta) => {
  if (H.state !== 'airborne') return;
  const T = [{ n: 'TRICK SHOT', m: .5 }];
  if ((meta.kind === 'arrow' || meta.kind === 'spear') && meta.charge < .45) T.push({ n: 'NO SCOPE', m: 1 });
  if (meta.spin > 5.2) T.push({ n: '360', m: 1.5 }); else if (meta.spin > 2.6) T.push({ n: '180', m: .5 });
  if (meta.air) T.push({ n: 'EN PLEIN SAUT', m: .6 });
  const dist = meta.from.distanceTo(H.flyObj.position);
  if (dist > 35) T.push({ n: 'SNIPER', m: 1 }); else if (dist > 20) T.push({ n: 'LONGUE DISTANCE', m: .5 });
  if (meta.kind === 'spear') T.push({ n: 'LANCER DE LANCE', m: .4 });
  if (meta.kind === 'melee') T.push({ n: 'COUP DE HACHE', m: .3 });
  if (H.airT > 1.1 && H.airVel.y < 0) T.push({ n: 'DERNIÈRE SECONDE', m: .5 });
  const mult = T.reduce((a, t) => a * (1 + t.m), 1);
  H.catch.value = Math.floor(H.catch.value * mult); H.catch.trick = mult; H.catch.xp = Math.floor(H.catch.xp * mult);
  if (G.slot) G.slot.best.trick = Math.max(G.slot.best.trick, mult);
  const p = H.flyObj.position;
  burst(p.x, p.y, p.z, 50 + T.length * 10, { color: [0xffd34a, 0xffffff, 0xff7a2a], speed: 9, up: 8, size: .2, life: 1.2, glow: 1.6, g: 6 });
  sfx('trick'); sfx('hit'); P.trauma = Math.min(1, .4 + T.length * .1); P.fovKick = 6 + T.length * 2;
  if (G.settings.slowmo) G.slowmo = Math.min(1.4, .5 + T.length * .2);
  emit('trick', T, mult); emit('trickHit');
  endAir();
};
function endAir() {
  document.getElementById('shoot').classList.remove('on');
  H.state = 'caught'; H.flyT = 0; H.flyFrom.copy(H.flyObj.position);
}
function finishLine() { H.state = 'retract'; H.retractT = 0; }

// ---------- Mise à jour ----------
const tmpV = new THREE.Vector3(), gravity = new THREE.Vector3();
export function updateHook(dt) {
  if (VM.action === 'throw') { VM.actT += dt; if (VM.actT > .8) VM.action = null; }
  updateTargets(dt);
  if (H.state === 'idle') return;
  const t = G.time;
  if (H.state === 'flying') {
    H.vel.y -= 15 * dt; H.vel.multiplyScalar(Math.pow(.92, dt));
    const prev = H.pos.clone(); H.pos.addScaledVector(H.vel, dt);
    H.mesh.rotation.x += dt * 14;
    if (Math.random() < .5) particle({ x: H.pos.x, y: H.pos.y, z: H.pos.z, size: .07, life: .35, color: H.skin.hook, g: 0, glow: H.skin.glow ? 2 : 1, optional: true });
    // cibles
    for (const tg of H.targets) if (!tg.hit && tg.mesh.position.distanceTo(H.pos) < 1.9) {
      tg.hit = true; H.hitTarget = true; sfx('levelup'); burst(tg.mesh.position.x, tg.mesh.position.y, tg.mesh.position.z, 40, { color: [0xffd34a, 0xffffff], speed: 6, up: 6, size: .18, glow: 1.8 });
      ring(tg.mesh.position.x, tg.mesh.position.z, 0xffd34a, 6, .8); G.scene.remove(tg.mesh); dmgText(tg.mesh.position, 'CIBLE !', '#ffd34a', true);
    }
    // collisions avec rochers / bâtiments (tir en bande)
    for (const c of G.colliders) {
      if (c.off) continue; const top = (c.base ?? groundAt(c.x, c.z)) + (c.y ?? 4); if (H.pos.y > top) continue;
      const dx = H.pos.x - c.x, dz = H.pos.z - c.z, d = Math.hypot(dx, dz);
      if (d < c.r && d > 0.001) {
        const nx = dx / d, nz = dz / d; const vd = H.vel.x * nx + H.vel.z * nz;
        if (vd < 0) { H.vel.x -= 1.8 * vd * nx; H.vel.z -= 1.8 * vd * nz; H.vel.multiplyScalar(.75); H.banks++; H.pos.x = c.x + nx * c.r; H.pos.z = c.z + nz * c.r; sfx('hit'); burst(H.pos.x, H.pos.y, H.pos.z, 10, { color: 0xcfc6b0, speed: 3, up: 3, size: .1 }); }
      }
    }
    const gh = groundAt(H.pos.x, H.pos.z); const wy = waveH(H.pos.x, H.pos.z, t);
    if (H.pos.y <= wy && gh < wy - .4 && (H.pos.x < 2000 || gh < -4)) {
      const hs = Math.hypot(H.vel.x, H.vel.z);
      if (hs > 10 && -H.vel.y < hs * .62 && H.skips < 5) {
        H.skips++; H.vel.y = Math.abs(H.vel.y) * .5 + 2; H.vel.x *= .72; H.vel.z *= .72; H.pos.y = wy + .05;
        splash(H.pos.x, H.pos.z, .6); sfx('plop');
      } else { H.pos.y = wy; landInWater(); }
    } else if (H.pos.y <= gh) {
      // atterri sur le sol
      H.pos.y = gh; burst(H.pos.x, gh, H.pos.z, 8, { color: 0x9a8a60, speed: 2, up: 3, size: .1 }); sfx('land', .5);
      dmgText(H.pos.clone().setY(gh + 1), 'Pas d\'eau ici !', '#ffb0a0', true); retract();
    }
    if (H.pos.distanceTo(P.pos) > 95) { H.vel.x *= .5; H.vel.z *= .5; }
  } else if (H.state === 'fishing' || H.state === 'bite') {
    const wy = waveH(H.pos.x, H.pos.z, t);
    let dip = 0;
    if (H.state === 'fishing') {
      H.biteT -= dt; H.nibbleT -= dt;
      if (H.nibbleT <= 0 && H.biteT > .5) { H.nibbleT = rand(.8, 2); H.nib = .25; sfx('plop'); ring(H.pos.x, H.pos.z, 0xffffff, 1.4, .6); }
      if (H.biteT <= 0) { H.state = 'bite'; H.window = .95 + upg('appat') * .03; sfx('bite'); excl.classList.add('on'); splash(H.pos.x, H.pos.z, .8); P.trauma = Math.max(P.trauma, .25); }
    } else {
      H.window -= dt; dip = .35 + Math.sin(t * 30) * .08;
      if (H.window <= 0) { excl.classList.remove('on'); H.state = 'fishing'; H.biteT = rand(2, 5); dmgText(H.pos.clone().setY(1.2), 'Raté...', '#ff8a8a', true); }
    }
    H.nib = Math.max(0, (H.nib || 0) - dt * 1.5);
    H.pos.y = wy - dip - H.nib;
    H.mesh.rotation.x = damp(H.mesh.rotation.x, Math.PI, 6, dt); H.mesh.rotation.z = Math.sin(t * 1.5) * .3;
    if (H.pos.distanceTo(P.pos) > 100) retract();
  } else if (H.state === 'reel') {
    const m = G.input.mouse, k = G.input.keys, KB = G.settings.keys;
    const reel = m.l; const d = H.diff;
    H.pullT -= dt; if (H.pullT <= 0) { H.pullT = rand(.7, 2); H.pullDir = pick([-1, 0, 1, -1, 1]); }
    H.tugT -= dt; if (H.tugT <= 0) { H.tugT = rand(.8, 2.6) / (1 + H.catch.r * .2); H.tension += .07 * d; P.trauma = Math.max(P.trauma, .2); splash(H.pos.x, H.pos.z, .5); sfx('tension', H.tension); }
    const strafe = (k[KB.droite] ? 1 : 0) - (k[KB.gauche] ? 1 : 0);
    const counter = H.pullDir !== 0 && strafe === -H.pullDir;
    const tGain = (reel ? .34 : -.55) * (reel ? d / (1 + upg('corde') * .12) : 1) + (H.pullDir !== 0 && !counter && reel ? .12 * d : 0) - (counter ? .1 : 0);
    H.tension = clamp(H.tension + tGain * dt, 0, 1.05);
    if (reel) { H.stamina -= dt * .2 * (1 + upg('moulinet') * .1) * (counter ? 1.5 : 1) / Math.sqrt(d); if (Math.random() < .5) sfx('reel'); }
    else H.stamina = Math.min(1, H.stamina + dt * .03);
    if (H.tension > .75 && Math.random() < .2) sfx('tension', H.tension);
    // position du crochet : se rapproche du joueur et part de côté selon la traction
    const toP = tmpV.copy(P.pos).sub(H.reelStart).setY(0); const full = toP.length();
    const side = new THREE.Vector3(-toP.z, 0, toP.x).normalize();
    const prog = 1 - H.stamina;
    const target = H.reelStart.clone().addScaledVector(toP.normalize(), full * prog * .75).addScaledVector(side, H.pullDir * 2.5 * (1 - prog * .5));
    H.pos.x = damp(H.pos.x, target.x, 2, dt); H.pos.z = damp(H.pos.z, target.z, 2, dt);
    if (groundAt(H.pos.x, H.pos.z) > -.5) { H.pos.x = lerpBack(H.pos.x, H.reelStart.x); H.pos.z = lerpBack(H.pos.z, H.reelStart.z); }
    H.pos.y = waveH(H.pos.x, H.pos.z, t) - .15 + Math.sin(t * 18) * .05;
    if (Math.random() < .35) particle({ x: H.pos.x + rand(-.4, .4), y: .1, z: H.pos.z + rand(-.4, .4), vy: rand(2, 4), size: .12, life: .5, color: 0xe6f7ff, optional: true });
    if (Math.random() < .06) ring(H.pos.x, H.pos.z, 0xffffff, 2, .5);
    if (H.tension >= 1) { sfx('snap'); emit('snap', H.catch); dmgText(H.pos.clone().setY(1.5), 'LA CORDE A CÉDÉ !', '#ff5050', true); P.trauma = .6; H.catch = null; retract(); }
    else if (H.stamina <= 0) caught();
  } else if (H.state === 'airborne' && H.flyObj) {
    H.airT += dt; const F = H.fly, t = H.airT, prev = H.flyObj.position.clone();
    if (t < F.rise) { // jaillit de l'eau et monte vers un point proche du joueur
      const k = t / F.rise, e = 1 - Math.pow(1 - k, 3);
      H.flyObj.position.lerpVectors(F.from, F.apex, e); H.flyObj.position.y += Math.sin(k * Math.PI) * 2.5;
    } else if (t < F.rise + F.hang) { // reste en l'air, au ralenti : la fenêtre du trick shot
      const u = t - F.rise; const wob = F.wob;
      H.flyObj.position.set(F.apex.x + Math.sin(u * F.ws) * wob + F.side.x * Math.sin(u * F.ws * .5) * wob, F.apex.y + Math.sin(u * 2.2) * .35 - u * F.sink, F.apex.z + Math.cos(u * F.ws * .8) * wob * .6 + F.side.z * Math.sin(u * F.ws * .5) * wob);
    } else { // retombe
      H.airVel.y -= 14 * dt; H.flyObj.position.addScaledVector(H.airVel, dt);
    }
    if (t < F.rise + F.hang) { H.airVel.subVectors(H.flyObj.position, prev).divideScalar(Math.max(dt, 1e-4)); if (t > F.rise + F.hang - dt * 1.5) H.airVel.set(0, -1, 0); }
    H.flyObj.rotation.y += dt * 5; H.flyObj.rotation.x += dt * 3; H.pos.copy(H.flyObj.position);
    const tl = H.flyObj.userData.tail; if (tl) tl.rotation.y = Math.sin(G.time * 30) * .6;
    const p = H.flyObj.position;
    if (Math.random() < .7) particle({ x: p.x, y: p.y, z: p.z, size: .14, life: .7, color: RARITY[H.catch.r].color, g: 0, glow: 1.8, optional: true });
    if (Math.random() < .3) particle({ x: p.x, y: p.y, z: p.z, vx: rand(-1, 1), vy: -1, vz: rand(-1, 1), size: .1, life: .6, color: 0xdff6ff, g: 6, optional: true });
    // pas touchée : elle retombe et arrive quand même dans tes mains
    if ((H.airVel.y < 0 && p.y < Math.max(2, groundAt(p.x, p.z) + 2)) || H.airT > H.fly.rise + H.fly.hang + 3) endAir();
  } else if (H.state === 'caught' && H.flyObj) {
    H.flyT += dt; const k = Math.min(1, H.flyT / .95);
    const target = G.camera.position.clone().add(new THREE.Vector3(0, 0, -2.2).applyQuaternion(G.camera.quaternion));
    const p = H.flyFrom.clone().lerp(target, k * k * (3 - 2 * k)); p.y += Math.sin(k * Math.PI) * 6;
    H.flyObj.position.copy(p); H.flyObj.rotation.y += dt * 9; H.flyObj.rotation.x += dt * 4;
    H.pos.copy(p);
    if (Math.random() < .8) particle({ x: p.x, y: p.y, z: p.z, size: .12, life: .6, color: RARITY[H.catch.r].color, g: 0, glow: 1.6, optional: true });
    if (k >= 1) {
      G.scene.remove(H.flyObj); H.flyObj = null;
      emit('caught', H.catch); H.state = 'idle'; H.mesh.visible = false; H.rope.visible = false; H.catch = null;
      burst(target.x, target.y, target.z, 20, { color: 0xffffff, speed: 2, up: 2, size: .08, life: .4, g: 0 });
    }
  } else if (H.state === 'retract' || H.state === 'caught') {
    H.retractT = (H.retractT || 0) + dt;
    const tip = rodTipWorld(new THREE.Vector3());
    H.pos.lerp(tip, 1 - Math.exp(-7 * dt)); H.pos.y += Math.sin(Math.min(1, H.retractT * 2) * Math.PI) * dt * 6;
    if (H.pos.distanceTo(tip) < .6 || H.retractT > 1.5) { H.state = 'idle'; H.mesh.visible = false; H.rope.visible = false; sfx('equip'); }
  }
  H.mesh.position.copy(H.pos);
  updateRope(dt);
}
function lerpBack(a, b) { return a + (b - a) * .04; }

// Corde : une courbe lisse (Bézier) qui pend, se pose sur l'eau, passe au-dessus du quai et se tend
const RS = 6, _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _ctrl = new THREE.Vector3(), _d = new THREE.Vector3(), _s1 = new THREE.Vector3(), _s2 = new THREE.Vector3(), _lastS = new THREE.Vector3(1, 0, 0);
let ropeSag = 0;
function surfaceAt(x, z, t) { const g = groundAt(x, z); const w = waveH(x, z, t); return Math.max(g, g < w ? w : g) + .03; }
function updateRope(dt) {
  const tip = rodTipWorld(_p0); const end = _p1.copy(H.pos); const t = G.time;
  const dist = tip.distanceTo(end);
  const st = H.state;
  const target = st === 'reel' ? .015 + (1 - H.tension) * .05 : st === 'flying' ? .1 : st === 'fishing' || st === 'bite' ? .45 : .06;
  ropeSag = damp(ropeSag, target, 4, dt);
  _ctrl.copy(tip).add(end).multiplyScalar(.5); _ctrl.y -= ropeSag * dist;
  if (st === 'reel') { _ctrl.x += Math.sin(t * 17) * H.tension * .08; _ctrl.y += Math.sin(t * 23) * H.tension * .05; }
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
    const p = H.pts[i]; p.set(a * tip.x + b * _ctrl.x + c * end.x, a * tip.y + b * _ctrl.y + c * end.y, a * tip.z + b * _ctrl.z + c * end.z);
    if (i > 0 && i < N - 1) { const sy = surfaceAt(p.x, p.z, t); if (p.y < sy) p.y = sy; }
  }
  // tube à repère stable (pas de torsion)
  const pos = ropeGeo.attributes.position, nrm = ropeGeo.attributes.normal; const r = .016;
  for (let i = 0; i < N; i++) {
    const A = H.pts[Math.max(0, i - 1)], B = H.pts[Math.min(N - 1, i + 1)]; _d.subVectors(B, A); if (_d.lengthSq() < 1e-8) _d.set(0, 0, 1); _d.normalize();
    _s1.crossVectors(_d, _up2); if (_s1.lengthSq() < 1e-4) _s1.copy(_lastS); _s1.normalize(); _lastS.copy(_s1); _s2.crossVectors(_s1, _d).normalize();
    for (let k = 0; k < RS; k++) {
      const ang = k / RS * Math.PI * 2, cx = Math.cos(ang), cy = Math.sin(ang);
      const nx = _s1.x * cx + _s2.x * cy, ny = _s1.y * cx + _s2.y * cy, nz = _s1.z * cx + _s2.z * cy;
      pos.setXYZ(i * RS + k, H.pts[i].x + nx * r, H.pts[i].y + ny * r, H.pts[i].z + nz * r); nrm.setXYZ(i * RS + k, nx, ny, nz);
    }
  }
  pos.needsUpdate = true; nrm.needsUpdate = true;
}
const _up2 = new THREE.Vector3(0, 1, 0);

// Cibles flottantes pour trick shots
const targetGeo = new THREE.TorusGeometry(1.2, .16, 5, 12);
function updateTargets(dt) {
  return;
  H.targetT -= dt;
  H.targets = H.targets.filter(t => !t.hit);
  if (H.targetT <= 0 && H.targets.length < 4) {
    H.targetT = rand(6, 14);
    for (let tries = 0; tries < 20; tries++) {
      const a = rand(0, Math.PI * 2), r = rand(16, 48);
      const x = P.pos.x + Math.cos(a) * r, z = P.pos.z + Math.sin(a) * r;
      if (groundAt(x, z) > -1.5) continue;
      const mat = new THREE.MeshBasicMaterial({ color: 0xffd34a, toneMapped: false });
      const m = new THREE.Mesh(targetGeo, mat); m.position.set(x, 1.6, z);
      const inner = new THREE.Mesh(new THREE.CircleGeometry(.5, 8), new THREE.MeshBasicMaterial({ color: 0xff5a2a, side: THREE.DoubleSide, toneMapped: false })); m.add(inner);
      G.scene.add(m); H.targets.push({ mesh: m, born: G.time, x, z }); break;
    }
  }
  for (const tg of H.targets) {
    const m = tg.mesh; m.position.y = 1.6 + waveH(tg.x, tg.z, G.time) + Math.sin(G.time * 2 + tg.x) * .2;
    m.rotation.y += dt * 1.5; m.material.color.setHSL(.12, 1, .55 + Math.sin(G.time * 5) * .1);
    if (G.time - tg.born > 60) { tg.hit = true; G.scene.remove(m); }
  }
}
export function clearTargets() { for (const t of H.targets) G.scene.remove(t.mesh); H.targets = []; }
H._debugCatch = c => { H.catch = c; caught(); };
H._roll = () => rollCatch();
