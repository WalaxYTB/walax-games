// VALHOOK — Banque : comptes joueurs, packs de runes payés avec Stripe, sauvegarde du profil.
import '../site/portail/catalogue.js';   // catalogue partagé avec le site (prix des objets, liste des succès)
const CAT = globalThis.WalaxCatalogue, SUCCES_IDS = new Set(CAT.SUCCES_IDS);
// parrainage : jetons offerts au filleul, jetons au parrain par filleul validé, éclats VOXIDE pour les deux, niveau à atteindre par le filleul
// Parrainage : jamais d'éclats gratuits (ils restent payants). Récompenses en jetons du site + objets exclusifs du catalogue.
const PARR = { filleul: 250, filleulNiv: 150, parrain: 300, niv: 3 };
// même calcul que profil.js (niveau = floor(sqrt(XP / 50)) + 1)
function etatSrv(d) {
  const tj = {}; let temps = 0; for (const j of new Set([...Object.keys(d.mes || {}), ...Object.keys(d.abs || {})])) { tj[j] = Math.max((d.mes || {})[j] || 0, (d.abs || {})[j] || 0); temps += tj[j]; }
  let xs = 0, nb = 0; for (const id in d.succes || {}) if (CAT.SX[id]) { xs += CAT.TIER[CAT.SX[id].t][2]; nb++; }
  const xp = Math.floor(temps / 60) + xs + ((d.recomp && d.recomp.xp) | 0); return { tj, temps, xp, nb, niv: Math.min(100, Math.floor(Math.sqrt(xp / 50)) + 1) };
}
function jetonsSrv(d) { const e = etatSrv(d); return Math.floor(e.temps / 60) + 25 * e.nb + (d.bonus || 0) + ((d.recomp && d.recomp.j) | 0) + PARR.parrain * (d.parr || 0) - Object.values(d.boutique || {}).reduce((a, v) => a + (Number(v) || 0), 0); }
function vxDe(s) { const st = s && s.stats || {}, pm = s && s.prog && s.prog.m || {};
  return { ok: !!s, kills: st.kills | 0, heads: st.heads | 0, bestRound: st.bestRound | 0, bosses: st.bosses | 0, secrets: st.secrets | 0, pvpKills: st.pvpKills | 0, pvpWins: st.pvpWins | 0, pvpBestStreak: st.pvpBestStreak | 0, rankedWins: st.rankedWins | 0, brWins: st.brWins | 0,
    niv: (pm.prestige | 0) > 0 || (pm.legend | 0) > 0 ? 99 : pm.level | 0, temps: (st.zTime | 0) + (st.pvpTime | 0) + (st.brTime | 0) }; }
// ---------- récompenses : quotidien + défis de la semaine (JAMAIS d'éclats : jetons du site, XP, objets) ----------
// Jour et semaine à l'heure du Québec (UTC-5). Tout est calculé ici : le joueur ne peut rien modifier.
const QUOT = [25, 35, 50, 60, 75, 100, 200];   // jetons, jour 1 à 7 de la série (puis ça recommence au jour 1 du cycle)
const jourQc = (t = Date.now()) => Math.floor((t - 5 * 3600e3) / 864e5);
const semQc = (t = Date.now()) => Math.floor((jourQc(t) + 3) / 7);   // semaine du lundi au dimanche
const DEFIS = [   // stat = clé de vxDe (sauvegarde VOXIDE) ou 'temps' (secondes de jeu sur tous les jeux Walax)
  { id: 'temps', stat: 'temps', but: 2700, j: 100, xp: 150 },
  { id: 'kills', stat: 'kills', but: 250, j: 150, xp: 300 },
  { id: 'heads', stat: 'heads', but: 80, j: 150, xp: 300 },
  { id: 'bosses', stat: 'bosses', but: 2, j: 150, xp: 300 },
  { id: 'round', stat: 'bestRoundSem', but: 15, j: 150, xp: 300 },
  { id: 'pvpk', stat: 'pvpKills', but: 60, j: 150, xp: 300 },
  { id: 'pvpw', stat: 'pvpWins', but: 3, j: 200, xp: 350 },
  { id: 'rank', stat: 'rankedWins', but: 2, j: 200, xp: 350 },
  { id: 'brw', stat: 'brWins', but: 1, j: 250, xp: 400 },
];
const DEFI_BONUS = 200;   // jetons quand les 3 défis de la semaine sont faits
function defisDe(sem) { const pool = DEFIS.slice(1); let x = (sem * 2654435761) >>> 0; const out = [DEFIS[0]];
  while (out.length < 3) { x = (x * 1103515245 + 12345) >>> 0; const c = pool[x % pool.length]; if (!out.includes(c)) out.push(c); } return out; }
function recompenses(d, vx, temps, b) {
  const now = Date.now(), jour = jourQc(now), sem = semQc(now); const r = d.recomp = d.recomp && typeof d.recomp === 'object' ? d.recomp : { j: 0, xp: 0 };
  const q = d.quot = d.quot && typeof d.quot === 'object' ? d.quot : { jour: -1, serie: 0, max: 0 }; const gains = [];
  // série : si le dernier jour réclamé n'est ni hier ni aujourd'hui, elle repart à zéro
  const serieAct = q.jour === jour || q.jour === jour - 1 ? q.serie : 0;
  if (b && b.quotidien && q.jour !== jour) {
    q.serie = serieAct + 1; q.jour = jour; q.max = Math.max(q.max || 0, q.serie);
    const n = QUOT[(q.serie - 1) % 7]; r.j = (r.j | 0) + n; gains.push({ type: 'quot', j: n, serie: q.serie });
  }
  // défis : progression = stat actuelle - stat au début de la semaine (ou au 1er envoi de la sauvegarde cette semaine)
  const stat = k => k === 'temps' ? temps : k === 'bestRoundSem' ? null : vx.ok ? (vx[k] | 0) : null;
  let w = d.defis; if (!w || w.sem !== sem) w = d.defis = { sem, base: {}, faits: {}, bonus: 0, rnd: 0 };
  const L = defisDe(sem), out = [];
  for (const df of L) {
    let prog;
    if (df.stat === 'bestRoundSem') { const v = vx.ok ? vx.bestRound | 0 : null; if (v !== null && w.base.bestRound === undefined) w.base.bestRound = v; prog = v === null ? 0 : (v > (w.base.bestRound | 0) ? v : 0); }   // nouvelle meilleure manche cette semaine
    else { const v = stat(df.stat); if (v !== null && w.base[df.stat] === undefined) w.base[df.stat] = v; prog = v === null ? 0 : Math.max(0, v - (w.base[df.stat] | 0)); }
    const fait = !!w.faits[df.id];
    if (!fait && prog >= df.but) { w.faits[df.id] = now; r.j = (r.j | 0) + df.j; r.xp = (r.xp | 0) + df.xp; gains.push({ type: 'defi', id: df.id, j: df.j, xp: df.xp }); }
    out.push({ id: df.id, but: df.but, prog: Math.min(prog, df.but), j: df.j, xp: df.xp, fait: !!w.faits[df.id] });
  }
  if (!w.bonus && out.every(x => x.fait)) { w.bonus = now; r.j = (r.j | 0) + DEFI_BONUS; gains.push({ type: 'bonus', j: DEFI_BONUS }); }
  const fin = (sem * 7 - 3 + 7) * 864e5 + 5 * 3600e3;   // lundi suivant, minuit (heure du Québec)
  return { quot: { dispo: q.jour !== jour, serie: q.jour === jour ? q.serie : serieAct, max: q.max || 0, table: QUOT, demain: QUOT[(q.jour === jour ? q.serie : serieAct) % 7] }, defis: out, bonus: DEFI_BONUS, bonusFait: !!w.bonus, fin, vx: !!vx.ok, gains };
}
// carrière VOXIDE affichée sur le profil (stats de la sauvegarde en ligne)
function carriere(s) { if (!s || !s.stats) return null; const st = s.stats, pm = s.prog && s.prog.m || {};
  return { kills: st.kills | 0, heads: st.heads | 0, bestRound: st.bestRound | 0, bosses: st.bosses | 0, pvpKills: st.pvpKills | 0, pvpDeaths: st.pvpDeaths | 0, pvpWins: st.pvpWins | 0, pvpGames: st.pvpGames | 0, pvpBestStreak: st.pvpBestStreak | 0,
    rankedWins: st.rankedWins | 0, brWins: st.brWins | 0, brGames: st.brGames | 0, brKills: st.brKills | 0, niveau: pm.level | 0, prestige: pm.prestige | 0, temps: (st.zTime | 0) + (st.pvpTime | 0) + (st.brTime | 0) }; }
// Une seule instance (base SQLite intégrée au Durable Object, gratuite).
// Secrets à configurer (jamais dans le code) :
//   npx wrangler secret put STRIPE_SECRET            -> clé secrète Stripe (sk_test_... ou sk_live_...)
//   npx wrangler secret put STRIPE_WEBHOOK_SECRET    -> secret du webhook Stripe (whsec_...)
import { DurableObject } from 'cloudflare:workers';

