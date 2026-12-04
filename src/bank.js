// VALHOOK — Banque : comptes joueurs, packs de runes payés avec Stripe, sauvegarde du profil.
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
// boutique de thèmes du site (jetons gagnés en jouant) — mêmes prix et succès que site/portail/profil.js
const THEMES_PRIX = { sakura: 300, glace: 300, neon: 600, vampire: 800, aurore: 1000 };
const SUCCES_IDS = new Set(['w_compte', 'w_look', 'w_1h', 'w_5h', 'w_20h', 'w_100h', 'w_2jeux', 'w_achat', 'v_k100', 'v_k1000', 'v_k10000', 'v_r10', 'v_r30', 'v_r50', 'v_boss', 'v_h1000', 'v_pk100', 'v_pk1000', 'v_pw10', 'v_pw50', 'v_serie', 'v_rk', 'v_br1', 'v_br10', 'v_secret', 'v_niv']);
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
      CREATE TABLE IF NOT EXISTS profils (nom TEXT PRIMARY KEY, data TEXT, maj INTEGER);`);
    try { this.sql.exec('ALTER TABLE comptes ADD COLUMN email TEXT'); } catch (e) { }
    try { this.sql.exec('CREATE UNIQUE INDEX IF NOT EXISTS comptes_email ON comptes(email)'); } catch (e) { }
  }
  one(q, ...a) { const r = this.sql.exec(q, ...a).toArray(); return r[0] || null; }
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
        const prendre = (cle, pack, qte) => { if (this.one('SELECT cle FROM itch_achats WHERE cle = ?', cle)) return; this.sql.exec('INSERT INTO itch_achats VALUES (?, ?, ?, ?, ?)', cle, j, pack, qte, Date.now()); const pk = JEUX[j].packs[pack]; gems += (pk.runes + pk.bonus) * qte; lignes.push({ pack, nom: pk.nom, qte }); };
        const achatsDe = async (user, pack, gid) => { const r = await api('/games/' + gid + '/purchases?user_id=' + encodeURIComponent(user)); for (const a of (Array.isArray(r.purchases) ? r.purchases : r.purchases && typeof r.purchases === 'object' ? Object.values(r.purchases) : [])) if (!a.status || /^(complete|completed|success|successful|paid)$/i.test(String(a.status))) prendre('p:' + a.id, pack, Math.max(1, a.quantity | 0 || 1)); };
        if (b.token) try {   // compte itch.io connecté (OAuth) : on lit son identifiant, impossible à falsifier
          const tok = String(b.token).slice(0, 200), pr = await api('/profile', tok); uid = pr && pr.user && pr.user.id;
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
            if (lignes.length === n0 && !(dk.owner && dk.owner.id)) prendre('k:' + dk.id, pack, 1);   // achat sans compte itch.io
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
      if (path === 'joueur' && m === 'GET') {
        const c = this.one('SELECT nom, cree FROM comptes WHERE nom_bas = ?', String(url.searchParams.get('nom') || '').trim().toLowerCase().slice(0, 40));
        if (!c) return err('Joueur introuvable', 404);
        const p = this.one('SELECT data FROM profils WHERE nom = ?', c.nom); const d = p ? JSON.parse(p.data) : {}; delete d.sync;
        return json({ nom: c.nom, cree: c.cree, data: d });
      }
      const nom = this.user(req); if (!nom) return err('Connexion requise', 401);
      // profil du joueur : temps de jeu (mesuré par les jeux), succès, avatar/cadre/bannière/titre. Une seule requête à l'ouverture du site.
      if (path === 'profil' && (m === 'POST' || m === 'GET')) {
        const b = m === 'POST' ? await req.json().catch(() => ({})) : {};
        const row = this.one('SELECT data FROM profils WHERE nom = ?', nom); const d = row ? JSON.parse(row.data) : {};
        for (const k of ['cosm', 'mes', 'abs', 'succes', 'boutique']) if (!d[k] || typeof d[k] !== 'object') d[k] = {};
        const now = Date.now(), okId = x => typeof x === 'string' && /^[a-z0-9_-]{1,24}$/.test(x);
        // le temps ajouté ne peut pas dépasser le temps écoulé depuis le dernier envoi (+10 min)
        let reste = Math.max(0, (now - (d.sync || 0)) / 1000) + 600;
        if (b.temps && typeof b.temps === 'object') for (const [j, v] of Object.entries(b.temps).slice(0, 20)) {
          if (!okId(j)) continue; const n = Math.min(Math.max(0, Number(v) || 0), 12 * 3600, reste); if (n <= 0) continue; reste -= n; d.mes[j] = Math.round((d.mes[j] || 0) + n);
        }
        if (b.abs && typeof b.abs === 'object') for (const [j, v] of Object.entries(b.abs).slice(0, 20)) if (okId(j)) d.abs[j] = Math.max(d.abs[j] || 0, Math.min(Math.round(Number(v) || 0), 36e6));
        if (Array.isArray(b.succes)) for (const x of b.succes.slice(0, 100)) if (typeof x === 'string' && /^[a-z0-9_]{2,30}$/.test(x) && !d.succes[x] && Object.keys(d.succes).length < 300) d.succes[x] = now;
        // thème acheté avec les jetons : 1 par minute de jeu + 25 par succès (même calcul que profil.js), moins les achats
        if (b.acheter !== undefined) {
          const prix = THEMES_PRIX[b.acheter]; if (!prix) return err('Thème inconnu');
          if (!d.boutique[b.acheter]) {
            let t = 0; for (const j of new Set([...Object.keys(d.mes), ...Object.keys(d.abs)])) t += Math.max(d.mes[j] || 0, d.abs[j] || 0);
            const gagnes = Math.floor(t / 60) + 25 * Object.keys(d.succes).filter(x => SUCCES_IDS.has(x)).length, dep = Object.values(d.boutique).reduce((a, v) => a + (Number(v) || 0), 0);
            if (gagnes - dep < prix) return err(`Il te manque ${prix - (gagnes - dep)} jetons`, 402);
            d.boutique[b.acheter] = prix;
          }
        }
        if (b.cosm && typeof b.cosm === 'object') for (const k of ['avatar', 'cadre', 'fond', 'titre', 'theme']) if (typeof b.cosm[k] === 'string' && /^[a-z0-9_:-]{1,40}$/.test(b.cosm[k])) d.cosm[k] = b.cosm[k];
        if (m === 'POST') { d.sync = now; this.sql.exec('INSERT INTO profils VALUES (?, ?, ?) ON CONFLICT(nom) DO UPDATE SET data = excluded.data, maj = excluded.maj', nom, JSON.stringify(d), now); }
        const c = this.one('SELECT cree FROM comptes WHERE nom = ?', nom), a = this.one("SELECT COUNT(*) AS n FROM commandes WHERE nom = ? AND statut = 'payee'", nom);
        delete d.sync; return json({ nom, cree: c ? c.cree : 0, achats: a ? a.n : 0, data: d });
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
        const maj = Number(b.maj) || Date.now(); this.sql.exec('INSERT INTO sauvegardes_jeu VALUES (?, ?, ?, ?) ON CONFLICT(nom, jeu) DO UPDATE SET profil = excluded.profil, maj = excluded.maj', nom, j, JSON.stringify(b.profil), maj);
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
      if (j === 'valhook') this.sql.exec('UPDATE comptes SET a_reclamer = a_reclamer + ?, total_achete = total_achete + ? WHERE nom = ?', n, n, nom);
      else this.sql.exec('INSERT INTO soldes (nom, jeu, a_reclamer, total) VALUES (?, ?, ?, ?) ON CONFLICT(nom, jeu) DO UPDATE SET a_reclamer = a_reclamer + excluded.a_reclamer, total = total + excluded.total', nom, j, n, n);
    }
    return json({ ok: true });
  }
}
