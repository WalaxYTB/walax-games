// Compte VALHOOK : un seul compte partout (site, itch.io, .exe), runes achetées et profil gardés sur le serveur.
import { G, emit, fmt } from './core.js';
import { saveProfile, newProfile } from './save.js';
import { DEFAULT_SKINS } from './data.js';
import { svg } from './icons.js';
import { adsOn, rewardsLeft, showRewarded, REWARD_RUNES } from './ads.js';

const PUBLIC_SERVER = 'https://walaxgames.com';
export const A = { base: null, nom: null, jeton: null, packs: null, devise: 'cad', actif: false, sync: 0, ready: false };
const KEY = 'valhook_compte';
const tryLS = (f, d) => { try { return f(); } catch (e) { return d; } };

async function api(path, opts = {}) {
  if (!A.base) throw new Error('Serveur indisponible');
  const h = { 'Content-Type': 'application/json' }; if (A.jeton) h.Authorization = 'Bearer ' + A.jeton;
  const r = await fetch(A.base + '/api/' + path, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined, cache: 'no-store' });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && A.jeton && path !== 'connexion') { forget(); }
  if (!r.ok) throw new Error(d.erreur || ('Erreur ' + r.status));
  return d;
}
function remember() { tryLS(() => localStorage.setItem(KEY, JSON.stringify({ nom: A.nom, jeton: A.jeton }))); emit('compte'); }
function forget() { A.nom = A.jeton = null; tryLS(() => localStorage.removeItem(KEY)); emit('compte'); }

export async function initAccount() {
  const onClaude = /(^|\.)claude\.ai$|claudeusercontent|anthropic/.test(location.hostname) || !!(window.claude && window.claude.use);
  if (window.VALHOOK_SERVER) A.base = window.VALHOOK_SERVER.replace(/\/$/, '');
  else if (!onClaude && location.protocol.startsWith('http')) {
    try { const h = await fetch('/health', { cache: 'no-store' }); if (h.ok && (await h.json()).jeu === 'VALHOOK') A.base = location.origin; } catch (e) { }
    if (!A.base) A.base = PUBLIC_SERVER;   // itch.io ou autre hébergeur : on parle au serveur officiel
  }
  const s = tryLS(() => JSON.parse(localStorage.getItem(KEY) || 'null'), null);
  if (s && s.jeton) { A.nom = s.nom; A.jeton = s.jeton; }
  if (A.base) { try { const p = await api('packs'); A.packs = p.packs; A.devise = p.devise; A.actif = p.actif; } catch (e) { A.base = onClaude ? null : A.base; } }
  A.ready = true; emit('compte');
  if (A.jeton) { await pullProfile(); await claim(); }
  const q = new URLSearchParams(location.search);
  if (q.has('achat')) { const ok = q.get('achat') === 'ok'; history.replaceState(null, '', location.pathname); if (ok) setTimeout(claim, 1500); else emit('toast', 'Achat annulé', 'warn'); }
  // retour de la page de paiement (ou d'un autre appareil) : on vérifie quand la fenêtre reprend le focus
  window.addEventListener('focus', () => { if (A.jeton && A.attente && Date.now() - A.attente < 30 * 60e3 && Date.now() - (A.lastClaim || 0) > 4000) claim(); });
  G.onProfileSaved = () => { if (!A.jeton) return; clearTimeout(A.sync); A.sync = setTimeout(pushProfile, 4000); };
}

export async function claim() {
  if (!A.jeton) return 0; A.lastClaim = Date.now();
  try {
    const d = await api('reclamer', { method: 'POST' });
    if (d.runes > 0) { G.profile.runes += d.runes; saveProfile(); pushProfile(); emit('toast', `+${fmt(d.runes)} runes ajoutées à ton compte. Merci !`, 'rune'); emit('runesAchetees', d.runes); }
    return d.runes;
  } catch (e) { return 0; }
}
async function pullProfile() {
  try {
    const d = await api('sauvegarde');
    if (d.profil && (d.maj || 0) > (G.profile._maj || 0)) {
      const p = d.profil; G.profile = { ...newProfile(), ...p, pass: { ...newProfile().pass, ...(p.pass || {}) }, equipped: { ...DEFAULT_SKINS, ...(p.equipped || {}) } };
      for (const v of Object.values(DEFAULT_SKINS)) if (!G.profile.skins.includes(v)) G.profile.skins.push(v);
      G.profile._maj = d.maj; saveProfile(true); emit('profileLoaded'); emit('toast', 'Profil du compte chargé', 'rune');
    } else await pushProfile();
  } catch (e) { }
}
export async function pushProfile() {
  if (!A.jeton) return; clearTimeout(A.sync);
  const p = { ...G.profile }; if (p.realRunes !== undefined) { p.runes = p.realRunes; delete p.realRunes; }
  try { await api('sauvegarde', { method: 'PUT', body: { profil: p, maj: G.profile._maj || Date.now() } }); } catch (e) { }
}
export async function login(nom, pass, create) {
  const d = await api(create ? 'inscription' : 'connexion', { method: 'POST', body: { nom, pass } });
  A.nom = d.nom; A.jeton = d.jeton; remember(); await pullProfile(); await claim(); return d;
}
export async function logout() { try { await pushProfile(); await api('deconnexion', { method: 'POST' }); } catch (e) { } forget(); }
export async function buy(pack) {
  const retour = location.protocol.startsWith('http') && !window.VALHOOK_SERVER ? location.origin + location.pathname : A.base + '/';
  // dans le site (cadre) : fenêtre ouverte tout de suite, sinon le navigateur la bloque
  A.attente = Date.now();
  const win = !window.VALHOOK_OPEN && window.top !== window ? window.open('', '_blank') : null;
  let d; try { d = await api('acheter', { method: 'POST', body: { pack, retour } }); } catch (e) { if (win) win.close(); throw e; }
  // .exe : on ouvre le navigateur ; site : on y va directement
  if (window.VALHOOK_OPEN) window.VALHOOK_OPEN(d.url); else if (win) win.location.href = d.url; else if (window.top !== window) window.open(d.url, '_blank'); else location.href = d.url;
}
export const price = c => (c / 100).toLocaleString('fr-CA', { style: 'currency', currency: A.devise.toUpperCase() });