// Les prix sont décidés ici, côté serveur : le joueur ne peut pas les modifier.
// Un jeu = une monnaie + ses packs. Pour ajouter un jeu, ajoute une entrée dans JEUX.
export const PACKS = {
  p1: { runes: 500, bonus: 0, cents: 499, nom: 'Bourse de runes' },
  p2: { runes: 1100, bonus: 100, cents: 999, nom: 'Coffret de runes' },
  p3: { runes: 2400, bonus: 400, cents: 1999, nom: 'Trésor de runes' },
  p4: { runes: 6500, bonus: 1500, cents: 4999, nom: 'Butin du Jarl' },
};
// produits itch.io des packs (pas secret : identifiants publics). La variable Cloudflare ITCH_PACKS peut les remplacer.
const ITCH_PACKS_DEF = { voxide: {
  p1: { id: 5514068, url: 'https://walax.itch.io/voxide-pochette', prix: '4,49 $ US' },
  p2: { id: 5514076, url: 'https://walax.itch.io/voxide-sac', prix: '7,99 $ US' },
  p3: { id: 5514085, url: 'https://walax.itch.io/voxide-coffre', prix: '19,99 $ US' },
  p4: { id: 5514089, url: 'https://walax.itch.io/voxide-tresor', prix: '31,99 $ US' },
  p5: { id: 5514094, url: 'https://walax.itch.io/voxide-montagne', prix: '77,99 $ US' } } };
const ITCH_OAUTH_DEF = 'e760951186a92d6d8af178059543023b';   // identifiant (public) de l'application OAuth itch.io
const itchPacks = env => { try { return env.ITCH_PACKS ? JSON.parse(env.ITCH_PACKS) : ITCH_PACKS_DEF; } catch (e) { return ITCH_PACKS_DEF; } };
export const JEUX = {
  valhook: { monnaie: 'runes', packs: PACKS },
  concierge: { monnaie: 'gemmes', packs: {
    p1: { runes: 120, bonus: 0, cents: 499, nom: 'Poignée de gemmes' },
    p2: { runes: 240, bonus: 20, cents: 999, nom: "Sac d'éclats" },
    p3: { runes: 480, bonus: 80, cents: 1999, nom: "Coffre d'éclats" },
    p4: { runes: 1200, bonus: 300, cents: 4999, nom: 'Trésor du concierge' } } },
  voxide: { monnaie: 'éclats', packs: {
    p1: { runes: 500, bonus: 0, cents: 599, nom: "Pochette d'éclats" },
    p2: { runes: 1000, bonus: 0, cents: 1099, nom: "Sac d'éclats" },
    p3: { runes: 2800, bonus: 0, cents: 2699, nom: "Coffre d'éclats" },
    p4: { runes: 5000, bonus: 0, cents: 4299, nom: "Trésor d'éclats" },
    p5: { runes: 13500, bonus: 0, cents: 10499, nom: "Montagne d'éclats" } } },
  yeet: { monnaie: 'gemmes', packs: {
    p1: { runes: 500, bonus: 0, cents: 499, nom: 'Colis de gemmes' },
    p2: { runes: 1100, bonus: 100, cents: 999, nom: 'Caisse de gemmes' },
    p3: { runes: 2400, bonus: 400, cents: 1999, nom: 'Camion de gemmes' },
    p4: { runes: 6500, bonus: 1500, cents: 4999, nom: 'Entrepôt de gemmes' } } },
};
const jeuDe = v => (v && JEUX[v] ? v : 'valhook');
const CURRENCY = 'cad';
const NAME = /^[A-Za-z0-9_-]{3,20}$/;
const SESSION_DAYS = 60;
const MAX_SAVE = 200000;

