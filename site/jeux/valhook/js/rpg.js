// VALHOOK — RPG & survie : ressources, nourriture, craft, équipement, compétences, quêtes, faim/chaleur/endurance
import { G, emit, on, rand, pick, clamp, fmt } from './core.js';
import { sfx } from './audio.js';
import { ico, svg, itemURL as itemIconURL } from './icons.js';

// ---------- Ressources ----------
export const RES = {
  bois: { n: 'Bois' }, bouleau: { n: 'Bouleau' }, chene: { n: 'Chêne runique' }, ygg: { n: 'Bois d\'Yggdrasil' },
  pierre: { n: 'Pierre' }, fer: { n: 'Minerai de fer' }, argent: { n: 'Argent' }, or: { n: 'Pépite d\'or' }, cristal: { n: 'Cristal runique' },
  baie: { n: 'Baies' }, champi: { n: 'Champignon' }, miel: { n: 'Miel' }, plume: { n: 'Plume' },
  os: { n: 'Os' }, cuir: { n: 'Cuir' }, fourrure: { n: 'Fourrure' }, viande: { n: 'Viande crue' },
};
// ---------- Nourriture ----------
export const FOODS = {
  baie: { n: 'Baies', hunger: 8, raw: true },
  champi: { n: 'Champignon cru', hunger: 10, raw: true, poison: .25 },
  viande: { n: 'Viande crue', hunger: 12, raw: true, poison: .4 },
  poisson_cru: { n: 'Poisson cru', hunger: 14, raw: true, poison: .3 },
  poisson_grille: { n: 'Poisson grillé', hunger: 30, warm: 10 },
  brochette: { n: 'Brochette viking', hunger: 42, buff: { id: 'force', t: 180, n: 'Force +20 %' } },
  ragout: { n: 'Ragoût de morue', hunger: 55, warm: 40, buff: { id: 'chaud', t: 240, n: 'Chaleur protégée' } },
  saumon_fume: { n: 'Saumon fumé', hunger: 35, buff: { id: 'chance', t: 300, n: 'Chance de pêche +25 %' } },
  tourte: { n: 'Tourte aux baies', hunger: 38, buff: { id: 'endurance', t: 150, n: 'Endurance infinie' } },
  soupe_abysses: { n: 'Soupe des abysses', hunger: 70, warm: 50, buff: { id: 'tout', t: 300, n: 'Tous les bonus' } },
  hydromel: { n: 'Corne d\'hydromel', hunger: 10, drink: true, buff: { id: 'hydromel', t: 40, n: 'Hydromel : vitesse, force, chance' } },
};
export const COOK = [
  { id: 'poisson_grille', need: { poisson: 1 }, t: 1.2 },
  { id: 'brochette', need: { viande: 1 }, t: 1.4 },
  { id: 'ragout', need: { poisson: 2, champi: 1 }, t: 2 },
  { id: 'saumon_fume', need: { poissonRare: 1 }, t: 2 },
  { id: 'tourte', need: { baie: 3, miel: 1 }, t: 1.8 },
  { id: 'soupe_abysses', need: { poissonAbysses: 1, cristal: 1 }, t: 2.2 },
  { id: 'hydromel', need: { miel: 2 }, t: 1.6 },
];
// ---------- Craft (établi) ----------
export const EQUIP = {
  manteau: { n: 'Manteau de fourrure', slot: 'corps', warm: .6 },
  armure_cuir: { n: 'Armure de cuir', slot: 'corps', def: .15, warm: .2 },
  armure_fer: { n: 'Armure de fer', slot: 'corps', def: .35, warm: .1 },
  armure_rune: { n: 'Armure runique', slot: 'corps', def: .5, warm: .5 },
  casque_os: { n: 'Casque en os', slot: 'tete', def: .08 },
  casque_fer: { n: 'Casque de fer', slot: 'tete', def: .15, warm: .05 },
  cape_corbeau: { n: 'Cape du corbeau', slot: 'cape', stam: .4 },
  cape_fourrure: { n: 'Cape de fourrure', slot: 'cape', warm: .3 },
  amu_mjol: { n: 'Amulette de Mjölnir', slot: 'amulette', luck: .15 },
  amu_thor: { n: 'Amulette de Thor', slot: 'amulette', dmg: .2 },
};
export const RECIPES = [
  { id: 'hache', cat: 'Outils', n: 'Hache', d: 'Ta hache, avec ton skin équipé. Coupe le bois, mine la pierre et le fer. Se fabrique à la main.', need: { bois: 3, pierre: 2 }, give: 'arme', hand: true },
  { id: 'grappin', cat: 'Outils', n: 'Grappin de pêche', d: 'Lance-le dans l\'eau pour pêcher. Se fabrique à la main.', need: { bois: 5 }, give: 'grappin', hand: true },
  { id: 'lance', cat: 'Outils', n: 'Lance de chasse', d: 'Se lance avec force. Parfaite pour la chasse et les trick shots.', need: { bois: 6, fer: 3 }, give: 'lance' },
  { id: 'arc', cat: 'Outils', n: 'Arc', d: 'Tire de loin. L\'arme reine des trick shots.', need: { bois: 8, plume: 3, cuir: 1 }, give: 'arc' },
  { id: 'hache_fer', cat: 'Outils', n: 'Hache → fer', d: 'Améliore ta hache : coupe le bouleau, mine l\'argent', need: { bois: 10, fer: 5 }, tool: 1 },
  { id: 'hache_acier', cat: 'Outils', n: 'Hache → acier', d: 'Améliore ta hache : coupe le chêne runique, mine l\'or', need: { bouleau: 15, argent: 8, fer: 3 }, tool: 2 },
  { id: 'hache_rune', cat: 'Outils', n: 'Hache → runique', d: 'Améliore ta hache : coupe l\'Yggdrasil, mine le cristal', need: { chene: 10, or: 5, cristal: 3 }, tool: 3 },
  { id: 'lanterne', cat: 'Outils', n: 'Lanterne', d: 'Éclaire la nuit et réchauffe un peu', need: { fer: 3, miel: 2, bois: 1 }, unique: true },
  { id: 'feu', cat: 'Survie', n: 'Feu de camp', d: 'Pose-le avec [G] : chaleur et cuisine. Se fabrique à la main.', need: { bois: 5, pierre: 3 }, stack: true, hand: true },
  { id: 'manteau', cat: 'Vêtements', need: { fourrure: 4, cuir: 2 }, equip: true },
  { id: 'armure_cuir', cat: 'Vêtements', need: { cuir: 8, os: 2 }, equip: true },
  { id: 'armure_fer', cat: 'Vêtements', need: { cuir: 6, fer: 10 }, equip: true },
  { id: 'armure_rune', cat: 'Vêtements', need: { fourrure: 6, argent: 8, cristal: 4 }, equip: true },
  { id: 'casque_os', cat: 'Vêtements', need: { os: 6, cuir: 2 }, equip: true },
  { id: 'casque_fer', cat: 'Vêtements', need: { fer: 8, cuir: 1 }, equip: true },
  { id: 'cape_corbeau', cat: 'Vêtements', need: { plume: 10, cuir: 3 }, equip: true },
  { id: 'cape_fourrure', cat: 'Vêtements', need: { fourrure: 6 }, equip: true },
  { id: 'amu_mjol', cat: 'Vêtements', need: { or: 3, cristal: 1 }, equip: true },
  { id: 'amu_thor', cat: 'Vêtements', need: { cristal: 2, argent: 4 }, equip: true },
  { id: 'appat_ver', cat: 'Pêche', n: 'Appâts aux vers ×10', d: 'Chance +10 % par lancer', need: { baie: 2, champi: 1 }, bait: { id: 'ver', n: 10, luck: .1 } },
  { id: 'appat_viande', cat: 'Pêche', n: 'Appâts de viande ×5', d: 'Plus de créatures, prises plus lourdes', need: { viande: 1 }, bait: { id: 'viande', n: 5, luck: .05, value: .3 } },
  { id: 'leurre', cat: 'Pêche', n: 'Leurres lumineux ×10', d: 'Chance +35 % par lancer', need: { cristal: 1, argent: 2 }, bait: { id: 'leurre', n: 10, luck: .35 } },
  { id: 'voile', cat: 'Bateau', n: 'Voile renforcée', d: 'Drakkar +25 % de vitesse', need: { bouleau: 10, cuir: 6, fer: 4 }, unique: true },
  { id: 'coque', cat: 'Bateau', n: 'Coque blindée', d: 'Plus d\'à-coups en touchant les rochers, +10 % vitesse', need: { chene: 20, fer: 10 }, unique: true },
  { id: 'cale', cat: 'Bateau', n: 'Coffre de cale', d: '+8 places dans le sac', need: { bois: 15, fer: 5 }, unique: true },
];
export const RECIPE_BY_ID = Object.fromEntries(RECIPES.map(r => [r.id, r]));
for (const r of RECIPES) if (r.equip) { r.n = EQUIP[r.id].n; const e = EQUIP[r.id]; r.d = [e.def && `Défense +${e.def * 100} %`, e.warm && `Froid −${e.warm * 100} %`, e.stam && `Endurance +${e.stam * 100} %`, e.luck && `Chance +${e.luck * 100} %`, e.dmg && `Dégâts +${e.dmg * 100} %`].filter(Boolean).join(' · '); }

