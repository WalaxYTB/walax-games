// Combat : armes, projectiles, draugr, crabes, raids, boss (Kraken, Jörmungandr)
import { THREE, G, rand, pick, clamp, damp, emit, lerp } from './core.js';
import { spawn, spawnCentered } from './assets.js';
import { buildSpear } from './proc.js';
import { hitGather } from './gather.js';
import { spendStam, skill, addSkill, stat, eat, buff, foodCount, FOODS } from './rpg.js';
import { groundAt, waveH, W, PLAZA } from './world.js';
import { P, VM, hurt } from './player.js';
import { ZONES, SKIN_BY_ID } from './data.js';
import { sfx } from './audio.js';
import { burst, splash, ring, dmgText, addDebris, coinFountain, particle } from './fx.js';

const projectiles = [];
export const C = { boss: null };
G.combat = C;

const upg = id => (G.slot && G.slot.upgrades[id]) || 0;
export const weaponDmg = () => 28 * Math.pow(1.15, upg('arme')) * (1 + (G.slot ? G.slot.valhalla : 0) * .25) * (P.buff > 0 || buff('hydromel') ? 1.25 : 1) * (1 + (skill('combat') - 1) * .03) * (1 + stat('dmg')) * (buff('force') ? 1.2 : 1);
const zscale = () => Math.pow(3.4, G.zone);

// ---------- Entrées des armes ----------
export function weaponInput(dt) {
  const m = G.input.mouse; const held = VM.held;
  if (VM.swap > 0 || P.dead) return;
  if (VM.action === 'swing') { VM.actT += dt; if (!VM.hitDone && VM.actT > .13) { VM.hitDone = true; melee(); } if (VM.actT > .42) { VM.action = null; } }
  if (VM.action === 'throwspear') { VM.actT += dt; if (VM.actT > .35) VM.action = null; }
  if (VM.action === 'drink') { VM.actT += dt; if (VM.actT > .4 && !VM.drank) { VM.drank = true; sfx('drink'); } if (VM.actT > 1.6) { VM.action = null; const k = eat({ k: VM.foodKey }) ? VM.foodKey : null; if (k === 'hydromel') { P.buff = 40; emit('buff'); } { const f = new THREE.Vector3(0, -.35, -1.4).applyQuaternion(G.camera.quaternion).add(G.camera.position); burst(f.x, f.y, f.z, 10, { color: [0xffc24a, 0xffffff], speed: 1.2, up: 1.5, size: .03, g: 2, glow: 1.4 }); } } }
  if (VM.action === 'punch') { VM.actT += dt; if (!VM.hitDone && VM.actT > .1) { VM.hitDone = true; melee(.35, 2.6); } if (VM.actT > .32) VM.action = null; }
  if (held === 'poings') {
    if ((m.lPressed || m.l) && !VM.action && spendStam(3)) { VM.action = 'punch'; VM.actT = 0; VM.hitDone = false; VM.punchSide = -(VM.punchSide || 1); sfx('swing'); }
  } else if (held === 'arme') {
    if ((m.lPressed || (m.l && !VM.action)) && !VM.action) { if (!spendStam(7)) { if (m.lPressed) emit('toast', 'Trop fatigué…', 'warn'); return; } VM.action = 'swing'; VM.actT = 0; VM.hitDone = false; VM.swingSide *= -1; sfx('swing'); }
  } else if (held === 'arc') {
    if (m.l && (VM.action === null || VM.action === 'draw')) { if (VM.action !== 'draw') { VM.action = 'draw'; VM.charge = 0; sfx('draw'); } VM.charge = Math.min(1, VM.charge + dt / .7); }
    if (m.lReleased && VM.action === 'draw') { shootArrow(VM.charge); VM.action = null; VM.charge = 0; VM.recoil = 1; }
  } else if (held === 'lance') {
    if (P.spearCd > 0) return;
    if (m.l && (VM.action === null || VM.action === 'aim')) { VM.action = 'aim'; VM.charge = Math.min(1, VM.charge + dt / .6); }
    if (m.lReleased && VM.action === 'aim') { throwSpear(VM.charge); VM.action = 'throwspear'; VM.actT = 0; VM.charge = 0; }
  } else if (held === 'hydromel') {
    if (m.lPressed && !VM.action) {
      const sv = G.slot.surv;
      if (foodCount(VM.foodKey) <= 0) { emit('toast', 'Il n\'en reste plus !', 'warn'); sfx('error'); }
      else if (sv.hunger >= 99 && !FOODS[VM.foodKey].buff) { emit('toast', 'Tu n\'as pas faim', 'warn'); }
      else { VM.action = 'drink'; VM.actT = 0; VM.drank = false; }
    }
  }
}

function camDir() { return new THREE.Vector3(0, 0, -1).applyQuaternion(G.camera.quaternion); }