// ---------- Vue « Runes » de la boutique ----------
export function runesView(body, rerender) {
  const packIcons = ['coin', 'moneybag', 'chest', 'kraken'];
  if (!A.ready) { body.innerHTML = `<div class="acc-wait">Connexion au serveur…</div>`; return; }
  if (!A.base) { body.innerHTML = `<div class="accbox"><div class="acc-ic">${svg('lock')}</div><div><h3>Achats indisponibles ici</h3><p>Les packs de runes et le compte VALHOOK se trouvent sur le site officiel : <b>valhook.cedrik-bastionz.workers.dev</b></p></div></div>`; return; }
  const acc = A.jeton
    ? `<div class="accbox on"><div class="acc-ic">${svg('person')}</div><div class="acc-t"><small>Compte connecté</small><h3>${esc(A.nom)}</h3><p>Tes runes et tes skins te suivent sur le site, itch.io et la version PC.</p></div><button class="btn ghost" id="acc-out">Déconnexion</button></div>`
    : `<div class="accbox"><div class="acc-ic">${svg('key')}</div><div class="acc-t"><h3>Ton compte VALHOOK</h3><p>Crée un compte pour acheter des runes et garder ta collection partout où tu joues.</p>
       <div class="acc-form"><input id="acc-n" maxlength="20" placeholder="Nom de viking" autocomplete="username"><input id="acc-p" type="password" maxlength="100" placeholder="Mot de passe" autocomplete="current-password">
       <button class="btn" id="acc-in">Connexion</button><button class="btn gold" id="acc-new">Créer un compte</button></div><div class="acc-err" id="acc-err"></div></div></div>`;
  const packs = A.packs ? Object.entries(A.packs).map(([id, p], i) => `<div class="rpack r${i}" data-p="${id}">${p.bonus ? `<div class="rp-bonus">+${p.bonus.toLocaleString('fr-CA')} offertes</div>` : ''}<div class="rp-ic">${svg(packIcons[i])}</div><div class="rp-n"><b class="rnc">ᚱ</b>${(p.runes + p.bonus).toLocaleString('fr-CA')}</div><div class="rp-name">${p.nom}</div><button class="btn gold rp-buy" ${A.actif ? '' : 'disabled'}>${A.actif ? price(p.cents) : 'Bientôt'}</button></div>`).join('') : '';
  const ad = adsOn() ? `<div class="adrw"><div class="acc-ic">${svg('play')}</div><div class="acc-t"><h3>Runes gratuites</h3><p>Regarde une courte pub et gagne <b>${REWARD_RUNES} runes</b>. Encore <b>${Math.max(0, rewardsLeft())}</b> aujourd'hui.</p></div><button class="btn gold" id="ad-go" ${rewardsLeft() > 0 ? '' : 'disabled'}>Regarder</button></div>` : '';
  body.innerHTML = acc + ad + `<div class="shsec"><h3>Packs de runes</h3><span>${svg('lock')} Paiement sécurisé par Stripe · les runes arrivent dans ton compte en quelques secondes</span></div><div class="rpacks">${packs}</div>`;
  const err = m => { const e = body.querySelector('#acc-err'); if (e) e.textContent = m; };
  const go = async create => { const n = body.querySelector('#acc-n').value.trim(), p = body.querySelector('#acc-p').value; err(''); try { await login(n, p, create); rerender(); emit('toast', create ? 'Compte créé. Bienvenue, ' + A.nom + ' !' : 'Connecté', 'rune'); } catch (e) { err(e.message); } };
  const bi = body.querySelector('#acc-in'); if (bi) { bi.onclick = () => go(false); body.querySelector('#acc-new').onclick = () => go(true); body.querySelector('#acc-p').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(false); }; body.querySelector('#acc-n').onkeydown = e => e.stopPropagation(); }
  const ag = body.querySelector('#ad-go'); if (ag) ag.onclick = () => { ag.disabled = true; showRewarded(() => { saveProfile(); rerender(); }); };
  const bo = body.querySelector('#acc-out'); if (bo) bo.onclick = async () => { await logout(); rerender(); };
  body.querySelectorAll('.rpack').forEach(c => c.querySelector('button').onclick = async () => {
    if (!A.jeton) { err('Connecte-toi d\'abord pour acheter.'); body.querySelector('#acc-n') && body.querySelector('#acc-n').focus(); return; }
    const b = c.querySelector('button'); b.disabled = true; b.textContent = 'Ouverture…';
    try { await buy(c.dataset.p); } catch (e) { emit('toast', e.message, 'warn'); } setTimeout(() => rerender(), 2500);
  });
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