const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const json = (o, status = 200) => Response.json(o, { status });
const err = (msg, status = 400) => json({ erreur: msg }, status);
// Programme créateurs : le créateur touche CREA.part de ce que Walax reçoit VRAIMENT (après la part d'itch.io / les frais Stripe)
// sur les achats des joueurs liés à son code, pendant CREA.jours jours après que le joueur a entré le code.
// ADMINS : comptes Walax qui voient la page ?admin (accepter / refuser les créateurs, marquer payé).
const CREA = { part: 0.05, jours: 30, minAbonnes: 1000, itchPart: 0.10, bonusJoueur: 100 };
const ADMINS = ['walax'];
const estAdmin = n => !!n && ADMINS.includes(String(n).toLowerCase());
const centsDe = prix => { const m = String(prix || '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? Math.round(parseFloat(m[0]) * 100) : 0; };
// Codes cadeaux : seule l'empreinte SHA-256 du code est ici (le code lui-même n'est jamais dans le dépôt).
// Empreinte = sha256 du code en majuscules sans tirets ni espaces. max = nombre de comptes qui peuvent l'utiliser.
const CADEAUX = {
  '29966c212ac201f00c49e90d20224797da30160e32b27b00bea95ed7bd52cf4a': { jeu: 'voxide', n: 13500, max: 1 },   // décembre 2026 : pour le petit frère de Cédrik
};
async function hashPass(pass, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, key, 256));
}
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;
async function sha(t) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(t))); }
function same(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

export class Bank extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.fails = new Map();
    this.sql.exec(`CREATE TABLE IF NOT EXISTS comptes (nom TEXT PRIMARY KEY, nom_bas TEXT UNIQUE, sel TEXT, hash TEXT, a_reclamer INTEGER DEFAULT 0, total_achete INTEGER DEFAULT 0, cree INTEGER);
      CREATE TABLE IF NOT EXISTS sessions (jeton TEXT PRIMARY KEY, nom TEXT, expire INTEGER);
      CREATE TABLE IF NOT EXISTS commandes (id TEXT PRIMARY KEY, nom TEXT, pack TEXT, runes INTEGER, cents INTEGER, statut TEXT, quand INTEGER);
      CREATE TABLE IF NOT EXISTS sauvegardes (nom TEXT PRIMARY KEY, profil TEXT, maj INTEGER);
      CREATE TABLE IF NOT EXISTS soldes (nom TEXT, jeu TEXT, a_reclamer INTEGER DEFAULT 0, total INTEGER DEFAULT 0, PRIMARY KEY (nom, jeu));
      CREATE TABLE IF NOT EXISTS reinit (h TEXT PRIMARY KEY, nom TEXT, expire INTEGER);
      CREATE TABLE IF NOT EXISTS pseudos (jeu TEXT, nom_bas TEXT, nom TEXT, cle TEXT, maj INTEGER, PRIMARY KEY (jeu, nom_bas));
      CREATE TABLE IF NOT EXISTS carrieres (jeu TEXT, nom_bas TEXT, data TEXT, maj INTEGER, PRIMARY KEY (jeu, nom_bas));
      CREATE TABLE IF NOT EXISTS itch_achats (cle TEXT PRIMARY KEY, jeu TEXT, pack TEXT, qte INTEGER, maj INTEGER);
      CREATE TABLE IF NOT EXISTS sauvegardes_jeu (nom TEXT, jeu TEXT, profil TEXT, maj INTEGER, PRIMARY KEY (nom, jeu));
      CREATE TABLE IF NOT EXISTS sauvegardes_jeu_bak (nom TEXT, jeu TEXT, profil TEXT, maj INTEGER, PRIMARY KEY (nom, jeu));
      CREATE TABLE IF NOT EXISTS profils (nom TEXT PRIMARY KEY, data TEXT, maj INTEGER);
      CREATE TABLE IF NOT EXISTS amis (a TEXT, b TEXT, etat TEXT, quand INTEGER, PRIMARY KEY (a, b));
      CREATE TABLE IF NOT EXISTS codes_vx (code TEXT PRIMARY KEY, nom TEXT);
      CREATE TABLE IF NOT EXISTS cadeaux (h TEXT, nom TEXT, quand INTEGER, PRIMARY KEY (h, nom));
      CREATE TABLE IF NOT EXISTS itch_comptes (uid TEXT PRIMARY KEY, nom TEXT, maj INTEGER);
      CREATE TABLE IF NOT EXISTS scores (nom TEXT, cle TEXT, val INTEGER, maj INTEGER, PRIMARY KEY (nom, cle));
      CREATE INDEX IF NOT EXISTS scores_cle ON scores (cle, val DESC);
      CREATE TABLE IF NOT EXISTS createurs (code TEXT PRIMARY KEY, nom TEXT UNIQUE, chaine TEXT, plateforme TEXT, abonnes INTEGER, vues INTEGER, contact TEXT, paiement TEXT, note TEXT, statut TEXT, cree INTEGER, decide INTEGER);
      CREATE TABLE IF NOT EXISTS liens_createur (nom TEXT PRIMARY KEY, code TEXT, quand INTEGER, premier INTEGER);
      CREATE TABLE IF NOT EXISTS ventes_createur (cle TEXT PRIMARY KEY, code TEXT, nom TEXT, jeu TEXT, pack TEXT, brut INTEGER, net INTEGER, part INTEGER, devise TEXT, quand INTEGER, paye INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS parrainages (filleul TEXT PRIMARY KEY, parrain TEXT, quand INTEGER, valide INTEGER DEFAULT 0);`);
    try { this.sql.exec('ALTER TABLE comptes ADD COLUMN email TEXT'); } catch (e) { }
    try { this.sql.exec('CREATE UNIQUE INDEX IF NOT EXISTS comptes_email ON comptes(email)'); } catch (e) { }
  }
  one(q, ...a) { const r = this.sql.exec(q, ...a).toArray(); return r[0] || null; }
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }

  // ===== PROFIL, AMIS, PARRAINAGE =====
  profilData(nom) { const r = this.one('SELECT data FROM profils WHERE nom = ?', nom); const d = r ? JSON.parse(r.data) : {}; for (const k of ['cosm', 'mes', 'abs', 'succes', 'boutique']) if (!d[k] || typeof d[k] !== 'object') d[k] = {}; return d; }
  sauverProfil(nom, d) { const now = Date.now(); this.sql.exec('INSERT INTO profils VALUES (?, ?, ?) ON CONFLICT(nom) DO UPDATE SET data = excluded.data, maj = excluded.maj', nom, JSON.stringify(d), now); }
  // sauvegarde VOXIDE envoyée par le jeu (site, itch.io, .exe, Steam…) : l'XP du site monte aussi quand on joue ailleurs
  cloudVx(nom) { const s = this.one("SELECT profil FROM sauvegardes_jeu WHERE nom = ? AND jeu = 'voxide'", nom); try { return s ? JSON.parse(s.profil) : null; } catch (e) { return null; } }
  lierCode(nom, code) { if (typeof code === 'string' && /^[A-Z0-9]{4,10}$/.test(code)) this.sql.exec('INSERT INTO codes_vx VALUES (?, ?) ON CONFLICT(code) DO UPDATE SET nom = excluded.nom', code, nom); }
  // complète le profil : temps et succès de VOXIDE (sauvegarde en ligne), succès du site, parrainage
  enrichir(nom, d) {
    const now = Date.now(), save = this.cloudVx(nom), vx = vxDe(save);
    if (vx.temps) d.abs.voxide = Math.max(d.abs.voxide || 0, vx.temps);
    if (save && save.social) this.lierCode(nom, save.social.code);
    const p = this.one('SELECT parrain, valide FROM parrainages WHERE filleul = ?', nom);
    d.filleul = p ? p.parrain : undefined; d.bonus = p ? PARR.filleul + (p.valide ? PARR.filleulNiv : 0) : 0;
    const lc = this.one('SELECT code FROM liens_createur WHERE nom = ?', nom); d.soutien = lc ? lc.code : undefined; if (lc) d.bonus += CREA.bonusJoueur;
    const cr = this.one('SELECT code, statut FROM createurs WHERE nom = ?', nom); d.createur = cr && cr.statut === 'accepte' ? cr.code : undefined;
    const a = this.one("SELECT COUNT(*) AS n FROM commandes WHERE nom = ? AND statut = 'payee'", nom);
    let e = etatSrv(d); const ctx = { vx, temps: e.temps, nbJeux: Object.values(e.tj).filter(v => v >= 300).length, compte: true, look: !!d.cosm.avatar && d.cosm.avatar !== 'recrue', achats: a ? a.n : 0 };
    for (const s of CAT.SUCCES) if (!d.succes[s.id]) { try { if ((s.v(ctx) || 0) >= s.but) d.succes[s.id] = now; } catch (_) { } }
    e = etatSrv(d);
    if (p && !p.valide && e.niv >= PARR.niv) this.validerFilleul(nom, p.parrain);
    for (const f of this.all('SELECT filleul FROM parrainages WHERE parrain = ? AND valide = 0', nom)) if (etatSrv(this.profilData(f.filleul)).niv >= PARR.niv) this.validerFilleul(f.filleul, nom);
    d.parr = (this.one('SELECT COUNT(*) AS n FROM parrainages WHERE parrain = ? AND valide = 1', nom) || {}).n || 0;
    return { save, achats: a ? a.n : 0 };
  }
  // classements : meilleurs scores, mis à jour quand le joueur envoie son profil ou sa sauvegarde VOXIDE
  majScores(nom, vx, xp) {
    const now = Date.now(), put = (k, v) => { v = v | 0; if (v > 0) this.sql.exec('INSERT INTO scores VALUES (?, ?, ?, ?) ON CONFLICT(nom, cle) DO UPDATE SET val = excluded.val, maj = excluded.maj WHERE excluded.val != scores.val', nom, k, v, now); };
    if (vx && vx.ok) { put('round', vx.bestRound); put('kills', vx.kills); put('pvpw', vx.pvpWins); put('brw', vx.brWins); put('rank', vx.rankedWins); }
    if (xp !== undefined) put('xp', xp);
  }
  // achat d'un joueur lié à un code créateur depuis moins de CREA.jours jours : on note la part du créateur
  venteCreateur(cle, nom, jeu, pack, brut, net, devise) {
    if (!nom || !(net > 0)) return;
    const l = this.one('SELECT code, quand FROM liens_createur WHERE nom = ?', nom); if (!l || Date.now() - l.quand > CREA.jours * 864e5) return;
    const c = this.one("SELECT nom FROM createurs WHERE code = ? AND statut = 'accepte'", l.code); if (!c || c.nom === nom) return;
    this.sql.exec('INSERT OR IGNORE INTO ventes_createur (cle, code, nom, jeu, pack, brut, net, part, devise, quand) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', cle, l.code, nom, jeu, pack, brut, net, Math.round(net * CREA.part), devise, Date.now());
  }
  statsCreateur(code) {
    const now = Date.now(), mois = new Date(); mois.setUTCDate(1); mois.setUTCHours(0, 0, 0, 0);
    const v = this.all('SELECT devise, SUM(brut) AS brut, SUM(part) AS part, SUM(CASE WHEN paye = 0 THEN part ELSE 0 END) AS du, SUM(CASE WHEN quand >= ? THEN part ELSE 0 END) AS mois, COUNT(*) AS n FROM ventes_createur WHERE code = ? GROUP BY devise', mois.getTime(), code);
    const joueurs = (this.one('SELECT COUNT(*) AS n FROM liens_createur WHERE code = ?', code) || {}).n || 0;
    const actifs = (this.one('SELECT COUNT(*) AS n FROM liens_createur WHERE code = ? AND quand > ?', code, now - CREA.jours * 864e5) || {}).n || 0;
    const acheteurs = (this.one('SELECT COUNT(DISTINCT nom) AS n FROM ventes_createur WHERE code = ?', code) || {}).n || 0;
    return { joueurs, actifs, acheteurs, ventes: v };
  }
  // le filleul a vraiment joué (niveau 3) : récompense pour les deux, une seule fois
  validerFilleul(filleul, parrain) {
    this.sql.exec('UPDATE parrainages SET valide = 1, quand = ? WHERE filleul = ? AND valide = 0', Date.now(), filleul);
    // jetons seulement (filleul : PARR.filleulNiv via d.bonus, parrain : PARR.parrain via d.parr) ; aucun éclat
  }
  // fiche courte d'un joueur pour la liste d'amis
  fiche(n) {
    const r = this.one('SELECT data, maj FROM profils WHERE nom = ?', n); const d = r ? JSON.parse(r.data) : {};
    return { nom: n, vu: r ? r.maj : 0, data: { cosm: d.cosm || {}, mes: d.mes || {}, abs: d.abs || {}, succes: d.succes || {} }, vx: carriere(this.cloudVx(n)) };
  }
  user(req) {
    const t = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/, '');
    if (!t) return null; const s = this.one('SELECT nom, expire FROM sessions WHERE jeton = ?', t);
    if (!s || s.expire < Date.now()) return null; return s.nom;
  }
  newSession(nom) { const t = rnd(24); this.sql.exec('INSERT INTO sessions VALUES (?, ?, ?)', t, nom, Date.now() + SESSION_DAYS * 864e5); return t; }
  limited(ip) { const f = this.fails.get(ip); return f && f.n >= 8 && Date.now() - f.t < 10 * 60e3; }
  fail(ip) { const f = this.fails.get(ip) || { n: 0, t: Date.now() }; if (Date.now() - f.t > 10 * 60e3) { f.n = 0; f.t = Date.now(); } f.n++; this.fails.set(ip, f); }

  async courriel(to, sujet, html) {
    if (!this.env.RESEND_API_KEY) return false;
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + this.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: this.env.COURRIEL_DE || 'Walax Games <compte@walaxgames.com>', to: [to], subject: sujet, html }) });
    return r.ok;
  }
  compteDe(id) { id = String(id || '').trim().toLowerCase(); if (!id) return null; return this.one(id.includes('@') ? 'SELECT * FROM comptes WHERE email = ?' : 'SELECT * FROM comptes WHERE nom_bas = ?', id); }

  async fetch(req) {
    const url = new URL(req.url), path = url.pathname.slice(5), m = req.method;
    const ip = req.headers.get('CF-Connecting-IP') || '?';
    try {
      if (path === 'packs' && m === 'GET') { const j = jeuDe(url.searchParams.get('jeu')); return json({ jeu: j, monnaie: JEUX[j].monnaie, packs: JEUX[j].packs, devise: CURRENCY, actif: !!this.env.STRIPE_SECRET }); }
      if (path === 'stripe-webhook' && m === 'POST') return await this.webhook(req);
      // Pseudos uniques dans un jeu : le premier appareil (clé aléatoire gardée dans sa sauvegarde) qui prend un nom le garde.
      // Un nom inutilisé depuis 180 jours redevient libre. Changer de nom libère l'ancien.
      if (path === 'pseudo' && m === 'POST') {
        const b = await req.json().catch(() => ({})); const jeu = String(b.jeu || '').slice(0, 20), cle = String(b.cle || '');
        const nom = String(b.nom || '').replace(/\s+/g, ' ').trim().slice(0, 14), bas = nom.toLowerCase();
        if (!/^[a-z0-9_-]{2,20}$/.test(jeu) || !/^[a-f0-9]{16,64}$/.test(cle)) return err('Requête invalide');
        if (nom.length < 2) return err('Nom : 2 caractères minimum');
        const now = Date.now(), r = this.one('SELECT cle, maj FROM pseudos WHERE jeu = ? AND nom_bas = ?', jeu, bas);
        if (r && r.cle !== cle && now - r.maj < 180 * 864e5) return err('Ce nom est déjà pris', 409);
        this.sql.exec('DELETE FROM pseudos WHERE jeu = ? AND cle = ? AND nom_bas != ?', jeu, cle, bas);
        this.sql.exec('INSERT OR REPLACE INTO pseudos VALUES (?, ?, ?, ?, ?)', jeu, bas, nom, cle, now);
        return json({ ok: true, nom });
      }
      // Carrière publique d'un joueur (classement : cliquer sur un joueur montre ses stats).
      // Seul le propriétaire du pseudo (même clé que /pseudo) peut l'écrire. Le jeu l'envoie au plus une fois toutes les 10 min.
      // ===== ACHATS SUR ITCH.IO (sans Stripe) =====
      // Chaque pack d'un jeu est un produit payant sur itch.io (encaissé par itch.io). Réglages Cloudflare (Variables) :
      //   ITCH_API_KEY  (secret) : clé API itch.io du vendeur (Paramètres itch.io > API keys)
      //   ITCH_OAUTH_ID (texte)  : identifiant de l'application OAuth itch.io (bouton « Connecter itch.io »)
      //   ITCH_PACKS    (texte)  : {"voxide":{"p1":{"id":1234567,"url":"https://xxx.itch.io/voxide-pochette"}, ...}}
      // Chaque achat (ou clé) n'est crédité qu'UNE fois, au premier joueur qui le réclame.
      if (path === 'itch/config' && m === 'GET') {
        const j = jeuDe(url.searchParams.get('jeu')), P = itchPacks(this.env)[j] || {};
        const packs = Object.entries(P).filter(([k]) => JEUX[j].packs[k]).map(([k, v]) => ({ pack: k, url: v.url, prix: v.prix || '', nom: JEUX[j].packs[k].nom, gems: JEUX[j].packs[k].runes + JEUX[j].packs[k].bonus, cents: JEUX[j].packs[k].cents }));
        return json({ actif: !!packs.length, cle: !!this.env.ITCH_API_KEY, client_id: this.env.ITCH_OAUTH_ID || ITCH_OAUTH_DEF, monnaie: JEUX[j].monnaie, packs });
      }
      if (path === 'itch/reclamer' && m === 'POST') {
        const b = await req.json().catch(() => ({})); const j = jeuDe(b.jeu), P = itchPacks(this.env)[j] || {}, KEY = this.env.ITCH_API_KEY;
        if (!Object.keys(P).length) return err('Les achats itch.io ne sont pas encore activés', 503);
        const api = (u, tok) => fetch('https://api.itch.io' + u, { headers: { Authorization: 'Bearer ' + (tok || KEY) } }).then(r => r.json()).catch(() => ({}));
        let uid = null, gems = 0; const lignes = [];
        let qui = this.user(req);   // compte Walax du joueur (si le jeu l'envoie) : sert au programme créateurs
        // sinon (.exe, itch.io) : on retrouve le compte Walax déjà lié à ce compte itch.io (voir plus bas)
        const prendre = (cle, pack, qte, vente = true) => { if (this.one('SELECT cle FROM itch_achats WHERE cle = ?', cle)) return; this.sql.exec('INSERT INTO itch_achats VALUES (?, ?, ?, ?, ?)', cle, j, pack, qte, Date.now()); const pk = JEUX[j].packs[pack]; gems += (pk.runes + pk.bonus) * qte; lignes.push({ pack, nom: pk.nom, qte });
          if (vente) try { const brut = centsDe((P[pack] || {}).prix) * qte; this.venteCreateur('itch:' + cle, qui, j, pack, brut, Math.round(brut * (1 - CREA.itchPart)), 'USD'); } catch (e) { } };
        const achatsDe = async (user, pack, gid) => { const r = await api('/games/' + gid + '/purchases?user_id=' + encodeURIComponent(user)); for (const a of (Array.isArray(r.purchases) ? r.purchases : r.purchases && typeof r.purchases === 'object' ? Object.values(r.purchases) : [])) if (!a.status || /^(complete|completed|success|successful|paid)$/i.test(String(a.status))) prendre('p:' + a.id, pack, Math.max(1, a.quantity | 0 || 1)); };
        if (b.token) try {   // compte itch.io connecté (OAuth) : on lit son identifiant, impossible à falsifier
          const tok = String(b.token).slice(0, 200), pr = await api('/profile', tok); uid = pr && pr.user && pr.user.id;
          if (uid) { if (qui) this.sql.exec('INSERT INTO itch_comptes VALUES (?, ?, ?) ON CONFLICT(uid) DO UPDATE SET nom = excluded.nom, maj = excluded.maj', String(uid), qui, Date.now());
            else { const l = this.one('SELECT nom FROM itch_comptes WHERE uid = ?', String(uid)); if (l) qui = l.nom; } }
          if (!uid && !b.cle) return err('Connexion itch.io expirée : reconnecte ton compte', 401);
          // clés possédées par le joueur (son propre jeton, portée profile:owned) : pas besoin de la clé API du vendeur
          const ids = Object.fromEntries(Object.entries(P).filter(([k]) => JEUX[j].packs[k]).map(([k, v]) => [String(v.id), k]));
          for (let page = 1; uid && page <= 10; page++) {
            const r = await api('/profile/owned-keys?per_page=200&page=' + page + '&game_ids=' + Object.keys(ids).join(','), tok); const ok = r && r.owned_keys, L = Array.isArray(ok) ? ok : ok && typeof ok === 'object' ? Object.values(ok) : [];   // itch renvoie {} quand la liste est vide
            for (const k of L) { const pack = ids[String(k.game_id)]; if (pack && k.purchase_id) prendre('p:' + k.purchase_id, pack, 1); }
            if (!L.length) break;
          }
        } catch (e) { if (!b.cle) throw e; console.log('itch jeton', e && e.message); }
        if (b.cle && !KEY) return err('Connecte ton compte itch.io pour recevoir tes éclats');
        if (b.cle) {     // clé ou lien de téléchargement collé par le joueur
          const k = (String(b.cle).match(/[A-Za-z0-9_-]{20,}/g) || []).pop(); if (!k) return err('Clé invalide');
          let trouve = false;
          for (const [pack, v] of Object.entries(P)) { if (!JEUX[j].packs[pack]) continue;
            const r = await api('/games/' + v.id + '/download_keys?download_key=' + encodeURIComponent(k)); const dk = r && r.download_key; if (!dk) continue; trouve = true;
            const n0 = lignes.length;
            if (dk.owner && dk.owner.id) await achatsDe(dk.owner.id, pack, v.id);   // tous ses achats de ce pack (sans doublon)
            if (lignes.length === n0 && !(dk.owner && dk.owner.id)) prendre('k:' + dk.id, pack, 1, false);   // achat sans compte itch.io
          }
          if (!trouve) return err('Cette clé ne correspond à aucun pack de ce jeu');
        }
        return json({ ok: true, gems, achats: lignes, uid, jeton: b.token ? !!uid : undefined });
      }
      if (path === 'carriere' && m === 'POST') {
        const b = await req.json().catch(() => ({})); const jeu = String(b.jeu || '').slice(0, 20), cle = String(b.cle || ''), bas = String(b.nom || '').replace(/\s+/g, ' ').trim().slice(0, 14).toLowerCase();
        if (!/^[a-z0-9_-]{2,20}$/.test(jeu) || !/^[a-f0-9]{16,64}$/.test(cle) || bas.length < 2) return err('Requête invalide');
        const r = this.one('SELECT cle FROM pseudos WHERE jeu = ? AND nom_bas = ?', jeu, bas); if (!r || r.cle !== cle) return err('Ce pseudo n\'est pas à toi', 403);
        const d = b.data; if (!d || typeof d !== 'object' || Array.isArray(d)) return err('Requête invalide');
        const s = JSON.stringify(d); if (s.length > 8000) return err('Trop gros', 413);
        this.sql.exec('INSERT OR REPLACE INTO carrieres VALUES (?, ?, ?, ?)', jeu, bas, s, Date.now());
        this.sql.exec('UPDATE pseudos SET maj = ? WHERE jeu = ? AND nom_bas = ?', Date.now(), jeu, bas);
        return json({ ok: true });
      }
      if (path === 'carriere' && m === 'GET') {
        const jeu = String(url.searchParams.get('jeu') || '').slice(0, 20), bas = String(url.searchParams.get('nom') || '').replace(/\s+/g, ' ').trim().slice(0, 14).toLowerCase();
        const r = this.one('SELECT data, maj FROM carrieres WHERE jeu = ? AND nom_bas = ?', jeu, bas);
        return r ? json({ ok: true, data: JSON.parse(r.data), maj: r.maj }) : json({ ok: false });
      }
      if ((path === 'inscription' || path === 'connexion') && m === 'POST') {
        if (this.limited(ip)) return err('Trop d\'essais. Réessaie dans 10 minutes.', 429);
        const b = await req.json().catch(() => ({})); const nom = String(b.nom || '').trim(), pass = String(b.pass || '');
        if (pass.length < 6 || pass.length > 100) return err('Mot de passe : 6 caractères minimum');
        if (path === 'inscription') {
          if (!NAME.test(nom)) return err('Nom : 3 à 20 lettres, chiffres, - ou _');
          const email = String(b.email || '').trim().toLowerCase();
          if (email && !EMAIL.test(email)) return err('Courriel invalide');
          if (this.one('SELECT nom FROM comptes WHERE nom_bas = ?', nom.toLowerCase())) return err('Ce nom est déjà pris', 409);
          if (email && this.one('SELECT nom FROM comptes WHERE email = ?', email)) return err('Ce courriel est déjà utilisé par un autre compte', 409);
          const sel = rnd(16); this.sql.exec('INSERT INTO comptes (nom, nom_bas, sel, hash, cree, email) VALUES (?, ?, ?, ?, ?, ?)', nom, nom.toLowerCase(), sel, await hashPass(pass, sel), Date.now(), email || null);
          // lien d'invitation : au plus 3 comptes parrainés par connexion internet et par jour (anti-triche)
          const par = b.parrain && this.one('SELECT nom FROM comptes WHERE nom_bas = ?', String(b.parrain).trim().toLowerCase().slice(0, 40));
          if (par && par.nom !== nom) { const k = 'p:' + ip, f = this.fails.get(k) || { n: 0, t: Date.now() }; if (Date.now() - f.t > 864e5) { f.n = 0; f.t = Date.now(); }
            if (f.n < 3) { f.n++; this.fails.set(k, f); this.sql.exec('INSERT OR IGNORE INTO parrainages VALUES (?, ?, ?, 0)', nom, par.nom, Date.now()); } }
          return json({ jeton: this.newSession(nom), nom });
        }
        if (!nom) return err('Entre ton nom de joueur ou ton courriel');
        const c = this.compteDe(nom);
        if (!c || !same(await hashPass(pass, c.sel), c.hash)) { this.fail(ip); return err('Nom (ou courriel) ou mot de passe incorrect', 401); }
        return json({ jeton: this.newSession(c.nom), nom: c.nom });
      }
      if (path === 'oubli' && m === 'POST') {
        if (this.limited(ip)) return err('Trop d\'essais. Réessaie dans 10 minutes.', 429); this.fail(ip);
        if (!this.env.RESEND_API_KEY) return err('La récupération par courriel n\'est pas encore activée. Réessaie bientôt.', 503);
        const b = await req.json().catch(() => ({})); const c = this.compteDe(b.id);
        if (c && c.email) {
          const t = rnd(24); this.sql.exec('DELETE FROM reinit WHERE nom = ? OR expire < ?', c.nom, Date.now());
          this.sql.exec('INSERT INTO reinit VALUES (?, ?, ?)', await sha(t), c.nom, Date.now() + 60 * 60e3);
          const lien = url.origin + '/?reinit=' + t;
          await this.courriel(c.email, 'Réinitialise ton mot de passe Walax Games', `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#14151f"><h2 style="margin:0 0 12px">Salut ${c.nom},</h2><p>Tu as demandé un nouveau mot de passe pour ton compte Walax Games. Clique sur le bouton ci-dessous (le lien est valide 1 heure) :</p><p style="margin:28px 0"><a href="${lien}" style="background:#ff3d6e;color:#fff;text-decoration:none;padding:14px 26px;border-radius:10px;font-weight:bold;display:inline-block">Choisir un nouveau mot de passe</a></p><p style="color:#666;font-size:13px">Si ce n'est pas toi, ignore simplement ce courriel : ton mot de passe ne change pas.</p></div>`);
        }
        return json({ ok: true });
      }
      if (path === 'reinit' && m === 'POST') {
        const b = await req.json().catch(() => ({})); const pass = String(b.pass || '');
        if (pass.length < 6 || pass.length > 100) return err('Mot de passe : 6 caractères minimum');
        const r = this.one('SELECT nom, expire FROM reinit WHERE h = ?', await sha(String(b.jeton || '')));
        if (!r || r.expire < Date.now()) return err('Ce lien a expiré ou a déjà servi. Refais une demande.', 400);
        const sel = rnd(16); this.sql.exec('UPDATE comptes SET sel = ?, hash = ? WHERE nom = ?', sel, await hashPass(pass, sel), r.nom);
        this.sql.exec('DELETE FROM reinit WHERE nom = ?', r.nom); this.sql.exec('DELETE FROM sessions WHERE nom = ?', r.nom);
        return json({ jeton: this.newSession(r.nom), nom: r.nom });
      }
      // profil public d'un joueur (avatar, niveau, succès) : /?joueur=<nom> sur le site
      if (path === 'classement' && m === 'GET') {   // public ; ?amis=1 pour mes amis seulement (connexion requise)
        const K = ['round', 'kills', 'pvpw', 'brw', 'rank', 'xp'], k = K.includes(url.searchParams.get('k')) ? url.searchParams.get('k') : 'round';
        const moi = this.user(req), amis = url.searchParams.get('amis') === '1' && moi;
        const ck = 'cl:' + k; this.cache = this.cache || new Map(); let top = !amis && this.cache.get(ck);
        if (!top || Date.now() - top.t > 60e3) {
          const rows = amis ? this.all("SELECT s.nom, s.val FROM scores s WHERE s.cle = ? AND (s.nom = ? OR s.nom IN (SELECT b FROM amis WHERE a = ? AND etat = 'ok')) ORDER BY s.val DESC, s.maj ASC LIMIT 100", k, moi, moi)
            : this.all('SELECT nom, val FROM scores WHERE cle = ? ORDER BY val DESC, maj ASC LIMIT 100', k);
          const liste = rows.map(r => { const p = this.one('SELECT data FROM profils WHERE nom = ?', r.nom); let c = {}; try { c = JSON.parse(p.data).cosm || {}; } catch (e) { } return { nom: r.nom, val: r.val, avatar: c.avatar, cadre: c.cadre }; });
          top = { t: Date.now(), liste }; if (!amis) this.cache.set(ck, top);
        }
        let rang = null;
        if (moi) { const mv = this.one('SELECT val FROM scores WHERE nom = ? AND cle = ?', moi, k); if (mv) rang = { val: mv.val, pos: ((this.one('SELECT COUNT(*) AS n FROM scores WHERE cle = ? AND val > ?', k, mv.val) || {}).n || 0) + 1 }; }
        return json({ k, liste: top.liste, rang, total: (this.one('SELECT COUNT(*) AS n FROM scores WHERE cle = ?', k) || {}).n || 0 });
      }
      if (path === 'joueur' && m === 'GET') {
        const c = this.one('SELECT nom, cree FROM comptes WHERE nom_bas = ?', String(url.searchParams.get('nom') || '').trim().toLowerCase().slice(0, 40));
        if (!c) return err('Joueur introuvable', 404);
        const p = this.one('SELECT data, maj FROM profils WHERE nom = ?', c.nom); const d = p ? JSON.parse(p.data) : {}; delete d.sync; delete d.boutique;
        const moi = this.user(req); let relation = '';
        if (moi && moi !== c.nom) { const x = this.one('SELECT etat FROM amis WHERE a = ? AND b = ?', moi, c.nom), y = this.one('SELECT etat FROM amis WHERE a = ? AND b = ?', c.nom, moi); relation = x && x.etat === 'ok' ? 'ami' : x ? 'envoyee' : y ? 'recue' : ''; }
        return json({ nom: c.nom, cree: c.cree, vu: p ? p.maj : 0, relation, carriere: carriere(this.cloudVx(c.nom)), data: d });
      }
      const nom = this.user(req); if (!nom) return err('Connexion requise', 401);
      // ---------- programme créateurs ----------
      if (path === 'createurs' && m === 'GET') {   // page Créateurs : liste publique + mon état
        const liste = this.all("SELECT code, nom, chaine, plateforme FROM createurs WHERE statut = 'accepte' ORDER BY decide DESC LIMIT 100");
        const moi = this.one('SELECT code, chaine, plateforme, abonnes, vues, contact, paiement, statut, cree, decide FROM createurs WHERE nom = ?', nom);
        const lien = this.one('SELECT code, quand FROM liens_createur WHERE nom = ?', nom);
        return json({ liste, moi: moi ? { ...moi, stats: moi.statut === 'accepte' ? this.statsCreateur(moi.code) : undefined } : null, soutien: lien ? { code: lien.code, fin: lien.quand + CREA.jours * 864e5 } : null, regles: CREA, admin: estAdmin(nom) });
      }
      if (path === 'createur/postuler' && m === 'POST') {
        const b = await req.json().catch(() => ({})), t = (v, n) => String(v || '').trim().slice(0, n);
        const code = t(b.code, 16).toUpperCase().replace(/[^A-Z0-9_]/g, ''), chaine = t(b.chaine, 200), contact = t(b.contact, 120), paiement = t(b.paiement, 160);
        const abonnes = Math.max(0, Math.min(1e9, parseInt(b.abonnes, 10) || 0)), vues = Math.max(0, Math.min(1e9, parseInt(b.vues, 10) || 0));
        if (!/^https?:\/\/\S+\.\S+/.test(chaine)) return err('Mets le lien complet de ta chaîne (https://…)');
        if (code.length < 3) return err('Ton code : 3 à 16 lettres ou chiffres');
        if (abonnes < CREA.minAbonnes) return err('Il faut au moins ' + CREA.minAbonnes.toLocaleString('fr-CA') + ' abonnés pour postuler');
        if (!contact) return err('Ajoute un courriel ou un Discord pour te joindre');
        const deja = this.one('SELECT statut FROM createurs WHERE nom = ?', nom);
        if (deja && deja.statut !== 'refuse') return err(deja.statut === 'accepte' ? 'Tu es déjà créateur' : 'Ta candidature est déjà envoyée');
        const pris = this.one('SELECT nom FROM createurs WHERE code = ?', code); if (pris && pris.nom !== nom) return err('Ce code est déjà pris, choisis-en un autre');
        if (this.one('SELECT nom FROM comptes WHERE nom_bas = ? AND nom != ?', code.toLowerCase(), nom)) return err('Ce code est le nom d\'un autre joueur, choisis-en un autre');
        this.sql.exec('DELETE FROM createurs WHERE nom = ?', nom);
        this.sql.exec("INSERT INTO createurs (code, nom, chaine, plateforme, abonnes, vues, contact, paiement, statut, cree) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'attente', ?)", code, nom, chaine, t(b.plateforme, 20), abonnes, vues, contact, paiement, Date.now());
        return json({ ok: true });
      }
      if (path === 'createur/soutenir' && m === 'POST') {   // le joueur entre un code créateur (valable CREA.jours jours, changeable)
        const b = await req.json().catch(() => ({})); const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 16);
        if (!code) { this.sql.exec('UPDATE liens_createur SET quand = 0 WHERE nom = ?', nom); return json({ ok: true, retire: true }); }
        const ip = req.headers.get('CF-Connecting-IP') || '?', k = 'crea:' + ip, f = this.fails.get(k) || { n: 0, t: Date.now() };
        if (Date.now() - f.t > 600e3) { f.n = 0; f.t = Date.now(); } if (f.n >= 10) return err('Trop d\'essais. Réessaie dans 10 minutes.', 429);
        const c = this.one("SELECT nom, code FROM createurs WHERE code = ? AND statut = 'accepte'", code);
        if (!c) { f.n++; this.fails.set(k, f); return err('Ce code créateur n\'existe pas'); }
        if (c.nom === nom) return err('Tu ne peux pas utiliser ton propre code');
        const avant = this.one('SELECT nom FROM liens_createur WHERE nom = ?', nom);
        this.sql.exec('INSERT INTO liens_createur (nom, code, quand, premier) VALUES (?, ?, ?, ?) ON CONFLICT(nom) DO UPDATE SET code = excluded.code, quand = excluded.quand', nom, c.code, Date.now(), Date.now());
        return json({ ok: true, code: c.code, createur: c.nom, fin: Date.now() + CREA.jours * 864e5, bonus: avant ? 0 : CREA.bonusJoueur });
      }
      if (path === 'admin/createurs' && m === 'GET') {
        if (!estAdmin(nom)) return err('Réservé à l\'administrateur', 403);
        const liste = this.all('SELECT * FROM createurs ORDER BY CASE statut WHEN \'attente\' THEN 0 WHEN \'accepte\' THEN 1 ELSE 2 END, cree DESC LIMIT 500');
        for (const c of liste) if (c.statut === 'accepte') c.stats = this.statsCreateur(c.code);
        return json({ liste, regles: CREA });
      }
      if (path === 'admin/createur' && m === 'POST') {
        if (!estAdmin(nom)) return err('Réservé à l\'administrateur', 403);
        const b = await req.json().catch(() => ({})); const c = this.one('SELECT * FROM createurs WHERE code = ?', String(b.code || ''));
        if (!c) return err('Créateur introuvable', 404);
        if (b.action === 'accepter') this.sql.exec("UPDATE createurs SET statut = 'accepte', decide = ? WHERE code = ?", Date.now(), c.code);
        else if (b.action === 'refuser') this.sql.exec("UPDATE createurs SET statut = 'refuse', decide = ? WHERE code = ?", Date.now(), c.code);
        else if (b.action === 'payer') this.sql.exec('UPDATE ventes_createur SET paye = ? WHERE code = ? AND paye = 0', Date.now(), c.code);
        else if (b.action === 'note') this.sql.exec('UPDATE createurs SET note = ? WHERE code = ?', String(b.note || '').slice(0, 500), c.code);
        else return err('Action inconnue');
        return json({ ok: true });
      }
      // code cadeau : crédite la monnaie d'un jeu (reçue au prochain lancement du jeu sur le site, connecté)
      if (path === 'cadeau' && m === 'POST') {
        const b = await req.json().catch(() => ({})); const brut = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40);
        const ip = req.headers.get('CF-Connecting-IP') || '?', k = 'cad:' + ip, f = this.fails.get(k) || { n: 0, t: Date.now() };
        if (Date.now() - f.t > 600e3) { f.n = 0; f.t = Date.now(); } if (f.n >= 10) return err('Trop d\'essais. Réessaie dans 10 minutes.', 429);
        const h = hex(await crypto.subtle.digest('SHA-256', enc.encode(brut))), c = CADEAUX[h];
        if (!brut || !c) { f.n++; this.fails.set(k, f); return err('Code invalide'); }
        if (this.one('SELECT h FROM cadeaux WHERE h = ? AND nom = ?', h, nom)) return err('Tu as déjà utilisé ce code');
        const u = this.one('SELECT COUNT(*) AS n FROM cadeaux WHERE h = ?', h); if (u && u.n >= (c.max || 1)) return err('Ce code a déjà été utilisé');
        this.sql.exec('INSERT INTO cadeaux VALUES (?, ?, ?)', h, nom, Date.now());
        this.sql.exec('INSERT INTO soldes (nom, jeu, a_reclamer, total) VALUES (?, ?, ?, 0) ON CONFLICT(nom, jeu) DO UPDATE SET a_reclamer = a_reclamer + excluded.a_reclamer', nom, c.jeu, c.n);
        return json({ ok: true, jeu: c.jeu, n: c.n, monnaie: (JEUX[c.jeu] || {}).monnaie || '' });
      }
      // profil du joueur : temps de jeu (mesuré par les jeux), succès, avatar/cadre/bannière/titre. Une seule requête à l'ouverture du site.
      if (path === 'profil' && (m === 'POST' || m === 'GET')) {
        const b = m === 'POST' ? await req.json().catch(() => ({})) : {};
        const d = this.profilData(nom), now = Date.now(), okId = x => typeof x === 'string' && /^[a-z0-9_-]{1,24}$/.test(x);
        // le temps ajouté ne peut pas dépasser le temps écoulé depuis le dernier envoi (+10 min)
        let reste = Math.max(0, (now - (d.sync || 0)) / 1000) + 600;
        if (b.temps && typeof b.temps === 'object') for (const [j, v] of Object.entries(b.temps).slice(0, 20)) {
          if (!okId(j)) continue; const n = Math.min(Math.max(0, Number(v) || 0), 12 * 3600, reste); if (n <= 0) continue; reste -= n; d.mes[j] = Math.round((d.mes[j] || 0) + n);
        }
        if (b.abs && typeof b.abs === 'object') for (const [j, v] of Object.entries(b.abs).slice(0, 20)) if (okId(j)) d.abs[j] = Math.max(d.abs[j] || 0, Math.min(Math.round(Number(v) || 0), 36e6));
        if (Array.isArray(b.succes)) for (const x of b.succes.slice(0, 100)) if (SUCCES_IDS.has(x) && !d.succes[x]) d.succes[x] = now;
        if (b.vxcode) this.lierCode(nom, String(b.vxcode));
        const { save, achats } = this.enrichir(nom, d);
        const rc = recompenses(d, vxDe(save), etatSrv(d).temps, b);
        try { this.majScores(nom, vxDe(save), etatSrv(d).xp); } catch (e) { }
        // objet acheté avec les jetons (prix lus dans le catalogue partagé)
        if (b.acheter !== undefined) {
          const [k, ...rr] = String(b.acheter).split(':'), idObj = rr.join(':'), prix = CAT.prix(k, idObj); if (!prix) return err('Cet objet ne s\'achète pas avec des jetons');
          const cle = k + ':' + idObj;
          if (!d.boutique[cle] && !(k === 'theme' && d.boutique[idObj])) {
            const dispo = jetonsSrv(d); if (dispo < prix) return err(`Il te manque ${prix - dispo} jetons`, 402);
            d.boutique[cle] = prix;
          }
        }
        if (b.cosm && typeof b.cosm === 'object') for (const k of ['avatar', 'cadre', 'fond', 'titre', 'theme']) if (typeof b.cosm[k] === 'string' && /^[a-z0-9_:~-]{1,60}$/.test(b.cosm[k])) d.cosm[k] = b.cosm[k];
        if (m === 'POST') { d.sync = now; this.sauverProfil(nom, d); }
        const c = this.one('SELECT cree FROM comptes WHERE nom = ?', nom);
        const demandes = (this.one("SELECT COUNT(*) AS n FROM amis WHERE b = ? AND etat = 'att'", nom) || {}).n || 0;
        // codes VOXIDE des amis : le jeu les ajoute tout seul à sa liste d'amis
        const amisVx = this.all("SELECT c.code, a.b AS nom FROM amis a JOIN codes_vx c ON c.nom = a.b WHERE a.a = ? AND a.etat = 'ok'", nom).map(r => ({ code: r.code, nom: r.nom }));
        delete d.sync; return json({ nom, cree: c ? c.cree : 0, achats, demandes, amisVx, carriere: carriere(save), recomp: rc, admin: estAdmin(nom) ? (this.one("SELECT COUNT(*) AS n FROM createurs WHERE statut = 'attente'") || {}).n || 0 : undefined, data: d });
      }
      // ===== AMIS =====
      if (path === 'amis' && m === 'GET') {
        const rows = this.all('SELECT a, b, etat, quand FROM amis WHERE a = ? OR b = ?', nom, nom);
        const amis = rows.filter(r => r.etat === 'ok' && r.a === nom).map(r => r.b), recus = rows.filter(r => r.etat === 'att' && r.b === nom).map(r => r.a), envoyes = rows.filter(r => r.etat === 'att' && r.a === nom).map(r => r.b);
        const connus = new Set([nom, ...amis, ...recus, ...envoyes]);
        // suggestions : amis de VOXIDE (codes dans la sauvegarde en ligne ou envoyés par le site) qui ont un compte Walax
        const save = this.cloudVx(nom), codes = new Set(Object.keys(save && save.social && save.social.friends || {}));
        for (const x of String(url.searchParams.get('vx') || '').split(',')) if (/^[A-Z0-9]{4,10}$/.test(x)) codes.add(x);
        const sugg = []; for (const code of [...codes].slice(0, 200)) { const r = this.one('SELECT nom FROM codes_vx WHERE code = ?', code); if (r && !connus.has(r.nom)) { connus.add(r.nom); sugg.push(r.nom); } }
        const filleuls = this.all('SELECT filleul, valide FROM parrainages WHERE parrain = ? ORDER BY quand DESC LIMIT 100', nom);
        return json({ amis: amis.slice(0, 300).map(n => this.fiche(n)), recus: recus.map(n => this.fiche(n)), envoyes: envoyes.map(n => ({ nom: n })), suggestions: sugg.slice(0, 20).map(n => this.fiche(n)),
          parrainage: { code: nom, filleuls: filleuls.map(f => ({ nom: f.filleul, valide: !!f.valide })), valides: filleuls.filter(f => f.valide).length, regles: PARR } });
      }
      if (path === 'amis' && m === 'POST') {
        const b = await req.json().catch(() => ({})); const c = this.one('SELECT nom FROM comptes WHERE nom_bas = ?', String(b.nom || '').trim().toLowerCase().slice(0, 40));
        if (!c) return err('Aucun joueur avec ce nom', 404); const autre = c.nom; if (autre === nom) return err('C\'est toi !');
        const lien = (x, y) => this.one('SELECT etat FROM amis WHERE a = ? AND b = ?', x, y), now = Date.now();
        if (b.action === 'ajouter') {
          if ((lien(nom, autre) || {}).etat === 'ok') return json({ ok: true, etat: 'ok' });
          if ((lien(autre, nom) || {}).etat === 'att') { this.sql.exec("UPDATE amis SET etat = 'ok', quand = ? WHERE a = ? AND b = ?", now, autre, nom); this.sql.exec("INSERT OR REPLACE INTO amis VALUES (?, ?, 'ok', ?)", nom, autre, now); return json({ ok: true, etat: 'ok' }); }
          if ((this.one("SELECT COUNT(*) AS n FROM amis WHERE a = ? AND etat = 'att'", nom) || {}).n >= 100) return err('Trop de demandes en attente');
          this.sql.exec("INSERT OR IGNORE INTO amis VALUES (?, ?, 'att', ?)", nom, autre, now); return json({ ok: true, etat: 'att' });
        }
        if (b.action === 'accepter') {
          if ((lien(autre, nom) || {}).etat !== 'att') return err('Plus de demande de ce joueur');
          this.sql.exec("UPDATE amis SET etat = 'ok', quand = ? WHERE a = ? AND b = ?", now, autre, nom); this.sql.exec("INSERT OR REPLACE INTO amis VALUES (?, ?, 'ok', ?)", nom, autre, now); return json({ ok: true, etat: 'ok' });
        }
        if (['refuser', 'annuler', 'retirer'].includes(b.action)) { this.sql.exec('DELETE FROM amis WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', nom, autre, autre, nom); return json({ ok: true, etat: '' }); }
        return err('Action inconnue');
      }
      if (path === 'courriel' && m === 'POST') {
        const b = await req.json().catch(() => ({})); const email = String(b.email || '').trim().toLowerCase();
        if (!EMAIL.test(email)) return err('Courriel invalide');
        const o = this.one('SELECT nom FROM comptes WHERE email = ?', email); if (o && o.nom !== nom) return err('Ce courriel est déjà utilisé par un autre compte', 409);
        this.sql.exec('UPDATE comptes SET email = ? WHERE nom = ?', email, nom); return json({ ok: true, email });
      }
      if (path === 'mot-de-passe' && m === 'POST') {
        const b = await req.json().catch(() => ({})); const c = this.one('SELECT sel, hash FROM comptes WHERE nom = ?', nom);
        if (!same(await hashPass(String(b.ancien || ''), c.sel), c.hash)) { this.fail(ip); return err('Mot de passe actuel incorrect', 401); }
        const p2 = String(b.nouveau || ''); if (p2.length < 6 || p2.length > 100) return err('Nouveau mot de passe : 6 caractères minimum');
        const sel = rnd(16); this.sql.exec('UPDATE comptes SET sel = ?, hash = ? WHERE nom = ?', sel, await hashPass(p2, sel), nom);
        const cur = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/, ''); this.sql.exec('DELETE FROM sessions WHERE nom = ? AND jeton != ?', nom, cur);
        return json({ ok: true });
      }
      if (path === 'supprimer-compte' && m === 'POST') {   // exigé par Apple : un compte créé dans l'app doit pouvoir être supprimé depuis l'app
        const b = await req.json().catch(() => ({})); const c = this.one('SELECT sel, hash FROM comptes WHERE nom = ?', nom);
        if (!c || !same(await hashPass(String(b.pass || ''), c.sel), c.hash)) { this.fail(ip); return err('Mot de passe incorrect', 401); }
        const bas = nom.toLowerCase();
        for (const [t, col] of [['sessions', 'nom'], ['sauvegardes', 'nom'], ['soldes', 'nom'], ['reinit', 'nom'], ['pseudos', 'nom'], ['sauvegardes_jeu', 'nom'], ['sauvegardes_jeu_bak', 'nom'], ['profils', 'nom'], ['codes_vx', 'nom'], ['liens_createur', 'nom'], ['createurs', 'nom'], ['amis', 'a'], ['amis', 'b'], ['parrainages', 'filleul'], ['parrainages', 'parrain']])
          try { this.sql.exec('DELETE FROM ' + t + ' WHERE ' + col + ' = ?', nom); } catch (e) { }
        try { this.sql.exec('DELETE FROM carrieres WHERE nom_bas = ?', bas); } catch (e) { }
        this.sql.exec('DELETE FROM comptes WHERE nom = ?', nom);   // les reçus d'achats (commandes, itch_achats) restent : obligation comptable
        return json({ ok: true });
      }
      if (path === 'deconnexion' && m === 'POST') { this.sql.exec('DELETE FROM sessions WHERE jeton = ?', (req.headers.get('Authorization') || '').slice(7)); return json({ ok: true }); }
      if (path === 'moi' && m === 'GET') { const c = this.one('SELECT a_reclamer, total_achete, email FROM comptes WHERE nom = ?', nom); const s = this.one('SELECT maj FROM sauvegardes WHERE nom = ?', nom); return json({ nom, email: c.email || '', recuperation: !!this.env.RESEND_API_KEY, aReclamer: c.a_reclamer, totalAchete: c.total_achete, sauvegarde: s ? s.maj : 0 }); }
      if (path === 'reclamer' && m === 'POST') {
        const j = jeuDe(url.searchParams.get('jeu'));
        if (j === 'valhook') {
          const c = this.one('SELECT a_reclamer FROM comptes WHERE nom = ?', nom); const n = c ? c.a_reclamer : 0;
          if (n > 0) this.sql.exec('UPDATE comptes SET a_reclamer = 0 WHERE nom = ?', nom);
          return json({ runes: n, montant: n, monnaie: 'runes' });
        }
        const c = this.one('SELECT a_reclamer FROM soldes WHERE nom = ? AND jeu = ?', nom, j); const n = c ? c.a_reclamer : 0;
        if (n > 0) this.sql.exec('UPDATE soldes SET a_reclamer = 0 WHERE nom = ? AND jeu = ?', nom, j);
        return json({ montant: n, monnaie: JEUX[j].monnaie });
      }
      // sauvegarde d'un jeu précis (VOXIDE…) liée au compte Walax : la même partout (site, Steam, itch.io, mobile)
      if (path === 'sauvegarde-jeu' && m === 'GET') { const j = jeuDe(url.searchParams.get('jeu')); const s = this.one('SELECT profil, maj FROM sauvegardes_jeu WHERE nom = ? AND jeu = ?', nom, j); return json(s ? { profil: JSON.parse(s.profil), maj: s.maj } : { profil: null, maj: 0 }); }
      if (path === 'sauvegarde-jeu' && m === 'PUT') {
        const j = jeuDe(url.searchParams.get('jeu')); const txt = await req.text(); if (txt.length > 900000) return err('Sauvegarde trop grosse', 413);
        const b = JSON.parse(txt); if (!b || typeof b.profil !== 'object' || !b.profil) return err('Sauvegarde invalide');
        // ANTI-RECUL : une copie du jeu restée ouverte avec une vieille sauvegarde ne peut plus écraser une sauvegarde plus avancée
        // (progression = somme des statistiques, qui ne font que monter). On renvoie alors la plus avancée au jeu.
        const old = this.one('SELECT profil, maj FROM sauvegardes_jeu WHERE nom = ? AND jeu = ?', nom, j);
        if (old) {
          let op = null; try { op = JSON.parse(old.profil); } catch (e) { }
          const sc = p => { let t = 0; const st = p && p.stats; if (st && typeof st === 'object') for (const v of Object.values(st)) if (typeof v === 'number' && isFinite(v) && v > 0) t += v; return t; };
          if (op && !b.force && sc(b.profil) < sc(op) - 3) return json({ ok: false, plusAncienne: 1, profil: op, maj: old.maj }, 409);
          this.sql.exec('INSERT INTO sauvegardes_jeu_bak VALUES (?, ?, ?, ?) ON CONFLICT(nom, jeu) DO UPDATE SET profil = excluded.profil, maj = excluded.maj', nom, j, old.profil, old.maj);
        }
        const maj = Number(b.maj) || Date.now(); this.sql.exec('INSERT INTO sauvegardes_jeu VALUES (?, ?, ?, ?) ON CONFLICT(nom, jeu) DO UPDATE SET profil = excluded.profil, maj = excluded.maj', nom, j, JSON.stringify(b.profil), maj);
        try { if (j === 'voxide') this.majScores(nom, vxDe(b.profil)); } catch (e) { }
        return json({ ok: true, maj });
      }
      if (path === 'sauvegarde' && m === 'GET') { const s = this.one('SELECT profil, maj FROM sauvegardes WHERE nom = ?', nom); return json(s ? { profil: JSON.parse(s.profil), maj: s.maj } : { profil: null }); }
      if (path === 'sauvegarde' && m === 'PUT') {
        const txt = await req.text(); if (txt.length > MAX_SAVE) return err('Sauvegarde trop grosse', 413);
        const b = JSON.parse(txt); if (!b || typeof b.profil !== 'object') return err('Sauvegarde invalide');
        const maj = Number(b.maj) || Date.now(); this.sql.exec('INSERT INTO sauvegardes VALUES (?, ?, ?) ON CONFLICT(nom) DO UPDATE SET profil = excluded.profil, maj = excluded.maj', nom, JSON.stringify(b.profil), maj);
        return json({ ok: true, maj });
      }
      if (path === 'acheter' && m === 'POST') {
        if (!this.env.STRIPE_SECRET) return err('Les paiements ne sont pas encore activés sur ce serveur.', 503);
        const b = await req.json().catch(() => ({})); const j = jeuDe(b.jeu); const pack = JEUX[j].packs[b.pack]; if (!pack) return err('Pack inconnu');
        const back = /^https?:\/\//.test(b.retour || '') && new URL(b.retour).host === url.host ? b.retour : url.origin + '/';
        const f = new URLSearchParams({
          mode: 'payment', 'success_url': back + (back.includes('?') ? '&' : '?') + 'achat=ok', 'cancel_url': back + (back.includes('?') ? '&' : '?') + 'achat=annule',
          'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': CURRENCY, 'line_items[0][price_data][unit_amount]': String(pack.cents),
          'line_items[0][price_data][product_data][name]': `${pack.nom} — ${pack.runes + pack.bonus} ${JEUX[j].monnaie} (${({ valhook: 'VALHOOK', yeet: 'Yeet Express', concierge: 'Le Concierge', voxide: 'VOXIDE' })[j] || j})`,
          'metadata[nom]': nom, 'metadata[pack]': b.pack, 'metadata[jeu]': j, 'client_reference_id': nom,
        });
        const r = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: 'Bearer ' + this.env.STRIPE_SECRET, 'Content-Type': 'application/x-www-form-urlencoded' }, body: f });
        const d = await r.json(); if (!r.ok) return err('Stripe : ' + (d.error && d.error.message || 'erreur'), 502);
        this.sql.exec('INSERT OR IGNORE INTO commandes VALUES (?, ?, ?, ?, ?, ?, ?)', d.id, nom, j + ':' + b.pack, pack.runes + pack.bonus, pack.cents, 'ouverte', Date.now());
        return json({ url: d.url });
      }
      return err('Route inconnue', 404);
    } catch (e) { console.log('ERR', path, e && e.stack); return err('Erreur serveur (' + String(e && e.message || e).slice(0, 80) + ')', 500); }
  }

  // Stripe confirme le paiement ici. La signature prouve que le message vient bien de Stripe.
  async webhook(req) {
    const secret = this.env.STRIPE_WEBHOOK_SECRET; if (!secret) return err('webhook non configuré', 503);
    const body = await req.text(); const sig = req.headers.get('Stripe-Signature') || '';
    const parts = Object.fromEntries(sig.split(',').map(x => x.split('=')).filter(x => x.length === 2).map(([k, v]) => [k, v]));
    const v1s = sig.split(',').filter(x => x.startsWith('v1=')).map(x => x.slice(3));
    const t = Number(parts.t); if (!t || Math.abs(Date.now() / 1000 - t) > 600) return err('signature expirée', 400);
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const expect = hex(await crypto.subtle.sign('HMAC', key, enc.encode(t + '.' + body)));
    if (!v1s.some(v => same(v, expect))) return err('signature invalide', 400);
    const ev = JSON.parse(body);
    if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') {
      const s = ev.data.object; if (s.payment_status !== 'paid') return json({ ok: true, attente: true });
      const j = jeuDe(s.metadata && s.metadata.jeu);
      const nom = s.metadata && s.metadata.nom, pack = JEUX[j].packs[s.metadata && s.metadata.pack];
      if (!nom || !pack) return json({ ok: true, ignore: true });
      const o = this.one('SELECT statut FROM commandes WHERE id = ?', s.id);
      if (o && o.statut === 'payee') return json({ ok: true, deja: true });   // jamais créditer deux fois
      const n = pack.runes + pack.bonus;
      this.sql.exec('INSERT INTO commandes VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET statut = ?', s.id, nom, s.metadata.pack, n, s.amount_total || pack.cents, 'payee', Date.now(), 'payee');
      try { const brut = s.amount_total || pack.cents; this.venteCreateur('stripe:' + s.id, nom, j, s.metadata.pack, brut, Math.round(brut - brut * 0.029 - 30), (s.currency || 'cad').toUpperCase()); } catch (e) { }
      if (j === 'valhook') this.sql.exec('UPDATE comptes SET a_reclamer = a_reclamer + ?, total_achete = total_achete + ? WHERE nom = ?', n, n, nom);
      else this.sql.exec('INSERT INTO soldes (nom, jeu, a_reclamer, total) VALUES (?, ?, ?, ?) ON CONFLICT(nom, jeu) DO UPDATE SET a_reclamer = a_reclamer + excluded.a_reclamer, total = total + excluded.total', nom, j, n, n);
    }
    return json({ ok: true });
  }
}