function melee(mult = 1, range = 3.3) {
  const o = G.camera.position, d = camDir(); const dmg = weaponDmg() * mult;
  let hitAny = false;
  const at = G.hook.airTarget && G.hook.airTarget();
  if (at) { const to = at.p.clone().sub(o); if (to.length() < 6.5 && to.normalize().dot(d) > .2) { G.hook.shotHit(shotMeta('melee', 1)); return; } }
  for (const e of G.enemies) {
    for (const hb of e.hitboxes()) {
      const to = hb.p.clone().sub(o); const dist = to.length();
      if (dist < range + hb.r && to.normalize().dot(d) > .35) { e.damage(dmg * (hb.mult || 1), d, hb.p); hitAny = true; break; }
    }
  }
  if (hitAny) { sfx('hit'); P.trauma = Math.max(P.trauma, .3); G.hitstop = .06; addSkill('combat', 3); }
  else hitGather(o, d, mult < 1);
}

function shotMeta(kind, charge) { return { kind, charge, spin: Math.abs(P.spinAccum), air: !P.onGround && P.airTime > .12, from: G.camera.position.clone() }; }
function shootArrow(power) {
  const o = G.camera.position.clone().add(camDir().multiplyScalar(.6)).add(new THREE.Vector3(0, -.1, 0));
  const v = camDir().multiplyScalar(18 + power * 42);
  const s = SKIN_BY_ID[G.profile.equipped.arc];
  const mesh = spawnCentered('WP_Arrow_01', { tint: s && s.tint }); mesh.scale.setScalar(1.3);
  addProjectile(mesh, o, v, weaponDmg() * (.6 + power * 1.1), 'arrow', shotMeta('arrow', power));
  sfx('bow');
}
function throwSpear(power) {
  emit('spearThrown');
  const o = G.camera.position.clone().add(camDir().multiplyScalar(.6));
  const v = camDir().multiplyScalar(22 + power * 30); v.y += 2;
  const ls = SKIN_BY_ID[G.profile.equipped.lance] || SKIN_BY_ID['l_WP_Spear_01_brut']; const mesh = ls.proc ? buildSpear(ls) : spawnCentered(ls.model, { tint: ls.tint }); if (!ls.proc) mesh.scale.setScalar(2.4 / mesh.userData.size.y); else mesh.scale.setScalar(1.25);
  addProjectile(mesh, o, v, weaponDmg() * (1.6 + power * 1.8), 'spear', shotMeta('spear', power));
  VM.items.lance.visible = false; P.spearCd = 1.6; sfx('whoosh', 1.2);
}
function addProjectile(mesh, pos, vel, dmg, kind, meta) {
  mesh.position.copy(pos); G.scene.add(mesh);
  projectiles.push({ mesh, vel, dmg, kind, life: 6, stuck: false, meta });
}

function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i]; p.life -= dt;
    if (p.life <= 0) { G.scene.remove(p.mesh); projectiles.splice(i, 1); continue; }
    if (p.stuck) continue;
    p.vel.y -= 9.8 * dt; p.mesh.position.addScaledVector(p.vel, dt);
    const dir = p.vel.clone().normalize(); p.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    if (Math.random() < .4) particle({ x: p.mesh.position.x, y: p.mesh.position.y, z: p.mesh.position.z, size: .05, life: .3, color: 0xffffff, g: 0, optional: true });
    let hit = false;
    const at = G.hook.airTarget && G.hook.airTarget();
    // léger tir assisté vers la prise en vol : les trick shots sont plus faciles
    if (at && p.meta) { const to = at.p.clone().sub(p.mesh.position); const sp = p.vel.length(); if (to.length() < 40 && to.clone().normalize().dot(p.vel.clone().normalize()) > .82) p.vel.lerp(to.normalize().multiplyScalar(sp), Math.min(1, dt * 6)); }
    if (at && p.meta && at.p.distanceTo(p.mesh.position) < at.r + .4) { G.hook.shotHit(p.meta); G.scene.remove(p.mesh); projectiles.splice(i, 1); continue; }
    for (const e of G.enemies) {
      for (const hb of e.hitboxes()) if (hb.p.distanceTo(p.mesh.position) < hb.r + .3) { e.damage(p.dmg * (hb.mult || 1), dir, p.mesh.position.clone()); hit = true; break; }
      if (hit) break;
    }
    const pos = p.mesh.position; const gh = groundAt(pos.x, pos.z);
    if (hit) { sfx('hit'); G.scene.remove(p.mesh); projectiles.splice(i, 1); continue; }
    if (pos.y < gh) { pos.y = gh + .05; p.stuck = true; p.life = 4; burst(pos.x, gh, pos.z, 6, { color: 0x9a8a60, speed: 2, up: 2, size: .08 }); }
    else if (gh < 0 && pos.y < waveH(pos.x, pos.z, G.time)) { splash(pos.x, pos.z, .5); G.scene.remove(p.mesh); projectiles.splice(i, 1); }
  }
}

