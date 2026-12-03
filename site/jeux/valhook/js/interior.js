// VALHOOK — maisons où on peut entrer : intérieur unique, foyer chaud, lit, établi, coffre
import { THREE, G, rand, emit, clamp } from './core.js';
import A, { spawn } from './assets.js';
import { P } from './player.js';
import { sfx } from './audio.js';
import { particle } from './fx.js';
import { addRes } from './rpg.js';

export const IN = { cur: null, rooms: {}, count: 0 };
G.interior = IN;
const IX = -3000;

function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; s ^= s >>> 13; return (s >>> 0) / 4294967296; }; }
let texCache = {};
function tex(name, rx, ry) {
  const k = name + rx + ry; if (texCache[k]) return texCache[k];
  const t = new THREE.TextureLoader().load('assets/' + name); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return texCache[k] = t;
}

// Une maison est-elle devant le joueur ? → invite « Entrer »
export function housePrompt() {
  if (IN.cur || G.state !== 'play' || (G.boat && G.boat.driving)) return null;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  for (const c of G.colliders) {
    if (!c.box || !c.house) continue;
    const dx = P.pos.x - c.x, dz = P.pos.z - c.z; if (dx * dx + dz * dz > (c.r + 4) ** 2) continue;
    const co = Math.cos(c.rot), sn = Math.sin(c.rot); const lx = dx * co - dz * sn, lz = dx * sn + dz * co;
    const ox = Math.max(0, Math.abs(lx) - c.hw), oz = Math.max(0, Math.abs(lz) - c.hd);
    if (Math.hypot(ox, oz) < 1.6 && (-dx * fx - dz * fz) > 0) return { label: '[E] Entrer dans la maison', action: () => enter(c) };
  }
  return null;
}

export function enter(c) {
  const key = Math.round(c.x * 10) + '_' + Math.round(c.z * 10);
  let room = IN.rooms[key]; if (!room) room = IN.rooms[key] = buildRoom(key, IN.count++, Math.abs(Math.round(c.x * 131 + c.z * 71)));
  IN.cur = room; room.ret = P.pos.clone(); room.retYaw = P.yaw + Math.PI;
  P.pos.copy(room.door).add(new THREE.Vector3(0, 0, -1.2)); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = -.05;
  room.group.visible = true; sfx('equip'); emit('indoors', true);
  G.scene.fog.near = 30; G.scene.fog.far = 90;
}
export function exit() {
  const room = IN.cur; if (!room) return; IN.cur = null;
  P.pos.copy(room.ret); P.yaw = room.retYaw; P.vel.set(0, 0, 0); room.group.visible = false; sfx('equip'); emit('indoors', false);
  import('./world.js').then(w => w.applyFog());
}

