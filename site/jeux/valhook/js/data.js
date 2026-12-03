import { generateSkins } from './cosmetics.js';
// VALHOOK — données du jeu
export const CATCHES = [
  // id, nom, modèle, rareté, valeur de base, type ('item' | 'creature' | 'boss'), zone min
  { id: 'hareng', name: 'Hareng du fjord', model: 'SM_Fish_01_B', r: 0, v: 6 },
  { id: 'morue', name: 'Morue salée', model: 'SM_Fish_01_A', r: 0, v: 8 },
  { id: 'pomme', name: 'Pomme flottante', model: 'SM_Fruit_Apple_01_A', r: 0, v: 4 },
  { id: 'pain', name: 'Pain détrempé', model: 'SM_Food_Bread_01', r: 0, v: 5 },
  { id: 'pot', name: 'Pot ébréché', model: 'SM_Pot_01_A', r: 0, v: 9 },
  { id: 'caisse', name: 'Caisse échouée', model: 'SM_Crate_02_A', r: 0, v: 11 },
  { id: 'tonneau', name: 'Tonneau à la dérive', model: 'SM_Barrel_01', r: 0, v: 13 },
  { id: 'viande', name: 'Gigot perdu', model: 'SM_Food_Meat_01', r: 0, v: 10 },
  { id: 'cruche', name: 'Cruche de grès', model: 'SM_Cup_05_Jug_A', r: 1, v: 28 },
  { id: 'bouteille', name: "Bouteille d'hydromel", model: 'SM_Cup_06_Bottle_A', r: 1, v: 32 },
  { id: 'corne', name: 'Corne à boire', model: 'SM_Horn_01', r: 1, v: 38 },
  { id: 'couteau', name: 'Couteau de pêcheur', model: 'WP_Knife_01', r: 1, v: 35 },
  { id: 'fourrure', name: 'Fourrure trempée', model: 'SM_Fur_01_A', r: 1, v: 42 },
  { id: 'seau', name: 'Seau de poissons', model: 'SM_Fish_03_Bucket', r: 1, v: 46 },
  { id: 'pelle', name: 'Pelle de fossoyeur', model: 'SM_Shovel', r: 1, v: 40 },
  { id: 'crabe', name: 'Crabe géant', model: null, r: 1, v: 70, type: 'creature', creature: 'crab' },
  { id: 'casque', name: 'Casque de raider', model: 'SM_Helmet_01_A', r: 2, v: 120 },
  { id: 'cornedeguerre', name: 'Corne de guerre', model: 'SM_Horn_02', r: 2, v: 140 },
  { id: 'calice', name: 'Calice du jarl', model: 'SM_Cup_04_Chalice', r: 2, v: 155 },
  { id: 'bourse', name: "Bourse d'argent", model: 'SM_Money_Bag_01', r: 2, v: 170 },
  { id: 'dague', name: 'Dague runique', model: 'WP_Dagger_01', r: 2, v: 130 },
  { id: 'bouclier', name: 'Bouclier noyé', model: 'WP_Sheild_01_A', r: 2, v: 160 },
  { id: 'draugr', name: 'Draugr noyé', model: null, r: 2, v: 260, type: 'creature', creature: 'draugr' },
  { id: 'casquejarl', name: 'Casque du jarl', model: 'SM_Helmet_02_A', r: 3, v: 520 },
  { id: 'crane', name: 'Crâne de cerf ancien', model: 'SM_Skull_Deer_01', r: 3, v: 600 },
  { id: 'epee', name: 'Épée de Sigurd', model: 'WP_Sword_03_A', r: 3, v: 640 },
  { id: 'hacheberserk', name: 'Hache du berserker', model: 'WP_Axe_07_A', r: 3, v: 700 },
  { id: 'coffre', name: 'Coffre englouti', model: 'SM_Treasure_Chest_01_A', r: 3, v: 760 },
  { id: 'casquevalk', name: 'Casque de Valkyrie', model: 'SM_Helmet_03_A', r: 3, v: 820 },
  { id: 'tresor', name: "Trésor d'or de Fafnir", model: 'SM_Coin_Treasure_Chest_01', r: 4, v: 2600 },
  { id: 'grandcoffre', name: 'Grand coffre royal', model: 'SM_Treasure_Chest_03', r: 4, v: 3000 },
  { id: 'gungnir', name: 'Gungnir, lance d\'Odin', model: 'WP_Spear_04', r: 4, v: 3500 },
  { id: 'mjolnir', name: 'Mjölnir', model: 'WP_Hammer_03', r: 4, v: 4200 },
  { id: 'kraken', name: 'LE KRAKEN', model: null, r: 5, v: 30000, type: 'boss', boss: 'kraken' },
  { id: 'jormun', name: 'JÖRMUNGANDR', model: null, r: 5, v: 42000, type: 'boss', boss: 'serpent' },
];
export const ABYSS_CATCHES = [
  { id: 'perle', name: 'Perle des noyés', model: 'SM_Pot_05_A', tint: 'givre', r: 1, v: 60, zone: 5 },
  { id: 'lanterne', name: 'Lanterne abyssale', model: 'SM_Lamp_01', tint: 'aurore', r: 2, v: 140, zone: 5 },
  { id: 'casquenoye', name: 'Casque du noyé', model: 'SM_Helmet_02_A', tint: 'jade', r: 2, v: 160, zone: 5 },
  { id: 'coquille', name: 'Coquille d\'Ægir', model: 'SM_Basket_01', tint: 'amethyste', r: 3, v: 700, zone: 5 },
  { id: 'calicevide', name: 'Calice des profondeurs', model: 'SM_Cup_04_Chalice', tint: 'runes', r: 3, v: 820, zone: 5 },
  { id: 'ancre', name: 'Ancre du Naglfar', model: 'WP_Axe_09_B', tint: 'neant', r: 4, v: 4800, zone: 5 },
  { id: 'couronne', name: 'Couronne de Rán', model: 'SM_Helmet_03_A', tint: 'bifrost', r: 5, v: 60000, zone: 5 },
];
CATCHES.push(...ABYSS_CATCHES);
export const CATCH_BY_ID = Object.fromEntries(CATCHES.map(c => [c.id, c]));

