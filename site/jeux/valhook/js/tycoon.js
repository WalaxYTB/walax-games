// Tycoon : bâtiments, production passive, PNJ, marché, forge, zones, Valhalla
import { THREE, G, rand, pick, clamp, damp, emit, on, fmt, easeOutBack } from './core.js';
import { svg } from './icons.js';
import { spawn } from './assets.js';
import { groundAt, waveH, W, PLAZA, applyZone, settle, settleBuilding, buildExpansion, hideExpansions, AX, place, addBoxCollider, autoColliders } from './world.js';
import { P } from './player.js';
import { BUILDINGS, buildCost, buildProd, UPGRADES, upCost, ZONES, CATCH_BY_ID, EXPANSIONS } from './data.js';
import { sfx } from './audio.js';
import { burst, ring, coinFountain, dmgText, particle } from './fx.js';

const PLOTS = {
  sechoir: { x: -9, z: 23, ry: .5 }, etal: { x: 10, z: 23, ry: -.6 },
  cabane: { x: -19, z: 12, ry: 1.2 }, forge: { x: 19, z: 12, ry: -1.3 },
  taverne: { x: -18, z: -6, ry: 2.2 }, tour: { x: 19, z: -6, ry: -2.2 },
  maisonlongue: { x: 0, z: -19, ry: Math.PI / 2 },
  port: { x: -15, z: 55, ry: -.4, water: true }, drakkar: { x: 16, z: 60, ry: Math.PI / 2 + .3, water: true },
};
export const T = { npcs: [], prodRate: 0 };

export function labelSprite() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: true, transparent: true, fog: false }));
  s.scale.set(3.2, 1, 1); s.userData = { c, tex, last: '' }; return s;
}
export function drawLabel(s, title, sub, color) {
  const key = title + sub + color; if (s.userData.last === key) return; s.userData.last = key;
  const { c, tex } = s.userData; const x = c.getContext('2d'); x.clearRect(0, 0, 512, 160);
  x.fillStyle = 'rgba(20,14,8,.72)'; roundRect(x, 16, 10, 480, 140, 26); x.fill();
  x.strokeStyle = color; x.lineWidth = 5; roundRect(x, 16, 10, 480, 140, 26); x.stroke();
  x.textAlign = 'center';
  const fit = (txt, size, y, col) => { let f = size; do { x.font = `bold ${f}px "Trebuchet MS", sans-serif`; f -= 2; } while (x.measureText(txt).width > 440 && f > 16); x.fillStyle = col; x.fillText(txt, 256, y); };
  fit(title, 46, 68, '#f3e6c8'); fit(sub, 44, 128, color);
  tex.needsUpdate = true;
}
function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

// ---------- PNJ ----------
export function makeNPC(colors) {
  const root = new THREE.Group();
  const m = (w, h, d, col, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col, flatShading: true })); b.position.set(x, y, z); b.castShadow = true; root.add(b); return b; };
  m(.2, .8, .22, 0x3a2a1a, -.14, .4, 0); m(.2, .8, .22, 0x3a2a1a, .14, .4, 0);
  m(.6, .75, .36, colors.tunic, 0, 1.17, 0); m(.62, .1, .38, 0x2a1a10, 0, .86, 0);
  const armL = m(.17, .65, .18, colors.tunic, -.4, 1.18, 0), armR = m(.17, .65, .18, colors.tunic, .4, 1.18, 0);
  const head = new THREE.Group(); head.position.y = 1.78; root.add(head);
  const h = new THREE.Mesh(new THREE.BoxGeometry(.38, .4, .36), new THREE.MeshLambertMaterial({ color: 0xf0b890, flatShading: true })); h.castShadow = true; head.add(h);
  const beard = new THREE.Mesh(new THREE.BoxGeometry(.38, .3, .14), new THREE.MeshLambertMaterial({ color: colors.beard, flatShading: true })); beard.position.set(0, -.2, .17); head.add(beard);
  const hair = new THREE.Mesh(new THREE.BoxGeometry(.4, .12, .38), new THREE.MeshLambertMaterial({ color: colors.beard, flatShading: true })); hair.position.y = .22; head.add(hair);
  for (const x of [-.08, .08]) { const e = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, .02), new THREE.MeshBasicMaterial({ color: 0x111111 })); e.position.set(x, .05, .185); head.add(e); }
  if (colors.helm) { const hm = spawn(colors.helm); hm.scale.setScalar(1.6); hm.position.y = .02; const c = hm.userData.bbox; hm.position.y = .14 - c.min.y * 1.6 * .3; head.add(hm); }
  root.userData = { head, armL, armR };
  return root;
}
function addNPC(name, x, z, ry, colors, lines, action, prompt) {
  const n = makeNPC(colors); n.position.set(x, groundAt(x, z), z); n.rotation.y = ry; G.scene.add(n);
  const npc = { name, mesh: n, lines, t: rand(0, 5), talkT: 0, ry, idle: prompt.replace('[E] ', '') };
  T.npcs.push(npc); G.colliders.push({ x, z, r: .5, y: 2 }); (G.npcPos ||= {})[name.split(' ')[0]] = new THREE.Vector3(x, n.position.y, z);
  G.interactables.push({ pos: new THREE.Vector3(x, n.position.y + 1.2, z), r: 3.2, label: () => prompt, action: () => { npc.talkT = 3; action(); } });
  const bubble = labelSprite(); bubble.position.set(x, n.position.y + 2.7, z); bubble.scale.set(3.2, 1, 1); G.scene.add(bubble); npc.bubble = bubble; drawLabel(bubble, name, prompt.replace('[E] ', ''), '#ffcf6a');
  return npc;
}