// ---------- Compétences ----------
export const SKILLS = {
  peche: { n: 'Pêche', b: 'Chance de rareté +2 %/niv.' }, bucheron: { n: 'Bûcheronnage', b: 'Coupe +8 %/niv., bûches bonus' },
  minage: { n: 'Minage', b: 'Minage +8 %/niv., minerai bonus' }, chasse: { n: 'Chasse', b: 'Butin de chasse +10 %/niv.' },
  cuisine: { n: 'Cuisine', b: 'Nourriture +6 %/niv.' }, combat: { n: 'Combat', b: 'Dégâts +3 %/niv.' }, navigation: { n: 'Navigation', b: 'Vitesse du drakkar +2 %/niv.' },
};
// icônes : vignettes 3D (objets) et pictogrammes (compétences), calculées à l'affichage
const defIco = (obj, fn) => { for (const k in obj) Object.defineProperty(obj[k], 'i', { get: () => fn(k, obj[k]), configurable: true }); };
defIco(RES, k => ico(k)); defIco(FOODS, k => ico(k)); defIco(EQUIP, k => ico(k));
for (const r of RECIPES) Object.defineProperty(r, 'i', { get: () => ico(r.id), configurable: true });
const SKI = { peche: 'rod', bucheron: 'axe', minage: 'hammer', chasse: 'bow', cuisine: 'pot', combat: 'sword', navigation: 'boat' };
defIco(SKILLS, k => svg(SKI[k]));
const skXP = l => Math.floor(40 * Math.pow(l, 1.6));
export function skill(id) { return G.slot ? (G.slot.skills[id]?.l || 1) : 1; }
export function addSkill(id, xp) {
  if (!G.slot) return; const s = G.slot.skills[id] ||= { l: 1, xp: 0 }; s.xp += xp;
  while (s.xp >= skXP(s.l)) { s.xp -= skXP(s.l); s.l++; emit('toast', `${SKILLS[id].i} <b>${SKILLS[id].n}</b> niveau ${s.l}`, 'good'); sfx('levelup'); emit('skillUp', id, s.l); }
}
export const skillProgress = id => { const s = G.slot?.skills[id] || { l: 1, xp: 0 }; return { l: s.l, p: s.xp / skXP(s.l) }; };