// ---------- Ennemis ----------
const healthBarGeo = new THREE.PlaneGeometry(1, .12);
function makeBar() {
  const g = new THREE.Group();
  const bg = new THREE.Mesh(healthBarGeo, new THREE.MeshBasicMaterial({ color: 0x111111, depthTest: false, transparent: true, opacity: .7 })); g.add(bg);
  const fg = new THREE.Mesh(healthBarGeo, new THREE.MeshBasicMaterial({ color: 0xff3b3b, depthTest: false })); fg.position.z = .001; g.add(fg);
  g.renderOrder = 10; bg.renderOrder = 10; fg.renderOrder = 11; g.userData.fg = fg; g.visible = false; return g;
}
function boxM(w, h, d, color, emissive) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color, flatShading: true, emissive: emissive || 0, emissiveIntensity: emissive ? 1 : 0 })); m.castShadow = true; return m; }

class Enemy {
  constructor(kind, pos, opts = {}) {
    this.kind = kind; this.pos = pos.clone(); this.vel = new THREE.Vector3(); this.yaw = 0; this.t = rand(0, 5);
    this.attackT = 0; this.flash = 0; this.dead = false; this.raid = !!opts.raid; this.reward = opts.reward || 0;
    const s = zscale();
    if (kind === 'draugr') { this.maxHp = 70 * s; this.speed = rand(2.6, 3.4); this.dmg = 10; this.r = .5; this.build = buildDraugr(); }
    else { this.maxHp = 40 * s; this.speed = 4.2; this.dmg = 7; this.r = .7; this.build = buildCrab(); }
    this.hp = this.maxHp; this.mesh = this.build.root; this.mesh.position.copy(this.pos); G.scene.add(this.mesh);
    this.bar = makeBar(); G.scene.add(this.bar);
    this.rise = opts.fromWater ? 1 : 0; this.mesh.scale.setScalar(.01);
    this.spawnT = 0;
  }
  hitboxes() { const c = this.pos.clone(); c.y += this.kind === 'draugr' ? 1.1 : .4; return [{ p: c, r: this.kind === 'draugr' ? .7 : .8 }]; }
  damage(d, dir, at) {
    if (this.dead) return; d = Math.round(d * rand(.9, 1.1)); const crit = Math.random() < .12; if (crit) d *= 2;
    this.hp -= d; this.flash = 1; this.vel.addScaledVector(dir.clone().setY(0).normalize(), 5); this.vel.y = 2.5;
    dmgText(at.clone().add(new THREE.Vector3(0, .5, 0)), (crit ? 'CRIT ' : '') + d, crit ? '#ffd34a' : '#ffffff', crit);
    burst(at.x, at.y, at.z, 10, { color: this.kind === 'draugr' ? [0x5a7a6a, 0x9bc0a8] : [0xff6a3a, 0xffb08a], speed: 4, up: 4, size: .1 });
    if (this.hp <= 0) this.die(dir);
  }
  die(dir) {
    this.dead = true; sfx('death'); G.scene.remove(this.mesh); G.scene.remove(this.bar);
    // explose en morceaux
    this.mesh.updateMatrixWorld(true);
    this.mesh.traverse(o => { if (o.isMesh) { const m = o.clone(); o.getWorldPosition(m.position); o.getWorldQuaternion(m.quaternion); const sc = new THREE.Vector3(); o.getWorldScale(sc); m.scale.copy(sc); addDebris(m, dir.clone().multiplyScalar(rand(3, 7)).add(new THREE.Vector3(rand(-3, 3), rand(4, 9), rand(-3, 3))), new THREE.Vector3(rand(-8, 8), rand(-8, 8), rand(-8, 8)), rand(2.5, 4)); } });
    burst(this.pos.x, this.pos.y + 1, this.pos.z, 30, { color: [0x7dffc0, 0xffffff, 0x3a5a4a], speed: 6, up: 7, size: .14, glow: 1.4 });
    const gold = Math.floor((this.reward || (this.kind === 'draugr' ? 45 : 25)) * ZONES[G.zone].mult * (1 + (G.slot?.valhalla || 0) * .5));
    coinFountain(this.pos.clone().setY(this.pos.y + 1), 6 + Math.min(14, Math.log10(gold + 1) * 3));
    emit('kill', this, gold);
  }
  update(dt) {
    if (this.dead) return;
    this.t += dt; this.spawnT += dt;
    const sc = Math.min(1, this.spawnT * 2.5); this.mesh.scale.setScalar(sc < 1 ? sc * (1 + Math.sin(sc * Math.PI) * .3) : 1);
    // cible
    let target = P.pos; const dP = this.pos.distanceTo(P.pos);
    if (this.raid && dP > 14) { const b = nearestBuilding(this.pos); if (b) target = b; }
    if (P.dead) target = PLAZA;
    const to = target.clone().sub(this.pos).setY(0); const dist = to.length();
    const want = dist > (target === P.pos ? 1.4 : 3.5) ? to.normalize().multiplyScalar(this.speed) : new THREE.Vector3();
    this.vel.x = damp(this.vel.x, want.x, 6, dt); this.vel.z = damp(this.vel.z, want.z, 6, dt);
    this.vel.y -= 20 * dt;
    this.pos.addScaledVector(this.vel, dt);
    for (const c of G.colliders) { if (c.off || c.r < 1.5) continue; const dx = this.pos.x - c.x, dz = this.pos.z - c.z, d = Math.hypot(dx, dz); if (d < c.r + this.r && d > .01) { this.pos.x = c.x + dx / d * (c.r + this.r); this.pos.z = c.z + dz / d * (c.r + this.r); } }
    const gh = Math.max(groundAt(this.pos.x, this.pos.z), waveH(this.pos.x, this.pos.z, G.time) - 1.2);
    if (this.pos.y < gh) { this.pos.y = gh; this.vel.y = 0; }
    if (want.lengthSq() > .01) this.yaw = Math.atan2(want.x, want.z);
    this.mesh.position.copy(this.pos); this.mesh.rotation.y = damp(this.mesh.rotation.y, this.yaw, 10, dt);
    this.build.anim(this.t, Math.hypot(this.vel.x, this.vel.z), this.attackT);
    // attaque
    if (target === P.pos && dist < 1.9 && !P.dead) {
      this.attackT += dt;
      if (this.attackT > .65) { this.attackT = -.4; if (this.pos.distanceTo(P.pos) < 2.3) hurt(this.dmg * (1 + G.zone * .4), this.pos); }
    } else if (this.raid && target !== P.pos && dist < 4) { this.attackT += dt; if (this.attackT > 1) { this.attackT = 0; target.userData?.hit?.(); } }
    else this.attackT = Math.max(0, this.attackT - dt);
    // flash
    this.flash = Math.max(0, this.flash - dt * 6);
    this.build.mats.forEach(m => m.emissive && m.emissive.setRGB(this.flash, this.flash, this.flash));
    // barre de vie
    this.bar.visible = this.hp < this.maxHp; this.bar.position.copy(this.pos).setY(this.pos.y + (this.kind === 'draugr' ? 2.4 : 1.3)); this.bar.quaternion.copy(G.camera.quaternion);
    const k = Math.max(0, this.hp / this.maxHp); this.bar.userData.fg.scale.x = k; this.bar.userData.fg.position.x = -(1 - k) / 2;
  }
}

