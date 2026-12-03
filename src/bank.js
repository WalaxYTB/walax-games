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
export const JEUX = {
  valhook: { monnaie: 'runes', packs: PACKS },
  concierge: { monnaie: 'gemmes', packs: {
    p1: { runes: 120, bonus: 0, cents: 499, nom: 'Poignée de gemmes' },
    p2: { runes: 240, bonus: 20, cents: 999, nom: 'Sac de gemmes' },
    p3: { runes: 480, bonus: 80, cents: 1999, nom: 'Coffre de gemmes' },
    p4: { runes: 1200, bonus: 300, cents: 4999, nom: 'Trésor du concierge' } } },
  voxide: { monnaie: 'gemmes', packs: {
    p1: { runes: 500, bonus: 0, cents: 599, nom: 'Pochette de gemmes' },
    p2: { runes: 1000, bonus: 0, cents: 1099, nom: 'Sac de gemmes' },
    p3: { runes: 2800, bonus: 0, cents: 2699, nom: 'Coffre de gemmes' },
    p4: { runes: 5000, bonus: 0, cents: 4299, nom: 'Trésor de gemmes' },
    p5: { runes: 13500, bonus: 0, cents: 10499, nom: 'Montagne de gemmes' } } },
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
function same(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

export class Bank extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.fails = new Map();
    this.sql.exec(`CREATE TABLE IF NOT EXISTS comptes (nom TEXT PRIMARY KEY, nom_bas TEXT UNIQUE, sel TEXT, hash TEXT, a_reclamer INTEGER DEFAULT 0, total_achete INTEGER DEFAULT 0, cree INTEGER);
      CREATE TABLE IF NOT EXISTS sessions (jeton TEXT PRIMARY KEY, nom TEXT, expire INTEGER);
      CREATE TABLE IF NOT EXISTS commandes (id TEXT PRIMARY KEY, nom TEXT, pack TEXT, runes INTEGER, cents INTEGER, statut TEXT, quand INTEGER);
      CREATE TABLE IF NOT EXISTS sauvegardes (nom TEXT PRIMARY KEY, profil TEXT, maj INTEGER);
      CREATE TABLE IF NOT EXISTS soldes (nom TEXT, jeu TEXT, a_reclamer INTEGER DEFAULT 0, total INTEGER DEFAULT 0, PRIMARY KEY (nom, jeu));`);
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

  async fetch(req) {
    const url = new URL(req.url), path = url.pathname.slice(5), m = req.method;
    const ip = req.headers.get('CF-Connecting-IP') || '?';
    try {
      if (path === 'packs' && m === 'GET') { const j = jeuDe(url.searchParams.get('jeu')); return json({ jeu: j, monnaie: JEUX[j].monnaie, packs: JEUX[j].packs, devise: CURRENCY, actif: !!this.env.STRIPE_SECRET }); }
      if (path === 'stripe-webhook' && m === 'POST') return await this.webhook(req);
      if ((path === 'inscription' || path === 'connexion') && m === 'POST') {
        if (this.limited(ip)) return err('Trop d\'essais. Réessaie dans 10 minutes.', 429);
        const b = await req.json().catch(() => ({})); const nom = String(b.nom || '').trim(), pass = String(b.pass || '');
        if (!NAME.test(nom)) return err('Nom : 3 à 20 lettres, chiffres, - ou _');
        if (pass.length < 6 || pass.length > 100) return err('Mot de passe : 6 caractères minimum');
        if (path === 'inscription') {
          if (this.one('SELECT nom FROM comptes WHERE nom_bas = ?', nom.toLowerCase())) return err('Ce nom est déjà pris', 409);
          const sel = rnd(16); this.sql.exec('INSERT INTO comptes (nom, nom_bas, sel, hash, cree) VALUES (?, ?, ?, ?, ?)', nom, nom.toLowerCase(), sel, await hashPass(pass, sel), Date.now());
          return json({ jeton: this.newSession(nom), nom });
        }
        const c = this.one('SELECT nom, sel, hash FROM comptes WHERE nom_bas = ?', nom.toLowerCase());
        if (!c || !same(await hashPass(pass, c.sel), c.hash)) { this.fail(ip); return err('Nom ou mot de passe incorrect', 401); }
        return json({ jeton: this.newSession(c.nom), nom: c.nom });
      }
      const nom = this.user(req); if (!nom) return err('Connexion requise', 401);
      if (path === 'deconnexion' && m === 'POST') { this.sql.exec('DELETE FROM sessions WHERE jeton = ?', (req.headers.get('Authorization') || '').slice(7)); return json({ ok: true }); }
      if (path === 'moi' && m === 'GET') { const c = this.one('SELECT a_reclamer, total_achete FROM comptes WHERE nom = ?', nom); const s = this.one('SELECT maj FROM sauvegardes WHERE nom = ?', nom); return json({ nom, aReclamer: c.a_reclamer, totalAchete: c.total_achete, sauvegarde: s ? s.maj : 0 }); }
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
    } catch (e) { return err('Erreur serveur', 500); }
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
