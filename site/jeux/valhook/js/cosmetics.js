// VALHOOK — génération des cosmétiques (des centaines) et des animations d'inspection
// Chaque skin = un modèle × une finition. Plus la rareté est haute, plus l'inspection est longue et folle.

export const FINISHES = [
  { id: 'brut', adj: '', r: 0 },
  { id: 'bronze', adj: 'de bronze', r: 1, color: 0xc8874a, em: 0x3a1a00, ei: .3 },
  { id: 'cuivre', adj: 'de cuivre', r: 1, color: 0xd8784a, em: 0x2a0a00, ei: .3 },
  { id: 'fernoir', adj: 'de fer noir', r: 1, color: 0x55596a, em: 0x000000, ei: 0 },
  { id: 'bouleau', adj: 'de bouleau', r: 1, color: 0xeadfc4, em: 0x221a0a, ei: .2 },
  { id: 'os', adj: 'd\'os', r: 1, color: 0xe6e0cc, em: 0x1a1a10, ei: .2 },
  { id: 'argent', adj: 'd\'argent', r: 2, color: 0xe8eef5, em: 0x445566, ei: .35 },
  { id: 'glace', adj: 'de glace', r: 2, color: 0xa8ecff, em: 0x1a6a9a, ei: .6 },
  { id: 'jade', adj: 'de jade', r: 2, color: 0x6dffb0, em: 0x007a3a, ei: .6 },
  { id: 'rubis', adj: 'de rubis', r: 2, color: 0xff4a6a, em: 0x5a0010, ei: .5 },
  { id: 'saphir', adj: 'de saphir', r: 2, color: 0x4a7aff, em: 0x001a6a, ei: .6 },
  { id: 'or', adj: 'd\'or', r: 3, color: 0xffd36b, em: 0x6b4a00, ei: .55 },
  { id: 'ombre', adj: 'des ombres', r: 3, color: 0x2c2c38, em: 0x220044, ei: .6 },
  { id: 'sang', adj: 'de sang', r: 3, color: 0xff2a2a, em: 0x5a0000, ei: .7 },
  { id: 'amethyste', adj: 'd\'améthyste', r: 3, color: 0xb06bff, em: 0x3a0a6a, ei: .7 },
  { id: 'ambre', adj: 'd\'ambre', r: 3, color: 0xffa62a, em: 0x6a3000, ei: .7 },
  { id: 'lave', adj: 'de lave', r: 4, color: 0xff7a3a, em: 0xff3a00, ei: .9, anim: 'pulse' },
  { id: 'runes', adj: 'des runes', r: 4, color: 0x9b84ff, em: 0x5a2cff, ei: 1.1, anim: 'pulse' },
  { id: 'aurore', adj: 'de l\'aurore', r: 4, color: 0x6affd8, em: 0x00ffb0, ei: .9, anim: 'aurora' },
  { id: 'givre', adj: 'du givre éternel', r: 4, color: 0xdff8ff, em: 0x7fdcff, ei: 1, anim: 'shimmer' },
  { id: 'bifrost', adj: 'du Bifröst', r: 5, color: 0xffffff, em: 0xff0000, ei: 1.2, anim: 'rainbow' },
  { id: 'ragnarok', adj: 'du Ragnarök', r: 5, color: 0xff5a1a, em: 0xff2000, ei: 1.4, anim: 'fire' },
  { id: 'valhalla', adj: 'du Valhalla', r: 5, color: 0xffe08a, em: 0xffb000, ei: 1.3, anim: 'gold' },
  { id: 'neant', adj: 'du Néant', r: 5, color: 0x3a1a5a, em: 0x8a2aff, ei: 1.3, anim: 'void' },
];
export const FINISH_BY_ID = Object.fromEntries(FINISHES.map(f => [f.id, f]));