// ---------- État ----------
export function ensureRPG(S) {
  S.res ||= {}; S.food ||= {}; S.equip ||= {}; S.owned ||= {}; S.tools ||= { tier: 0 }; S.skills ||= {}; S.quests ||= []; S.bait ||= null; S.buffs ||= {};
  S.surv ||= { hunger: 100, warmth: 100, stam: 100 }; S.day ??= .3; S.spawn ||= null; S.questDone ||= 0;
  if (!S.quests.length) for (let i = 0; i < 4; i++) S.quests.push(newQuest());
  if (!S.tools.has) {
    // anciennes parties : on garde tout ; nouvelle partie : on commence à mains nues
    const old = (S.catches || 0) > 0 || (S.totalGold || 0) > 0;
    S.tools.has = { arme: old, grappin: old, arc: old, lance: old };
    S.hotbar = old ? ['grappin', 'arme', 'arc', 'lance', 'f:poisson_grille', null] : [null, null, null, null, null, null];
  }
  S.hotbar ||= [null, null, null, null, null, null];
}
// ---------- Inventaire / barre d'action ----------
export const TOOLS = { arme: { n: 'Hache', skin: 'arme' }, grappin: { n: 'Grappin', skin: 'grappin' }, arc: { n: 'Arc', skin: 'arc' }, lance: { n: 'Lance', skin: 'lance' } };
defIco(TOOLS, k => ico('t_' + k));
export function foodCount(k) {
  const S = G.slot; if (!S) return 0;
  if (k === 'poisson_cru') return S.bag.filter(i => i.kind === 'fish').length;
  if (FOODS[k]?.raw) return S.res[k] || 0;
  return S.food[k] || 0;
}
export function itemCount(id) { if (!id) return 0; if (id.startsWith('f:')) return foodCount(id.slice(2)); return G.slot?.tools?.has?.[id] ? 1 : 0; }
// ce que la main tient pour un emplacement (−1 = poings)
export function slotKind(i) {
  const id = i >= 0 ? G.slot?.hotbar?.[i] : null; if (!id) return { kind: 'poings' };
  if (id.startsWith('f:')) return foodCount(id.slice(2)) > 0 ? { kind: 'hydromel', food: id.slice(2) } : { kind: 'poings', empty: id };
  return G.slot.tools.has[id] ? { kind: id } : { kind: 'poings' };
}
export function setHotbar(i, id) {
  const H = G.slot.hotbar; if (id) for (let j = 0; j < H.length; j++) if (H[j] === id) H[j] = null;
  H[i] = id || null; emit('hotbarChanged');
}
export function autoPlace(id) { const H = G.slot?.hotbar; if (!H || H.includes(id)) return; const j = H.indexOf(null); if (j >= 0) { H[j] = id; emit('hotbarChanged'); } }
export function addRes(id, n = 1, silent) { const S = G.slot; S.res[id] = (S.res[id] || 0) + n; if (!silent) emit('res', id, n); emit('gather', id, n); }
export function hasNeed(need) { const S = G.slot; for (const k in need) if (countOf(k) < need[k]) return false; return true; }
export function countOf(k) {
  const S = G.slot;
  if (k === 'poisson') return S.bag.filter(i => i.kind === 'fish').length;
  if (k === 'poissonRare') return S.bag.filter(i => i.kind === 'fish' && i.r >= 2).length;
  if (k === 'poissonAbysses') return S.bag.filter(i => i.zone === 5 || (i.id && i.id.startsWith('f_5'))).length;
  return S.res[k] || 0;
}
function takeNeed(need) {
  const S = G.slot;
  for (const k in need) {
    let n = need[k];
    if (k.startsWith('poisson')) {
      const ok = k === 'poisson' ? (i => i.kind === 'fish') : k === 'poissonRare' ? (i => i.kind === 'fish' && i.r >= 2) : (i => i.zone === 5 || (i.id && i.id.startsWith('f_5')));
      const list = S.bag.filter(ok).sort((a, b) => a.value - b.value).slice(0, n); S.bag = S.bag.filter(i => !list.includes(i));
    } else S.res[k] -= n;
  }
}
export const needLabel = k => k === 'poisson' ? `${ico('fishIcon', 'sm')} Poisson` : k === 'poissonRare' ? `${ico('fishRare', 'sm')} Poisson rare+` : k === 'poissonAbysses' ? `${ico('fishAbyss', 'sm')} Prise des abysses` : `${ico(k, 'sm')} ${RES[k].n}`;

