// VALHOOK — système d'icônes : pictogrammes vectoriels (interface) + vignettes 3D rendues depuis le pack (objets)
import { THREE, G } from './core.js';
import { iconFor, spawn, spawnCentered } from './assets.js';
import { buildFish, speciesSpec } from './species.js';

// ---------- Pictogrammes vectoriels (24×24, trait arrondi) ----------
const P = {
  hunger: '<path d="M14.5 4.5a5 5 0 0 1 5 5c0 3-2.6 5.2-5.4 5.4L10.6 18.4a2 2 0 1 1-2.8 2.8 2 2 0 1 1-2.8-2.8 2 2 0 1 1 2.8-2.8l3.5-3.5c.2-2.8 2.4-5.4 5.2-5.4"/><path d="M14 8.5c1 .2 1.6.9 1.8 1.8" />',
  warmth: '<path d="M12 21c-3.9 0-6.5-2.7-6.5-6.2 0-3.5 2.6-5.3 3.6-8.8 2.6 1.6 3.4 3.8 3.3 5.5 1-.7 1.6-1.9 1.7-3.2 2.4 1.9 4.4 4.2 4.4 6.6C18.5 18.3 15.9 21 12 21z"/><path d="M12 21c-1.6 0-2.7-1.1-2.7-2.6 0-1.6 1.3-2.4 2.7-4 1.4 1.6 2.7 2.4 2.7 4 0 1.5-1.1 2.6-2.7 2.6z"/>',
  stamina: '<path d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5v8h14v-8M12 8.5v12M12 8.5c-1.5-4-6-4-5.5-1.5S12 8.5 12 8.5zM12 8.5c1.5-4 6-4 5.5-1.5S12 8.5 12 8.5z"/>',
  check: '<path d="M4.5 12.5l5 5 10-11"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/>',
  star: '<path fill="currentColor" d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>',
  starO: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>',
  fist: '<path d="M7 10.5V8a1.5 1.5 0 0 1 3 0v1M10 9V7a1.5 1.5 0 0 1 3 0v2M13 9V7.5a1.5 1.5 0 0 1 3 0V10M16 10V9a1.5 1.5 0 0 1 3 0v4.5c0 4-2.7 7-6.5 7H11c-3 0-5-2.3-5-5.2V12a1.6 1.6 0 0 1 3.2 0v1.5"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5.5a1.5 1.5 0 0 1 3 0V12M17 12V8.5a1.5 1.5 0 0 1 3 0V14c0 4-3 7-7 7h-1.3c-2.2 0-3.8-.9-5-2.5L3.4 14.3a1.6 1.6 0 0 1 2.4-2.1L8 14.5"/>',
  bag: '<path d="M5 9.5h14l-1.2 10.2a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M8.5 9.5V7a3.5 3.5 0 0 1 7 0v2.5"/><path d="M9 14h6"/>',
  scroll: '<path d="M7 4h11a2 2 0 0 1 2 2v1h-4"/><path d="M16 7v11a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18v-1H13v1a2.5 2.5 0 0 0 2.5 2.5"/><path d="M7 4a2 2 0 0 0-2 2v11M9 9h4M9 12.5h4"/>',
  anvil: '<path d="M3.5 7.5h11c0 2.5 2.5 3.5 6 3.5v1.5h-7l-1 2.5h3v3.5h-10V15h3l-1-2.5c-2.5 0-4-2-4-5z"/>',
  hammer: '<path d="M14.5 3.5l6 6-2.5 2.5-6-6z"/><path d="M12 6l-8.5 8.5a1.8 1.8 0 0 0 2.5 2.5L14.5 8.5"/>',
  pot: '<path d="M4.5 10.5h15v4a5.5 5.5 0 0 1-5.5 5.5h-4a5.5 5.5 0 0 1-5.5-5.5z"/><path d="M2.5 10.5h19M9 7c0-1 1-1.5 1-2.5M13 7c0-1 1-1.5 1-2.5"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="M12 3v18M4.8 11.5h14.4"/>',
  castle: '<path d="M3.5 21V9h3V6.5h2.5V9h1.5V5.5h3V9h1.5V6.5h2.5V9h3v12z"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>',
  up: '<path d="M12 20V5M6 11l6-6 6 6"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.5"/><path d="M12 9v6"/>',
  rune: '<path d="M8 3.5v17M8 4l7.5 4.5L8 13M8 12l8 8.5"/>',
  soul: '<path d="M12 2.5l2.3 6.2 6.2 2.3-6.2 2.3L12 19.5l-2.3-6.2-6.2-2.3 6.2-2.3z"/><path d="M19 17.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  edit: '<path d="M4 20l1-4.5L15.5 5l3.5 3.5L8.5 19z"/><path d="M13 7.5l3.5 3.5"/>',
  trash: '<path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 13.5h9l1-13.5M10 10.5v6M14 10.5v6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  skull: '<path d="M12 3a7.5 7.5 0 0 0-7.5 7.5c0 2.6 1.3 4.4 3 5.5V20h9v-4c1.7-1.1 3-2.9 3-5.5A7.5 7.5 0 0 0 12 3z"/><circle cx="9" cy="11" r="1.6"/><circle cx="15" cy="11" r="1.6"/><path d="M10.5 20v-2.5M13.5 20v-2.5"/>',
  crab: '<ellipse cx="12" cy="14" rx="6" ry="4"/><path d="M6.5 12.5 4 9.5l1.5-3M17.5 12.5l2.5-3-1.5-3M3.5 6.5l3 0M20.5 6.5l-3 0M7 17l-2.5 2.5M17 17l2.5 2.5M9.5 10.5v-2M14.5 10.5v-2"/>',
  kraken: '<path d="M7 11a5 5 0 0 1 10 0v2"/><path d="M7 11v3c0 2-1.5 3-3 3M10 13v3.5c0 1.5-1 3-2.5 3.5M14 13v3.5c0 1.5 1 3 2.5 3.5M17 13v1c0 2 1.5 3 3 3"/><circle cx="10" cy="10" r=".8" fill="currentColor"/><circle cx="14" cy="10" r=".8" fill="currentColor"/>',
  serpent: '<path d="M4 17c2-4 5-4 7-1s5 3 6-1-2-6 1-8c1.5-1 3-.5 3.5.5"/><circle cx="20" cy="7.5" r=".8" fill="currentColor"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  trident: '<path d="M12 21V6M6.5 4v4.5a5.5 5.5 0 0 0 11 0V4M12 3l-1.5 2.5h3z"/>',
  warning: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  wave: '<path d="M2.5 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 4 2M2.5 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 4 2M8 10c0-3 2-5.5 5-5.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  rope: '<path d="M6 4c4 0 4 4 8 4s4-4 4-4M6 10c4 0 4 4 8 4s4-4 4-4M6 16c4 0 4 4 8 4s4-4 4-4"/>',
  worm: '<path d="M4 15c1.5-3 4-3 5 0s3.5 3 5 0 3.5-3 5 0"/><circle cx="19.5" cy="13.5" r=".7" fill="currentColor"/>',
  arm: '<path d="M5 20c0-6 2-9 5-11l1-3.5c.3-1 1.5-1.3 2.2-.6l1.3 1.3-1.5 3c3 0 5.5 2 5.5 5.3 0 3.3-2.5 5.5-6 5.5z"/>',
  sword: '<path d="M14.5 3.5h6v6L10 20l-3.5-3.5z"/><path d="M4 14l6 6M3.5 20.5l2.5-2.5"/>',
  moneybag: '<path d="M9 7.5 7.5 4h9L15 7.5"/><path d="M9 7.5h6c3.5 2.5 5 5.5 5 8.5 0 3-2 5-5 5H9c-3 0-5-2-5-5 0-3 1.5-6 5-8.5z"/><path d="M12 11v6M10.3 12.5c0-1 3.4-1.2 3.4.3 0 1.5-3.4 1-3.4 2.5 0 1.3 3.4 1.2 3.4.2"/>',
  feather: '<path d="M20 4C11 4 6 9 5 19M20 4c0 8-5 13-13 13M10 14h5M13 11h4"/>',
  sick: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 10h1.5M14 10h1.5M8.5 16c1.2-1.2 5.8-1.2 7 0"/>',
  clover: '<path d="M12 12c-4-.5-5.5-5-2.8-6.5S12 8 12 12zM12 12c.5-4 5-5.5 6.5-2.8S16 12 12 12zM12 12c4 .5 5.5 5 2.8 6.5S12 16 12 12zM12 12c-.5 4-5 5.5-6.5 2.8S8 12 12 12z"/>',
  cold: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 4l2.5 2 2.5-2M9.5 20l2.5-2 2.5 2"/>',
  feast: '<path d="M12 2.5l1.8 4.7 4.7 1.8-4.7 1.8L12 15.5l-1.8-4.7-4.7-1.8 4.7-1.8z"/><path d="M18.5 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
  horn: '<path d="M4 6c2 9 7 13 14 13l2.5-3C14 15 10 11 8.5 4.5z"/><path d="M6 10l4-1.5M8.5 14l4.5-1.5"/>',
  axe: '<path d="M7 21 16.5 6.5"/><path d="M13 3.5c3 0 6.5 2.5 7.5 6-2.8 1.5-6.6.7-8.5-2z"/>',
  rod: '<path d="M4 20 18 4M18 4v9.5"/><path d="M18 13.5a2 2 0 1 1-2 2"/>',
  bow: '<path d="M6 3c8 2 13 7 15 15"/><path d="M6 3l15 15M3 21l8-8"/>',
  spear: '<path d="M4 20 16 8"/><path d="M15 3.5l5.5 5.5-4 1.5-3-3z"/>',
  boat: '<path d="M3 15h18l-2.5 5h-13z"/><path d="M12 15V3l6 9h-6"/>',
  fire: '<path d="M12 21c-3.9 0-6.5-2.7-6.5-6.2 0-3.5 2.6-5.3 3.6-8.8 2.6 1.6 3.4 3.8 3.3 5.5 1-.7 1.6-1.9 1.7-3.2 2.4 1.9 4.4 4.2 4.4 6.6C18.5 18.3 15.9 21 12 21z"/>',
  fish: '<path d="M3 12c3-4.5 8-6 12-4.5L20 4.5v15l-5-3c-4 1.5-9 0-12-4.5z"/><circle cx="8" cy="11" r=".9" fill="currentColor"/>',
  person: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20.5c0-4 3-6.5 7-6.5s7 2.5 7 6.5"/>',
  map: '<path d="M3.5 6.5 9 4l6 2.5 5.5-2.5v13.5L15 20l-6-2.5L3.5 20z"/><path d="M9 4v13.5M15 6.5V20"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8.5-8.5M16.5 6.5l2.5 2.5M14 9l2 2"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/>',
};
export const svg = (n, cls = '') => `<svg class="si ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.feast}</svg>`;