function nearestBuilding(p) {
  let best = null, bd = 1e9;
  for (const k in W.plots) { const pl = W.plots[k]; if (!pl.mesh || pl.water) continue; const d = p.distanceTo(pl.pos); if (d < bd) { bd = d; best = pl.pos; } }
  return best;
}

function buildDraugr() {
  const root = new THREE.Group(); const mats = [];
  const skinC = 0x8fa898, cloth = pick([0x2f4a52, 0x4a3a2a, 0x3a3a4a]);
  const torso = boxM(.55, .7, .32, cloth); torso.position.y = 1.15; root.add(torso);
  const belt = boxM(.57, .1, .34, 0x2a1a10); belt.position.y = .85; root.add(belt);
  const headG = new THREE.Group(); headG.position.y = 1.72; root.add(headG);
  const head = boxM(.36, .38, .34, skinC); headG.add(head);
  for (const x of [-.08, .08]) { const e = boxM(.07, .05, .02, 0x00ffb0, 0x00ffb0); e.position.set(x, .03, .175); headG.add(e); }
  const beard = boxM(.3, .18, .08, 0x9a9a8a); beard.position.set(0, -.18, .17); headG.add(beard);
  const helm = spawnCentered(pick(['SM_Helmet_01_A', 'SM_Helmet_02_A', 'SM_Helmet_03_A'])); helm.scale.setScalar(1.6); helm.position.y = .2; headG.add(helm);
  const legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(-.14, .8, 0); legR.position.set(.14, .8, 0);
  for (const l of [legL, legR]) { const m = boxM(.2, .8, .22, 0x2a2a2a); m.position.y = -.4; l.add(m); root.add(l); }
  const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-.38, 1.45, 0); armR.position.set(.38, 1.45, 0);
  for (const a of [armL, armR]) { const m = boxM(.17, .65, .18, skinC); m.position.y = -.3; a.add(m); root.add(a); }
  const axe = spawnCentered(pick(['WP_Axe_01_A', 'WP_Axe_03_A', 'WP_Sword_01_A'])); axe.scale.setScalar(1.1); axe.position.set(0, -.62, .25); axe.rotation.x = Math.PI / 2; armR.add(axe);
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; if (o.material && !mats.includes(o.material) && o.material.emissive && o.material.emissiveIntensity === 0) { o.material = o.material.clone(); o.material.emissiveIntensity = 1; mats.push(o.material); } } });
  return { root, mats, anim(t, sp, atk) {
    const w = Math.sin(t * sp * 2.4) * Math.min(1, sp / 2) * .7;
    legL.rotation.x = w; legR.rotation.x = -w; armL.rotation.x = -w * .8 - .2; armR.rotation.x = atk > 0 ? -atk * 3.5 : w * .8 - .3;
    headG.rotation.z = Math.sin(t * 1.3) * .1; root.children[0].rotation.y = Math.sin(t * 2) * .05;
  } };
}
function buildCrab() {
  const root = new THREE.Group(); const mats = [];
  const shell = boxM(1.1, .4, .8, 0xd8502a); shell.position.y = .45; root.add(shell);
  const top = boxM(.8, .15, .6, 0xff7a4a); top.position.y = .7; root.add(top);
  for (const x of [-.2, .2]) { const st = boxM(.05, .25, .05, 0xd8502a); st.position.set(x, .8, .35); root.add(st); const e = boxM(.1, .1, .1, 0x111111); e.position.set(x, .95, .35); root.add(e); }
  const legs = [];
  for (let i = 0; i < 6; i++) { const side = i < 3 ? -1 : 1; const g = new THREE.Group(); g.position.set(.5 * side, .4, -.25 + (i % 3) * .25); const l = boxM(.5, .08, .08, 0xb8401a); l.position.x = .25 * side; l.rotation.z = -.6 * side; g.add(l); root.add(g); legs.push(g); }
  const claws = [];
  for (const side of [-1, 1]) { const g = new THREE.Group(); g.position.set(.45 * side, .5, .45); const c = boxM(.35, .28, .4, 0xff6a3a); c.position.z = .2; g.add(c); const p = boxM(.12, .1, .3, 0xff8a5a); p.position.set(0, .15, .25); g.add(p); root.add(g); claws.push(g); }
  root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissiveIntensity = 1; mats.push(o.material); } });
  return { root, mats, anim(t, sp, atk) { legs.forEach((l, i) => l.rotation.x = Math.sin(t * 16 + i) * .4 * Math.min(1, sp)); claws.forEach((c, i) => c.rotation.x = Math.sin(t * 5 + i) * .3 - (atk > 0 ? atk * 1.5 : 0)); root.children[0].position.y = .45 + Math.abs(Math.sin(t * 16)) * .04 * Math.min(1, sp); } };
}