export function craft(id) {
  const r = RECIPE_BY_ID[id]; const S = G.slot;
  if (r.give && S.tools.has[r.give]) return emit('toast', 'Déjà fabriqué', 'warn');
  if (r.tool && !S.tools.has.arme) return emit('toast', 'Fabrique d\'abord ta hache', 'warn');
  if (r.tool && S.tools.tier >= r.tool) return emit('toast', 'Tu as déjà mieux', 'warn');
  if (r.unique && S.owned[id]) return emit('toast', 'Déjà fabriqué', 'warn');
  if (r.equip && S.owned[id]) { equip(id); return; }
  if (!hasNeed(r.need) && !G.settings.testMoney) { sfx('error'); return emit('toast', 'Il te manque des matériaux', 'warn'); }
  if (!G.settings.testMoney) takeNeed(r.need);
  if (r.give) { S.tools.has[r.give] = true; autoPlace(r.give); emit('toolGot', r.give); }
  else if (r.tool) { S.tools.tier = r.tool; }
  else if (r.bait) { S.baitStock ||= {}; S.baitStock[r.bait.id] = (S.baitStock[r.bait.id] || 0) + r.bait.n; S.bait = r.bait.id; }
  else if (r.stack) S.owned[id] = (S.owned[id] || 0) + 1;
  else { S.owned[id] = true; if (r.equip) equip(id); }
  sfx('build'); emit('crafted', id); addSkill('combat', 0);
  if (r.stack || r.bait) emit('toast', `${r.i} <b>${r.n}</b> fabriqué`, 'good');
  else emit('unlock', { kind: 'Fabriqué à l\'établi', title: r.n.toUpperCase(), sub: r.d, img: itemIconURL(r.id), color: '#ffcf6a' });
}
export function equip(id) { const e = EQUIP[id]; G.slot.equip[e.slot] = G.slot.equip[e.slot] === id ? null : id; sfx('equip'); emit('equipChanged'); }
export function stat(k) { let v = 0; for (const s in G.slot?.equip || {}) { const id = G.slot.equip[s]; if (id && EQUIP[id][k]) v += EQUIP[id][k]; } return v; }