export function buildTycoonStatic() {
  // Marché
  const mx = -7, mz = 33;
  for (const [n, x, z, r] of [['SM_Tent_03_A', mx, mz - 1.5, 0], ['SM_Table_01', mx, mz + .2, 0], ['SM_Barrel_01', mx - 2.4, mz, 0], ['SM_Fish_03_Bucket', mx + 1.6, mz + .8, 0], ['SM_Signboard_Fish_01_A', mx + 2.6, mz + 1.4, -.4], ['SM_Crate_01', mx - 2.2, mz + 1.6, .5]]) { const m = spawn(n); m.position.set(x, 0, z); m.rotation.y = r; settle(m); G.scene.add(m); }
  W.marketPos = new THREE.Vector3(mx, groundAt(mx, mz), mz);
  const fish = spawn('SM_Fish_01_A'); fish.position.set(mx - .3, groundAt(mx, mz) + .8, mz + .2); G.scene.add(fish);
  addNPC('Gunnar le Marchand', mx, mz - .6, 0, { tunic: 0x8a3a2a, beard: 0xd09040 }, ['Montre-moi tes prises !', 'Le meilleur prix du fjord !', 'Ha ! Joli butin !'], () => emit('panel', 'market'), '[E] Vendre');
  // Armurier
  const fx = 8, fz = 33;
  for (const [n, x, z, r] of [['SM_Tent_01', fx, fz - 1.4, 0], ['SM_Weapon_Rack_01_A', fx + 2.2, fz - .6, -.5], ['SM_Signboard_Anvil_01_A', fx - 2.4, fz + 1.2, .4], ['SM_Barrel_06_Wine', fx - 2, fz - 1, 0]]) { const m = spawn(n); m.position.set(x, 0, z); m.rotation.y = r; settle(m); G.scene.add(m); }
  addNPC('Brokk le Forgeron', fx, fz + 1.5, 0, { tunic: 0x3a3a46, beard: 0x2a2a2a, helm: 'SM_Helmet_01_A' }, ['Du bon acier !', 'Ton grappin mérite mieux.'], () => emit('panel', 'forge'), '[E] Améliorer');
  // Pierre runique de navigation
  const rs = new THREE.Group(); const stoneM = new THREE.MeshLambertMaterial({ color: 0x8a8f96, flatShading: true });
  const st = new THREE.Mesh(new THREE.CylinderGeometry(.55, .8, 3, 6), stoneM); st.position.y = 1.5; st.castShadow = true; rs.add(st);
  const runeM = new THREE.MeshBasicMaterial({ color: 0x5ad8ff, toneMapped: false }); W.runeMat = runeM;
  for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.25, .08, .02), runeM); r.position.set(rand(-.15, .15), .8 + i * .4, .62); r.rotation.z = rand(-.8, .8); rs.add(r); const r2 = r.clone(); r2.rotation.z += 1.2; rs.add(r2); }
  rs.position.set(7.5, groundAt(7.5, 41), 41); rs.rotation.y = Math.PI * .9; G.scene.add(rs); W.runestone = rs;
  G.colliders.push({ x: 7.5, z: 41, r: .8, y: 3 });
  G.interactables.push({ pos: new THREE.Vector3(7.5, rs.position.y + 1.5, 41), r: 3, label: () => '[E] Naviguer vers une autre zone', action: () => emit('panel', 'zones') });
  const rl = labelSprite(); rl.position.set(7.5, rs.position.y + 3.9, 41); G.scene.add(rl); drawLabel(rl, 'Pierre de navigation', 'Zones de pêche', '#5ad8ff');
  // Statue de Valhalla
  const vx = 0, vz = -3;
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 1, 8), stoneM); ped.position.set(vx, groundAt(vx, vz) + .5, vz); ped.castShadow = true; G.scene.add(ped);
  const orbM = new THREE.MeshBasicMaterial({ color: 0xffd34a, toneMapped: false }); const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 0), orbM); orb.position.set(vx, groundAt(vx, vz) + 2.4, vz); G.scene.add(orb); W.valOrb = orb;
  const brz = spawn('SM_Brazier_01_A'); brz.position.set(vx, groundAt(vx, vz) + 1, vz); brz.scale.setScalar(1.6); G.scene.add(brz);
  G.colliders.push({ x: vx, z: vz, r: 1.6, y: 2 });
  G.interactables.push({ pos: new THREE.Vector3(vx, orb.position.y, vz), r: 3.5, label: () => '[E] Autel du Valhalla (Renaissance)', action: () => emit('panel', 'valhalla') });
  const vl = labelSprite(); vl.position.set(vx, groundAt(vx, vz) + 4.2, vz); G.scene.add(vl); drawLabel(vl, 'Autel du Valhalla', 'Renaissance', '#ffd34a');

  // Tableau des quêtes
  const qb = spawn('SM_Signboard_Tavern_01_A'); qb.position.set(-5, 0, 15); qb.rotation.y = .5; qb.scale.setScalar(1.4); settle(qb); G.scene.add(qb);
  G.colliders.push({ x: -5, z: 15, r: .8, y: 2 });
  G.interactables.push({ pos: new THREE.Vector3(-5, qb.position.y + 1.2, 15), r: 3, label: () => '[E] Tableau des quêtes', action: () => emit('panel', 'quests') });
  const ql = labelSprite(); ql.position.set(-5, qb.position.y + 3.2, 15); G.scene.add(ql); drawLabel(ql, 'Tableau des quêtes', 'Contrats du village', '#7dff8a');
  // Temple des Skalds : changer d'apparence
  const tx = -25, tz = 27;
  const tm = spawn('SM_House_03_A', { tint: 'mystique' }); tm.position.set(tx, 0, tz); tm.rotation.y = 2.3; tm.scale.setScalar(.85); settleBuilding(tm); G.scene.add(tm);
  addBoxCollider(tm, .9, 9);
  for (const [dx, dz] of [[4, 2.5], [1, 5]]) { const pl = spawn('SM_Dragon_Pillar_01', { tint: 'dore' }); pl.position.set(tx + dx, 0, tz + dz); pl.rotation.y = 2.3; settle(pl); G.scene.add(pl); }
  for (const [dx, dz] of [[5.5, -1], [-2, 6]]) { const b = spawn('SM_Brazier_01_A'); b.position.set(tx + dx, 0, tz + dz); b.scale.setScalar(1.6); settle(b); G.scene.add(b); W.templeFires = (W.templeFires || []).concat([b.position.clone()]); }
  addNPC('Völva la Prêtresse', tx + 4.5, tz + 4, 2.3, { tunic: 0x4a2a6a, beard: 0xe8e0d0 }, ['Les dieux te regardent…', 'Choisis ton apparence, guerrier.'], () => emit('temple'), '[E] Changer d\'apparence');
  const tl = labelSprite(); tl.position.set(tx, groundAt(tx, tz) + 8, tz); G.scene.add(tl); drawLabel(tl, 'Temple des Skalds', 'Skins et inspections', '#b36bff');
  // Jarl : agrandir la ville
  const jx = 8, jz = 2;
  const tab = spawn('SM_Table_01'); tab.position.set(jx, 0, jz); settle(tab); G.scene.add(tab);
  const mapScroll = new THREE.Mesh(new THREE.BoxGeometry(1.1, .02, .7), new THREE.MeshLambertMaterial({ color: 0xe8d8a8 })); mapScroll.position.set(jx, tab.position.y + .72, jz); G.scene.add(mapScroll);
  addNPC('Jarl Sigrid', jx + 1.6, jz - .4, -1.2, { tunic: 0x8a1a1a, beard: 0xd8b040, helm: 'SM_Helmet_02_A' }, ['Notre ville doit grandir !', 'Plus d\'or, plus de maisons !'], () => emit('panel', 'expansion'), '[E] Agrandir la ville');
  // Abysses : quand la cité est construite, on ajoute une marchande et une pierre de retour
  on('abyssBuilt', () => {
    addNPC('Ondine la Noyée', AX - 6, 16, .4, { tunic: 0x1a6a6a, beard: 0x8affea }, ['Les profondeurs paient bien…'], () => emit('panel', 'market'), '[E] Vendre');
    G.interactables.push({ pos: new THREE.Vector3(AX + 6, groundAt(AX + 6, 16) + 1.5, 16), r: 3, label: () => '[E] Cloche de plongée : remonter', action: () => emit('panel', 'zones') });
    const bell = spawn('SM_Pot_05_A', { tint: 'givre' }); bell.scale.setScalar(5); bell.position.set(AX + 6, 0, 16); settle(bell); G.scene.add(bell);
  });

  // Emplacements de construction
  for (const b of BUILDINGS) {
    const pl = PLOTS[b.id]; const y = pl.water ? 0 : groundAt(pl.x, pl.z);
    const plot = { ...pl, id: b.id, b, pos: new THREE.Vector3(pl.x, y, pl.z), baseY: y, mesh: null, lvl: 0, raided: 0, anim: 0, floaty: false };
    const markR = new THREE.Mesh(new THREE.RingGeometry(2.6, 3, 6), new THREE.MeshBasicMaterial({ color: 0xffcf6a, transparent: true, opacity: .8, side: THREE.DoubleSide, toneMapped: false }));
    markR.rotation.x = -Math.PI / 2; markR.position.set(pl.x, y + .12, pl.z); G.scene.add(markR); plot.marker = markR;
    const sign = labelSprite(); sign.position.set(pl.x, y + 2.6, pl.z); G.scene.add(sign); plot.sign = sign;
    plot.userData = {}; plot.pos.userData = { hit: () => { plot.raided = 1.2; } };
    let ipos = plot.pos.clone().setY(y + 1);
    if (pl.water) {
      // emplacement dans l'eau : on construit depuis un panneau sur la rive
      const dir = new THREE.Vector3(-pl.x, 0, 8 - pl.z).normalize(); const p2 = new THREE.Vector3(pl.x, 0, pl.z);
      for (let i = 0; i < 80 && groundAt(p2.x, p2.z) < .4; i++) p2.addScaledVector(dir, .5);
      p2.y = groundAt(p2.x, p2.z); ipos = p2.clone().setY(p2.y + 1);
      const post = spawn('SM_Signboard_Fish_01_A'); post.position.copy(p2); post.rotation.y = Math.atan2(pl.x - p2.x, pl.z - p2.z); settle(post); G.scene.add(post);
      const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.4, 6), new THREE.MeshBasicMaterial({ color: 0xffcf6a, transparent: true, opacity: .8, side: THREE.DoubleSide, toneMapped: false })); ring2.rotation.x = -Math.PI / 2; ring2.position.set(p2.x, p2.y + .1, p2.z); G.scene.add(ring2); plot.shoreRing = ring2;
    }
    G.interactables.push({ pos: ipos, r: 5.5, plot, label: () => plot.lvl ? `[E] ${b.name} — niv. ${plot.lvl}` : `[E] Construire ${b.name}`, action: () => emit('panel', 'build', plot) });
    W.plots[b.id] = plot;
  }
}