export function spawnEnemy(kind, pos, opts) { const e = new Enemy(kind, pos, opts); G.enemies.push(e); return e; }

// créature pêchée : apparaît depuis l'eau près de la rive
export function spawnCreature(c, at) {
  const dir = P.pos.clone().sub(at).setY(0).normalize();
  const p = at.clone(); for (let i = 0; i < 60 && groundAt(p.x, p.z) < -.6; i++) p.addScaledVector(dir, 1);
  p.y = groundAt(p.x, p.z);
  splash(p.x, p.z, 1.5); sfx('bigsplash');
  const e = spawnEnemy(c.creature, p, { fromWater: true, reward: c.v * (1 + c.stars * .2) });
  dmgText(p.clone().setY(p.y + 2.5), c.name.toUpperCase() + ' !', '#ff7a5a', true);
}

// ---------- Raids ----------
export function startRaid() {
  const n = clamp(3 + G.zone + Math.floor((G.slot?.rebirths || 0) / 2), 3, 9);
  sfx('horn'); emit('raid', n);
  for (let i = 0; i < n; i++) {
    setTimeout(() => {
      if (G.state === 'menu') return;
      const a = Math.PI * .5 + rand(-1.1, 1.1); let x = Math.cos(a) * 50, z = Math.sin(a) * 50 + 6;
      for (let r = 50; r > 20 && groundAt(x, z) < .2; r -= 1) { x = Math.cos(a) * r; z = Math.sin(a) * r + 6; }
      splash(x, z, 1);
      spawnEnemy('draugr', new THREE.Vector3(x, groundAt(x, z), z), { raid: true, fromWater: true });
    }, i * 900);
  }
}

// ---------- Boss ----------
export function startBoss(c, at) {
  if (C.boss) return;
  // place le boss en eau profonde, pas trop loin du joueur
  const dir = at.clone().sub(P.pos).setY(0).normalize(); const p = P.pos.clone().setY(0);
  let dist = 12; for (; dist < 60; dist++) { const q = p.clone().addScaledVector(dir, dist); if (groundAt(q.x, q.z) < -3) break; }
  const center = p.addScaledVector(dir, dist + 4);
  C.boss = c.boss === 'kraken' ? new Kraken(center, c) : new Serpent(center, c);
  G.enemies.push(C.boss); emit('bossStart', C.boss); sfx('horn');
}