const AXES = ['01_A', '01_B', '02_A', '02_B', '03_A', '03_B', '04_A', '04_B', '05_A', '05_B', '06_A', '06_B', '07_A', '07_B', '08_A', '08_B', '09_A', '09_B'];
const AXE_EP = ['du bûcheron', 'du colon', 'du pêcheur', 'du pillard', 'du raider', 'des fjords', 'du skald', 'du chasseur', 'du loup', 'de la meute', 'du corbeau', 'de l\'ours', 'du berserker', 'du hersir', 'du drakkar', 'du serpent', 'du jarl', 'du roi'];
const SWORDS = ['01_A', '01_B', '01_C', '02_A', '02_B', '02_C', '03_A', '03_B', '03_C', '04_A', '04_B', '04_C', '05', '06', '07_A', '07_B'];
const SWORD_EP = ['du hersir', 'du page', 'du garde', 'du marin', 'de l\'écuyer', 'du veilleur', 'de Sigurd', 'de la brume', 'du héraut', 'd\'Ulfberht', 'du nord', 'du tonnerre', 'de l\'aube', 'du dragon', 'Gram', 'Tyrfing'];
const ARMES = [
  ...AXES.map((m, i) => ({ model: 'WP_Axe_' + m, name: 'Hache ' + AXE_EP[i] })),
  ...SWORDS.map((m, i) => ({ model: 'WP_Sword_' + m, name: i >= 14 ? 'Épée ' + SWORD_EP[i] : 'Épée ' + SWORD_EP[i] })),
  ...['du forgeron', 'du tonnerre', 'de la carrière', 'du juge', 'de Thor'].map((e, i) => ({ model: 'WP_Hammer_0' + (i + 1), name: 'Marteau ' + e })),
  { model: 'WP_Mace_01', name: 'Masse du gardien' }, { model: 'WP_Mace_02', name: 'Masse de guerre' },
  ...['du chasseur', 'de l\'ombre', 'du traître', 'du serment'].map((e, i) => ({ model: 'WP_Dagger_0' + (i + 1), name: 'Dague ' + e })),
  ...['de pêcheur', 'à écailler', 'du cuisinier', 'de survie'].map((e, i) => ({ model: 'WP_Knife_0' + (i + 1), name: 'Couteau ' + e })),
];
const LANCES = ['de chasse', 'du baleinier', 'du guerrier', 'd\'Odin', 'à ailettes', 'du sanglier'].map((e, i) => ({ model: 'WP_Spear_0' + (i + 1), name: 'Lance ' + e }));
const ARCS = [
  { shape: 0, name: 'Arc court' }, { shape: 1, name: 'Arc long' }, { shape: 2, name: 'Arc recourbé' }, { shape: 3, name: 'Arc de corne' }, { shape: 4, name: 'Grand arc du nord' },
];
const GRAPPINS = [{ prongs: 3, name: 'Grappin' }, { prongs: 2, name: 'Crochet double' }, { prongs: 4, name: 'Ancre à quatre dents' }, { prongs: 5, name: 'Griffe de Fenrir' }];

function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

const GN = ['Grappin', 'Croc', 'Serre', 'Griffe', 'Harpon', 'Ancre', 'Crochet', 'Dent'];
const LN = ['Lance', 'Pique', 'Javeline', 'Épieu', 'Hallebarde', 'Trident', 'Fourche', 'Sagaie'];
const AN = ['Arc', 'Arc long', 'Arc court', 'Arc recourbé', 'Arc de guerre', 'Arc de chasse', 'Arc sifflant', 'Arc-tonnerre'];
const MN = ['Gants', 'Poings', 'Gantelets', 'Poignes'];
const EPS = ['du Corbeau', 'de Fenrir', 'du Loup gris', 'de la Valkyrie', 'du Skald', 'de Ragnar', 'de Freydis', 'du Draugr', 'de Sleipnir', 'du Kraken', 'de Hugin', 'de Munin', 'de l\'Ours', 'du Sanglier', 'de Bjorn', 'de la Tempête', 'de Ymir', 'de Tyr', 'de Heimdall', 'du Serpent', 'de Brynhild', 'd\'Ivar', 'de Lagertha', 'du Jarl rouge', 'de l\'Écume', 'des Brumes', 'du Grand Nord', 'de Skadi', 'de Loki', 'de Rollo', 'd\'Erik', 'de Sigrun'];
export function generateSkins() {
  const out = [];
  for (const f of FINISHES) {
    const suffix = f.adj ? ' ' + f.adj : '';
    for (const a of ARMES) out.push({ id: `w_${a.model}_${f.id}`, slot: 'arme', name: a.name + suffix, r: f.r, model: a.model, tint: f.r ? f.id : null, finish: f.id });
    const fi = FINISHES.indexOf(f);
    const ep = i => EPS[(i * 11 + fi * 5) % EPS.length];
    if (f.id === 'brut') out.push({ id: 'l_WP_Spear_01_brut', slot: 'lance', name: 'Lance de chasse', r: 0, model: 'WP_Spear_01', tint: null, finish: 'brut' });
    for (let i = 0; i < 8; i++) out.push({ id: `l_${f.id}_${i}`, slot: 'lance', proc: true, name: `${LN[i]} ${ep(i)}${suffix}`, r: f.r, tint: f.r ? f.id : null, finish: f.id });
    for (let i = 0; i < 8; i++) out.push({ id: `b_${f.id}_${i}`, slot: 'arc', proc: true, name: `${AN[i]} ${ep(i + 3)}${suffix}`, r: f.r, tint: f.r ? f.id : null, finish: f.id });
    for (let i = 0; i < 8; i++) out.push({ id: `g_${f.id}_${i}`, slot: 'grappin', proc: true, name: `${GN[i]} ${ep(i + 6)}${suffix}`, r: f.r, hook: f.color ?? 0x9aa3ad, rope: f.r ? lighten(f.color) : 0xd8c39a, glow: f.r >= 3, tint: f.r ? f.id : null, finish: f.id });
    if (f.r) for (let i = 0; i < 4; i++) out.push({ id: `m_${f.id}_${i}`, slot: 'gants', proc: true, name: `${MN[i]} ${ep(i + 9)}${suffix}`, r: f.r, color: i % 2 ? lightenC(f.color, .25) : f.color, emissive: f.r >= 3 ? f.em : 0, tint: f.id, finish: f.id });
  }
  out.forEach(s => s.seed = hashStr(s.id));
  return out;
}
function lightenC(c, k) { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; const L = v => Math.max(0, Math.min(255, Math.round(v * (1 - k)))); return (L(r) << 16) | (L(g) << 8) | L(b); }
function lighten(c) { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; const L = v => Math.min(255, Math.round(v + (255 - v) * .5)); return (L(r) << 16) | (L(g) << 8) | L(b); }