export const ZONES = [
  { id: 0, name: 'Fjord du Village', mult: 1, cost: 0, desc: 'Des eaux calmes pour débuter.',
    sky: [0x7fb6e6, 0xe9f2f7], fog: 0xbcd6e8, water: 0x2f7fa8, sun: 0xfff1d6, luck: 0 },
  { id: 1, name: 'Mer Gelée', mult: 5, cost: 15000, desc: 'Glace, neige et casques perdus.',
    sky: [0x9fb8d6, 0xf3f8ff], fog: 0xdde8f3, water: 0x3d8fb5, sun: 0xe8f4ff, luck: .04 },
  { id: 2, name: 'Brumes de Niflheim', mult: 28, cost: 400000, desc: 'Le royaume des morts. Draugr partout.',
    sky: [0x3b4a46, 0x8ea79a], fog: 0x6f8b80, water: 0x1f4f46, sun: 0xb8ffd8, luck: .08 },
  { id: 3, name: 'Gouffre de Muspelheim', mult: 160, cost: 12e6, desc: 'Mer de lave et trésors forgés.',
    sky: [0x3a1410, 0xff8a4a], fog: 0x6a2a18, water: 0x5a1a0a, sun: 0xffb070, luck: .12 },
  { id: 4, name: 'Rivage d\'Asgard', mult: 1100, cost: 4e8, desc: 'Le Bifröst brille. Les dieux pêchent ici.',
    sky: [0x6a7cff, 0xffe6a8], fog: 0xf2dcb0, water: 0x3a9ad0, sun: 0xffe7a0, luck: .2 },
  { id: 5, name: 'Abysses de Rán', mult: 9000, cost: 6e10, desc: 'La cité engloutie de la déesse des noyés. Une cloche de plongée t\'y emmène.', abyss: true,
    sky: [0x021a2a, 0x0a4a6a], fog: 0x07324a, water: 0x0a4a6a, sun: 0x7fe8ff, luck: .3 },
];