export function cook(id) {
  const r = COOK.find(c => c.id === id); if (!hasNeed(r.need) && !G.settings.testMoney) { sfx('error'); return emit('toast', 'Il te manque des ingrédients', 'warn'); }
  if (!G.settings.testMoney) takeNeed(r.need);
  G.slot.food[id] = (G.slot.food[id] || 0) + 1; addSkill('cuisine', 12); emit('cooked', id); sfx('build');
  if (!G.slot.hotbar.some(h => h && h.startsWith('f:') && foodCount(h.slice(2)) > 0)) autoPlace('f:' + id);
}
export const BAITS = { ver: { n: 'Vers', luck: .1 }, viande: { n: 'Viande', luck: .05, value: .3 }, leurre: { n: 'Leurre lumineux', luck: .35 } };
export function useBait() {
  const S = G.slot; if (!S || !S.bait) return null; const st = S.baitStock || {};
  if (!st[S.bait]) { S.bait = Object.keys(st).find(k => st[k] > 0) || null; if (!S.bait) return null; }
  st[S.bait]--; return BAITS[S.bait];
}

// ---------- Manger ----------
export function bestFood() {
  const S = G.slot; if (!S) return null; const have = Object.keys(S.food).filter(k => S.food[k] > 0);
  const raw = ['baie', 'champi', 'viande'].filter(k => (S.res[k] || 0) > 0);
  const all = [...have.map(k => ({ k, src: 'food' })), ...raw.map(k => ({ k, src: 'res' }))];
  if (!all.length) return null;
  all.sort((a, b) => (FOODS[b.k].hunger + (FOODS[b.k].raw ? -20 : 0)) - (FOODS[a.k].hunger + (FOODS[a.k].raw ? -20 : 0)));
  return all[0];
}
export function eat(choice) {
  const S = G.slot; const c = choice || bestFood(); if (!c || foodCount(c.k) <= 0) { emit('toast', 'Plus rien de ça à manger !', 'warn'); sfx('error'); return false; }
  const f = FOODS[c.k];
  if (c.k === 'poisson_cru') { const fish = S.bag.filter(i => i.kind === 'fish').sort((a, b) => a.value - b.value)[0]; S.bag.splice(S.bag.indexOf(fish), 1); }
  else if (f.raw) S.res[c.k]--; else S.food[c.k]--;
  const mult = 1 + (skill('cuisine') - 1) * .06;
  S.surv.hunger = clamp(S.surv.hunger + f.hunger * mult, 0, 100);
  if (f.warm) S.surv.warmth = clamp(S.surv.warmth + f.warm, 0, 100);
  if (f.buff) { S.buffs[f.buff.id] = f.buff.t; emit('toast', `${f.i} ${f.buff.n}`, 'good'); }
  if (f.poison && Math.random() < f.poison) { S.buffs.malade = 45; emit('toast', `${svg('sick')} Tu es malade : la faim baisse plus vite`, 'warn'); }
  sfx('drink'); emit('ate', c.k); return true;
}