class Kraken {
  constructor(center, c) {
    this.boss = true; this.name = 'LE KRAKEN'; this.c = c; this.center = center; this.t = 0; this.timer = 90;
    this.maxHp = 1800 * zscale(); this.hp = this.maxHp; this.dead = false; this.flash = 0;
    const purple = new THREE.MeshLambertMaterial({ color: 0x8a2a6a, flatShading: true, emissive: 0, emissiveIntensity: 1 });
    this.mat = purple; this.root = new THREE.Group(); this.root.position.copy(center); G.scene.add(this.root);
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2, 1), purple); head.scale.set(1, 1.35, 1); head.castShadow = true; this.root.add(head); this.head = head;
    const eyeM = new THREE.MeshBasicMaterial({ color: 0xffe14a, toneMapped: false });
    this.eyes = [];
    for (const x of [-1.2, 1.2]) { const e = new THREE.Mesh(new THREE.BoxGeometry(.8, .8, .3), eyeM); e.position.set(x, .4, 2.9); head.add(e); const pu = new THREE.Mesh(new THREE.BoxGeometry(.25, .6, .32), new THREE.MeshBasicMaterial({ color: 0x000000 })); pu.position.z = .02; e.add(pu); this.eyes.push(e); }
    this.tent = [];
    for (let i = 0; i < 6; i++) {
      const segs = []; const g = new THREE.Group(); const a = (i / 6) * Math.PI * 2;
      g.position.set(Math.cos(a) * 5, -1, Math.sin(a) * 5); this.root.add(g);
      let parent = g;
      for (let s = 0; s < 12; s++) { const sz = .9 - s * .06; const m = new THREE.Mesh(new THREE.BoxGeometry(sz, 1.1, sz), purple); m.position.y = s === 0 ? 0 : 1.0; m.castShadow = true; parent.add(m); segs.push(m); parent = m; if (s % 2 === 0) { const sucker = new THREE.Mesh(new THREE.BoxGeometry(sz * .5, .3, .15), new THREE.MeshLambertMaterial({ color: 0xffb0d0 })); sucker.position.z = sz / 2; m.add(sucker); } }
      this.tent.push({ g, segs, a, phase: rand(0, 6), slam: 0, slamT: rand(2, 6), target: new THREE.Vector3(), hp: 1 });
    }
    this.rise = 0; splash(center.x, center.z, 3); sfx('bigsplash'); P.trauma = 1;
  }
  hitboxes() {
    const out = [{ p: this.head.getWorldPosition(new THREE.Vector3()), r: 3.6, mult: 1 }];
    for (const tt of this.tent) { if (tt.slam > .3) { const tip = tt.segs[8].getWorldPosition(new THREE.Vector3()); out.push({ p: tip, r: 2.2, mult: 1.6 }); } }
    return out;
  }
  damage(d, dir, at) {
    if (this.dead) return; d = Math.round(d); this.hp -= d; this.flash = 1;
    dmgText(at.clone().add(new THREE.Vector3(0, 1, 0)), '' + d, '#ffd34a', d > this.maxHp * .05);
    burst(at.x, at.y, at.z, 14, { color: [0xff4aa0, 0x8a2a6a], speed: 5, up: 5, size: .16 });
    if (this.hp <= 0) this.die();
  }
  die() {
    this.dead = true; G.scene.remove(this.root); C.boss = null; sfx('legend'); P.trauma = 1;
    for (let i = 0; i < 6; i++) setTimeout(() => { splash(this.center.x + rand(-5, 5), this.center.z + rand(-5, 5), 3); burst(this.center.x, 3, this.center.z, 50, { color: [0xff4aa0, 0xffd34a, 0xffffff], speed: 12, up: 14, size: .3, glow: 1.6 }); }, i * 180);
    coinFountain(P.pos.clone().add(new THREE.Vector3(0, 2, 0)), 30);
    emit('bossEnd', this, true);
  }
  escape() { this.dead = true; G.scene.remove(this.root); C.boss = null; splash(this.center.x, this.center.z, 3); emit('bossEnd', this, false); }
  update(dt) {
    if (this.dead) return; this.t += dt; this.timer -= dt; if (this.timer <= 0) return this.escape();
    this.rise = Math.min(1, this.rise + dt * .5);
    this.root.position.y = lerp(-8, -1.2, easeOut(this.rise)) + Math.sin(this.t * 1.2) * .4;
    this.head.rotation.y = Math.atan2(P.pos.x - this.center.x, P.pos.z - this.center.z) * .0 + Math.sin(this.t * .5) * .2;
    const look = Math.atan2(P.pos.x - this.center.x, P.pos.z - this.center.z); this.root.rotation.y = damp(this.root.rotation.y, look, 2, dt);
    this.eyes.forEach(e => e.scale.y = Math.sin(this.t * 2.5) > .97 ? .1 : 1);
    this.flash = Math.max(0, this.flash - dt * 5); this.mat.emissive.setRGB(this.flash * .8, this.flash * .3, this.flash * .5);
    for (const tt of this.tent) {
      tt.slamT -= dt;
      if (tt.slamT <= 0 && tt.slam === 0 && this.rise >= 1) { tt.slam = .001; tt.target.copy(P.pos); ring(P.pos.x, P.pos.z, 0xff2a2a, 3, 1.2, groundAt(P.pos.x, P.pos.z) + .1); sfx('whistle'); }
      if (tt.slam > 0) {
        tt.slam += dt;
        if (tt.slam > 1.0 && !tt.hitDone) { tt.hitDone = true; P.trauma = .8; burst(tt.target.x, groundAt(tt.target.x, tt.target.z) + .2, tt.target.z, 30, { color: [0x8a2a6a, 0xdff6ff], speed: 6, up: 8, size: .18 }); sfx('bigsplash'); if (P.pos.distanceTo(tt.target) < 3.2) hurt(22 * (1 + G.zone * .4), tt.target); }
        if (tt.slam > 3.2) { tt.slam = 0; tt.hitDone = false; tt.slamT = rand(2.5, 6); }
      }
      // pose : ondulation ou frappe vers la cible
      const k = tt.slam > 0 ? (tt.slam < 1 ? easeOut(tt.slam) : tt.slam < 2.4 ? 1 : 1 - (tt.slam - 2.4) / .8) : 0;
      const local = this.root.worldToLocal(tt.target.clone());
      const dx = local.x - tt.g.position.x, dz = local.z - tt.g.position.z; const yawT = Math.atan2(dx, dz); const dist = Math.hypot(dx, dz);
      tt.g.rotation.y = lerp(tt.a, yawT, k);
      tt.segs.forEach((s, i) => {
        const wave = Math.sin(this.t * 2 + tt.phase + i * .5) * .25;
        const bend = k * (i < 2 ? -.1 : (dist > 9 ? .19 : .24));
        s.rotation.x = lerp(wave, bend, k); s.rotation.z = (1 - k) * Math.cos(this.t * 1.6 + tt.phase + i * .4) * .15;
      });
    }
  }
}
class Serpent {
  constructor(center, c) {
    this.boss = true; this.name = 'JÖRMUNGANDR'; this.c = c; this.center = center; this.t = 0; this.timer = 100;
    this.maxHp = 2400 * zscale(); this.hp = this.maxHp; this.dead = false; this.flash = 0;
    this.mat = new THREE.MeshLambertMaterial({ color: 0x2a8a5a, flatShading: true, emissive: 0, emissiveIntensity: 1 });
    const belly = new THREE.MeshLambertMaterial({ color: 0xd8e08a, flatShading: true });
    this.segs = []; this.trail = [];
    for (let i = 0; i < 34; i++) {
      const s = 1.6 - i * .03; const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s * 1.2), i === 0 ? this.mat : this.mat); m.castShadow = true;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(.1, s * .5, s * .7), belly); fin.position.y = s * .6; m.add(fin);
      G.scene.add(m); this.segs.push(m);
    }
    const head = this.segs[0]; head.scale.set(1.5, 1.2, 1.8);
    const eyeM = new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false });
    for (const x of [-.5, .5]) { const e = new THREE.Mesh(new THREE.BoxGeometry(.25, .2, .1), eyeM); e.position.set(x, .35, .85); head.add(e); }
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.2, .3, 1.2), belly); jaw.position.set(0, -.55, .4); head.add(jaw); this.jaw = jaw;
    this.headPos = center.clone().setY(-4); this.phase = 'circle'; this.phaseT = 0; this.ang = 0; this.lungeFrom = new THREE.Vector3(); this.lungeTo = new THREE.Vector3();
    for (let i = 0; i < 400; i++) this.trail.push(this.headPos.clone());
    splash(center.x, center.z, 3); P.trauma = 1;
  }
  hitboxes() { return [{ p: this.segs[0].position.clone(), r: 2.2, mult: this.phase === 'stuck' ? 2.5 : 1 }, { p: this.segs[6].position.clone(), r: 1.6, mult: .6 }]; }
  damage(d, dir, at) { if (this.dead) return; d = Math.round(d); this.hp -= d; this.flash = 1; dmgText(at.clone().add(new THREE.Vector3(0, 1, 0)), '' + d, '#7dffc0', d > this.maxHp * .05); burst(at.x, at.y, at.z, 14, { color: [0x2a8a5a, 0xd8e08a], speed: 5, up: 5, size: .16 }); if (this.hp <= 0) this.die(); }
  die() { this.dead = true; this.segs.forEach((s, i) => { G.scene.remove(s); if (i % 3 === 0) { const m = s.clone(); addDebris(m, new THREE.Vector3(rand(-6, 6), rand(6, 14), rand(-6, 6)), new THREE.Vector3(rand(-5, 5), rand(-5, 5), rand(-5, 5)), 4); } }); C.boss = null; sfx('legend'); P.trauma = 1; coinFountain(P.pos.clone().add(new THREE.Vector3(0, 2, 0)), 30); emit('bossEnd', this, true); }
  escape() { this.dead = true; this.segs.forEach(s => G.scene.remove(s)); C.boss = null; emit('bossEnd', this, false); }
  update(dt) {
    if (this.dead) return; this.t += dt; this.timer -= dt; this.phaseT += dt; if (this.timer <= 0) return this.escape();
    const c = this.center; const toP = P.pos.clone().sub(c).setY(0); const baseAng = Math.atan2(toP.z, toP.x);
    if (this.phase === 'circle') {
      this.ang += dt * .9; const R = 11;
      const tx = c.x + Math.cos(this.ang) * R, tz = c.z + Math.sin(this.ang) * R; const ty = Math.sin(this.t * 2.2) * 3.2 + .5;
      this.headPos.x = damp(this.headPos.x, tx, 3, dt); this.headPos.z = damp(this.headPos.z, tz, 3, dt); this.headPos.y = damp(this.headPos.y, ty, 3, dt);
      if (this.phaseT > 5) { this.phase = 'rear'; this.phaseT = 0; sfx('whistle'); }
    } else if (this.phase === 'rear') {
      this.headPos.y = damp(this.headPos.y, 9, 3, dt); this.jaw.rotation.x = .6;
      if (this.phaseT > 1.3) { this.phase = 'lunge'; this.phaseT = 0; this.lungeFrom.copy(this.headPos); this.lungeTo.copy(P.pos).setY(groundAt(P.pos.x, P.pos.z) + .8); ring(P.pos.x, P.pos.z, 0xff2a2a, 3.5, 1, groundAt(P.pos.x, P.pos.z) + .1); }
    } else if (this.phase === 'lunge') {
      const k = Math.min(1, this.phaseT / .55); this.headPos.copy(this.lungeFrom).lerp(this.lungeTo, k * k); this.headPos.y += Math.sin(k * Math.PI) * 2;
      if (k >= 1) { this.phase = 'stuck'; this.phaseT = 0; P.trauma = .9; sfx('bigsplash'); burst(this.headPos.x, this.headPos.y, this.headPos.z, 40, { color: [0x9a8a60, 0x2a8a5a], speed: 7, up: 9, size: .2 }); if (P.pos.distanceTo(this.lungeTo) < 3.5) hurt(28 * (1 + G.zone * .4), this.lungeTo); dmgText(this.headPos.clone().add(new THREE.Vector3(0, 2, 0)), 'FRAPPE LA TÊTE !', '#ffd34a', true); }
    } else if (this.phase === 'stuck') {
      this.jaw.rotation.x = Math.sin(this.t * 10) * .3 + .3;
      if (this.phaseT > 2.4) { this.phase = 'circle'; this.phaseT = 0; this.ang = baseAng + Math.PI; }
    }
    this.trail.unshift(this.headPos.clone()); this.trail.length = 400;
    this.segs.forEach((s, i) => {
      const p = this.trail[Math.min(399, i * 5)]; s.position.copy(p);
      const n = this.trail[Math.min(399, i * 5 + 2)]; if (n.distanceToSquared(p) > 1e-4) s.lookAt(i === 0 ? p.clone().add(p.clone().sub(n)) : n.clone().multiplyScalar(-1).add(p.clone().multiplyScalar(2)));
      if (s.position.y < .3 && Math.random() < .03) splash(s.position.x, s.position.z, .4);
    });
    this.flash = Math.max(0, this.flash - dt * 5); this.mat.emissive.setRGB(this.flash, this.flash, this.flash * .5);
  }
}
const easeOut = t => 1 - Math.pow(1 - t, 3);

export const _debugShoot = (from, vel, kind = 'arrow', charge = .2) => { const m = spawnCentered('WP_Arrow_01'); addProjectile(m, from, vel, 10, kind, shotMeta(kind, charge)); };
export function updateCombat(dt) {
  updateProjectiles(dt);
  for (const e of G.enemies) e.update(dt);
  G.enemies = G.enemies.filter(e => !e.dead);
}
export function clearEnemies() {
  for (const e of G.enemies) { if (e.mesh) G.scene.remove(e.mesh); if (e.bar) G.scene.remove(e.bar); if (e.root) G.scene.remove(e.root); if (e.segs) e.segs.forEach(s => G.scene.remove(s)); }
  G.enemies = []; C.boss = null;
  for (const p of projectiles) G.scene.remove(p.mesh); projectiles.length = 0;
}