// ---------- Vignettes 3D des objets ----------
const L = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
const tint = (o, c, k = .55) => { o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color = new THREE.Color(m.material.color || 0xffffff).lerp(new THREE.Color(c), k); } }); return o; };
function ore(c, em = 0) { const g = new THREE.Group(); const rock = spawnCentered('SM_Rock_01_A'); rock.scale.setScalar(.6); g.add(rock); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.16 + (i % 2) * .06, 0), new THREE.MeshLambertMaterial({ color: c, flatShading: true, emissive: em, emissiveIntensity: em ? .7 : 0 })); m.position.set(Math.cos(i * 1.3) * .28, .25 + (i % 3) * .08, Math.sin(i * 1.3) * .28); m.rotation.set(i, i * 2, 0); g.add(m); } return g; }
function log(c) { const m = spawnCentered('SM_Wood_Pile_01_A'); return c ? tint(m, c, .45) : m; }
function feather() { const g = new THREE.Group(); const v = new THREE.Mesh(new THREE.ConeGeometry(.18, 1, 4), L(0xf2efe6)); v.scale.z = .25; v.rotation.z = .5; g.add(v); const q = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1.2, 4), L(0x8a7a6a)); q.rotation.z = .5; g.add(q); return g; }
function bone() { const g = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .8, 6), L(0xf0e8d6)); sh.rotation.z = 1.2; g.add(sh); for (const s of [-1, 1]) for (const t of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.09, 6, 5), L(0xf0e8d6)); b.position.set(s * .37 * Math.cos(.37) + t * .05, s * .37 * Math.sin(.37) * -1 + t * .05, 0); g.add(b); } return g; }
function amulet(c) { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TorusGeometry(.4, .02, 6, 24), L(0x8a6a3a))); const p = new THREE.Mesh(new THREE.BoxGeometry(.22, .3, .06), new THREE.MeshLambertMaterial({ color: c, flatShading: true, emissive: c, emissiveIntensity: .3 })); p.position.y = -.42; g.add(p); const h = new THREE.Mesh(new THREE.BoxGeometry(.3, .08, .07), L(c)); h.position.y = -.3; g.add(h); return g; }
const food = k => G.makeFood ? G.makeFood(k) : new THREE.Group();
const fish = (r, i) => buildFish(speciesSpec(0, r, i));
const B = {
  // ressources
  bois: () => log(), bouleau: () => log(0xf4f0e0), chene: () => log(0xa080ff), ygg: () => log(0xffd860),
  pierre: () => spawnCentered('SM_Rock_01_A'), fer: () => ore(0xb0683a), argent: () => ore(0xdfe6ee, 0x223344), or: () => ore(0xffcc33, 0x553300), cristal: () => ore(0x9a7bff, 0x5a2cff),
  baie: () => food('baie'), champi: () => spawnCentered('SM_Mushroom_02_A'), miel: () => tint(spawnCentered('SM_Pot_01_A'), 0xffb830, .5), plume: feather,
  os: bone, cuir: () => tint(spawnCentered('SM_Fur_01_A'), 0x7a4a26, .6), fourrure: () => spawnCentered('SM_Fur_02_A'), viande: () => spawnCentered('SM_Food_Meat_01'),
  // nourriture
  poisson_cru: () => food('poisson_cru'), poisson_grille: () => food('poisson_grille'), brochette: () => food('brochette'), ragout: () => food('ragout'), saumon_fume: () => food('saumon_fume'), tourte: () => food('tourte'), soupe_abysses: () => food('soupe_abysses'), hydromel: () => spawnCentered('SM_Horn_01'),
  // équipement
  manteau: () => spawnCentered('SM_Fur_02_A'), armure_cuir: () => tint(spawnCentered('WP_Sheild_01_A'), 0x8a5a2a, .5), armure_fer: () => tint(spawnCentered('WP_Sheild_04_A'), 0xb8c0c8, .4), armure_rune: () => tint(spawnCentered('WP_Sheild_08_A'), 0x9a7bff, .4),
  casque_os: () => tint(spawnCentered('SM_Helmet_03_A'), 0xf0e8d6, .6), casque_fer: () => spawnCentered('SM_Helmet_01_A'), cape_corbeau: () => tint(spawnCentered('SM_Fur_01_A'), 0x22222a, .75), cape_fourrure: () => tint(spawnCentered('SM_Fur_01_A'), 0xc8a070, .4),
  amu_mjol: () => amulet(0xd8b040), amu_thor: () => amulet(0x7ad8ff),
  // outils & recettes
  t_arme: () => spawnCentered('WP_Axe_01_A'), t_grappin: () => { const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, 2, 6), L(0x7a5230)); r.rotation.z = .6; g.add(r); const h = new THREE.Mesh(new THREE.TorusGeometry(.18, .04, 6, 12, Math.PI * 1.4), L(0xb8c0c8)); h.position.set(.6, -.9, 0); g.add(h); return g; },
  t_arc: () => spawnCentered('WP_Bow_01_A'), t_lance: () => spawnCentered('WP_Spear_01'),
  up1: () => tint(spawnCentered('WP_Axe_03_A'), 0xb8c0c8, .3), up2: () => tint(spawnCentered('WP_Axe_05_A'), 0x9aa8b8, .4), up3: () => tint(spawnCentered('WP_Axe_09_A'), 0x9a7bff, .45),
  lanterne: () => spawnCentered('SM_Lamp_01'), feu: () => spawnCentered('SM_Firepit_01'),
  appat_ver: () => spawnCentered('SM_Bucket_01'), appat_viande: () => spawnCentered('SM_Food_Meat_01'), leurre: () => ore(0x7ad8ff, 0x2a8aff),
  voile: () => spawnCentered('SM_Boat_01_A'), coque: () => spawnCentered('SM_Wood_Pile_01_A'), cale: () => spawnCentered('SM_Crate_01'),
  fishIcon: () => fish(1, 4), fishRare: () => fish(3, 2), fishAbyss: () => buildFish(speciesSpec(5, 2, 1)),
  chest: () => spawnCentered('SM_Treasure_Chest_01_A'), coins: () => spawnCentered('SM_Money_Bag_01'),
};
const RECIPE_ICON = { hache: 't_arme', grappin: 't_grappin', lance: 't_lance', arc: 't_arc', hache_fer: 'up1', hache_acier: 'up2', hache_rune: 'up3' };
export function itemURL(key) { key = RECIPE_ICON[key] || key; const b = B[key]; if (!b) return ''; return iconFor('ico_' + key, b); }
export function ico(key, cls = '') { const u = itemURL(key); return u ? `<img class="ico ${cls}" src="${u}" alt="">` : svg('feast', cls); }
