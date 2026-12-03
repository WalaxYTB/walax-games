/* Yeet Express — phase 2: catalog, inventory, shop + confirm, mystery parcels (knife, tape, CS roll, reveal), battle pass, challenges, locker, garage */
(function () {
  const Y = window.Y, { $, $$, V, R, RI, pick, clamp } = Y, T = Y.truck, P = Y.player, scene = Y.scene, camera = Y.camera;
  const M = Y.meta;
  M.gems = M.gems || 0; M.inv = M.inv || []; M.passXP = M.passXP || 0; M.premium = !!M.premium; M.claimed = M.claimed || {}; M.chal = M.chal || {}; M.newItems = M.newItems || 0;
  M.eq = Object.assign({ hat: 'none', top: 'top_blue', bottom: 'bot_jean', shoes: 'sh_white', face: 'face_none', camo: 'camo_base', camo_p: 'cp_base', knife: 'kn_base', paint: 'p_orange', rims: 'r_std', kit: 'k_none', decal: 'd_none' }, M.eq || {});
  const RAR = { commun: { c: '#9aa5b1', n: 'Commun', w: 0 }, rare: { c: '#3d8bfd', n: 'Rare', w: 1 }, epique: { c: '#a259ff', n: 'Épique', w: 2 }, legendaire: { c: '#ffb020', n: 'Légendaire', w: 3 }, mythique: { c: '#ff3d6e', n: 'Mythique', w: 4 } };
  Y.RAR = RAR;
  const I = (id, slot, name, rar, price, look, extra) => Object.assign({ id, slot, name, rar, price, look }, extra || {});
  const ITEMS = [
    I('none', 'hat', 'Aucun chapeau', 'commun', 0, { t: 'none' }, { def: 1 }), I('cap_org', 'hat', 'Casquette orange', 'commun', 300, { t: 'cap', c: '#ff8a1f' }), I('beanie_blue', 'hat', 'Tuque bleue', 'commun', 250, { t: 'beanie', c: '#2e86de' }),
    I('cap_yeet', 'hat', 'Casquette YEET', 'rare', 600, { t: 'cap', c: '#1b1b1b', c2: '#ff8a1f' }), I('chef', 'hat', 'Toque de chef', 'rare', 700, { t: 'chef', c: '#ffffff' }), I('cowboy', 'hat', 'Chapeau de cowboy', 'epique', 1200, { t: 'cowboy', c: '#8a5a2b' }, { chal: 'casino' }),
    I('rainbow', 'hat', 'Tuque arc-en-ciel', 'epique', 1100, { t: 'beanie', c: '#ff3d6e', rainbow: 1 }), I('tophat', 'hat', 'Haut-de-forme', 'legendaire', 1800, { t: 'top', c: '#1b1b1b' }), I('crown', 'hat', 'Couronne du jackpot', 'legendaire', 0, { t: 'crown', c: '#f2c14e' }, { nobuy: 1, how: '3 couronnes à la machine à sous' }),
    I('viking', 'hat', 'Casque viking', 'mythique', 2500, { t: 'viking', c: '#9aa5b1' }), I('pass_cap', 'hat', 'Casquette Saison 1', 'epique', 0, { t: 'cap', c: '#a259ff', c2: '#ffd166' }, { nobuy: 1, how: 'Passe, palier 1 premium' }),
    I('top_blue', 'top', 'Uniforme bleu', 'commun', 0, { c: '#2e86de' }, { def: 1 }), I('top_org', 'top', 'T-shirt orange', 'commun', 300, { c: '#ff8a1f' }), I('hoodie', 'top', 'Hoodie noir', 'rare', 650, { c: '#26282e' }),
    I('hawai', 'top', 'Chemise hawaïenne', 'epique', 1200, { c: '#ff6b9a', pat: 1 }), I('tux', 'top', 'Smoking', 'epique', 1300, { c: '#111111', c2: '#ffffff' }), I('gold_jk', 'top', 'Veste dorée', 'legendaire', 2000, { c: '#f2c14e', glow: 1 }),
    I('pilot', 'top', 'Blouson pilote', 'legendaire', 0, { c: '#6d4c41' }, { nobuy: 1, how: 'Passe, palier 18 premium' }),
    I('bot_jean', 'bottom', 'Jean', 'commun', 0, { c: '#34495e' }, { def: 1 }), I('bot_khaki', 'bottom', 'Short kaki', 'commun', 250, { c: '#c2a26b' }), I('cargo', 'bottom', 'Cargo vert', 'rare', 500, { c: '#4b6b3a' }), I('gold_pants', 'bottom', 'Pantalon doré', 'legendaire', 1800, { c: '#f2c14e', glow: 1 }),
    I('sh_white', 'shoes', 'Baskets blanches', 'commun', 0, { c: '#f4f4f4' }, { def: 1 }), I('boots', 'shoes', 'Bottes', 'commun', 300, { c: '#5a3a1e' }), I('sneak_red', 'shoes', 'Sneakers rouges', 'rare', 550, { c: '#e53935' }), I('gold_shoes', 'shoes', 'Souliers dorés', 'legendaire', 1600, { c: '#f2c14e', glow: 1 }),
    I('face_none', 'face', 'Rien', 'commun', 0, { t: 'none' }, { def: 1 }), I('round', 'face', 'Lunettes rondes', 'commun', 300, { t: 'round' }), I('sun', 'face', 'Lunettes de soleil', 'rare', 600, { t: 'sun' }), I('ski', 'face', 'Masque de ski', 'epique', 1100, { t: 'ski' }), I('monocle', 'face', 'Monocle', 'legendaire', 1700, { t: 'mono' }),
    I('camo_base', 'camo', 'Usine', 'commun', 0, { a: '#7f8b99', b: '#a3adba', p: 'plain' }, { def: 1 }), I('camo_wood', 'camo', 'Bois', 'commun', 400, { a: '#6b4423', b: '#a0703f', p: 'wood' }), I('camo_tiger', 'camo', 'Tigre', 'rare', 800, { a: '#ff8a1f', b: '#1b1209', p: 'tiger' }, { chal: 'heads25' }),
    I('camo_gold', 'camo', 'Or', 'legendaire', 0, { a: '#f2c14e', b: '#fff3b0', p: 'gold' }, { nobuy: 1, chal: 'heads150', how: '150 headshots' }), I('camo_diamond', 'camo', 'Diamant', 'mythique', 3000, { a: '#7fe3ff', b: '#e8fbff', p: 'diamond' }),
    I('camo_neon', 'camo', 'Néon', 'epique', 0, { a: '#1b1b2e', b: '#39ff9f', p: 'neon' }, { nobuy: 1, how: 'Passe, palier 3 premium' }), I('camo_galaxy', 'camo', 'Galaxie', 'mythique', 0, { a: '#2a1560', b: '#ff5fa2', p: 'galaxy' }, { nobuy: 1, how: 'Passe, palier 30 premium' }),
    I('p_orange', 'paint', 'Orange YEET', 'commun', 0, { c: '#ff8a00' }, { def: 1 }), I('p_red', 'paint', 'Rouge pompier', 'commun', 300, { c: '#d62828' }), I('p_blue', 'paint', 'Bleu courrier', 'commun', 300, { c: '#2e86de' }), I('p_green', 'paint', 'Vert forêt', 'commun', 300, { c: '#2f8f4e' }),
    I('p_black', 'paint', 'Noir mat', 'rare', 600, { c: '#222428' }), I('p_pink', 'paint', 'Rose bonbon', 'rare', 600, { c: '#ff6fae' }), I('p_gold', 'paint', 'Or massif', 'legendaire', 2200, { c: '#f2c14e', em: '#3a2a00' }), I('p_chrome', 'paint', 'Chrome', 'mythique', 3500, { c: '#e3e9f0', em: '#3a4250' }),
    I('p_aurora', 'paint', 'Aurore', 'legendaire', 0, { c: '#7b5cff', em: '#1a0f40' }, { nobuy: 1, how: 'Passe, palier 8 premium' }),
    I('r_std', 'rims', 'Jantes standard', 'commun', 0, { c: '#bdc3c7' }, { def: 1 }), I('r_black', 'rims', 'Jantes noires', 'commun', 300, { c: '#222' }), I('r_chrome', 'rims', 'Jantes chrome', 'rare', 700, { c: '#f4f8fb', em: '#333' }),
    I('r_gold', 'rims', 'Jantes dorées', 'epique', 1400, { c: '#f2c14e', em: '#3a2a00' }), I('r_neon', 'rims', 'Jantes néon', 'legendaire', 2000, { c: '#39ff9f', em: '#1aa860' }), I('r_flame', 'rims', 'Jantes flammes', 'epique', 0, { c: '#ff6a00', em: '#7a2a00' }, { nobuy: 1, how: 'Passe, palier 12 premium' }),
    I('k_none', 'kit', 'Aucun kit', 'commun', 0, {}, { def: 1 }), I('k_beacon', 'kit', 'Gyrophare', 'commun', 400, { k: 'beacon' }), I('k_lightbar', 'kit', 'Barre de phares', 'rare', 800, { k: 'lightbar' }), I('k_spoiler', 'kit', 'Aileron', 'rare', 700, { k: 'spoiler' }),
    I('k_bullbar', 'kit', 'Pare-buffle', 'epique', 1100, { k: 'bullbar' }), I('k_glacier', 'kit', 'Kit Glacier (exclusif)', 'mythique', 0, { k: 'glacier' }, { nobuy: 1, how: 'Passe, palier 25 premium' }),
    I('d_none', 'decal', 'Aucun', 'commun', 0, {}, { def: 1 }), I('d_logo', 'decal', 'Logo géant', 'commun', 300, { d: 'logo' }), I('d_stripes', 'decal', 'Bandes de course', 'rare', 600, { d: 'stripes' }), I('d_flames', 'decal', 'Flammes', 'epique', 1200, { d: 'flames' }, { chal: 'hard' })
  ];
  Y.COS.upgradeLegacy(ITEMS); ITEMS.push(...Y.COS.items);
  const IDX = new Map(ITEMS.map(i => [i.id, i])); const byId = id => IDX.get(id);
  { const PK = Object.keys(Y.COS.PAT).filter(k => k !== 'acier'), SK = ['feu', 'glace', 'neon', 'toxique', 'royal', 'ombre']; ITEMS.forEach((it, i) => { if (it.slot !== 'paint' || !it.look || it.look.pat || !['mythique', 'legendaire'].includes(it.rar)) return; const hsh = Y.COS.hash(it.id); const L = it.look; L.pat = PK[hsh % PK.length]; L.h = L.h != null ? L.h : hsh % 24; L.sch = L.sch || Object.keys(Y.COS.SCH || {})[hsh % Math.max(1, Object.keys(Y.COS.SCH || {}).length)] || undefined; L.an = Object.assign({}, L.an || {}, { redraw: 1, glow: it.rar === 'mythique' ? .3 : .18 }); if (it.rar === 'mythique' && it.id === 'p_chrome') L.fin = 'metal'; L.key = 'paintL' + it.id; }); }
  Y.items = ITEMS; Y.itemById = byId;
  const owned = id => { const it = byId(id); return it && (it.def || M.inv.includes(id) || (id === 'crown' && M.crown)); };
  const save = () => Y.saveMeta();
  function grant(id, silent) { if (!id || owned(id)) return false; M.inv.push(id); M.newItems++; save(); if (!silent) Y.menuToast('Nouvel objet : ' + byId(id).name, byId(id)); refreshBadges(); return true; }
  Y.grant = grant;
  const KN2 = it => it.slot === 'knife' ? Y.COS.KSTY[(it.look || {}).style || 'classique'].n : SLOTN[it.slot];
  const SLOTN = { hat: 'Chapeau', top: 'Haut', bottom: 'Bas', shoes: 'Souliers', face: 'Visage', camo: 'Skin de sniper', camo_p: 'Skin de pistolet', knife: 'Couteau', paint: 'Peinture', rims: 'Jantes', kit: 'Kit', decal: 'Habillage' };

  /* ---------- icons ---------- */
  const icC = {};
  function flatIcon(it) {
    if (icC[it.id]) return icC[it.id]; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const L = it.look || {};
    const r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    x.lineWidth = 3; x.strokeStyle = '#111';
    switch (it.slot) {
      case 'hat': if (L.t === 'none') { x.strokeStyle = '#888'; x.beginPath(); x.arc(32, 32, 16, 0, 7); x.moveTo(20, 44); x.lineTo(44, 20); x.stroke(); break; }
        if (L.t === 'cap') { r(16, 24, 32, 16, L.c); r(36, 36, 22, 6, L.c2 || L.c); x.strokeRect(16, 24, 32, 16); }
        if (L.t === 'beanie') { r(16, 22, 32, 22, L.c); r(16, 38, 32, 6, '#fff'); if (L.rainbow) ['#ff3d6e', '#ffb020', '#ffe14d', '#39d98a', '#3d8bfd'].forEach((cc, i) => r(16, 22 + i * 3, 32, 3, cc)); r(28, 16, 8, 8, '#fff'); }
        if (L.t === 'chef') { r(20, 14, 24, 26, '#fff'); r(16, 38, 32, 8, '#eee'); x.strokeRect(20, 14, 24, 26); }
        if (L.t === 'cowboy') { r(8, 38, 48, 6, L.c); r(20, 22, 24, 18, L.c); r(20, 34, 24, 4, '#3a2410'); }
        if (L.t === 'top') { r(12, 42, 40, 5, L.c); r(20, 14, 24, 30, L.c); r(20, 36, 24, 4, '#c0392b'); }
        if (L.t === 'crown') { x.fillStyle = L.c; x.beginPath(); x.moveTo(12, 46); x.lineTo(12, 22); x.lineTo(22, 34); x.lineTo(32, 16); x.lineTo(42, 34); x.lineTo(52, 22); x.lineTo(52, 46); x.closePath(); x.fill(); x.stroke(); r(29, 34, 6, 6, '#e53935'); }
        if (L.t === 'viking') { x.fillStyle = L.c; x.beginPath(); x.arc(32, 40, 16, Math.PI, 0); x.fill(); r(14, 38, 36, 6, '#8a5a2b'); x.fillStyle = '#f4ecd8'; x.beginPath(); x.moveTo(16, 32); x.lineTo(6, 14); x.lineTo(14, 30); x.fill(); x.beginPath(); x.moveTo(48, 32); x.lineTo(58, 14); x.lineTo(50, 30); x.fill(); }
        break;
      case 'top': r(14, 18, 36, 34, L.c); r(6, 18, 10, 18, L.c); r(48, 18, 10, 18, L.c); if (L.c2) r(28, 18, 8, 34, L.c2); if (L.pat) for (let i = 0; i < 8; i++) r(16 + (i * 9) % 30, 22 + (i * 7) % 26, 5, 5, '#ffe14d'); r(26, 16, 12, 6, '#00000033'); x.strokeRect(14, 18, 36, 34); break;
      case 'bottom': r(18, 12, 28, 12, L.c); r(18, 22, 12, 32, L.c); r(34, 22, 12, 32, L.c); x.strokeRect(18, 12, 28, 42); break;
      case 'shoes': r(8, 34, 22, 14, L.c); r(34, 34, 22, 14, L.c); r(8, 46, 22, 4, '#333'); r(34, 46, 22, 4, '#333'); break;
      case 'face': if (L.t === 'none') { x.strokeStyle = '#888'; x.beginPath(); x.arc(32, 32, 16, 0, 7); x.moveTo(20, 44); x.lineTo(44, 20); x.stroke(); break; }
        if (L.t === 'sun') { r(8, 26, 22, 12, '#111'); r(34, 26, 22, 12, '#111'); r(28, 28, 8, 3, '#111'); r(10, 28, 6, 3, '#555'); }
        if (L.t === 'round') { x.beginPath(); x.arc(20, 32, 10, 0, 7); x.arc(44, 32, 10, 0, 7); x.stroke(); }
        if (L.t === 'ski') { r(6, 24, 52, 18, '#ff6a00'); r(10, 27, 44, 12, '#8fd3ff'); }
        if (L.t === 'mono') { x.strokeStyle = '#f2c14e'; x.lineWidth = 4; x.beginPath(); x.arc(38, 30, 11, 0, 7); x.moveTo(38, 41); x.lineTo(30, 58); x.stroke(); }
        break;
      case 'camo': { const cv = camoCanvas(it); x.drawImage(cv, 6, 18, 52, 28); x.strokeRect(6, 18, 52, 28); r(14, 46, 10, 12, '#333'); break; }
      case 'paint': r(6, 26, 34, 22, L.c); r(40, 32, 18, 16, L.c); r(44, 34, 10, 7, '#9fd3ee'); x.fillStyle = '#222'; x.beginPath(); x.arc(16, 50, 6, 0, 7); x.arc(48, 50, 6, 0, 7); x.fill(); break;
      case 'rims': x.fillStyle = '#1d1d1f'; x.beginPath(); x.arc(32, 32, 24, 0, 7); x.fill(); x.fillStyle = L.c; x.beginPath(); x.arc(32, 32, 14, 0, 7); x.fill(); x.fillStyle = '#1d1d1f'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(32 + Math.cos(i * 1.256) * 8, 32 + Math.sin(i * 1.256) * 8, 3, 0, 7); x.fill(); } break;
      case 'kit': r(6, 30, 52, 18, '#ff8a00'); r(6, 50, 52, 4, '#333'); if (L.k === 'beacon') r(28, 18, 8, 12, '#ff9f1c'); if (L.k === 'lightbar') { r(12, 24, 40, 6, '#333'); for (let i = 0; i < 5; i++) r(14 + i * 8, 25, 5, 4, '#fff6c8'); } if (L.k === 'spoiler') { r(4, 20, 22, 4, '#222'); r(8, 24, 3, 6, '#222'); r(20, 24, 3, 6, '#222'); } if (L.k === 'bullbar') { r(54, 30, 6, 22, '#aaa'); r(50, 34, 8, 3, '#aaa'); r(50, 44, 8, 3, '#aaa'); } if (L.k === 'glacier') { r(6, 30, 52, 18, '#bde8ff'); r(20, 12, 24, 18, '#ffd6e8'); x.fillStyle = '#ff6fae'; x.beginPath(); x.arc(32, 14, 8, 0, 7); x.fill(); } if (!L.k) { x.strokeStyle = '#888'; x.beginPath(); x.moveTo(20, 20); x.lineTo(44, 44); x.stroke(); } break;
      case 'decal': r(6, 22, 52, 24, '#ff8a00'); if (L.d === 'flames') { x.fillStyle = '#ffd166'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(6, 30 + i * 3); x.lineTo(30 + i * 5, 26 + i * 4); x.lineTo(6, 38 + i * 2); x.fill(); } } if (L.d === 'stripes') { r(6, 30, 52, 4, '#fff'); r(6, 37, 52, 4, '#fff'); } if (L.d === 'logo') { x.fillStyle = '#fff'; x.font = 'bold 14px sans-serif'; x.fillText('YEET', 14, 39); } break;
    }
    return (icC[it.id] = c.toDataURL());
  }
  /* ---------- 3D studio-rendered item thumbnails ---------- */
  const IR = (() => { try { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(220, 220); r.setClearColor(0x000000, 0); return r; } catch (e) { return null; } })();
  const IS = new THREE.Scene(); const IC = new THREE.PerspectiveCamera(28, 1, .05, 100);
  IS.add(new THREE.HemisphereLight('#ffffff', '#5a4a6a', .75)); { const k = new THREE.DirectionalLight('#fff4e2', 1.05); k.position.set(4, 7, 6); IS.add(k); const rim = new THREE.DirectionalLight('#9fd3ff', .7); rim.position.set(-6, 3, -5); IS.add(rim); const f = new THREE.DirectionalLight('#ffd9b0', .35); f.position.set(-3, -2, 6); IS.add(f); }
  const ph = (c, o) => new THREE.MeshPhongMaterial(Object.assign({ color: c, flatShading: true, shininess: 30, specular: 0x222222 }, o || {}));
  const bxm = (w, h, d, m, x, y, z, g) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); g.add(me); return me; };
  function wheel(rimC, rimEm, r, sp, st) { const g = new THREE.Group(); r = r || .38; const W = r * .78;
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, W, 24).rotateZ(Math.PI / 2), ph('#1b1c20', { shininess: 8 })); g.add(tire);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const lug = new THREE.Mesh(new THREE.BoxGeometry(W * .86, r * .05, r * .16), ph('#26272c')); lug.position.set(0, Math.cos(a) * r, Math.sin(a) * r); lug.rotation.x = -a; g.add(lug); }
    const side = ph('#2c2e34'); for (const s of [-1, 1]) { const wall = new THREE.Mesh(new THREE.TorusGeometry(r * .8, r * .14, 6, 24).rotateY(Math.PI / 2), side); wall.position.x = s * W * .44; g.add(wall); }
    const rm = ph(rimC, { emissive: rimEm || '#000000', shininess: 110, specular: 0xffffff }); g.userData.rm = rm; const rd = ph(new THREE.Color(rimC).multiplyScalar(.55).getStyle(), { shininess: 60 });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(r * .66, r * .66, W * .9, 24).rotateZ(Math.PI / 2), rd); g.add(barrel);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(r * .64, r * .045, 6, 32).rotateY(Math.PI / 2), rm); lip.position.x = W * .47; g.add(lip);
    const face = W * .48, NS = sp || 5, ST = st || 'droit';
    const spoke = (aa, w, len, rad, tw) => { const m = new THREE.Mesh(new THREE.BoxGeometry(r * .09, len, w), rm); const p = new THREE.Group(); p.rotation.x = -aa; m.position.set(face, rad, 0); m.rotation.x = tw || 0; p.add(m); g.add(p); };
    if (ST === 'disque') { const d = new THREE.Mesh(new THREE.CylinderGeometry(r * .6, r * .6, r * .06, 28).rotateZ(Math.PI / 2), rm); d.position.x = face - r * .02; g.add(d); for (let i = 0; i < NS; i++) { const aa = i / NS * Math.PI * 2; const hole = new THREE.Mesh(new THREE.CylinderGeometry(r * .09, r * .09, r * .08, 10).rotateZ(Math.PI / 2), rd); hole.position.set(face + r * .01, Math.cos(aa) * r * .38, Math.sin(aa) * r * .38); g.add(hole); } }
    else for (let i = 0; i < NS; i++) { const aa = i / NS * Math.PI * 2;
      if (ST === 'droit') for (const o of [-.15, .15]) spoke(aa + o, r * .09, r * .5, r * .36);
      if (ST === 'twist') spoke(aa, r * .13, r * .52, r * .36, .55);
      if (ST === 'etoile') { spoke(aa, r * .2, r * .5, r * .36); }
      if (ST === 'maille') { spoke(aa + .2, r * .05, r * .55, r * .36, .7); spoke(aa - .2, r * .05, r * .55, r * .36, -.7); }
      if (ST === 'lame') { const m = new THREE.Mesh(new THREE.BoxGeometry(r * .08, r * .55, r * .14), rm); const p = new THREE.Group(); p.rotation.x = -aa; m.position.set(face, r * .34, r * .1); m.rotation.x = -.6; m.rotation.y = .3; p.add(m); g.add(p); } }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * .17, r * .2, r * .14, 10).rotateZ(Math.PI / 2), rm); hub.position.x = face; g.add(hub);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * .08, r * .08, r * .05, 8).rotateZ(Math.PI / 2), ph('#ff8a1f', { emissive: '#552200' })); cap.position.x = face + r * .08; g.add(cap);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .63; const n = new THREE.Mesh(new THREE.CylinderGeometry(r * .025, r * .025, r * .06, 6).rotateZ(Math.PI / 2), rd); n.position.set(face + r * .06, Math.cos(a) * r * .12, Math.sin(a) * r * .12); g.add(n); }
    return g; }
  function miniTruck(o) {
    const g = new THREE.Group(); const psk = o.paintIt && o.paintIt.look && o.paintIt.look.pat ? Y.COS.skinOf(o.paintIt) : null; const pm = psk ? psk.mat() : ph(o.paint || '#ff8a00', { emissive: o.em || '#000000', shininess: o.chrome ? 120 : 45, specular: o.chrome ? 0xffffff : 0x333333 }); if (psk) g.userData.wsk = psk;
    const dark = ph('#2b2f36'), glass = ph('#bfe9ff', { emissive: '#1d3a4a', shininess: 120, specular: 0xffffff }), white = ph('#f3f4f6');
    bxm(1.9, .3, 4.8, dark, 0, .55, 0, g);
    bxm(2.02, 1.95, 2.9, pm, 0, 1.55, -.75, g); bxm(2.06, .12, 2.94, white, 0, 2.55, -.75, g);
    bxm(1.92, 1.35, 1.35, pm, 0, 1.3, 1.35, g); bxm(1.92, .75, .8, pm, 0, .98, 2.35, g); bxm(1.94, .1, 1.4, ph('#ffffff', { emissive: '#222' }), 0, 2.0, 1.35, g);
    bxm(1.62, .62, .06, glass, 0, 1.6, 2.03, g); for (const s of [-1, 1]) bxm(.06, .55, .9, glass, s * .97, 1.6, 1.35, g);
    bxm(2.0, .25, .18, ph('#d5d8dc', { shininess: 90 }), 0, .72, 2.8, g); for (const s of [-1, 1]) bxm(.36, .18, .06, ph('#fff6c8', { emissive: '#bba63a' }), s * .62, 1.08, 2.76, g);
    if (o.wrap) { const sk = Y.COS.skinOf(o.wrap); g.userData.wsk = sk; const wm = sk.mat(); for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(2.86, 1.85), wm); d.position.set(s * 1.015, 1.55, -.75); d.rotation.y = s * Math.PI / 2; g.add(d); } }
    else if (!o.decal) { const lg = new THREE.Mesh(new THREE.PlaneGeometry(2, .8), new THREE.MeshBasicMaterial({ map: logoTex() })); lg.position.set(1.02, 1.6, -.75); lg.rotation.y = Math.PI / 2; g.add(lg); }
    else { const d = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.1), new THREE.MeshBasicMaterial({ map: decalTex(o.decal), transparent: true })); d.position.set(1.03, 1.5, -.7); d.rotation.y = Math.PI / 2; g.add(d); }
    for (const [x, z] of [[-.98, 1.75], [.98, 1.75], [-.98, -1.5], [.98, -1.5]]) { const w = wheel(o.rim || '#bdc3c7', o.rimEm, null, o.rsp, o.rst); w.position.set(x, .38, z); g.add(w); (g.userData.rims = g.userData.rims || []).push(w.userData.rm); }
    g.userData.pm = pm;
    const k = o.kit; const km = ph('#2b2f36');
    if (k === 'beacon') bxm(.3, .25, .3, ph('#ff9f1c', { emissive: '#c25a00' }), 0, 2.2, 1.35, g);
    if (k === 'lightbar') { bxm(1.6, .16, .26, km, 0, 2.12, 1.7, g); for (let i = 0; i < 5; i++) bxm(.22, .11, .05, ph('#fff6c8', { emissive: '#d9c46a' }), -.6 + i * .3, 2.12, 1.84, g); }
    if (k === 'spoiler') { bxm(2.2, .07, .45, km, 0, 2.95, -2.05, g); for (const s of [-.8, .8]) bxm(.07, .35, .18, km, s, 2.75, -2.05, g); }
    if (k === 'bullbar') { const cm = ph('#e1e6ec', { shininess: 120, specular: 0xffffff }); bxm(1.9, .09, .09, cm, 0, 1.35, 3.05, g); bxm(1.9, .09, .09, cm, 0, .95, 3.05, g); for (const s of [-.8, .8]) bxm(.09, .7, .09, cm, s, 1.1, 3.0, g); }
    if (k === 'glacier') { const c = new THREE.Mesh(new THREE.ConeGeometry(.45, 1, 10), ph('#e0b57a')); c.rotation.x = Math.PI; c.position.set(0, 3.1, -.8); g.add(c); const s1 = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 1), ph('#ffd6e8')); s1.position.set(0, 3.75, -.8); g.add(s1); const ch = new THREE.Mesh(new THREE.SphereGeometry(.15, 8, 6), ph('#ff3b5c', { emissive: '#600010' })); ch.position.set(0, 4.3, -.8); g.add(ch); }
    return g;
  }
  let lgT = null; function logoTex() { if (lgT) return lgT; const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.font = 'bold 64px sans-serif'; x.textAlign = 'center'; x.fillText('YEET', 128, 62); x.fillStyle = '#ffd166'; x.font = 'bold 22px sans-serif'; x.fillText('EXPRESS', 128, 88); return (lgT = new THREE.CanvasTexture(c)); }
  function rifle(it) {
    const g = new THREE.Group(); const t = new THREE.CanvasTexture(camoCanvas(it)); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const cm = new THREE.MeshPhongMaterial({ map: t, flatShading: true, shininess: 50, specular: 0x333333, emissive: it.id === 'camo_neon' || it.id === 'camo_galaxy' ? '#1a1030' : '#000' }), dk = ph('#24272d', { shininess: 20 }), st = ph('#3d434c');
    const oct = (r1, r2, l, m) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 8).rotateZ(Math.PI / 2), m);
    bxm(1.2, .26, .2, cm, 0, 0, 0, g); const hg = oct(.13, .13, 1, cm); hg.position.x = 1.1; g.add(hg); const br = oct(.055, .055, 1.3, dk); br.position.x = 2.2; g.add(br); const mz = oct(.1, .1, .22, dk); mz.position.x = 2.85; g.add(mz);
    const sc = oct(.1, .1, 1, dk); sc.position.set(.2, .34, 0); g.add(sc); const bell = oct(.1, .17, .25, dk); bell.position.set(.82, .34, 0); g.add(bell); const ln = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, .02, 8).rotateZ(Math.PI / 2), ph('#8fd3ff', { emissive: '#1d4a66', shininess: 120 })); ln.position.set(.96, .34, 0); g.add(ln);
    bxm(.8, .3, .19, cm, -1, -.05, 0, g); bxm(.25, .5, .19, cm, -1.35, -.15, 0, g); bxm(.18, .42, .17, st, -.25, -.3, 0, g).rotation.z = -.3; bxm(.3, .32, .16, dk, .2, -.28, 0, g);
    g.position.x = -.5; const w = new THREE.Group(); w.add(g); return w;
  }
  const iconCache3 = {};
  function showcase(it, live) {
    const L = it.look || {}; let obj, cam = [4.6, 2.6, 5.2], tgt = [0, 1.2, 0], fov = 30, fr = null, pad = .9;
    if (['paint', 'kit', 'decal'].includes(it.slot)) {
      const eq = M.eq; const p = it.slot === 'paint' ? L : (byId(eq.paint) || byId('p_orange')).look; const rl = (byId(eq.rims) || byId('r_std')).look;
      obj = miniTruck({ paintIt: it.slot === 'paint' ? it : (byId(eq.paint) || null), paint: p.c, em: p.em, chrome: it.id === 'p_chrome' || p.fin === 'chrome', rim: rl.c, rimEm: rl.em, rsp: rl.sp, rst: rl.st, kit: it.slot === 'kit' ? L.k : null, decal: it.slot === 'decal' && !L.wrap ? L.d : null, wrap: it.slot === 'decal' && L.wrap ? it : null });
      obj.userData.paintLook = p;
      cam = it.slot === 'decal' ? [6.4, 2.2, -.2] : it.slot === 'kit' ? [5, 4.4, 5.4] : [5.4, 3, 5.6]; tgt = it.slot === 'kit' ? [0, 1.7, 0] : [0, 1.25, 0]; fov = it.slot === 'decal' ? 34 : 31;
    } else if (it.slot === 'rims') { obj = wheel(L.c, L.em, .9, L.sp, L.st); obj.rotation.y = -.5; obj.userData.rimLook = L; pad = .8; obj.position.y = 1; cam = [3.2, 1.6, 2.4]; tgt = [0, 1, 0]; fov = 32; }
    else if (Y.COS.KIND[it.slot]) { const w = Y.COS.buildWeapon(it); obj = new THREE.Group(); obj.add(w); obj.userData.w = w; const k = Y.COS.KIND[it.slot]; w.rotation.set(0, Math.PI / 2, k === 'knife' ? .55 : k === 'pistol' ? .15 : .25); obj.position.y = 1; cam = [.25, .35, 3]; tgt = [0, 1, 0]; fov = 28; pad = k === 'sniper' ? .62 : .75; }
    else { const eq = { hat: 'none', top: 'top_blue', bottom: 'bot_jean', shoes: 'sh_white', face: 'face_none' }; eq[it.slot] = it.id; const a = Y.makeAvatar(eq); scene.remove(a.g); obj = a.g; obj.rotation.y = .35;
      cam = [.55, .3, 1]; tgt = [0, 0, 0]; fov = 28; pad = .8; fr = live ? null : it.slot === 'hat' ? [.7, 1] : it.slot === 'face' ? [.72, .94] : it.slot === 'top' ? [.36, .78] : it.slot === 'bottom' ? [.08, .52] : [0, .16]; if (live) { obj.rotation.y = 0; cam = [0, .25, 1]; } }
    return { obj, cam, tgt, fov, fr, pad };
  }
  /* ---------- LIVE STAGE: one shared WebGL renderer drawn into whichever 2D canvas is on screen (shop hero, pass preview) ---------- */
  const LS = { r: null, sc: new THREE.Scene(), cam: new THREE.PerspectiveCamera(30, 1, .05, 100), holder: new THREE.Group(), cv: null, it: null, obj: null, w: null, extra: null, t0: 0 };
  try { LS.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); LS.r.setClearColor(0, 0); LS.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); } catch (e) {}
  LS.sc.add(new THREE.HemisphereLight('#ffffff', '#3a2e48', .8)); { const k = new THREE.DirectionalLight('#fff3e0', 1.1); k.position.set(3, 5, 6); LS.sc.add(k); LS.rim = new THREE.DirectionalLight('#ffffff', 1.2); LS.rim.position.set(-5, 2, -4); LS.sc.add(LS.rim); const f = new THREE.DirectionalLight('#9fd3ff', .35); f.position.set(-4, -2, 5); LS.sc.add(f); }
  LS.sc.add(LS.holder);
  Y.liveStage = (cv, it) => {
    if (!LS.r || !cv || !it) return; LS.cv = cv; if (LS.it === it) return; LS.it = it; LS.holder.clear(); LS.w = null; LS.extra = null; LS.t0 = performance.now();
    const weap = !!Y.COS.KIND[it.slot]; let obj;
    if (weap) { const w = Y.COS.buildWeapon(it); const k = Y.COS.KIND[it.slot]; w.rotation.set(0, Math.PI / 2, k === 'knife' ? .5 : .12); obj = new THREE.Group(); obj.add(w); LS.w = w; }
    else { obj = showcase(it, true).obj; LS.extra = obj; }
    obj.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(obj), c = bb.getCenter(V()), sz = bb.getSize(V()); const g = new THREE.Group(); obj.position.sub(c); g.add(obj); g.scale.setScalar((weap ? 3.3 : 2.6) / Math.max(sz.x, sz.y, sz.z)); LS.holder.add(g);
    LS.rim.color.set(RAR[it.rar].c);
    if (!LS.loop) { LS.loop = true; requestAnimationFrame(lsLoop); }
  };
  function lsLoop(now) {
    requestAnimationFrame(lsLoop); const cv = LS.cv; if (!cv || !cv.isConnected || !cv.offsetParent) return;
    const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; const pr = LS.r.getPixelRatio(); if (cv.width !== Math.round(W * pr) || cv.height !== Math.round(H * pr)) { cv.width = Math.round(W * pr); cv.height = Math.round(H * pr); LS.r.setSize(W, H, false); }
    if (LS.r.domElement.width !== cv.width) LS.r.setSize(W, H, false);
    const t = now / 1000, k = Math.min(1, (now - LS.t0) / 700);
    LS.holder.rotation.y = -.5 + t * .45; LS.holder.rotation.x = .12 + Math.sin(t * .7) * .06; LS.holder.position.y = Math.sin(t * 1.4) * .06; LS.holder.scale.setScalar(.6 + .4 * (1 - Math.pow(1 - k, 3)));
    if (LS.w) { const sk = LS.w.userData.skin; if (sk) sk.update(t); Y.COS.applyFx(LS.w, { ex: 0, al: 1, gl: .35 + .35 * Math.sin(t * 1.3), fs: -1, bf: 0, sp: .5 }, t, LS.it.rar === 'mythique'); }
    if (LS.extra && LS.extra.userData.wsk) LS.extra.userData.wsk.update(t);
    LS.cam.aspect = W / H; LS.cam.position.set(0, .3, 6); LS.cam.lookAt(0, 0, 0); LS.cam.updateProjectionMatrix();
    LS.r.render(LS.sc, LS.cam); const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(LS.r.domElement, 0, 0, cv.width, cv.height);
  }
  function render3D(it) {
    if (!IR) return null; while (IS.children.length > 4) IS.remove(IS.children[4]);
    const { obj, cam, tgt, fov, fr, pad } = showcase(it);
    IS.add(obj); obj.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(obj);
    if (fr) { const H = bb.max.y - bb.min.y; bb.min.y = bb.min.y + H * fr[0]; bb.max.y = bb.min.y + H * (fr[1] - fr[0]); }
    const sph = bb.getBoundingSphere(new THREE.Sphere()); const dir = new THREE.Vector3(...cam).sub(new THREE.Vector3(...tgt)).normalize();
    IC.fov = fov; const d = sph.radius / Math.sin(fov * Math.PI / 360) * pad; IC.position.copy(sph.center).addScaledVector(dir, d); IC.lookAt(sph.center); IC.updateProjectionMatrix();
    IR.render(IS, IC); const url = IR.domElement.toDataURL('image/png'); IS.remove(obj); return url;
  }
  function icon(it) {
    if (iconCache3[it.id]) return iconCache3[it.id];
    const L = it.look || {}; const isNone = it.def && (L.t === 'none' || (it.slot === 'kit' && !L.k) || (it.slot === 'decal' && !L.d && !L.wrap));
    let url = null; if (!isNone) { try { url = render3D(it); } catch (e) { url = null; } }
    if (!url) url = flatIcon(it);
    return (iconCache3[it.id] = url);
  }
  Y.refreshIcons = () => { for (const k in iconCache3) { const it = byId(k); if (it && ['kit', 'decal'].includes(it.slot)) delete iconCache3[k]; } };
  Y.itemIcon = icon;
  function camoCanvas(it) {
    const L = it.look, S = 32, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); let s = it.id.length * 97; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let col = L.a;
      if (L.p === 'plain') col = ((i >> 2) + (j >> 2)) % 3 ? L.a : L.b;
      if (L.p === 'wood') col = Math.sin((i + Math.sin(j * .35) * 3) * .7) > .3 ? L.a : L.b;
      if (L.p === 'tiger') col = Math.sin(i * .55 + Math.sin(j * .3) * 2.2 + j * .18) > .6 ? L.b : L.a;
      if (L.p === 'gold') col = (i + j) % 12 < 3 ? L.b : L.a;
      if (L.p === 'diamond') col = ((i % 8) + (j % 8)) < 7 ? L.b : L.a;
      if (L.p === 'neon') col = (i % 8 === 0 || j % 8 === 0) ? L.b : L.a;
      if (L.p === 'galaxy') col = rnd() < .04 ? '#ffffff' : Math.sin(i * .3) * Math.cos(j * .25) > .3 ? L.b : L.a;
      x.fillStyle = col; x.fillRect(i, j, 1, 1); }
    return c;
  }
  /* ---------- apply looks: weapons, arms, truck ---------- */
  const camoTexC = {};
  function applyCamo() {
    const it = byId(M.eq.camo) || byId('camo_base'); if (!P.WM) return;
    if (it.id === 'camo_base') { P.WM.light.map = P.WM.steel.map = Y.pixTex('gunmetal'); P.WM.light.color.set('#a3adba'); P.WM.steel.color.set('#7f8b99'); P.WM.light.emissive.set('#000'); }
    else { const t = camoTexC[it.id] || (camoTexC[it.id] = (() => { const tt = new THREE.CanvasTexture(camoCanvas(it)); tt.magFilter = tt.minFilter = THREE.NearestFilter; tt.generateMipmaps = false; tt.wrapS = tt.wrapT = THREE.RepeatWrapping; return tt; })()); P.WM.light.map = P.WM.steel.map = t; P.WM.light.color.set('#ffffff'); P.WM.steel.color.set('#dddddd'); P.WM.light.emissive.set(it.id === 'camo_neon' || it.id === 'camo_galaxy' ? '#1a1030' : '#000'); }
    P.WM.light.needsUpdate = P.WM.steel.needsUpdate = true;
  }
  const kit = {}; const kM = c => new THREE.MeshLambertMaterial({ color: c }); const kB = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  function kitPart(name, build) { const g = new THREE.Group(); build(g); g.visible = false; T.group.add(g); kit[name] = g; }
  const add = (g, geo, m, x, y, z) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; g.add(me); return me; };
  kitPart('beacon', g => { add(g, kB(.3, .25, .3), new THREE.MeshLambertMaterial({ color: '#ff9f1c', emissive: '#a84a00' }), 0, 3.15, 2.1); });
  kitPart('lightbar', g => { add(g, kB(2, .18, .3), kM('#2b2f36'), 0, 3.1, 3.2); for (let i = 0; i < 6; i++) add(g, kB(.24, .13, .05), new THREE.MeshBasicMaterial({ color: '#fff6c8' }), -.8 + i * .32, 3.1, 3.36); });
  kitPart('spoiler', g => { add(g, kB(2.6, .08, .5), kM('#1b1b1b'), 0, 3.85, -3.4); add(g, kB(.08, .4, .2), kM('#1b1b1b'), -1, 3.6, -3.4); add(g, kB(.08, .4, .2), kM('#1b1b1b'), 1, 3.6, -3.4); });
  kitPart('bullbar', g => { const m = new THREE.MeshPhongMaterial({ color: '#cfd6de', shininess: 80, specular: 0xffffff }); add(g, kB(2.2, .1, .1), m, 0, 1.75, 4.75); add(g, kB(2.2, .1, .1), m, 0, 1.2, 4.75); for (const s of [-1, 1]) add(g, kB(.1, .9, .1), m, s * 1, 1.4, 4.7); });
  kitPart('glacier', g => { add(g, kB(1.6, .9, 1.6), kM('#bde8ff'), 0, 3.9, -1.6); const s = new THREE.Mesh(new THREE.SphereGeometry(.6, 10, 8), kM('#ffd6e8')); s.position.set(0, 4.7, -1.6); g.add(s); const ch = new THREE.Mesh(new THREE.SphereGeometry(.18, 8, 6), new THREE.MeshLambertMaterial({ color: '#ff3b5c', emissive: '#5a0010' })); ch.position.set(0, 5.3, -1.6); g.add(ch); const cone = new THREE.Mesh(new THREE.ConeGeometry(.5, 1, 8), kM('#e0b57a')); cone.rotation.x = Math.PI; cone.position.set(0, 4, -1.6); g.add(cone); });
  const decals = {};
  function decalTex(d) { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.clearRect(0, 0, 256, 96);
    if (d === 'flames') { const gr = x.createLinearGradient(0, 0, 220, 0); gr.addColorStop(0, '#ffd166'); gr.addColorStop(.6, '#ff6a00'); gr.addColorStop(1, 'rgba(255,40,0,0)'); x.fillStyle = gr; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, 20 + i * 11); x.quadraticCurveTo(120, 10 + i * 12, 150 + i * 14, 30 + i * 6); x.quadraticCurveTo(100, 40 + i * 10, 0, 34 + i * 11); x.fill(); } }
    if (d === 'stripes') { x.fillStyle = '#ffffff'; x.fillRect(0, 30, 256, 12); x.fillRect(0, 52, 256, 12); }
    if (d === 'logo') { x.fillStyle = '#ffffff'; x.font = 'bold 70px sans-serif'; x.textAlign = 'center'; x.fillText('YEET', 128, 72); }
    const t = new THREE.CanvasTexture(c); return t; }
  ['flames', 'stripes', 'logo'].forEach(d => { const m = new THREE.MeshBasicMaterial({ map: decalTex(d), transparent: true, depthWrite: false }); const g = new THREE.Group(); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.5), m); p.position.set(s * 1.335, d === 'logo' ? 1.75 : 1.65, -1.6); p.rotation.y = s * Math.PI / 2; p.renderOrder = 2; g.add(p); } g.visible = false; T.group.add(g); decals[d] = g; });
  let wrapG = null;
  Y.applyLook = () => {
    const pnt = byId(M.eq.paint) || byId('p_orange'); T.paintMat.color.set(pnt.look.c); { const psk = pnt.look.pat ? Y.COS.skinOf(pnt) : null; T.paintMat.map = psk ? psk.tex : null; if (psk) T.paintMat.color.set('#ffffff'); T.paintMat.emissiveMap = psk && (pnt.look.an || {}).glow ? psk.tex : null; T.paintMat.needsUpdate = true; } T.paintMat.emissive = new THREE.Color(pnt.look.em || '#000000'); T.paintMat.emissiveIntensity = 1; const fin = pnt.look.fin; if ('shininess' in T.paintMat) { T.paintMat.shininess = fin === 'mat' ? 4 : fin === 'chrome' ? 130 : fin === 'metal' || fin === 'nacre' ? 90 : 40; if (T.paintMat.specular) T.paintMat.specular.set(fin === 'mat' ? '#111111' : fin === 'chrome' || fin === 'metal' ? '#bbbbbb' : '#555555'); } T.paintMat.needsUpdate = true;
    const rim = byId(M.eq.rims) || byId('r_std'); T.M.rim.color.set(rim.look.c); T.M.rim.emissive = new THREE.Color(rim.look.em || '#000000'); T.M.rim.emissiveIntensity = 1; T.M.rim.needsUpdate = true;
    const wr = byId(M.eq.decal); let wsk = null; if (wrapG) { T.group.remove(wrapG); wrapG = null; } if (wr && wr.look && wr.look.wrap) { wsk = Y.COS.skinOf(wr); const wm = wsk.mat(); wrapG = new THREE.Group(); for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.35), wm); p.position.set(sd * 1.327, 2.2, -1.725); p.rotation.y = sd * Math.PI / 2; wrapG.add(p); } T.group.add(wrapG); }
    Y.COS.truckAnim(pnt, rim, wsk); Y.COS.applyPlayer(M.eq, byId);
    const k = (byId(M.eq.kit) || {}).look || {}; for (const n in kit) kit[n].visible = k.k === n;
    const d = (byId(M.eq.decal) || {}).look || {}; for (const n in decals) decals[n].visible = d.d === n;
    const top = byId(M.eq.top) || byId('top_blue'); P.setColors(top.look.c, '#f1c27d');
    refreshAvatar();
  };
  /* ---------- avatar (locker preview, standing in the garage) ---------- */
  let avatar = null;
  Y.makeAvatar = (eq) => {
    const L = s => (byId(eq[s]) || {}).look || {};
    const c = Y.makeChar({ shirt: L('top').c || '#2e86de', pants: L('bottom').c || '#34495e', skin: '#f1c27d', mood: 'happy' }); const g = c.g;
    const gl = (col, glow) => new THREE.MeshLambertMaterial({ color: col, emissive: glow ? '#3a2a00' : '#000' });
    if (L('top').c2) { const s = new THREE.Mesh(new THREE.BoxGeometry(.2, .76, .02), gl(L('top').c2)); s.position.set(0, 1.19, .2); g.add(s); }
    if (L('top').pat) for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(.1, .1, .02), gl('#ffe14d')); s.position.set(-.2 + (i % 3) * .2, 1.0 + Math.floor(i / 3) * .3, .2); g.add(s); }
    const sh = L('shoes'); for (const x of [-.16, .16]) { const s = new THREE.Mesh(new THREE.BoxGeometry(.32, .14, .42), gl(sh.c || '#f4f4f4', sh.glow)); s.position.set(x, .07, .05); c[x < 0 ? 'legL' : 'legR'].add(s); s.position.set(0, -.73, .05); }
    const h = L('hat'), hy = 2.12;
    const hb = (w, hh, d, col, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), gl(col, col === '#f2c14e')); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    if (h.t === 'cap') { hb(.54, .16, .54, h.c, 0, hy, 0); hb(.5, .04, .3, h.c2 || h.c, 0, hy - .07, .36); }
    if (h.t === 'beanie') { hb(.56, .26, .56, h.c, 0, hy + .04, 0); hb(.58, .08, .58, '#ffffff', 0, hy - .08, 0); hb(.14, .14, .14, '#ffffff', 0, hy + .24, 0); }
    if (h.t === 'chef') { hb(.5, .5, .5, '#ffffff', 0, hy + .22, 0); hb(.56, .1, .56, '#eeeeee', 0, hy - .04, 0); }
    if (h.t === 'cowboy') { hb(1, .05, 1, h.c, 0, hy - .05, 0); hb(.5, .3, .5, h.c, 0, hy + .12, 0); }
    if (h.t === 'top') { hb(.8, .04, .8, h.c, 0, hy - .06, 0); hb(.46, .55, .46, h.c, 0, hy + .24, 0); hb(.47, .08, .47, '#c0392b', 0, hy + .02, 0); }
    if (h.t === 'crown') { hb(.56, .16, .56, '#f2c14e', 0, hy, 0); for (const [x, z] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22], [0, .26]]) hb(.1, .18, .1, '#f2c14e', x, hy + .15, z); hb(.08, .08, .02, '#e53935', 0, hy, .29); }
    if (h.t === 'viking') { hb(.58, .22, .58, h.c, 0, hy, 0); for (const s of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(.08, .4, 6), gl('#f4ecd8')); horn.position.set(s * .36, hy + .12, 0); horn.rotation.z = -s * .9; g.add(horn); } }
    const f = L('face'), fy = 1.9;
    if (f.t === 'sun') { hb(.52, .1, .04, '#111111', 0, fy, .27); }
    if (f.t === 'round') { hb(.15, .12, .03, '#333', -.12, fy, .27); hb(.15, .12, .03, '#333', .12, fy, .27); }
    if (f.t === 'ski') { hb(.54, .16, .06, '#ff6a00', 0, fy, .27); hb(.44, .1, .07, '#8fd3ff', 0, fy, .28); }
    if (f.t === 'mono') { hb(.14, .14, .03, '#f2c14e', .12, fy, .27); }
    return c;
  };
  const AV = V(-51.2, 0, .6);
  function refreshAvatar() { if (avatar) scene.remove(avatar.g); avatar = Y.makeAvatar(M.eq); avatar.g.position.copy(AV); avatar.g.rotation.y = .45; avatar.g.visible = !Y.inGame; }
  Y.avatarTick = (dt, spin) => { if (!avatar) return; Y.idleAnim(avatar, dt); if (spin) avatar.g.rotation.y += dt * .5; avatar.armR.rotation.z = Math.sin(performance.now() * .002) * .05; };
  Y.rotAvatar = d => { if (avatar) avatar.g.rotation.y += d; };
  Y.avatarVis = v => { if (avatar) avatar.g.visible = v; };

  /* ---------- toasts / badges ---------- */
  Y.menuToast = (m, it) => { const t = $('#mtoast'); t.innerHTML = (it ? `<img src="${icon(it)}" alt="">` : '') + `<span>${m}</span>`; t.style.borderLeftColor = it ? RAR[it.rar].c : '#3ddc84'; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); clearTimeout(Y.menuToast.t); Y.menuToast.t = setTimeout(() => t.classList.remove('on'), 2600); };
  function refreshBadges() { const b = $('#lockerBadge'); if (b) { b.textContent = M.newItems; b.style.display = M.newItems ? 'grid' : 'none'; } if (Y.set.unlimited) { $$('.curC,.curG').forEach(e => { e.textContent = '∞'; e.dataset.v = ''; }); } else { $$('.curC').forEach(e => Y.countTo(e, M.coins)); $$('.curG').forEach(e => Y.countTo(e, M.gems)); } const pt = Math.floor(M.passXP / 1000); const pb = $('#passBadge'); if (pb) { const n = PASS.filter(p => p.tier <= pt && (!M.claimed['f' + p.tier] || (M.premium && p.prem && !M.claimed['p' + p.tier]))).length; pb.textContent = n; pb.style.display = n ? 'grid' : 'none'; } }
  Y.refreshBadges = refreshBadges;

  /* ---------- confirm modal ---------- */
  function confirmBuy(title, html, cost, cur, onOk) {
    const unl = !!Y.set.unlimited; const have = unl ? Infinity : cur === 'gems' ? M.gems : M.coins; const ok = have >= cost;
    $('#cfm').innerHTML = `<div class="cfm-box"><h3>${title}</h3>${html}<div class="cfm-cost"><span>Prix</span><b>${Y.cur(cur)} ${cost.toLocaleString('fr-CA')}</b></div><div class="cfm-cost"><span>Après l’achat</span><b class="${ok ? '' : 'neg'}">${Y.cur(cur)} ${unl ? '∞ (mode test)' : (have - cost).toLocaleString('fr-CA')}</b></div>${ok ? '' : '<p class="cfm-no">Il te manque ' + (cost - have).toLocaleString('fr-CA') + (cur === 'gems' ? ' éclats.' : ' pièces.') + '</p>'}<div class="cfm-b"><button class="btn sec" data-cf="no">Annuler</button><button class="btn" data-cf="ok" ${ok ? '' : 'disabled style="opacity:.45"'}>Confirmer l’achat</button></div></div>`;
    $('#cfm').classList.add('on'); Y.sfx('ui');
    $('#cfm').onclick = e => { const b = e.target.closest('[data-cf]'); if (!b && e.target.id !== 'cfm') return; $('#cfm').classList.remove('on'); if (b && b.dataset.cf === 'ok' && ok) { if (!unl) { if (cur === 'gems') M.gems -= cost; else M.coins -= cost; } save(); Y.sfx('coins'); onOk(); refreshBadges(); } else Y.sfx('click'); };
  }

  /* ---------- SHOP ---------- */
  const CRATES = [{ id: 'small', n: 'Colis standard', size: .85, cost: 400, cur: 'coins', odds: { commun: 62, rare: 26, epique: 9, legendaire: 2.5, mythique: .5 }, tape: '#d8b06a' },
    { id: 'med', n: 'Colis express', size: 1.15, cost: 900, cur: 'coins', odds: { commun: 40, rare: 34, epique: 17, legendaire: 7, mythique: 2 }, tape: '#3d8bfd' },
    { id: 'big', n: 'Colis premium', size: 1.5, cost: 150, cur: 'gems', odds: { commun: 0, rare: 38, epique: 36, legendaire: 19, mythique: 7 }, tape: '#ffb020' }];
  let shopTab = 'feat';
  const dayKey = () => { const d = new Date(); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
  let dailyC = null;
  function daily() {
    const dk = dayKey(); if (dailyC && dailyC.dk === dk) return dailyC;
    let sd = dk * 7919 % 2147483647; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const pool = ITEMS.filter(i => !i.def && !i.nobuy), used = new Set();
    const take = (f, n) => { const c = pool.filter(i => f(i) && !used.has(i.id)); const out = []; while (out.length < n && c.length) { const k = Math.floor(rnd() * c.length); out.push(c[k]); used.add(c[k].id); c.splice(k, 1); } return out; };
    const W = ['camo_p', 'camo', 'knife'], TR = ['paint', 'rims', 'decal', 'kit'];
    const hero = take(i => W.includes(i.slot) && (i.rar === 'mythique' || i.rar === 'legendaire') && (dk % 2 ? i.slot === 'knife' : true), 1)[0];
    const minis = [take(i => i.slot === 'knife' && RAR[i.rar].w >= 2, 1)[0], take(i => TR.includes(i.slot) && RAR[i.rar].w >= 3, 1)[0], take(i => W.includes(i.slot) && RAR[i.rar].w >= 2, 1)[0]].filter(Boolean);
    const weap = take(i => W.includes(i.slot), 4), gar = take(i => TR.includes(i.slot), 4), daily = take(i => true, 4);
    return (dailyC = { dk, hero, minis, weap, gar, daily, all: [hero, ...minis, ...weap, ...gar, ...daily] });
  }
  const featured = () => daily().all;
  const inShop = id => daily().all.some(i => i.id === id);
  function card(it, i) { const own = owned(it.id), rr = RAR[it.rar]; return `<button class="it sxi r-${it.rar} ${own ? 'own' : ''}" data-it="${it.id}" style="--r:${rr.c};--i:${i || 0}"><img src="${icon(it)}" alt=""><span class="rar">${rr.n}</span><span class="sxi-hov">${Y.IC.target} Inspecter</span><b>${it.name}</b><small>${KN2(it)}</small>${own ? '<i class="pr">Possédé</i>' : it.nobuy ? `<i class="pr lock">${it.how || 'À débloquer'}</i>` : `<i class="pr">${Y.IC.coin} ${it.price.toLocaleString('fr-CA')}</i>`}</button>`; }
  const price = it => owned(it.id) ? 'Possédé' : it.nobuy ? (it.how || 'À débloquer') : Y.IC.coin + ' ' + it.price.toLocaleString('fr-CA');
  function renderShop() {
    if (shopTab !== 'crates') shopTab = 'feat'; const tabs = [['feat', 'Boutique du jour'], ['crates', 'Colis mystère']];
    $('#shopTabs').innerHTML = tabs.map(([k, n]) => `<button class="sx-tab ${shopTab === k ? 'on' : ''}" data-st="${k}">${n}</button>`).join('');
    let h = '';
    if (shopTab === 'crates') h = `<div class="crates">${CRATES.map((c, i) => { const tc = c.id === 'big' ? '#ffb020' : c.id === 'med' ? '#3d8bfd' : '#ff8a1f'; return `<div class="crate" style="--c:${tc};--i:${i}"><div class="rays"></div><div class="cbox3d"><div class="cube" style="--s:${c.size};--t:${c.tape}"><i></i><i></i><i></i><i></i><i></i><i></i></div></div><h4>${c.n}</h4><div class="sub2">${c.id === 'big' ? 'Garantit au moins un Rare' : c.id === 'med' ? 'Meilleures chances d’Épique' : 'Le classique du livreur'}</div><div class="oddbar">${Object.entries(c.odds).filter(([, v]) => v > 0).map(([k, v]) => `<i style="width:${v}%;background:${RAR[k].c}"></i>`).join('')}</div><div class="odds">${Object.entries(c.odds).filter(([, v]) => v > 0).map(([k, v]) => `<span style="--r:${RAR[k].c}"><i></i>${RAR[k].n}<b>${String(v).replace('.', ',')} %</b></span>`).join('')}</div><button class="btn" data-crate="${c.id}">${Y.cur(c.cur)} ${c.cost.toLocaleString('fr-CA')}</button></div>`; }).join('')}</div><p class="note">Chances affichées pour chaque colis. Un objet déjà possédé est remboursé à moitié de son prix en pièces.</p>`;
    else { const D = daily(), top = D.hero, rr = RAR[top.rar];
      const feats = it => { const f = []; const L = it.look || {}; if (L.pat) f.push(['Motif', Y.COS.patName(L)]); f.push(['Effet', Y.COS.animLabel(it)]); if (Y.COS.KIND[it.slot]) { const n = (L.insp || []).filter(x => x.m !== 'show').length; f.push(['Inspection', n ? 'Unique · ' + n + ' mouvements' : 'Classique']); if (L.rel) f.push(['Rechargement', 'Animé · ' + L.rel.length + ' figure' + (L.rel.length > 1 ? 's' : '')]); if (L.snd) f.push(['Sons', RAR[it.rar].w >= 3 ? 'Pack sonore unique' : 'Sons personnalisés']); } return f; };
      const sect = (title, sub, list, cls) => `<section class="sx-sec"><div class="sx-h"><h3>${title}</h3><span>${sub}</span></div><div class="sx-grid ${cls || ''}">${list.map(card).join('')}</div></section>`;
      h = `<section class="sx-hero r-${top.rar}" style="--r:${rr.c}"><div class="sx-stage"><div class="sx-rays"></div><div class="sx-floor"></div><canvas id="sxCv"></canvas><img class="sx-fallback" src="${icon(top)}" alt=""></div>
          <div class="sx-info"><div class="sx-kick"><span class="sx-tag">VEDETTE DU JOUR</span><span class="sx-rar">${rr.n}</span></div><h2>${top.name}</h2><div class="sx-type">${KN2(top)}</div>
            <div class="sx-feats">${feats(top).map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
            <div class="sx-cta">${owned(top.id) ? `<button class="btn big sec" disabled>${Y.IC.check} Possédé</button>` : `<button class="btn big sx-buy" data-buy="${top.id}">${Y.IC.coin} ${top.price.toLocaleString('fr-CA')}</button>`}<button class="btn sec" data-it="${top.id}">${Y.IC.target} Inspecter</button></div></div></section>
        <section class="sx-sec"><div class="sx-h"><h3>Offres spéciales</h3><span>Sélection rare du jour</span></div><div class="sx-offers">${D.minis.map((it, i) => `<button class="sx-offer r-${it.rar}" data-it="${it.id}" style="--r:${RAR[it.rar].c};--i:${i}"><img src="${icon(it)}" alt=""><div class="so-t"><small>${RAR[it.rar].n} · ${KN2(it)}</small><b>${it.name}</b></div><i class="so-p">${owned(it.id) ? Y.IC.check + ' Possédé' : Y.IC.coin + ' ' + it.price.toLocaleString('fr-CA')}</i></button>`).join('')}</div></section>
        ${sect('Armes du jour', 'Skins de pistolet, de sniper et couteaux', D.weap, 'four')}${sect('Garage du jour', 'Peintures, jantes, kits et habillages', D.gar, 'four')}${sect('Aussi aujourd’hui', 'Un peu de tout', D.daily, 'four')}
        <p class="shopnote">La boutique change chaque jour à minuit. Les objets absents aujourd’hui peuvent sortir des colis mystère.</p>`; }
    $('#shopBody').innerHTML = `<button class="testchip ${Y.set.unlimited ? 'on' : ''}" id="unlTgl">Pièces illimitées (test) : <b>${Y.set.unlimited ? 'OUI' : 'NON'}</b></button>` + h; refreshBadges(); const cv = $('#sxCv'); if (cv && shopTab !== 'crates') { Y.liveStage(cv, daily().hero); cv.parentNode.classList.add('live'); } $$('.tleft').forEach(e => e.textContent = Y.resetLeft()); Y.fillIc && Y.fillIc();
  }
  Y.renderFeat = () => { const f = daily().hero; $('#featCard').innerHTML = `<div class="fcard" data-feat="${f.id}" style="--r:${RAR[f.rar].c}"><div class="rays"></div><span class="tag">BOUTIQUE DU JOUR</span><img src="${icon(f)}" alt=""><div class="rr">${RAR[f.rar].n}</div><h4>${f.name}</h4><div class="timer">Change dans <b class="tleft">${Y.resetLeft()}</b></div><div class="fp">${price(f)}</div></div>`; };
  document.addEventListener('click', e => { const f = e.target.closest('[data-feat]'); if (!f) return; Y.sfx('click'); shopTab = 'feat'; Y.showScreen('shop'); });
  document.addEventListener('click', e => { if (e.target.closest('#unlTgl')) { Y.set.unlimited = !Y.set.unlimited; Y.saveSet(); Y.sfx('click'); renderShop(); Y.menuToast(Y.set.unlimited ? 'Pièces illimitées activées' : 'Pièces illimitées désactivées'); } });
  $('#shopTabs').onclick = e => { const b = e.target.closest('[data-st]'); if (!b) return; shopTab = b.dataset.st; Y.sfx('click'); renderShop(); };
  $('#shopBody').onclick = e => {
    const bb = e.target.closest('[data-buy]'); if (bb) { const it = byId(bb.dataset.buy); confirmBuy('Acheter ' + it.name + ' ?', `<div class="cfm-it" style="--r:${RAR[it.rar].c}"><img src="${icon(it)}" alt=""><div><b>${it.name}</b><small>${RAR[it.rar].n} · ${KN2(it)}</small></div></div>`, it.price, 'coins', () => { grant(it.id, true); renderShop(); Y.celebrate(it); }); return; }
    const b = e.target.closest('[data-it]'); if (b) { Y.inspect(byId(b.dataset.it)); return; } if (false) { const it = null; if (owned(it.id)) { Y.menuToast('Déjà dans ton casier'); return; } if (it.nobuy) { Y.menuToast('À débloquer : ' + (it.how || 'défi')); return; } confirmBuy('Acheter ' + it.name + ' ?', `<div class="cfm-it" style="--r:${RAR[it.rar].c}"><img src="${icon(it)}" alt=""><div><b>${it.name}</b><small>${RAR[it.rar].n} · ${SLOTN[it.slot]}</small></div></div>`, it.price, 'coins', () => { grant(it.id, true); Y.menuToast('Ajouté au casier : ' + it.name, it); renderShop(); }); return; }
    const c = e.target.closest('[data-crate]'); if (c) { const cr = CRATES.find(x => x.id === c.dataset.crate); confirmBuy('Ouvrir un ' + cr.n + ' ?', `<p class="note" style="margin:0 0 10px">Le colis contient un objet au hasard selon les chances affichées.</p>`, cr.cost, cr.cur, () => openCrate(cr)); }
  };
  Y.renderShop = renderShop;

  /* ---------- CRATE OPENING (own 3D scene) ---------- */
  const cs = new THREE.Scene(); cs.background = new THREE.Color('#15101c'); const cc = new THREE.PerspectiveCamera(45, 1, .1, 100); cc.position.set(0, 2.2, 5.2); cc.lookAt(0, 1, 0);
  cs.add(new THREE.HemisphereLight('#ffffff', '#3a2a40', .8)); const ckey = new THREE.DirectionalLight('#fff1d8', .9); ckey.position.set(3, 6, 4); cs.add(ckey); const crim = new THREE.PointLight('#a259ff', 1.2, 12); crim.position.set(-3, 3, -2); cs.add(crim);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, .4, 32), new THREE.MeshPhongMaterial({ color: '#2b2234', shininess: 40 })); ped.position.y = .2; cs.add(ped);
  const pring = new THREE.Mesh(new THREE.TorusGeometry(1.62, .05, 8, 48), new THREE.MeshBasicMaterial({ color: '#ffd166' })); pring.rotation.x = Math.PI / 2; pring.position.y = .4; cs.add(pring);
  const crate = new THREE.Group(); cs.add(crate); const cardM = new THREE.MeshLambertMaterial({ color: '#c99a5e' }), tapeM = new THREE.MeshLambertMaterial({ color: '#d8b06a' });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, .8, 1), cardM); body.position.y = .4; crate.add(body);
  const flaps = []; for (const [x, z, ry] of [[0, -.25, 0], [0, .25, Math.PI]]) { const p = new THREE.Group(); p.position.set(x, .8, z * 2); p.rotation.y = ry; const f = new THREE.Mesh(new THREE.BoxGeometry(1, .03, .5), cardM); f.position.z = .25; p.add(f); crate.add(p); flaps.push(p); }
  const tapes = [0, 1].map(i => { const t = new THREE.Mesh(new THREE.BoxGeometry(.18, .035, .52), tapeM); t.position.set(0, .82, i ? .25 : -.25); crate.add(t); return t; });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(.4, .25), new THREE.MeshBasicMaterial({ map: Y.labelTex('YEET', '#ffffff', '#ff8a00', 96, 60, 'bold 32px sans-serif') })); label.position.set(.2, .45, .501); crate.add(label);
  const cknife = new THREE.Group(); { const bl = new THREE.Mesh(new THREE.BoxGeometry(.04, .14, .7), new THREE.MeshPhongMaterial({ color: '#e6edf2', shininess: 100, specular: 0xffffff, flatShading: true })); bl.position.z = -.35; cknife.add(bl); const hd = new THREE.Mesh(new THREE.BoxGeometry(.08, .14, .35), new THREE.MeshLambertMaterial({ color: '#3b2a1a' })); hd.position.z = .18; cknife.add(hd); } cs.add(cknife);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .9, 8, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff1c0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); beam.position.y = 4.5; cs.add(beam);
  const rayC = document.createElement('canvas'); rayC.width = rayC.height = 256; { const x = rayC.getContext('2d'); x.translate(128, 128); for (let i = 0; i < 18; i++) { x.rotate(Math.PI * 2 / 18); const g = x.createLinearGradient(0, 0, 0, -128); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(-14, -128); x.lineTo(14, -128); x.fill(); } }
  const rays = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(rayC), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffd166' })); rays.position.set(0, 1.4, -3); cs.add(rays);
  const confG = new THREE.PlaneGeometry(.09, .14), confs = [];
  function confetti(n, cols) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(confG, new THREE.MeshBasicMaterial({ color: pick(cols), side: THREE.DoubleSide })); m.position.set(R(-.3, .3), 1.2, R(-.3, .3)); cs.add(m); const a = R(0, 6.28), sp = R(1.5, 4.5); confs.push({ m, v: V(Math.cos(a) * sp, R(4, 8), Math.sin(a) * sp * .6), s: V(R(-9, 9), R(-9, 9), R(-9, 9)), t: 0 }); } }
  function sparks(p, n) { for (let i = 0; i < n; i++) { const b = new THREE.Mesh(bitG, new THREE.MeshBasicMaterial({ color: pick(['#fff6c8', '#ffd166', '#ffffff']) })); b.position.copy(p); cs.add(b); bits.push({ b, v: V(R(-3, 3), R(1, 4), R(-1, 2)), t: .8 }); } }
  const reveal = new THREE.Group(); cs.add(reveal);
  const bits = []; const bitG = new THREE.BoxGeometry(.06, .02, .06);
  let CR = null;
  function rollItem(cr) { let r = Math.random() * 100, rar = 'commun'; for (const [k, v] of Object.entries(cr.odds)) { if ((r -= v) < 0) { rar = k; break; } } const pool = ITEMS.filter(i => i.rar === rar && !i.def && !i.nobuy); return pool.length ? pick(pool) : pick(ITEMS.filter(i => !i.def)); }
  function openCrate(cr) {
    CR = { cr, t: 0, ph: 'shake', win: rollItem(cr) }; rays.material.opacity = 0; rays.material.color.set('#ffd166'); $('#crTitle').innerHTML = `<small>OUVERTURE</small>${cr.n}`; cc.position.set(0, 2.6, 6.5); crate.scale.setScalar(cr.size); tapeM.color.set(cr.tape); flaps.forEach(f => f.rotation.x = 0); tapes.forEach(t => { t.visible = true; t.rotation.set(0, 0, 0); t.position.x = 0; }); beam.material.opacity = 0; reveal.clear(); crate.visible = true; crate.position.set(0, .4, 0); crate.rotation.set(0, 0, 0);
    $('#crate').classList.add('on'); document.body.classList.add('crating'); $('#crSkip').style.display = ''; $('#crRoll').classList.remove('on'); $('#crRes').classList.remove('on'); Y.crateOn = true; Y.sfx('draw'); resizeCC();
  }
  function resizeCC() { cc.aspect = innerWidth / innerHeight; cc.updateProjectionMatrix(); }
  addEventListener('resize', resizeCC);
  function buildReveal(it) {
    reveal.clear(); const { obj } = showcase(it, true); obj.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(obj), sz = bb.getSize(V()), c = bb.getCenter(V());
    const k = (['hat', 'top', 'bottom', 'shoes', 'face'].includes(it.slot) ? 1.9 : 1.8) / Math.max(sz.x, sz.y, sz.z); obj.position.sub(c); const h = new THREE.Group(); h.add(obj); h.scale.setScalar(k); h.position.y = 1.15; reveal.add(h);
    reveal.scale.setScalar(.01); reveal.userData.s = 1; reveal.userData.w = obj.userData.w || null;
  }
  function startRoll() {
    const win = CR.win, N = 52, WIN = 45; const items = []; for (let i = 0; i < N; i++) items.push(i === WIN ? win : rollItem(CR.cr));
    const strip = $('#crStrip'); strip.innerHTML = items.map(it => `<div class="rc" style="--r:${RAR[it.rar].c}"><img src="${icon(it)}" alt=""><b>${it.name}</b><small>${RAR[it.rar].n}</small></div>`).join('');
    strip.style.transform = 'translateX(0)'; $('#crRoll').classList.add('on');
    const cw = 150, vw = $('#crWin').clientWidth, end = WIN * cw + cw / 2 - vw / 2 + R(-55, 55), dur = 5.2; let t0 = null, li = -1;
    CR.skipRoll = () => { t0 = -1e9; };
    const step = now => { if (t0 === null) t0 = now; const k = Math.min(1, (now - t0) / 1000 / dur), e = 1 - Math.pow(1 - k, 4); strip.style.transform = `translateX(${-end * e}px)`; const idx = Math.floor((end * e + vw / 2) / cw); if (idx !== li) { li = idx; Y.sfx('tick'); }
      if (k < 1) requestAnimationFrame(step); else { strip.children[WIN].classList.add('win'); CR.rollDone = true; setTimeout(() => { if (!CR) return; $('#crRoll').classList.remove('on'); CR.ph = 'reveal'; CR.t = 0; buildReveal(win); confetti(RAR[win.rar].w >= 3 ? 160 : 90, [RAR[win.rar].c, '#ffffff', RAR[win.rar].c]); $('#crTitle').innerHTML = ''; Y.sfx(RAR[win.rar].w >= 3 ? 'jackpot' : 'unlock'); if (RAR[win.rar].w >= 3) setTimeout(() => Y.sfx('fanfare'), 250); beam.material.color.set(RAR[win.rar].c); rays.material.color.set(RAR[win.rar].c); const fl2 = $('#crFlash'); fl2.style.setProperty('--rc', RAR[win.rar].c); fl2.classList.remove('go'); void fl2.offsetWidth; fl2.classList.add('go'); }, 700); } };
    requestAnimationFrame(step);
  }
  function showResult() {
    const it = CR.win, dup = owned(it.id); let msg = '';
    if (dup) { const ref = Math.round((it.price || 600) / 2); M.coins += ref; msg = `Déjà possédé · remboursé ${Y.IC.coin} ${ref}`; save(); } else grant(it.id, true);
    $('#crRes').style.setProperty('--rc', RAR[it.rar].c); $('#crRes').innerHTML = `<div class="rar" style="color:${RAR[it.rar].c}">${RAR[it.rar].n.toUpperCase()}</div><h2>${[...it.name].map((ch, k) => `<span style="--k:${k}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('')}</h2><p>${SLOTN[it.slot]}${msg ? ' · ' + msg : ''}</p><div class="cfm-b"><button class="btn sec" data-cr="skip">Passer</button>${dup ? '' : '<button class="btn" data-cr="eq">Équiper</button>'}</div>`;
    $('#crRes').classList.add('on'); $('#crSkip').style.display = 'none'; refreshBadges();
  }
  $('#crRes').onclick = e => { const b = e.target.closest('[data-cr]'); if (!b) return; Y.sfx('click'); const w = CR.win; if (b.dataset.cr === 'eq') { M.eq[w.slot] = w.id; M.newItems = Math.max(0, M.newItems - 1); save(); Y.applyLook(); Y.menuToast('Équipé : ' + w.name, w); } else Y.menuToast('Nouvel objet dans ton casier', w); closeCrate(); };
  $('#crSkip').onclick = () => { if (!CR) return; Y.sfx('click'); if (CR.ph === 'shake' || CR.ph === 'spin' || CR.ph === 'cut') { CR.ph = 'cut'; CR.t = 5; } else if (CR.rolled && !CR.rollDone && CR.skipRoll) CR.skipRoll(); };
  function closeCrate() { $('#crate').classList.remove('on'); document.body.classList.remove('crating'); Y.crateOn = false; CR = null; refreshBadges(); Y.renderShop(); }
  Y.crateRender = (dt) => {
    if (!CR) return; CR.t += dt; const t = CR.t;
    { const rw = reveal.userData.w; if (rw && CR.ph === 'reveal') { const t2 = performance.now() / 1000; if (rw.userData.skin) rw.userData.skin.update(t2); Y.COS.applyFx(rw, { ex: 0, al: 1, gl: 0, fs: -1, bf: 0, sp: .6 }, t2, rw.userData.item.rar === 'mythique'); } }
    pring.rotation.z += dt * .4; if (CR.ph !== 'reveal') crate.position.y = .4 + Math.sin(performance.now() * .002) * .04;
    cc.position.lerp(V(0, CR.ph === 'reveal' ? 2 : 2.2, CR.ph === 'reveal' ? 4.6 : 5.2), Math.min(1, dt * 1.5)); cc.lookAt(0, 1, 0);
    rays.rotation.z += dt * .25; rays.lookAt(cc.position);
    for (let i = confs.length - 1; i >= 0; i--) { const c = confs[i]; c.t += dt; c.v.y -= 7 * dt; c.v.multiplyScalar(.99); c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.s.x * dt; c.m.rotation.y += c.s.y * dt; if (c.t > 3) { cs.remove(c.m); confs.splice(i, 1); } }
    if (CR.ph === 'shake') { const k = Math.min(1, t / 1.1), a = k * k * .09; crate.rotation.z = Math.sin(t * 60) * a; crate.rotation.x = Math.cos(t * 47) * a; crate.position.x = Math.sin(t * 53) * a * .6; if (Math.floor(t * (6 + k * 18)) !== CR.tk) { CR.tk = Math.floor(t * (6 + k * 18)); Y.sfx('tick'); } if (k >= 1) { CR.ph = 'spin'; CR.t = 0; crate.rotation.set(0, 0, 0); crate.position.x = 0; Y.sfx('draw'); } }
    else if (CR.ph === 'spin') { crate.rotation.y += dt * .6; const a = t * 9; cknife.position.set(Math.cos(a) * 1.6, 1.6 + Math.sin(t * 3) * .2, Math.sin(a) * 1.6); cknife.rotation.set(0, -a, t * 12); if (Math.floor(t * 8) !== CR.tk) { CR.tk = Math.floor(t * 8); Y.sfx('knife'); } if (t > 1.6) { CR.ph = 'cut'; CR.t = 0; crate.rotation.y = 0; Y.sfx('draw'); } }
    else if (CR.ph === 'cut') { const k = Math.min(1, t / .9), s = CR.cr.size; cknife.rotation.set(-.3, 0, Math.PI / 2); cknife.position.set(0, .85 * s + .45 + .1, (-.6 + k * 1.2) * s); if (Math.random() < dt * 30) sparks(cknife.position.clone().setY(.85 * s + .42), 2); if (Math.random() < dt * 40) { const b = new THREE.Mesh(bitG, Math.random() < .5 ? cardM : tapeM); b.position.copy(cknife.position).setY(.85 * s + .4); cs.add(b); bits.push({ b, v: V(R(-1.5, 1.5), R(1, 3), R(-1, 1)), t: 0 }); } if (Math.floor(k * 10) !== CR.tk) { CR.tk = Math.floor(k * 10); Y.sfx('tick'); }
      if (k >= 1) { CR.ph = 'open'; CR.t = 0; Y.sfx('door'); cknife.position.set(0, -5, 0); const rc = '#ffe7b0'; confetti(60, ['#ffffff', '#ffd166', '#c99a5e']); rays.material.color.set(rc); beam.material.color.set(rc); Y.sfx('good'); } }
    else if (CR.ph === 'open') { const k = Math.min(1, t / .7), e = 1 - Math.pow(1 - k, 3); tapes[0].rotation.x = -e * 1.6; tapes[1].rotation.x = e * 1.6; flaps[0].rotation.x = -e * 2.6; flaps[1].rotation.x = -e * 2.6; beam.material.opacity = 0; rays.material.opacity = 0; crate.scale.setScalar(CR.cr.size * (1 + Math.sin(Math.min(1, t / .25) * Math.PI) * .12)); if (k >= 1 && !CR.rolled) { CR.rolled = true; startRoll(); } }
    else if (CR.ph === 'reveal') { const k = Math.min(1, t / .6), ks = Math.min(1, t / .35); crate.scale.setScalar(Math.max(.001, CR.cr.size * (1 - ks))); crate.position.y = .4 - ks * .6; if (ks >= 1) crate.visible = false; const tgt = reveal.userData.s || 1; reveal.scale.setScalar(.01 + (k < 1 ? (1 - Math.pow(1 - k, 3)) * tgt * 1.1 - Math.sin(k * Math.PI) * .1 : tgt)); reveal.rotation.y += dt * 1.2; reveal.position.y = .5 + Math.sin(performance.now() * .002) * .08; beam.material.opacity = .35 + Math.sin(t * 6) * .1; rays.material.opacity = .6 + Math.sin(t * 3) * .1; if (t > .7 && !CR.shown) { CR.shown = true; showResult(); } }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; b.v.y -= 9 * dt; b.b.position.addScaledVector(b.v, dt); b.b.rotation.x += dt * 8; if (b.t > 1.5) { cs.remove(b.b); bits.splice(i, 1); } }
    Y.renderer.clear(); Y.renderer.render(cs, cc);
  };

  /* ---------- BATTLE PASS + CHALLENGES ---------- */
  const PASS = []; const premRew = { 1: 'pass_cap', 3: 'camo_neon', 8: 'p_aurora', 12: 'r_flame', 18: 'pilot', 25: 'k_glacier', 30: 'camo_galaxy' };
  for (let i = 1; i <= 30; i++) PASS.push({ tier: i, free: i % 5 === 0 ? { gems: 60 } : i % 3 === 0 ? { item: pick(['cap_org', 'beanie_blue', 'boots', 'round', 'p_red', 'r_black', 'k_beacon', 'd_logo', 'top_org', 'bot_khaki']) } : { coins: 150 + i * 10 }, prem: premRew[i] ? { item: premRew[i] } : i % 2 ? { coins: 250 + i * 15 } : { gems: 40 } });
  PASS.forEach(p => { if (p.free.item) { const pool = ['cap_org', 'beanie_blue', 'boots', 'round', 'p_red', 'r_black', 'k_beacon', 'd_logo', 'top_org', 'bot_khaki']; p.free.item = pool[(p.tier * 7) % pool.length]; } });
  const CHAL = [{ id: 'deliv10', n: 'Livre 10 colis', k: 'deliv', v: 10, rew: { gems: 200 } }, { id: 'heads25', n: 'Fais 25 headshots', k: 'heads', v: 25, rew: { item: 'camo_tiger' } }, { id: 'heads150', n: 'Fais 150 headshots', k: 'heads', v: 150, rew: { item: 'camo_gold' } },
    { id: 'casino', n: 'Gagne 1 000 $ net au casino', k: 'casinoWin', v: 1000, rew: { item: 'cowboy' } }, { id: 'hard', n: 'Termine une tournée Difficile', k: 'hardDone', v: 1, rew: { item: 'd_flames' } }, { id: 'kills50', n: 'Mets 50 voleurs K.O.', k: 'kills', v: 50, rew: { gems: 300 } }, { id: 'crown', n: 'Décroche le jackpot royal', k: 'crownN', v: 1, rew: { item: 'crown' } }];
  const rewTxt = r => !r ? '' : r.item ? byId(r.item).name : r.gems ? r.gems + ' éclats' : r.coins + ' pièces';
  const rewRar = r => r.item ? byId(r.item).rar : r.gems ? 'epique' : 'rare';
  const rewIcon = (r, big) => r.item ? `<img src="${icon(byId(r.item))}" alt="">` : `<div class="cbig ${big ? 'xl' : ''}">${r.gems ? Y.IC.gem : Y.IC.coin}<b>${r.gems || r.coins}</b></div>`;
  function give(r) { if (r.item) grant(r.item, true); if (r.gems) M.gems += r.gems; if (r.coins) M.coins += r.coins; save(); Y.sfx('unlock'); }
  const SEASON_END = new Date(2027, 1, 15);
  let psTab = 'pass', psSel = null, psPage = null;
  function claimable() { const tier = Math.floor(M.passXP / 1000); return PASS.flatMap(p => p.tier <= tier ? [['f' + p.tier, p.free], ...(M.premium ? [['p' + p.tier, p.prem]] : [])] : []).filter(([k]) => !M.claimed[k]); }
  function renderPass() {
    $('#psEnds').textContent = 'LIVRAISONS EXPLOSIVES · ' + Math.max(0, Math.ceil((SEASON_END - new Date()) / 864e5)) + ' JOURS RESTANTS';
    $$('[data-pt]').forEach(b => b.classList.toggle('on', b.dataset.pt === psTab));
    const cb = $('#chalBadge'); const nC = CHAL.filter(c => !M.chal[c.id] && (c.k === 'crownN' ? (M.crown ? 1 : 0) : (M.st[c.k] || 0)) >= c.v).length; cb.textContent = nC; cb.style.display = nC ? 'grid' : 'none';
    if (psTab === 'chal') return renderChal();
    const tier = Math.min(30, Math.floor(M.passXP / 1000)), into = M.passXP % 1000, cl = claimable();
    if (!psSel) psSel = 'p' + Math.min(30, tier + 1);
    const selTier = +psSel.slice(1), selP = PASS[selTier - 1], selR = psSel[0] === 'p' ? selP.prem : selP.free, selRar = rewRar(selR), selIt = selR.item ? byId(selR.item) : null;
    const selState = M.claimed[psSel] ? 'got' : tier >= selTier && (psSel[0] === 'f' || M.premium) ? 'can' : 'lock';
    const premCount = PASS.filter(p => p.prem.item).length;
    if (psPage == null) psPage = Math.min(2, Math.floor(Math.max(0, tier) / 10));
    const pr = PASS.filter(p => p.prem.item), gotP = pr.filter(p => M.claimed['p' + p.tier]).length;
    const stOf = k => { const tn = +k.slice(1); return M.claimed[k] ? 'got' : tier >= tn && (k[0] === 'f' || M.premium) ? 'can' : 'lock'; };
    const cellH = (k, r, big) => { const st = stOf(k), rr = rewRar(r); return `<button class="xc ${big ? 'big' : 'sm'} ${st} ${psSel === k ? 'sel' : ''} r-${rr}" data-pc="${k}" style="--r:${RAR[rr].c}"><div class="xc-i">${rewIcon(r)}</div><div class="xc-t"><b>${rewTxt(r)}</b>${big ? `<small>${RAR[rr].n}</small>` : ''}</div>${st === 'got' ? `<em class="xc-s ok">${Y.IC.check}</em>` : st === 'lock' ? `<em class="xc-s lk">${Y.IC.lock}</em>` : '<em class="xc-s new">!</em>'}</button>`; };
    const page = PASS.slice(psPage * 10, psPage * 10 + 10);
    $('#psBody').innerHTML = `
      <div class="xp-strip anim-in"><div class="xs-lv"><small>PALIER</small><b>${tier}</b></div>
        <div class="xs-bar"><div class="xs-row"><b>${tier >= 30 ? 'Passe terminé' : 'Palier ' + (tier + 1)}</b><span>${tier >= 30 ? '' : into + ' / 1 000 XP'}</span></div><div class="xs-track"><i style="width:${tier >= 30 ? 100 : into / 10}%"></i></div><small>XP gagnée en livrant des colis et en éliminant des voleurs</small></div>
        <button class="btn ${cl.length ? '' : 'sec'}" data-psall ${cl.length ? '' : 'disabled'}>Tout réclamer${cl.length ? ' (' + cl.length + ')' : ''}</button>
        ${M.premium ? `<div class="xs-prem on"><div class="pm-sheen"></div><span class="xs-crown">${Y.IC.crown}</span><div><small>PREMIUM ACTIF</small><b>${gotP} / ${pr.length} exclusifs</b></div></div>` : `<div class="xs-prem"><div class="pm-sheen"></div><span class="xs-crown">${Y.IC.crown}</span><div><small>PASSE PREMIUM</small><b>${premCount} objets exclusifs</b></div><button class="btn" id="buyPrem">${Y.IC.gem} 950</button></div>`}</div>
      <div class="xp-main">
        <div class="xp-show r-${selRar}" style="--r:${RAR[selRar].c}"><div class="xp-rays"></div>
          <div class="xp-stage">${selIt ? '<canvas id="pxCv"></canvas>' : ''}<div class="xp-fall">${rewIcon(selR, true)}</div><div class="xp-floor"></div></div>
          <div class="xp-info"><div class="xp-tags"><span class="xp-trk ${psSel[0] === 'p' ? 'prem' : ''}">${psSel[0] === 'p' ? 'PREMIUM' : 'GRATUIT'}</span><span class="xp-tier">PALIER ${selTier}</span><span class="xp-rar">${RAR[selRar].n}</span></div>
            <h2>${rewTxt(selR)}</h2><p>${selIt ? KN2(selIt) : selR.gems ? 'Monnaie premium' : 'Monnaie du jeu'}</p>
            <div class="xp-btns"><button class="btn big ${selState === 'can' ? '' : 'sec'}" data-psclaim="${psSel}" ${selState === 'can' ? '' : 'disabled'}>${selState === 'got' ? Y.IC.check + ' Réclamé' : selState === 'can' ? 'Réclamer' : Y.IC.lock + (tier < selTier ? ' Palier ' + selTier + ' requis' : ' Premium requis')}</button>${selIt ? `<button class="btn sec" data-pinsp="${selIt.id}">${Y.IC.target} Inspecter</button>` : ''}</div></div></div>
        <div class="xp-pages">
          <div class="xp-ph"><h3>Paliers ${psPage * 10 + 1}–${psPage * 10 + 10}</h3><div class="xp-dots">${[0, 1, 2].map(i => `<button class="${i === psPage ? 'on' : ''}" data-pg="${i}">${i * 10 + 1}–${i * 10 + 10}</button>`).join('')}</div><div class="xp-arrows"><button data-pg="${Math.max(0, psPage - 1)}" ${psPage ? '' : 'disabled'}>‹</button><button data-pg="${Math.min(2, psPage + 1)}" ${psPage < 2 ? '' : 'disabled'}>›</button></div></div>
          <div class="xp-grid">${page.map((p, i) => `<div class="xt ${tier >= p.tier ? 'un' : ''} ${p.tier === tier + 1 ? 'next' : ''}" style="--i:${i}"><div class="xt-n"><span>${p.tier}</span>${p.tier === tier + 1 ? `<i style="width:${into / 10}%"></i>` : ''}</div>${cellH('p' + p.tier, p.prem, true)}${cellH('f' + p.tier, p.free, false)}</div>`).join('')}</div>
          <div class="xp-legend"><span><i class="prem"></i>Premium</span><span><i></i>Gratuit</span><span><i class="can"></i>À réclamer</span></div>
        </div>
      </div>`;
    const pcv = $('#pxCv'); if (pcv && selIt) { Y.liveStage(pcv, selIt); pcv.closest('.xp-stage').classList.add('live'); }
    const bp = $('#buyPrem'); if (bp) bp.onclick = () => confirmBuy('Débloquer le passe premium ?', '<p class="note" style="margin:0 0 10px">Débloque toutes les récompenses premium de la saison, dont le camion exclusif Glacier.</p>', 950, 'gems', () => { M.premium = true; save(); renderPass(); Y.celebratePass(); });
    Y.fillIc(); refreshBadges();
  }
  function renderChal() {
    const ic = { deliv: 'box', heads: 'target', casinoWin: 'dice', hardDone: 'skull', kills: 'skull', crownN: 'crown' };
    $('#psBody').innerHTML = `<div class="chgrid">${CHAL.map((c, i) => { const cur = c.k === 'crownN' ? (M.crown ? 1 : 0) : (M.st[c.k] || 0), done = cur >= c.v, got = M.chal[c.id], rr = rewRar(c.rew);
      return `<div class="chc ${got ? 'got' : done ? 'done' : ''} anim-up" style="--i:${i};--r:${RAR[rr].c}"><div class="chi">${Y.IC[ic[c.k]] || Y.IC.star}</div><div class="chb"><small>DÉFI DE SAISON</small><b>${c.n}</b><div class="chbar"><i style="width:${Math.min(100, cur / c.v * 100)}%"></i></div><span>${Math.min(cur, c.v).toLocaleString('fr-CA')} / ${c.v.toLocaleString('fr-CA')}</span></div>
        <div class="chr2"><div class="chri">${rewIcon(c.rew)}</div><small>${rewTxt(c.rew)}</small><button class="btn ${done && !got ? '' : 'sec'}" data-ch="${c.id}" ${done && !got ? '' : 'disabled'}>${got ? Y.IC.check + ' Réclamé' : done ? 'Réclamer' : 'En cours'}</button></div></div>`; }).join('')}</div>`;
  }
  $('#psBody').addEventListener('click', e => {
    const pc = e.target.closest('[data-pc]'); if (pc) { psSel = pc.dataset.pc; Y.sfx('click'); renderPass(); return; }
    const pg = e.target.closest('[data-pg]'); if (pg) { psPage = +pg.dataset.pg; Y.sfx('click'); renderPass(); return; }
    const pi = e.target.closest('[data-pinsp]'); if (pi) { Y.inspect(byId(pi.dataset.pinsp)); return; }
    const ar = e.target.closest('[data-arr]'); if (ar) { $('#psTrack').scrollBy({ left: +ar.dataset.arr * 480, behavior: 'smooth' }); return; }
    const one = e.target.closest('[data-psclaim]'); if (one) { claim(one.dataset.psclaim); return; }
    if (e.target.closest('[data-psall]')) { const list = claimable(); list.forEach(([k]) => claim(k, true)); if (list.length) { Y.sfx('jackpot'); Y.menuToast(list.length + ' récompenses obtenues'); } renderPass(); return; }
    const ch = e.target.closest('[data-ch]'); if (ch) { const c = CHAL.find(x => x.id === ch.dataset.ch); M.chal[c.id] = 1; give(c.rew); Y.menuToast('Défi réussi : ' + rewTxt(c.rew), c.rew.item ? byId(c.rew.item) : null); renderPass(); }
  });
  $('#psBody').addEventListener('wheel', e => { const tr = e.target.closest('#psTrack'); if (tr && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { tr.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  $$('[data-pt]').forEach(b => b.onclick = () => { psTab = b.dataset.pt; Y.sfx('click'); renderPass(); });
  function claim(k, silent) { const tierN = +k.slice(1), p = PASS[tierN - 1], tier = Math.floor(M.passXP / 1000); if (tier < tierN || M.claimed[k] || (k[0] === 'p' && !M.premium)) return; M.claimed[k] = 1; const rw = k[0] === 'p' ? p.prem : p.free; give(rw); if (!silent) { Y.menuToast('Récompense obtenue : ' + rewTxt(rw), rw.item ? byId(rw.item) : null); renderPass(); } }
  Y.renderPass = renderPass;

  /* ---------- LOCKER + GARAGE (in-world previews) ---------- */
  let lockTab = 'hat', garTab = 'paint';
  function renderSlotGrid(sel, slots, tab, setTab) {
    $(sel + 'Tabs').innerHTML = slots.map(s => { const n = ITEMS.filter(i => i.slot === s && owned(i.id)).length; return `<button class="tab ${tab === s ? 'on' : ''}" data-tb="${s}">${SLOTN[s]}<em>${n}</em></button>`; }).join('');
    const all = ITEMS.filter(i => i.slot === tab), list = all.filter(i => owned(i.id)).sort((a, b) => (M.eq[b.slot] === b.id) - (M.eq[a.slot] === a.id) || RAR[b.rar].w - RAR[a.rar].w);
    $(sel + 'Grid').innerHTML = `<div class="lkhead"><b>${list.length}</b> / ${all.length} ${SLOTN[tab].toLowerCase()}${all.length > 1 ? 's' : ''} possédés<small>Obtiens-en d’autres dans la boutique du jour et les colis mystère.</small></div>` + list.map((it, i) => { const eq = M.eq[it.slot] === it.id, rr = RAR[it.rar]; return `<button class="it r-${it.rar} own ${eq ? 'eq' : ''}" data-eq="${it.id}" style="--r:${rr.c};--i:${Math.min(i, 20)}"><img loading="lazy" data-src="${it.id}" alt=""><span class="rar">${rr.n}</span><b>${it.name}</b><i class="pr">${eq ? Y.IC.check + ' Équipé' : 'Équiper'}</i><span class="eye" data-insp="${it.id}" title="Inspecter">${Y.IC.target}</span></button>`; }).join('');
    lazyIcons($(sel + 'Grid'));
  }
  let lio = null;
  function lazyIcons(root) { if (!lio) lio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const im = e.target; lio.unobserve(im); const it = byId(im.dataset.src); setTimeout(() => { im.src = icon(it); }, 0); } }), { rootMargin: '200px' }); root.querySelectorAll('img[data-src]').forEach(im => lio.observe(im)); }
  function renderLocker() { renderSlotGrid('#lock', ['hat', 'top', 'bottom', 'shoes', 'face', 'knife', 'camo_p', 'camo'], lockTab); if (M.newItems) { M.newItems = 0; save(); refreshBadges(); } }
  function renderGarage() { renderSlotGrid('#gar', ['paint', 'rims', 'kit', 'decal'], garTab); }
  function onGrid(e, rer) { const t = e.target.closest('[data-tb]'); if (t) { if (rer === renderLocker) lockTab = t.dataset.tb; else garTab = t.dataset.tb; Y.sfx('click'); rer(); return; }
    const ins = e.target.closest('[data-insp]'); if (ins) { Y.inspect(byId(ins.dataset.insp)); return; }
    const b = e.target.closest('[data-eq]'); if (!b) return; const it = byId(b.dataset.eq);
    if (owned(it.id)) { M.eq[it.slot] = it.id; save(); Y.applyLook(); Y.sfx('chip'); rer(); return; }
    if (it.nobuy) { Y.menuToast('À débloquer : ' + (it.how || 'défi')); return; }
    confirmBuy('Acheter ' + it.name + ' ?', `<div class="cfm-it" style="--r:${RAR[it.rar].c}"><img src="${icon(it)}" alt=""><div><b>${it.name}</b><small>${RAR[it.rar].n} · ${SLOTN[it.slot]}</small></div></div>`, it.price, 'coins', () => { grant(it.id, true); M.eq[it.slot] = it.id; M.newItems = Math.max(0, M.newItems - 1); save(); Y.applyLook(); rer(); }); }
  $('#lockGrid').onclick = e => onGrid(e, renderLocker); $('#lockTabs').onclick = e => onGrid(e, renderLocker);
  $('#garGrid').onclick = e => onGrid(e, renderGarage); $('#garTabs').onclick = e => onGrid(e, renderGarage);
  Y.renderLocker = renderLocker; Y.renderGarage = renderGarage;
  /* drag to rotate previews */
  let drag = null; addEventListener('mousedown', e => { if (!Y.inGame && (Y.menuView === 'locker' || Y.menuView === 'garage') && e.target.tagName === 'CANVAS') drag = e.clientX; });
  addEventListener('mousemove', e => { if (drag != null) { const d = (e.clientX - drag) * .01; drag = e.clientX; if (Y.menuView === 'locker') Y.rotAvatar(d); else Y.garageAng = (Y.garageAng || 0) - d; } });
  addEventListener('mouseup', () => { drag = null; });

  /* ---------- run rewards hook ---------- */
  Y.onRunEnd = (s, opts, xp) => { M.passXP += xp * 4 + s.deliv * 120; if (opts && opts.quests >= 15 && !s.failed && s.deliv >= opts.quests) M.st.hardDone = (M.st.hardDone || 0) + 1; M.st.kills = M.st.kills || 0; save(); refreshBadges(); };
  /* ---------- INSPECTOR (full-screen 3D, drag to rotate, wheel to zoom, plays the unique inspect) ---------- */
  const IVR = (() => { try { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setClearColor(0x000000, 0); return r; } catch (e) { return null; } })();
  const ivS = new THREE.Scene(), ivC = new THREE.PerspectiveCamera(30, 1, .01, 200);
  ivS.add(new THREE.HemisphereLight('#ffffff', '#3a2e48', .75)); const ivKey = new THREE.DirectionalLight('#fff3e0', 1.1); ivKey.position.set(3, 5, 6); ivS.add(ivKey);
  const ivRim = new THREE.DirectionalLight('#ffffff', 1.1); ivRim.position.set(-5, 2, -4); ivS.add(ivRim); const ivFill = new THREE.DirectionalLight('#9fd3ff', .35); ivFill.position.set(-4, -2, 5); ivS.add(ivFill);
  const ivGlow = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.45, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); })();
  ivGlow.rotation.x = -Math.PI / 2; ivGlow.position.y = -1.15; ivS.add(ivGlow);
  const ivRing = new THREE.Mesh(new THREE.TorusGeometry(1.25, .012, 6, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .6 })); ivRing.rotation.x = Math.PI / 2; ivRing.position.y = -1.14; ivS.add(ivRing);
  let IV = null;
  const SEQN = { commun: [{ m: 'show', d: 1 }], rare: [{ m: 'spinY', d: 1, n: 1, h: 1 }], epique: [{ m: 'spinY', d: 1, n: 1, h: 1 }, { m: 'wobble', d: 1, n: 1, h: 1 }], legendaire: [{ m: 'pop', d: 1, n: 1, h: 1 }, { m: 'spinY', d: -1, n: 2, h: 1 }], mythique: [{ m: 'pop', d: 1, n: 1, h: 1.1 }, { m: 'spinY', d: 1, n: 2, h: 1 }, { m: 'levitate', d: -1, n: 1, h: 1 }] };
  const KN = it => it.slot === 'knife' ? Y.COS.KSTY[(it.look || {}).style || 'classique'].n : SLOTN[it.slot];
  function ivInfo() {
    const it = IV.it, rr = RAR[it.rar], own = owned(it.id), eq = M.eq[it.slot] === it.id, shop = inShop(it.id) && !it.nobuy;
    const weap = !!Y.COS.KIND[it.slot], seq = (it.look && it.look.insp) || [], moves = Y.COS.descInspect(seq).filter(n => n !== 'Présentation');
    const props = [];
    if (it.look && it.look.pat) props.push(['Motif', Y.COS.patName(it.look)]);
    if (it.slot === 'rims' && it.look.st) props.push(['Design', ({ droit: 'Rayons doubles', twist: 'Torsadées', disque: 'Disque ajouré', etoile: 'Étoile', maille: 'Maille', lame: 'Lames' })[it.look.st] + ' · ' + it.look.sp + ' branches']);
    if (it.slot === 'paint' && it.look.fin) props.push(['Fini', ({ mat: 'Mat', brillant: 'Brillant', metal: 'Métallisé', nacre: 'Nacré', chrome: 'Chromé' })[it.look.fin] || 'Brillant']);
    props.push(['Effet', Y.COS.animLabel(it)]);
    if (weap) props.push(['Inspection', moves.length ? `Unique · ${moves.length} mouvement${moves.length > 1 ? 's' : ''}` : 'Classique']);
    const act = own ? (eq ? `<button class="btn big sec" disabled>${Y.IC.check} Équipé</button>` : `<button class="btn big" data-iv="eq">Équiper</button>`) : shop ? `<button class="btn big" data-iv="buy">${Y.IC.coin} ${it.price.toLocaleString('fr-CA')}</button>` : `<button class="btn big sec" disabled>${Y.IC.lock} ${it.nobuy ? (it.how || 'Exclusif') : 'Hors boutique aujourd’hui'}</button>`;
    $('#ivInfo').style.setProperty('--r', rr.c);
    $('#ivInfo').innerHTML = `<div class="iv-rar"><i></i>${rr.n}</div><h2>${it.name}</h2><div class="iv-type">${KN(it)}</div>
      <div class="iv-props">${props.map(p => `<div><small>${p[0]}</small><b>${p[1]}</b></div>`).join('')}</div>
      ${moves.length ? `<div class="iv-moves"><small>Chorégraphie d’inspection</small>${moves.map((m, i) => `<span style="--i:${i}">${i + 1}. ${m}</span>`).join('')}</div>` : ''}
      <div class="iv-btns"><button class="btn sec" data-iv="play"><svg viewBox="0 0 24 24" class="ic"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg> ${weap ? 'Inspecter' : 'Présenter'}</button>${act}</div>
      <p class="iv-note">${own ? 'Dans ton casier.' : shop ? 'En boutique aujourd’hui seulement.' : it.nobuy ? 'Récompense exclusive.' : 'Pas en boutique aujourd’hui : peut sortir d’un colis mystère.'}</p>`;
  }
  Y.inspect = it => {
    if (!it || !IVR) return; Y.sfx('ui');
    const el = $('#insp'); el.style.setProperty('--r', RAR[it.rar].c); el.className = 'on r-' + it.rar;
    $('#ivStage').appendChild(IVR.domElement);
    const holder = new THREE.Group(); ivS.add(holder); const inner = new THREE.Group(); holder.add(inner);
    let obj, q0 = new THREE.Quaternion(), weap = !!Y.COS.KIND[it.slot], w = null, extra = null;
    if (weap) { w = Y.COS.buildWeapon(it); const k = Y.COS.KIND[it.slot]; q0.setFromEuler(new THREE.Euler(0, Math.PI / 2, k === 'knife' ? .35 : .1)); obj = w; }
    else { const sc = showcase(it, true); obj = new THREE.Group(); obj.add(sc.obj); sc.obj.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(sc.obj); obj.userData.center = bb.getCenter(V()); obj.userData.U = Math.max(...bb.getSize(V()).toArray()); extra = sc.obj; }
    inner.add(obj); const U = obj.userData.U, c = obj.userData.center; inner.scale.setScalar((weap ? 2.0 : 2.1) / U);
    IV = { it, holder, inner, obj, w, extra, q0, U, c, yaw: weap ? 0 : -.6, pitch: .12, zoom: 1, play: false, tt: 0, ei: 0, auto: true, drag: null, tl: Y.COS.timeline(weap ? ((it.look && it.look.insp) || [{ m: 'show', d: 1 }]) : SEQN[it.rar]) };
    ivRim.color.set(RAR[it.rar].c); ivRing.material.color.set(RAR[it.rar].c); ivGlow.material.color.set(RAR[it.rar].c);
    ivInfo(); if (weap) setTimeout(() => { if (IV && IV.it === it) ivPlay(); }, 650);
    if (!ivLoop.on) { ivLoop.on = true; ivLoop.last = performance.now(); requestAnimationFrame(ivLoop); }
  };
  function ivPlay() { if (!IV) return; IV.play = true; IV.tt = 0; IV.ei = 0; if (IV.it.rar === 'mythique') Y.sfx('shimmer'); }
  function ivClose() { if (!IV) return; ivS.remove(IV.holder); IV = null; $('#insp').className = ''; Y.sfx('click'); }
  Y.closeInspect = ivClose;
  const Z = { ex: 0, al: 1, gl: 0, fs: -1, bf: 0, sp: 0, px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, sc: 1 };
  function ivLoop(now) {
    if (!IV) { ivLoop.on = false; return; } requestAnimationFrame(ivLoop);
    const dt = Math.min(.05, (now - ivLoop.last) / 1000); ivLoop.last = now; const t = now / 1000;
    const st = $('#ivStage'), W = st.clientWidth, H = st.clientHeight; if (IVR.domElement.width !== Math.floor(W * IVR.getPixelRatio()) || IVR.domElement.height !== Math.floor(H * IVR.getPixelRatio())) { IVR.setSize(W, H); }
    ivC.aspect = W / Math.max(1, H); ivC.position.set(0, .35, 6.4 / IV.zoom); ivC.lookAt(0, -.05, 0); ivC.updateProjectionMatrix();
    if (IV.auto && !IV.play && !IV.drag) IV.yaw += dt * .35;
    IV.holder.rotation.set(IV.pitch, IV.yaw, 0);
    let s = Z; if (IV.play) { IV.tt += dt; const tl = IV.tl; while (IV.ei < tl.evs.length && tl.evs[IV.ei][0] <= IV.tt) { Y.sfx(tl.evs[IV.ei][1]); IV.ei++; } if (IV.tt >= tl.dur) IV.play = false; else s = tl.sample(IV.tt); }
    const bp = IV.c.clone().applyQuaternion(IV.q0).negate();
    Y.COS.compose(IV.obj, bp, IV.q0, s, IV.U * .32);
    if (IV.w) { const sk = IV.w.userData.skin; if (sk) sk.update(t); Y.COS.applyFx(IV.w, s, t, IV.it.rar === 'mythique'); }
    if (IV.extra) { const u = IV.extra.userData; if (u.wsk) u.wsk.update(t); const pl = u.paintLook, a = pl && pl.an; if (a && u.pm) { if (a.hue) u.pm.color.setHSL((pl.h / 24 + t * a.hue) % 1, .75, .5); else if (a.flow) u.pm.color.set(pl.c).lerp(new THREE.Color(pl.c2), (.5 + .5 * Math.sin(t * a.flow * 2)) * .6); if (a.pulse) u.pm.emissiveIntensity = .6 + .6 * Math.sin(t * a.pulse); }
      const rl = u.rimLook || (IV.it.slot !== 'rims' ? null : IV.it.look); const rms = u.rims || (u.rm ? [u.rm] : []); if (rl && rl.an) rms.forEach(m => { if (rl.an.hue) { m.color.setHSL((t * rl.an.hue) % 1, .85, .55); m.emissive.setHSL((t * rl.an.hue) % 1, .9, .3); } if (rl.an.pulse) m.emissiveIntensity = .5 + .5 * Math.sin(t * rl.an.pulse) + .2; }); }
    ivRing.rotation.z += dt * .4; ivRing.material.opacity = .35 + .25 * Math.sin(t * 2);
    IVR.render(ivS, ivC);
  }
  $('#insp').addEventListener('pointerdown', e => { if (!IV || !e.target.closest('#ivStage')) return; IV.drag = [e.clientX, e.clientY]; IV.auto = false; });
  addEventListener('pointermove', e => { if (!IV || !IV.drag) return; IV.yaw += (e.clientX - IV.drag[0]) * .01; IV.pitch = clamp(IV.pitch + (e.clientY - IV.drag[1]) * .008, -1.2, 1.2); IV.drag = [e.clientX, e.clientY]; });
  addEventListener('pointerup', () => { if (IV) IV.drag = null; });
  $('#insp').addEventListener('wheel', e => { if (!IV) return; e.preventDefault(); IV.zoom = clamp(IV.zoom * (e.deltaY > 0 ? .9 : 1.1), .6, 2.6); }, { passive: false });
  addEventListener('keydown', e => { if (IV && e.code === 'Escape') ivClose(); if (IV && e.code === 'KeyF') ivPlay(); });
  $('#insp').addEventListener('click', e => {
    if (!IV) return; if (e.target.closest('[data-ivx]')) { ivClose(); return; }
    const b = e.target.closest('[data-iv]'); if (!b) return; const it = IV.it; Y.sfx('click');
    if (b.dataset.iv === 'play') ivPlay();
    if (b.dataset.iv === 'eq') { M.eq[it.slot] = it.id; save(); Y.applyLook(); ivInfo(); Y.menuToast('Équipé : ' + it.name, it); if (Y.menuView === 'locker') renderLocker(); if (Y.menuView === 'garage') renderGarage(); }
    if (b.dataset.iv === 'buy') confirmBuy('Acheter ' + it.name + ' ?', `<div class="cfm-it" style="--r:${RAR[it.rar].c}"><img src="${icon(it)}" alt=""><div><b>${it.name}</b><small>${RAR[it.rar].n} · ${KN(it)}</small></div></div>`, it.price, 'coins', () => { grant(it.id, true); if (IV) ivInfo(); renderShop(); Y.celebrate(it); });
  });

  /* ---------- CELEBRATION (purchase / unlock / pass) ---------- */
  const cbC = document.createElement('canvas'); let cbParts = [], cbOn = false;
  function cbBurst(cols, n, x0, y0) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = 6 + Math.random() * 14; cbParts.push({ x: x0, y: y0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 8, r: Math.random() * 6, vr: (Math.random() - .5) * .4, w: 6 + Math.random() * 8, h: 4 + Math.random() * 6, c: cols[i % cols.length], t: 0, life: 2.5 + Math.random() * 2 }); } }
  function cbLoop() { if (!cbOn && !cbParts.length) return; requestAnimationFrame(cbLoop); const x = cbC.getContext('2d'); if (cbC.width !== innerWidth) { cbC.width = innerWidth; cbC.height = innerHeight; } x.clearRect(0, 0, cbC.width, cbC.height); for (let i = cbParts.length - 1; i >= 0; i--) { const p = cbParts[i]; p.t += 1 / 60; p.vy += .35; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; if (p.t > p.life || p.y > cbC.height + 40) { cbParts.splice(i, 1); continue; } x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.globalAlpha = Math.min(1, (p.life - p.t) * 2); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.t * 6))); x.restore(); } }
  function celebrateShow(html, rc, big) {
    const el = $('#celeb'); el.style.setProperty('--r', rc); el.innerHTML = `<div class="cb-bg"></div><div class="cb-rays"></div><div class="cb-ring"></div>` + html; el.prepend(cbC); el.className = 'on' + (big ? ' big' : ''); cbOn = true; cbParts = [];
    const cols = [rc, '#ffffff', '#ffd166', rc]; setTimeout(() => cbBurst(cols, big ? 220 : 140, innerWidth / 2, innerHeight * .45), 350); setTimeout(() => { cbBurst(cols, 70, innerWidth * .15, innerHeight * .9); cbBurst(cols, 70, innerWidth * .85, innerHeight * .9); }, 900); cbLoop();
  }
  function celebrateClose() { const el = $('#celeb'); el.className = 'off'; cbOn = false; setTimeout(() => { if (el.className === 'off') el.className = ''; }, 400); }
  Y.celebrate = (it) => {
    const rr = RAR[it.rar], w = rr.w;
    celebrateShow(`<div class="cb-c"><div class="cb-kick">${w >= 4 ? 'INCROYABLE' : w >= 3 ? 'LÉGENDAIRE' : 'FÉLICITATIONS'}</div><div class="cb-sub">Tu as débloqué</div>
      <div class="cb-img"><img src="${icon(it)}" alt=""></div><div class="cb-rar">${rr.n}</div><h1>${(() => { let k = 0; return it.name.split(' ').map(wd => `<span class="wd">${[...wd].map(ch => `<span style="--k:${k++}">${ch}</span>`).join('')}</span>`).join(' '); })()}</h1><div class="cb-type">${KN(it)}${Y.COS.KIND[it.slot] && (it.look.insp || []).length > 1 ? ' · inspection unique' : ''}</div>
      <div class="cb-b"><button class="btn sec" data-cb="ok">Continuer</button><button class="btn big" data-cb="eq">Équiper maintenant</button></div></div>`, rr.c, w >= 3);
    $('#celeb').dataset.it = it.id; Y.sfx('fanfare'); if (w >= 3) setTimeout(() => Y.sfx('jackpot'), 700);
  };
  Y.celebratePass = () => {
    const prem = PASS.filter(p => p.prem.item).map(p => byId(p.prem.item));
    celebrateShow(`<div class="cb-c pass"><div class="cb-emblem">${Y.IC.crown}</div><div class="cb-kick">PASSE PREMIUM</div><h1 class="cb-pass">${[...'DÉBLOQUÉ'].map((ch, k) => `<span style="--k:${k}">${ch}</span>`).join('')}</h1><div class="cb-sub">Saison 1 · Livraisons explosives</div>
      <div class="cb-row">${prem.map((it, i) => `<div class="cb-mini" style="--r:${RAR[it.rar].c};--i:${i}"><img src="${icon(it)}" alt=""><small>${it.name}</small></div>`).join('')}</div>
      <div class="cb-b"><button class="btn big" data-cb="ok">Voir mes récompenses</button></div></div>`, '#ffb020', true);
    delete $('#celeb').dataset.it; Y.sfx('anthem');
  };
  $('#celeb').addEventListener('click', e => { const b = e.target.closest('[data-cb]'); if (!b) return; Y.sfx('click'); const id = $('#celeb').dataset.it; if (b.dataset.cb === 'eq' && id) { const it = byId(id); M.eq[it.slot] = it.id; save(); Y.applyLook(); if (IV) ivInfo(); Y.menuToast('Équipé : ' + it.name, it); } celebrateClose(); });
  Y.applyLook(); refreshBadges();
})();
