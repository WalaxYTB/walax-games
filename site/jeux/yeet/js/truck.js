/* Yeet Express v2 — delivery truck: crew cab with 4 seats, interior, steering + arms, rear doors, cargo bed, driving physics */
(function () {
  const Y = window.Y, { V, clamp, R } = Y;
  const scene = Y.scene;
  const T = Y.truck = { pos: V(), yaw: 0, speed: 0, steer: 0, wheelRot: 0, fuel: 60, fuelMax: 60, seat: null, rearOpen: false, rearT: 0, bed: [], ladder: false, lights: false, horn: 0 };
  const g = new THREE.Group(); scene.add(g); T.group = g;
  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
  const paint = T.paintMat = lam('#ff8a00', { map: Y.pixTex('metal') });
  const M = { dark: lam('#2b2f36'), plastic: lam('#3a3f48'), seat: lam('#5b6b80', { map: Y.pixTex('plain') }), chrome: lam('#cfd6de'), tire: lam('#1d1d1f'), rim: lam('#bdc3c7'),
    glass: new THREE.MeshLambertMaterial({ color: '#bfe6ff', transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide }), head: lam('#fff6c8', { emissive: '#fff1a0' }), tail: lam('#e74c3c', { emissive: '#7a0d0d' }),
    floor: lam('#30343b', { map: Y.pixTex('metal') }), wood: lam('#c9a26b', { map: Y.pixTex('wood') }), white: lam('#f4f4f4', { map: Y.pixTex('metal') }) };
  T.M = M;
  function part(geo, mat, x, y, z, parent, cast) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast !== false; m.receiveShadow = true; (parent || g).add(m); return m; }
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  /* chassis & hood */
  part(B(2.3, .4, 7.3), M.dark, 0, .78, -.05);
  part(B(2.45, .95, 1.15), paint, 0, 1.35, 3.85); part(B(2.5, .35, .3), M.chrome, 0, .95, 4.5); part(B(1.6, .5, .08), M.dark, 0, 1.3, 4.44);
  for (const s of [-1, 1]) { part(B(.45, .25, .08), M.head, s * .85, 1.55, 4.44, g, false); part(B(.42, .15, .06), M.tail, s * .92, .86, -4.23, g, false); part(B(.2, .08, .05), lam('#ffb347', { emissive: '#7a4a00' }), s * .5, .86, -4.23, g, false); }
  /* cab shell (hollow): floor, roof, back wall, pillars, lower sides */
  part(B(2.4, .1, 3), M.floor, 0, 1.02, 1.95);
  part(B(2.5, .12, 3.1), paint, 0, 2.95, 1.95);
  part(B(2.5, 1.95, .12), paint, 0, 1.98, .43);
  part(B(1.2, .55, .13), M.glass, 0, 2.35, .43, g, false);
  for (const s of [-1, 1]) { part(B(.12, 1.95, .12), paint, s * 1.2, 1.98, 3.3); part(B(.12, 1.95, .14), paint, s * 1.2, 1.98, 2.05); part(B(.12, .9, .4), paint, s * 1.2, 1.4, .62); }
  /* windshield (tilted) */
  { const ws = part(B(2.3, 1.25, .05), M.glass, 0, 2.3, 3.42, g, false); ws.rotation.x = -.2; part(B(2.4, .12, .14), paint, 0, 2.92, 3.3); }
  /* doors: front (hinge front) and rear (hinge front) per side */
  T.doors = [];
  function door(side, z0, z1, front) {
    const p = new THREE.Group(); p.position.set(side * 1.22, 0, z1); g.add(p); const len = z1 - z0;
    part(B(.1, .85, len), paint, 0, 1.42, -len / 2, p); part(B(.06, .9, len - .15), M.glass, 0, 2.3, -len / 2, p, false); part(B(.1, .08, len), paint, 0, 2.78, -len / 2, p);
    part(B(.05, .08, .25), M.chrome, side * .06, 1.75, -len + .3, p, false);
    part(B(.04, .7, len - .2), M.plastic, -side * .06, 1.45, -len / 2, p, false);
    const d = { p, side, open: 0, t: 0, front }; T.doors.push(d); return d;
  }
  T.dFL = door(-1, 2.12, 3.25, true); T.dFR = door(1, 2.12, 3.25, true); T.dRL = door(-1, .5, 2.0, false); T.dRR = door(1, .5, 2.0, false);
  /* dashboard & controls */
  part(B(2.3, .55, .6), M.plastic, 0, 1.6, 3.05); part(B(2.3, .08, .7), M.dark, 0, 1.9, 3.02);
  const col = part(new THREE.CylinderGeometry(.04, .05, .5, 8), M.dark, -.55, 1.62, 2.88); col.rotation.x = 1.05;
  const wheel = new THREE.Group(); wheel.position.set(-.55, 1.74, 2.7); wheel.rotation.x = -1.05 + Math.PI / 2; g.add(wheel); T.wheelObj = wheel;
  { const rim = new THREE.Mesh(new THREE.TorusGeometry(.2, .03, 6, 18), M.dark); wheel.add(rim); const hub = new THREE.Mesh(B(.1, .1, .05), M.plastic); wheel.add(hub); for (const a of [0, 2.1, 4.2]) { const sp = new THREE.Mesh(B(.025, .2, .02), M.dark); sp.position.set(Math.sin(a) * .1, Math.cos(a) * .1, 0); sp.rotation.z = -a; wheel.add(sp); } const mark = new THREE.Mesh(B(.04, .04, .04), lam('#ff8a00')); mark.position.set(0, .2, 0); wheel.add(mark); }
  const gear = part(B(.05, .3, .05), M.chrome, -.05, 1.35, 2.75); part(B(.09, .09, .09), M.dark, -.05, 1.52, 2.75);
  /* gauge canvas */
  const gc = document.createElement('canvas'); gc.width = 128; gc.height = 64; const gx = gc.getContext('2d'); const gTex = new THREE.CanvasTexture(gc); gTex.magFilter = THREE.NearestFilter;
  { const gp = part(new THREE.PlaneGeometry(.55, .27), new THREE.MeshBasicMaterial({ map: gTex }), -.55, 1.84, 3.02, g, false); gp.rotation.x = -.5; gp.rotation.y = Math.PI; gp.rotation.y = 0; gp.lookAt(-.55, 2.2, 2.3); }
  let gT = 0;
  function drawGauge() {
    gx.fillStyle = '#10161c'; gx.fillRect(0, 0, 128, 64); gx.fillStyle = '#7dff9a'; gx.font = 'bold 22px monospace'; gx.textAlign = 'left';
    gx.fillText(String(Math.round(Math.abs(T.speed) * 3.6)).padStart(3, ' '), 6, 26); gx.font = 'bold 10px monospace'; gx.fillText('KM/H', 52, 26);
    gx.fillStyle = '#ffd166'; gx.fillText('ESSENCE', 6, 46); gx.fillStyle = '#333'; gx.fillRect(56, 38, 64, 10); gx.fillStyle = T.fuel / T.fuelMax < .2 ? '#ff4d4d' : '#ffd166'; gx.fillRect(56, 38, 64 * T.fuel / T.fuelMax, 10);
    gx.fillStyle = T.lights ? '#5ce1ff' : '#334'; gx.fillRect(100, 8, 20, 10); gTex.needsUpdate = true;
  }
  /* seats: 2 front, 2 rear */
  T.seats = [];
  for (const [x, z, name] of [[-.55, 2.15, 'driver'], [.55, 2.15, 'front'], [-.55, .95, 'rearL'], [.55, .95, 'rearR']]) {
    part(B(.72, .18, .62), M.seat, x, 1.3, z); part(B(.72, .85, .16), M.seat, x, 1.8, z - .36); part(B(.4, .22, .12), M.seat, x, 2.35, z - .36);
    T.seats.push({ name, eye: V(x, 2.17, z - .25) });
  }
  /* cargo box */
  const CB = { x: 1.25, z0: -3.75, z1: .3, y0: 1.0, y1: 3.4 };
  part(B(2.5, .1, CB.z1 - CB.z0), M.wood, 0, CB.y0 + .02, (CB.z0 + CB.z1) / 2);
  part(B(2.6, .14, CB.z1 - CB.z0 + .1), paint, 0, CB.y1, (CB.z0 + CB.z1) / 2);
  for (const s of [-1, 1]) part(B(.1, CB.y1 - CB.y0, CB.z1 - CB.z0), M.white, s * 1.27, (CB.y0 + CB.y1) / 2, (CB.z0 + CB.z1) / 2);
  part(B(2.5, CB.y1 - CB.y0, .1), M.white, 0, (CB.y0 + CB.y1) / 2, CB.z1);
  part(B(2.6, .2, .5), M.dark, 0, .85, -3.95);
  /* logo */
  { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#ff8a00'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#ffffff'; x.font = 'bold 54px monospace'; x.textAlign = 'center'; x.fillText('YEET', 128, 52); x.font = 'bold 26px monospace'; x.fillStyle = '#2b1a0e'; x.fillText('EXPRESS', 128, 84);
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; const lm = new THREE.MeshBasicMaterial({ map: t });
    for (const s of [-1, 1]) { const p = part(new THREE.PlaneGeometry(2.6, 1), lm, s * 1.33, 2.4, -1.7, g, false); p.rotation.y = s * Math.PI / 2; } }
  /* rear doors */
  T.rear = [];
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 1.25, 0, CB.z0 - .05); g.add(p); part(B(1.25, CB.y1 - CB.y0, .08), M.white, -s * .625, (CB.y0 + CB.y1) / 2, 0, p); part(B(.08, .8, .06), M.chrome, -s * 1.1, 2.1, -.06, p, false); T.rear.push({ p, s }); }
  /* ladder on roof rack */
  T.roofLadder = new THREE.Group(); T.roofLadder.position.set(.6, 3.55, -1.6); g.add(T.roofLadder); T.roofLadder.visible = false;
  { for (const s of [-1, 1]) part(B(.06, .06, 4), M.chrome, s * .22, 0, 0, T.roofLadder); for (let i = 0; i < 9; i++) part(B(.44, .04, .04), M.chrome, 0, 0, -1.8 + i * .45, T.roofLadder); }
  /* wheels */
  T.wheels = [];
  const tg = new THREE.CylinderGeometry(.52, .52, .4, 14); tg.rotateZ(Math.PI / 2); const rg = new THREE.CylinderGeometry(.28, .28, .42, 8); rg.rotateZ(Math.PI / 2);
  for (const [x, z, f] of [[-1.15, 2.7, 1], [1.15, 2.7, 1], [-1.15, -2.4, 0], [1.15, -2.4, 0]]) { const p = new THREE.Group(); p.position.set(x, .52, z); g.add(p); const t = part(tg, M.tire, 0, 0, 0, p); part(rg, M.rim, 0, 0, 0, t); T.wheels.push({ p, t, f }); }
  /* headlight beams */
  T.beams = [];
  for (const s of [-1, 1]) { const l = new THREE.SpotLight('#fff3c0', 0, 40, .5, .5, 1.5); l.position.set(s * .85, 1.55, 4.5); const tgt = new THREE.Object3D(); tgt.position.set(s * .85, .5, 14); g.add(l, tgt); l.target = tgt; T.beams.push(l); }
  /* driver arms (world space) */
  const armMat = lam('#2e86de'), skin = lam('#f1c27d');
  T.arms = [0, 1].map(() => { const a = new THREE.Mesh(B(.085, .085, 1), armMat); const h = new THREE.Mesh(B(.11, .12, .13), skin); scene.add(a, h); a.visible = h.visible = false; return { a, h }; });
  T.setArmColor = (c, s) => { armMat.color.set(c); if (s) skin.color.set(s); };

  /* ---------- placement & helpers ---------- */
  T.place = (p, yaw) => { T.pos.copy(p); T.yaw = yaw; T.speed = 0; T.steer = 0; g.position.copy(p); g.rotation.y = yaw; g.updateMatrixWorld(true); };
  T.local = (x, y, z) => g.localToWorld(V(x, y, z));
  T.toLocal = p => g.worldToLocal(p.clone());
  T.forward = () => V(Math.sin(T.yaw), 0, Math.cos(T.yaw));
  /* bed slots: 2 cols x 4 rows x 2 high */
  T.slots = []; for (let h = 0; h < 2; h++) for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) T.slots.push(V(c ? .55 : -.55, CB.y0 + .3 + h * .62, -3.1 + r * .9));
  T.stow = (pkg) => { const i = T.bed.length; if (i >= T.slots.length) return false; T.bed.push(pkg); pkg.mesh.position.copy(T.slots[i]); pkg.mesh.rotation.set(0, R(-.15, .15), 0); g.add(pkg.mesh); return true; };
  T.unstow = () => { const pkg = T.bed.pop(); if (pkg) g.remove(pkg.mesh); return pkg; };
  T.take = (pkg) => { const i = T.bed.indexOf(pkg); if (i < 0) return null; T.bed.splice(i, 1); g.remove(pkg.mesh); T.restack(); return pkg; };
  T.restack = () => T.bed.forEach((p, i) => p.mesh.position.copy(T.slots[i]));
  /* push a cylinder out of the truck body (local OBB) */
  T.pushOut = (p, r, feet) => {
    if (feet > 3.5) return false; const l = T.toLocal(V(p.x, 1, p.z)); const hx = 1.28 + r, z0 = -3.85 - r, z1 = 4.5 + r;
    if (Math.abs(l.x) < hx && l.z > z0 && l.z < z1) {
      const ox = hx - Math.abs(l.x), oz0 = l.z - z0, oz1 = z1 - l.z; const m = Math.min(ox, oz0, oz1);
      if (m === ox) l.x = Math.sign(l.x || 1) * hx; else if (m === oz0) l.z = z0; else l.z = z1;
      const w = T.local(l.x, 1, l.z); p.x = w.x; p.z = w.z; return true;
    }
    return false;
  };
  /* ---------- cargo bay you can walk into (ramp when the rear doors are open) ---------- */
  const RAMP0 = -3.95, RAMP1 = -5.85, FLOOR = CB.y0 + .07;
  { const rp = new THREE.Group(); rp.position.set(0, FLOOR - .03, RAMP0); g.add(rp); const L = Math.hypot(RAMP0 - RAMP1, FLOOR); rp.rotation.x = -Math.atan2(FLOOR, RAMP0 - RAMP1);
    const plate = part(B(1.7, .06, L), M.dark, 0, -.03, -L / 2, rp); for (let i = 0; i < 7; i++) part(B(1.6, .03, .05), M.chrome || M.dark, 0, .01, -.15 - i * (L - .3) / 6, rp, false);
    rp.scale.z = .001; rp.visible = false; T.ramp = rp; }
  const rampY = z => FLOOR * clamp((z - RAMP1) / (RAMP0 - RAMP1), 0, 1);
  /* returns { ground, inside } and moves p (world) out of walls; works in truck-local space so it stays exact while the truck drives */
  T.walkCollide = (p, r, feet, head) => {
    const l = T.toLocal(V(p.x, 0, p.z)); const ly = feet - T.pos.y; const open = T.rearT > .65; let ground = null, inside = false;
    const inBay = ly > .55 && l.z > CB.z0 - .35 && l.z < CB.z1 + .2 && Math.abs(l.x) < 1.4;
    const onRamp = open && Math.abs(l.x) < .95 && l.z <= CB.z0 + .1 && l.z > RAMP1 - .2 && ly > rampY(l.z) - .45;
    if (inBay) {
      inside = true; l.x = clamp(l.x, -1.2 + r, 1.2 - r); l.z = Math.min(l.z, CB.z1 - .06 - r);
      if (!open) l.z = Math.max(l.z, CB.z0 + .08 + r); else if (l.z < CB.z0 + .05) l.x = clamp(l.x, -.85 + r * .3, .85 - r * .3);
      ground = l.z >= CB.z0 - .05 ? FLOOR : rampY(l.z);
      if (head != null && feet + head > CB.y1 - .05) T._ceil = true; else T._ceil = false;
    } else if (onRamp) { l.x = clamp(l.x, -.9 + r * .3, .9 - r * .3); ground = rampY(l.z); inside = l.z > CB.z0 - .9; }
    else { const w0 = V(p.x, 0, p.z); T.pushOut(w0, r, feet); p.x = w0.x; p.z = w0.z; return { ground: null, inside: false }; }
    const w = T.local(l.x, 0, l.z); p.x = w.x; p.z = w.z; return { ground: ground + T.pos.y, inside };
  };
  /* ---------- doors / rear anim ---------- */
  T.animDoors = dt => {
    for (const d of T.doors) { d.t += ((d.open ? 1 : 0) - d.t) * Math.min(1, dt * 10); d.p.rotation.y = d.side < 0 ? d.t * 1.15 : -d.t * 1.15; }
    T.rearT += ((T.rearOpen ? 1 : 0) - T.rearT) * Math.min(1, dt * 7); for (const r of T.rear) r.p.rotation.y = r.s * -T.rearT * 1.9;
    T.roofLadder.visible = T.ladder; if (T.ramp) { T.ramp.scale.z = Math.max(.001, T.rearT); T.ramp.visible = T.rearT > .02; }
  };
  /* ---------- driving ---------- */
  const circ = [V(), V(), V()];
  T.drive = (dt, input) => {
    const maxF = 24, maxR = 7, acc = 8, brake = 18;
    const hasFuel = T.fuel > 0;
    if (input.up && hasFuel) T.speed += (T.speed < 0 ? brake : acc * (1 - Math.max(0, T.speed) / maxF * .6)) * dt;
    else if (input.down) T.speed -= (T.speed > .5 ? brake : (hasFuel ? acc * .7 : 0)) * dt;
    else T.speed *= 1 - .55 * dt;
    if (input.hand) T.speed *= 1 - 3.5 * dt;
    T.speed = clamp(T.speed, -maxR, maxF); if (Math.abs(T.speed) < .03 && !input.up && !input.down) T.speed = 0;
    const target = ((input.left ? 1 : 0) - (input.right ? 1 : 0)) * (.55 - Math.min(.3, Math.abs(T.speed) / 60));
    T.steer += (target - T.steer) * Math.min(1, dt * (target ? 4 : 6));
    T.yaw += T.speed / 5.2 * Math.tan(T.steer) * dt * (input.hand && Math.abs(T.speed) > 6 ? 1.35 : 1);
    const f = T.forward(); T.pos.addScaledVector(f, T.speed * dt);
    T.fuel = Math.max(0, T.fuel - (Math.abs(T.speed) * .0075 + (input.up ? .01 : .002)) * dt);
    /* collisions: three circles along body */
    let hit = false; const zs = [-2.6, 0, 2.9];
    for (let k = 0; k < 3; k++) {
      circ[k].set(T.pos.x + f.x * zs[k], 0, T.pos.z + f.z * zs[k]); const before = circ[k].clone();
      if (Y.collideCyl(circ[k], 1.35, 0, 3)) { hit = true; T.pos.x += circ[k].x - before.x; T.pos.z += circ[k].z - before.z; }
    }
    if (hit) { if (Math.abs(T.speed) > 5) { Y.sfx('thud'); Y.shake && Y.shake(Math.min(.6, Math.abs(T.speed) / 25)); } T.speed *= -.25; }
    T.horn -= dt; if (input.horn && T.horn <= 0) { Y.sfx('horn'); T.horn = .55; }
  };
  T.update = (dt, driving, input) => {
    if (driving) T.drive(dt, input || {}); else T.speed *= 1 - 2 * dt;
    g.position.copy(T.pos); g.rotation.y = T.yaw;
    const lean = clamp(T.speed * T.steer * .02, -.06, .06); g.rotation.z = lean;
    T.wheelRot += T.speed * dt / .52; for (const w of T.wheels) { w.t.rotation.x = T.wheelRot; w.p.rotation.y = w.f ? T.steer : 0; }
    T.wheelObj.rotation.z = -T.steer * 3.2;
    gear.rotation.x = T.speed < -.2 ? .35 : T.speed > .2 ? -.25 : 0;
    T.animDoors(dt); g.updateMatrixWorld(true);
    gT -= dt; if (gT <= 0) { gT = .15; drawGauge(); }
    for (const b of T.beams) b.intensity = T.lights ? 1.6 : 0;
    Y.engine(driving && T.fuel > 0, Math.min(1, Math.abs(T.speed) / 24));
    /* arms on wheel */
    const show = T.seat === 'driver' && Y.player && !Y.player.transition;
    for (let i = 0; i < 2; i++) {
      const A = T.arms[i]; A.a.visible = A.h.visible = show && !(Y.player.lost && Y.player.lost[i ? 'armR' : 'armL']); if (!show) continue;
      const ang = (i ? -.55 : Math.PI + .55);
      const hand = wheel.localToWorld(V(Math.cos(ang) * .2, Math.sin(ang) * .2, .03));
      const sh = T.local(i ? -.22 : -.88, 1.55, 2.0);
      A.h.position.copy(hand); A.h.quaternion.copy(wheel.getWorldQuaternion(new THREE.Quaternion()));
      A.a.position.copy(sh).lerp(hand, .5); A.a.scale.z = sh.distanceTo(hand); A.a.lookAt(hand);
    }
  };
  T.place(Y.depot.truckPos, Y.depot.truckYaw);
  drawGauge();
})();
