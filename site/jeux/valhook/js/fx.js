// Effets : particules voxel, anneaux d'eau, textes flottants, pièces volantes, débris
import { THREE, G, rand, clamp } from './core.js';
import { spawn } from './assets.js';

const MAX = 1400;
let inst, data = [], ringPool = [], dmgLayer, debris = [], coins = [];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();

export function initFX(scene) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false, fog: true });
  inst = new THREE.InstancedMesh(geo, mat, MAX); inst.frustumCulled = false;
  inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  inst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  for (let i = 0; i < MAX; i++) { data.push({ life: 0 }); _m.makeScale(0, 0, 0); inst.setMatrixAt(i, _m); }
  inst.renderOrder = 5; scene.add(inst);
  for (let i = 0; i < 24; i++) {
    const r = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    r.rotation.x = -Math.PI / 2; r.visible = false; r.userData.life = 0; scene.add(r); ringPool.push(r);
  }
  dmgLayer = document.getElementById('dmg-layer');
}
let cursor = 0;
export function particle(o) {
  const dens = G.settings ? G.settings.particles : 1;
  if (o.optional && Math.random() > dens) return;
  for (let k = 0; k < MAX; k++) {
    cursor = (cursor + 1) % MAX; const d = data[cursor];
    if (d.life <= 0 || k === MAX - 1) {
      d.x = o.x; d.y = o.y; d.z = o.z; d.vx = o.vx || 0; d.vy = o.vy || 0; d.vz = o.vz || 0;
      d.life = d.max = o.life || 1; d.size = o.size || .15; d.g = o.g ?? 9.8; d.drag = o.drag ?? .5;
      d.rx = rand(0, 6); d.ry = rand(0, 6); d.spin = o.spin ?? rand(-6, 6); d.shrink = o.shrink ?? true;
      d.floor = o.floor ?? -1e9; d.bounce = o.bounce ?? 0;
      _c.set(o.color ?? 0xffffff); d.r = _c.r; d.gg = _c.g; d.b = _c.b; d.glow = o.glow || 1;
      return;
    }
  }
}
export function burst(x, y, z, n, o = {}) {
  const dens = G.settings ? G.settings.particles : 1;
  n = Math.ceil(n * dens);
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), sp = rand(o.minSpeed ?? 1, o.speed ?? 5), up = rand(o.upMin ?? 1, o.up ?? 6);
    particle({ x: x + rand(-.1, .1), y, z: z + rand(-.1, .1), vx: Math.cos(a) * sp, vy: up, vz: Math.sin(a) * sp,
      life: rand(.5, 1) * (o.life ?? 1), size: rand(.6, 1.2) * (o.size ?? .15), color: Array.isArray(o.color) ? o.color[i % o.color.length] : o.color ?? 0xffffff,
      g: o.g ?? 12, drag: o.drag ?? .8, floor: o.floor, bounce: o.bounce, glow: o.glow });
  }
}
export function splash(x, z, power = 1, color = 0xdff6ff) {
  burst(x, 0.05, z, 18 * power, { color: [color, 0xffffff, 0xb6e4ff], speed: 3 * power, up: 7 * power, upMin: 3, size: .16, life: .9, floor: -.2 });
  ring(x, z, color, 2.5 * power, .9);
  setTimeout(() => ring(x, z, color, 4 * power, 1.2), 120);
}
export function ring(x, z, color = 0xffffff, size = 3, life = 1, y = .06) {
  const r = ringPool.find(r => r.userData.life <= 0) || ringPool[0];
  r.position.set(x, y, z); r.material.color.set(color); r.userData.life = r.userData.max = life; r.userData.size = size; r.visible = true; r.scale.setScalar(.1);
}

export function dmgText(pos3, text, color = '#fff', big = false) {
  if (!G.settings.damageNumbers && !big) return;
  const el = document.createElement('div'); el.className = 'dmg' + (big ? ' big' : ''); el.textContent = text; el.style.color = color;
  dmgLayer.appendChild(el);
  const p = pos3.clone(); const vx = rand(-1, 1); let t = 0;
  const step = () => {
    t += G.rdt; p.y += G.rdt * 1.6; p.x += vx * G.rdt * .5;
    const v = p.clone().project(G.camera);
    if (v.z > 1) el.style.opacity = 0; else {
      el.style.left = ((v.x * .5 + .5) * innerWidth) + 'px'; el.style.top = ((-v.y * .5 + .5) * innerHeight) + 'px';
      el.style.opacity = clamp(1.4 - t, 0, 1); el.style.transform = `translate(-50%,-50%) scale(${t < .15 ? .6 + t * 4 : 1.2 - Math.min(.3, t * .2)})`;
    }
    if (t < 1.5) requestAnimationFrame(step); else el.remove();
  };
  step();
}