// Évolution visuelle : chaque bâtiment change de forme aux paliers et grandit à chaque niveau
export const STAGES = [0, 10, 25, 50, 100, 200];
const CHAINS = {
  sechoir: [['SM_Fish_02_Rack_A', 1.6], ['SM_Fish_02_Rack_A', 2.2], ['SM_Small_House_04_A', .9], ['SM_House_01_A', .85], ['SM_House_03_A', .9], ['SM_Village_House_01_A', .9]],
  etal: [['SM_Tent_03_A', 1], ['SM_Tent_03_A', 1.3], ['SM_Small_House_03_A', .9], ['SM_Village_House_02', .75], ['SM_House_02_A', .8], ['SM_House_04_A', .85]],
  cabane: [['SM_Small_House_04_A', 1], ['SM_Small_House_02_A', .9], ['SM_House_01_A', .95], ['SM_House_03_A', 1], ['SM_House_02_A', .9], ['SM_Long_House_01_A', .55]],
  forge: [['SM_House_01_A', 1], ['SM_House_01_A', 1.15], ['SM_Rock_House_01', 1.1], ['SM_House_04_A', .85], ['SM_Village_House_01_A', 1], ['SM_Long_House_01_A', .6]],
  taverne: [['SM_Village_House_01_A', 1], ['SM_Village_House_01_A', 1.12], ['SM_Village_House_02', .95], ['SM_House_02_A', .95], ['SM_Long_House_01_A', .58], ['SM_Long_House_01_A', .68]],
  maisonlongue: [['SM_Long_House_01_A', .72], ['SM_Long_House_01_A', .78], ['SM_Long_House_01_A', .84], ['SM_Long_House_01_A', .9], ['SM_Long_House_01_A', .96], ['SM_Long_House_01_A', 1.02]],
  tour: [['SM_Watch_Tower_01_A', 1.1], ['SM_Watch_Tower_01_A', 1.3], ['SM_Watch_Tower_01_A', 1.5], ['SM_Watch_Tower_01_A', 1.7], ['SM_Watch_Tower_01_A', 1.9], ['SM_Watch_Tower_01_A', 2.15]],
  port: [['SM_Boat_Fishing_01_A', 1], ['SM_Boat_Fishing_02_A', 1.25], ['SM_Boat_Fishing_01_A', 1.35], ['SM_Boat_01_A', .7], ['SM_Boat_01_A', .85], ['SM_Boat_01_A', 1]],
  drakkar: [['SM_Boat_01_A', 1], ['SM_Boat_01_A', 1.08], ['SM_Boat_01_A', 1.16], ['SM_Boat_01_A', 1.24], ['SM_Boat_01_A', 1.32], ['SM_Boat_01_A', 1.4]],
};
export const STAGE_NAMES = ['', 'Agrandi', 'Renforcé', 'Majestueux', 'Légendaire', 'Divin'];
export function stageOf(lvl) { let st = 0; for (let i = 0; i < STAGES.length; i++) if (lvl >= STAGES[i]) st = i; return st; }
function stageScale(plot) {
  const lvl = Math.max(1, plot.lvl); const st = stageOf(lvl); const chain = CHAINS[plot.b.id] || [[plot.b.model, 1]];
  const [model, base] = chain[Math.min(st, chain.length - 1)];
  const a = STAGES[st], bnd = STAGES[st + 1] || a * 2 + 100; const within = Math.min(1, (lvl - a) / Math.max(1, bnd - a));
  return { model, s: base * (1 + within * .1) * (1 + Math.max(0, lvl - 200) * .0006), st, tint: lvl >= 300 ? 'divin' : st >= 5 ? 'dore' : null };
}
function placeBuildingMesh(plot, animate) {
  if (plot.mesh) G.scene.remove(plot.mesh);
  const b = plot.b; const ss = stageScale(plot); plot.stage = ss.st;
  const m = spawn(ss.model, { tint: plot.water ? null : ss.tint }); m.position.copy(plot.pos); m.rotation.y = plot.ry; m.userData.s = ss.s; m.userData.model = ss.model;
  if (plot.water) { m.position.y = b.id === 'drakkar' || ss.model === 'SM_Boat_01_A' ? -.6 : -.3; plot.baseY = m.position.y; plot.floaty = true; }
  if (plot.foundation) { G.scene.remove(plot.foundation); plot.foundation = null; }
  if (!plot.water) { m.scale.setScalar(m.userData.s); m.position.y = 0; if (/House|Tower|Tent/.test(ss.model)) { settleBuilding(m); plot.foundation = m.userData.foundation; } else settle(m, .1); plot.baseY = m.position.y; }
  G.scene.add(m); plot.mesh = m; plot.anim = animate ? 0 : 1; m.scale.setScalar(animate ? .01 : m.userData.s);
  if (plot.collider) { const i = G.colliders.indexOf(plot.collider); if (i >= 0) G.colliders.splice(i, 1); plot.collider = null; }
  if (!plot.water) { const sc = m.scale.x; m.scale.setScalar(m.userData.s); plot.collider = /House|Tower|Tent/.test(ss.model) ? addBoxCollider(m, .9, 10) : (G.colliders.push({ x: plot.x, z: plot.z, r: 1.4 * m.userData.s, y: 3 }), G.colliders[G.colliders.length - 1]); m.scale.setScalar(sc); }
  plot.marker.visible = false; plot.sign.position.y = plot.pos.y + (plot.water ? 6 + ss.s * 2 : (m.userData.bbox.max.y * m.userData.s + 1.5));
  // décorations : plus le niveau monte, plus il y en a
  plot.extras?.forEach(e => G.scene.remove(e)); plot.extras = [];
  const R = (m.userData.bbox.max.x - m.userData.bbox.min.x) * ss.s * .55 + 2;
  const add = (n, a, dist, sc = 1, tint) => { const e = spawn(n, { tint }); const x = plot.x + Math.cos(a + plot.ry) * dist, z = plot.z + Math.sin(a + plot.ry) * dist; e.position.set(x, plot.water ? .8 : 0, z); e.rotation.y = -a; e.scale.setScalar(sc); if (!plot.water) settle(e); G.scene.add(e); plot.extras.push(e); };
  const st = ss.st;
  if (plot.water) {
    // la flotte grandit : un navire de plus tous les 25 niveaux
    const n = Math.min(6, Math.floor(plot.lvl / 25));
    for (let i = 0; i < n; i++) { const e = spawn(b.id === 'drakkar' ? 'SM_Boat_01_A' : 'SM_Boat_Fishing_02_A'); const a = (i + 1) * 1.1; e.position.set(plot.x + Math.cos(a) * (8 + i * 3), b.id === 'drakkar' ? -.6 : -.3, plot.z + Math.sin(a) * (8 + i * 3)); e.rotation.y = plot.ry + rand(-.3, .3); e.scale.setScalar(.8); e.userData.fleet = true; G.scene.add(e); plot.extras.push(e); }
  } else {
    if (st >= 1) { add('SM_Flag_01_A', .6, R, 1.5); add('SM_Flag_02_A', -.6, R, 1.5); }
    if (st >= 2) { add('SM_Torch', 2.2, R * .9, 1.4); add('SM_Torch', -2.2, R * .9, 1.4); add('SM_Barrel_01', 2.8, R, 1.2); }
    if (st >= 3) { add('SM_Dragon_Pillar_01', 1.2, R * 1.05, 1.1); add('SM_Dragon_Pillar_01', -1.2, R * 1.05, 1.1); add('SM_Coin_Treasure_Chest_01', 3.14, R * .9, 3); }
    if (st >= 4) { add('SM_Brazier_01_A', .3, R * 1.2, 2.2); add('SM_Brazier_01_A', -.3, R * 1.2, 2.2); add('SM_Weapon_Rack_01_A', 2.6, R * 1.1, 1.3); }
    if (st >= 5) { add('SM_Dragon_Pillar_01', .9, R * 1.3, 1.8, 'dore'); add('SM_Dragon_Pillar_01', -.9, R * 1.3, 1.8, 'dore'); add('SM_Treasure_Chest_03', 3.14, R * 1.2, 2.2); }
  }
}