// ---------- Animations d'inspection ----------
// Chaque mouvement renvoie des décalages pour la main et pour l'objet selon u ∈ [0,1].
const TAU = Math.PI * 2;
const ez = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const bump = t => Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
export const MOVES = {
  present: (u, o) => { const e = bump(u); o.arm[0] -= .2 * e; o.arm[1] += .12 * e; o.arm[2] += .06 * e; o.armR[0] += .3 * e; o.armR[1] -= 1.0 * e; o.armR[2] += .4 * e; },
  turn: (u, o) => { const e = bump(u); o.arm[0] -= .18 * e; o.arm[1] += .1 * e; o.armR[1] += -1.2 * e + Math.sin(u * TAU) * .9 * e; o.armR[0] += .3 * e; },
  tilt: (u, o) => { const e = bump(u); o.arm[0] -= .15 * e; o.arm[1] += .08 * e; o.armR[2] += Math.sin(u * TAU * 2) * .6 * e; o.armR[0] += .5 * e; },
  twirl: (u, o, k) => { const e = bump(u); o.arm[0] -= .12 * e; o.arm[1] += .08 * e; o.item[3] += ez(u) * TAU * (k.n || 2); o.squeeze = .5; },
  flip: (u, o, k) => { const e = bump(u); o.arm[0] -= .15 * e; o.item[5] += ez(u) * TAU * (k.n || 1); o.armR[0] += .4 * e; },
  spin360: (u, o) => { const e = bump(u); o.arm[0] -= .2 * e; o.arm[1] += .15 * e; o.armR[2] += ez(u) * TAU; o.trail = 1; },
  toss: (u, o, k) => { const h = (k.h || .9); const p = Math.sin(Math.PI * u); o.item[1] += h * p; o.item[3] += ez(u) * TAU * (k.n || 2); o.open = u > .08 && u < .92; o.arm[1] += .05 * bump(u); o.arm[0] -= .1 * bump(u); o.trail = 1; if (u > .9) o.catchShake = 1; },
  juggle: (u, o) => { const p = Math.sin(Math.PI * u); o.item[0] -= .55 * (u < .5 ? ez(u * 2) : 1 - ez(u * 2 - 1)); o.item[1] += .45 * Math.abs(Math.sin(TAU * u)); o.item[3] += u * TAU * 2; o.open = p > .15; o.left = 1; o.trail = 1; },
  boomerang: (u, o) => { const a = u * TAU; const r = Math.sin(Math.PI * u); o.item[2] -= 4.5 * r; o.item[0] -= Math.sin(a) * 1.4 * r; o.item[1] += .6 * r; o.item[4] += u * TAU * 6; o.open = u > .06 && u < .94; o.arm[1] += .1 * bump(u * 3); o.trail = 2; },
  helico: (u, o) => { const e = bump(u); o.arm[0] -= .2 * e; o.arm[1] += .38 * e; o.arm[2] += .05 * e; o.armR[0] -= 1.2 * e; o.item[4] += ez(u) * TAU * 5; o.trail = 2; },
  slam: (u, o) => { const up = u < .45 ? ez(u / .45) : 1 - ez(Math.min(1, (u - .45) / .12)); const e = bump(u); o.arm[1] += .35 * up - .15 * (u > .57 ? 1 - (u - .57) / .43 : 0); o.armR[0] += -1.4 * up + .4 * (u > .55 ? e : 0); o.arm[0] -= .1 * e; if (u > .55 && u < .6) o.impact = 1; o.trail = 1; },
  flourish: (u, o) => { const a = u * TAU * 2; const e = bump(u); o.arm[0] += Math.sin(a) * .18 * e - .08 * e; o.arm[1] += Math.sin(a * 2) * .1 * e + .05 * e; o.armR[2] += Math.sin(a) * .9 * e; o.armR[1] += Math.cos(a) * .6 * e; o.trail = 1; },
  orbit: (u, o) => { const a = ez(u) * TAU * 2; const r = .55 * bump(u); o.item[0] += Math.cos(a) * r - r; o.item[1] += Math.sin(a) * r * .8 + .3 * bump(u); o.item[2] -= .2 * bump(u); o.item[3] += a * 2; o.open = u > .05 && u < .95; o.trail = 2; },
  levitate: (u, o) => { const e = bump(u); o.item[1] += .35 * e + Math.sin(u * TAU * 3) * .05 * e; o.item[4] += u * TAU; o.item[2] -= .15 * e; o.open = u > .05 && u < .95; o.aura = 1; o.arm[1] -= .05 * e; },
};
const POOL = [
  ['present', 'turn', 'tilt', 'flip', 'twirl'],
  ['present', 'turn', 'tilt', 'flip', 'twirl', 'toss'],
  ['turn', 'flip', 'twirl', 'toss', 'juggle', 'tilt'],
  ['twirl', 'toss', 'juggle', 'spin360', 'flourish', 'flip'],
  ['toss', 'spin360', 'flourish', 'boomerang', 'helico', 'juggle', 'orbit'],
  ['boomerang', 'helico', 'slam', 'orbit', 'levitate', 'spin360', 'toss', 'flourish'],
];
const DUR = [2.2, 3.2, 4.5, 6.5, 9, 12.5];
const COUNT = [2, 3, 4, 5, 6, 8];
// Crée l'animation unique d'un skin (graine = id du skin)
export function makeInspect(skin) {
  let s = skin.seed || 1; const rnd = () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return s / 4294967296; };
  const r = skin.r || 0; const pool = POOL[r]; const n = COUNT[r];
  const seq = [pool[Math.floor(rnd() * pool.length)]];
  while (seq.length < n) { const m = pool[Math.floor(rnd() * pool.length)]; if (m !== seq[seq.length - 1]) seq.push(m); }
  const dur = DUR[r] * (.9 + rnd() * .25);
  const ws = seq.map(() => .7 + rnd() * .6); const tot = ws.reduce((a, b) => a + b, 0);
  let acc = 0; const moves = seq.map((m, i) => { const t0 = acc / tot; acc += ws[i]; return { m, t0, t1: acc / tot, k: { n: 1 + Math.floor(rnd() * 3), h: .7 + rnd() * .6, a: .6 + rnd() * .8, d: rnd() < .5 ? -1 : 1, ax: Math.floor(rnd() * 3), sp: .75 + rnd() * .6, ph: rnd() } }; });
  return { dur, moves, r, fx: r };
}
export function evalInspect(an, t) {
  const o = { arm: [0, 0, 0], armR: [0, 0, 0], item: [0, 0, 0, 0, 0, 0], open: false, squeeze: 0, trail: 0, aura: an.r >= 5 ? 1 : 0, impact: 0, catchShake: 0, left: 0 };
  const u = t / an.dur;
  for (const mv of an.moves) {
    if (u < mv.t0 || u >= mv.t1) continue;
    // chaque mouvement est rejoué avec ses propres amplitude, sens, axe et vitesse (uniques par skin)
    const k = mv.k; let lu = (u - mv.t0) / (mv.t1 - mv.t0); lu = Math.min(1, Math.pow(lu, k.sp));
    const t = { arm: [0, 0, 0], armR: [0, 0, 0], item: [0, 0, 0, 0, 0, 0] };
    const o2 = Object.assign(Object.create(null), o, t); MOVES[mv.m](lu, o2, k);
    for (let i = 0; i < 3; i++) { o.arm[i] += t.arm[i] * k.a * (i === 0 ? k.d : 1); o.armR[i] += t.armR[i] * k.a * (i === 1 ? k.d : 1); o.item[i] += t.item[i] * k.a; }
    const rot = [t.item[3], t.item[4], t.item[5]]; const perm = [[0, 1, 2], [1, 2, 0], [2, 0, 1]][k.ax];
    for (let i = 0; i < 3; i++) o.item[3 + i] += rot[perm[i]] * k.d;
    for (const key of ['open', 'squeeze', 'trail', 'aura', 'impact', 'catchShake', 'left']) if (o2[key]) o[key] = o2[key];
  }
  return o;
}