// Débris physiques (corps de draugr qui explosent, morceaux)
export function addDebris(mesh, vel, spin, life = 3) {
  G.scene.add(mesh); debris.push({ mesh, vel, spin, life, max: life });
}
// Pièces 3D qui volent vers le joueur
export function coinFountain(pos, n = 10) {
  n = Math.min(n, 30);
  for (let i = 0; i < n; i++) {
    const c = spawn('SM_Coin_01', { shadow: false }); c.scale.setScalar(6);
    c.position.copy(pos);
    coins.push({ mesh: c, vel: new THREE.Vector3(rand(-3, 3), rand(5, 9), rand(-3, 3)), t: 0, delay: i * .03 });
    G.scene.add(c);
  }
}

export function updateFX(dt) {
  let any = false;
  for (let i = 0; i < MAX; i++) {
    const d = data[i]; if (d.life <= 0) continue; any = true;
    d.life -= dt;
    if (d.life <= 0) { _m.makeScale(0, 0, 0); inst.setMatrixAt(i, _m); continue; }
    d.vy -= d.g * dt; const dr = Math.exp(-d.drag * dt); d.vx *= dr; d.vz *= dr; d.vy *= Math.exp(-d.drag * .3 * dt);
    d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
    if (d.y < d.floor) { d.y = d.floor; if (d.bounce) { d.vy = -d.vy * d.bounce; d.vx *= .7; d.vz *= .7; } else { d.vx = d.vz = d.vy = 0; } }
    d.rx += d.spin * dt; d.ry += d.spin * .7 * dt;
    const k = d.life / d.max; const s = d.shrink ? d.size * Math.min(1, k * 1.6) : d.size;
    _p.set(d.x, d.y, d.z); _q.setFromEuler(_e.set(d.rx, d.ry, 0)); _s.set(s, s, s);
    _m.compose(_p, _q, _s); inst.setMatrixAt(i, _m);
    inst.instanceColor.setXYZ(i, d.r * d.glow, d.gg * d.glow, d.b * d.glow);
  }
  inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
  for (const r of ringPool) {
    if (r.userData.life <= 0) continue; r.userData.life -= dt;
    const k = 1 - r.userData.life / r.userData.max;
    r.scale.setScalar(.2 + k * r.userData.size); r.material.opacity = (1 - k) * .7;
    if (r.userData.life <= 0) r.visible = false;
  }
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i]; d.life -= dt;
    d.vel.y -= 14 * dt; d.mesh.position.addScaledVector(d.vel, dt);
    d.mesh.rotation.x += d.spin.x * dt; d.mesh.rotation.y += d.spin.y * dt; d.mesh.rotation.z += d.spin.z * dt;
    const gh = G.groundAt ? G.groundAt(d.mesh.position.x, d.mesh.position.z) : 0;
    if (d.mesh.position.y < gh + .15) { d.mesh.position.y = gh + .15; d.vel.y *= -.35; d.vel.x *= .6; d.vel.z *= .6; d.spin.multiplyScalar(.6); }
    if (d.life < .6) d.mesh.scale.multiplyScalar(Math.pow(.02, dt));
    if (d.life <= 0) { G.scene.remove(d.mesh); debris.splice(i, 1); }
  }
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i]; if (c.delay > 0) { c.delay -= dt; continue; } c.t += dt;
    if (c.t < .45) { c.vel.y -= 18 * dt; c.mesh.position.addScaledVector(c.vel, dt); }
    else {
      const target = G.camera.position.clone().add(new THREE.Vector3(0, -.6, 0));
      c.mesh.position.lerp(target, 1 - Math.exp(-9 * dt));
      if (c.mesh.position.distanceTo(target) < .6) { G.scene.remove(c.mesh); coins.splice(i, 1); import('./audio.js').then(a => a.sfx('coin')); continue; }
    }
    c.mesh.rotation.y += dt * 12; c.mesh.rotation.x += dt * 5;
  }
}