// Bâtiments du tycoon — plots fixes dans le village
export const BUILDINGS = [
  { id: 'sechoir', name: 'Séchoir à poissons', model: 'SM_Fish_02_Rack_A', cost: 120, prod: 1.2, desc: 'Sèche tes prises et les revend tout seul.', scale: 1.6 },
  { id: 'etal', name: 'Étal du marché', model: 'SM_Tent_03_A', cost: 900, prod: 7, desc: 'Des marchands vendent pour toi.' },
  { id: 'cabane', name: 'Cabane de pêcheur', model: 'SM_Small_House_04_A', cost: 6000, prod: 38, desc: 'Des pêcheurs vikings bossent pour toi.' },
  { id: 'port', name: 'Port de pêche', model: 'SM_Boat_Fishing_01_A', cost: 42000, prod: 210, desc: 'Une barque qui remonte des prises en continu.', water: true },
  { id: 'forge', name: 'Forge du village', model: 'SM_House_01_A', cost: 300000, prod: 1300, desc: 'Les forgerons fondent l\'or des épaves.' },
  { id: 'taverne', name: 'Taverne de l\'Hydromel', model: 'SM_Village_House_01_A', cost: 2.4e6, prod: 8800, desc: 'Les guerriers dépensent leur or ici.' },
  { id: 'maisonlongue', name: 'Maison longue du Jarl', model: 'SM_Long_House_01_A', cost: 2.2e7, prod: 62000, desc: 'Le Jarl collecte l\'impôt.' },
  { id: 'tour', name: 'Tour de guet', model: 'SM_Watch_Tower_01_A', cost: 2.5e8, prod: 450000, desc: 'Repère les raids et pille les voisins.' },
  { id: 'drakkar', name: 'Flotte de drakkars', model: 'SM_Boat_01_A', cost: 3.2e9, prod: 3.6e6, desc: 'Expéditions de pillage outre-mer.', water: true },
];
export const buildCost = (b, lvl) => b.cost * Math.pow(1.15, lvl);
export const buildProd = (b, lvl) => lvl <= 0 ? 0 : b.prod * lvl * Math.pow(2, Math.floor(lvl / 25));

// Améliorations de la forge (infinies)
export const UPGRADES = [
  { id: 'corde', name: 'Corde tressée', desc: 'Tension max +12 %', base: 60, k: 1.55, icon: 'rope' },
  { id: 'moulinet', name: 'Moulinet de bronze', desc: 'Remontée +10 %', base: 80, k: 1.55, icon: 'gear' },
  { id: 'chance', name: 'Runes de chance', desc: 'Prises plus rares', base: 150, k: 1.7, icon: 'rune' },
  { id: 'appat', name: 'Appât de Loki', desc: 'Ça mord plus vite', base: 100, k: 1.6, icon: 'worm' },
  { id: 'portee', name: 'Bras de géant', desc: 'Lancer plus loin', base: 120, k: 1.6, icon: 'arm' },
  { id: 'sac', name: 'Sac en peau', desc: '+4 places dans le sac', base: 90, k: 1.8, icon: 'bag' },
  { id: 'arme', name: 'Acier trempé', desc: 'Dégâts des armes +15 %', base: 200, k: 1.65, icon: 'sword' },
  { id: 'valeur', name: 'Marchandage', desc: 'Prix de vente +8 %', base: 250, k: 1.75, icon: 'moneybag' },
];
export const upCost = (u, lvl) => Math.floor(u.base * Math.pow(u.k, lvl));

