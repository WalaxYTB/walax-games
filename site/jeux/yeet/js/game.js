/* Yeet Express v2 — gameplay: parcels, ladder, quests, thieves, customers, combat, FX, gas station, casino, HUD, run flow */
(function () {
  const Y = window.Y, { V, R, RI, pick, clamp, $ } = Y;
  const scene = Y.scene, camera = Y.camera, P = Y.player, T = Y.truck;
  const G = Y.game = { pkgs: [], thieves: [], customers: [], quests: [], money: 0, running: false, paused: false, opts: null, stats: null, god: false };
  const QC = ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6', '#e67e22', '#1abc9c', '#ff6b9a', '#34495e', '#95a5a6', '#d35400', '#16a085', '#8e44ad', '#c0392b', '#27ae60', '#2980b9', '#f39c12', '#7f8c8d', '#e84393', '#00b894'];
  const tv = V(), tv2 = V();
  const NET = () => !!(Y.net && Y.net.on && Y.net.inGame), CLI = () => NET() && !Y.net.host, HOST = () => NET() && Y.net.host;
  const nsend = (to, o) => Y.net && Y.net.send(to, o);

  /* ---------- toast / pops ---------- */
  let toastT = 0; Y.toast = (m, d) => { const el = $('#toast'); el.textContent = m; el.classList.add('on'); toastT = d || 2.4; };
  const pops = [];
  Y.pop = (text, pos, color, size, cls, dy, dur) => { if (Y.set.pops === false && cls === 'xp') return; const el = document.createElement('div'); el.className = 'pop ' + (cls || ''); el.textContent = text; el.style.color = color || '#fff'; el.style.fontSize = (size || 22) + 'px'; $('#pops').appendChild(el); pops.push({ el, pos: pos.clone(), t: 0, dur: dur || 1.5, dy: dy || 0 }); };
  function updPops(dt) {
    for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; const k = p.t / p.dur; tv.copy(p.pos).project(camera);
      if (tv.z > 1) p.el.style.display = 'none'; else { p.el.style.display = ''; p.el.style.left = ((tv.x + 1) / 2 * innerWidth) + 'px'; p.el.style.top = ((1 - tv.y) / 2 * innerHeight - k * 60 + p.dy) + 'px'; p.el.style.opacity = k > .7 ? (1 - k) / .3 : 1; p.el.style.transform = `translate(-50%,-50%) scale(${k < .12 ? .5 + k / .12 * .6 : 1.1 - Math.min(.1, k - .12)})`; }
      if (k >= 1) { p.el.remove(); pops.splice(i, 1); } }
  }

  /* ---------- FX: voxel particles + pixel decals ---------- */
  const parts = [], vox = new THREE.BoxGeometry(.09, .09, .09), bm = {}; const BM = c => bm[c] || (bm[c] = new THREE.MeshBasicMaterial({ color: c }));
  G.burst = (pos, n, colors, sp, grav, dir, size) => { n = Math.max(1, Math.round(n * (Y.set.gfx.fx == null ? 1 : Y.set.gfx.fx))); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(vox, BM(pick(colors))); m.position.copy(pos); m.scale.setScalar(R(.7, 1.6) * (size || 1)); scene.add(m); const a = R(0, 6.28), s = R(.3, 1) * (sp || 3); const v = V(Math.cos(a) * s, R(1, 4), Math.sin(a) * s); if (dir) v.addScaledVector(dir, R(1, 4)); parts.push({ m, v, life: 0, max: R(.5, 1.1), grav: grav == null ? 14 : grav, s0: m.scale.x }); } };
  const decals = [], dG = new THREE.PlaneGeometry(1, 1), splats = {};
  function splatTex(c1, c2) { const k = c1 + c2; if (splats[k]) return splats[k]; const S = 28, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
    const blobs = [[14, 14, 7.5]]; for (let i = 0; i < 6; i++) { const a = R(0, 6.28), d = R(4, 9); blobs.push([14 + Math.cos(a) * d, 14 + Math.sin(a) * d, R(2.2, 4.5)]); }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let inside = false; for (const [bx, by, br] of blobs) if (Math.hypot(i - bx, j - by) < br) inside = true; if (inside) { x.fillStyle = Math.hypot(i - 14, j - 14) < 4 ? c2 : c1; x.fillRect(i, j, 1, 1); } }
    for (let k2 = 0; k2 < 9; k2++) { x.fillStyle = c1; const a = R(0, 6.28), d = R(10, 13); x.fillRect(Math.floor(14 + Math.cos(a) * d), Math.floor(14 + Math.sin(a) * d), 1, 1); }
    const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return (splats[k] = t); }
  G.decal = (pos, normal, c1, c2, size) => { const m = new THREE.Mesh(dG, new THREE.MeshBasicMaterial({ map: splatTex(c1, c2), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.position.copy(pos).addScaledVector(normal, .02); m.lookAt(tv.copy(m.position).add(normal)); m.rotateZ(R(0, 6)); m.scale.setScalar(size || R(.6, 1.1)); scene.add(m); decals.push({ m, t: 0 }); if (decals.length > 60) { const d = decals.shift(); scene.remove(d.m); d.m.material.dispose(); } };
  function updFx(dt) {
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life += dt; p.v.y -= p.grav * dt; p.m.position.addScaledVector(p.v, dt); const g = Y.groundAt(p.m.position.x, p.m.position.z, .05, p.m.position.y); if (p.m.position.y < g + .04) { p.m.position.y = g + .04; p.v.multiplyScalar(.4); p.v.y = Math.abs(p.v.y) * .3; } const k = p.life / p.max; p.m.scale.setScalar(Math.max(.01, p.s0 * (1 - Math.max(0, k * 2 - 1)))); if (k >= 1) { scene.remove(p.m); parts.splice(i, 1); } }
    for (let i = decals.length - 1; i >= 0; i--) { const d = decals[i]; d.t += dt; if (d.t > 12) { d.m.material.opacity = Math.max(0, 1 - (d.t - 12) / 2); if (d.t > 14) { scene.remove(d.m); d.m.material.dispose(); decals.splice(i, 1); } } }
  }

  /* ---------- markers ---------- */
  const markG = { bar: new THREE.BoxGeometry(.5, 1.6, .5), dot: new THREE.BoxGeometry(.5, .5, .5) };
  function makeMarker(color) {
    const g = new THREE.Group(); const fm = new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true }), im = new THREE.MeshBasicMaterial({ color: '#1b1b1b', depthTest: false, transparent: true });
    const add = (geo, m, y, s, ro) => { const x = new THREE.Mesh(geo, m); x.position.y = y; x.scale.setScalar(s); x.renderOrder = ro; g.add(x); };
    add(markG.bar, im, .4, 1.3, 30); add(markG.dot, im, -1.05, 1.4, 30); add(markG.bar, fm, .4, 1, 31); add(markG.dot, fm, -1.05, 1, 31);
    scene.add(g); return { g, fm };
  }
  function makeRing(color) { const m = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.55, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .8, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); const c = new THREE.Mesh(new THREE.CircleGeometry(1.25, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .2, depthWrite: false })); c.rotation.x = -Math.PI / 2; scene.add(c); return { m, c }; }

  /* ---------- parcels ---------- */
  const pkgGeo = new THREE.BoxGeometry(.62, .46, .55), tapeGeo = new THREE.BoxGeometry(.64, .47, .1), lblGeo = new THREE.PlaneGeometry(.36, .2);
  function makePkgMesh(q) {
    const g = new THREE.Group(); const b = new THREE.Mesh(pkgGeo, new THREE.MeshLambertMaterial({ map: Y.pixTex('cardboard'), color: q.type === 'fragile' ? '#ffd9d9' : q.type === 'heavy' ? '#b9a48a' : q.type === 'bomb' ? '#ff8a80' : q.type === 'pet' ? '#e8c9a0' : q.type === 'mystery' ? '#b388ff' : q.type === 'vip' ? '#ffe08a' : '#ffffff' })); b.castShadow = true; g.add(b);
    const t = new THREE.Mesh(tapeGeo, new THREE.MeshLambertMaterial({ color: q.color })); g.add(t);
    const l = new THREE.Mesh(lblGeo, new THREE.MeshBasicMaterial({ map: Y.labelTex(q.house.num, '#ffffff', '#1b1b1b', 72, 40, 'bold 26px monospace') })); l.rotation.x = -Math.PI / 2; l.position.set(.1, .236, .05); g.add(l);
    if (q.type === 'fragile') { const f = new THREE.Mesh(new THREE.PlaneGeometry(.3, .16), new THREE.MeshBasicMaterial({ map: Y.labelTex('FRAGILE', '#e74c3c', '#ffffff', 96, 40, 'bold 18px monospace') })); f.position.set(0, 0, .28); g.add(f); }
    if (q.type === 'express') { const f = new THREE.Mesh(new THREE.PlaneGeometry(.3, .16), new THREE.MeshBasicMaterial({ map: Y.labelTex('EXPRESS', '#f1c40f', '#1b1b1b', 96, 40, 'bold 18px monospace') })); f.position.set(0, 0, .28); g.add(f); }
    if (G.pkgDeco) G.pkgDeco(g, q);
    return g;
  }
  function newPkg(q, pos) {
    const pk = { kind: 'pkg', id: q.i, q, type: q.type, heavy: q.type === 'heavy', mesh: makePkgMesh(q), state: 'ground', vel: V(), spin: 0, tint: q.type === 'fragile' ? '#ffd9d9' : q.type === 'heavy' ? '#b9a48a' : '#ffffff', tag: q.color };
    pk.mesh.position.copy(pos); scene.add(pk.mesh); G.pkgs.push(pk);
    pk.inter = Y.addInter({ p: () => (pk.state === 'ground' || pk.state === 'porch') && pk.mesh.parent === scene ? pk.mesh.position : null, r: 2.4, ok: () => !P.carry && P.mode === 'walk',
      label: () => Y.t('take') + ' — ' + q.house.name + ' (' + Y.t(q.mode === 'window' ? 'window' : 'door') + ')' + (q.type !== 'normal' ? ' · ' + Y.t(q.type === 'normalP' ? 'normalP' : q.type) : ''), act: () => pickPkg(pk) });
    return pk;
  }
  function removePkg(pk) { scene.remove(pk.mesh); if (pk.mesh.parent) pk.mesh.parent.remove(pk.mesh); const i = G.pkgs.indexOf(pk); if (i >= 0) G.pkgs.splice(i, 1); const j = Y.inter.indexOf(pk.inter); if (j >= 0) Y.inter.splice(j, 1); }
  function pickPkg(pk) {
    if (P.lost.armL && P.lost.armR) { Y.toast('Tu n’as plus de bras…'); return; }
    if (CLI()) { if (!pk.req || performance.now() - pk.req > 600) { pk.req = performance.now(); nsend('host', { t: 'pick', id: pk.id }); } return; }
    pk.holder = null;
    if (pk.state === 'porch' && pk.q.state === 'waiting') { pk.q.state = 'todo'; pk.q.waitT = 0; }
    pk.state = 'held'; scene.remove(pk.mesh); P.carry = pk; P.slot = 1; Y.sfx('pick');
  }
  G.dropCarry = (throwIt) => {
    const c = P.carry; if (!c) return; P.carry = null;
    camera.getWorldDirection(tv);
    if (c.kind === 'ladder') { return dropLadder(c); }
    const pk = c; pk.state = 'fly'; scene.add(pk.mesh);
    pk.mesh.position.copy(camera.position).addScaledVector(tv, .7).add(V(0, -.35, 0));
    pk.vel.copy(tv).multiplyScalar(throwIt ? (pk.heavy ? 5 : 8.5) : 1.6); pk.vel.y += throwIt ? 2.2 : .5; pk.vel.x += P.vel.x * .5; pk.vel.z += P.vel.z * .5;
    pk.spin = throwIt ? R(-4, 4) : 0; Y.sfx(throwIt ? 'knife' : 'drop'); pk.holder = null; pk.by = Y.net && Y.net.inGame ? Y.net.id : 'me';
    if (CLI()) { const m = pk.mesh.position; nsend('host', { t: 'throw', id: pk.id, p: [m.x, m.y, m.z], v: [pk.vel.x, pk.vel.y, pk.vel.z], s: pk.spin }); pk.netT = performance.now(); }
  };
  function updPkgs(dt) {
    for (const pk of G.pkgs.slice()) {
      if (pk.state === 'fly') {
        pk.vel.y -= 20 * dt; const m = pk.mesh; m.position.addScaledVector(pk.vel, dt); m.rotation.y += pk.spin * dt; m.rotation.x += pk.spin * .4 * dt;
        const before = m.position.clone(); if (Y.collideCyl(m.position, .3, m.position.y - .23, m.position.y + .23)) { const n = m.position.clone().sub(before).normalize(); const vn = pk.vel.dot(n); if (vn < 0) pk.vel.addScaledVector(n, -1.4 * vn); pk.vel.multiplyScalar(.6); }
        if (T.pushOut(m.position, .3, m.position.y - .23)) pk.vel.multiplyScalar(.3);
        const g = Y.groundAt(m.position.x, m.position.z, .25, m.position.y - .23);
        if (m.position.y - .23 <= g) {
          const impact = -pk.vel.y + Math.hypot(pk.vel.x, pk.vel.z) * .3; m.position.y = g + .23;
          if (CLI()) { pk.state = 'ground'; pk.vel.set(0, 0, 0); m.rotation.x = 0; m.rotation.z = 0; continue; }
          if (pk.type === 'fragile' && impact > 7.5) { breakPkg(pk); continue; }
          if (pk.type === 'bomb' && impact > 9.5) { G.bombBoom && G.bombBoom(pk.q, pk.mesh.position.clone()); failQuest(pk.q, 'le colis a explosé'); removePkg(pk); continue; }
          if (impact > 3) { pk.vel.y = impact * .25; pk.vel.x *= .5; pk.vel.z *= .5; Y.sfx('thud'); G.burst(m.position, 4, ['#d8c3a0', '#b89a70'], 1.5); }
          else { pk.state = 'ground'; pk.vel.set(0, 0, 0); m.rotation.x = 0; m.rotation.z = 0; Y.sfx('drop'); checkDoorDrop(pk); }
        }
      } else if (pk.state === 'carried' && pk.thief && !CLI()) { const tg = pk.thief.c.g; pk.mesh.position.set(tg.position.x, 2.35, tg.position.z); pk.mesh.rotation.y = tg.rotation.y; }
    }
  }
  function breakPkg(pk) { Y.sfx('bad'); Y.sfx('thud'); G.burst(pk.mesh.position, 18, ['#c79a5e', '#e8cf9e', '#ff6b6b', '#ffffff'], 4); Y.pop('CASSÉ !', pk.mesh.position.clone().setY(2), '#ff4d4d', 30); failQuest(pk.q, 'Colis fragile cassé'); removePkg(pk); }

  /* ---------- ladder ---------- */
  const ladder = G.ladderEnt = { kind: 'ladder', state: 'rack', placed: false, base: V(), out: V(), top: 3.9, house: null };
  const ladMesh = new THREE.Group(); { const m = new THREE.MeshLambertMaterial({ color: '#c9d1d9', map: Y.pixTex('metal') }); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.07, 5.4, .07), m); r.position.set(s * .25, 2.7, 0); r.castShadow = true; ladMesh.add(r); } for (let i = 0; i < 13; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.5, .05, .05), m); r.position.y = .3 + i * .4; ladMesh.add(r); } } scene.add(ladMesh);
  function ladderToRack() { ladder.state = 'rack'; ladder.placed = false; ladMesh.visible = true; ladMesh.position.copy(Y.depot.ladderRack).add(V(.3, 0, 0)); ladMesh.rotation.set(-.1, Math.PI / 2, 0); ladMesh.rotation.order = 'YXZ'; ladMesh.rotation.set(.12, Math.PI / 2, 0); }
  Y.addInter({ p: () => ladder.state === 'rack' || ladder.state === 'ground' ? V(ladMesh.position.x, 1.2, ladMesh.position.z) : null, r: 2.6, ok: () => !P.carry && P.mode === 'walk', label: () => Y.t('pickLadder'), act: () => takeLadder() });
  Y.addInter({ p: () => ladder.placed ? V(ladder.base.x, 1.2, ladder.base.z) : null, r: 2, ok: () => !P.carry && P.mode === 'walk', label: () => Y.t('pickLadder'), act: () => takeLadder() });
  function takeLadder() { if (P.lost.armL || P.lost.armR) { Y.toast('Il faut deux bras pour porter l’échelle'); return; } ladder.state = 'held'; ladder.placed = false; ladMesh.visible = false; P.carry = ladder; P.slot = 1; Y.sfx('pick'); G.netLadder(); }
  Y.addInter({ p: () => { if (P.carry !== ladder || P.mode !== 'walk') return null; let best = null, bd = 3.5; for (const h of Y.houses) { const d = Math.hypot(h.ladderSpot.x - P.pos.x, h.ladderSpot.z - P.pos.z); if (d < bd) { bd = d; best = h; } } return best ? V(best.ladderSpot.x, 1.2, best.ladderSpot.z) : null; }, r: 3.6, cone: -1, ok: () => true, label: () => Y.t('place'), act: () => { P.carry = null; dropLadder(); } });
  function dropLadder() {
    /* snap to nearest ladder spot of any house */
    let best = null, bd = 3.5; for (const h of Y.houses) { const d = Math.hypot(h.ladderSpot.x - P.pos.x, h.ladderSpot.z - P.pos.z); if (d < bd) { bd = d; best = h; } }
    if (best) { ladder.placed = true; ladder.state = 'placed'; ladder.house = best; ladder.base.copy(best.ladderSpot); ladder.out.copy(best.fwd); ladMesh.visible = true; ladMesh.position.copy(best.ladderSpot); ladMesh.rotation.order = 'YXZ'; ladMesh.rotation.set(-.12, best.rot, 0); Y.sfx('drop'); Y.toast('Échelle placée sous la fenêtre'); G.netLadder(); }
    else { ladder.state = 'ground'; ladder.placed = false; ladMesh.visible = true; camera.getWorldDirection(tv); ladMesh.position.set(P.pos.x + tv.x * 1.2, 0, P.pos.z + tv.z * 1.2); ladMesh.rotation.order = 'YXZ'; ladMesh.rotation.set(Math.PI / 2, P.yaw, 0); ladMesh.position.y = .1; Y.sfx('drop'); G.netLadder(); }
  }
  G.ladderToRack = ladderToRack;
  G.netLadder = () => { if (!NET()) return; nsend('all', { t: 'lad', st: ladder.state, pl: ladder.placed, h: ladder.house ? Y.houses.indexOf(ladder.house) : -1, p: [ladMesh.position.x, ladMesh.position.y, ladMesh.position.z], r: [ladMesh.rotation.x, ladMesh.rotation.y, ladMesh.rotation.z], v: ladMesh.visible }); };
  G.applyLadder = o => { ladder.state = o.st; ladder.placed = o.pl; ladder.house = o.h >= 0 ? Y.houses[o.h] : null; if (ladder.placed && ladder.house) { ladder.base.copy(ladder.house.ladderSpot); ladder.out.copy(ladder.house.fwd); } ladMesh.visible = o.v; ladMesh.rotation.order = 'YXZ'; ladMesh.position.set(o.p[0], o.p[1], o.p[2]); ladMesh.rotation.set(o.r[0], o.r[1], o.r[2]); if (P.carry === ladder && o.st !== 'held') P.carry = null; };
  G.netTruckProps = () => { if (NET()) nsend('all', { t: 'tp', ro: T.rearOpen, ld: T.ladder, li: T.lights }); };

  /* ---------- doors (E) ---------- */
  Y.doors.forEach(d => Y.addInter({ p: d.pos, r: 2.6, cone: .25, ok: () => P.mode === 'walk', label: () => (d.open ? Y.t('close') : Y.t('open')) + ' la porte', act: () => Y.toggleDoor(d, P.pos) }));

  /* ---------- truck interactions ---------- */
  const seatInter = [['driver', -1.75, 2.7], ['front', 1.75, 2.7], ['rearL', -1.75, 1.25], ['rearR', 1.75, 1.25]];
  seatInter.forEach(([seat, x, z]) => Y.addInter({ p: () => T.local(x, 1.3, z), r: 1.9, cone: .3, ok: () => P.mode === 'walk', label: () => P.carry ? 'Range l’objet d’abord' : (seat === 'driver' ? Y.t('enter') : Y.t('passenger')), act: () => { if (P.carry) return; P.enterTruck(seat); } }));
  Y.addInter({ p: () => T.local(0, 1.4, -4.4), r: 2.2, cone: .3, ok: () => P.mode === 'walk',
    label: () => { if (!T.rearOpen) return Y.t('open') + ' (portes arrière)'; if (P.carry && P.carry.kind === 'pkg') return Y.t('stow') + ' (' + T.bed.length + '/16)'; if (P.carry && P.carry.kind === 'ladder') return 'Mettre l’échelle sur le toit'; if (T.bed.length) { const pk = T.bed[T.bed.length - 1]; return Y.t('takeOut') + ' — ' + pk.q.house.name; } if (T.ladder) return Y.t('pickLadder') + ' (toit)'; return Y.t('close'); },
    act: () => {
      if (!T.rearOpen) { T.rearOpen = true; Y.sfx('door'); G.netTruckProps(); return; }
      if (CLI() && P.carry && P.carry.kind === 'pkg') { const pk = P.carry; nsend('host', { t: 'stow', id: pk.id }); P.carry = null; pk.state = 'truck'; pk.netT = performance.now(); Y.sfx('drop'); return; }
      if (CLI() && !(P.carry) && T.bed.length) { nsend('host', { t: 'unstow' }); return; }
      if (P.carry && P.carry.kind === 'pkg') { if (T.stow(P.carry)) { P.carry.state = 'truck'; P.carry = null; Y.sfx('drop'); } else Y.toast('Le camion est plein'); return; }
      if (P.carry && P.carry.kind === 'ladder') { T.ladder = true; ladder.state = 'truck'; P.carry = null; Y.sfx('drop'); G.netTruckProps(); G.netLadder(); return; }
      if (T.bed.length) { const pk = T.unstow(); pk.state = 'held'; pk.holder = null; P.carry = pk; P.slot = 1; Y.sfx('pick'); return; }
      if (T.ladder) { T.ladder = false; takeLadder(); G.netTruckProps(); return; }
      T.rearOpen = false; Y.sfx('doorShut'); G.netTruckProps();
    } });
  Y.addInter({ p: () => T.rearOpen ? T.local(1.9, 1.3, -3.6) : null, r: 1.5, cone: .3, ok: () => P.mode === 'walk', label: () => Y.t('close') + ' (portes arrière)', act: () => { T.rearOpen = false; Y.sfx('doorShut'); G.netTruckProps(); } });

  /* pick the exact parcel you aim at inside the cargo */
  const bedSel = { pk: null }, bLook = V(), bTmp = V();
  Y.addInter({ pri: .25, r: 3.4, cone: .9,
    p: () => { bedSel.pk = null; if (!T.bed.length || (!T.rearOpen && !P.ride)) return null; camera.getWorldDirection(bLook); let best = null, bs = .9;
      for (const pk of T.bed) { pk.mesh.getWorldPosition(bTmp); const d = bTmp.distanceTo(camera.position); if (d > 3.6) continue; const dot = bTmp.sub(camera.position).normalize().dot(bLook); const sc = dot + (d < 1.5 ? .02 : 0); if (sc > bs) { bs = sc; best = pk; } }
      if (!best) return null; bedSel.pk = best; return best.mesh.getWorldPosition(V()); },
    ok: () => !P.carry && P.mode === 'walk',
    label: () => bedSel.pk ? Y.t('takeOut') + ' — ' + bedSel.pk.q.house.name + (bedSel.pk.type !== 'normal' ? ' · ' + Y.t(bedSel.pk.type === 'normalP' ? 'normalP' : bedSel.pk.type) : '') : '',
    act: () => { const pk = bedSel.pk; if (!pk || T.bed.indexOf(pk) < 0) return; if (CLI()) { nsend('host', { t: 'unstow', id: pk.id }); return; } T.take(pk); pk.state = 'held'; pk.holder = null; P.carry = pk; P.slot = 1; Y.sfx('pick'); } });

  /* ---------- quests ---------- */
  function makeQuests(o) {
    const n = o.spec ? o.spec.length : o.quests; const pool = Y.houses.filter(h => h !== Y.home).sort(() => Math.random() - .5); G.quests = [];
    for (let i = 0; i < n && i < pool.length; i++) {
      const sp = o.spec && o.spec[i];
      const h = sp ? Y.houses[sp.h] : pool[i]; const winP = o.winRatio; const r = Math.random();
      const type = sp ? sp.ty : r < o.fragile ? 'fragile' : r < o.fragile + o.express ? 'express' : r < o.fragile + o.express + .1 ? 'heavy' : 'normal';
      const dist = h.pos.distanceTo(Y.depot.spawn);
      const q = { i, house: h, mode: sp ? sp.m : Math.random() < winP ? 'window' : 'door', type, color: QC[i % QC.length], state: 'todo', reward: Math.round(40 + dist * .35 + (type === 'fragile' ? 30 : type === 'express' ? 40 : type === 'heavy' ? 25 : 0)), timer: type === 'express' ? Math.round(150 + dist * 1.2) : 0, waitT: 0 };
      if (q.mode === 'window') q.reward += 50; if (sp) { q.reward = sp.rw; q.timer = sp.tm; } else if (G.special) G.special(q, o);
      q.marker = makeMarker(q.color); q.marker.g.position.set(h.pos.x, 13, h.pos.z);
      const spot = q.mode === 'window' ? h.ladderSpot : h.doorSpot; q.spot = spot; q.ring = makeRing(q.color); q.ring.m.position.set(spot.x, .2, spot.z); q.ring.c.position.set(spot.x, .19, spot.z);
      G.quests.push(q);
    }
    /* parcels on pallet */
    G.quests.forEach((q, i) => { const c = i % 3, r = Math.floor(i / 3) % 3, l = Math.floor(i / 9); newPkg(q, V(Y.depot.pallet.x - .7 + c * .7, .53 + l * .48, Y.depot.pallet.z - .7 + r * .7)); });
  }
  G.questSpec = () => G.quests.map(q => ({ h: Y.houses.indexOf(q.house), m: q.mode, ty: q.type, rw: q.reward, tm: Math.round(q.timer), b: q.bonus ? 1 : 0, c: q.color, md: q.medical ? 1 : 0 }));
  G.addBonusQuest = (h, o) => { if (CLI()) { nsend('host', { t: 'bonus', h: Y.houses.indexOf(h), o: Object.assign({}, o, { at: [o.at.x, o.at.y, o.at.z] }) }); return { q: {}, pk: {} }; } if (Array.isArray(o.at)) o.at = V(o.at[0], o.at[1], o.at[2]); const i = G.quests.length; const q = Object.assign({ i, house: h, mode: 'door', type: 'express', color: '#ff3b5c', state: 'todo', reward: 350, timer: 90, waitT: 0, bonus: true }, o || {}); q.marker = makeMarker(q.color); q.marker.g.position.set(h.pos.x, 13, h.pos.z); q.spot = h.doorSpot; q.ring = makeRing(q.color); q.ring.m.position.set(q.spot.x, .2, q.spot.z); q.ring.c.position.set(q.spot.x, .19, q.spot.z); G.quests.push(q); const pk = newPkg(q, o.at); return { q, pk }; };
  function clearQuest(q) { scene.remove(q.marker.g, q.ring.m, q.ring.c); }
  function completeQuest(q, how, pos) {
    if (q.state === 'done' || q.state === 'failed') return; q.state = 'done'; clearQuest(q);
    const bonus = how === 'window' ? 1.25 : 1; let amt = Math.round(q.reward * bonus * (G.payMul ? G.payMul(q) : 1));
    if (G.debt > 0) { const cut = Math.min(G.debt, Math.round(amt * .5)); G.debt -= cut; amt -= cut; Y.toast('Dette d’hôpital : -' + cut + ' $ prélevés (reste ' + G.debt + ' $)'); } G.money += amt; G.stats.deliv++; G.stats.earned += amt; Y.sfx('coin'); Y.sfx('good');
    const p = (pos || q.spot).clone(); p.y = 3; Y.pop('+' + amt + ' $', p, '#7dff9a', 34, 'big'); Y.pop('+30 XP', p, '#c4b5fd', 16, 'xp', 36); addXP(30);
    G.burst(p, 30, ['#ffd166', '#7dff9a', '#ff6b9a', '#5ce1ff'], 5, 8);
    Y.toast('Livré : ' + q.house.name + ' (+' + amt + ' $)');
    if (HOST()) nsend('all', { t: 'qx', i: q.i, k: 'done', amt, p: [p.x, p.y, p.z], by: q.by || null });
    G.onDeliver && G.onDeliver(q, amt, q.by || (Y.net && Y.net.inGame ? Y.net.id : 'me'));
    checkEnd();
  }
  function failQuest(q, why) { if (q.state === 'done' || q.state === 'failed') return; q.state = 'failed'; clearQuest(q); G.stats.failed++; G.money -= 40; G.onFail && G.onFail(q, why); Y.toast('Quête ratée : ' + why + ' (-40 $)'); Y.sfx('bad'); if (HOST()) nsend('all', { t: 'qx', i: q.i, k: 'fail', why }); checkEnd(); }
  G.applyQx = o => { const q = G.quests[o.i]; if (!q || q.state === 'done' || q.state === 'failed') return; clearQuest(q); if (o.k === 'done') { q.state = 'done'; G.onDeliver && G.onDeliver(q, o.amt, o.by); const p = V(o.p[0], o.p[1], o.p[2]); Y.sfx('coin'); Y.sfx('good'); Y.pop('+' + o.amt + ' $', p, '#7dff9a', 34, 'big'); G.burst(p, 30, ['#ffd166', '#7dff9a', '#ff6b9a', '#5ce1ff'], 5, 8); Y.toast('Livré : ' + q.house.name + ' (+' + o.amt + ' $)'); } else { q.state = 'failed'; Y.toast('Quête ratée : ' + o.why + ' (-40 $)'); Y.sfx('bad'); G.onFail && G.onFail(q, o.why); } };
  G.completeQuest = completeQuest;
  G.syncSpec = spec => { for (let i = G.quests.length; i < spec.length; i++) { const sp = spec[i], h = Y.houses[sp.h]; const q = { i, house: h, mode: sp.m, type: sp.ty, color: sp.c || QC[i % QC.length], state: 'todo', reward: sp.rw, timer: sp.tm, waitT: 0, bonus: !!sp.b, medical: !!sp.md }; q.marker = makeMarker(q.color); q.marker.g.position.set(h.pos.x, 13, h.pos.z); q.spot = sp.m === 'window' ? h.ladderSpot : h.doorSpot; q.vip = sp.ty === 'vip'; q.ring = makeRing(q.color); q.ring.m.position.set(q.spot.x, .2, q.spot.z); q.ring.c.position.set(q.spot.x, .19, q.spot.z); G.quests.push(q); newPkg(q, V(0, -60, 0)); } };
  G.clearQuest = clearQuest; G.newPkg = newPkg; G.removePkg = removePkg; G.makeQuestsFrom = o => makeQuests(o);
  function checkDoorDrop(pk) {
    const q = pk.q; if (q.state !== 'todo' || q.mode !== 'door') { /* wrong address? */ for (const o of G.quests) if (o !== q && o.state === 'todo' && o.mode === 'door' && Math.hypot(pk.mesh.position.x - o.spot.x, pk.mesh.position.z - o.spot.z) < 1.8) { Y.pop('Mauvaise adresse !', o.spot.clone().setY(2.5), '#ff9a9a', 20); } return; }
    if (Math.hypot(pk.mesh.position.x - q.spot.x, pk.mesh.position.z - q.spot.z) < 1.7) {
      pk.state = 'porch'; q.state = 'waiting'; q.waitT = R(2, 4); q.pkg = pk; q.by = pk.by; Y.sfx('ding');
      Y.pop('Ding dong !', q.spot.clone().setY(2.6), '#ffd166', 24); if (HOST()) nsend('all', { t: 'pop', s: 'Ding dong !', p: [q.spot.x, 2.6, q.spot.z], c: '#ffd166', z: 24, snd: 'ding' });
      if (Math.random() < G.opts.thiefRate * .8) spawnThief({ target: pk });
    }
  }
  function openDoor(h) { h.doorT = 1; Y.sfx('door'); } function closeDoor(h) { h.doorT = 0; }
  /* window deliveries via ladder */
  Y.addInter({ p: () => { if (P.mode !== 'ladder' || !P.ladder || P.ladderY < 2.6) return null; return P.ladder.house.winPos; }, r: 2.5, cone: -1, ok: () => true,
    label: () => { const h = P.ladder.house; const q = G.quests.find(o => o.house === h && o.state === 'todo' && o.mode === 'window'); if (!q) return 'Personne n’attend de colis ici'; if (!P.carry || P.carry.kind !== 'pkg') return 'Il te faut le colis pour ' + h.num; if (P.carry.q !== q) return 'Mauvais colis (c’est pour ' + P.carry.q.house.num + ')'; return Y.t('deliverWin'); },
    act: () => { const h = P.ladder.house; const q = G.quests.find(o => o.house === h && o.state === 'todo' && o.mode === 'window'); if (!q || !P.carry || P.carry.q !== q) return; const pk = P.carry; P.carry = null; if (CLI()) { nsend('host', { t: 'win', id: pk.id }); removePkg(pk); Y.sfx('ding'); return; } q.by = Y.net && Y.net.inGame ? Y.net.id : 'me'; removePkg(pk); Y.sfx('ding'); completeQuest(q, 'window', h.winPos); } });

  /* ---------- customers: open the door, react with emotion, take the parcel, wave, close the door ---------- */
  const bubMat = {}; function bubble(cu, kind) { if (cu.bub) cu.c.g.remove(cu.bub); const sp = new THREE.Sprite(bubMat[kind] || (bubMat[kind] = new THREE.SpriteMaterial({ map: Y.bubbleTex(kind), depthTest: true }))); sp.position.set(0, 2.75, 0); sp.scale.setScalar(.01); cu.c.g.add(sp); cu.bub = sp; cu.bubT = 0; }
  function spawnCustomer(q, pk) {
    const h = q.house; const c = Y.makeChar({ shirt: pick(['#ff6b9a', '#2e86de', '#27ae60', '#f39c12', '#8e44ad', '#16a085']), pants: pick(['#34495e', '#2c3e50', '#6d4c41']), skin: pick(['#f1c27d', '#c68642', '#8d5524', '#ffdbac']), hat: Math.random() < .35 ? pick(['#c0392b', '#2c3e50', '#f1c40f']) : null, mood: 'neutral' });
    c.g.position.copy(h.doorPos).addScaledVector(h.fwd, -.6); c.g.rotation.y = h.rot;
    const cu = { c, q, pk, h, st: 'open', t: 0, emo: Math.random() < .5 ? 'joy' : 'excited' }; q.cust = cu; G.customers.push(cu); h.doorT = 1; Y.sfx('door');
  }
  function updCustomers(dt) {
    for (let i = G.customers.length - 1; i >= 0; i--) {
      const cu = G.customers[i], c = cu.c, g = c.g; cu.t += dt;
      if (cu.bub) { cu.bubT += dt; const k = Math.min(1, cu.bubT / .25); cu.bub.scale.setScalar(.75 * (k < 1 ? 1 - Math.pow(1 - k, 3) * 1 + Math.sin(k * Math.PI) * .2 : 1)); cu.bub.position.y = 2.75 + Math.sin(cu.bubT * 5) * .05; if (cu.bubT > 2.2) { g.remove(cu.bub); cu.bub = null; } }
      const walkTo = (p, sp) => { tv.set(p.x - g.position.x, 0, p.z - g.position.z); const d = tv.length(); if (d > .05) { g.rotation.y = Math.atan2(tv.x, tv.z); g.position.addScaledVector(tv.normalize(), Math.min(d, dt * sp)); Y.walkAnim(c, dt, 9); } return d; };
      if (cu.st === 'open') { if (cu.t > .55) { cu.st = 'out'; cu.t = 0; } }
      else if (cu.st === 'out') { if (cu.pk.state !== 'porch') { if (cu.q.cust === cu) cu.q.cust = null; cu.st = 'sad'; cu.t = 0; c.setMood('sad'); bubble(cu, 'sad'); continue; } if (walkTo(cu.pk.mesh.position, 2.3) < .75) { cu.st = 'react'; cu.t = 0; c.setMood(cu.emo === 'joy' ? 'happy' : 'excited'); bubble(cu, cu.emo === 'joy' ? 'heart' : 'wow'); Y.sfx(cu.emo === 'joy' ? 'good' : 'yelp'); } }
      else if (cu.st === 'react') {
        const t = cu.t; c.legL.rotation.x = c.legR.rotation.x = 0;
        if (cu.emo === 'joy') { g.position.y = Math.abs(Math.sin(t * 7)) * .45; c.armL.rotation.z = -2.6 + Math.sin(t * 14) * .3; c.armR.rotation.z = 2.6 - Math.sin(t * 14) * .3; c.armL.rotation.x = c.armR.rotation.x = 0; }
        else { g.position.y = Math.abs(Math.sin(t * 13)) * .2; g.rotation.y += dt * (t < 1 ? 9 : 0); const cl = Math.sin(t * 22) * .5; c.armL.rotation.x = -1.4; c.armR.rotation.x = -1.4; c.armL.rotation.z = -.3 - cl * .4; c.armR.rotation.z = .3 + cl * .4; if (Math.random() < dt * 8) G.burst(g.position.clone().setY(2.2), 1, ['#ffd166', '#ff6b9a', '#5ce1ff'], 2, 3); }
        if (t > 1.8) { g.position.y = 0; c.armL.rotation.set(0, 0, 0); c.armR.rotation.set(0, 0, 0); cu.st = 'pick'; cu.t = 0; }
      }
      else if (cu.st === 'pick') {
        c.torso.rotation.x = Math.sin(Math.min(1, cu.t / .4) * Math.PI) * .5; c.armL.rotation.x = c.armR.rotation.x = -Math.min(1, cu.t / .3) * 1.2;
        if (cu.t > .35 && !cu.has) { cu.has = true; const pk = cu.pk; scene.remove(pk.mesh); pk.state = 'cust'; pk.mesh.position.set(0, 1.25, .45); pk.mesh.rotation.set(0, 0, 0); g.add(pk.mesh); const q = cu.q; q.pkg = null; q.cust = null; completeQuest(q, 'door', g.position); const j = G.pkgs.indexOf(pk); if (j >= 0) G.pkgs.splice(j, 1); const ii = Y.inter.indexOf(pk.inter); if (ii >= 0) Y.inter.splice(ii, 1); }
        if (cu.t > .7) { c.torso.rotation.x = 0; cu.st = P.pos.distanceTo(g.position) < 22 ? 'wave' : 'back'; cu.t = 0; if (cu.st === 'wave') bubble(cu, 'thanks'); }
      }
      else if (cu.st === 'wave') { g.rotation.y += Y.angDiff(g.rotation.y, Math.atan2(P.pos.x - g.position.x, P.pos.z - g.position.z)) * Math.min(1, dt * 6); c.armR.rotation.z = 2.5; c.armR.rotation.x = Math.sin(cu.t * 14) * .5; c.armL.rotation.x = -1.2; if (cu.t > 1.3) { cu.st = 'back'; cu.t = 0; c.armR.rotation.set(0, 0, 0); c.setMood('happy'); } }
      else if (cu.st === 'back' || cu.st === 'sad') {
        if (cu.has) c.armL.rotation.x = c.armR.rotation.x = -1.2;
        const inside = cu.h.doorPos.clone().addScaledVector(cu.h.fwd, -.7);
        const d = walkTo(cu.st === 'sad' && cu.t < 1.2 ? g.position : inside, 2);
        if (cu.st === 'sad' && cu.t < 1.2) { c.head.rotation.x = .35; } else c.head.rotation.x = 0;
        if (d < .2 && (cu.st === 'back' || cu.t > 1.2)) { cu.h.doorT = 0; setTimeout(() => Y.sfx('doorShut'), 250); scene.remove(g); G.customers.splice(i, 1); }
      }
    }
  }

  /* ---------- customers ---------- */
  function updQuestsLogic(dt) {
    for (const q of G.quests) {
      if (CLI()) { if (q.state === 'todo' && q.timer > 0) q.timer = Math.max(0, q.timer - dt); }
      else {
      if (q.state === 'todo' && q.timer > 0) { q.timer -= dt; if (q.timer <= 0) { if (q.type === 'bomb') { G.bombBoom && G.bombBoom(q); failQuest(q, 'le colis a explosé'); } else failQuest(q, 'trop en retard (express)'); } }
      if (q.state === 'waiting') {
        const pk = q.pkg; q.waitT -= dt;
        if (!pk || pk.state !== 'porch') { if (q.cust && q.cust.st !== 'pick') { q.cust.st = 'sad'; q.cust.t = 0; q.cust.c.setMood('sad'); bubble(q.cust, 'sad'); q.cust = null; } q.state = 'todo'; q.pkg = null; continue; }
        if (q.waitT <= 0 && !q.cust) spawnCustomer(q, pk);
      }
      }
      if (q.marker && q.state !== 'done' && q.state !== 'failed') { const m = q.marker.g; m.position.y = 13 + Math.sin(performance.now() * .004 + q.i) * .5; m.rotation.y += dt; const d = camera.position.distanceTo(m.position); m.scale.setScalar(clamp(d / 30, 1, 4)); m.visible = true; q.ring.m.material.opacity = .5 + Math.sin(performance.now() * .006) * .3; }
    }
    updCustomers(dt);
    for (const h of Y.houses) { h.door += ((h.doorT ? 1.6 : 0) - h.door) * Math.min(1, dt * 5); h.pivot.rotation.y = h.rot + h.door; }
  }

  /* ---------- thieves ---------- */
  G.spawnThief = o => spawnThief(o);
  G.doorActors = () => [P.pos, ...G.thieves.filter(t => t.st !== 'ko').map(t => t.c.g.position), ...(NET() ? Y.net.remotes().map(r => r.pos) : [])];
  G.nearestPlayer = pos => { let best = { pos: P.pos, id: null, walk: P.mode === 'walk' && !G.dead }, bd = G.dead ? 1e9 : pos.distanceTo(P.pos); if (NET()) for (const r of Y.net.remotes()) { if (r.dead) continue; const d = pos.distanceTo(r.pos); if (d < bd) { bd = d; best = { pos: r.pos, id: r.id, walk: r.mode === 'walk' }; } } return best; };
  function spawnThief(o) {
    o = o || {}; let pos = null; const ctr = o.near || P.pos;
    for (let k = 0; k < 20 && !pos; k++) { const a = R(0, 6.28), r = R(28, 42); const x = clamp(ctr.x + Math.cos(a) * r, -Y.EDGE + 3, Y.EDGE - 3), z = clamp(ctr.z + Math.sin(a) * r, -Y.EDGE + 3, Y.EDGE - 3); if (!Y.queryCols(x, z, 1.2).some(c => x > c.minX - .8 && x < c.maxX + .8 && z > c.minZ - .8 && z < c.maxZ + .8)) pos = V(x, 0, z); }
    if (!pos && !o.at) return;
    if (o.at) pos = o.at.clone();
    const c = o.rival ? Y.makeChar({ shirt: '#00b894', pants: '#055a46', skin: pick(['#f1c27d', '#c68642', '#ffdbac']), hat: '#00e0a8', bag: true, mood: 'neutral' }) : Y.makeChar({ shirt: pick(['#2b2d42', '#3d3d3d', '#5c2a2a']), pants: '#1d1e2c', skin: pick(['#f1c27d', '#c68642', '#8d5524', '#ffdbac']), mask: true, bag: true, angry: true });
    c.g.position.copy(pos);
    const th = { rival: o.rival || null, goalPos: o.goal || null, lootT: o.lootT || 20, loot: 0, onLoot: o.onLoot || null, raid: o.raid || null, id: G.thId = (G.thId || 0) + 1, c, hp: 100, st: 'seek', target: o.target || null, spd: R(4.2, 5.2) * G.opts.thiefSpd, stun: 0, pkg: null, atkT: 0, stuck: 0, last: pos.clone(), side: 0, ko: 0, vel: V() };
    G.thieves.push(th); if (o.rival) { Y.sfx('horn'); Y.pop('LIVREUR RIVAL !', pos.clone().setY(2.8), '#00e0a8', 18, 'xp'); } else { Y.sfx('alarm'); Y.pop('VOLEUR !', pos.clone().setY(2.8), '#ff4d4d', 18, 'xp'); } return th;
  }
  /* simple door routing: depot hall (front door) and garage (open front) */
  const NAVZ = [{ r: [-84, -56, -20, 4], a: [-69.5, 1.6], b: [-69.5, 7.5] }, { r: [-54, -40, -18, 6], a: [-47, 3.5], b: [-47, 10] }];
  const inZ = (z, p) => p.x > z.r[0] && p.x < z.r[1] && p.z > z.r[2] && p.z < z.r[3];
  function route(pos, goal, flee) { const zt = NAVZ.find(z => inZ(z, pos)); let zg = NAVZ.find(z => inZ(z, goal)); if (flee && zt) zg = null; if (zt === zg) return goal;
    const D = (p, q) => Math.hypot(p.x - q[0], p.z - q[1]);
    if (zt) { const ab = Math.hypot(zt.a[0] - zt.b[0], zt.a[1] - zt.b[1]); return D(pos, zt.b) <= ab + .3 ? V(zt.b[0], 0, zt.b[1] + (zt.b[1] > zt.a[1] ? 2 : -2)) : V(zt.a[0], 0, zt.a[1]); }
    const ab = Math.hypot(zg.a[0] - zg.b[0], zg.a[1] - zg.b[1]); return D(pos, zg.a) <= ab + .3 ? V(zg.a[0], 0, zg.a[1]) : V(zg.b[0], 0, zg.b[1]); }
  function thiefDoors(p) { for (const d of Y.doors) if (!d.open && Math.hypot(p.x - d.pos.x, p.z - d.pos.z) < 2.6) Y.toggleDoor(d, p, true); }
  function pickTarget(th) {
    const g = th.c.g.position; let best = null, bd = 1e9;
    for (const pk of G.pkgs) if ((pk.state === 'porch' || (pk.state === 'ground' && pk.mesh.parent === scene))) { const d = g.distanceTo(pk.mesh.position) * (pk.type === 'mystery' ? .25 : 1); if (d < bd) { bd = d; best = { pk }; } }
    if (T.rearOpen && T.bed.length) { const b = T.local(0, 0, -4.6); const d = g.distanceTo(b); if (d < bd) { bd = d; best = { truck: true }; } }
    if (!best || bd > 60) best = { player: true };
    return best;
  }
  function updThieves(dt) {
    if (CLI()) return;
    G.spawnT -= dt; if (G.spawnT <= 0) { G.spawnT = R(14, 26) / G.opts.thiefRate / (G.thiefMul || 1); if (G.thieves.filter(t => t.st !== 'ko' && !t.rival && !t.goalPos).length < Math.max(1, Math.round(G.opts.thiefMax * (G.thiefMaxMul || 1))) && G.mode !== 'casino' && !Y.casino.inside(P.pos)) spawnThief(); }
    for (let i = G.thieves.length - 1; i >= 0; i--) {
      const th = G.thieves[i], g = th.c.g;
      if (th.st === 'ko') { th.ko += dt; th.vel.y -= 20 * dt; g.position.addScaledVector(th.vel, dt); if (g.position.y < 0) { g.position.y = 0; th.vel.multiplyScalar(.3); th.vel.y = 0; } g.rotation.x = Math.min(Math.PI / 2, g.rotation.x + dt * 6); if (th.ko > 4) { g.scale.multiplyScalar(.9); if (g.scale.x < .05) { scene.remove(g); G.thieves.splice(i, 1); } } continue; }
      if (th.stun > 0) { th.stun -= dt; g.rotation.x = -.3 * Math.sin(th.stun * 14); continue; } g.rotation.x = 0;
      let goal = null; const tp = G.nearestPlayer(g.position);
      if (th.st === 'seek' && th.rival) {
        const q = th.rival; if (q.state !== 'todo' && q.state !== 'waiting') { th.st = 'flee'; }
        else { goal = q.spot; if (Math.hypot(goal.x - g.position.x, goal.z - g.position.z) < 1.4) { failQuest(q, 'livré par le rival Turbo Colis'); Y.pop('LE RIVAL A LIVRÉ !', g.position.clone().setY(3), '#00e0a8', 22); th.st = 'flee'; } }
      }
      else if (th.st === 'seek' && th.goalPos) {
        goal = th.goalPos; const dGo = Math.hypot(goal.x - g.position.x, goal.z - g.position.z);
        const dPl = g.position.distanceTo(tp.pos);
        if (dPl < 2 && tp.walk) { th.atkT -= dt; th.c.armR.rotation.x = -1.6 + Math.sin(th.atkT * 8) * .5; g.rotation.y = Math.atan2(tp.pos.x - g.position.x, tp.pos.z - g.position.z); if (th.atkT <= 0) { th.atkT = 1.1; if (tp.id) nsend(tp.id, { t: 'dmg', n: 12 * G.opts.dmg }); else P.damage(12 * G.opts.dmg); Y.sfx('knifeHit'); } continue; }
        if (dGo < 2.2) { th.loot += dt; Y.idleAnim(th.c, dt); th.c.armR.rotation.x = -1.2 + Math.sin(th.loot * 9) * .6; if (th.loot > th.lootT) { th.onLoot && th.onLoot(th); th.st = 'flee'; } continue; }
      }
      else if (th.st === 'seek') {
        if (!th.target || (th.target.pk && !['porch', 'ground'].includes(th.target.pk.state)) || (th.target.truck && (!T.rearOpen || !T.bed.length))) th.target = pickTarget(th);
        if (th.target.pk) goal = th.target.pk.mesh.position; else if (th.target.truck) goal = T.local(0, 0, -4.6); else goal = tp.pos;
        if (th.target.player && Y.casino.inside(tp.pos)) { th.wait = (th.wait || 0) + dt; Y.idleAnim(th.c, dt); g.rotation.y = Math.atan2(tp.pos.x - g.position.x, tp.pos.z - g.position.z); if (th.wait > 12) { th.st = 'flee'; th.wait = 0; } continue; }
        const dP = g.position.distanceTo(tp.pos);
        if (dP < 2 && tp.walk) { th.atkT -= dt; Y.walkAnim(th.c, dt, 0); th.c.armR.rotation.x = -1.6 + Math.sin(th.atkT * 8) * .5; g.rotation.y = Math.atan2(tp.pos.x - g.position.x, tp.pos.z - g.position.z); if (th.atkT <= 0) { th.atkT = 1.1; if (tp.id) nsend(tp.id, { t: 'dmg', n: 12 * G.opts.dmg }); else P.damage(12 * G.opts.dmg); Y.sfx('knifeHit'); } continue; }
        const dG = Math.hypot(goal.x - g.position.x, goal.z - g.position.z);
        if (dG < 1.2) {
          if (th.target.pk) { const pk = th.target.pk; if (pk.state === 'porch' && pk.q.state === 'waiting') { pk.q.state = 'todo'; } pk.state = 'carried'; pk.thief = th; th.pkg = pk; th.st = 'flee'; Y.sfx('yelp'); Y.pop('IL VOLE UN COLIS !', g.position.clone().setY(3), '#ff4d4d', 22); }
          else if (th.target.truck) { const pk = T.unstow(); if (pk) { scene.add(pk.mesh); pk.state = 'carried'; pk.thief = th; th.pkg = pk; th.st = 'flee'; Y.sfx('alarm'); Y.toast('Un voleur a pris un colis dans le camion !'); } }
        }
      }
      if (th.st === 'flee') { tv.set(g.position.x - tp.pos.x, 0, g.position.z - tp.pos.z).normalize(); goal = tv2.copy(g.position).addScaledVector(tv, 10); if (Math.abs(g.position.x) > Y.EDGE - 4 || Math.abs(g.position.z) > Y.EDGE - 4 || g.position.distanceTo(tp.pos) > 75) { if (th.pkg) { const pk = th.pkg; G.stats.stolen++; failQuest(pk.q, 'colis volé'); removePkg(pk); } scene.remove(g); G.thieves.splice(i, 1); continue; } }
      if (!goal) continue;
      goal = route(g.position, goal, th.st === 'flee'); thiefDoors(g.position);
      tv.set(goal.x - g.position.x, 0, goal.z - g.position.z); const len = tv.length(); if (len < .05) continue; tv.divideScalar(len);
      if (th.side) { tv.set(tv.x * Math.cos(th.side) - tv.z * Math.sin(th.side), 0, tv.x * Math.sin(th.side) + tv.z * Math.cos(th.side)); }
      const sp = th.spd * (th.st === 'flee' ? 1.1 : 1);
      const prevX = g.position.x, prevZ = g.position.z; g.position.addScaledVector(tv, sp * dt); Y.collideCyl(g.position, .35, 0, 1.8); T.pushOut(g.position, .35, 0); if (Y.casino.inside(g.position)) { g.position.x = prevX; g.position.z = prevZ; }
      g.rotation.y = Math.atan2(tv.x, tv.z); Y.walkAnim(th.c, dt, 12);
      th.stuck += dt; if (th.stuck > .6) { if (g.position.distanceTo(th.last) < .5) th.side = pick([-1.2, 1.2]) ; else th.side *= .5; th.last.copy(g.position); th.stuck = 0; }
      if (Math.abs(T.speed) > 5) { const l = T.toLocal(g.position.clone().setY(1)); if (Math.abs(l.x) < 1.6 && l.z > -4.2 && l.z < 5) { hitThief(th, 'body', g.position.clone().setY(1.2), T.forward().multiplyScalar(Math.sign(T.speed)), 200, 'truck'); } }
    }
  }
  G.hitThief = (id, zone, pt, dir, dmg, kind, dist) => { const th = G.thieves.find(t => t.id === id); if (th && th.st !== 'ko') hitThief(th, zone, V(pt[0], pt[1], pt[2]), V(dir[0], dir[1], dir[2]), dmg, kind, dist, true); };
  function hitThief(th, zone, pt, dir, dmg, kind, rdist, remote) {
    const blood = Y.set.blood, big = kind === 'sniper' || zone === 'head';
    G.burst(pt, big ? 22 : 10, blood ? ['#c4121f', '#e01b2b', '#8e0b16'] : ['#ffffff', '#cfefff'], big ? 4.5 : 3, 14, dir, 1.4);
    if (blood) { const gy = Y.groundAt(pt.x, pt.z, .1, 0) + .012; G.decal(V(pt.x + dir.x * .6 + R(-.3, .3), gy, pt.z + dir.z * .6 + R(-.3, .3)), V(0, 1, 0), '#c4121f', '#a00e19', big ? R(2.4, 3.4) : R(1.4, 2.2));
      if (kind === 'sniper') { const wd = Y.rayWorld(pt, dir, 6); if (wd < 6) { const wp = pt.clone().addScaledVector(dir, wd); G.decal(wp, dir.clone().negate().setY(0).normalize(), '#c4121f', '#a00e19', R(1.2, 1.8)); } } }
    if (CLI()) { nsend('host', { t: 'hit', id: th.id, z: zone, p: [pt.x, pt.y, pt.z], d: [dir.x, dir.y, dir.z], n: dmg, k: kind, dist: Math.hypot(pt.x - P.pos.x, pt.z - P.pos.z) }); hitmark(zone === 'head' ? 'head' : ''); if (zone === 'head') Y.sfx('head'); else Y.sfx('hitm'); th.flash = .3; return; }
    if (HOST() && !remote) nsend('all', { t: 'fxh', p: [pt.x, pt.y, pt.z], d: [dir.x, dir.y, dir.z], b: big ? 1 : 0, k: kind });
    th.hp -= dmg; const dist = rdist != null ? rdist : Math.hypot(pt.x - P.pos.x, pt.z - P.pos.z);
    if (th.hp <= 0) {
      th.st = 'ko'; th.vel.copy(dir).setY(0).normalize().multiplyScalar(kind === 'truck' ? 14 : 5); th.vel.y = kind === 'truck' ? 8 : 3; Y.sfx('kill'); Y.sfx('yelp');
      if (th.pkg) { const pk = th.pkg; pk.thief = null; th.pkg = null; pk.state = 'fly'; pk.vel.set(R(-1, 1), 3, R(-1, 1)); Y.pop('Colis récupéré !', pt.clone().setY(3), '#7dff9a', 20); }
      const base = kind === 'truck' ? 20 : zone === 'head' ? 50 : zone === 'legs' ? 15 : 25, dm = kind === 'truck' || kind === 'knife' ? 1 : dist >= 30 ? 2 : dist >= 15 ? 1.5 : 1, xp = Math.round(base * dm);
      const p = th.c.g.position.clone().setY(2.6); const lines = [['+' + xp + ' XP', '#ffffff', 18]];
      lines.push(kind === 'truck' ? ['ÉCRASÉ PAR LE CAMION', '#ff8a00', 11] : kind === 'knife' ? ['COUP DE COUTEAU', '#ffffff', 11] : kind === 'sniper' && zone !== 'head' ? ['TIR DE SNIPER', '#ffffff', 11] : [zone === 'head' ? 'HEADSHOT' : zone === 'legs' ? 'TIR AUX JAMBES' : 'TIR AU CORPS', zone === 'head' ? '#ffc300' : '#ffffff', zone === 'head' ? 13 : 11]);
      if (dm > 1) lines.push([(dm === 2 ? 'TIR D’ÉLITE ' : 'LONGUE PORTÉE ') + Math.round(dist) + ' m ×' + dm, '#5ce1ff', 10]);
      lines.forEach((l, k) => Y.pop(l[0], p, l[1], l[2], 'xp', k * 22, 1.8)); addXP(xp); G.stats.ko++; if (zone === 'head' && (kind === 'gun' || kind === 'sniper')) G.stats.heads++;
      if (!remote) hitmark(zone === 'head' ? 'head' : 'kill');
    } else { th.stun = zone === 'legs' ? .8 : .45; Y.sfx('hitm'); if (!remote) hitmark(''); Y.pop('+5 XP', pt, '#c4b5fd', 12, 'xp'); addXP(5); }
    if (zone === 'head') Y.sfx('head');
  }
  function hitmark(cls) { const el = $('#hit'); el.className = ''; void el.offsetWidth; el.className = 'on ' + cls; }
  function addXP(n) { G.stats.xp += n; }
  const ZONES = [['head', 1.84, .32], ['body', 1.2, .42], ['legs', .45, .36]];
  G.shoot = (o, d, maxD, kind) => {
    let best = null, bd = maxD;
    for (const th of G.thieves) { if (th.st === 'ko') continue; const gp = th.c.g.position; for (const [z, y, r] of ZONES) { tv.set(gp.x, gp.y + y, gp.z).sub(o); const t = tv.dot(d); if (t < 0 || t > bd) continue; const dd = tv.addScaledVector(d, -t).length(); if (dd < r) { if (t < bd - .05 || (best && best.th === th && z === 'head')) { bd = t; best = { th, z }; } } } }
    const wd = Y.rayWorld(o, d, maxD); const tD = T.toLocal(o.clone().addScaledVector(d, 0));
    if (best && bd <= wd) { const pt = o.clone().addScaledVector(d, bd); hitThief(best.th, best.z, pt, d, (kind === 'knife' || kind === 'knifeH') ? Math.round((kind === 'knifeH' ? (best.z === 'head' ? 220 : 140) : (best.z === 'head' ? 100 : 60)) * ((P.prost || {}).armR === 'basic' ? .7 : (P.prost || {}).armR === 'adv' ? 1.3 : 1)) : kind === 'sniper' ? (best.z === 'head' ? 250 : best.z === 'body' ? 120 : 80) : best.z === 'head' ? 100 : best.z === 'body' ? 40 : 25, kind === 'knifeH' ? 'knife' : kind); if (kind === 'knife' || kind === 'knifeH') { Y.sfx('knifeHit'); P.sfxW && P.sfxW('hit'); if (kind === 'knifeH') { Y.sfx('thud'); G.burst && G.burst(pt, 14, ['#ffffff', '#ffd166'], 2.5, 10, d.clone().negate()); } } return; }
    if (wd < maxD) { const pt = o.clone().addScaledVector(d, wd); if (kind === 'gun' || kind === 'sniper') { G.burst(pt, kind === 'sniper' ? 12 : 6, ['#cfcfcf', '#8a8a8a', '#fff1a8'], 2, 14, d.clone().negate()); let n = V(0, 1, 0); if (pt.y > .05) n = d.clone().negate().setY(0).normalize(); G.decal(pt, n, '#2b2b2b', '#555555', .25); } else Y.sfx('thud'); }
  };

  /* ---------- gas station ---------- */
  Y.gas.pumps.forEach(pp => Y.addInter({ p: V(pp.x, 1.2, pp.z), r: 2.4, ok: () => P.mode === 'walk', label: () => { const dT = T.pos.distanceTo(pp); if (dT > 9) return 'Amène le camion près de la pompe'; const need = T.fuelMax - T.fuel; if (need < 1) return 'Réservoir plein'; return Y.t('pump') + ' — ' + (need * 1.89).toFixed(2).replace('.', ',') + ' $'; },
    act: () => { if (T.pos.distanceTo(pp) > 9) return; const need = T.fuelMax - T.fuel; if (need < 1) return; const pm = 1.89 * (G.priceMul ? G.priceMul('gas') : 1); const cost = need * pm; if (G.money < cost) { const l = G.money / pm; if (l < 1) { Y.toast('Pas assez d’argent'); return; } T.fuel += l; G.money = 0; } else { G.money -= cost; T.fuel = T.fuelMax; } Y.sfx('pump'); Y.toast('Plein fait !'); } }));
  const clerk = Y.makeChar({ shirt: '#c0392b', pants: '#2c3e50', skin: '#c68642', hat: '#c0392b' }); clerk.g.position.copy(Y.gas.clerkPos);
  Y.addInter({ p: V(Y.gas.counter.x, 1.2, Y.gas.counter.z), r: 2.4, ok: () => P.mode === 'walk', label: () => Y.t('shopC') + ' (dépanneur)', act: () => openUI('shop') });
  const SHOP = [{ id: 'ammo', n: 'Munitions ×12', d: 'Pour le pistolet', c: 25 }, { id: 'sammo', n: 'Balles de sniper ×5', d: 'Pour le fusil de précision', c: 40 }, { id: 'med', n: 'Trousse de soin', d: '+60 santé', c: 30 }, { id: 'energy', n: 'Boisson énergisante', d: 'Endurance infinie 60 s', c: 15 }, { id: 'can', n: 'Bidon d’essence', d: '+15 L dans le camion', c: 32 }];

  /* ---------- casino ---------- */
  const croupier = Y.makeChar({ shirt: '#1b1b1b', pants: '#1b1b1b', skin: '#ffdbac', hat: null }); croupier.g.position.copy(Y.casino.croupier); croupier.g.rotation.y = 0;
  const bookie = Y.makeChar({ shirt: '#5a1a1a', pants: '#222', skin: '#f1c27d', apron: '#e8e8e8' }); bookie.g.position.copy(Y.casino.bookie); bookie.g.rotation.y = -Math.PI / 2;
  const casNPC = [];
  const SK = ['#f1c27d', '#c68642', '#8d5524', '#ffdbac', '#e0ac69'];
  (Y.casino.npcs || []).forEach(n => { const c = Y.makeChar({ shirt: pick(['#8e44ad', '#2e86de', '#e84393', '#16a085', '#f39c12', '#ecf0f1', '#2d3436']), pants: pick(['#2c3e50', '#34495e', '#1b1b1b', '#6d4c41']), skin: pick(SK), hat: Math.random() < .3 ? pick(['#1b1b1b', '#c0392b', '#f1c40f']) : null }); c.g.position.copy(n.p); c.g.rotation.y = n.yaw; if (n.kind === 'sit') { c.g.position.y = .04; c.g.position.z += .12; c.legL.rotation.x = c.legR.rotation.x = -Math.PI / 2; c.armL.rotation.x = c.armR.rotation.x = -.35; } casNPC.push({ c, kind: n.kind, t: R(0, 5) }); });
  (Y.casino.dealers || []).forEach(d => { const c = Y.makeChar({ shirt: '#ffffff', pants: '#1b1b1b', skin: pick(SK), hat: null }); c.g.position.copy(d.p); c.g.rotation.y = d.yaw; casNPC.push({ c, kind: 'dealer', t: R(0, 5) }); });
  if (Y.casino.guard) { const c = Y.makeChar({ shirt: '#1b1b1b', pants: '#1b1b1b', skin: '#8d5524', hat: '#1b1b1b' }); c.g.position.copy(Y.casino.guard.p); c.g.rotation.y = Y.casino.guard.yaw; c.g.scale.setScalar(1.12); casNPC.push({ c, kind: 'guard', t: 0 }); }
  const waiter = Y.casino.waiter ? { c: Y.makeChar({ shirt: '#ffffff', pants: '#1b1b1b', skin: '#ffdbac' }), i: 0 } : null;
  if (waiter) { waiter.c.g.position.copy(Y.casino.waiter[0]); const tray = new THREE.Mesh(new THREE.BoxGeometry(.5, .04, .5), new THREE.MeshLambertMaterial({ color: '#d5d8dc' })); tray.position.set(.45, 1.45, .25); waiter.c.g.add(tray); for (let k = 0; k < 3; k++) { const gl = new THREE.Mesh(new THREE.BoxGeometry(.08, .18, .08), new THREE.MeshBasicMaterial({ color: pick(['#ffd166', '#ff6b9a', '#7dff9a']) })); gl.position.set(.3 + k * .14, 1.56, .25); waiter.c.g.add(gl); } }
  G.casinoLife = (dt) => {
    for (const n of casNPC) { n.t += dt; const c = n.c; if (n.kind === 'slot') { c.armR.rotation.x = -1.2 + (Math.sin(n.t * 2.2) > .85 ? .6 : 0); } else if (n.kind === 'dealer') { c.armL.rotation.x = -1 + Math.sin(n.t * 3) * .3; c.armR.rotation.x = -1 + Math.cos(n.t * 2.4) * .3; } else if (n.kind === 'table' || n.kind === 'bar') { c.armR.rotation.x = -.9 + Math.sin(n.t * 1.3) * .15; c.head.rotation.y = Math.sin(n.t * .5) * .4; } else if (n.kind === 'guard') { c.head.rotation.y = Math.sin(n.t * .4) * .6; } }
    if (waiter) { const tg = Y.casino.waiter[waiter.i]; tv.set(tg.x - waiter.c.g.position.x, 0, tg.z - waiter.c.g.position.z); if (tv.length() < .3) waiter.i = (waiter.i + 1) % Y.casino.waiter.length; else { waiter.c.g.position.addScaledVector(tv.normalize(), dt * 1.6); waiter.c.g.rotation.y = Math.atan2(tv.x, tv.z); Y.walkAnim(waiter.c, dt, 7, .4); waiter.c.armR.rotation.x = -1.4; } }
  };
  Y.addInter({ p: V(Y.casino.roulette.x, 1.1, Y.casino.roulette.z), r: 2.6, ok: () => P.mode === 'walk' && !P.carry, label: () => Y.t('roulette'), act: () => G.startMachine('roulette') });
  Y.casino.slots.forEach(sm => Y.addInter({ p: () => V(sm.scr.x, 1.4, sm.scr.z), r: 2.2, cone: .4, ok: () => P.mode === 'walk' && !P.carry, label: () => Y.t('slots'), act: () => G.startMachine('slot', sm) }));
  Y.addInter({ p: V(Y.casino.body.x, 1.2, Y.casino.body.z), r: 2.4, ok: () => P.mode === 'walk', label: () => Y.t('body'), act: () => openUI('body') });

  /* ---------- IN-WORLD CASINO MACHINES v2 (free cursor, polished HUD, hands-only) ---------- */
  scene.add(camera);
  const handMat = new THREE.MeshLambertMaterial({ color: '#f1c27d', depthTest: false }), cuffMat = new THREE.MeshLambertMaterial({ color: '#ff8a1f', depthTest: false });
  function makeHand(side) {
    const g = new THREE.Group(); const palm = new THREE.Mesh(new THREE.BoxGeometry(.1, .036, .11), handMat); g.add(palm); g.fingers = [];
    for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.position.set(-.036 + i * .024, 0, -.055); const f = new THREE.Mesh(new THREE.BoxGeometry(.021, .024, .065), handMat); f.position.z = -.03; p.add(f); g.add(p); g.fingers.push(p); }
    const th = new THREE.Mesh(new THREE.BoxGeometry(.026, .026, .06), handMat); th.position.set(-side * .058, .004, -.025); th.rotation.y = side * .55; g.add(th);
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(.112, .05, .035), cuffMat); cuff.position.z = .066; g.add(cuff);
    g.scale.setScalar(1.25); g.traverse(o => { if (o.isMesh) o.renderOrder = 60; }); g.visible = false; camera.add(g); return g;
  }
  const HL = makeHand(-1), HR = makeHand(1);
  const curl = (h, k) => h.fingers.forEach((f, i) => f.rotation.x = -k * (1.3 + i * .05));
  const toCam = p => camera.worldToLocal(p.clone());
  function setHand(h, target, rot, dt, sp) { const k = Math.min(1, dt * (sp || 12)); h.position.lerp(target, k); h.rotation.x += (rot.x - h.rotation.x) * k; h.rotation.y += (rot.y - h.rotation.y) * k; h.rotation.z += (rot.z - h.rotation.z) * k; }
  const UP = V(0, 1, 0);
  const CZ = $('#casino');

  /* ---- symbols ---- */
  const SYMS = ['box', 'cherry', 'bell', 'bar', 'seven', 'crown'], SW = { box: 30, cherry: 26, bell: 18, bar: 14, seven: 8, crown: 4 };
  const SNAME = { box: 'Colis', cherry: 'Cerise', bell: 'Cloche', bar: 'BAR', seven: 'Sept', crown: 'Couronne' };
  function drawSym(x, s) {
    x.lineWidth = 3; x.strokeStyle = '#1b1b1b'; x.lineJoin = 'round';
    if (s === 'box') { x.fillStyle = '#c98b4a'; x.fillRect(-16, -14, 32, 28); x.strokeRect(-16, -14, 32, 28); x.fillStyle = '#f2d49b'; x.fillRect(-16, -3, 32, 6); x.fillRect(-3, -14, 6, 28); }
    if (s === 'cherry') { x.strokeStyle = '#2e7d32'; x.beginPath(); x.moveTo(-8, 4); x.quadraticCurveTo(-2, -14, 8, -18); x.moveTo(8, 6); x.quadraticCurveTo(6, -8, 8, -18); x.stroke(); x.fillStyle = '#e53935'; x.strokeStyle = '#1b1b1b'; for (const [cx, cy] of [[-9, 8], [8, 9]]) { x.beginPath(); x.arc(cx, cy, 8, 0, 7); x.fill(); x.stroke(); } x.fillStyle = '#ffffff'; x.fillRect(-12, 4, 3, 3); x.fillRect(5, 5, 3, 3); }
    if (s === 'bell') { x.fillStyle = '#ffc93c'; x.beginPath(); x.moveTo(-14, 10); x.quadraticCurveTo(-12, -16, 0, -16); x.quadraticCurveTo(12, -16, 14, 10); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#b8860b'; x.fillRect(-16, 9, 32, 5); x.beginPath(); x.arc(0, 15, 4, 0, 7); x.fill(); }
    if (s === 'bar') { x.fillStyle = '#1b1b1b'; x.fillRect(-20, -10, 40, 20); x.fillStyle = '#ffd166'; x.fillRect(-20, -10, 40, 3); x.fillRect(-20, 7, 40, 3); x.fillStyle = '#ffffff'; x.font = 'bold 14px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BAR', 0, 1); }
    if (s === 'seven') { x.fillStyle = '#e53935'; x.font = 'bold 40px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText('7', 0, 2); x.fillText('7', 0, 2); }
    if (s === 'crown') { x.fillStyle = '#f2c14e'; x.beginPath(); x.moveTo(-18, 12); x.lineTo(-18, -8); x.lineTo(-9, 2); x.lineTo(0, -14); x.lineTo(9, 2); x.lineTo(18, -8); x.lineTo(18, 12); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#e53935'; x.fillRect(-3, 2, 6, 6); x.fillStyle = '#2e86de'; x.fillRect(-13, 4, 5, 5); x.fillRect(8, 4, 5, 5); }
  }
  const symURL = {}; SYMS.forEach(s => { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); x.translate(24, 24); drawSym(x, s); symURL[s] = c.toDataURL(); });
  Y.symURL = symURL; Y.drawSym = drawSym;
  function stripCanvas(blur) {
    const CW = 64, N = 12, c = document.createElement('canvas'); c.width = CW * N; c.height = 64; const x = c.getContext('2d');
    for (let i = 0; i < N; i++) { const gr = x.createLinearGradient(i * CW, 0, i * CW + CW, 0); gr.addColorStop(0, '#e9e2d2'); gr.addColorStop(.5, '#ffffff'); gr.addColorStop(1, '#e9e2d2'); x.fillStyle = gr; x.fillRect(i * CW, 0, CW, 64); x.save(); x.translate(i * CW + CW / 2, 32); x.rotate(Math.PI / 2); drawSym(x, SYMS[i % 6]); x.restore(); }
    if (!blur) return c; const b = document.createElement('canvas'); b.width = c.width; b.height = 64; const bx = b.getContext('2d'); for (let k = -6; k <= 6; k++) { bx.globalAlpha = .12; bx.drawImage(c, k * 5, 0); } return b;
  }
  const mkTex = cv => { const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
  const reelTex = mkTex(stripCanvas(false)), reelBlur = mkTex(stripCanvas(true));
  const reelGeo = new THREE.CylinderGeometry(.27, .27, .3, 32, 1, true); reelGeo.rotateZ(Math.PI / 2);
  const leverShaft = new THREE.CylinderGeometry(.025, .03, .5, 8), knobGeo = new THREE.SphereGeometry(.075, 14, 10);
  const bulbGeo = new THREE.BoxGeometry(.07, .07, .04);
  function buildSlot(sm) {
    const r = V().crossVectors(UP, sm.n); sm.r = r;
    sm.reels = [-1, 0, 1].map(k => { const g = new THREE.Group(); g.position.copy(sm.scr).addScaledVector(sm.n, -.26).addScaledVector(r, k * .37); g.lookAt(g.position.clone().add(sm.n)); const mat = new THREE.MeshLambertMaterial({ map: reelTex, emissive: '#666666', emissiveMap: reelTex, side: THREE.DoubleSide }); const m = new THREE.Mesh(reelGeo, mat); g.add(m); scene.add(g); const c = RI(0, 11); m.rotation.x = (c + .5) * Math.PI * 2 / 12; return { g, m, mat, from: 0, to: 0, t: 1, dur: 1, stopped: true, w: 0 }; });
    const lv = new THREE.Group(); lv.position.copy(sm.lev); lv.lookAt(lv.position.clone().add(sm.n)); const sh = new THREE.Mesh(leverShaft, new THREE.MeshLambertMaterial({ color: '#e3e8ee', emissive: '#222' })); sh.position.y = .25; lv.add(sh); const kn = new THREE.Mesh(knobGeo, new THREE.MeshLambertMaterial({ color: '#e53935', emissive: '#660000' })); kn.position.y = .52; lv.add(kn); scene.add(lv); sm.lever = lv; sm.knob = kn; sm.pull = 0; sm.pv = 0;
    /* win line + chase bulbs around the screen */
    const wl = new THREE.Mesh(new THREE.BoxGeometry(1.2, .035, .02), new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0 })); wl.position.copy(sm.scr).addScaledVector(sm.n, .04); wl.lookAt(wl.position.clone().add(sm.n)); scene.add(wl); sm.wl = wl;
    sm.bulbs = []; const bm = []; for (let i = 0; i < 22; i++) { const t = i / 22; let u, v; if (t < .25) { u = -1 + t * 8; v = 1; } else if (t < .5) { u = 1; v = 1 - (t - .25) * 8; } else if (t < .75) { u = 1 - (t - .5) * 8; v = -1; } else { u = -1; v = -1 + (t - .75) * 8; }
      const m = new THREE.Mesh(bulbGeo, new THREE.MeshBasicMaterial({ color: '#ffe9a8' })); m.position.copy(sm.scr).addScaledVector(r, u * .66).addScaledVector(UP, v * .47).addScaledVector(sm.n, .05); m.lookAt(m.position.clone().add(sm.n)); scene.add(m); sm.bulbs.push(m); }
  }
  Y.casino.slots.forEach(buildSlot);
  const bulbT = { t: 0 };
  function animBulbs(dt) {
    bulbT.t += dt; for (const sm of Y.casino.slots) { const act = G.mach && G.mach.sm === sm, win = act && G.mach.phase === 'result' && G.mach.win; const n = sm.bulbs.length; const head = Math.floor(bulbT.t * (act ? 22 : 8)) % n;
      sm.bulbs.forEach((b, i) => { const on = win ? Math.floor(bulbT.t * 12) % 2 === i % 2 : ((i - head + n) % n) < 4; b.material.color.set(on ? (win ? '#ffd166' : '#fff3c4') : '#7a5a2a'); });
      sm.wl.material.opacity = win ? (Math.sin(bulbT.t * 20) > 0 ? .95 : .2) : 0; }
  }

  /* ---- roulette: pads + chip stacks ---- */
  const RZ = Y.casino.roulette.z - 2.1, RX = Y.casino.roulette.x;
  /* ---- full European layout: every real bet (straight, split, street, corner, six-line, trio, basket, columns, dozens, even-money) ---- */
  const RREDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const RB = {}, rng = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const defB = (key, nums, pay, name, x, y, w, h, kind) => { RB[key] = { key, nums, pay, name, x, y, w, h, kind }; };
  const numAt = (c, r) => c * 3 + (3 - r);
  for (let c = 0; c < 12; c++) for (let r = 0; r < 3; r++) { const n = numAt(c, r); defB('n' + n, [n], 35, 'Plein ' + n, 1 + c, r, 1, 1, 'num'); }
  defB('n0', [0], 35, 'Plein 0', 0, 0, 1, 3, 'num');
  for (let c = 0; c < 12; c++) for (let r = 0; r < 2; r++) { const a2 = numAt(c, r), b2 = numAt(c, r + 1); defB('sv' + a2, [b2, a2], 17, 'Cheval ' + b2 + '-' + a2, 1 + c + .5, r + 1, .7, .34, 'hot'); }
  for (let c = 0; c < 11; c++) for (let r = 0; r < 3; r++) { const a2 = numAt(c, r), b2 = numAt(c + 1, r); defB('sh' + a2, [a2, b2], 17, 'Cheval ' + a2 + '-' + b2, 2 + c, r + .5, .34, .7, 'hot'); }
  for (let c = 0; c < 11; c++) for (let r = 0; r < 2; r++) { const ns = [numAt(c, r), numAt(c, r + 1), numAt(c + 1, r), numAt(c + 1, r + 1)].sort((p, q) => p - q); defB('co' + ns[0], ns, 8, 'Carré ' + ns.join('-'), 2 + c, r + 1, .36, .36, 'hot'); }
  for (let c = 0; c < 12; c++) defB('st' + c, rng(c * 3 + 1, c * 3 + 3), 11, 'Transversale ' + (c * 3 + 1) + '-' + (c * 3 + 3), 1 + c + .5, 3, .7, .3, 'hot');
  for (let c = 0; c < 11; c++) defB('sl' + c, rng(c * 3 + 1, c * 3 + 6), 5, 'Sixain ' + (c * 3 + 1) + '-' + (c * 3 + 6), 2 + c, 3, .36, .3, 'hot');
  defB('z3', [0, 3], 17, 'Cheval 0-3', 1, .5, .34, .7, 'hot'); defB('z2', [0, 2], 17, 'Cheval 0-2', 1, 1.5, .34, .7, 'hot'); defB('z1', [0, 1], 17, 'Cheval 0-1', 1, 2.5, .34, .7, 'hot');
  defB('t023', [0, 2, 3], 11, 'Trio 0-2-3', 1, 1, .36, .36, 'hot'); defB('t012', [0, 1, 2], 11, 'Trio 0-1-2', 1, 2, .36, .36, 'hot'); defB('bk', [0, 1, 2, 3], 8, 'Carré 0-1-2-3', 1, 3, .36, .3, 'hot');
  [[0, 3, '1re colonne (haut)'], [1, 2, '2e colonne'], [2, 1, '3e colonne (bas)']].forEach(([r, m, nm]) => defB('c' + r, rng(1, 36).filter(n => n % 3 === m % 3), 2, nm, 13, r, 1, 1, 'out'));
  [[0, '1re douzaine', 1], [1, '2e douzaine', 13], [2, '3e douzaine', 25]].forEach(([d, nm, s]) => defB('d' + d, rng(s, s + 11), 2, nm + ' (' + s + '-' + (s + 11) + ')', 1 + d * 4, 3, 4, 1, 'out'));
  [['lo', '1 à 18', rng(1, 18)], ['ev', 'Pair', rng(1, 36).filter(n => n % 2 === 0)], ['rd', 'Rouge', rng(1, 36).filter(n => RREDS.has(n))], ['bl', 'Noir', rng(1, 36).filter(n => !RREDS.has(n))], ['od', 'Impair', rng(1, 36).filter(n => n % 2)], ['hi', '19 à 36', rng(19, 36)]].forEach(([k, nm, ns], i) => defB(k, ns, 1, nm, 1 + i * 2, 4, 2, 1, 'out'));
  const PAYN = { 35: 'Plein · 35:1', 17: 'Cheval · 17:1', 11: 'Transversale/Trio · 11:1', 8: 'Carré · 8:1', 5: 'Sixain · 5:1', 2: '2:1', 1: '1:1' };
  /* 3D felt with the real layout */
  const FR = Y.casino.feltRect, FW = FR.x1 - FR.x0, FD = FR.z1 - FR.z0;
  const feltXY = (u, v) => V(FR.x0 + (u / 14) * FW, FR.y + .006, FR.z0 + (v / 5) * FD);
  { const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(2048 * FD / FW); const x = c.getContext('2d'), U = c.width / 14, Vv = c.height / 5;
    x.fillStyle = '#0d5c33'; x.fillRect(0, 0, c.width, c.height); const gr = x.createRadialGradient(c.width / 2, c.height / 2, 50, c.width / 2, c.height / 2, c.width * .6); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
    x.strokeStyle = '#f3e6c4'; x.lineWidth = 5; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const k in RB) { const b = RB[k]; if (b.kind === 'hot') continue; const X = b.x * U, Yy = b.y * Vv, W = b.w * U, H = b.h * Vv; x.strokeRect(X + 3, Yy + 3, W - 6, H - 6);
      if (b.kind === 'num') { const n = b.nums[0]; if (n) { x.fillStyle = RREDS.has(n) ? '#c0161f' : '#121212'; x.beginPath(); x.ellipse(X + W / 2, Yy + H / 2, W * .3, H * .34, 0, 0, Math.PI * 2); x.fill(); } x.fillStyle = '#fff'; x.font = `bold ${Math.round(H * .38)}px Georgia`; if (!n) { x.fillStyle = '#18b35a'; x.fillRect(X + 10, Yy + 10, W - 20, H - 20); x.fillStyle = '#fff'; x.font = `bold ${Math.round(U * .5)}px Georgia`; } x.fillText(String(n), X + W / 2, Yy + H / 2 + 4); }
      else { x.fillStyle = '#f3e6c4'; x.font = `bold ${Math.round(Vv * .32)}px Georgia`; let t = b.name; if (k[0] === 'c') t = '2 : 1'; if (k[0] === 'd') t = ['1re 12', '2e 12', '3e 12'][+k[1]]; if (k === 'rd' || k === 'bl') { x.fillStyle = k === 'rd' ? '#c0161f' : '#121212'; x.beginPath(); x.moveTo(X + W / 2, Yy + H * .2); x.lineTo(X + W * .75, Yy + H / 2); x.lineTo(X + W / 2, Yy + H * .8); x.lineTo(X + W * .25, Yy + H / 2); x.closePath(); x.fill(); } else x.fillText(t.toUpperCase(), X + W / 2, Yy + H / 2 + 3); } }
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8; const felt = new THREE.Mesh(new THREE.PlaneGeometry(FW, FD), new THREE.MeshLambertMaterial({ map: tex })); felt.rotation.x = -Math.PI / 2; felt.position.set((FR.x0 + FR.x1) / 2, FR.y, (FR.z0 + FR.z1) / 2); scene.add(felt); }
  const PADS = [];
  const chipGeo = new THREE.CylinderGeometry(.07, .07, .024, 18);
  const CHIPS = [{ v: 10, c: '#ecf0f1', e: '#2e86de' }, { v: 25, c: '#27ae60', e: '#ffffff' }, { v: 50, c: '#e74c3c', e: '#ffffff' }, { v: 100, c: '#1b1b1b', e: '#f2c14e' }, { v: 500, c: '#8e44ad', e: '#ffffff' }, { v: 1000, c: '#f2c14e', e: '#1b1b1b' }];
  const chipMat = {}; CHIPS.forEach(ch => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = ch.c; x.beginPath(); x.arc(32, 32, 32, 0, 7); x.fill(); x.fillStyle = ch.e; for (let i = 0; i < 8; i++) { x.save(); x.translate(32, 32); x.rotate(i / 8 * Math.PI * 2); x.fillRect(-4, -32, 8, 10); x.restore(); } x.beginPath(); x.arc(32, 32, 16, 0, 7); x.fill(); x.fillStyle = ch.c; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.fillText(ch.v, 32, 37); chipMat[ch.v] = [new THREE.MeshLambertMaterial({ color: ch.c }), new THREE.MeshLambertMaterial({ map: mkTex(c) }), new THREE.MeshLambertMaterial({ map: mkTex(c) })]; });
  const handChip = new THREE.Mesh(chipGeo, chipMat[10]); handChip.rotation.x = .3; handChip.position.set(0, -.035, -.06); HR.add(handChip); handChip.renderOrder = 61; handChip.visible = false;
  const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26], REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const ball = Y.casino.ball, wheel = Y.casino.wheel; const history = [];
  const ballLocal = (ang, r, h) => wheel.localToWorld(V(-r * Math.sin(ang), .13 + (h || 0), r * Math.cos(ang)));

  /* ---- HUD builders ---- */
  const fmt = n => Math.floor(n).toLocaleString('fr-CA') + ' $';
  function hudSlot(M) {
    CZ.dataset.k = 'slot';
    CZ.innerHTML = `<div class="cz-top"><div class="cz-t">LUCKY PARCEL<small>Machine à sous · 3 rouleaux</small></div><div class="cz-bal"><small>SOLDE</small><b id="czbal">${fmt(G.money)}</b></div></div>
      <div class="cz-pay" id="czpay">${[['crown', 50, 'Jackpot + couronne'], ['seven', 20, ''], ['bell', 8, ''], ['bar', 8, ''], ['box', 8, ''], ['cherry', 8, '']].map(([s, m, t]) => `<div><span>${[0, 1, 2].map(() => `<img src="${symURL[s]}" alt="">`).join('')}</span><b>×${m}</b>${t ? `<small>${t}</small>` : ''}</div>`).join('')}<div><span><img src="${symURL.cherry}" alt=""><img src="${symURL.cherry}" alt=""><i>?</i></span><b>×2</b></div><p>Chances de gagner : environ 1 sur 5 · jackpot 0,8 %</p></div>
      <div class="cz-bar"><div class="cz-bet"><button class="cz-pm" data-b="-1" aria-label="Baisser la mise">−</button><div class="cz-chip" id="czchip"><b id="czbet">${M.bet} $</b><small>MISE</small></div><button class="cz-pm" data-b="1" aria-label="Monter la mise">+</button></div>
      <button class="cz-go" data-a="go" id="czgo">TOURNER<small>Espace</small></button>
      <div class="cz-win"><small>DERNIER GAIN</small><b id="czwin">0 $</b></div>
      <button class="cz-q" data-a="quit">Quitter <kbd>${Y.keyName(Y.set.keys.use)}</kbd></button></div>
      <div class="cz-big" id="czbig"></div>`;
  }
  function hudRoulette(M) {
    CZ.dataset.k = 'roulette';
    const spot = b => `<button class="rt-${b.kind} ${b.kind === 'num' ? 'n' + (b.nums[0] === 0 ? 'z' : RREDS.has(b.nums[0]) ? 'r' : 'b') : ''}" data-rb="${b.key}" style="left:${b.x / 14 * 100}%;top:${b.y / 5 * 100}%;width:${b.w / 14 * 100}%;height:${b.h / 5 * 100}%;${b.kind === 'hot' ? `transform:translate(-50%,-50%)` : ''}">${b.kind === 'num' ? `<span>${b.nums[0]}</span>` : b.kind === 'out' ? `<span>${b.key[0] === 'c' ? '2:1' : b.key[0] === 'd' ? ['1<sup>re</sup> 12', '2<sup>e</sup> 12', '3<sup>e</sup> 12'][+b.key[1]] : b.key === 'rd' ? '<i class="dia r"></i>' : b.key === 'bl' ? '<i class="dia b"></i>' : b.name}</span>` : ''}<em class="rt-chip" id="rc_${b.key}"></em></button>`;
    const order = Object.values(RB).sort((p, q) => (p.kind === 'hot') - (q.kind === 'hot'));
    CZ.innerHTML = `<div class="cz-top"><div class="cz-t">ROULETTE EUROPÉENNE<small id="czmsg">Faites vos jeux</small></div><div class="cz-hist" id="czhist"></div><div class="cz-bal"><small>SOLDE</small><b id="czbal">${fmt(G.money)}</b></div></div>
      <div class="rt-wrap"><div class="rt-panel">
        <div class="rt-table" id="rtTable">${order.map(spot).join('')}</div>
        <div class="rt-info"><span id="rtTip">Choisis un jeton puis clique sur le tapis. Clique sur une ligne ou un coin pour miser sur plusieurs numéros. Clic droit : retirer.</span></div></div>
        <div class="rt-side"><div class="rt-rack">${CHIPS.map(c => `<button class="cz-ch ${c.v === M.chip ? 'on' : ''}" data-c="${c.v}" style="--c:${c.c};--e:${c.e}" aria-label="Jeton ${c.v}"><b>${c.v >= 1000 ? '1K' : c.v}</b></button>`).join('')}</div>
          <div class="rt-tot"><div><small>MISE TOTALE</small><b id="czbet">0 $</b></div><div><small>GAIN MAX</small><b id="rtmax">0 $</b></div></div>
          <div class="rt-acts"><button data-a="undo">Annuler</button><button data-a="double">Doubler</button><button data-a="rebet">Re-miser</button><button data-a="clear">Effacer</button></div>
          <button class="cz-go" data-a="go" id="czgo">LANCER<small>Espace</small></button>
          <button class="cz-q" data-a="quit">Quitter <kbd>${Y.keyName(Y.set.keys.use)}</kbd></button>
          <details class="rt-help"><summary>Règles et gains</summary><p>Plein ×36 · Cheval ×18 · Transversale/Trio ×12 · Carré ×9 · Sixain ×6 · Colonne/Douzaine ×3 · Rouge/Noir, Pair/Impair, 1-18/19-36 ×2 (mise comprise). Le 0 fait perdre les mises simples.</p></details></div></div>
      <div class="cz-big" id="czbig"></div>`;
    renderHist(); rtRender(M);
  }
  function rtRender(M) {
    let tot = 0; for (const k in RB) { const e = $('#rc_' + k); if (!e) continue; const v = M.bets[k] || 0; tot += v; e.textContent = v ? (v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'K' : v) : ''; e.className = 'rt-chip' + (v ? ' on c' + chipFor(v) : ''); }
    const t = $('#czbet'); if (t) t.textContent = fmt(tot); let best = 0; for (let n = 0; n <= 36; n++) { let w = 0; for (const k in M.bets) if (RB[k].nums.includes(n)) w += M.bets[k] * (RB[k].pay + 1); best = Math.max(best, w); } const mx = $('#rtmax'); if (mx) mx.textContent = fmt(best); M.stake = tot;
  }
  const chipFor = v => CHIPS.reduce((p, c) => v >= c.v ? c.v : p, 10);
  function rtPlace(M, key, v, silent) { if (M.phase !== 'idle') return false; if (G.money < v) { Y.sfx('bad'); big('Pas assez d’argent', 'lose'); return false; } G.money -= v; M.bets[key] = (M.bets[key] || 0) + v; M.hist.push([key, v]); bal(); if (!silent) { Y.sfx('chip'); rtChip3D(M, key, v); } rtRender(M); return true; }
  function rtChip3D(M, key, v) { const b = RB[key]; const u = b.kind === 'hot' ? b.x : b.x + b.w / 2, vv = b.kind === 'hot' ? b.y : b.y + b.h / 2; const p = feltXY(u, vv); M.stacks[key] = M.stacks[key] || []; const c = new THREE.Mesh(chipGeo, chipMat[chipFor(v)]); c.scale.setScalar(.6); c.position.set(p.x + R(-.008, .008), p.y + .008 + M.stacks[key].length * .0145, p.z + R(-.008, .008)); c.rotation.y = R(0, 6); scene.add(c); M.stacks[key].push(c); M.handTo = p.clone().setY(p.y + .05); M.handT = .3; handChip.material = chipMat[chipFor(v)]; handChip.visible = true; }
  function rtClear3D(M) { for (const k in M.stacks) M.stacks[k].forEach(c => scene.remove(c)); M.stacks = {}; }
  function rtRemove(M, key) { if (M.phase !== 'idle' || !M.bets[key]) return; G.money += M.bets[key]; delete M.bets[key]; (M.stacks[key] || []).forEach(c => scene.remove(c)); delete M.stacks[key]; M.hist = M.hist.filter(h => h[0] !== key); Y.sfx('chipStack'); bal(); rtRender(M); }
  function rtHover(key) { Y.$$('#rtTable .hl').forEach(e => e.classList.remove('hl')); const tip = $('#rtTip'); if (!key) { if (tip) tip.textContent = 'Choisis un jeton puis clique sur le tapis. Clique sur une ligne ou un coin pour miser sur plusieurs numéros. Clic droit : retirer.'; return; } const b = RB[key]; b.nums.forEach(n => { const e = $('[data-rb="n' + n + '"]'); if (e) e.classList.add('hl'); }); if (tip) tip.innerHTML = `<b>${b.name}</b> · ${b.nums.length} numéro${b.nums.length > 1 ? 's' : ''} · paie <b>×${b.pay + 1}</b> (${b.pay}:1)`; }
  function renderHist() { const h = $('#czhist'); if (h) h.innerHTML = history.slice(-12).map(n => `<i class="${n === 0 ? 'g' : REDS.has(n) ? 'r' : 'b'}">${n}</i>`).join(''); }
  function big(html, cls) { const b = $('#czbig'); if (!b) return; b.className = 'cz-big on ' + (cls || ''); b.innerHTML = html; clearTimeout(big.t); big.t = setTimeout(() => { b.className = 'cz-big'; }, 2600); }
  function bal() { const b = $('#czbal'); if (b) b.textContent = fmt(G.money); }
  function countUp(el, to) { const t0 = performance.now(), d = Math.min(1800, 400 + to * 2); const step = now => { const k = Math.min(1, (now - t0) / d); el.textContent = fmt(to * (1 - Math.pow(1 - k, 3))); if (Math.floor(k * 20) !== countUp.l) { countUp.l = Math.floor(k * 20); Y.sfx('tick'); } if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  CZ.addEventListener('contextmenu', e => { const b = e.target.closest('[data-rb]'); if (b && G.mach) { e.preventDefault(); rtRemove(G.mach, b.dataset.rb); } });
  CZ.addEventListener('mouseover', e => { if (!G.mach || G.mach.kind !== 'roulette') return; const b = e.target.closest('[data-rb]'); rtHover(b ? b.dataset.rb : null); });
  CZ.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !G.mach) return; const M = G.mach;
    if (b.dataset.a === 'quit') { exitMachine(); return; }
    if (b.dataset.a === 'go') { M.go = true; return; }
    if (b.dataset.b) { stepBet(M, +b.dataset.b); return; }
    if (b.dataset.p) { if (M.phase !== 'idle' || M.stake) { if (M.stake) { Y.sfx('bad'); big('Retire tes jetons d’abord', 'lose'); } return; } M.pad = +b.dataset.p; Y.$$('.cz-tg').forEach((x, i) => x.classList.toggle('on', i === M.pad)); Y.sfx('click'); return; }
    if (b.dataset.c) { if (M.kind === 'roulette') { M.chip = +b.dataset.c; Y.$$('.rt-rack .cz-ch').forEach(x => x.classList.toggle('on', +x.dataset.c === M.chip)); Y.sfx('chip'); } else addChip(M, +b.dataset.c); return; }
    if (b.dataset.rb) { rtPlace(M, b.dataset.rb, M.chip); return; }
    if (b.dataset.a === 'clear') { clearChips(M, true); return; }
    if (b.dataset.a === 'undo' && M.phase === 'idle' && M.hist.length) { const [k, v] = M.hist.pop(); M.bets[k] -= v; if (M.bets[k] <= 0) delete M.bets[k]; G.money += v; const s = M.stacks[k]; if (s && s.length) scene.remove(s.pop()); Y.sfx('chipStack'); bal(); rtRender(M); return; }
    if (b.dataset.a === 'double' && M.phase === 'idle') { const cur = Object.entries(M.bets); const need = cur.reduce((s, [, v]) => s + v, 0); if (!need || G.money < need) { Y.sfx('bad'); return; } cur.forEach(([k, v]) => rtPlace(M, k, v)); return; }
    if (b.dataset.a === 'rebet' && M.phase === 'idle') { const last = M.last || {}; const need = Object.values(last).reduce((s, v) => s + v, 0); if (!need || G.money < need || M.stake) { Y.sfx('bad'); return; } for (const k in last) rtPlace(M, k, last[k]); return; }
  });
  const SBETS = [10, 25, 50, 100, 250, 500, 1000];
  function stepBet(M, d) { if (M.phase !== 'idle') return; const i = clamp(SBETS.indexOf(M.bet) + d, 0, SBETS.length - 1); M.bet = SBETS[i]; M.tap = .35; Y.sfx('chip'); const e = $('#czbet'); if (e) { e.textContent = M.bet + ' $'; e.parentElement.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 180 }); } }
  function addChip(M, v) {
    if (M.phase !== 'idle') return; if (G.money < v) { Y.sfx('bad'); big('Pas assez d’argent', 'lose'); return; }
    G.money -= v; M.stake += v; bal(); $('#czbet').textContent = fmt(M.stake); Y.sfx('chip');
    handChip.material = chipMat[v]; handChip.visible = true; M.placeQ.push(v);
  }
  function clearChips(M, refund) { if (M.kind === 'roulette') { if (M.phase !== 'idle' && refund) return; if (refund) { const s = Object.values(M.bets).reduce((a, v) => a + v, 0); if (s) { G.money += s; Y.sfx('chipStack'); } } M.bets = {}; M.hist = []; rtClear3D(M); bal(); rtRender(M); return; } const p = PADS[M.pad]; if (refund && M.stake) { G.money += M.stake; Y.sfx('chipStack'); } M.stake = 0; p.stack.forEach(c => scene.remove(c)); p.stack = []; bal(); const e = $('#czbet'); if (e) e.textContent = '0 $'; }

  /* ---- machine lifecycle ---- */
  G.cardGames = G.cardGames || {}; G.CZ = CZ; G.fmtM = n => Math.floor(n).toLocaleString('fr-CA') + ' $'; G.exitMachine = () => exitMachine();
  G.startMachine = (kind, sm) => {
    if (G.mach) return; const M = G.mach = { kind, sm, phase: 'enter', t: 0, bet: 50, pad: 0, stake: 0, bets: {}, hist: [], stacks: {}, chip: 25, last: G.rtLast || null, placeQ: [], placeT: 0, from: camera.position.clone(), fromQ: camera.quaternion.clone(), look: V(), eye: V(), eye2: V(), look2: V(), camK: 0, tap: 0, go: false };
    while (M.bet > Math.max(10, G.money) && M.bet > 10) M.bet = SBETS[Math.max(0, SBETS.indexOf(M.bet) - 1)];
    if (G.cardGames[kind]) { M.eye.copy(sm.eye); M.look.copy(sm.look); M.eye2.copy(sm.eye); M.look2.copy(sm.look); G.cardGames[kind].hud(M); } else if (kind === 'slot') { M.eye.copy(sm.scr).addScaledVector(sm.n, 1.45).setY(1.98); M.look.copy(sm.scr).addScaledVector(UP, -.2); M.eye2.copy(sm.scr).addScaledVector(sm.n, 1.05).setY(1.96); M.look2.copy(sm.scr); hudSlot(M); }
    else if (kind === 'roulette') { M.eye.set(RX - .6, 2.55, RZ + 2.0); M.look.set(RX - .9, .85, RZ - .25); const wp = wheel.getWorldPosition(new THREE.Vector3()); M.eye2.set(wp.x, wp.y + 1.2, wp.z + .5); M.look2.set(wp.x, wp.y, wp.z - .04); hudRoulette(M); }
    casNPC.forEach(n => { if (Math.hypot(n.c.g.position.x - M.eye.x, n.c.g.position.z - M.eye.z) < 1.8 || (kind === 'slot' && Math.hypot(n.c.g.position.x - sm.p.x, n.c.g.position.z - sm.p.z) < 1.2)) { n.c.g.visible = false; n.hid = true; } });
    P.mode = 'machine'; HL.visible = HR.visible = true; HL.position.set(-.3, -.6, -.4); HR.position.set(.3, -.6, -.4);
    Y.uiOpen = 'mach'; try { document.exitPointerLock(); } catch (e) {} CZ.classList.add('on'); document.body.classList.add('mach'); Y.sfx('chip');
  };
  function exitMachine() {
    const M = G.mach; if (!M || !['idle', 'enter', 'result'].includes(M.phase) || (M.g && M.g.lock)) return; if (G.cardGames[M.kind] && G.cardGames[M.kind].leave) G.cardGames[M.kind].leave(M);
    if (M.kind === 'roulette' && M.phase === 'idle') clearChips(M, true); CZ.classList.remove('spinning');
    M.phase = 'exit'; M.t = 0; M.from.copy(camera.position); M.fromQ.copy(camera.quaternion); CZ.classList.remove('on'); document.body.classList.remove('mach'); handChip.visible = false;
    Y.uiOpen = false; Y.lock(Y.renderer.domElement);
  }
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion();
  function lookQ(eye, at) { m4.lookAt(eye, at, UP); return qq.setFromRotationMatrix(m4).clone(); }
  const ce = V(), cl = V();
  function updMachine(dt) {
    const M = G.mach; M.t += dt; Y.mouse.dx = Y.mouse.dy = 0;
    if (M.phase === 'enter' || M.phase === 'exit') {
      const k = Math.min(1, M.t / .6), e = k * k * (3 - 2 * k);
      const toEye = M.phase === 'enter' ? M.eye : V(P.pos.x, P.pos.y + 1.62, P.pos.z); const toQ = M.phase === 'enter' ? lookQ(M.eye, M.look) : new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(-(M.look.x - P.pos.x), -(M.look.z - P.pos.z)), 0, 'YXZ'));
      camera.position.lerpVectors(M.from, toEye, e); camera.quaternion.slerpQuaternions(M.fromQ, toQ, e);
      if (k >= 1) { if (M.phase === 'enter') M.phase = 'idle'; else { P.mode = 'walk'; P.yaw = Math.atan2(-(M.look.x - P.pos.x), -(M.look.z - P.pos.z)); P.pitch = 0; HL.visible = HR.visible = false; casNPC.forEach(n => { if (n.hid) { n.c.g.visible = true; n.hid = false; } }); G.mach = null; return; } }
    } else {
      const want = (M.kind === 'roulette' && (M.phase === 'spin' || (M.phase === 'result' && M.t2 < 2.6))) || (M.kind === 'slot' && M.phase === 'spin') ? 1 : 0;
      M.camK += (want - M.camK) * Math.min(1, dt * (M.kind === 'slot' ? 2.5 : 2));
      const e = M.camK * M.camK * (3 - 2 * M.camK); ce.lerpVectors(M.eye, M.eye2, M.kind === 'slot' ? e * .6 : e); cl.lerpVectors(M.look, M.look2, M.kind === 'slot' ? e * .6 : e);
      camera.position.copy(ce); camera.quaternion.copy(lookQ(ce, cl));
      if (M.shake > 0) { M.shake -= dt; camera.position.x += R(-1, 1) * M.shake * .02; camera.position.y += R(-1, 1) * M.shake * .02; }
    }
    camera.updateMatrixWorld();
    const idle = M.phase === 'idle';
    if (Y.hit('use') && (idle || M.phase === 'result') && !(M.g && M.g.lock)) { exitMachine(); return; }
    if (M.kind === 'slot') { const d = (Y.hit('fwd') ? 1 : 0) - (Y.hit('back') ? 1 : 0) + (Y.wheel ? -Math.sign(Y.wheel) : 0); if (d) stepBet(M, d); }
    else if (M.kind === 'roulette') { const d = (Y.hit('right') ? 1 : 0) - (Y.hit('left') ? 1 : 0); if (d && idle && !M.stake) { M.pad = clamp(M.pad + d, 0, 2); Y.$$('.cz-tg').forEach((x, i) => x.classList.toggle('on', i === M.pad)); Y.sfx('click'); } }
    Y.wheel = 0;
    if (Y.hit('jump')) M.go = true; Y.mouse.lp = false;
    const go = M.go && idle; M.go = false;
    M.tap = Math.max(0, M.tap - dt);
    const gb = $('#czgo'); if (gb) gb.classList.toggle('dis', !idle); CZ.classList.toggle('spin', M.kind === 'roulette' && M.phase === 'spin');
    if (G.cardGames[M.kind]) { HL.visible = HR.visible = false; G.cardGames[M.kind].logic(M, dt, go); } else if (M.kind === 'slot') slotLogic(M, dt, go); else rouletteLogic(M, dt, go);
  }
  /* ---- slots ---- */
  function slotLogic(M, dt, go) {
    const sm = M.sm;
    if (go) { if (G.money < M.bet) { Y.sfx('bad'); big('Pas assez d’argent', 'lose'); } else { G.money -= M.bet; bal(); M.phase = 'pull'; M.t2 = 0; M.spun = false; Y.sfx('lever'); } }
    if (M.phase === 'pull') { M.t2 += dt; if (M.t2 > .32 && !M.spun) { M.spun = true; startSpin(M); } if (M.t2 > .5) M.phase = 'spin'; }
    const tgt = M.phase === 'pull' && M.t2 < .32 ? 1.2 : 0; sm.pv += ((tgt - sm.pull) * 90 - sm.pv * 11) * dt; sm.pull += sm.pv * dt; sm.lever.rotation.x = sm.pull;
    let allStop = true;
    for (let i = 0; i < 3; i++) { const r = sm.reels[i]; if (r.stopped) continue; r.t += dt; const k = Math.min(1, r.t / r.dur);
      const e = k < .85 ? (k / .85) * .97 : .97 + (1 - Math.pow(1 - (k - .85) / .15, 2)) * .03; const os = k > .9 ? Math.sin((k - .9) / .1 * Math.PI) * .09 : 0;
      const prev = r.m.rotation.x; r.m.rotation.x = r.from + (r.to - r.from) * e + os; r.w = Math.abs(r.m.rotation.x - prev) / Math.max(dt, 1e-3);
      const blur = r.w > 9; if ((r.mat.map === reelBlur) !== blur) { r.mat.map = r.mat.emissiveMap = blur ? reelBlur : reelTex; r.mat.needsUpdate = true; }
      if (Math.floor(r.m.rotation.x / (Math.PI / 6)) !== r.lc) { r.lc = Math.floor(r.m.rotation.x / (Math.PI / 6)); if (!blur) Y.sfx('tick'); }
      if (k >= 1) { r.stopped = true; r.m.rotation.x = r.to; r.mat.map = r.mat.emissiveMap = reelTex; r.mat.needsUpdate = true; Y.sfx('reelStop'); M.shake = .15; if (i === 1 && M.res[0] === M.res[1]) { Y.sfx('alarm'); big('Encore un…', 'tease'); } } else allStop = false; }
    if (M.phase === 'spin' && allStop && M.spun) { M.spun = false; M.phase = 'result'; M.t2 = 0; slotPay(M); }
    if (M.phase === 'result') { M.t2 += dt; if (M.win && M.t2 < 1.5 && Math.random() < dt * 30) G.burst(sm.scr.clone().addScaledVector(UP, -.95).addScaledVector(sm.n, .5), 2, ['#ffd166', '#ffe9a8', '#f2c14e'], 2.5, 12, sm.n); if (M.t2 > 1.4) M.phase = 'idle'; }
    animBulbs(dt);
    /* hands */
    const kw = sm.knob.getWorldPosition(V()); const kr = toCam(kw); kr.y -= .03; kr.z += .07;
    const restR = V(.26, -.27, -.56), restL = V(-.25, -.3, -.56);
    const onLever = M.phase === 'pull' || M.phase === 'idle';
    setHand(HR, M.phase === 'pull' ? kr : M.phase === 'idle' ? restR.clone().lerp(kr, .5) : restR, V(-.25, -.15, -.35), dt, M.phase === 'pull' ? 30 : 9); curl(HR, M.phase === 'pull' ? 1 : onLever ? .6 : .3);
    setHand(HL, restL.clone().add(V(0, M.tap > 0 ? -.03 : Math.sin(M.t * 1.7) * .006, M.tap > 0 ? -.05 : 0)), V(-.45, .25, .2), dt, 14); curl(HL, M.tap > 0 ? .2 : .5);
    if (M.phase === 'result' && M.win) { const c = Math.sin(M.t2 * 16); HR.position.y += c * .012; HL.position.y -= c * .012; }
  }
  function wroll() { let r = Math.random() * 100; for (const s of SYMS) { if ((r -= SW[s]) < 0) return s; } return 'box'; }
  function startSpin(M) {
    const sm = M.sm; let res = [wroll(), wroll(), wroll()]; if (Math.random() < .008) res = ['crown', 'crown', 'crown']; M.res = res;
    const tease = res[0] === res[1];
    sm.reels.forEach((r, i) => { const occ = SYMS.indexOf(res[i]) + (Math.random() < .5 ? 0 : 6); let to = (occ + .5) * Math.PI * 2 / 12; const base = r.m.rotation.x; to += Math.PI * 2 * Math.ceil((base - to) / (Math.PI * 2)) + Math.PI * 2 * (4 + i * 2 + (tease && i === 2 ? 3 : 0)); r.from = base; r.to = to; r.t = 0; r.dur = 1.4 + i * .55 + (tease && i === 2 ? 1.3 : 0); r.stopped = false; });
    Y.sfx('reel');
  }
  function slotPay(M) {
    const r = M.res, v = M.bet; let mult = 0, msg = '';
    if (r.every(s => s === 'crown')) { mult = 50; msg = 'JACKPOT ROYAL'; if (!Y.meta.crown) { Y.meta.crown = true; Y.saveMeta(); } Y.sfx('unlock'); }
    else if (r.every(s => s === 'seven')) { mult = 20; msg = 'TRIPLE SEPT'; }
    else if (r[0] === r[1] && r[1] === r[2]) { mult = 8; msg = 'TROIS ' + SNAME[r[0]].toUpperCase(); }
    else if (r.filter(s => s === 'cherry').length >= 2) { mult = 2; msg = 'DEUX CERISES'; }
    M.win = mult > 0;
    if (mult) { const pay = v * mult; G.money += pay; G.stats.casino += pay - v; Y.meta.st.casinoWin = (Y.meta.st.casinoWin || 0) + pay - v; big(`<small>${msg}</small><b>+${fmt(pay)}</b>`, mult >= 20 ? 'jack' : 'win'); countUp($('#czwin'), pay); Y.sfx('win'); Y.sfx('coins'); M.shake = mult >= 8 ? .6 : .25; if (mult === 50) big(`<small>JACKPOT ROYAL · couronne débloquée</small><b>+${fmt(pay)}</b>`, 'jack'); }
    else { G.stats.casino -= v; $('#czwin').textContent = '0 $'; Y.sfx('stop'); }
    bal();
  }
  /* ---- roulette ---- */
  function rouletteLogic(M, dt, go) {
    if (M.handT > 0) { M.handT -= dt; setHand(HR, toCam(M.handTo), V(.25, 0, 0), dt, 16); curl(HR, .75); if (M.handT <= 0) handChip.visible = false; }
    else { const restR = V(.27, -.3, -.55); setHand(HR, restR, V(-.2, -.2, -.2), dt, 8); curl(HR, .55); }
    setHand(HL, V(-.27, -.33 + Math.sin(M.t * 1.6) * .005, -.58), V(-.4, .3, .2), dt, 6); curl(HL, .4);
    if (M.kind === 'roulette') HL.visible = HR.visible = M.phase !== 'spin' && M.phase !== 'result';
    if (go) { if (!M.stake) { Y.sfx('bad'); big('Pose des jetons d’abord', 'lose'); } else { M.phase = 'spin'; M.t2 = 0; startRoulette(M); $('#czmsg').textContent = 'Rien ne va plus'; CZ.classList.add('spinning'); G.rtLast = Object.assign({}, M.bets); } }
    if (M.phase === 'spin') spinRoulette(M, dt);
    if (M.phase === 'result') { M.t2 += dt; for (const k in M.stacks) { const won = RB[k].nums.includes(M.num); M.stacks[k].forEach(c => { if (won) c.position.y += dt * .05 * Math.min(1, M.t2); else { c.position.x -= dt * .6; c.position.z -= dt * 1.1; } }); }
      if (M.t2 > 3.2) { rtClear3D(M); M.bets = {}; M.hist = []; M.stake = 0; rtRender(M); Y.$$('#rtTable .win,#rtTable .won').forEach(e => e.classList.remove('win', 'won')); M.phase = 'idle'; $('#czmsg').textContent = 'Faites vos jeux'; CZ.classList.remove('spinning'); } }
  }
  function startRoulette(M) { M.win = false; M.num = Math.floor(Math.random() * 37); M.idx = ORDER.indexOf(M.num); M.w0 = wheel.rotation.y; M.W = R(8, 10); M.dur = 7.5; M.lastTick = 0; Y.sfx('reel'); M.bounces = [R(.82, .86), R(.88, .91), R(.93, .95)]; }
  function spinRoulette(M, dt) {
    M.t2 += dt; const k = Math.min(1, M.t2 / M.dur), e = 1 - Math.pow(1 - k, 3);
    wheel.rotation.y = M.w0 + M.W * e;
    const pocket = (M.idx + .5) / 37 * Math.PI * 2;
    const ang = pocket - Math.pow(1 - e, 1.6) * 46; const drop = Y.clamp((k - .72) / .16, 0, 1); const rad = .83 - drop * drop * .19;
    let hop = 0; for (const b of M.bounces) { const d = (k - b) / .03; if (d > 0 && d < 1) hop = Math.max(hop, Math.sin(d * Math.PI) * .05 * (1 - b)); }
    ball.position.copy(ballLocal(ang + (k > .82 && k < .96 ? Math.sin(k * 90) * .05 * (1 - k) * 6 : 0), rad, hop));
    const tick = Math.floor(ang * 37 / (Math.PI * 2)); if (tick !== M.lastTick && k > .55) { M.lastTick = tick; Y.sfx('ball'); }
    if (k >= 1) {
      const n = M.num, col = n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black', name = col === 'green' ? 'VERT' : col === 'red' ? 'ROUGE' : 'NOIR';
      M.phase = 'result'; M.t2 = 0; history.push(n); renderHist();
      let pay = 0; for (const k in M.bets) if (RB[k].nums.includes(n)) { pay += M.bets[k] * (RB[k].pay + 1); const e = $('[data-rb="' + k + '"]'); if (e) e.classList.add('won'); } const ce = $('[data-rb="n' + n + '"]'); if (ce) ce.classList.add('win');
      const net = pay - M.stake; G.money += pay; G.stats.casino += net; if (net > 0) Y.meta.st.casinoWin = (Y.meta.st.casinoWin || 0) + net;
      if (pay > 0) { M.win = true; big(`<i class="num ${col}">${n}</i><small>${name} · ${net >= 0 ? 'GAGNÉ' : 'récupéré'}</small><b>+${fmt(pay)}</b>`, pay >= M.stake * 10 ? 'jack' : 'win'); Y.sfx(pay >= M.stake * 10 ? 'jackpot' : 'win'); Y.sfx('coins'); $('#czmsg').textContent = net >= 0 ? 'Gagné !' : 'Une partie revient'; }
      else { big(`<i class="num ${col}">${n}</i><small>${name} · perdu</small><b>−${fmt(M.stake)}</b>`, 'lose'); Y.sfx('stop'); $('#czmsg').textContent = 'La banque ramasse'; }
      bal();
    }
  }
  G.tickWheelIdle = dt => { if (!G.mach || G.mach.kind !== 'roulette' || G.mach.phase !== 'spin') { if (!(G.mach && G.mach.kind === 'roulette' && G.mach.phase === 'result')) wheel.rotation.y += dt * .25; ball.position.copy(ballLocal(G.lastBall || 1, .64)); } else G.lastBall = null; };
  G.animBulbs = animBulbs;

  /* ---------- UI overlays (shop / roulette / slots / body) ---------- */
  let ui = null; G.ui = () => ui;
  function openUI(kind) { ui = kind; Y.uiOpen = true; try { document.exitPointerLock(); } catch (e) {} $('#ov').classList.add('on'); $('#ov').dataset.k = kind; renderUI(); Y.sfx('ui'); }
  G.closeUI = () => { ui = null; Y.uiOpen = false; $('#ov').classList.remove('on'); Y.lock(Y.renderer.domElement); };
  const money = () => Math.floor(G.money).toLocaleString('fr-CA') + ' $';
  let bet = 50, rSpin = false, sSpin = false, bSpin = false, bodyCol = 'r';
  G.openUI = k => openUI(k); G.renderUI = () => renderUI(); G.uiR = {};
  function renderUI() {
    const el = $('#ovc'); if (G.uiR[ui]) { el.innerHTML = G.uiR[ui](); return; } const top = `<div class="ovh"><h2>${ui === 'shop' ? 'Dépanneur Gaz-O-Rama' : ui === 'roulette' ? 'Roulette' : ui === 'slots' ? 'Machine à sous' : 'Pari corporel'}</h2><div class="ovm">${money()}</div><button class="xbtn" data-a="close" aria-label="Fermer">${Y.IC.x}</button></div>`;
    const chips = `<div class="chips">${[10, 50, 100, 250, 500].map(v => `<button class="chip ${bet === v ? 'sel' : ''}" data-bet="${v}">${v}</button>`).join('')}<button class="chip ${bet === -1 ? 'sel' : ''}" data-bet="-1">TOUT</button></div>`;
    if (ui === 'shop') el.innerHTML = top + `<div class="shopg">${SHOP.map(s => `<button class="sitem" data-buy="${s.id}"><b>${s.n}</b><span>${s.d}</span><i>${s.c} $</i></button>`).join('')}</div><p class="ovn">Munitions : ${P.ammo} + ${P.reserve} · Santé : ${Math.round(P.hp)}</p>`;
    else if (ui === 'roulette') el.innerHTML = top + `<div class="rl"><canvas id="rwheel" width="320" height="320"></canvas><div><p class="ovn">Mise : <b>${bet === -1 ? 'tout' : bet + ' $'}</b></p>${chips}<div class="rbets"><button class="rb red" data-r="red">ROUGE ×2</button><button class="rb black" data-r="black">NOIR ×2</button><button class="rb green" data-r="green">VERT ×36</button></div><p class="ovn small">Roulette européenne : 18 rouges, 18 noirs, 1 vert (0). Chances : rouge ou noir 48,6 %, vert 2,7 %.</p><div id="rres" class="res"></div></div></div>`;
    else if (ui === 'slots') el.innerHTML = top + `<div class="sl"><div class="reels">${[0, 1, 2].map(i => `<div class="reel" id="reel${i}"><div class="strip"></div></div>`).join('')}</div><div><p class="ovn">Mise : <b>${bet === -1 ? 'tout' : bet + ' $'}</b></p>${chips}<button class="btn big" data-a="spin">TIRER LE LEVIER</button><table class="pay"><tr><td>3 couronnes</td><td>JACKPOT ×50 + couronne</td><td>0,8 %</td></tr><tr><td>777</td><td>×20</td><td>1,6 %</td></tr><tr><td>3 identiques</td><td>×8</td><td>≈ 6 %</td></tr><tr><td>2 cerises</td><td>×2</td><td>≈ 12 %</td></tr></table><div id="sres" class="res"></div></div></div>`;
    else if (ui === 'body') {
      const broke = G.money <= 0; const parts = [['armL', 'Bras gauche', 1200, 'Tu porteras les colis d’une main, plus lentement. Plus d’échelle.'], ['armR', 'Bras droit', 1600, 'Plus de couteau ni de pistolet.'], ['leg', 'Jambe', 1000, 'Tu marches beaucoup plus lentement, plus de saut.'], ['eye', 'Œil', 600, 'La moitié de ta vision devient noire.']]; parts.forEach(p => { p[2] = Math.round(p[2] * (G.priceMul ? 1 / G.priceMul('butcher') : 1)); });
      el.innerHTML = top + `<div class="body"><p class="ovn">« Je ne prête qu’aux fauchés. Choisis un morceau de toi et une couleur. Si la flèche s’arrête sur ta couleur, je te donne l’argent. Sinon, je garde le morceau. » <b>Chances : 50 %.</b></p>${broke ? `<div class="bparts">${parts.map(([k, n, v, d]) => `<button class="bpart ${P.lost[k] ? 'gone' : ''}" data-body="${k}" data-v="${v}" ${P.lost[k] ? 'disabled' : ''}><b>${n}</b><i>+${v} $</i><span>${P.lost[k] ? 'Déjà perdu' : d}</span></button>`).join('')}</div>` : `<p class="res">Le Boucher te regarde : « Reviens quand tu seras à sec. » (ton argent doit être à 0 $ ou moins)</p>`}<div class="bpick"><span>Ta couleur :</span><button class="bcol r ${bodyCol === 'r' ? 'on' : ''}" data-bcol="r">ROUGE</button><button class="bcol k ${bodyCol === 'k' ? 'on' : ''}" data-bcol="k">NOIR</button></div><div class="bwrap"><div class="bptr"></div><div class="bwheel" id="bwheel"></div><div class="bhub"></div></div><div id="bres" class="res"></div></div>`;
    }
  }
  $('#ov').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; Y.sfx('click');
    if (b.dataset.a === 'close') { if (!rSpin && !sSpin && !bSpin) G.closeUI(); return; }
    if (b.dataset.bet) { bet = +b.dataset.bet; Y.$$('.chip').forEach(c => c.classList.toggle('sel', c === b)); Y.$$('.ovn b').forEach((x, i) => { if (i === 0 && ui !== 'body') x.textContent = bet === -1 ? 'tout' : bet + ' $'; }); return; }
    if (b.dataset.buy) { const s = SHOP.find(x => x.id === b.dataset.buy); const sc = Math.round(s.c * (G.priceMul ? G.priceMul('shop') : 1)); if (G.money < sc) { Y.sfx('bad'); return; } G.money -= sc; Y.sfx('coin'); if (s.id === 'ammo') P.reserve += 12; if (s.id === 'sammo') P.sReserve += 5; if (s.id === 'med') P.hp = Math.min(100, P.hp + 60); if (s.id === 'energy') G.energy = 60; if (s.id === 'can') T.fuel = Math.min(T.fuelMax, T.fuel + 15); renderUI(); return; }
    if (b.dataset.bcol) { bodyCol = b.dataset.bcol; Y.$$('.bcol').forEach(x => x.classList.toggle('on', x.dataset.bcol === bodyCol)); return; }
    if (b.dataset.body) spinBody(b.dataset.body, +b.dataset.v);
  });
  function takeBet() { const v = bet === -1 ? Math.floor(G.money) : bet; if (v <= 0 || G.money < v) { Y.sfx('bad'); return 0; } G.money -= v; return v; }
  /* body bet */
  function spinBody(part, val) {
    if (bSpin || P.lost[part] || G.money > 0) return; bSpin = true; const w = $('#bwheel'); const win = Math.random() < .5;
    const resCol = win ? bodyCol : (bodyCol === 'r' ? 'k' : 'r'); const segs = []; for (let i = 0; i < 24; i++) if ((i % 2 === 0) === (resCol === 'r')) segs.push(i); const sg = segs[Math.floor(Math.random() * segs.length)]; const end = 360 * 7 - (sg * 15 + (Math.random() - .5) * 9);
    w.classList.remove('go'); w.style.transform = 'rotate(0deg)'; void w.offsetWidth; w.style.setProperty('--end', end + 'deg'); w.classList.add('go'); Y.sfx('reel');
    const tick = setInterval(() => Y.sfx('tick'), 120);
    setTimeout(() => { clearInterval(tick); bSpin = false;
      if (win) { G.money += val; $('#bres').innerHTML = `<span class="w">${bodyCol === 'r' ? 'ROUGE' : 'NOIR'} — le Boucher te donne ${val} $. Tu gardes ton ${part === 'eye' ? 'œil' : 'membre'}.</span>`; Y.sfx('good'); }
      else { P.lost[part] = true; G.stats.limbs++; $('#bres').innerHTML = `<span class="l">${bodyCol === 'r' ? 'NOIR' : 'ROUGE'} — le Boucher garde ${part === 'armL' ? 'ton bras gauche' : part === 'armR' ? 'ton bras droit' : part === 'leg' ? 'ta jambe' : 'ton œil'}…</span>`; Y.sfx('saw'); applyLimbs(); if (part === 'armR' && P.slot > 1) P.slot = 1; }
      renderMoney(); setTimeout(() => { if (ui === 'body') renderUI(); }, 2200);
    }, 3600);
  }
  function applyLimbs() { G.applyBody ? G.applyBody() : ($('#eyepatch').style.display = P.lost.eye ? 'block' : 'none'); }
  G.applyLimbs = applyLimbs;
  function renderMoney() { const m = Y.$('.ovm'); if (m) m.textContent = money(); }

  /* ---------- map overlay ---------- */
  const mapC = $('#mapc'), mx = mapC.getContext('2d');
  function drawMap() {
    const W = mapC.width, H = mapC.height, S = W / (Y.EDGE * 2 + 20), o = W / 2, w2m = (x, z) => [o + x * S, o + z * S];
    mx.fillStyle = '#7cc25e'; mx.fillRect(0, 0, W, H);
    mx.fillStyle = '#5a5f6b'; for (const r of Y.ROADS) { const [a] = w2m(r, 0); mx.fillRect(a - 5 * S, w2m(0, -Y.EDGE)[1], 10 * S, Y.EDGE * 2 * S); const [, b] = w2m(0, r); mx.fillRect(w2m(-Y.EDGE, 0)[0], b - 5 * S, Y.EDGE * 2 * S, 10 * S); }
    for (const h of Y.houses) { const [a, b] = w2m(h.pos.x, h.pos.z); mx.fillStyle = '#e9d8b5'; mx.fillRect(a - 6 * S, b - 5 * S, 12 * S, 10 * S); }
    const lab = (x, z, t, c) => { const [a, b] = w2m(x, z); mx.fillStyle = c; mx.fillRect(a - 16, b - 8, 32, 16); mx.fillStyle = '#fff'; mx.font = 'bold 9px monospace'; mx.textAlign = 'center'; mx.fillText(t, a, b + 3); };
    lab(-62, -8, 'DÉPÔT', '#ff8a00'); lab(60, 55, 'GAZ', '#c0392b'); lab(0, -60, 'CASINO', '#8e2a4a'); lab(0, 2, 'PARC', '#2e7d32');
    for (const q of G.quests) if (q.state === 'todo' || q.state === 'waiting') { const [a, b] = w2m(q.house.pos.x, q.house.pos.z); mx.fillStyle = q.color; mx.beginPath(); mx.arc(a, b, 7, 0, 7); mx.fill(); mx.fillStyle = '#fff'; mx.font = 'bold 10px monospace'; mx.textAlign = 'center'; mx.fillText(q.mode === 'window' ? 'F' : '!', a, b + 4); }
    const [ta, tb] = w2m(T.pos.x, T.pos.z); mx.fillStyle = '#ff8a00'; mx.fillRect(ta - 5, tb - 5, 10, 10); mx.strokeStyle = '#000'; mx.strokeRect(ta - 5, tb - 5, 10, 10);
    const [pa, pb] = w2m(P.pos.x, P.pos.z); mx.save(); mx.translate(pa, pb); mx.rotate(-P.yaw); mx.fillStyle = '#fff'; mx.beginPath(); mx.moveTo(0, -9); mx.lineTo(6, 7); mx.lineTo(-6, 7); mx.closePath(); mx.fill(); mx.strokeStyle = '#000'; mx.stroke(); mx.restore();
  }

  /* ---------- HUD ---------- */
  const qList = $('#qlist');
  function hud(dt) {
    $('#hmoney').textContent = money(); $('#hmoney').classList.toggle('neg', G.money < 0);
    $('#rhp').style.setProperty('--p', Math.max(0, P.hp) + '%'); $('#rst').style.setProperty('--p', (P.stamina * 100) + '%');
    const pr = P.prompt; const pe = $('#prompt'); if (pr && !Y.uiOpen && !G.mach) { const l = pr.label(); pe.innerHTML = `<kbd>${Y.keyName(Y.set.keys.use)}</kbd> ${l}`; pe.classList.add('on'); } else if (P.mode === 'truck') { pe.innerHTML = `<kbd>${Y.keyName(Y.set.keys.use)}</kbd> ${Y.t('exit')} · <kbd>L</kbd> phares · <kbd>${Y.keyName(Y.set.keys.horn)}</kbd> klaxon`; pe.classList.add('on'); } else pe.classList.remove('on');
    if (!G.hotbarBuilt) { G.hotbarBuilt = true; $('#hotbar').innerHTML = ['hand', 'knife', 'pistol', 'sniper', 'box'].map((k, i) => `<div class="hs" data-s="${i + 1}"><b>${i + 1}</b><img src="${Y.iconURL(k)}" alt=""></div>`).join(''); }
    const cur = P.carry ? 5 : P.slot; Y.$$('.hs').forEach((el, i) => { el.classList.toggle('on', cur === i + 1); el.classList.toggle('off', (i === 4 && !P.carry) || (P.carry && i < 4)); if (i === 4) { const want = P.carry && P.carry.kind === 'ladder' ? 'ladder' : 'box'; if (el.dataset.ic !== want) { el.dataset.ic = want; el.querySelector('img').src = Y.iconURL(want); } } });
    $('#hslot').textContent = P.carry ? (P.carry.kind === 'ladder' ? 'Échelle' : 'Colis · ' + P.carry.q.house.name) : ['Mains', 'Couteau', 'Pistolet', 'Fusil de précision'][P.slot - 1];
    $('#hammo').innerHTML = !P.carry && P.slot === 3 ? `${P.ammo} <small>/ ${P.reserve}</small>` : !P.carry && P.slot === 4 ? `${P.sAmmo} <small>/ ${P.sReserve}</small>` : '';
    /* target bar */
    let tgt = null; if (P.mode === 'walk' && !G.mach) { camera.getWorldDirection(tv2); let bd = .996; for (const th of G.thieves) { if (th.st === 'ko') continue; tv.copy(th.c.g.position).setY(1.3).sub(camera.position); const d = tv.length(); if (d > 90) continue; const dot = tv.normalize().dot(tv2); if (dot > bd - (d < 8 ? .02 : 0)) { bd = dot; tgt = th; } } }
    $('#target').classList.toggle('on', !!tgt); if (tgt) { $('#tname').textContent = 'Voleur'; $('#thp').style.width = Math.max(0, tgt.hp) + '%'; }
    const inTruck = P.mode === 'truck'; $('#htruck').style.display = inTruck ? 'flex' : 'none';
    if (inTruck) { $('#hspeed').textContent = Math.round(Math.abs(T.speed) * 3.6); $('#hfuel').style.width = (T.fuel / T.fuelMax * 100) + '%'; $('#hfuel').classList.toggle('low', T.fuel / T.fuelMax < .2); }
    $('#xh').style.display = P.mode === 'truck' || P.carry || G.mach || (P.ads > .5) ? 'none' : 'block'; if (G.mach) $('#prompt').classList.remove('on');
    $('#hurt').style.opacity = P.hurtT * .6 + (P.hp < 30 ? .25 : 0);
    /* quest list */
    const active = G.quests.filter(q => q.state === 'todo' || q.state === 'waiting'); const done = G.quests.filter(q => q.state === 'done').length, failed = G.quests.filter(q => q.state === 'failed').length;
    $('#qhead').textContent = `${Y.t('quests')} ${done}/${G.quests.length}` + (failed ? ` · ${failed} ratée(s)` : '');
    const show = Y.act('quests') ? active : active.sort((a, b) => a.house.pos.distanceTo(P.pos) - b.house.pos.distanceTo(P.pos)).slice(0, 4);
    qList.innerHTML = show.map(q => `<div class="qi"><i style="background:${q.color}"></i><span>${q.house.name}<small>${Y.t(q.mode === 'window' ? 'window' : 'door')}${q.type !== 'normal' ? ' · ' + Y.t(q.type) : ''}${q.timer > 0 ? ' · ' + Math.ceil(q.timer) + ' s' : ''}${q.state === 'waiting' ? ' · le client arrive…' : ''}${T.bed.some(p => p.q === q) ? ' · dans le camion' : P.carry && P.carry.q === q ? ' · en main' : ''}</small></span><b>${Math.round(q.house.pos.distanceTo(P.pos))} m</b></div>`).join('') + (active.length > show.length ? `<div class="qmore">+${active.length - show.length} autres (maintiens ${Y.keyName(Y.set.keys.quests)})</div>` : '');
    /* compass */
    const comp = $('#compass'); let html = ''; const yaw = P.yaw; const pts = [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['O', -1, 0]];
    const toAng = (dx, dz) => Y.angDiff(yaw, Math.atan2(-dx, -dz));
    for (const [n, dx, dz] of pts) { const a = toAng(dx, dz); if (Math.abs(a) < 1.6) html += `<span style="left:${50 - a / 1.6 * 50}%">${n}</span>`; }
    for (const q of active) { const a = toAng(q.house.pos.x - P.pos.x, q.house.pos.z - P.pos.z); if (Math.abs(a) < 1.6) html += `<i style="left:${50 - a / 1.6 * 50}%;background:${q.color}"></i>`; }
    { const a = toAng(T.pos.x - P.pos.x, T.pos.z - P.pos.z); if (Math.abs(a) < 1.6 && P.mode !== 'truck') html += `<em style="left:${50 - a / 1.6 * 50}%">${Y.IC.truck}</em>`; }
    comp.innerHTML = html;
    if (Y.act('map')) { $('#map').classList.add('on'); drawMap(); } else $('#map').classList.remove('on');
    toastT -= dt; if (toastT <= 0) $('#toast').classList.remove('on');
  }

  /* ---------- run flow ---------- */
  G.start = (opts) => {
    G.opts = opts; G.mode = opts.mode || 'quests';
    [...G.pkgs].forEach(removePkg); G.thieves.forEach(t => scene.remove(t.c.g)); G.thieves = []; G.customers.forEach(c => scene.remove(c.c.g)); G.customers = [];
    G.quests.forEach(q => { clearQuest(q); if (q.cust) scene.remove(q.cust.c.g); }); G.quests = [];
    while (T.bed.length) T.unstow(); T.place(Y.depot.truckPos, Y.depot.truckYaw); Y.truck.group.visible = true; T.fuel = T.fuelMax; T.rearOpen = false; T.ladder = false; T.lights = false;
    Y.houses.forEach(h => { h.doorT = 0; });
    G.money = opts.startMoney || 0; G.stats = { deliv: 0, failed: 0, stolen: 0, ko: 0, heads: 0, earned: 0, casino: 0, xp: 0, limbs: 0, time: 0 }; G.spawnT = 25 / opts.thiefRate; G.energy = 0;
    P.hp = 100; P.stamina = 1; P.ammo = 12; P.reserve = 36; P.sAmmo = 5; P.sReserve = 20; P.ads = 0; P.carry = null; P.slot = 1; P.lost = { armL: false, armR: false, leg: false, eye: false }; P.prost = {}; P.band = {}; P.limpT = 0; P.bloodT = 0; G.debt = 0; G.insured = false; G.fund = null; G.bloodCd = 0; G.applyBody && G.applyBody(); applyLimbs();
    ladderToRack();
    if (G.mode === 'casino') { P.spawn(V(0, 0, -50), Math.PI); G.money = opts.startMoney || 1000; }
    else { makeQuests(opts); P.spawn(Y.depot.spawn, Y.depot.spawnYaw); }
    G.running = true; G.ended = false; Y.inGame = true; Y.$('#hud').classList.add('on'); $('#casinoinf').style.display = G.mode === 'casino' ? 'block' : 'none'; document.body.classList.toggle('casinomode', G.mode === 'casino');
    Y.toast(G.mode === 'casino' ? 'Mode casino infini : 1000 $ pour commencer' : 'Charge les colis dans le camion, puis va au garage !', 4);
    G.onStart && G.onStart(opts);
  };
  function checkEnd() { if (G.mode !== 'quests' || G.ended || CLI()) return; if (G.quests.filter(q => !q.bonus).every(q => q.state === 'done' || q.state === 'failed')) { G.ended = true; if (HOST()) nsend('all', { t: 'end' }); setTimeout(() => G.finish(false), 1800); } }
  G.finish = (quit) => {
    G.onFinish && G.onFinish(quit);
    G.running = false; Y.inGame = false; try { document.exitPointerLock(); } catch (e) {} Y.$('#hud').classList.remove('on'); Y.engine(false, 0);
    const s = G.stats, coins = Math.max(0, Math.round(G.money * .5)), xp = s.xp + s.deliv * 10;
    Y.meta.coins += coins; Y.meta.xp += xp; while (Y.meta.xp >= 200 + Y.meta.lvl * 120) { Y.meta.xp -= 200 + Y.meta.lvl * 120; Y.meta.lvl++; } Y.meta.runs++; Y.meta.st.kills += s.ko; Y.meta.st.heads += s.heads; Y.meta.st.deliv += s.deliv; Y.saveMeta(); Y.onRunEnd && Y.onRunEnd(s, G.opts, xp);
    const m = Math.floor(s.time / 60), sec = Math.floor(s.time % 60);
    $('#rtitle').textContent = quit ? 'Tournée abandonnée' : s.failed ? 'Tournée terminée' : 'Tournée parfaite !';
    $('#rstats').innerHTML = [['Livrés', s.deliv + ' / ' + G.quests.length], ['Ratés', s.failed], ['Volés', s.stolen], ['Voleurs KO', s.ko], ['Headshots', s.heads], ['Temps', m + ':' + String(sec).padStart(2, '0')], ['Argent final', money()], ['Casino', (s.casino >= 0 ? '+' : '') + s.casino + ' $'], ['Pièces gagnées', '+' + coins], ['XP', '+' + xp]].map(([a, b], i) => `<div class="stat" style="--i:${i}"><b>${b}</b><small>${a}</small></div>`).join('');
    Y.showScreen('results');
    /* clean the world so nothing from the run floats around in the menu */
    [...G.pkgs].forEach(removePkg); G.thieves.forEach(t => scene.remove(t.c.g)); G.thieves = []; G.customers.forEach(c => scene.remove(c.c.g)); G.customers = [];
    if (Y.uiOpen) { try { G.closeUI(); } catch (e) {} }
    G.quests.forEach(q => { clearQuest(q); if (q.cust) scene.remove(q.cust.c.g); }); while (T.bed.length) T.unstow(); P.carry = null; if (G.mach) { try { G.mach.g && (G.mach.g.lock = false); if (!['idle', 'enter', 'result'].includes(G.mach.phase)) G.mach.phase = 'idle'; G.exitMachine(); } catch (e) {} G.mach = null; }
  };
  G.playerDied = () => { if (G.dead) return; G.dead = true; if (P.carry) G.dropCarry(false); if (P.mode === 'truck') { T.seat = null; P.mode = 'walk'; } $('#hurt').style.opacity = 1; setTimeout(() => { const bill = G.insured ? 400 : 800; if (G.money >= bill) { G.money -= bill; Y.toast('K.O. ! Tu te réveilles à l’hôpital · facture ' + bill + ' $', 4); } else { const pay = Math.max(0, Math.floor(G.money)); G.money -= pay; G.debt = (G.debt || 0) + bill - pay; Y.toast('K.O. ! Réveil à l’hôpital · dette de ' + G.debt + ' $ (50 % de tes livraisons la rembourse)', 5); } P.hp = 100; const H = Y.hospital; P.spawn(H ? H.spawn : Y.depot.spawn, H ? H.spawnYaw : Y.depot.spawnYaw); Y.sfx('good'); G.dead = false; }, 1500); };

  /* ---------- main update ---------- */
  G.update = (dt) => {
    if (!G.running) return;
    const bg = () => { G.lifeTick && G.lifeTick(dt); if (!HOST()) return; Y.updateDoors(dt, G.doorActors()); updPkgs(dt); updQuestsLogic(dt); updThieves(dt); };
    if (G.mach) { G.stats.time += dt; updMachine(dt); bg(); updFx(dt); updPops(dt); G.casinoLife(dt); hud(dt); return; }
    if (Y.uiOpen) { bg(); hud(0); updPops(dt); return; }
    G.stats.time += dt; if (G.energy > 0) { G.energy -= dt; P.stamina = 1; }
    P.update(dt); Y.updateDoors(dt, G.doorActors()); updPkgs(dt); updQuestsLogic(dt); updThieves(dt); updFx(dt); updPops(dt);
    G.tickWheelIdle(dt); G.lifeTick && G.lifeTick(dt);
    clerk.g.rotation.y = Math.atan2(P.pos.x - clerk.g.position.x, P.pos.z - clerk.g.position.z) * 0 + 0; Y.idleAnim(clerk, dt); Y.idleAnim(croupier, dt); Y.idleAnim(bookie, dt);
    if (Y.casino.inside(P.pos) || P.pos.distanceTo(V(0, 0, -60)) < 45) G.casinoLife(dt);
    Y.ambience(dt, !Y.casino.inside(P.pos));
    hud(dt);
  };
  G.menuTick = (dt) => { T.update(dt, false); for (const h of Y.houses) h.pivot.rotation.y = h.rot + h.door; updFx(dt); };
})();
