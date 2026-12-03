/* Yeet Express — vie du quartier : cycle jour/nuit, maison, affaires, entreprise (niveau + réputation),
   colis spéciaux (explosif, animal, mystère, VIP), livreur rival, bandes de voleurs, course de livraison. */
(function () {
  const Y = window.Y, { V, R, pick, $ } = Y;
  const G = Y.game, P = Y.player, T = Y.truck, scene = Y.scene, camera = Y.camera;
  const NET = () => !!(Y.net && Y.net.inGame), CLI = () => NET() && !Y.net.host, AUTH = () => !CLI();
  const send = o => { if (NET() && Y.net.host) Y.net.send('all', Object.assign({ t: 'life' }, o)); };
  const fmt = n => Math.floor(n).toLocaleString('fr-CA') + ' $';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- persistent data ---------- */
  const M = Y.meta;
  M.bank = M.bank || 0; M.home = M.home || { owned: false, up: {}, decor: {} }; M.home.up = M.home.up || {}; M.home.decor = M.home.decor || {};
  M.biz = M.biz || {}; M.co = M.co || { lvl: 1, xp: 0, rep: 3 }; M.race = M.race || { best: 0 };
  const save = () => Y.saveMeta();

  /* translations for the special parcels */
  for (const [k, v] of Object.entries({ fr: { bomb: 'Explosif', pet: 'Animal vivant', mystery: 'Mystère', vip: 'VIP', k_flash: 'Lampe de poche' }, en: { bomb: 'Explosive', pet: 'Live animal', mystery: 'Mystery', vip: 'VIP', k_flash: 'Flashlight' }, es: { bomb: 'Explosivo', pet: 'Animal vivo', mystery: 'Misterio', vip: 'VIP', k_flash: 'Linterna' }, de: { bomb: 'Sprengstoff', pet: 'Lebendes Tier', mystery: 'Geheimnis', vip: 'VIP', k_flash: 'Taschenlampe' }, pt: { bomb: 'Explosivo', pet: 'Animal vivo', mystery: 'Mistério', vip: 'VIP', k_flash: 'Lanterna' }, it: { bomb: 'Esplosivo', pet: 'Animale vivo', mystery: 'Mistero', vip: 'VIP', k_flash: 'Torcia' } })) Y.L[k] = Object.assign(Y.L[k] || {}, v);

  /* ================= HOME ================= */
  const HOME_PRICE = 2500;
  const UPG = [
    { id: 'fence', n: 'Clôture et jardin', c: 800, d: 'Clôture blanche et massifs de fleurs devant chez toi.' },
    { id: 'garage', n: 'Garage privé', c: 3000, d: 'Plein d’essence gratuit devant chez toi et +12 balles au début de chaque tournée.' },
    { id: 'gym', n: 'Salle de sport au sous-sol', c: 4000, d: 'Tu encaisses mieux : -20 % de dégâts reçus.' },
    { id: 'wing', n: 'Aile de luxe', c: 6000, d: 'Une extension vitrée. Ta réputation de patron monte : +5 % sur toutes les livraisons.' },
    { id: 'pool', n: 'Piscine', c: 5000, d: 'Tes livreurs adorent : +40 XP d’entreprise à chaque fin de tournée.' },
    { id: 'neon', n: 'Néon YEET sur le toit', c: 1500, d: 'Ton enseigne lumineuse, visible de tout le quartier la nuit.' }
  ];
  const DECOR = [
    { id: 'flamingo', n: 'Flamants roses', c: 300 }, { id: 'mailbox', n: 'Boîte aux lettres dorée', c: 500 },
    { id: 'flag', n: 'Drapeau Yeet Express', c: 400 }, { id: 'statue', n: 'Statue du colis d’or', c: 2000 }
  ];
  /* pick the house closest to the depot as the player's home */
  const home = Y.home = Y.houses.slice().sort((a, b) => a.pos.distanceTo(Y.depot.spawn) - b.pos.distanceTo(Y.depot.spawn))[0];
  const homeG = new THREE.Group(); homeG.position.copy(home.pos); homeG.rotation.y = home.rot; scene.add(homeG);
  const L = (o, x, y, z) => { o.position.set(x, y, z); homeG.add(o); return o; };
  const BX = (w, h, d, c, x, y, z, emi) => L(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), emi ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c })), x, y, z);
  const hw = home.w / 2, hd = home.d / 2;
  const parts = {};
  function signTex(t1, t2, bg) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, 512, 256); x.strokeStyle = '#ffffff'; x.lineWidth = 12; x.strokeRect(10, 10, 492, 236);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '900 86px Nunito, sans-serif'; x.fillText(t1, 256, 120); x.font = '800 44px Nunito, sans-serif'; x.fillStyle = '#ffe08a'; x.fillText(t2, 256, 196);
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; return t;
  }
  const sign = new THREE.Group(); { const post = new THREE.Mesh(new THREE.BoxGeometry(.15, 2.2, .15), new THREE.MeshLambertMaterial({ color: '#6d4c41' })); post.position.y = 1.1; sign.add(post);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); board.position.y = 2.1; sign.add(board); sign.board = board; }
  L(sign, hw - 1, 0, hd + 4.2);
  function buildParts() {
    for (const k in parts) { homeG.remove(parts[k]); } for (const k in parts) delete parts[k];
    const U = M.home.up, D = M.home.decor; const grp = k => (parts[k] = new THREE.Group(), homeG.add(parts[k]), parts[k]);
    sign.board.material.map = M.home.owned ? signTex('CHEZ TOI', (Y.set.name || '').slice(0, 14), '#ff6a1a') : signTex('À VENDRE', fmt(HOME_PRICE), '#1f3b5a'); sign.board.material.needsUpdate = true;
    if (!M.home.owned) return;
    if (U.fence) { const g = grp('fence'), wm = new THREE.MeshLambertMaterial({ color: '#ffffff' }), fz = hd + 5;
      for (let x = -hw - 2; x <= hw + 2; x += .55) { const p = new THREE.Mesh(new THREE.BoxGeometry(.12, .9, .08), wm); p.position.set(x, .45, fz); if (x > -2 && x < 2) continue; g.add(p); }
      for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(hw - .2, .08, .08), wm); r.position.set(s * (hw / 2 + 2), .7, fz); g.add(r); }
      const fm = ['#ff5c8a', '#ffd166', '#c084fc', '#7dff9a']; for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(.22, .22, .22), new THREE.MeshLambertMaterial({ color: fm[i % 4] })); const sx = i < 7 ? -1 : 1; f.position.set(sx * (2.6 + (i % 7) * .55), .3, fz - .6); g.add(f); } }
    if (U.garage) { const g = grp('garage'); const b = new THREE.Mesh(new THREE.BoxGeometry(6, 3.6, 7), new THREE.MeshLambertMaterial({ color: '#d8dee9' })); b.position.set(hw + 3.8, 1.8, 0); g.add(b);
      const door = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.8), new THREE.MeshBasicMaterial({ map: signTex('GARAGE', 'plein gratuit · E', '#37474f') })); door.position.set(hw + 3.8, 1.45, 3.51); g.add(door);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(6.4, .3, 7.4), new THREE.MeshLambertMaterial({ color: '#455a64' })); roof.position.set(hw + 3.8, 3.7, 0); g.add(roof); }
    if (U.wing) { const g = grp('wing'); const gl = new THREE.Mesh(new THREE.BoxGeometry(5, 5.6, 7), new THREE.MeshLambertMaterial({ color: '#9ad7ff', transparent: true, opacity: .55 })); gl.position.set(-hw - 3, 2.8, 0); g.add(gl);
      const fr = new THREE.MeshLambertMaterial({ color: '#ffd166' }); for (const y of [0.1, 2.8, 5.6]) { const t = new THREE.Mesh(new THREE.BoxGeometry(5.2, .18, 7.2), fr); t.position.set(-hw - 3, y, 0); g.add(t); }
      for (const z of [-3.5, 3.5]) for (const x of [-hw - 5.5, -hw - .5]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.2, 5.6, .2), fr); c.position.set(x, 2.8, z); g.add(c); } }
    if (U.pool) { const g = grp('pool'); const rim = new THREE.Mesh(new THREE.BoxGeometry(7.4, .25, 4.4), new THREE.MeshLambertMaterial({ color: '#eceff1' })); rim.position.set(0, .12, -hd - 4.5); g.add(rim);
      const w = new THREE.Mesh(new THREE.BoxGeometry(6.6, .27, 3.6), new THREE.MeshLambertMaterial({ color: '#29b6f6', emissive: '#0b4f73' })); w.position.set(0, .14, -hd - 4.5); g.add(w); parts.water = w; }
    if (U.neon) { const g = grp('neon'); const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d'); x.font = '900 120px Nunito, sans-serif'; x.textAlign = 'center'; x.shadowColor = '#ff2bd6'; x.shadowBlur = 30; x.fillStyle = '#ffd6f5'; x.fillText('YEET', 256, 125);
      const t = new THREE.CanvasTexture(c); const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.4), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(0, 8.2, hd + .9); g.add(m); parts.neonM = m; }
    if (D.flamingo) { const g = grp('flamingo'); for (const s of [-1, 1]) { const pm = new THREE.MeshLambertMaterial({ color: '#ff7eb6' }); const b = new THREE.Mesh(new THREE.BoxGeometry(.45, .3, .25), pm); b.position.set(s * 4.2, .95, hd + 2.6); g.add(b); const n = new THREE.Mesh(new THREE.BoxGeometry(.08, .5, .08), pm); n.position.set(s * 4.2 + .18, 1.3, hd + 2.6); g.add(n); const h = new THREE.Mesh(new THREE.BoxGeometry(.16, .14, .14), pm); h.position.set(s * 4.2 + .24, 1.55, hd + 2.6); g.add(h); const l = new THREE.Mesh(new THREE.BoxGeometry(.04, .8, .04), new THREE.MeshLambertMaterial({ color: '#333' })); l.position.set(s * 4.2, .4, hd + 2.6); g.add(l); } }
    if (D.mailbox) { const g = grp('mailbox'); const p = new THREE.Mesh(new THREE.BoxGeometry(.1, 1, .1), new THREE.MeshLambertMaterial({ color: '#5d4037' })); p.position.set(-2.6, .5, hd + 4.6); g.add(p); const b = new THREE.Mesh(new THREE.BoxGeometry(.4, .35, .6), new THREE.MeshLambertMaterial({ color: '#ffd166', emissive: '#4a3500' })); b.position.set(-2.6, 1.15, hd + 4.6); g.add(b); }
    if (D.flag) { const g = grp('flag'); const p = new THREE.Mesh(new THREE.BoxGeometry(.08, 5, .08), new THREE.MeshLambertMaterial({ color: '#cfd8dc' })); p.position.set(hw + .5, 2.5, hd + 3.2); g.add(p);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1, 8, 1), new THREE.MeshLambertMaterial({ map: signTex('YEET', 'EXPRESS', '#ff6a1a'), side: THREE.DoubleSide })); f.position.set(hw + 1.34, 4.4, hd + 3.2); g.add(f); parts.flagM = f; }
    if (D.statue) { const g = grp('statue'); const ped = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#b0bec5' })); ped.position.set(-hw + 1, .5, hd + 3); g.add(ped);
      const s = new THREE.Mesh(new THREE.BoxGeometry(.8, .6, .7), new THREE.MeshLambertMaterial({ color: '#ffc83d', emissive: '#6b4a00' })); s.position.set(-hw + 1, 1.35, hd + 3); g.add(s); parts.statueM = s; }
  }
  buildParts();
  Y.addInter({ p: () => home.doorSpot.clone().setY(1.2), r: 2.6, ok: () => P.mode === 'walk' && !P.carry, label: () => M.home.owned ? 'Entrer chez toi (maison, affaires, coffre)' : 'Visiter la maison à vendre (' + fmt(HOME_PRICE) + ')', act: () => { tab = M.home.owned ? 'home' : 'home'; G.openUI('home'); } });
  const garageSpot = () => { const v = V(hw + 3.8, 0, 5).applyAxisAngle(V(0, 1, 0), home.rot).add(home.pos); return v; };
  Y.addInter({ p: () => M.home.up.garage && T.pos.distanceTo(garageSpot()) < 10 ? garageSpot().setY(1.2) : null, r: 3, ok: () => P.mode === 'walk', label: () => 'Garage : faire le plein gratuitement', act: () => { T.fuel = T.fuelMax; Y.sfx('pump'); Y.toast('Plein fait au garage de ta maison'); } });

  /* ================= BUSINESSES ================= */
  const BIZ = [
    { id: 'gas', n: 'Station-service & dépanneur', c: 4000, inc: 45, perk: 'Essence, munitions et trousses à moitié prix', pos: () => Y.gas.counter },
    { id: 'butcher', n: 'La Boucherie', c: 6000, inc: 60, perk: 'Le Boucher te paie 25 % de plus', pos: () => Y.casino.bookie },
    { id: 'hospital', n: 'Hôpital Sainte-Livraison', c: 10000, inc: 95, perk: 'Soins et prothèses -40 %', pos: () => Y.hospital ? Y.hospital.spawn : null },
    { id: 'casino', n: 'Casino', c: 15000, inc: 160, perk: 'Le plus gros revenu du quartier', pos: () => V(0, 0, -40) }
  ];
  G.priceMul = k => { if (k === 'gas' || k === 'shop') return M.biz.gas ? .5 : 1; if (k === 'hospital') return M.biz.hospital ? .6 : 1; if (k === 'butcher') return M.biz.butcher ? 1 / 1.25 : 1; return 1; };
  const income = () => BIZ.reduce((a, b) => a + (M.biz[b.id] ? b.inc : 0), 0);

  /* ================= COMPANY ================= */
  const xpNeed = l => 100 + l * 60;
  const lvlMul = () => 1 + (M.co.lvl - 1) * .04, repMul = () => .8 + (M.co.rep - 1) * .125;
  function addCoXP(n) { M.co.xp += n; while (M.co.xp >= xpNeed(M.co.lvl)) { M.co.xp -= xpNeed(M.co.lvl); M.co.lvl++; banner('ENTREPRISE NIVEAU ' + M.co.lvl, 'Toutes les livraisons paient +' + Math.round((lvlMul() - 1) * 100) + ' %', 'gold'); Y.sfx('fanfare'); } save(); }
  function addRep(d) { M.co.rep = clamp(M.co.rep + d, 1, 5); save(); }

  /* ================= DAY / NIGHT ================= */
  const CYCLE = 480; /* seconds for 24 h */
  G.tod = .05;
  const hourOf = t => (6 + t * 24) % 24;
  const isNight = () => { const h = hourOf(G.tod); return h >= 20 || h < 5.5; };
  G.isNight = isNight;
  const C = c => new THREE.Color(c);
  const SKY = { day: C('#ffffff'), dusk: C('#ffb37a'), night: C('#1a2550') }, FOG = { day: C('#cfe6f2'), dusk: C('#e8a07a'), night: C('#0b1226') }, HEMI = { day: C('#e4f1ff'), night: C('#5a6fb5') };
  const tc = new THREE.Color(), tc2 = new THREE.Color(), tc3 = new THREE.Color(); const baseClear = (scene.background && scene.background.isColor ? scene.background : Y.renderer.getClearColor(new THREE.Color())).clone();
  /* lamp glows */
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(.35, 'rgba(255,214,140,.55)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const glowMat = new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const poolMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const poolGeo = new THREE.PlaneGeometry(7, 7); poolGeo.rotateX(-Math.PI / 2);
  (Y.lampPos || []).forEach(([x, z]) => { const s = new THREE.Sprite(glowMat); s.position.set(x, 4.8, z - 1.2); s.scale.setScalar(2.6); scene.add(s); const p = new THREE.Mesh(poolGeo, poolMat); p.position.set(x, .06, z - 1.2); scene.add(p); });
  /* flashlight */
  const flash = new THREE.SpotLight('#fff3d6', 0, 30, .5, .55, 1.2); scene.add(flash, flash.target); let flashOn = false; const fdir = V();
  let lastNight = null, inK = 0;
  function applyLight(dt) {
    const h = hourOf(G.tod); const elev = Math.sin((h - 6) / 12 * Math.PI); const Lo = clamp(elev * 1.6 + .12, 0, 1);
    const pp = P.pos, indoor = (Y.casino.inside && Y.casino.inside(pp)) || (Y.hospital && Y.hospital.inside(pp)) || (pp.x > -84 && pp.x < -38 && pp.z > -20 && pp.z < 4) || !!G.mach;
    inK += ((indoor ? 1 : 0) - inK) * Math.min(1, dt * 3); const Lt = Lo + (Math.max(Lo, .9) - Lo) * inK;
    const dusk = clamp(1 - Math.abs(elev) * 3.2, 0, 1) * (h > 4 && h < 21 ? 1 : 0);
    Y.sun.intensity = .95 * Lt + .02; if (Y.hemi) { Y.hemi.intensity = .7 * Lt + .2; Y.hemi.color.copy(tc.copy(HEMI.night).lerp(HEMI.day, Lt)); }
    tc.copy(SKY.night).lerp(SKY.day, Lo); tc.lerp(SKY.dusk, dusk * .6); if (Y.sky) Y.sky.material.color.copy(tc); tc3.copy(baseClear).multiply(tc); if (scene.background && scene.background.isColor) scene.background.copy(tc3); else Y.renderer.setClearColor(tc3);
    tc2.copy(FOG.night).lerp(FOG.day, Lo); tc2.lerp(FOG.dusk, dusk * .5); scene.fog.color.copy(tc2);
    const lampK = clamp((.55 - Lo) * 2.5, 0, 1); glowMat.opacity = lampK; poolMat.opacity = lampK * .35;
    if (parts.neonM) parts.neonM.material.opacity = .35 + lampK * .65;
    flash.intensity = flashOn && G.running ? 1.7 : 0; if (flash.intensity) { flash.position.copy(camera.position); camera.getWorldDirection(fdir); flash.target.position.copy(camera.position).addScaledVector(fdir, 10); }
    const n = isNight(); if (n !== lastNight) { if (lastNight !== null && G.running) { if (n) { banner('LA NUIT TOMBE', 'Livraisons payées ×2 · plus de voleurs · ' + Y.keyName(Y.set.keys.flash) + ' : lampe de poche', 'night'); T.lights = true; } else banner('LE JOUR SE LÈVE', 'Le quartier se calme', 'day'); } lastNight = n; nightRaid = false; }
    G.thiefMul = n ? 1.25 : .3; G.thiefMaxMul = n ? 1 : .35;
  }
  function resetLight() { Y.sun.intensity = .95; if (Y.hemi) { Y.hemi.intensity = .7; Y.hemi.color.copy(HEMI.day); } if (Y.sky) Y.sky.material.color.set('#ffffff'); if (scene.background && scene.background.isColor) scene.background.copy(baseClear); else Y.renderer.setClearColor(baseClear); scene.fog.color.copy(FOG.day); glowMat.opacity = 0; poolMat.opacity = 0; flash.intensity = 0; }

  /* ================= PAY ================= */
  G.payMul = q => (isNight() ? 2 : 1) * repMul() * lvlMul() * (M.home.up.wing ? 1.05 : 1) * (q.type === 'vip' ? 1 : 1);

  /* ================= SPECIAL PARCELS ================= */
  G.special = (q, o) => {
    if (G.mode !== 'quests' || q.type !== 'normal') return; const r = Math.random();
    if (r < .08 && M.co.rep >= 3) { q.type = 'vip'; q.mode = 'window'; q.reward = Math.round(q.reward * 3) + 50; q.timer = 0; }
    else if (r < .15) { q.type = 'bomb'; q.reward += 150; q.timer = 0; q.fuse = Math.round(R(80, 120)); }
    else if (r < .23) { q.type = 'pet'; q.reward += 80; }
    else if (r < .28) { q.type = 'mystery'; q.reward += 400; }
  };
  const lab = (t, bg, fg) => new THREE.MeshBasicMaterial({ map: Y.labelTex(t, bg, fg, 112, 40, 'bold 20px monospace') });
  G.pkgDeco = (g, q) => {
    const add = (m, x, y, z, ry) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; g.add(m); return m; };
    if (q.type === 'bomb') { add(new THREE.Mesh(new THREE.PlaneGeometry(.34, .14), lab('EXPLOSIF', '#d50000', '#ffffff')), 0, 0, .28); for (const x of [-.22, .22]) add(new THREE.Mesh(new THREE.BoxGeometry(.06, .47, .57), new THREE.MeshLambertMaterial({ color: '#212121' })), x, 0, 0);
      g.blink = add(new THREE.Mesh(new THREE.BoxGeometry(.1, .06, .1), new THREE.MeshBasicMaterial({ color: '#ff1744' })), -.15, .26, -.12); }
    if (q.type === 'pet') { add(new THREE.Mesh(new THREE.PlaneGeometry(.34, .14), lab('ANIMAL', '#5d4037', '#ffe0b2')), 0, 0, .28); for (const x of [-.18, 0, .18]) add(new THREE.Mesh(new THREE.BoxGeometry(.06, .06, .02), new THREE.MeshBasicMaterial({ color: '#1b1b1b' })), x, .1, -.28);
      const ear = new THREE.MeshLambertMaterial({ color: '#ffb74d' }); g.ears = [add(new THREE.Mesh(new THREE.BoxGeometry(.08, .14, .05), ear), -.1, .3, .05), add(new THREE.Mesh(new THREE.BoxGeometry(.08, .14, .05), ear), .1, .3, .05)]; }
    if (q.type === 'mystery') { add(new THREE.Mesh(new THREE.PlaneGeometry(.2, .2), lab('?', '#4a148c', '#e1bee7')), 0, 0, .28); const h = add(new THREE.Mesh(new THREE.BoxGeometry(.7, .52, .62), new THREE.MeshBasicMaterial({ color: '#b388ff', transparent: true, opacity: .25, depthWrite: false })), 0, 0, 0); g.halo = h; }
    if (q.type === 'vip') { add(new THREE.Mesh(new THREE.PlaneGeometry(.3, .14), lab('VIP', '#ffd600', '#3e2723')), 0, 0, .28); add(new THREE.Mesh(new THREE.BoxGeometry(.1, .48, .57), new THREE.MeshLambertMaterial({ color: '#ffd600', emissive: '#5a4600' })), 0, 0, 0); }
  };
  G.bombBoom = (q, at) => {
    const pk = G.pkgs.find(p => p.q === q); let pos = at || (pk ? (pk.mesh.parent === scene ? pk.mesh.position.clone() : (P.carry === pk ? P.pos.clone().setY(1.2) : T.pos.clone().setY(1.5))) : q.spot.clone().setY(1));
    if (pk && pk.state === 'truck') { const i = T.bed.indexOf(pk); if (i >= 0) T.take(pk); }
    if (pk) { if (P.carry === pk) P.carry = null; if (G.pkgs.includes(pk)) G.removePkg(pk); }
    boomFx(pos); send({ k: 'boom', p: [pos.x, pos.y, pos.z] });
  };
  function boomFx(pos) {
    G.burst(pos, 46, ['#ff6d00', '#ffab00', '#ffd740', '#424242', '#212121'], 9, 10); G.burst(pos, 20, ['#ffffff', '#ffecb3'], 5, 2);
    Y.sfx('kill'); Y.sfx('thud'); const d = Math.hypot(P.pos.x - pos.x, P.pos.z - pos.z); if (d < 9) { Y.shake(.9); if (d < 6.5 && !G.dead) P.damage(Math.round(55 * (1 - d / 6.5) + 10)); }
    if (Y.pop) Y.pop('BOUM !', pos.clone().setY(pos.y + 2), '#ff6d00', 34, 'big');
  }

  /* ================= EVENTS (host / solo) ================= */
  let nightRaid = false, raid = null, rivalT = 150, incT = 60, bizRaidT = 0;
  function banner(t, s, kind) { const b = $('#lifeBanner'); if (!b) return; b.className = 'on ' + (kind || ''); b.innerHTML = `<b>${t}</b>${s ? `<span>${s}</span>` : ''}`; clearTimeout(b._t); b._t = setTimeout(() => b.className = '', 3800); }
  G.banner = banner;
  const say = (t, s, kind) => { banner(t, s, kind); send({ k: 'banner', t, s, kind }); };
  function hostEvents(dt) {
    if (G.mode !== 'quests') return;
    const n = isNight(), h = hourOf(G.tod);
    /* gang raid, once per night (50 %) */
    if (n && !nightRaid && h >= 22 || (n && !nightRaid && h < 2)) { nightRaid = true; if (Math.random() < .35) { const ths = []; const near = pick([P.pos, ...(NET() ? Y.net.remotes().map(r => r.pos) : [])]); const nR = Math.max(2, Math.min(6, Math.round((G.opts.thiefMax || 3) + 1 + (NET() ? Y.net.remotes().length : 0)))); for (let i = 0; i < nR; i++) { const th = G.spawnThief({ near }); if (th) ths.push(th); }
      raid = { ths, t: 110 }; say('UNE BANDE DÉBARQUE !', 'Mets-les tous K.O. en moins de 2 minutes : +400 $', 'red'); } }
    if (raid) { raid.t -= dt; const left = raid.ths.filter(t => t.st !== 'ko' && G.thieves.includes(t)).length; const ko = raid.ths.filter(t => t.st === 'ko').length;
      if (!left) { if (ko === raid.ths.length) { G.money += 400; addRep(.2); say('BANDE NEUTRALISÉE', '+400 $ · réputation en hausse', 'gold'); Y.sfx('fanfare'); } raid = null; }
      else if (raid.t <= 0) { say('LA BANDE S’EST ENFUIE', 'Pas de bonus cette fois', ''); raid = null; } }
    /* night burglaries on owned businesses (host's businesses) */
    if (n) { bizRaidT -= dt; if (bizRaidT <= 0) { bizRaidT = R(70, 120); const owned = BIZ.filter(b => M.biz[b.id] && b.pos()); if (owned.length && Math.random() < .45) { const b = pick(owned), gp = b.pos().clone();
      for (let i = 0; i < 2; i++) G.spawnThief({ near: gp, goal: gp, lootT: 25, onLoot: () => { if (b._looted) return; b._looted = true; setTimeout(() => b._looted = false, 4000); G.money -= 250; say('CAMBRIOLAGE RÉUSSI', b.n + ' : -250 $', 'red'); Y.sfx('bad'); } });
      say('CAMBRIOLAGE EN COURS', b.n + ' — arrête-les avant qu’ils vident la caisse !', 'red'); } } }
    /* rival courier */
    rivalT -= dt; if (rivalT <= 0) { rivalT = R(140, 220); if (!G.thieves.some(t => t.rival && t.st !== 'ko')) { const cand = G.quests.filter(q => q.state === 'todo' && q.mode === 'door' && G.nearestPlayer(q.spot).pos.distanceTo(q.spot) > 35); if (cand.length) { const q = pick(cand); const th = G.spawnThief({ near: q.spot, rival: q }); if (th) { th.spd = 3.7; say('LIVREUR RIVAL', 'Turbo Colis veut livrer ' + q.house.name + ' avant toi !', 'teal'); } } } }
    /* pets hop out of their box */
    for (const pk of G.pkgs) if (pk.q.type === 'bomb' && pk.q.fuse && pk.q.state === 'todo' && !pk.q.timer && (pk.by || pk.state === 'held' || pk.state === 'truck')) { pk.q.timer = pk.q.fuse; pk.q.fuse = 0; say('EXPLOSIF ACTIVÉ', pk.q.house.name + ' : ' + pk.q.timer + ' s pour le livrer', 'red'); }
    for (const pk of G.pkgs) if (pk.type === 'pet' && pk.by && pk.state === 'ground' && pk.mesh.parent === scene) { pk.petT = (pk.petT || 0) + dt; if (pk.petT > 1.4) { pk.petT = 0; pk.state = 'fly'; pk.vel.set(R(-2.5, 2.5), R(3, 5), R(-2.5, 2.5)); pk.spin = R(-3, 3); if (Math.random() < .5) Y.sfx('yelp'); } }
  }

  /* ================= RACE ================= */
  G.race = null;
  Y.addInter({ p: () => G.running && G.mode === 'quests' && !G.race ? Y.depot.spawn.clone().add(V(2.5, 1.2, 0)) : null, r: 2.4, ok: () => P.mode === 'walk' && !CLI(), label: () => 'Défi : course de livraison (3 min)', act: () => startRace() });
  function startRace() { G.race = { t: 180, score: {} }; say('COURSE DE LIVRAISON', '3 minutes : le plus de colis livrés gagne !', 'gold'); Y.sfx('anthem'); }
  function endRace() { const r = G.race; G.race = null; const names = id => id === 'me' || (NET() && id === Y.net.id) ? 'Toi' : ((NET() && Y.net.peers.find(p => p.id === id)) || { name: 'Livreur' }).name;
    const rows = Object.entries(r.score).sort((a, b) => b[1] - a[1]); const tot = rows.reduce((a, b) => a + b[1], 0);
    if (!NET()) { const best = M.race.best; if (tot > best) { M.race.best = tot; save(); } G.money += tot * 50; say('FIN DE LA COURSE', tot + ' colis' + (tot > best ? ' · NOUVEAU RECORD !' : ' · record ' + best) + ' · +' + tot * 50 + ' $', 'gold'); }
    else { if (rows.length) G.money += 300; say('FIN DE LA COURSE', rows.length ? rows.map((x, i) => (i + 1) + '. ' + names(x[0]) + ' (' + x[1] + ')').join('   ') + ' · +300 $' : 'Personne n’a livré…', 'gold'); }
    Y.sfx('fanfare'); }

  /* ================= HOOKS FROM GAME ================= */
  G.onDeliver = (q, amt, by) => {
    addCoXP(q.type === 'vip' ? 70 : q.type === 'mystery' ? 50 : 25); addRep(q.type === 'vip' ? .15 : .06);
    if (G.race && AUTH()) { const k = by || 'me'; G.race.score[k] = (G.race.score[k] || 0) + 1; }
    if (isNight() && AUTH()) Y.pop && Y.pop('BONUS DE NUIT ×2', q.spot.clone().setY(3.6), '#9fa8ff', 16, 'xp', 40);
  };
  G.onFail = (q, why) => { addRep(-.25); };
  const origDamage = P.damage; P.damage = (n, from) => origDamage(M.home.up.gym ? n * .8 : n, from);
  G.onStart = opts => { G.tod = .05; lastNight = null; nightRaid = false; raid = null; rivalT = 150; incT = 60; bizRaidT = R(40, 80); G.race = null; flashOn = false; buildParts();
    if (M.home.up.garage) P.reserve += 12; };
  G.onFinish = quit => { resetLight(); G.race = null; const dep = Math.max(0, Math.floor(G.money)); if (dep > 0 && !quit) { M.bank += dep; } if (M.home.up.pool && !quit) addCoXP(40); save(); };
  G.lifeSnap = () => ({ tod: +G.tod.toFixed(4), race: G.race ? { t: Math.round(G.race.t), s: G.race.score } : null });
  G.lifeApply = o => { if (Math.abs(o.tod - G.tod) > .004) G.tod = o.tod; G.race = o.race ? { t: o.race.t, score: o.race.s } : null; };
  G.lifeEvent = o => { if (o.k === 'banner') banner(o.t, o.s, o.kind); if (o.k === 'boom') boomFx(V(o.p[0], o.p[1], o.p[2])); };

  /* ================= TICK ================= */
  let beepT = 0;
  G.lifeTick = dt => {
    if (!G.running) return;
    G.tod = (G.tod + dt / CYCLE) % 1; applyLight(dt);
    if (Y.hit && Y.hit('flash')) { flashOn = !flashOn; Y.sfx('click'); }
    if (AUTH()) { hostEvents(dt); if (G.race) { G.race.t -= dt; if (G.race.t <= 0) endRace(); } }
    /* business income (local owner) */
    incT -= dt; if (incT <= 0) { incT = 60; const inc = income(); if (inc > 0) { G.money += inc; Y.toast('Revenus de tes affaires : +' + inc + ' $'); Y.sfx('coin'); } }
    /* parcel animations */
    const tt = performance.now() / 1000;
    for (const pk of G.pkgs) { const g = pk.mesh; if (g.blink) { const q = pk.q, fast = q.timer < 20; g.blink.visible = q.timer > 0 ? Math.sin(tt * (fast ? 22 : 8)) > 0 : Math.sin(tt * 2) > .6; }
      if (g.ears) g.ears.forEach((e, i) => e.rotation.z = Math.sin(tt * 9 + i * 2) * .4);
      if (g.halo) { g.halo.scale.setScalar(1 + Math.sin(tt * 4) * .06); g.halo.material.opacity = .18 + Math.sin(tt * 4) * .08; } }
    /* bomb beeps when you're close or carrying it */
    beepT -= dt; const bomb = G.pkgs.find(p => p.type === 'bomb' && p.q.state === 'todo' && p.q.timer > 0 && (P.carry === p || (p.mesh.parent === scene && p.mesh.position.distanceTo(P.pos) < 7)));
    if (bomb && beepT <= 0) { beepT = bomb.q.timer < 20 ? .25 : 1; Y.sfx('click'); }
    if (parts.flagM) parts.flagM.rotation.y = Math.sin(tt * 2) * .15; if (parts.statueM) parts.statueM.rotation.y += dt * .6; if (parts.water) parts.water.material.emissive.setHSL(.55, .8, .12 + Math.sin(tt * 2) * .03);
    hudLife();
  };

  /* ================= HUD ================= */
  const sunSVG = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#ffd54f"/><g stroke="#ffd54f" stroke-width="2" stroke-linecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></g></svg>';
  const moonSVG = '<svg viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="#c5cae9"/></svg>';
  const star = f => `<svg viewBox="0 0 24 24" class="st"><defs><linearGradient id="sg${Math.round(f * 100)}"><stop offset="${f * 100}%" stop-color="#ffd54f"/><stop offset="${f * 100}%" stop-color="rgba(255,255,255,.18)"/></linearGradient></defs><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z" fill="url(#sg${Math.round(f * 100)})"/></svg>`;
  let hudT = 0;
  function hudLife() {
    hudT -= 1; if (hudT > 0) return; hudT = 6; const el = $('#lifeHud'); if (!el) return;
    const h = hourOf(G.tod), hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10, n = isNight();
    const stars = [0, 1, 2, 3, 4].map(i => star(clamp(M.co.rep - i, 0, 1))).join('');
    el.innerHTML = `<div class="lh-clock ${n ? 'night' : ''}">${n ? moonSVG : sunSVG}<b>${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</b>${n ? '<em>NUIT ×2</em>' : ''}</div>
      <div class="lh-co"><span>NIV. ${M.co.lvl}</span><div class="lh-stars">${stars}</div></div>
      ${G.race ? `<div class="lh-race"><small>COURSE</small><b>${Math.floor(G.race.t / 60)}:${String(Math.max(0, Math.floor(G.race.t % 60))).padStart(2, '0')}</b><span>${Object.values(G.race.score).reduce((a, b) => a + b, 0)} colis</span></div>` : ''}`;
  }

  /* ================= HOME UI ================= */
  let tab = 'home';
  const canPay = c => M.bank + Math.max(0, G.money) >= c;
  function pay(c) { if (!canPay(c)) { Y.sfx('bad'); Y.toast('Pas assez d’argent (coffre + sur toi)'); return false; } const fromBank = Math.min(M.bank, c); M.bank -= fromBank; G.money -= c - fromBank; save(); Y.sfx('coin'); return true; }
  G.uiR = G.uiR || {};
  G.uiR.home = () => {
    const top = `<div class="ovh hm"><h2><span class="hmi"></span>${M.home.owned ? 'Chez toi' : 'Maison à vendre'}</h2><div class="ovm">${fmt(G.money)} <em class="hmbank">coffre ${fmt(M.bank)}</em></div><button class="xbtn" data-a="close" aria-label="Fermer">${Y.IC.x}</button></div>`;
    if (!M.home.owned) return top + `<div class="hm-buy"><h3>${home.name}</h3><p>Ta propre maison, juste à côté du dépôt. Tu pourras l’agrandir, la décorer, y garder ton argent dans un coffre et gérer tes affaires du quartier.</p><div class="hm-price">${fmt(HOME_PRICE)}</div><button class="btn big" data-hm="buyhome" ${canPay(HOME_PRICE) ? '' : 'disabled'}>Acheter la maison</button><p class="ovn small">Payé avec ton coffre puis l’argent sur toi. À chaque fin de tournée, l’argent qui te reste va dans ton coffre.</p></div>`;
    const tabs = [['home', 'Maison'], ['biz', 'Affaires'], ['co', 'Entreprise'], ['bank', 'Coffre']];
    let body = '';
    if (tab === 'home') body = `<div class="hm-grid">${UPG.map(u => { const own = M.home.up[u.id]; return `<div class="hm-card ${own ? 'own' : ''}"><b>${u.n}</b><p>${u.d}</p>${own ? '<span class="hm-own">Construit</span>' : `<button class="btn" data-hm="up" data-id="${u.id}" ${canPay(u.c) ? '' : 'disabled'}>${fmt(u.c)}</button>`}</div>`; }).join('')}</div>
      <h4 class="hm-sub">Décoration</h4><div class="hm-grid small">${DECOR.map(u => { const own = M.home.decor[u.id]; return `<div class="hm-card ${own ? 'own' : ''}"><b>${u.n}</b>${own ? '<span class="hm-own">Installé</span>' : `<button class="btn sec" data-hm="dec" data-id="${u.id}" ${canPay(u.c) ? '' : 'disabled'}>${fmt(u.c)}</button>`}</div>`; }).join('')}</div>`;
    if (tab === 'biz') body = `<p class="ovn">Rachète les commerces du quartier : ils te versent un revenu chaque minute de tournée et te donnent un avantage. La nuit, des voleurs peuvent essayer de les cambrioler.</p><div class="hm-grid">${BIZ.map(b => { const own = M.biz[b.id]; return `<div class="hm-card biz ${own ? 'own' : ''}"><b>${b.n}</b><p>${b.perk}</p><div class="hm-inc">+${b.inc} $ / min</div>${own ? '<span class="hm-own">À toi</span>' : `<button class="btn" data-hm="biz" data-id="${b.id}" ${canPay(b.c) ? '' : 'disabled'}>${fmt(b.c)}</button>`}</div>`; }).join('')}</div><p class="ovn">Revenu total : <b>+${income()} $ / min</b></p>`;
    if (tab === 'co') { const need = xpNeed(M.co.lvl); body = `<div class="hm-co"><div class="hm-lvl"><small>YEET EXPRESS</small><b>Niveau ${M.co.lvl}</b><div class="hm-bar"><i style="width:${Math.round(M.co.xp / need * 100)}%"></i></div><span>${Math.floor(M.co.xp)} / ${need} XP</span></div>
      <div class="hm-rep"><small>RÉPUTATION</small><div class="lh-stars big">${[0, 1, 2, 3, 4].map(i => star(clamp(M.co.rep - i, 0, 1))).join('')}</div><span>${M.co.rep.toFixed(1)} / 5</span></div></div>
      <ul class="hm-list"><li>Chaque niveau : <b>+4 %</b> sur toutes les livraisons (actuellement <b>+${Math.round((lvlMul() - 1) * 100)} %</b>).</li><li>Réputation : de <b>-20 %</b> (1 étoile) à <b>+30 %</b> (5 étoiles) sur les paies. Actuellement <b>${Math.round((repMul() - 1) * 100)} %</b>.</li><li>Livrer fait monter la réputation, rater ou casser la fait baisser.</li><li>À 3 étoiles et plus, des <b>clients VIP</b> apparaissent : livraison par la fenêtre, paie ×3.</li><li>Livraisons de nuit : <b>×2</b>.</li><li>Record de la course de livraison en solo : <b>${M.race.best} colis</b>.</li></ul>`; }
    if (tab === 'bank') body = `<div class="hm-bank"><div><small>DANS LE COFFRE</small><b>${fmt(M.bank)}</b></div><div><small>SUR TOI</small><b>${fmt(G.money)}</b></div></div>
      <div class="hm-bbtn"><button class="btn" data-hm="dep" data-v="all">Tout déposer</button><button class="btn sec" data-hm="dep" data-v="500">Déposer 500 $</button><button class="btn sec" data-hm="wd" data-v="500">Retirer 500 $</button><button class="btn sec" data-hm="wd" data-v="all">Tout retirer</button></div>
      <p class="ovn small">L’argent du coffre est à l’abri : si tu tombes K.O., tu ne perds que ce que tu as sur toi. À chaque fin de tournée, ce qui te reste est déposé automatiquement.</p>`;
    return top + `<div class="htabs">${tabs.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-hm="tab" data-t="${k}">${l}</button>`).join('')}</div>` + body;
  };
  $('#ov').addEventListener('click', e => {
    const b = e.target.closest('[data-hm]'); if (!b || b.disabled) return; const k = b.dataset.hm; Y.sfx('click');
    if (k === 'tab') tab = b.dataset.t;
    if (k === 'buyhome' && pay(HOME_PRICE)) { M.home.owned = true; save(); buildParts(); Y.sfx('fanfare'); banner('MAISON ACHETÉE', 'Bienvenue chez toi', 'gold'); }
    if (k === 'up') { const u = UPG.find(x => x.id === b.dataset.id); if (u && !M.home.up[u.id] && pay(u.c)) { M.home.up[u.id] = true; save(); buildParts(); banner(u.n.toUpperCase(), 'Construit !', 'gold'); } }
    if (k === 'dec') { const u = DECOR.find(x => x.id === b.dataset.id); if (u && !M.home.decor[u.id] && pay(u.c)) { M.home.decor[u.id] = true; save(); buildParts(); } }
    if (k === 'biz') { const u = BIZ.find(x => x.id === b.dataset.id); if (u && !M.biz[u.id] && pay(u.c)) { M.biz[u.id] = true; save(); banner(u.n.toUpperCase(), 'Ce commerce est à toi : +' + u.inc + ' $ / min', 'gold'); Y.sfx('fanfare'); } }
    if (k === 'dep') { const v = b.dataset.v === 'all' ? Math.floor(Math.max(0, G.money)) : Math.min(500, Math.floor(Math.max(0, G.money))); if (v > 0) { G.money -= v; M.bank += v; save(); Y.sfx('coins'); } }
    if (k === 'wd') { const v = b.dataset.v === 'all' ? M.bank : Math.min(500, M.bank); if (v > 0) { M.bank -= v; G.money += v; save(); Y.sfx('coins'); } }
    G.renderUI();
  });
})();