export function loadSlotWorld() {
  for (const k in W.plots) {
    const pl = W.plots[k]; pl.lvl = G.slot.buildings[k] || 0;
    if (pl.lvl > 0) placeBuildingMesh(pl, false);
    else { if (pl.mesh) G.scene.remove(pl.mesh); pl.mesh = null; if (pl.foundation) { G.scene.remove(pl.foundation); pl.foundation = null; } pl.marker.visible = true; pl.extras?.forEach(e => G.scene.remove(e)); pl.extras = []; pl.sign.position.y = pl.pos.y + 2.6; if (pl.collider) pl.collider.off = true; }
    if (pl.collider && pl.lvl <= 0) { const i = G.colliders.indexOf(pl.collider); if (i >= 0) G.colliders.splice(i, 1); pl.collider = null; }
  }
  hideExpansions(); for (let i = 1; i <= (G.slot.expansion || 0); i++) buildExpansion(i, false); autoColliders(); G.refreshTrees && G.refreshTrees();
  applyZone(G.slot.zone);
}

// Ville d'équipe : l'invité affiche la ville de l'hôte (bâtiments, agrandissements, trésor)
export function applyTown(tw) {
  const S = G.slot; if (!S || !tw) return;
  const b = tw.b && typeof tw.b === 'object' ? tw.b : {};
  let reset = false;
  for (const k in W.plots) {
    const pl = W.plots[k]; const lvl = Math.max(0, Math.min(1e6, b[k] | 0)); if ((S.buildings[k] || 0) === lvl) continue;
    const first = !(S.buildings[k] > 0) && lvl > 0; if (lvl > 0) S.buildings[k] = lvl; else { delete S.buildings[k]; reset = true; } pl.lvl = lvl;
    if (lvl > 0 && !reset) placeBuildingMesh(pl, first);
  }
  if (reset) loadSlotWorld();
  const e = Math.max(0, Math.min(EXPANSIONS.length - 1, tw.e | 0));
  if (e !== (S.expansion || 0)) { S.expansion = e; hideExpansions(); for (let i = 1; i <= e; i++) buildExpansion(i, false); autoColliders(); G.refreshTrees && G.refreshTrees(); }
  const g = +tw.g; if (isFinite(g) && g >= 0) S.gold = g;
}
export function reloadTown() { loadSlotWorld(); }
// L'hôte reçoit les ordres de construction de son équipe
export function hostBuy(d, who) {
  if (!d) return;
  if (d.k === 'b' && W.plots[d.id]) { const ok = buyBuilding(W.plots[d.id], d.c === 'max' ? 'max' : Math.max(1, Math.min(1000, d.c | 0))); if (ok) emit('toast', `<b>${who}</b> a construit : ${W.plots[d.id].b.name}`, 'online'); }
  else if (d.k === 'e') { if (buyExpansion()) emit('toast', `<b>${who}</b> a agrandi la ville !`, 'online'); }
}
export function hostGold(n, who) {
  n = +n; if (!isFinite(n) || Math.abs(n) > 1e30) return;
  if (n > 0) { G.slot.gold += n; G.slot.totalGold += n; G.slot.lifetimeGold += n; emit('gold', n, 'team'); }
  else G.slot.gold = Math.max(0, G.slot.gold + n);
}