// ---------- Skins (profil) ----------
// slot: grappin | arme | gants | arc
export const SKINS = [
  { id: 'g_base', slot: 'grappin', name: 'Grappin de fer', r: 0, tint: null, hook: 0x9aa3ad, rope: 0xd8c39a },
  { id: 'g_or', slot: 'grappin', name: 'Grappin doré', r: 2, tint: 'or', hook: 0xffcf4a, rope: 0xfff0b0 },
  { id: 'g_glace', slot: 'grappin', name: 'Croc de givre', r: 2, tint: 'glace', hook: 0x9feaff, rope: 0xe8fbff },
  { id: 'g_lave', slot: 'grappin', name: 'Griffe de Surt', r: 3, tint: 'lave', hook: 0xff5a1a, rope: 0xffb07a, glow: true },
  { id: 'g_rune', slot: 'grappin', name: 'Hameçon runique', r: 4, tint: 'runique', hook: 0x9a7bff, rope: 0xc9b8ff, glow: true },
  { id: 'g_jade', slot: 'grappin', name: 'Dent de Jörmungandr', r: 5, tint: 'jade', hook: 0x5dffb0, rope: 0xbfffdf, glow: true, rainbow: true },

  { id: 'a_base', slot: 'arme', name: 'Hache de bûcheron', r: 0, model: 'WP_Axe_01_A' },
  { id: 'a_hache3', slot: 'arme', name: 'Hache de raid', r: 1, model: 'WP_Axe_03_A' },
  { id: 'a_epee1', slot: 'arme', name: 'Épée du hersir', r: 1, model: 'WP_Sword_01_A' },
  { id: 'a_hache5', slot: 'arme', name: 'Barbe du loup', r: 2, model: 'WP_Axe_05_A' },
  { id: 'a_masse', slot: 'arme', name: 'Masse de fer', r: 2, model: 'WP_Mace_01' },
  { id: 'a_marteau', slot: 'arme', name: 'Marteau de la forge', r: 2, model: 'WP_Hammer_01' },
  { id: 'a_epee5', slot: 'arme', name: 'Lame d\'Ulfberht', r: 3, model: 'WP_Sword_05' },
  { id: 'a_hache9', slot: 'arme', name: 'Hache du Jarl', r: 3, model: 'WP_Axe_09_A' },
  { id: 'a_epee7', slot: 'arme', name: 'Gram, l\'épée du dragon', r: 4, model: 'WP_Sword_07_A' },
  { id: 'a_orhache', slot: 'arme', name: 'Hache dorée', r: 4, model: 'WP_Axe_07_A', tint: 'or' },
  { id: 'a_lave', slot: 'arme', name: 'Lame de Muspel', r: 5, model: 'WP_Sword_07_A', tint: 'lave' },
  { id: 'a_rune', slot: 'arme', name: 'Hache runique d\'Odin', r: 5, model: 'WP_Axe_09_A', tint: 'runique' },

  { id: 'm_base', slot: 'gants', name: 'Gants orange', r: 0, color: 0xe8762c, sleeve: 0x4b6aa8 },
  { id: 'm_cuir', slot: 'gants', name: 'Gants de cuir', r: 1, color: 0x7a4a2a, sleeve: 0x3a3a3a },
  { id: 'm_bleu', slot: 'gants', name: 'Gants bleu glacier', r: 1, color: 0x5ab0ff, sleeve: 0xffffff },
  { id: 'm_fourrure', slot: 'gants', name: 'Gants de fourrure', r: 2, color: 0xc9b08a, sleeve: 0x6b4b2a },
  { id: 'm_os', slot: 'gants', name: 'Mains de draugr', r: 3, color: 0xa9b7a8, sleeve: 0x2a3a30 },
  { id: 'm_or', slot: 'gants', name: 'Gantelets d\'or', r: 4, color: 0xffcc44, sleeve: 0x7a1a1a, emissive: 0x553300 },
  { id: 'm_rune', slot: 'gants', name: 'Mains de Loki', r: 5, color: 0x50ff9a, sleeve: 0x1a2a6a, emissive: 0x00aa55 },

  { id: 'b_base', slot: 'arc', name: 'Arc de chasse', r: 0, model: 'WP_Bow_01_A' },
  { id: 'b_glace', slot: 'arc', name: 'Arc de Skadi', r: 3, model: 'WP_Bow_01_A', tint: 'glace' },
  { id: 'b_ombre', slot: 'arc', name: 'Arc des ombres', r: 4, model: 'WP_Bow_01_A', tint: 'ombre' },
];
SKINS.push(...generateSkins());
export const SKIN_BY_ID = Object.fromEntries(SKINS.map(s => [s.id, s]));
export const DEFAULT_SKINS = { grappin: 'g_base', arme: 'a_base', gants: 'm_base', arc: 'b_base', lance: 'l_WP_Spear_01_brut' };

// Coffres (caisses)
export const CHESTS = [
  { id: 'bois', name: 'Coffre en bois', model: 'SM_Treasure_Chest_02_A', price: 120, cur: 'runes', odds: [55, 30, 11, 3.2, .7, .1], color: '#a0703c' },
  { id: 'fer', name: 'Coffre de fer', model: 'SM_Treasure_Chest_01_A', price: 300, cur: 'runes', odds: [20, 38, 26, 12, 3.4, .6], color: '#8fa0b0' },
  { id: 'jarl', name: 'Coffre du Jarl', model: 'SM_Treasure_Chest_03', price: 750, cur: 'runes', odds: [0, 10, 40, 33, 14, 3], color: '#ffb52e' },
  { id: 'odin', name: 'Coffre d\'Odin', model: 'SM_Treasure_Chest_03', tint: 'or', price: 1600, cur: 'runes', odds: [0, 0, 15, 45, 30, 10], color: '#ff3b5c' },
];

