/* Yeet Express — cosmétiques visibles en multijoueur : tenue des autres joueurs, arme équipée avec son skin
   (camo animé compris), tir, rechargement, coups de couteau et inspections complètes rejouées sur leur personnage. */
(function () {
  const Y = window.Y, { V } = Y, N = Y.net, P = Y.player, scene = Y.scene;
  if (!N) return;
  const now = () => performance.now();
  const COS_KEYS = ['hat', 'top', 'bottom', 'shoes', 'face', 'camo', 'camo_p', 'knife'];
  const myCos = () => { const e = Y.meta.eq || {}; const o = {}; COS_KEYS.forEach(k => o[k] = e[k]); return o; };
  const item = id => (id && Y.itemById && Y.itemById(id)) || null;
  const SLOT = { 2: ['knife', 'kn_base', .7], 3: ['camo_p', 'cp_base', .42], 4: ['camo', 'camo_base', 1.35] };
  const near = (r, d) => r.pos.distanceTo(P.pos) < d;

  /* ---------- send my look and my actions ---------- */
  let cosT = 0;
  const sendCos = to => N.send(to || 'all', { t: 'cos', eq: myCos() });
  P.onAct = a => { if (N.inGame) N.send('all', { t: 'act', a, s: P.slot }); };
  const oIns = P.startInspect; if (oIns) P.startInspect = () => { oIns(); if (N.inGame && P.inspecting && P.inspecting()) N.send('all', { t: 'act', a: 'insp', s: P.slot }); };
  const oDraw = P.startDraw; if (oDraw) P.startDraw = s => { oDraw(s); if (N.inGame) N.send('all', { t: 'act', a: 'draw', s }); };
  const oTick = N.tick; N.tick = dt => { oTick(dt); if (!N.on || !N.inGame) return; cosT -= dt; if (cosT <= 0) { cosT = 8; sendCos(); } };

  /* ---------- remote: outfit ---------- */
  N.H.cos = o => { const r = N.rem.get(o.from); if (!r) { o._try = (o._try || 0) + 1; if (o._try < 15) setTimeout(() => N.H.cos(o), 400); return; } const key = JSON.stringify(o.eq); if (r.cosKey === key) return; r.cosKey = key; r.eq = o.eq; dress(r); };
  N.onNewRem = r => { r.anim = null; r.wHold = null; r.wSlot = 0; if (N.inGame) sendCos(r.id); };
  function dress(r) {
    if (!Y.makeAvatar) return; const old = r.c, a = Y.makeAvatar(Object.assign({ hat: 'none', top: 'top_blue', bottom: 'bot_jean', shoes: 'sh_white', face: 'face_none' }, r.eq));
    a.g.position.copy(old.g.position); a.g.rotation.copy(old.g.rotation); a.g.visible = old.g.visible; if (r.tag) { old.g.remove(r.tag); a.g.add(r.tag); }
    scene.remove(old.g); r.c = a; r.wHold = null; r.wSlot = 0;
  }

  /* ---------- remote: weapon in hand ---------- */
  function buildHold(r, slot) {
    const S = SLOT[slot]; if (!S) return null; const eq = r.eq || {}; const it = item(eq[S[0]]) || item(S[1]); if (!it || !Y.COS) return null;
    const w = Y.COS.buildWeapon(it); const U = w.userData.U || 1, c = w.userData.center || V();
    const hold = new THREE.Group(), piv = new THREE.Group(); hold.add(piv); piv.add(w);
    w.position.copy(c).negate(); /* rotate around the model centre */
    piv.scale.setScalar(S[2] / U);
    hold.position.set(0, -.78, .06); hold.rotation.set(-Math.PI / 2, 0, 0);
    /* grip offset so the handle sits in the fist */
    piv.position.set(0, slot === 4 ? .32 : slot === 3 ? .04 : .12, 0);
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#ffd38a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); flash.scale.setScalar(.35); flash.position.set(0, slot === 4 ? .95 : .3, 0); hold.add(flash);
    hold.userData = { w, piv, it, flash, U, myth: it.rar === 'mythique', slot };
    r.c.armR.add(hold); return hold;
  }
  function setWeapon(r, slot) {
    if (r.wSlot === slot && r.wHold) return; if (r.wHold) { r.wHold.parent && r.wHold.parent.remove(r.wHold); r.wHold = null; }
    r.wSlot = slot; if (SLOT[slot]) r.wHold = buildHold(r, slot);
  }

  /* ---------- remote: actions ---------- */
  N.H.act = o => {
    const r = N.rem.get(o.from); if (!r || !r.has) return; const a = o.a;
    if (o.s && o.s !== r.slot) { r.slot = o.s; }
    if (a === 'insp') { setWeapon(r, o.s); const h = r.wHold; if (!h) return; const it = h.userData.it; const seq = (it.look && it.look.insp) || [{ m: 'show', d: 1 }]; r.anim = { k: 'insp', t: 0, tl: Y.COS.timeline(seq), ei: 0 }; if (near(r, 14) && it.rar === 'mythique') Y.sfx('shimmer'); return; }
    if (a === 'fire') { r.anim = { k: 'fire', t: 0, d: r.slot === 4 ? .45 : .2 }; if (near(r, 55)) Y.sfx(r.slot === 4 ? 'sniper' : 'gun'); return; }
    if (a === 'reload') { r.anim = { k: 'reload', t: 0, d: r.slot === 4 ? 2.4 : 1.7 }; if (near(r, 12)) Y.sfx('magOut'); return; }
    if (a === 'slash') { r.anim = { k: 'slash', t: 0, d: .42 }; if (near(r, 12)) Y.sfx('knife'); return; }
    if (a === 'heavy') { r.anim = { k: 'heavy', t: 0, d: .95 }; if (near(r, 12)) setTimeout(() => Y.sfx('whoosh'), 380); return; }
    if (a === 'draw') { setWeapon(r, o.s); r.anim = { k: 'draw', t: 0, d: .45 }; return; }
  };
  const Z = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, sc: 1, ex: 0, al: 1, gl: 0, fs: -1, bf: 0, sp: 0 };
  const eul = new THREE.Euler();
  N.remTick = (r, dt) => {
    const c = r.c, inTruck = r.mode === 'truck', armed = !inTruck && r.mode !== 'machine' && r.carry === -1 && !r.dead && SLOT[r.slot];
    setWeapon(r, armed ? r.slot : 0);
    const h = r.wHold; const t = now() / 1000;
    if (!h) { if (r.anim && r.anim.k !== 'insp') r.anim = null; return; }
    const u = h.userData, piv = u.piv; let s = Z;
    if (u.w.userData.skin) u.w.userData.skin.update(t);
    /* base pose: aiming arm, follows the player's pitch */
    const pitch = r.pitch || 0, ads = r.ads ? 1 : 0;
    let ax = r.slot === 2 ? -.55 : -1.45 - pitch * .9, az = 0, lx = r.slot === 4 ? -1.35 - pitch * .9 : r.slot === 3 && ads ? -1.4 - pitch * .9 : 0, lz = r.slot === 4 ? .45 : r.slot === 3 && ads ? .55 : 0;
    piv.rotation.set(0, 0, 0); piv.scale.setScalar(SLOT[u.slot][2] / u.U); h.position.set(0, -.78, .06);
    u.flash.material.opacity = Math.max(0, u.flash.material.opacity - dt * 14);
    const A = r.anim;
    if (A) {
      A.t += dt; const k = A.d ? Math.min(1, A.t / A.d) : 0;
      if (A.k === 'fire') { piv.rotation.x = .35 * Math.sin(Math.PI * k) * (r.slot === 4 ? 1.6 : 1); if (A.t < .05) u.flash.material.opacity = 1; ax -= .15 * Math.sin(Math.PI * k); }
      else if (A.k === 'reload') { const w = Math.sin(Math.PI * k); piv.rotation.z = .9 * w; piv.rotation.x = -.4 * w; lx = -1.1 * w + lx * (1 - w); lz = .6 * w; h.position.y = -.78 + .1 * w; if (k > .55 && !A.snd) { A.snd = 1; if (near(r, 12)) Y.sfx('magIn'); } }
      else if (A.k === 'slash') { const e = k < .4 ? k / .4 : 1 - (k - .4) / .6; ax = -.55 - 1.6 * e; az = -.9 * Math.sin(Math.PI * k); }
      else if (A.k === 'heavy') { if (A.t < .38) { const e = A.t / .38; ax = -.55 - 2.4 * e; } else { const e = Math.min(1, (A.t - .38) / .2); ax = -2.95 + 2.8 * e; } }
      else if (A.k === 'draw') { ax = -.2 + (ax + .2) * k; piv.rotation.x = (1 - k) * 1.2; }
      else if (A.k === 'insp') {
        const tl = A.tl; while (A.ei < tl.evs.length && tl.evs[A.ei][0] <= A.t) { if (near(r, 14)) Y.sfx(tl.evs[A.ei][1]); A.ei++; }
        if (A.t >= tl.dur) { r.anim = null; } else {
          s = tl.sample(A.t);
          /* bring the weapon up in front of the chest, both hands showing it off */
          ax = -1.25; az = .45; lx = -1.05; lz = .35;
          eul.set(s.rx, s.ry, s.rz, 'YXZ'); piv.rotation.copy(eul); piv.scale.multiplyScalar(s.sc || 1);
          h.position.set(s.px * .5, -.78 + s.py * .55 + (s.air || 0) * .9, .06 + s.pz * .5);
        }
      }
      if (A.d && A.t >= A.d) r.anim = null;
    }
    Y.COS.applyFx(u.w, s, t, u.myth);
    c.armR.rotation.x = ax; c.armR.rotation.z = az; if (lx || lz) { c.armL.rotation.x = lx; c.armL.rotation.z = lz; }
  };
})();