// ---------- Économie ----------
export const prodMult = () => (1 + G.slot.valhalla * .5) * Math.sqrt(ZONES[Math.max(...G.slot.zonesUnlocked)].mult) * EXPANSIONS[G.slot.expansion || 0].mult;
export function buyExpansion() {
  if (guest()) { const E = EXPANSIONS[(G.slot.expansion || 0) + 1]; if (!E || (G.slot.gold < E.cost && !G.settings.testMoney)) { sfx('error'); return false; } G.team.send('tbuy', { k: 'e' }); sfx('build'); return true; }
  const lvl = (G.slot.expansion || 0) + 1; const E = EXPANSIONS[lvl]; if (!E) return false;
  if (!spend(E.cost)) return false; G.slot.expansion = lvl; buildExpansion(lvl, true); autoColliders(); G.refreshTrees && G.refreshTrees(); sfx('build'); P.trauma = .6;
  emit('unlock', { kind: 'Ville agrandie', title: E.name.toUpperCase(), sub: `${E.desc} · Production x${fmt(E.mult)}`, color: '#ffcf6a', icon: svg('castle') });
  return true;
}
export function totalProd() {
  let s = 0; for (const b of BUILDINGS) { const pl = W.plots[b.id]; const lvl = G.slot.buildings[b.id] || 0; if (lvl && !(pl && pl.raided > 0)) s += buildProd(b, lvl); }
  return s * prodMult();
}
// En équipe, un invité verse son or au trésor de l'hôte et dépense depuis ce trésor
const guest = () => G.team && G.team.role === 'guest' && G.team.hostPeer;
G.addGold = (n, src) => addGold(n, src);
export function addGold(n, src) {
  if (guest() && n > 0) { G.team.send('tgold', { n }); G.slot.gold += n; G.slot.lifetimeGold += n; emit('gold', n, src); return; }
  G.slot.gold += n; G.slot.totalGold += n; G.slot.lifetimeGold += n; emit('gold', n, src);
}
export function spend(n) { if (G.settings.testMoney) return true; if (G.slot.gold < n) { sfx('error'); return false; } G.slot.gold -= n; if (guest()) G.team.send('tgold', { n: -n }); emit('gold', -n); return true; }