// ---------- Survie ----------
export const buff = id => (G.slot?.buffs[id] || 0) > 0 || (id !== 'malade' && (G.slot?.buffs.tout || 0) > 0);
export function updateSurvival(dt, ctx) {
  const S = G.slot; if (!S) return; const sv = S.surv;
  for (const k in S.buffs) { S.buffs[k] -= dt; if (S.buffs[k] <= 0) delete S.buffs[k]; }
  if (ctx.paused) return;
  // faim : ~14 min pour se vider, plus vite en courant ou malade
  sv.hunger = Math.max(0, sv.hunger - dt * (100 / 840) * (ctx.sprint ? 1.8 : 1) * (buff('malade') ? 2.5 : 1));
  // chaleur
  let cold = 0;
  if (ctx.night) cold += 1.2; if (ctx.zone === 1) cold += 1.6; if (ctx.inWater) cold += 3; if (ctx.zone === 3) cold -= 2; if (ctx.raining) cold += .8;
  const prot = clamp(stat('warm') + (buff('chaud') ? .6 : 0) + (ctx.lantern ? .15 : 0), 0, .9);
  if (ctx.nearFire || ctx.indoors) sv.warmth = Math.min(100, sv.warmth + dt * 9);
  else if (cold > 0) sv.warmth = Math.max(0, sv.warmth - dt * cold * .9 * (1 - prot));
  else sv.warmth = Math.min(100, sv.warmth + dt * 2.5);
  // endurance
  const stamMax = 100 * (1 + stat('stam'));
  if (buff('endurance')) sv.stam = stamMax;
  else if (ctx.sprint) sv.stam = Math.max(0, sv.stam - dt * 14); else sv.stam = Math.min(stamMax, sv.stam + dt * (ctx.moving ? 12 : 22));
  // dégâts quand on a faim ou froid
  let hurt = 0; if (sv.hunger <= 0) hurt += 2.5; if (sv.warmth <= 0) hurt += 3.5;
  if (hurt) ctx.damage(hurt * dt);
  // alertes
  S._warnT = (S._warnT || 0) - dt;
  if (S._warnT <= 0) {
    if (sv.hunger < 20) { emit('toast', `${svg('hunger')} Tu as faim ! Mets de la nourriture dans ta barre [${(G.settings.keys.sac || '').replace('Key', '')}] et mange-la (clic gauche)`, 'warn'); S._warnT = 25; }
    else if (sv.warmth < 25) { emit('toast', `${svg('cold')} Tu gèles ! Trouve un feu ou entre dans une maison`, 'warn'); S._warnT = 25; }
  }
}
export function spendStam(n) { const sv = G.slot?.surv; if (!sv) return true; if (buff('endurance')) return true; if (sv.stam < n * .5) return false; sv.stam = Math.max(0, sv.stam - n); return true; }