// Passe de combat : 50 paliers
export const PASS_XP = 1000;
export const PASS_PREMIUM_PRICE = 950;
export function passRewards() {
  const out = [];
  const skinsFree = ['a_hache3', 'm_cuir', 'g_or', 'a_masse', 'm_fourrure'];
  const skinsPrem = ['a_epee1', 'm_bleu', 'a_hache5', 'g_glace', 'a_marteau', 'a_epee5', 'm_os', 'b_glace', 'a_hache9', 'g_lave', 'a_epee7', 'm_or', 'b_ombre', 'a_orhache', 'g_rune', 'a_lave', 'm_rune', 'a_rune', 'g_jade'];
  let fi = 0, pi = 0;
  for (let t = 1; t <= 50; t++) {
    const free = t % 10 === 0 ? { type: 'skin', id: skinsFree[fi++] } : t % 5 === 0 ? { type: 'chest', id: 'bois' } : t % 2 === 0 ? { type: 'runes', n: 40 } : { type: 'gold', n: 500 * t * t };
    let prem;
    if (t % 3 === 0 || t === 50 || t === 1) prem = { type: 'skin', id: skinsPrem[Math.min(pi++, skinsPrem.length - 1)] };
    else if (t % 4 === 1) prem = { type: 'chest', id: t > 30 ? 'jarl' : 'fer' };
    else prem = { type: 'runes', n: 60 + t * 2 };
    if (t === 50) prem = { type: 'skin', id: 'g_jade' };
    out.push({ tier: t, free, prem });
  }
  return out;
}

export const HOTBAR = [
  { id: 'grappin', name: 'Grappin', key: '1' },
  { id: 'arme', name: 'Arme', key: '2' },
  { id: 'arc', name: 'Arc', key: '3' },
  { id: 'lance', name: 'Lance', key: '4' },
  { id: 'hydromel', name: 'Manger', key: '5' },
  { id: 'poings', name: 'Poings', key: '6' },
];

export const DEFAULT_KEYS = {
  avancer: 'KeyW', reculer: 'KeyS', gauche: 'KeyA', droite: 'KeyD', sauter: 'Space', sprint: 'ShiftLeft',
  interagir: 'KeyE', sac: 'KeyB', inspecter: 'KeyF', passe: 'KeyP', vendre: 'KeyV', poings: 'KeyX', accroupir: 'ControlLeft', personnage: 'KeyI', quetes: 'KeyJ', feu: 'KeyG',
  chat: 'KeyT', joueurs: 'Tab',
  slot1: 'Digit1', slot2: 'Digit2', slot3: 'Digit3', slot4: 'Digit4', slot5: 'Digit5', slot6: 'Digit6',
};
export const KEY_LABELS = { avancer: 'Avancer', reculer: 'Reculer', gauche: 'Gauche', droite: 'Droite', sauter: 'Sauter', sprint: 'Courir', interagir: 'Interagir', sac: 'Sac', poings: 'Ranger (poings)', personnage: 'Personnage et artisanat', quetes: 'Quêtes', feu: 'Poser un feu de camp', accroupir: 'Se pencher / s\'accroupir', inspecter: 'Inspecter', passe: 'Passe de combat', vendre: 'Vente rapide (au marché)', chat: 'Chat en ligne', joueurs: 'Liste des joueurs', slot1: 'Barre : emplacement 1', slot2: 'Barre : emplacement 2', slot3: 'Barre : emplacement 3', slot4: 'Barre : emplacement 4', slot5: 'Barre : emplacement 5', slot6: 'Barre : emplacement 6' };

// Agrandissements de la ville : chaque palier ajoute des quartiers et multiplie la production
export const EXPANSIONS = [
  { name: 'Hameau', cost: 0, mult: 1, desc: 'Quelques cabanes au bord du fjord.' },
  { name: 'Village', cost: 2e5, mult: 3, desc: 'De nouvelles maisons sur les collines.' },
  { name: 'Bourg', cost: 2.5e7, mult: 12, desc: 'Un quartier d\'artisans et un port agrandi.' },
  { name: 'Cité du Fjord', cost: 4e9, mult: 60, desc: 'Remparts, tours et maisons longues.' },
  { name: 'Capitale du Nord', cost: 8e11, mult: 300, desc: 'Le plus grand port de Scandinavie.' },
  { name: 'Asgard-sur-Mer', cost: 2e14, mult: 1500, desc: 'Une cité digne des dieux, couverte d\'or.' },
];