export function buyBuilding(plot, count = 1) {
  if (guest()) { // c'est l'hôte qui construit avec le trésor d'équipe
    const c = buildCost(plot.b, plot.lvl || 0); if (G.slot.gold < c && !G.settings.testMoney) { sfx('error'); return false; }
    G.team.send('tbuy', { k: 'b', id: plot.b.id, c: count === 'max' ? 'max' : Math.min(1000, count | 0 || 1) }); sfx('build'); emit('toast', `${plot.b.name} : construit pour l'équipe`, 'good'); return true;
  }
  const b = plot.b; let lvl = G.slot.buildings[b.id] || 0; let bought = 0;
  if (count === 'max') count = 1e4;
  if (count === 1e4 && G.settings.testMoney) count = 25;
  for (let i = 0; i < count; i++) { const c = buildCost(b, lvl); if (!G.settings.testMoney) { if (G.slot.gold < c) break; G.slot.gold -= c; } lvl++; bought++; }
  if (!bought) { sfx('error'); return false; }
  const first = !G.slot.buildings[b.id];
  G.slot.buildings[b.id] = lvl; plot.lvl = lvl;
  const oldStage = plot.stage || 0; const newStage = stageOf(lvl); const milestone = newStage !== oldStage || [10, 25, 50, 100, 200].some(m => lvl >= m && lvl - bought < m);
  if (first || milestone) placeBuildingMesh(plot, first);
  else { plot.anim = .55; if (plot.mesh) plot.mesh.userData.s = stageScale(plot).s; }
  sfx('build'); P.trauma = Math.max(P.trauma, first ? .4 : .15);
  burst(plot.x, plot.pos.y + 1, plot.z, first ? 60 : 25, { color: [0xc8b088, 0xffffff, 0xffcf6a], speed: first ? 8 : 4, up: first ? 9 : 5, size: .2, life: 1.2 });
  ring(plot.x, plot.z, 0xffcf6a, 9, 1, plot.pos.y + .2);
  if (milestone && !first) {
    sfx('levelup'); const st = stageOf(lvl);
    import('./assets.js').then(a => emit('unlock', { kind: `${b.name} · niveau ${lvl}`, title: (STAGE_NAMES[st] || 'Amélioré').toUpperCase(), sub: 'Nouvelle apparence, plus grande et plus belle · production x2', img: a.iconFor('bst_' + b.id + st, () => a.spawn(stageScale(plot).model, { tint: stageScale(plot).tint })), color: ['#ffcf6a', '#7dff8a', '#4aa3ff', '#b36bff', '#ffb52e', '#ff3b5c'][st] }));
  }
  emit('gold', 0); emit('built', plot, first);
  return true;
}
export function buyUpgrade(u) {
  const lvl = G.slot.upgrades[u.id] || 0; const c = upCost(u, lvl);
  if (!spend(c)) return false; G.slot.upgrades[u.id] = lvl + 1; sfx('levelup');
  burst(8, groundAt(8, 33) + 1.5, 33, 30, { color: [0xff9a2a, 0xffd34a], speed: 4, up: 6, size: .12, glow: 1.5 });
  if (u.id === 'arme') import('./player.js').then(m => m.VM.inspect = 1.2);
  return true;
}
export const bagCap = () => 12 + 4 * (G.slot.upgrades.sac || 0) + (G.slot.owned && G.slot.owned.cale ? 8 : 0);