function buildRoom(key, idx, seed) {
  const R = rng(seed); const ox = IX - idx * 70, oz = 0;
  const W = 9 + Math.floor(R() * 6), D = 8 + Math.floor(R() * 5), H = 4.2 + R() * 1.2;
  const g = new THREE.Group(); G.scene.add(g); const items = [];
  const wallM = new THREE.MeshLambertMaterial({ map: tex(R() < .5 ? 'wall_01_a.jpg' : 'wall_04_a.jpg', W / 4, H / 4), side: THREE.DoubleSide });
  const floorM = new THREE.MeshLambertMaterial({ map: tex('floor_01_a.jpg', W / 3, D / 3) });
  const roofM = new THREE.MeshLambertMaterial({ map: tex(R() < .5 ? 'roof_01_a.jpg' : 'roof_04_a.jpg', W / 4, D / 4), color: 0x8a7a6a, side: THREE.DoubleSide });
  const beamM = new THREE.MeshLambertMaterial({ color: 0x4a2e18, flatShading: true });
  const add = (m, x, y, z) => { m.position.set(ox + x, y, oz + z); g.add(m); return m; };
  const fl = add(new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorM), 0, 0, 0); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true;
  const ce = add(new THREE.Mesh(new THREE.PlaneGeometry(W, D), roofM), 0, H, 0); ce.rotation.x = Math.PI / 2;
  for (const [w, x, z, ry] of [[W, 0, -D / 2, 0], [W, 0, D / 2, Math.PI], [D, -W / 2, 0, Math.PI / 2], [D, W / 2, 0, -Math.PI / 2]]) {
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallM), x, H / 2, z); m.rotation.y = ry; m.receiveShadow = true;
  }
  // poutres
  for (let i = -1; i <= 1; i++) add(new THREE.Mesh(new THREE.BoxGeometry(W, .3, .3), beamM), 0, H - .2, i * D / 3);
  for (const x of [-W / 2 + .2, W / 2 - .2]) for (const z of [-D / 2 + .2, D / 2 - .2]) add(new THREE.Mesh(new THREE.BoxGeometry(.35, H, .35), beamM), x, H / 2, z);
  // murs solides
  const cols = [];
  const wall = (x, z, hw, hd) => { const c = { box: true, x: ox + x, z: oz + z, hw, hd, rot: 0, y: H, r: Math.max(hw, hd) }; G.colliders.push(c); cols.push(c); };
  wall(0, -D / 2 - .3, W / 2 + .5, .4); wall(0, D / 2 + .3, W / 2 + .5, .4); wall(-W / 2 - .3, 0, .4, D / 2 + .5); wall(W / 2 + .3, 0, .4, D / 2 + .5);
  // porte (mur sud)
  const door = add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, .15), new THREE.MeshLambertMaterial({ color: 0x5a3a1e, flatShading: true })), 0, 1.3, D / 2 - .05);
  for (let i = 0; i < 3; i++) add(new THREE.Mesh(new THREE.BoxGeometry(1.65, .1, .2), new THREE.MeshLambertMaterial({ color: 0x2a2a2a })), 0, .5 + i * .8, D / 2 - .08);
  const doorPos = new THREE.Vector3(ox, 0, oz + D / 2 - .4);
  const furn = (name, x, z, ry = 0, s = 1, col = .6) => { const m = spawn(name); m.position.set(ox + x, 0, oz + z); m.rotation.y = ry; m.scale.setScalar(s); g.add(m); if (col) { const c = { x: ox + x, z: oz + z, r: col, y: 2 }; G.colliders.push(c); cols.push(c); } return m; };
  // foyer au centre ou au fond
  const fx = R() < .5 ? 0 : (R() < .5 ? -W / 4 : W / 4), fz = R() < .5 ? 0 : -D / 4;
  furn('SM_Firepit_01', fx, fz, 0, 1.3, 1);
  const light = new THREE.PointLight(0xff9a4a, 5, 18, 1.4); light.position.set(ox + fx, 1.6, oz + fz); g.add(light); light.castShadow = false;
  const amb = new THREE.PointLight(0xffd8a0, 1.5, 25, 1.2); amb.position.set(ox, H - .6, oz); g.add(amb);
  // mobilier tiré au sort
  const bedX = -W / 2 + 1.4, bedZ = -D / 2 + 1.6;
  furn(R() < .5 ? 'SM_Bed_01_A' : 'SM_Bed_03_A', bedX, bedZ, Math.PI / 2, 1, 1.1);
  furn('SM_Fur_02_A', bedX + 1.8, bedZ + 1, R() * 3, 1, 0);
  const tx = W / 2 - 2, tz = -D / 2 + 2;
  furn(R() < .5 ? 'SM_Table_01' : 'SM_Tavern_Table_01', tx, tz, 0, 1, 1.1);
  furn('SM_Chair_01', tx - 1.1, tz, Math.PI / 2, 1, .4); if (R() < .6) furn('SM_Chair_01', tx + 1.1, tz, -Math.PI / 2, 1, .4);
  const tool = spawn('WP_Hammer_01'); tool.position.set(ox + tx + .2, .78, oz + tz); tool.rotation.z = Math.PI / 2; g.add(tool);
  const plate = spawn('SM_Cup_07_Plate_A'); plate.position.set(ox + tx - .3, .78, oz + tz + .1); g.add(plate);
  const cup = spawn('SM_Cup_01'); cup.position.set(ox + tx - .5, .78, oz + tz - .2); g.add(cup);
  furn(R() < .5 ? 'SM_Cupboard_01_A' : 'SM_Cupboard_03_A', W / 2 - .7, D / 4, -Math.PI / 2, 1, .8);
  furn(R() < .5 ? 'SM_Carpet_01_A' : 'SM_Carpet_02_A', fx + 1.5, fz + 2, R() * 3, 1, 0);
  furn('SM_Barrel_07_A', -W / 2 + .8, D / 2 - 1.2, 0, 1, .5); if (R() < .6) furn('SM_Barrel_01', -W / 2 + 1.6, D / 2 - 1, 0, 1, .5);
  if (R() < .7) furn('SM_Weapon_Rack_01_A', -W / 2 + .5, 0, Math.PI / 2, 1, .5);
  if (R() < .6) furn('SM_Pot_09_B_Food', fx + 1, fz - .5, 0, 1, 0);
  const ch = spawn('SM_Chandelier_01'); ch.position.set(ox, H - 1.5, oz); g.add(ch);
  const chest = furn('SM_Treasure_Chest_02_A', W / 2 - 1, D / 2 - 1.2, Math.PI, 1, .6);
  const room = { key, group: g, door: doorPos, light, fire: { x: ox + fx, z: oz + fz }, bed: new THREE.Vector3(ox + bedX + 1.3, 0, oz + bedZ), lootDay: -1 };
  // interactions
  const I = (x, z, r, label, action) => G.interactables.push({ pos: new THREE.Vector3(ox + x, 1, oz + z), r, label: () => IN.cur === room ? label() : '', action, avail: () => IN.cur === room });
  I(0, D / 2 - .3, 2.2, () => '[E] Sortir', exit);
  I(bedX, bedZ, 2.4, () => '[E] Dormir (passer la nuit et réapparaître ici)', () => emit('sleep', room));
  I(tx, tz, 2.4, () => '[E] Établi : fabriquer', () => emit('panel', 'craft', { station: true }));
  I(fx, fz, 2.6, () => '[E] Cuisiner au foyer', () => emit('panel', 'cook'));
  I(W / 2 - 1, D / 2 - 1.2, 2, () => room.lootDay === dayIdx() ? 'Coffre vide (revient demain)' : '[E] Fouiller le coffre', () => loot(room));
  G.gather?.fires.push({ x: ox + fx, z: oz + fz, r: 30, cook: true });
  g.visible = false;
  return room;
}
const dayIdx = () => Math.floor((G.slot?.dayCount || 0));
function loot(room) {
  if (room.lootDay === dayIdx()) return; room.lootDay = dayIdx();
  const pool = ['bois', 'pierre', 'fer', 'baie', 'champi', 'miel', 'cuir', 'os', 'plume', 'viande'];
  const got = []; for (let i = 0; i < 3; i++) { const k = pool[Math.floor(Math.random() * pool.length)]; const n = 1 + Math.floor(Math.random() * 3); addRes(k, n); got.push(k); }
  sfx('chestopen'); emit('toast', 'Tu as fouillé le coffre !', 'good');
}
export function updateInterior(dt) {
  const r = IN.cur; if (!r) return;
  r.light.intensity = 4.5 + Math.sin(G.time * 13) * .6 + Math.sin(G.time * 7.3) * .4;
  if (Math.random() < .6) particle({ x: r.fire.x + rand(-.3, .3), y: .5, z: r.fire.z + rand(-.3, .3), vy: rand(1.5, 3), g: -1, size: rand(.08, .15), life: rand(.5, .9), color: [0xff5a1a, 0xffb02a, 0xffe060][Math.floor(Math.random() * 3)], glow: 1.8, optional: true });
}
