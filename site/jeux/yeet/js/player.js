/* Yeet Express v2 — first-person player: controller, camera, viewmodel (hands, parcel, ladder, knife, pistol), interactions, truck enter/exit */
(function () {
  const Y = window.Y, { V, clamp, R, lerp } = Y;
  const camera = Y.camera, T = Y.truck;
  const P = Y.player = { pos: V(), vel: V(), yaw: 0, pitch: 0, onGround: true, hp: 100, stamina: 1, mode: 'walk', slot: 1, carry: null, eye: 1.62,
    ammo: 12, reserve: 36, sAmmo: 5, sReserve: 20, ads: 0, lost: { armL: false, armR: false, leg: false, eye: false }, transition: null, ladder: null, ladderY: 0, bob: 0, stepD: 0, hurtT: 0, prompt: null, shirt: '#2e86de', skin: '#f1c27d', look: { yaw: 0, pitch: 0 } };
  const R_ = .38, H_ = 1.75;

  /* ---------- viewmodel scene ---------- */
  const vmScene = new THREE.Scene(); const vmCam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, .01, 10); Y.vmCam = vmCam; Y.vmScene = vmScene;
  vmScene.add(new THREE.HemisphereLight('#ffffff', '#8c7a55', .85)); { const d = new THREE.DirectionalLight('#fff0d2', .6); d.position.set(1, 2, 1); vmScene.add(d); }
  const lam = c => new THREE.MeshLambertMaterial({ color: c });
  const shirtM = lam(P.shirt), skinBase = new THREE.MeshPhongMaterial({ color: P.skin, flatShading: true, shininess: 12, specular: 0x221a10 }), gloveM = lam('#3b3b3b');
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const root = new THREE.Group(); vmScene.add(root);
  function makeArm(side) { const g = new THREE.Group(); const skinM = skinBase.clone(); const sl = new THREE.Mesh(B(.13, .13, .6), shirtM); sl.position.z = .3; sl.visible = false; g.add(sl); const h = new THREE.Mesh(B(.14, .11, .12), skinM); h.position.z = -.03; g.add(h); const wr = new THREE.Mesh(B(.11, .09, .05), skinM); wr.position.z = .045; g.add(wr);
    const fing = []; for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set(side * (.051 - i * .034), .016, -.088); const s1 = new THREE.Mesh(B(.032, .036, .052), skinM); s1.position.z = -.024; f.add(s1); const j = new THREE.Group(); j.position.z = -.05; const s2 = new THREE.Mesh(B(.03, .032, .042), skinM); s2.position.z = -.019; j.add(s2); f.add(j); g.add(f); fing.push([f, j]); }
    const th = new THREE.Group(); th.position.set(side * -.07, -.008, -.03); th.rotation.y = side * .7; const ts = new THREE.Mesh(B(.04, .038, .065), skinM); ts.position.z = -.03; th.add(ts); g.add(th);
    g.userData = { sleeve: sl, fing, th, side, curl(c, spread) { fing.forEach((f, i) => { const v = Array.isArray(c) ? c[i] : c; f[0].rotation.x = -v * 1.25; f[1].rotation.x = -v * 1.35; f[0].rotation.y = (spread || 0) * side * (i - 1.5) * .12; }); }, thumb(v) { th.rotation.x = -v * .9; th.rotation.y = side * (.7 - v * .5); } };
    /* bandage wraps (after a hospital repair), bolts (basic prosthesis), glow seams (advanced prosthesis) */
    const wrapM = new THREE.MeshLambertMaterial({ color: '#f5f5f0' }), bloodM = new THREE.MeshBasicMaterial({ color: '#c62828' });
    const wraps = new THREE.Group(); for (const [z, r] of [[.04, .25], [-.005, -.3], [-.05, .2]]) { const m = new THREE.Mesh(B(.155, .125, .035), wrapM); m.position.set(0, 0, z); m.rotation.z = r * .3; m.rotation.y = r * .15; wraps.add(m); } const pad = new THREE.Mesh(B(.13, .022, .1), wrapM); pad.position.set(0, .062, -.035); wraps.add(pad); const spot = new THREE.Mesh(B(.045, .006, .04), bloodM); spot.position.set(side * .02, .075, -.04); wraps.add(spot); const tape = new THREE.Mesh(B(.06, .02, .05), new THREE.MeshLambertMaterial({ color: '#e8d9b5' })); tape.position.set(-side * .03, .066, .03); wraps.add(tape); wraps.visible = false; g.add(wraps);
    const boltM = new THREE.MeshPhongMaterial({ color: '#3b3f45', flatShading: true }); const bolts = new THREE.Group(); for (const [x, z] of [[-.045, .01], [.045, .01], [0, -.05], [-.045, -.06], [.045, -.06]]) { const b = new THREE.Mesh(B(.02, .012, .02), boltM); b.position.set(x, .058, z); bolts.add(b); } const seam = new THREE.Mesh(B(.145, .008, .006), boltM); seam.position.set(0, .057, -.015); bolts.add(seam); bolts.visible = false; g.add(bolts);
    const glowM = new THREE.MeshBasicMaterial({ color: '#4fe3ff' }); const glow = new THREE.Group(); for (const x of [-.05, .05]) { const s = new THREE.Mesh(B(.012, .006, .1), glowM); s.position.set(x, .058, -.02); glow.add(s); } const core = new THREE.Mesh(B(.04, .007, .04), glowM); core.position.set(0, .058, .03); glow.add(core); glow.visible = false; g.add(glow);
    g.userData.mat = skinM; g.userData.look = 'skin';
    g.userData.setLook = (k) => { g.userData.look = k; wraps.visible = k === 'band'; bolts.visible = k === 'basic'; glow.visible = k === 'adv';
      if (k === 'basic') { skinM.color.set('#7d838b'); skinM.shininess = 25; skinM.specular.set('#555555'); skinM.emissive.set('#000000'); }
      else if (k === 'adv') { skinM.color.set('#dfe6ee'); skinM.shininess = 140; skinM.specular.set('#ffffff'); skinM.emissive.set('#06222c'); }
      else { skinM.color.set(P.skin || '#f1c27d'); skinM.shininess = 12; skinM.specular.set('#221a10'); skinM.emissive.set('#000000'); } };
    g.scale.setScalar(.82); g.userData.curl(.9); root.add(g); return g; }
  const armL = makeArm(-1), armR = makeArm(1);
  /* held items */
  const pkgVM = new THREE.Mesh(B(.62, .46, .55), new THREE.MeshLambertMaterial({ map: Y.pixTex('cardboard') })); root.add(pkgVM);
  const pkgTag = new THREE.Mesh(B(.2, .12, .01), lam('#ffffff')); pkgTag.position.set(.12, .05, .28); pkgVM.add(pkgTag);
  const pkgTape = new THREE.Mesh(B(.64, .47, .1), lam('#e8cf9e')); pkgVM.add(pkgTape);
  const ladderVM = new THREE.Group(); { const m = lam('#bdc3c7'); for (const s of [-1, 1]) { const r = new THREE.Mesh(B(.05, 2.2, .05), m); r.position.x = s * .2; ladderVM.add(r); } for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(B(.4, .035, .035), m); r.position.y = -1 + i * .4; ladderVM.add(r); } } root.add(ladderVM);
  const knifeVM = new THREE.Group(); { const h = new THREE.Mesh(B(.04, .05, .16), lam('#3b2a1a')); knifeVM.add(h); const gd = new THREE.Mesh(B(.09, .02, .02), lam('#999')); gd.position.z = -.09; knifeVM.add(gd); const bl = new THREE.Mesh(B(.012, .055, .26), new THREE.MeshLambertMaterial({ color: '#e8eef2', emissive: '#333' })); bl.position.set(0, .005, -.23); knifeVM.add(bl); } root.add(knifeVM);
  /* ---------- low-poly faceted weapons (gunmetal blocks, flat shading) ---------- */
  const gm = (c, sh) => new THREE.MeshPhongMaterial({ color: c, map: Y.pixTex('gunmetal'), flatShading: true, shininess: sh == null ? 38 : sh, specular: 0x2a2a2a });
  const WM = { steel: gm('#7f8b99'), light: gm('#a3adba'), dark: gm('#3d434c'), black: gm('#24272d', 18), grip: gm('#2f3238', 8), lens: new THREE.MeshPhongMaterial({ color: '#8fd3ff', emissive: '#1d4a66', shininess: 120, specular: 0xffffff, flatShading: true }) };
  P.WM = WM;
  const oct = (r1, r2, l, m) => { const g = new THREE.CylinderGeometry(r1, r2, l, 8); g.rotateX(Math.PI / 2); return new THREE.Mesh(g, m); };
  const bx = (w, h, d, m) => new THREE.Mesh(B(w, h, d), m);
  const put = (par, mesh, x, y, z, rx, ry, rz) => { mesh.position.set(x, y, z); mesh.rotation.set(rx || 0, ry || 0, rz || 0); par.add(mesh); return mesh; };
  const mkFlash = (z) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), new THREE.MeshBasicMaterial({ color: '#ffd36b', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); f.position.z = z; return f; };
  /* pistol */
  const gunVM = new THREE.Group();
  put(gunVM, bx(.068, .07, .23, WM.dark), 0, .02, -.04);
  const slide = put(gunVM, bx(.074, .052, .27, WM.steel), 0, .07, -.05);
  for (let i = 0; i < 5; i++) put(slide, bx(.077, .036, .008, WM.dark), 0, 0, .065 + i * .014);
  put(gunVM, oct(.017, .017, .05, WM.black), 0, .068, -.205);
  put(gunVM, bx(.018, .02, .02, WM.black), 0, .104, -.165); put(gunVM, bx(.034, .02, .02, WM.black), 0, .104, .065);
  put(gunVM, bx(.064, .17, .085, WM.grip), 0, -.085, .045, .25);
  put(gunVM, bx(.014, .05, .07, WM.dark), 0, -.035, -.025);
  const mag = put(gunVM, bx(.05, .14, .06, WM.black), 0, -.11, .05, .25); const magHome = V(0, -.11, .05);
  const flash = mkFlash(-.25); flash.position.y = .068; gunVM.add(flash);
  root.add(gunVM);
  /* sniper rifle */
  const sniperVM = new THREE.Group();
  put(sniperVM, bx(.076, .092, .42, WM.light), 0, 0, -.05);
  put(sniperVM, oct(.046, .046, .36, WM.steel), 0, -.005, -.43);
  put(sniperVM, oct(.02, .02, .5, WM.dark), 0, 0, -.82);
  put(sniperVM, oct(.036, .036, .09, WM.dark), 0, 0, -1.08); put(sniperVM, oct(.042, .042, .025, WM.black), 0, 0, -1.13);
  for (let i = 0; i < 10; i++) put(sniperVM, bx(.05, .018, .026, WM.dark), 0, .056, -.2 + i * .036);
  const scope = new THREE.Group(); scope.position.set(0, .125, -.08); sniperVM.add(scope);
  put(scope, oct(.034, .034, .36, WM.black), 0, 0, 0); put(scope, oct(.034, .062, .08, WM.black), 0, 0, -.22); put(scope, oct(.064, .064, .05, WM.black), 0, 0, -.285);
  put(scope, oct(.045, .034, .06, WM.black), 0, 0, .2); put(scope, oct(.052, .052, .012, WM.lens), 0, 0, -.311); put(scope, oct(.03, .03, .012, WM.lens), 0, 0, .232);
  for (const z of [-.1, .08]) { put(scope, bx(.05, .05, .035, WM.dark), 0, -.045, z); put(scope, oct(.041, .041, .03, WM.steel), 0, 0, z); }
  put(scope, oct(.016, .016, .045, WM.steel), 0, .045, 0, Math.PI / 2); put(scope, oct(.016, .016, .045, WM.steel), .045, 0, 0, 0, Math.PI / 2);
  const bolt = new THREE.Group(); bolt.position.set(.04, .025, .08); sniperVM.add(bolt); put(bolt, oct(.012, .012, .07, WM.steel), .035, 0, 0, 0, Math.PI / 2); put(bolt, new THREE.Mesh(new THREE.SphereGeometry(.022, 6, 4), WM.steel), .075, -.012, 0);
  put(sniperVM, bx(.07, .1, .26, WM.dark), 0, -.025, .28); put(sniperVM, bx(.07, .17, .08, WM.dark), 0, -.065, .42); put(sniperVM, bx(.076, .18, .03, WM.black), 0, -.065, .47);
  put(sniperVM, bx(.06, .15, .07, WM.grip), 0, -.1, .13, .3);
  const smag = put(sniperVM, bx(.055, .1, .12, WM.black), 0, -.085, -.06); const smagHome = V(0, -.085, -.06);
  const sflash = mkFlash(-1.16); sniperVM.add(sflash);
  root.add(sniperVM);
  const flashLight = new THREE.PointLight('#ffcc66', 0, 8); Y.scene.add(flashLight);
  P.vm = { gun: gunVM, sniper: sniperVM, knife: knifeVM, root, armL, armR };
  P.setColors = (shirt, skin) => { shirtM.color.set(shirt); P.skin = skin; skinBase.color.set(skin); for (const a of [armL, armR]) if (a.userData.look === 'skin' || a.userData.look === 'band') a.userData.mat.color.set(skin); T.setArmColor(shirt, skin); };

  /* ---------- animation state ---------- */
  const A = P._A = { draw: 0, act: 0, actK: '', reload: 0, rdur: 1.7, bolt: 0, kick: 0, sway: V(), lastYaw: 0, lastPitch: 0, inspect: 0 };
  P.equip = s => {
    if (s === P.slot) return;
    if (P.carry && s !== 1) { Y.toast(Y.t('dropFirst') !== 'dropFirst' ? Y.t('dropFirst') : 'Lâche l’objet d’abord (G)'); return; }
    if (s !== 1 && P.lost.armR) { Y.toast('Tu n’as plus de bras droit…'); return; }
    P.stopInspect && P.stopInspect(); P.slot = s; A.draw = 1; P.startDraw && P.startDraw(s); if (s === 2 && !P.meleeTip) { P.meleeTip = 1; Y.toast && Y.toast('Clic gauche : coup rapide · Clic droit : gros coup'); } A.reload = 0; A.act = 0; A.bolt = 0; P.ads = 0; if (s > 1) Y.sfx('draw');
  };

  /* ---------- controller ---------- */
  P.spawn = (p, yaw) => { P.pos.copy(p); P.vel.set(0, 0, 0); P.yaw = yaw || 0; P.pitch = 0; P.mode = 'walk'; P.ladder = null; P.transition = null; T.seat = null; };
  const tmp = V(), fwd = V(), right = V();
  function walk(dt) {
    const k = Y.set.keys; const inF = Y.act('fwd') - Y.act('back'), inS = Y.act('right') - Y.act('left');
    const pr = P.prost || {}; const heavy = P.carry && (P.carry.kind === 'ladder' || (P.carry.heavy && pr.armL !== 'adv') || P.lost.armL);
    const cEdge = Y.hit('crouch'), sEdge = Y.hit('sprint'), cTog = Y.set.crouchMode === 'toggle', sTog = Y.set.sprintMode === 'toggle';
    if (cTog && cEdge) P.crouchOn = !P.crouchOn; if (sTog && sEdge) { P.sprintOn = !P.sprintOn; if (P.sprintOn) P.crouchOn = false; }
    if (sTog && inF <= 0) P.sprintOn = false;
    /* slide: crouch while sprinting */
    P.slideCd = Math.max(0, (P.slideCd || 0) - dt);
    const hv0 = Math.hypot(P.vel.x, P.vel.z);
    if (cEdge && !P.slide && P.sprinting && hv0 > 5.5 && P.onGround && P.slideCd <= 0) { P.slide = { t: 0, sp: Math.max(hv0 + 2.2, 9.5), dx: P.vel.x / hv0, dz: P.vel.z / hv0 }; Y.sfx('whoosh'); Y.sfx('draw'); if (cTog) P.crouchOn = true; P.sprintOn = false; }
    let wantC = cTog ? !!P.crouchOn : Y.act('crouch'); if (P.slide) wantC = true;
    P.crouchT = lerp(P.crouchT || 0, wantC ? 1 : 0, Math.min(1, dt * (P.slide ? 18 : 12))); if (wantC && !P.crouchSnd) { P.crouchSnd = 1; if (!P.slide) Y.sfx('step'); } if (!wantC) P.crouchSnd = 0;
    /* riding in the cargo bay: carry the player with the truck (position + heading) */
    const sprint = (sTog ? !!P.sprintOn : Y.act('sprint')) && P.stamina > .05 && inF > 0 && !heavy && (P.crouchT < .5 || (sTog && P.sprintOn)) && !P.slide;
    if (sprint && P.crouchOn && !P.slide) P.crouchOn = false;
    let sp = sprint ? 7.4 : 4.7; sp *= 1 - .5 * P.crouchT; if (heavy) sp = 3.6; if (P.carry && pr.armL === 'basic') sp *= .85; if (P.lost.leg) sp *= .55; if (pr.leg === 'basic') sp *= .82; if (pr.leg === 'adv') sp *= 1.1; if ((P.limpT || 0) > 0) sp *= .88;
    P.stamina = clamp(P.stamina + (sprint ? -.22 : .18 * ((P.bloodT || 0) > 0 ? .4 : 1)) * dt, 0, 1);
    fwd.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); right.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
    tmp.set(0, 0, 0).addScaledVector(fwd, inF).addScaledVector(right, inS); if (tmp.lengthSq() > 1) tmp.normalize();
    const accel = P.onGround ? 14 : 3;
    if (P.slide) { const S = P.slide; S.t += dt; S.sp *= 1 - 1.35 * dt; const steer = .35; S.dx = lerp(S.dx, S.dx + tmp.x * steer, dt * 2); S.dz = lerp(S.dz, S.dz + tmp.z * steer, dt * 2); const n = Math.hypot(S.dx, S.dz) || 1; S.dx /= n; S.dz /= n; P.vel.x = S.dx * S.sp; P.vel.z = S.dz * S.sp; if (P.onGround && Math.random() < dt * 14) Y.sfx('step');
      if (S.t > .95 || S.sp < 3.2) { P.slide = null; P.slideCd = .45; } }
    else { P.vel.x = lerp(P.vel.x, tmp.x * sp, Math.min(1, accel * dt)); P.vel.z = lerp(P.vel.z, tmp.z * sp, Math.min(1, accel * dt)); }
    P.roll = lerp(P.roll || 0, P.slide ? .07 : 0, Math.min(1, dt * 10));
    if (P.onGround && Y.hit('jump') && !P.lost.leg) { P.vel.y = pr.leg === 'basic' ? 5.4 : pr.leg === 'adv' ? 7 : 6.2; P.onGround = false; if (P.slide) { P.vel.x *= 1.05; P.vel.z *= 1.05; P.slide = null; P.slideCd = .45; P.crouchOn = false; } }
    P.vel.y -= 20 * dt;
    P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt; P.pos.y += P.vel.y * dt;
    const Hc = H_ - .6 * P.crouchT;
    const tc = T.walkCollide(P.pos, R_, P.pos.y, Hc);
    if (!tc.inside) Y.collideCyl(P.pos, R_, P.pos.y, P.pos.y + Hc);
    const gnd = tc.ground != null ? Math.max(tc.ground, tc.inside ? -1 : Y.groundAt(P.pos.x, P.pos.z, R_ * .7, P.pos.y)) : Y.groundAt(P.pos.x, P.pos.z, R_ * .7, P.pos.y);
    if (tc.inside && P.vel.y > 0 && P.pos.y + Hc > T.pos.y + 3.35) { P.pos.y = T.pos.y + 3.35 - Hc; P.vel.y = 0; }
    if (P.pos.y <= gnd) { if (P.vel.y < -12) { P.damage(Math.round((-P.vel.y - 12) * 6)); } P.pos.y = gnd; P.vel.y = 0; P.onGround = true; } else if (P.pos.y - gnd > .05) P.onGround = false;
    if (P.pos.y < gnd + .5 && P.onGround) P.pos.y = lerp(P.pos.y, gnd, Math.min(1, dt * 18));
    const hv = Math.hypot(P.vel.x, P.vel.z);
    if (P.onGround && hv > .5) { P.bob += hv * dt * 1.9; P.stepD += hv * dt; if (P.stepD > (sprint ? 2.1 : 1.6)) { P.stepD = 0; Y.sfx('step'); } } else P.bob *= .9;
    P.moving = hv; P.sprinting = sprint;
    if (tc.inside) { const l = T.toLocal(V(P.pos.x, 0, P.pos.z)); P.ride = { x: l.x, z: l.z, y: P.pos.y - T.pos.y, yaw: T.yaw, sp: T.speed }; if (!P.wasIn && l.z > -3.7) { P.wasIn = 1; Y.toast('Dans la remorque · vise un colis pour le prendre'); } } else { P.ride = null; P.wasIn = 0; }
    /* ladder grab */
    if (Y.game && Y.game.ladderEnt && Y.game.ladderEnt.placed) {
      const L = Y.game.ladderEnt; const d = Math.hypot(P.pos.x - L.base.x, P.pos.z - L.base.z);
      if (d < .9 && inF > 0 && P.pos.y < 1) { tmp.set(L.base.x - P.pos.x, 0, L.base.z - P.pos.z).normalize(); if (tmp.dot(fwd) > .3) { P.mode = 'ladder'; P.ladder = L; P.ladderY = P.pos.y; P.vel.set(0, 0, 0); } }
    }
  }
  function climb(dt) {
    const L = P.ladder, inF = Y.act('fwd') - Y.act('back');
    P.ladderY = clamp(P.ladderY + inF * 2.3 * dt, 0, L.top);
    if (inF && Math.floor(P.ladderY * 3) !== Math.floor((P.ladderY - inF * 2.3 * dt) * 3)) Y.sfx('climb');
    tmp.copy(L.base).addScaledVector(L.out, .45); P.pos.set(tmp.x, P.ladderY, tmp.z);
    if (Y.hit('jump') || (P.ladderY <= 0 && inF < 0)) { P.mode = 'walk'; P.ladder = null; P.pos.addScaledVector(L.out, .5); P.vel.set(0, 0, 0); }
  }
  P.damage = (n, from) => { if (Y.game && (Y.game.god || Y.game.dead)) return; P.hp = Math.max(0, P.hp - n); P.hurtT = 1; Y.sfx('hurt'); Y.shake(.3); if (P.hp <= 0 && Y.game) Y.game.playerDied(); };
  let shakeA = 0; Y.shake = a => { shakeA = Math.max(shakeA, a * (Y.set.shake == null ? 1 : Y.set.shake)); };

  /* ---------- truck enter / exit ---------- */
  const ent = { from: V(), to: V(), t: 0, dur: .45, onDone: null, fromYaw: 0 };
  function startTransition(to, dur, done) { P.transition = { from: camera.position.clone(), to, t: 0, dur, done }; }
  P.enterTruck = (seat) => {
    const doorObj = seat === 'driver' ? T.dFL : seat === 'front' ? T.dFR : seat === 'rearL' ? T.dRL : T.dRR;
    doorObj.open = 1; Y.sfx('door');
    const s = T.seats.find(x => x.name === seat);
    P.mode = 'enter'; T.seat = seat; P.look.yaw = 0; P.look.pitch = -.05;
    startTransition(() => T.local(s.eye.x, s.eye.y, s.eye.z), .5, () => { P.mode = 'truck'; doorObj.open = 0; setTimeout(() => Y.sfx('doorShut'), 120); });
  };
  P.exitTruck = () => {
    const seat = T.seat; const doorObj = seat === 'driver' ? T.dFL : seat === 'front' ? T.dFR : seat === 'rearL' ? T.dRL : T.dRR; const side = doorObj.side;
    if (Math.abs(T.speed) > 4) { Y.toast('Arrête le camion avant de sortir'); return; }
    T.speed = 0; doorObj.open = 1; Y.sfx('door');
    const s = T.seats.find(x => x.name === seat); let out = T.local(side * 2.1, 0, s.eye.z);
    const test = out.clone(); Y.collideCyl(test, R_, 0, H_); if (test.distanceTo(out) > .3) { out = T.local(0, 0, -5); }
    P.mode = 'exit';
    startTransition(() => V(out.x, 1.62, out.z), .45, () => { P.mode = 'walk'; P.pos.set(out.x, 0, out.z); P.yaw = T.yaw + Math.PI + P.look.yaw + (side < 0 ? -Math.PI / 2 : Math.PI / 2) * 0; P.yaw = T.yaw + Math.PI; P.pitch = 0; T.seat = null; doorObj.open = 0; setTimeout(() => Y.sfx('doorShut'), 120); });
  };

  /* ---------- interactions ---------- */
  const look = V();
  function findPrompt() {
    camera.getWorldDirection(look); let best = null, bs = -1;
    const eye = camera.position;
    for (const o of Y.inter) {
      if (o.ok && !o.ok()) continue; const p = typeof o.p === 'function' ? o.p() : o.p; if (!p) continue;
      tmp.copy(p).sub(eye); const d = tmp.length(); const r = o.r || 2.2; if (d > r + 1.6) continue;
      const flat = Math.hypot(p.x - P.pos.x, p.z - P.pos.z); if (flat > r) continue;
      const dot = tmp.normalize().dot(look); if (dot < (o.cone || .55)) continue;
      const score = dot - d * .05 + (o.pri || 0); if (score > bs) { bs = score; best = o; }
    }
    return best;
  }

  /* ---------- weapons ---------- */
  function fire() {
    const sn = P.slot === 4;
    if (A.draw > .2 || A.reload > 0 || A.act > 0 || A.bolt > 0) return;
    const am = sn ? 'sAmmo' : 'ammo', rs = sn ? 'sReserve' : 'reserve';
    if (P[am] <= 0) { Y.sfx('empty'); A.act = .15; A.actK = 'dry'; if (P[rs] > 0) startReload(); return; }
    P[am]--; P.onAct && P.onAct('fire'); A.act = sn ? .2 : .14; A.actK = 'fire'; A.kick = 1; Y.sfx(sn ? 'sniper' : 'gun'); P.sfxW && P.sfxW('fire'); Y.shake(sn ? .35 : .08);
    const fl = sn ? sflash : flash; fl.material.opacity = 1; fl.rotation.z = R(0, 6); flashLight.position.copy(camera.position).addScaledVector(look.set(0, 0, -1).applyQuaternion(camera.quaternion), 1.2); flashLight.intensity = sn ? 6 : 3;
    const spread = sn ? (P.ads > .9 ? 0 : .07) : (P.ads > .9 ? .004 : .018);
    const dir = new THREE.Vector3(R(-spread, spread), R(-spread, spread), -1).normalize().applyQuaternion(camera.quaternion);
    Y.game && Y.game.shoot(camera.position.clone(), dir, sn ? 400 : 120, sn ? 'sniper' : 'gun');
    P.pitch += sn ? .07 : .025; P.yaw += R(-.01, .01) * (sn ? 2 : 1);
    if (sn && P.sAmmo > 0) { A.bolt = .95; setTimeout(() => Y.sfx('bolt'), 260); }
  }
  function startReload() { const sn = P.slot === 4; const am = sn ? 'sAmmo' : 'ammo', rs = sn ? 'sReserve' : 'reserve', max = sn ? 5 : 12; if (A.reload > 0 || P[am] >= max || P[rs] <= 0) return; P.onAct && P.onAct('reload'); A.rdur = (sn ? 2.4 : 1.7) * ((P.prost || {}).armR === 'basic' ? 1.4 : (P.prost || {}).armR === 'adv' ? .75 : 1); A.reload = A.rdur; A.bolt = 0; Y.sfx('magOut'); P.sfxW && P.sfxW('magOut'); }
  function heavy() { if (A.draw > .2 || A.act > 0) return; P.onAct && P.onAct('heavy'); A.act = .95; A.actK = 'heavy'; Y.sfx('draw'); setTimeout(() => { Y.sfx('whoosh'); Y.sfx('knife'); P.sfxW && P.sfxW('swing'); }, 380); setTimeout(() => { Y.shake && Y.shake(.25); Y.game && Y.game.shoot(camera.position.clone(), new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), 2.9, 'knifeH'); }, 470); }
  function slash() { if (A.draw > .2 || A.act > 0) return; P.onAct && P.onAct('slash'); A.act = .42; A.actK = 'slash'; Y.sfx('knife'); P.sfxW && P.sfxW('swing'); setTimeout(() => { Y.game && Y.game.shoot(camera.position.clone(), new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), 2.4, 'knife'); }, 90); }

  /* ---------- per-frame ---------- */
  P.update = (dt) => {
    const sens = .0022 * (P.ads > .5 ? (P.slot === 4 ? Y.set.sensScope : Y.set.sensAim) : (P.mode === 'truck' ? Y.set.sens * Y.set.sensVeh : Y.set.sens));
    const mdx = Y.mouse.dx, mdy = Y.mouse.dy * (Y.set.invertY ? -1 : 1); Y.mouse.dx = Y.mouse.dy = 0;
    if (P.mode === 'truck' || P.mode === 'enter' || P.mode === 'exit') {
      P.look.yaw = clamp(P.look.yaw - mdx * sens, -2.1, 2.1); P.look.pitch = clamp(P.look.pitch - mdy * sens, -1.1, .9);
    } else { P.yaw -= mdx * sens; P.pitch = clamp(P.pitch - mdy * sens, -1.5, 1.5); }
    A.lastYaw = mdx; A.lastPitch = mdy;
    P.hurtT = Math.max(0, P.hurtT - dt * 1.5); if (P.hp < 100 && P.hp > 0) P.hp = Math.min(100, P.hp + dt * 1.5);
    if (P.mode === 'walk') walk(dt); else if (P.mode === 'ladder') climb(dt);
    /* truck */
    const driving = P.mode === 'truck' && T.seat === 'driver';
    if (driving) T.auto = null;
    T.auto = null;
    let ai = null; if (T.auto) { const a = T.auto; a.t += dt;
      if (!a.wp) { a.wp = [[-47, 13], [-47, 30], [-30, 30], [-30, -30], [-90, -30], [-90, 30], [-47, 30]]; a.i = 0; a.stuck = 0; a.rev = 0; }
      const w = a.wp[a.i], dx = w[0] - T.pos.x, dz = w[1] - T.pos.z, dist = Math.hypot(dx, dz);
      if (dist < 6) { a.i = a.i + 1 >= a.wp.length ? 1 : a.i + 1; }
      const diff = Y.angDiff(T.yaw, Math.atan2(dx, dz)), sv = T.speed, want = Math.abs(diff) > .7 ? 5 : Math.abs(diff) > .3 ? 7.5 : 11;
      if (a.rev > 0) { a.rev -= dt; ai = { down: true, left: diff < 0, right: diff > 0 }; }
      else { ai = { up: sv < want, down: sv > want + 2, left: diff > .06, right: diff < -.06 }; if (Math.abs(sv) < .6 && a.t > 2) { a.stuck += dt; if (a.stuck > 1.4) { a.rev = 1.3; a.stuck = 0; } } else a.stuck = 0; } }
    T.update(dt, driving || !!ai, driving ? { up: Y.act('fwd'), down: Y.act('back'), left: Y.act('left'), right: Y.act('right'), hand: Y.act('jump'), horn: Y.act('horn') } : ai);
    if (P.ride && P.mode === 'walk') { const w = T.local(P.ride.x, 0, P.ride.z); P.pos.x = w.x; P.pos.z = w.z; P.pos.y = Math.max(P.pos.y, T.pos.y + P.ride.y - .02); P.yaw += Y.angDiff(P.ride.yaw, T.yaw); P.ride.yaw = T.yaw; const dv = T.speed - P.ride.sp; P.ride.sp = T.speed; if (Math.abs(dv) > 3.5) { Y.shake(Math.min(.5, Math.abs(dv) / 20)); Y.sfx('thud'); } }
    if (driving && Y.hit('map')) {}
    if (P.mode === 'truck' && Y.hit('jump') && !driving) {}
    if (driving && Y.pressed['KeyL']) { Y.pressed['KeyL'] = false; T.lights = !T.lights; Y.sfx('ui'); }
    /* camera */
    shakeA = Math.max(0, shakeA - dt * 2.5); const sh = shakeA * shakeA;
    if (P.transition) {
      const tr = P.transition; tr.t += dt / tr.dur; const k = Math.min(1, tr.t), e = k * k * (3 - 2 * k);
      camera.position.copy(tr.from).lerp(tr.to(), e);
      const yawTarget = P.mode === 'enter' ? T.yaw + Math.PI + P.look.yaw : T.yaw + Math.PI; const pitchT = P.mode === 'enter' ? P.look.pitch : 0;
      camera.rotation.set(0, 0, 0); camera.rotation.order = 'YXZ'; camera.rotation.y = P.yaw + Y.angDiff(P.yaw, yawTarget) * e; camera.rotation.x = lerp(P.pitch, pitchT, e);
      if (k >= 1) { const d = tr.done; P.transition = null; d && d(); if (P.mode === 'walk') { P.yaw = camera.rotation.y; P.pitch = 0; } }
    } else if (P.mode === 'truck') {
      const s = T.seats.find(x => x.name === T.seat); camera.position.copy(T.local(s.eye.x, s.eye.y + Math.sin(performance.now() * .02) * Math.min(.01, Math.abs(T.speed) * .0006), s.eye.z));
      camera.rotation.order = 'YXZ'; camera.rotation.set(P.look.pitch, T.yaw + Math.PI + P.look.yaw, 0);
      P.yaw = T.yaw + Math.PI + P.look.yaw; P.pitch = P.look.pitch;
      P.pos.set(camera.position.x, 0, camera.position.z);
    } else {
      const bobY = Y.set.gfx.bob ? Math.sin(P.bob * 2) * .05 * Math.min(1, P.moving || 0) : 0, bobX = Y.set.gfx.bob ? Math.cos(P.bob) * .03 * Math.min(1, P.moving || 0) : 0;
      const eyeH = (P.lost.leg ? 1.45 : P.eye) - .62 * (P.crouchT || 0);
      camera.position.set(P.pos.x + Math.cos(P.yaw) * bobX, P.pos.y + eyeH + bobY, P.pos.z - Math.sin(P.yaw) * bobX);
      camera.rotation.order = 'YXZ'; camera.rotation.set(P.pitch, P.yaw, P.roll || 0);
    }
    if (sh > 0) { camera.position.x += R(-1, 1) * sh * .15; camera.position.y += R(-1, 1) * sh * .15; camera.rotation.z = R(-1, 1) * sh * .03; }
    const canAds = P.mode === 'walk' && !P.carry && (P.slot === 3 || P.slot === 4); if (Y.mouse.rt) { Y.mouse.rt = false; P.adsT = canAds ? !P.adsT : false; } if (!canAds) P.adsT = false;
    const adsOn = canAds && (Y.set.adsMode === 'toggle' ? P.adsT : Y.mouse.r) && A.reload <= 0; P.ads += ((adsOn ? 1 : 0) - P.ads) * Math.min(1, dt * (P.slot === 4 ? 9 : 12));
    if (adsOn && !P.wasAds && P.slot === 4) Y.sfx('scope'); P.wasAds = adsOn;
    const fovT = P.ads > .05 ? Y.lerp(Y.set.fov, P.slot === 4 ? 17 : Y.set.fov - 14, P.ads) : Y.set.fov + (P.sprinting && P.moving > 5 ? 7 : 0) + (P.slide ? 9 : 0) + (P.mode === 'truck' ? Math.abs(T.speed) * .25 : 0);
    if (Math.abs(camera.fov - fovT) > .05) { camera.fov = P.ads > .05 ? fovT : lerp(camera.fov, fovT, Math.min(1, dt * 6)); camera.updateProjectionMatrix(); }
    const sc = document.getElementById('scope'); if (sc) sc.style.display = P.slot === 4 && P.ads > .85 && P.mode === 'walk' ? 'block' : 'none';
    camera.updateMatrixWorld();
    Y.followSun(camera.position);

    /* interactions */
    const busy = P.transition || P.mode === 'enter' || P.mode === 'exit';
    P.prompt = busy ? null : findPrompt();
    if (!busy && Y.hit('use')) {
      if (P.mode === 'truck') P.exitTruck();
      else if (P.prompt) P.prompt.act();
    }
    /* slots */
    if (!busy && P.mode !== 'truck') {
      if (Y.hit('slot1')) P.equip(1); if (Y.hit('slot2')) P.equip(2); if (Y.hit('slot3')) P.equip(3); if (Y.hit('slot4')) P.equip(4);
      if (Y.wheel) { const s = ((P.slot - 1 + (Y.wheel > 0 ? 1 : -1)) % 4 + 4) % 4 + 1; Y.wheel = 0; if (!P.carry) P.equip(s); }
      if (Y.hit('drop') && P.carry) Y.game.dropCarry(false);
      if (Y.hit('inspect') && P.slot > 1 && !P.carry && A.reload <= 0 && A.act <= 0 && P.startInspect) { if (P.inspecting()) P.stopInspect(); else P.startInspect(); }
      if (Y.hit('reload') && (P.slot === 3 || P.slot === 4)) { P.stopInspect && P.stopInspect(); startReload(); }
      if (Y.mouse.rp && P.slot === 2 && !P.carry && P.mode === 'walk') { if (P.stopInspect) P.stopInspect(); heavy(); }
      if (Y.mouse.lp) {
        if (P.stopInspect) P.stopInspect(); if (P.carry) Y.game.dropCarry(true); else if (P.slot === 2) slash(); else if (P.slot === 3 || P.slot === 4) fire();
      }
    } else { Y.wheel = 0; Y.hit('slot1'); Y.hit('slot2'); Y.hit('slot3'); Y.hit('slot4'); Y.hit('drop'); Y.hit('reload'); }
    Y.mouse.lp = Y.mouse.rp = false;

    updateVM(dt);
  };

  /* ---------- viewmodel pose ---------- */
  const e3 = (o, x, y, z, rx, ry, rz) => { o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); };
  function updateVM(dt) {
    const inCab = P.mode === 'truck' || P.mode === 'enter' || P.mode === 'exit' || P.transition;
    root.visible = !inCab;
    vmCam.fov = 60; vmCam.aspect = camera.aspect; vmCam.updateProjectionMatrix();
    A.draw = Math.max(0, A.draw - dt * 2.6); A.kick = Math.max(0, A.kick - dt * 9); flash.material.opacity = Math.max(0, flash.material.opacity - dt * 22); flashLight.intensity = Math.max(0, flashLight.intensity - dt * 40);
    if (A.act > 0) A.act = Math.max(0, A.act - dt);
    if (A.reload > 0) { const before = A.reload; A.reload = Math.max(0, A.reload - dt); if (before > .55 && A.reload <= .55) { Y.sfx('magIn'); P.sfxW && P.sfxW('magIn'); } if (before > .2 && A.reload <= .2) { const sn = P.slot === 4; Y.sfx(sn ? 'bolt' : 'slide'); P.sfxW && P.sfxW('rack'); if (sn) { const n = Math.min(5 - P.sAmmo, P.sReserve); P.sAmmo += n; P.sReserve -= n; } else { const n = Math.min(12 - P.ammo, P.reserve); P.ammo += n; P.reserve -= n; } } }
    A.bolt = Math.max(0, A.bolt - dt); sflash.material.opacity = Math.max(0, sflash.material.opacity - dt * 22);
    /* sway */
    A.sway.x = lerp(A.sway.x, clamp(-A.lastYaw * .0009, -.05, .05), Math.min(1, dt * 8)); A.sway.y = lerp(A.sway.y, clamp(A.lastPitch * .0009, -.05, .05), Math.min(1, dt * 8));
    const mv = Math.min(1, (P.moving || 0) / 5), bx = Math.cos(P.bob) * .018 * mv + A.sway.x, by = Math.abs(Math.sin(P.bob)) * .02 * mv + A.sway.y + Math.sin(performance.now() * .0018) * .004;
    root.position.set(bx, -by - A.draw * .5, 0); root.rotation.set(A.draw * .6, 0, A.draw * -.3);
    const showL = !P.lost.armL, showR = !P.lost.armR;
    pkgVM.visible = ladderVM.visible = knifeVM.visible = gunVM.visible = sniperVM.visible = false; armL.visible = showL; armR.visible = showR;
    if (P.carry && P.carry.kind === 'pkg') {
      pkgVM.visible = true; const one = P.lost.armL || P.lost.armR;
      e3(pkgVM, one ? .12 : 0, -.42, -.78, .05, .1, one ? -.15 : 0);
      pkgVM.material.color.set(P.carry.tint || '#ffffff'); pkgTag.material.color.set(P.carry.tag || '#ffffff');
      e3(armL, -.36, -.5, -.48, .15, .25, 0); e3(armR, .36, -.5, -.48, .15, -.25, 0);
    } else if (P.carry && P.carry.kind === 'ladder') {
      ladderVM.visible = true; e3(ladderVM, .3, -.35, -.75, .2, -.3, .35);
      e3(armL, -.1, -.45, -.5, .5, -.4, 0); e3(armR, .33, -.55, -.45, .3, -.1, 0);
    } else if (P.slot === 2) {
      knifeVM.visible = showR; e3(armL, -.26, -.36 + Math.sin(performance.now() * .0016) * .008, -.5, .7, .35, .35);
      let k = 0; if (A.act > 0 && A.actK === 'slash') k = 1 - A.act / .42;
      const sw = Math.sin(Math.min(1, k * 1.6) * Math.PI);
      let wu = 0, st = 0; if (A.act > 0 && A.actK === 'heavy') { const h = 1 - A.act / .95, ss = v => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v); wu = ss(h / .38) * (1 - ss((h - .42) / .1)); st = ss((h - .42) / .14) * (1 - ss((h - .72) / .28)); }
      e3(armR, .2 - sw * .3 + wu * .14 - st * .46, -.19 + sw * .1 + wu * .24 - st * .26, -.52 - sw * .15 + wu * .16 - st * .32, .55 - sw * .5 + wu * 1.0 - st * 1.5, -.2 + sw * .9 - wu * .35 + st * 1.2, -.15 - sw * .4 + wu * .55 - st * 1.0);
      if (wu + st > 0) { armL.position.y += wu * .05 - st * .03; armL.rotation.x += wu * .3; }
      knifeVM.position.copy(armR.position).add(V(-.005, .03, -.03)); knifeVM.rotation.set(armR.rotation.x + .55, armR.rotation.y, armR.rotation.z - .1);
    } else if (P.slot === 3) {
      gunVM.visible = showR; const rk = A.reload > 0 ? Math.sin((1 - A.reload / A.rdur) * Math.PI) : 0; const ad = P.ads;
      const kick = A.kick;
      e3(gunVM, Y.lerp(.2, 0, ad) - rk * .08, Y.lerp(-.2, -.128, ad) - rk * .06 + kick * .02, Y.lerp(-.48, -.47, ad) + kick * .06, kick * .25 + rk * .35, 0, rk * .7);
      if (ad > .5) root.position.set(root.position.x * (1 - ad), root.position.y * (1 - ad), 0);
      slide.position.z = -.05 + (A.actK === 'fire' && A.act > 0 ? .05 * (A.act / .14) : 0) + (A.reload > 0 && A.reload < .25 ? .05 * Math.sin(A.reload / .25 * Math.PI) : 0) + (P.ammo === 0 && A.reload <= 0 ? .05 : 0);
      if (A.reload > 0) { const t = 1 - A.reload / A.rdur; if (t < .35) { mag.position.set(0, -.11 - t / .35 * .35, .05); mag.visible = true; } else if (t < .5) mag.visible = false; else if (t < .8) { mag.visible = true; mag.position.set(0, -.46 + (t - .5) / .3 * .35, .05); } else mag.position.copy(magHome); } else { mag.visible = true; mag.position.copy(magHome); mag.rotation.set(.25, 0, 0); mag.scale.setScalar(1); }
      if (A.reload > 0 && P.reloadFx) P.reloadFx(gunVM, mag, magHome, 1 - A.reload / A.rdur, 'pistol');
      armR.position.copy(gunVM.position).add(V(.03, -.13, .2)); armR.rotation.set(gunVM.rotation.x + .1, 0, gunVM.rotation.z);
      const lt = A.reload > 0 ? Math.sin((1 - A.reload / A.rdur) * Math.PI) : 0;
      e3(armL, Y.lerp(.08, -.03, ad) - lt * .1, Y.lerp(-.32, -.24, ad) - lt * .18, Y.lerp(-.32, -.28, ad), .35, .5, .2);
    } else if (P.slot === 4) {
      const ad = P.ads, rk = A.reload > 0 ? Math.sin((1 - A.reload / A.rdur) * Math.PI) : 0, kick = A.kick;
      sniperVM.visible = showR && ad < .85;
      if (ad > .3) root.position.set(root.position.x * (1 - ad), root.position.y * (1 - ad), 0);
      e3(sniperVM, Y.lerp(.25, 0, ad) - rk * .05, Y.lerp(-.29, -.125, ad) - rk * .08 + kick * .03, Y.lerp(-.62, -.2, ad) + kick * .12, kick * .18 + rk * .3, Y.lerp(-.04, 0, ad), rk * .45);
      const bk = A.bolt > 0 ? Math.sin((1 - A.bolt / .95) * Math.PI) : (A.reload > 0 && A.reload < .5 ? Math.sin(A.reload / .5 * Math.PI) : 0);
      bolt.rotation.z = bk * 1.1; bolt.position.z = .08 + bk * .09;
      if (A.reload > 0) { const t = 1 - A.reload / A.rdur; smag.visible = !(t > .3 && t < .5); smag.position.set(0, t < .3 ? -.085 - t / .3 * .3 : t < .5 ? -.4 : t < .8 ? -.4 + (t - .5) / .3 * .315 : -.085, -.06); } else { smag.visible = true; smag.position.copy(smagHome); smag.rotation.set(0, 0, 0); smag.scale.setScalar(1); }
      if (A.reload > 0 && P.reloadFx) P.reloadFx(sniperVM, smag, smagHome, 1 - A.reload / A.rdur, 'sniper');
      armR.position.copy(sniperVM.position).add(V(.02, -.13, .3)); armR.rotation.set(sniperVM.rotation.x + .15, 0, sniperVM.rotation.z);
      if (A.bolt > 0) armR.position.add(V(.06 * bk, .03 * bk, .05 * bk));
      e3(armL, sniperVM.position.x - .06 - rk * .1, sniperVM.position.y - .1 - rk * .15, sniperVM.position.z - .38 + rk * .2, .45, .15, .1);
      armL.visible = showL && ad < .85; armR.visible = showR && ad < .85;
    } else {
      const br = Math.sin(performance.now() * .0016) * .008; e3(armL, -.27, -.33 + br, -.5, .75, .35, .35); e3(armR, .27, -.33 + br, -.5, .75, -.35, -.35);
    }
    if (P.postVM) P.postVM(dt, { R: armR, L: armL, busy: A.reload > 0 || A.bolt > 0 });
  }
  P.renderVM = () => { if (!root.visible) return; Y.renderer.clearDepth(); vmCam.quaternion.set(0, 0, 0, 1); vmCam.position.set(0, 0, 0); Y.renderer.render(vmScene, vmCam); };
  addEventListener('wheel', e => { if (Y.inGame) Y.wheel = (Y.wheel || 0) + Math.sign(e.deltaY); }, { passive: true });
})();