export function sellAll(filter = null) {
  const items = G.slot.bag.filter(it => !filter || filter(it)); if (!items.length) { sfx('error'); return 0; }
  const total = items.reduce((s, it) => s + it.value, 0);
  G.slot.bag = G.slot.bag.filter(it => !items.includes(it));
  addGold(total, 'sell'); sfx('sell');
  const npc = T.npcs[0]; coinFountain(npc.mesh.position.clone().setY(npc.mesh.position.y + 1.5), 8 + Math.min(20, items.length));
  npc.talkT = 2.5; npc.say = pick(['Marché conclu !', 'Ha ! Quel butin !', 'Reviens vite !']);
  emit('sold', total, items.length);
  return total;
}

export function unlockZone(z) {
  if (G.slot.zonesUnlocked.includes(z)) return travel(z);
  if (!spend(ZONES[z].cost)) return false;
  G.slot.zonesUnlocked.push(z); sfx('legend'); emit('zoneUnlocked', z); travel(z); return true;
}
export function travel(z) {
  if (G.slot.zone === z) return true;
  G.slot.zone = z; emit('travel', z);
  setTimeout(() => { applyZone(z); import('./hook.js').then(h => h.clearTargets()); import('./combat.js').then(c => c.clearEnemies()); }, 350);
  sfx('horn'); return true;
}

export const rebirthReq = () => 2.5e6 * Math.pow(9, G.slot.rebirths);
export const rebirthGain = () => Math.max(0, Math.floor(Math.sqrt(G.slot.totalGold / rebirthReq()) * (1 + G.slot.rebirths * .25)));
export function doRebirth() {
  import('./ads.js').then(a => a.showBreak('renaissance'));
  if (guest()) { emit('toast', 'La renaissance se fait dans ta propre ville, pas en équipe', 'warn'); return false; }
  if (G.slot.totalGold < rebirthReq() && !G.settings.testMoney) { sfx('error'); return false; }
  const gain = Math.max(1, rebirthGain());
  const s = G.slot;
  s.valhalla += gain; s.rebirths++; s.gold = 50; s.totalGold = 0; s.buildings = {}; s.upgrades = {}; s.zone = 0; s.zonesUnlocked = [0]; s.bag = []; s.expansion = 0;
  G.profile.runes += 100 * gain;
  import('./combat.js').then(c => c.clearEnemies());
  loadSlotWorld(); emit('rebirth', gain); sfx('legend');
  return gain;
}

// Gain hors-ligne
export function offlineEarnings() {
  const el = Math.min(8 * 3600, (Date.now() - G.slot.lastPlayed) / 1000);
  if (el < 60) return 0;
  return Math.floor(totalProd() * el * .5);
}