// ---------- Quêtes ----------
const QT = [
  { t: 'gather', res: 'bois', n: [10, 25], txt: n => `Coupe ${n} bûches de bois`, giver: 'Brokk' },
  { t: 'gather', res: 'pierre', n: [8, 20], txt: n => `Mine ${n} pierres`, giver: 'Brokk' },
  { t: 'gather', res: 'fer', n: [5, 12], txt: n => `Rapporte ${n} minerais de fer`, giver: 'Brokk' },
  { t: 'gather', res: 'baie', n: [6, 15], txt: n => `Cueille ${n} baies`, giver: 'Völva' },
  { t: 'gather', res: 'cuir', n: [3, 8], txt: n => `Récupère ${n} cuirs à la chasse`, giver: 'Jarl Sigrid' },
  { t: 'catch', r: 0, n: [5, 12], txt: n => `Pêche ${n} poissons`, giver: 'Gunnar' },
  { t: 'catch', r: 2, n: [2, 5], txt: n => `Pêche ${n} prises rares ou mieux`, giver: 'Gunnar' },
  { t: 'cook', n: [3, 8], txt: n => `Cuisine ${n} plats`, giver: 'Völva' },
  { t: 'hunt', n: [2, 6], txt: n => `Chasse ${n} animaux`, giver: 'Jarl Sigrid' },
  { t: 'kill', n: [3, 8], txt: n => `Abats ${n} draugr ou loups`, giver: 'Jarl Sigrid' },
  { t: 'trick', n: [1, 4], txt: n => `Réussis ${n} trick shots`, giver: 'Gunnar' },
];
export function newQuest() {
  const q = pick(QT); const lvl = (G.slot?.questDone || 0); const n = Math.round(rand(q.n[0], q.n[1]) * (1 + Math.min(3, lvl * .05)));
  return { t: q.t, res: q.res, r: q.r, n, p: 0, txt: q.txt(n), giver: q.giver, gold: Math.round(200 * n * (1 + lvl * .4)), runes: 10 + Math.round(n * 2), xp: 60 + n * 15 };
}
function progress(t, match, k = 1) { const S = G.slot; if (!S) return; for (const q of S.quests) if (q.t === t && q.p < q.n && match(q)) { q.p = Math.min(q.n, q.p + k); if (q.p >= q.n) { emit('toast', `${svg('scroll')} Quête terminée : ${q.txt} — va la rendre au tableau`, 'good'); sfx('levelup'); } } }
on('gather', (id, n) => progress('gather', q => q.res === id, n));
on('caught', c => progress('catch', q => c.r >= (q.r || 0)));
on('cooked', () => progress('cook', () => true));
on('hunted', () => progress('hunt', () => true));
on('kill', () => progress('kill', () => true));
on('trickHit', () => progress('trick', () => true));
export function claimQuest(i) {
  const S = G.slot; const q = S.quests[i]; if (q.p < q.n) return;
  if (G.addGold) G.addGold(q.gold, 'quest'); else { S.gold += q.gold; S.totalGold += q.gold; } G.profile.runes += q.runes; S.questDone++;
  emit('questDone', q); S.quests[i] = newQuest(); sfx('sell');
}