// ---------- Mise à jour ----------
let accum = 0, raidCheck = 0;
export function applyTestMoney() {
  const on = !!G.settings.testMoney, p = G.profile;
  if (on) { if (p.realRunes === undefined) p.realRunes = p.runes; p.runes = Math.max(p.runes, 1e9); }
  else if (p.realRunes !== undefined) { p.runes = p.realRunes; delete p.realRunes; }
  const S = G.slot; if (!S) return;
  if (on) { if (S.realGold === undefined) S.realGold = S.gold; S.gold = Math.max(S.gold, 1e21); S.totalGold = Math.max(S.totalGold, rebirthReq()); }
  else if (S.realGold !== undefined) { S.gold = S.realGold; delete S.realGold; }
}
export function updateTycoon(dt) {
  const t = G.time; applyTestMoney();
  if (W.valOrb) { W.valOrb.rotation.y += dt; W.valOrb.position.y += Math.sin(t * 2) * .003; if (Math.random() < .3) particle({ x: W.valOrb.position.x + rand(-.3, .3), y: W.valOrb.position.y, z: W.valOrb.position.z + rand(-.3, .3), vy: 1.5, g: 0, size: .08, life: 1, color: 0xffd34a, glow: 1.6, optional: true }); }
  if (W.runeMat) W.runeMat.color.setHSL(.53 + Math.sin(t * 2) * .03, 1, .55 + Math.sin(t * 3) * .1);
  for (const npc of T.npcs) {
    npc.t += dt; const u = npc.mesh.userData;
    const toP = P.pos.clone().sub(npc.mesh.position); const near = toP.length() < 7;
    const want = near ? Math.atan2(toP.x, toP.z) : npc.ry;
    npc.mesh.rotation.y = damp(npc.mesh.rotation.y, want, 4, dt);
    u.head.rotation.x = Math.sin(npc.t * 1.2) * .05; u.armR.rotation.x = npc.talkT > 0 ? Math.sin(npc.t * 9) * .6 - .4 : Math.sin(npc.t * 1.5) * .05;
    u.armL.rotation.x = npc.talkT > 0 ? Math.cos(npc.t * 7) * .3 : 0;
    npc.mesh.position.y = groundAt(npc.mesh.position.x, npc.mesh.position.z) + (npc.talkT > 0 ? Math.abs(Math.sin(npc.t * 9)) * .06 : 0);
    if (npc.talkT > 0) npc.talkT -= dt;
    if (npc.say && npc.talkT > 0) drawLabel(npc.bubble, npc.name, npc.say, '#ffffff');
    else if (near && !npc.greeted) { npc.greeted = true; npc.say = pick(npc.lines); npc.talkT = 3; }
    else if (!near) npc.greeted = false;
    { const d = G.camera.position.distanceTo(npc.bubble.position); const k = clamp(d / 7, .45, 1.2); npc.bubble.scale.set(3.2 * k, k, 1); npc.bubble.material.opacity = clamp((d - 2.2) / 2, 0, 1); }
    if (npc.talkT <= 0) drawLabel(npc.bubble, npc.name, /Vendre/.test(npc.idle) && G.slot && G.slot.bag.length ? `[E] Vendre (${G.slot.bag.length})` : npc.idle, '#ffcf6a');
  }
  if (!G.slot) return;
  // production
  const rate = totalProd(); T.prodRate = rate;
  if (guest()) accum = 0; else accum += rate * dt; if (accum >= 1) { const n = Math.floor(accum); accum -= n; addGold(n, 'prod'); }
  // plots
  raidCheck -= dt;
  for (const k in W.plots) {
    const pl = W.plots[k]; const b = pl.b; const lvl = G.slot.buildings[k] || 0;
    if (pl.mesh) {
      if (pl.foundation) pl.foundation.visible = pl.anim > .5 || lvl > 1;
      if (pl.anim < 1) { pl.anim = Math.min(1, pl.anim + dt * 1.3); const s = pl.mesh.userData.s; pl.mesh.scale.setScalar(s * (pl.anim < .55 && lvl > 1 ? 1 + Math.sin(pl.anim / .55 * Math.PI) * .08 : easeOutBack(pl.anim))); if (Math.random() < .5 && pl.anim < .6) burst(pl.x + rand(-3, 3), pl.pos.y, pl.z + rand(-3, 3), 1, { color: 0xc8b088, speed: 1, up: 3, size: .25 }); }
      if (pl.raided > 0) { pl.raided -= dt; if (Math.random() < .5) particle({ x: pl.x + rand(-2, 2), y: pl.pos.y + rand(1, 4), z: pl.z + rand(-2, 2), vy: 3, g: -1, size: .25, life: .8, color: pick([0xff5a1a, 0xffb02a, 0x333333]), glow: 1.5 }); }
      // pièces qui s'échappent (production visible)
      if (Math.random() < dt * .6) particle({ x: pl.x + rand(-1, 1), y: pl.pos.y + 3, z: pl.z + rand(-1, 1), vy: 3, g: 6, size: .14, life: .9, color: 0xffcf4a, glow: 1.4, optional: true });
    }
    const cost = buildCost(b, lvl); const can = G.slot.gold >= cost;
    drawLabel(pl.sign, lvl ? `${b.name} · niv ${lvl}` : b.name, (lvl ? 'Améliorer · ' : 'Construire · ') + fmt(cost), can ? '#7dff8a' : '#ff8a7a');
    if (pl.marker.visible) { pl.marker.rotation.z += dt * .5; pl.marker.material.opacity = .5 + Math.sin(t * 3) * .3; pl.marker.material.color.set(can ? 0x7dff8a : 0xffcf6a); }
  }
  // raids
  if (Object.keys(G.slot.buildings).length && G.state === 'play' && G.zone !== 5) {
    if (!guest()) G.slot.raidTimer -= dt;
    if (G.slot.raidTimer <= 0) { G.slot.raidTimer = rand(220, 340); import('./combat.js').then(c => c.startRaid()); }
  }
}
