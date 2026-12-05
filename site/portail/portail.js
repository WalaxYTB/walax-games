// Walax Games — portail v2 (accueil, catégories, page de jeu, recherche, compte unique)
(() => {
  const LOCALE = (window.WalaxI18n && WalaxI18n.loc) || 'fr-CA';
  const C = window.WALAX || {}; const API = (C.serveur || '') + '/api/';
  const KEY = 'valhook_compte';            // même session que dans les jeux
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = {
    play: '<svg class="f" viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>',
    users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.4 3.6 5.2"/></svg>',
    full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    keys: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h1M10 10h1M14 10h1M18 10h0M7 14h10"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    film: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.5v5l4.5-2.5z"/></svg>',
    vol: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg>',
    share: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/></svg>',
    tag: '<svg viewBox="0 0 24 24"><path d="M3 12V4.5A1.5 1.5 0 0 1 4.5 3H12l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/></svg>',
    card: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/></svg>',
    devices: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="14" height="10" rx="1.5"/><path d="M6 18h6M9 14v4"/><rect x="17" y="8" width="5" height="12" rx="1.2"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
    bolt: '<svg viewBox="0 0 24 24"><path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/></svg>',
    ghost: '<svg viewBox="0 0 24 24"><path d="M5 20V10a7 7 0 0 1 14 0v10l-2.3-1.6L14.3 20 12 18.4 9.7 20l-2.4-1.6z"/><circle cx="9.5" cy="10.5" r="1"/><circle cx="14.5" cy="10.5" r="1"/></svg>',
    map: '<svg viewBox="0 0 24 24"><path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/></svg>',
    ext: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V7.5A1.5 1.5 0 0 1 5.5 6H10"/></svg>',
    cine: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M2.5 9.5h19M2.5 14.5h19"/></svg>',
    dl: '<svg viewBox="0 0 24 24"><path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5M4 16.5v2A2 2 0 0 0 6 20.5h12a2 2 0 0 0 2-2v-2"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M3.5 11L12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/></svg>',
  };
  const CATS = [['multijoueur', 'Multijoueur', 'users', '#4fa3ff'], ['action', 'Action', 'bolt', '#ff8a1f'], ['tir', 'Tir', 'target', '#3ee08a'], ['horreur', 'Horreur', 'ghost', '#e0413e'], ['coop', 'Coop', 'users', '#ffb020'], ['aventure', 'Aventure', 'map', '#2ec4b6'], ['infiltration', 'Infiltration', 'eye', '#b44dff']];
  const catOf = id => CATS.find(c => c[0] === id);
  let JEUX = [], heroT = 0, filter = 'tous';
  const S = { nom: null, jeton: null };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }

  // ---------- compte ----------
  async function api(path, body) {
    const h = { 'Content-Type': 'application/json' }; if (S.jeton) h.Authorization = 'Bearer ' + S.jeton;
    const r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({})); if (!r.ok) { if (r.status === 401 && S.jeton && body === undefined) logoutLocal(); throw new Error(d.erreur || 'Erreur ' + r.status); } return d;
  }
  const WP = () => window.WalaxProfil;
  function saveS() { try { localStorage.setItem(KEY, JSON.stringify({ nom: S.nom, jeton: S.jeton })); } catch (e) { } renderAcc(); if (WP()) WP().sync().then(() => { if (new URLSearchParams(location.search).has('profil')) route(); }); }
  function logoutLocal() { S.nom = S.jeton = null; try { localStorage.removeItem(KEY); } catch (e) { } renderAcc(); if (WP()) WP().sync({ silencieux: true }); }
  function renderAcc() {
    const b = $('#accbtn');
    majBadge();
    if (S.jeton) { b.className = 'acc'; b.setAttribute('translate', 'no'); b.innerHTML = WP() ? WP().mini(S.nom) : `<span class="av">${esc(S.nom[0].toUpperCase())}</span><span class="nm">${esc(S.nom)}</span>`; b.title = 'Mon profil'; }
    else { b.className = 'acc out'; b.removeAttribute('translate'); b.innerHTML = 'Se connecter'; }
  }
  function modal(html) { if (window.WalaxSfx && $('#modal').hidden) WalaxSfx.play('ouvrir'); $('#mbox').innerHTML = `<button class="mx" data-x aria-label="Fermer">${I.x}</button>` + html; $('#modal').hidden = false; $('#mbox [data-x]').onclick = closeModal; }
  function closeModal() { $('#modal').hidden = true; }
  $('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });
  const eyeI = '<svg viewBox="0 0 24 24"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const eyeOffI = '<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.6A10 10 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.2 3.9M6.6 6.6C4 8.3 2.5 12 2.5 12s3.5 6.5 9.5 6.5a9.6 9.6 0 0 0 4.4-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  const mailI = '<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>';
  const lockI = '<svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>';
  const userI = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.4 4.2-6.5 8-6.5s7 2.1 8 6.5"/></svg>';
  const fld = (id, label, icon, attrs, hint = '') => `<label class="fld2"><span class="fl">${label}</span><span class="fi2">${icon}<input id="${id}" ${attrs}>${/type="password"/.test(attrs) ? `<button type="button" class="eye" data-eye="${id}" aria-label="Afficher le mot de passe">${eyeI}</button>` : ''}</span>${hint ? `<small class="fh">${hint}</small>` : ''}</label>`;
  function wireForm(go) {
    $$('#mbox [data-eye]').forEach(b => b.onclick = () => { const i = $('#' + b.dataset.eye); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.innerHTML = show ? eyeOffI : eyeI; i.focus(); });
    $$('#mbox input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }));
    $('#m-go').onclick = go; setTimeout(() => { const f = $('#mbox input'); f && f.focus(); }, 60);
  }
  async function busy(fn) { const b = $('#m-go'), t = b.innerHTML; $('#m-err').textContent = ''; b.disabled = true; b.innerHTML = '<span class="bspin"></span>'; try { await fn(); } catch (e) { const el = $('#m-err'); if (el) el.textContent = e.message; } const b2 = $('#m-go'); if (b2) { b2.disabled = false; b2.innerHTML = t; } }
  function strength(v) { let n = 0; if (v.length >= 6) n++; if (v.length >= 10) n++; if (/[A-Z]/.test(v) && /[a-z]/.test(v)) n++; if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) n++; return n; }
  function accountModal(mode = 'connexion') {
    if (S.jeton) return profileModal();
    if (mode === 'oubli') return forgotModal();
    const isNew = mode === 'inscription';
    modal(`<div class="mhead"><span class="mlogo"><svg viewBox="0 0 40 40"><path d="M5 9h7l4 15 4-15h0l4 15 4-15h7l-8 24h-6l-3.5-11L14 33H8z"/></svg></span><h2>${isNew ? 'Crée ton compte Walax' : 'Connexion à Walax'}</h2>${isNew && (() => { try { return localStorage.getItem('walax-parrain'); } catch (e) { return ''; } })() ? `<div class="mparr">${I.check}<span><b>${esc(localStorage.getItem('walax-parrain'))}</b> t'invite : 250 jetons, un avatar et un cadre exclusifs t'attendent.</span></div>` : ''}<p>${isNew ? 'Gratuit, en 20 secondes. Ta progression et tes achats te suivent dans tous les jeux.' : 'Retrouve ta progression dans tous les jeux Walax.'}</p></div>
      <div class="mtabs"><button data-m="connexion" class="${isNew ? '' : 'on'}">Connexion</button><button data-m="inscription" class="${isNew ? 'on' : ''}">Créer un compte</button></div>
      ${isNew ? fld('m-n', 'Nom de joueur', userI, 'maxlength="20" autocomplete="username" placeholder="Ex. : Cedrik_99"', '3 à 20 caractères : lettres, chiffres, - ou _. C\'est ton nom dans les jeux.')
        + fld('m-e', 'Courriel <em>recommandé</em>', mailI, 'type="email" maxlength="254" autocomplete="email" placeholder="toi@exemple.com"', 'Seulement pour récupérer ton compte si tu oublies ton mot de passe.')
        + fld('m-p', 'Mot de passe', lockI, 'type="password" maxlength="100" autocomplete="new-password" placeholder="6 caractères minimum"') + '<div class="pstr" id="m-str"><i></i><i></i><i></i><i></i><span></span></div>'
      : fld('m-n', 'Nom de joueur ou courriel', userI, 'maxlength="254" autocomplete="username" placeholder="Ton nom de joueur ou ton courriel"')
        + fld('m-p', 'Mot de passe', lockI, 'type="password" maxlength="100" autocomplete="current-password" placeholder="Ton mot de passe"') + '<button class="mlink" id="m-forgot" type="button">Mot de passe oublié ?</button>'}
      <button class="btn pri mgo" id="m-go">${isNew ? 'Créer mon compte' : 'Se connecter'}</button><div class="merr" id="m-err" role="alert"></div>
      <p class="mfoot">${isNew ? 'Déjà un compte ? <button class="mlink" data-m="connexion">Connecte-toi</button>' : 'Pas encore de compte ? <button class="mlink" data-m="inscription">Crée-le gratuitement</button>'}</p>`);
    $$('#mbox [data-m]').forEach(b => b.onclick = () => accountModal(b.dataset.m));
    const fg = $('#m-forgot'); if (fg) fg.onclick = () => forgotModal($('#m-n').value.trim());
    if (isNew) $('#m-p').addEventListener('input', e => { const n = e.target.value ? strength(e.target.value) : 0, el = $('#m-str'); el.dataset.n = n; $('span', el).textContent = e.target.value ? ['Trop court', 'Faible', 'Correct', 'Bon', 'Excellent'][n] : ''; });
    wireForm(() => busy(async () => {
      const nom = $('#m-n').value.trim(), pass = $('#m-p').value, email = isNew ? $('#m-e').value.trim() : undefined;
      if (!nom) throw new Error(isNew ? 'Choisis un nom de joueur.' : 'Entre ton nom de joueur ou ton courriel.');
      if (!pass) throw new Error('Entre ton mot de passe.');
      let parrain; try { parrain = isNew ? localStorage.getItem('walax-parrain') || undefined : undefined; } catch (e) { }
      const d = await api(mode, { nom, pass, email, parrain }); S.nom = d.nom; S.jeton = d.jeton; saveS(); closeModal(); if (parrain) try { localStorage.removeItem('walax-parrain'); } catch (e) { }
      toast(isNew ? `Bienvenue, ${d.nom} !` : `Content de te revoir, ${d.nom}`);
      setTimeout(cadeauAttente, 1200);
    }));
  }
  // Code cadeau (lien walaxgames.com/?cadeau=CODE) : utilisé dès que le joueur est connecté
  async function utiliserCadeau(code) {
    try { const d = await api('cadeau', { code }); try { localStorage.removeItem('walax-cadeau'); } catch (e) { }
      const n = Number(d.n).toLocaleString(LOCALE || 'fr-CA'), jeu = (JEUX.find(x => x.id === d.jeu) || {}).titre || d.jeu;
      modal(`<div class="mhead"><span class="mlogo"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8C10 4 6.5 4.5 7 7c.3 1.2 2.5 1 5 1 2.5 0 4.7.2 5-1 .5-2.5-3-3-5 1"/></svg></span><h2>Cadeau reçu</h2><p>${n} ${esc(d.monnaie)} pour ${esc(jeu)} ont été ajoutés à ton compte. Lance ${esc(jeu)} sur le site en étant connecté pour les recevoir.</p></div><button class="btn pri mgo" id="cd-go">Jouer à ${esc(jeu)}</button>`);
      $('#cd-go').onclick = () => { closeModal(); go({ jeu: d.jeu }); };
      window.WalaxSfx && WalaxSfx.play('succes');
    } catch (e) { try { localStorage.removeItem('walax-cadeau'); } catch (x) { } toast(e.message); }
  }
  function cadeauAttente() { let c = ''; try { c = localStorage.getItem('walax-cadeau') || ''; } catch (e) { } if (c && S.jeton) utiliserCadeau(c); }
  function forgotModal(pre = '') {
    modal(`<div class="mhead"><span class="mlogo ico">${lockI}</span><h2>Mot de passe oublié</h2><p>Entre ton nom de joueur ou ton courriel. Si un courriel est lié à ton compte, on t'envoie un lien pour choisir un nouveau mot de passe.</p></div>
      ${fld('m-n', 'Nom de joueur ou courriel', userI, `maxlength="254" autocomplete="username" value="${esc(pre)}"`)}
      <button class="btn pri mgo" id="m-go">Envoyer le lien</button><div class="merr" id="m-err" role="alert"></div>
      <p class="mfoot"><button class="mlink" data-m="connexion">Retour à la connexion</button></p>`);
    $$('#mbox [data-m]').forEach(b => b.onclick = () => accountModal(b.dataset.m));
    wireForm(() => busy(async () => {
      const id = $('#m-n').value.trim(); if (!id) throw new Error('Entre ton nom de joueur ou ton courriel.');
      await api('oubli', { id });
      modal(`<div class="mhead"><span class="mlogo ico ok">${mailI}</span><h2>Vérifie tes courriels</h2><p>Si un courriel est lié à ce compte, tu vas recevoir un lien dans quelques minutes. Pense à regarder dans les indésirables.</p></div><button class="btn pri mgo" data-m="connexion">Retour à la connexion</button>`);
      $$('#mbox [data-m]').forEach(b => b.onclick = () => accountModal(b.dataset.m));
    }));
  }
  function resetModal(jeton) {
    modal(`<div class="mhead"><span class="mlogo ico">${lockI}</span><h2>Nouveau mot de passe</h2><p>Choisis un nouveau mot de passe pour ton compte Walax.</p></div>
      ${fld('m-p', 'Nouveau mot de passe', lockI, 'type="password" maxlength="100" autocomplete="new-password" placeholder="6 caractères minimum"')}
      ${fld('m-p2', 'Confirme le mot de passe', lockI, 'type="password" maxlength="100" autocomplete="new-password" placeholder="Retape-le"')}
      <button class="btn pri mgo" id="m-go">Enregistrer et me connecter</button><div class="merr" id="m-err" role="alert"></div>`);
    wireForm(() => busy(async () => {
      const p1 = $('#m-p').value, p2 = $('#m-p2').value; if (p1.length < 6) throw new Error('6 caractères minimum.'); if (p1 !== p2) throw new Error('Les deux mots de passe ne sont pas pareils.');
      const d = await api('reinit', { jeton, pass: p1 }); S.nom = d.nom; S.jeton = d.jeton; saveS(); closeModal(); toast('Mot de passe changé. Tu es connecté.');
    }));
  }
  async function profileModal() {
    let me = {}; try { me = await api('moi'); } catch (e) { if (!S.jeton) return accountModal(); }
    modal(`<div class="prof">${WP() ? WP().mini('').replace(/<span class="nm">.*<\/span>/, '').replace('pfav sm', 'pfav md') : `<div class="av">${esc(S.nom[0].toUpperCase())}</div>`}<div><h2>${esc(S.nom)}</h2><p style="margin:0">Réglages du compte</p></div></div>
      <div class="psec"><h4>${mailI} Courriel de récupération</h4>${me.email ? `<p class="pv">${esc(me.email)}</p>` : '<p class="warn">Aucun courriel : si tu oublies ton mot de passe, tu ne pourras pas récupérer ton compte.</p>'}
        <div class="prow"><input id="pe" type="email" placeholder="${me.email ? 'Nouveau courriel' : 'toi@exemple.com'}" autocomplete="email"><button class="btn ghost sm" id="pe-go">${me.email ? 'Changer' : 'Ajouter'}</button></div></div>
      <div class="psec"><h4>${lockI} Changer le mot de passe</h4><div class="prow"><input id="pa" type="password" placeholder="Mot de passe actuel" autocomplete="current-password"><input id="pn" type="password" placeholder="Nouveau (6 min.)" autocomplete="new-password"><button class="btn ghost sm" id="pp-go">Changer</button></div></div>
      <div class="merr" id="m-err" role="alert"></div>
      <button class="btn ghost" id="m-out">Se déconnecter</button>`);
    $('#pe-go').onclick = async () => { try { await api('courriel', { email: $('#pe').value.trim() }); toast('Courriel enregistré'); profileModal(); } catch (e) { $('#m-err').textContent = e.message; } };
    $('#pp-go').onclick = async () => { try { await api('mot-de-passe', { ancien: $('#pa').value, nouveau: $('#pn').value }); toast('Mot de passe changé'); $('#pa').value = $('#pn').value = ''; $('#m-err').textContent = ''; } catch (e) { $('#m-err').textContent = e.message; } };
    $('#m-out').onclick = async () => { try { await api('deconnexion', {}); } catch (e) { } logoutLocal(); closeModal(); toast('Déconnecté'); };
  }
  $('#accbtn').onclick = () => S.jeton && WP() ? go({ profil: 1 }) : accountModal();
  $('#f-acc').onclick = e => { e.preventDefault(); WP() ? go({ profil: 1 }) : accountModal(); };
  $('#search').addEventListener('click', () => $('#q').focus());
  $('#f-cl').onclick = e => { e.preventDefault(); go({ classements: 1 }); };
  $('#f-crea').onclick = e => { e.preventDefault(); go({ createurs: 1 }); };
  const casierOpts = { go, toast, compte: m => accountModal(m) };
  function casierPage(onglet) {
    renderNav('casier'); setMeta('Ton casier Walax Games : avatars, cadres, bannières, titres et thèmes du site à débloquer.'); scrollTo(0, 0);
    if (onglet && ['avatar', 'cadre', 'fond', 'titre', 'theme'].includes(onglet)) { casierOpts.etatCasier = null; casierOpts.onglet = onglet; }
    const v = $('#view'); WP().casier(v, casierOpts); if (!WP().pret()) WP().sync({ silencieux: true }).then(() => { if (new URLSearchParams(location.search).has('casier')) WP().casier(v, casierOpts); });
  }
  function amisPage() { renderNav('amis'); setMeta('Tes amis sur Walax Games, aussi tes amis dans VOXIDE. Invite des joueurs et gagnez des récompenses.'); scrollTo(0, 0); WP().amis($('#view'), { go, toast, compte: m => accountModal(m) }); }
  function creaPage() { renderNav('createurs'); setMeta('Programme créateurs Walax Games : soutiens ton créateur préféré ou deviens créateur partenaire.'); scrollTo(0, 0); WalaxCrea.page($('#view'), { go, toast, compte: m => accountModal(m) }); }
  function clPage() { renderNav('classements'); setMeta('Classements VOXIDE : meilleure manche en Zombies, victoires en multijoueur et en Battle Royale, niveau Walax.'); scrollTo(0, 0); WalaxRecomp.classements($('#view'), { go, compte: m => accountModal(m) }); }
  function adminPage() { renderNav('admin'); scrollTo(0, 0); WalaxCrea.admin($('#view'), { go, toast }); }
  function profilPage(nom) {
    renderNav('profil'); setMeta(nom ? 'Profil de ' + nom + ' sur Walax Games : niveau, succès et jeux.' : 'Ton profil Walax Games : avatar, niveau et succès.');
    scrollTo(0, 0);
    WP().page($('#view'), { nom, jeux: JEUX, go, toast, compte: m => accountModal(m), reglages: () => profileModal() });
  }
  let tt; function toast(m) { const t = $('#toast'); t.innerHTML = I.check + esc(m); t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
  addEventListener('storage', e => { if (e.key === KEY) { try { const v = JSON.parse(e.newValue || '{}'); S.nom = v.nom || null; S.jeton = v.jeton || null; } catch (_) { S.nom = S.jeton = null; } renderAcc(); } });

  // ---------- bande-annonce ----------
  function trailer(g) {
    const v = $('#vplayer'); const src = vid(g, g.trailer || g.video);
    // une seule vidéo à la fois : on met en pause celles de la page pendant la bande-annonce
    $$('video').forEach(x => { if (x !== v && !x.paused) { x.pause(); x.dataset.rep = '1'; } });
    if (v.getAttribute('src') !== src) v.src = src; v.muted = false; $('#vmodal').hidden = false; v.currentTime = 0; v.play().catch(() => { });
    pauseHero();
  }
  function closeTrailer() { const v = $('#vplayer'); if ($('#vmodal').hidden) return; v.pause(); $('#vmodal').hidden = true;
    $$('video[data-rep]').forEach(x => { delete x.dataset.rep; x.play().catch(() => { }); }); }
  $('#vclose').innerHTML = I.x; $('#vclose').onclick = closeTrailer;
  $('#vmodal').addEventListener('mousedown', e => { if (e.target.id === 'vmodal') closeTrailer(); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); closeTrailer(); $('#sres').classList.remove('on'); }
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('#q').focus(); }
  });

  // ---------- récemment joués ----------
  const RK = 'walax_recents';
  const recents = () => { try { return JSON.parse(localStorage.getItem(RK) || '[]'); } catch (e) { return []; } };
  const addRecent = id => { try { localStorage.setItem(RK, JSON.stringify([id, ...recents().filter(x => x !== id)].slice(0, 8))); } catch (e) { } };
  const touchDev = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const PLEINE_PAGE = true;

  // Vidéos en VP9 (WebM) quand le navigateur sait les lire : même format que YouTube.
  // Le H.264 (MP4) faisait figer l'affichage chez certains (carte NVIDIA récente + Chrome) jusqu'à un Alt+Tab.
  const WEBM = (() => { try { return document.createElement('video').canPlayType('video/webm; codecs="vp9"') !== ''; } catch (e) { return false; } })();
  const vid = (g, u) => u && g.webm && WEBM ? u.replace(/\.mp4$/, '.webm') : u;

  // ---------- briques ----------
  const isSoon = g => g.statut === 'bientot';
  const genreTxt = g => g.genre || (catOf(g.categories[0]) || [, ''])[1];
  const badges = g => `<div class="badges">${isSoon(g) ? '<span class="bd soon">Bientôt</span>' : g.nouveau ? '<span class="bd new">Nouveau</span>' : ''}${g.multijoueur ? `<span class="bd r">${I.users} En ligne</span>` : ''}</div>`;
  const AUTOVIDEO = true;   // mettre à false si les vidéos automatiques refont figer l'affichage (bug de pilote NVIDIA réglé par la mise à jour)
  const media = g => (g.image ? `<img src="${esc(g.image)}" alt="${esc(g.titre)}" loading="lazy">` : '') + (AUTOVIDEO && g.video ? `<video muted loop playsinline preload="none" src="${esc(vid(g, g.video))}"></video><span class="vtag">${I.play} Aperçu</span>` : '');
  const card = g => `<article class="card rv ${isSoon(g) ? 'soon' : 'live'}" style="--c:${g.couleur}" data-id="${g.id}" tabindex="0"><div class="thumb">${badges(g)}${media(g)}${isSoon(g) ? '' : `<span class="cplay">${I.play} Jouer</span>`}</div>
    <div class="ci"><div class="t"><b>${esc(g.titre)}</b><span class="g">${esc(genreTxt(g))}</span></div><small>${esc(g.accroche)}</small>
    <div class="row"><span>${I.users} ${esc(g.joueurs || (g.multijoueur ? 'Multijoueur' : 'Solo'))}</span><span>${isSoon(g) ? `${I.clock} Bientôt` : `<em class="live">Jouable</em>`}</span></div></div></article>`;
  // ---------- compteurs qui défilent ----------
  function counters(root) {
    const els = $$('[data-count]', root); if (!els.length) return;
    const ob = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; ob.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, plus = el.dataset.plus ? '+' : '', t0 = performance.now();
      const st = n => { const p = Math.min(1, (n - t0) / 1400), v = Math.round(to * (1 - Math.pow(1 - p, 3))); el.textContent = v + (p >= 1 ? plus : ''); if (p < 1) requestAnimationFrame(st); };
      requestAnimationFrame(st);
    }), { threshold: .4 });
    els.forEach(e => ob.observe(e));
  }

  // ---------- curseur lumineux (souris seulement) ----------
  (function cursor() {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dot = document.createElement('div'), ring = document.createElement('div');
    dot.className = 'cdot'; ring.className = 'cring'; document.body.append(dot, ring);
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, shown = false;
    addEventListener('pointermove', e => {
      x = e.clientX; y = e.clientY; if (!shown) { shown = true; document.body.classList.add('cur-on'); }
      const t = e.target.closest && e.target.closest('a,button,.card,.h3win,.m5,input,[data-go]'); ring.classList.toggle('big', !!t);
    }, { passive: true });
    addEventListener('pointerdown', () => ring.classList.add('press')); addEventListener('pointerup', () => ring.classList.remove('press'));
    document.addEventListener('mouseleave', () => { shown = false; document.body.classList.remove('cur-on'); });
    (function tick() { rx += (x - rx) * .2; ry += (y - ry) * .2; dot.style.transform = `translate(${x}px,${y}px)`; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(tick); })();
  })();

  // ---------- inclinaison 3D au survol (souris seulement) ----------
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tilt(el, max = 10) {
    if (!el || !fine) return;
    let raf = 0, rx = 0, ry = 0;
    el.classList.add('tilt');
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      rx = (.5 - y) * max; ry = (x - .5) * max;
      el.style.setProperty('--mx', (x * 100) + '%'); el.style.setProperty('--my', (y * 100) + '%');
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-6px)`; });
    });
    el.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); raf = 0; el.style.transform = ''; });
  }
  function bindCards(root) {
    $$('.card', root).forEach(c => tilt(c, 9));
    $$('.card[data-id]', root).forEach(c => {
      c.onclick = () => go({ jeu: c.dataset.id }); c.onkeydown = e => { if (e.key === 'Enter') c.click(); };
      const v = $('video', c); if (!v) return;
      c.addEventListener('mouseenter', () => { c.classList.add('vid'); v.play().catch(() => { }); });
      c.addEventListener('mouseleave', () => { c.classList.remove('vid'); v.pause(); v.currentTime = 0; });
    });
  }
  let io; function reveal(root) { if (!io) io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -40px 0px' }); $$('.rv', root).forEach((el, i) => { el.style.transitionDelay = (i % 4) * 60 + 'ms'; io.observe(el); }); }
  function adSlot(slot, w, h) {
    if (!slot || !C.adsClient) return '';
    return `<div class="adbox"><small>Publicité</small><ins class="adsbygoogle" style="display:block;width:100%;max-width:${w}px;min-height:${h}px" data-ad-client="${C.adsClient}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"${C.adsTest ? ' data-adtest="on"' : ''}></ins></div>`;
  }
  function pushAds() { $$('ins.adsbygoogle:not([data-done])').forEach(a => { a.dataset.done = 1; try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { } }); }

  // ---------- navigation ----------
  // pastille « candidatures créateurs en attente » pour l'administrateur (lien Admin dans le menu)
  function majAdmin() { const ex = WP() && WP().extra(); let a = $('#nav-admin'); if (!ex || ex.admin === undefined || !S.jeton) { if (a) a.remove(); return; }
    if (!a) { a = document.createElement('button'); a.id = 'nav-admin'; a.className = 'sonbtn admbtn'; a.title = 'Administration'; a.setAttribute('aria-label', 'Administration'); a.onclick = () => go({ admin: 1 }); $('#sonbtn').before(a); }
    a.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/></svg>' + (ex.admin ? `<i class="recdot n">${ex.admin}</i>` : ''); }
  function majBadge() { const bd = $('#nb-amis'); if (bd) { const n = S.jeton && WP() && WP().extra() ? WP().extra().demandes || 0 : 0; bd.textContent = n || ''; bd.hidden = !n; } }
  // barre d'onglets en bas de l'écran sur téléphone (le menu du haut y est caché)
  function renderMbar(active) {
    let m = $('#mbar'); if (!m) { m = document.createElement('nav'); m.id = 'mbar'; m.className = 'mbar'; document.body.appendChild(m); }
    const g0 = JEUX.find(g => !isSoon(g)), sv = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
    const T = [['home', 'Accueil', sv('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>')], [g0 ? g0.id : 'home', 'Jouer', sv('<path d="M8 5.5v13l10.5-6.5z"/>')],
      ['boutique', 'Boutique', sv('<path d="M5 8h14l-1.2 11H6.2zM9 8V6.5a3 3 0 016 0V8"/>')], ['classements', 'Classements', sv('<path d="M8 4.5h8v5a4 4 0 01-8 0zM8 6.5H4.5c0 3 1.5 4.6 3.7 4.9M16 6.5h3.5c0 3-1.5 4.6-3.7 4.9M12 13.5v3.5M8.5 20h7M9.5 17h5"/>')],
      [WP() ? 'amis' : 'profil', WP() ? 'Amis' : 'Compte', sv('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 19.5c.8-3.3 3.4-5 6.5-5s5.7 1.7 6.5 5M16 4.8a3.5 3.5 0 010 6.4M18 14.8c1.8.6 3.1 2.2 3.5 4.7"/>')]];
    m.innerHTML = T.map(([n, t, ic]) => `<button data-mb="${n}" class="${active === n ? 'on' : ''}">${ic}<span>${t}</span></button>`).join('');
    m.querySelectorAll('[data-mb]').forEach(b => b.onclick = () => { const n = b.dataset.mb; if (n === 'home') go({}); else if (n === 'boutique') go({ boutique: 'voxide' }); else if (n === 'classements') go({ classements: 1 }); else if (n === 'amis') go({ amis: 1 }); else if (n === 'profil') accountModal(S.jeton ? '' : 'inscription'); else go({ jeu: n }); });
  }
  function renderNav(active) {
    try { renderMbar(active); } catch (e) { }
    const live = JEUX.filter(g => !isSoon(g));
    $('#nav').innerHTML = `<button data-n="home" class="${active === 'home' ? 'on' : ''}">Accueil</button>` + live.map(g => `<button data-n="${g.id}" class="${active === g.id ? 'on' : ''}"><span class="njv">Jouer à ${esc(g.titre)}</span><span class="njc" translate="no">${esc(g.titre)}</span></button>`).join('') + `<button data-n="boutique" class="${active === 'boutique' ? 'on' : ''}">Boutique</button>` + (WP() ? `<button data-n="casier" class="${active === 'casier' ? 'on' : ''}">Casier</button><button data-n="amis" class="${active === 'amis' ? 'on' : ''}">Amis<span class="nbdg" id="nb-amis"></span></button>` : '') + `<button data-n="classements" class="${active === 'classements' ? 'on' : ''}">Classements</button>` + (JEUX.some(isSoon) ? `<button data-n="bientot">Bientôt</button>` : '');
    $$('#nav button').forEach(b => b.onclick = () => { const n = b.dataset.n; if (n === 'home') go({}); else if (n === 'boutique') go({ boutique: 'voxide' }); else if (n === 'casier') go({ casier: 1 }); else if (n === 'amis') go({ amis: 1 }); else if (n === 'classements') go({ classements: 1 }); else if (n === 'bientot') { if (!$('#bientot')) { history.pushState(null, '', './#bientot'); route(); } else $('#bientot').scrollIntoView({ behavior: 'smooth' }); } else go({ jeu: n }); });
    majBadge();
  }
  addEventListener('scroll', () => $('#top').classList.toggle('solid', scrollY > 30), { passive: true });

  // ---------- recherche ----------
  let sel = -1;
  function searchRender() {
    const q = $('#q').value.trim().toLowerCase(), box = $('#sres'); sel = -1;
    if (!q) { box.classList.remove('on'); return; }
    const r = JEUX.filter(g => (g.titre + ' ' + g.accroche + ' ' + g.categories.join(' ') + ' ' + (g.genre || '')).toLowerCase().includes(q));
    box.innerHTML = r.length ? r.map(g => `<a href="?jeu=${g.id}" data-id="${g.id}">${g.image ? `<img src="${esc(g.image)}" alt="">` : ''}<div><b>${esc(g.titre)}</b><small>${esc(genreTxt(g))} · ${isSoon(g) ? 'Bientôt' : 'Jouable'}</small></div></a>`).join('') : '<div class="none">Aucun jeu ne correspond.</div>';
    box.classList.add('on');
    $$('a', box).forEach(a => a.onclick = e => { e.preventDefault(); $('#q').value = ''; box.classList.remove('on'); $('#q').blur(); go({ jeu: a.dataset.id }); });
  }
  $('#q').addEventListener('input', searchRender);
  $('#q').addEventListener('focus', searchRender);
  $('#q').addEventListener('keydown', e => { const as = $$('#sres a'); if (!as.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + as.length) % as.length; as.forEach((a, i) => a.classList.toggle('sel', i === sel)); }
    if (e.key === 'Enter') { (as[Math.max(0, sel)]).click(); } });
  document.addEventListener('mousedown', e => { if (!e.target.closest('#search')) $('#sres').classList.remove('on'); });

  // ---------- accueil (v3 : simple et clair) ----------
  function pauseHero() { clearTimeout(heroT); }
  function home() {
    document.title = 'Walax Games — Joue à VOXIDE gratuitement en ligne'; renderNav('home');
    const live = JEUX.filter(g => !isSoon(g)), soon = JEUX.filter(isSoon), g = live[0];
    const ico = {
      zombie: '<svg viewBox="0 0 48 48"><path d="M14 30V18a10 10 0 0 1 20 0v12l-3 4h-14z"/><circle cx="19.5" cy="21" r="2.6"/><circle cx="28.5" cy="21" r="2.6"/><path d="M20 30v4M24 30v4M28 30v4M9 40l6-4M39 40l-6-4"/></svg>',
      pvp: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="13"/><circle cx="24" cy="24" r="4"/><path d="M24 5v8M24 35v8M5 24h8M35 24h8"/></svg>',
      br: '<svg viewBox="0 0 48 48"><path d="M8 20a16 12 0 0 1 32 0z"/><path d="M8 20l13 15M40 20 27 35M24 20v15M16 20l6 15M32 20l-6 15"/><rect x="20" y="35" width="8" height="7" rx="1.5"/></svg>',
    };
    const heroHtml = g ? `
      <section class="h3 hero5" style="--c:${g.couleur}"><div class="h3bg">${g.image ? `<img src="img/${g.id}-flou.jpg" alt="">` : ''}</div>
        <div class="hero-in">
          <span class="kick"><i></i>Gratuit · Dans ton navigateur<em class="mhide"> · Sans téléchargement</em></span>
          <div class="vspace" aria-hidden="true"><span class="vtip">Clique sur les blocs</span></div>
          <h1 class="h1v">${esc(g.titre)}</h1>
          <p class="h3lead slog"><span>Survis</span><i></i><span>Forge</span><i></i><span>Domine</span></p>
          <div class="btns"><button class="btn pri big" data-play="${g.id}">${I.play} Jouer maintenant</button>${g.telecharger ? `<a class="btn ghost big" href="${esc(g.telecharger)}" target="_blank" rel="noopener">${I.dl} Télécharger pour PC</a>` : ''}${g.trailer || g.video ? `<button class="btn ghost big" data-tr="${g.id}">${I.film} Bande-annonce</button>` : ''}</div>
          <ul class="h3ok"><li>${I.check} 100 % gratuit</li><li>${I.check} Rien à télécharger</li><li>${I.check} En ligne avec tes amis</li></ul>
        </div>
        <a class="scue" href="#modes" aria-label="Défiler"><span></span></a>
      </section>
      <div class="ticker" aria-hidden="true"><div class="tk">${Array(2).fill(['Jouable maintenant', 'Zombies en coop', 'Multijoueur classé', 'Battle Royale', '800+ cosmétiques', 'Gratuit', 'Sans téléchargement', 'Un compte pour tous les jeux'].map(x => `<span>${x}</span><i></i>`).join('')).join('')}</div></div>` : '';
    $('#view').innerHTML = heroHtml + `
      <div class="wrap">
        ${g ? `<section class="sec feat" id="modes">
          <div class="feat-l rv"><span class="eyebrow">Le jeu</span><h2 class="big2">Trois façons<br>de jouer à <em>${esc(g.titre)}</em></h2>
            <div class="modes5">
              <div class="m5 rv" style="--mc:#3ee08a"><span class="m5i">${ico.zombie}</span><div><b>Zombies</b><small>Survis aux vagues jusqu'à 4 en coop. Forge tes armes, un boss toutes les 10 vagues.</small></div></div>
              <div class="m5 rv" style="--mc:#ff3d6e"><span class="m5i">${ico.pvp}</span><div><b>Multijoueur</b><small>Match à mort, Domination, Capture du drapeau. Mode classé et tournois.</small></div></div>
              <div class="m5 rv" style="--mc:#38e6ff"><span class="m5i">${ico.br}</span><div><b>Battle Royale</b><small>Saute, ramasse ton équipement et sois le dernier debout. Solo, duo ou trio.</small></div></div>
            </div>
          </div>
          <div class="feat-r rv">
            <button class="h3win" data-play="${g.id}" aria-label="Jouer à ${esc(g.titre)}">
              <span class="wbar"><i></i><i></i><i></i><b>walaxgames.com / ${esc(g.titre.toLowerCase())}</b></span>
              <span class="wscr">${AUTOVIDEO && g.video ? `<video muted loop playsinline autoplay preload="auto" src="${esc(vid(g, g.video))}" poster="${esc(g.image || '')}"></video>` : `<img src="${esc(g.image)}" alt="">`}
              <span class="wplay"><span class="bigplay">${I.play}</span><b>Clique pour jouer</b></span></span>
            </button>
            <div class="stats5">
              <div><b data-count="3">0</b><small>modes de jeu</small></div>
              <div><b data-count="20" data-plus="1">0</b><small>cartes en ligne</small></div>
              <div><b data-count="800" data-plus="1">0</b><small>cosmétiques</small></div>
              <div><b data-count="4">0</b><small>joueurs en coop</small></div>
            </div>
          </div>
        </section>` : ''}
        <section class="sec how rv"><div class="sh"><h2>Comment ça marche</h2></div><div class="steps">
          <div class="step"><span class="n">1</span><div><b>Clique sur « Jouer »</b><small>Le jeu se lance tout de suite, sans rien installer.</small></div></div>
          <div class="step"><span class="n">2</span><div><b>Joue gratuitement</b><small>Aucun téléchargement, aucune inscription obligatoire.</small></div></div>
          <div class="step"><span class="n">3</span><div><b>Crée un compte si tu veux</b><small>Pour garder ta progression et tes achats sur tous tes appareils.</small></div></div>
        </div></section>
        ${live.length > 1 ? `<section class="sec"><div class="sh"><h2>Jeux jouables <small>${live.length} jeux</small></h2></div><div class="grid">${live.map(card).join('')}</div></section>` : ''}
        ${adSlot(C.blocBanniere, 970, 90)}
        ${soon.length ? `<section class="sec" id="bientot"><div class="sh"><h2>Bientôt sur Walax Games <small>Pas encore jouables : ils arrivent bientôt</small></h2></div><div class="grid">${soon.map(card).join('')}</div></section>` : ''}
        <section class="promo rv"><div><h2>Un compte pour tous les jeux</h2><p>Facultatif et gratuit. Ta progression, tes skins et tes achats te suivent dans chaque jeu Walax.</p>
          <button class="btn pri" id="p-acc">${S.jeton ? 'Voir mon profil' : 'Créer mon compte gratuit'}</button></div>
          <div class="perks"><div class="perk"><span class="pi">${I.save}</span><div><b>Sauvegarde en ligne</b><small>Ne perds jamais ta collection.</small></div></div>
          <div class="perk"><span class="pi">${I.card}</span><div><b>Achats sécurisés</b><small>Paiement protégé par Stripe.</small></div></div></div></section>
      </div>`;
    $$('[data-play]').forEach(b => b.onclick = () => { if (PLEINE_PAGE) { addRecent(b.dataset.play); location.href = 'jeux/' + b.dataset.play + '/index.html'; } else go({ jeu: b.dataset.play, play: 1 }); });
    $$('[data-tr]').forEach(b => b.onclick = () => trailer(JEUX.find(x => x.id === b.dataset.tr)));
    $('#p-acc').onclick = () => S.jeton && WP() ? go({ profil: 1 }) : accountModal(S.jeton ? '' : 'inscription');
    bindCards($('#view')); reveal($('#view')); pushAds();
    if (location.hash === '#bientot') setTimeout(() => $('#bientot') && $('#bientot').scrollIntoView({ behavior: 'smooth' }), 60);
    // heroVideo(g);   // vidéo de partie derrière le titre : essayée puis retirée (pas aimée)
    const h3 = $('.h3'); const go3d = () => { if (window.Walax3D && h3 && h3.isConnected) window.Walax3D.mount({ mot: g ? g.titre : 'WALAX', cartes: g && g.id === 'voxide' ? [
      { src: 'img/hero/voxide-a.jpg', label: 'Multijoueur', url: 'jeux/voxide/index.html' },
      { src: 'img/hero/voxide-b.jpg', label: '20 cartes', url: 'jeux/voxide/index.html' },
      { src: 'img/hero/voxide-c.jpg', label: 'Mode classé', url: 'jeux/voxide/index.html' },
      { src: 'img/hero/voxide-d.jpg', label: 'Zombies & BR', url: 'jeux/voxide/index.html' }] : [] }); };
    // 1re visite : si la 3D n'a pas pu démarrer (carte graphique pas encore prête), on réessaie quelques fois au lieu d'obliger à rafraîchir
    let essais3d = 0; const lance3d = () => { if (!h3 || !h3.isConnected || !window.Walax3D) return; if (document.body.classList.contains('has3d')) return; go3d(); if (!document.body.classList.contains('has3d') && ++essais3d < 4) setTimeout(lance3d, 1200 * essais3d); };
    if (window.Walax3D) lance3d(); else addEventListener('walax3d', lance3d, { once: true });
    setTimeout(() => { if (!window.Walax3D) { const sc = document.createElement('script'); sc.type = 'module'; sc.src = 'portail/scene3d.js?r=' + Date.now(); document.body.appendChild(sc); } }, 8000);
    tilt($('.h3win'), 6); $$('.m5').forEach(m => tilt(m, 7)); counters($('#view'));
    const sc = $('.scue'); if (sc) sc.onclick = e => { e.preventDefault(); $('#modes') && $('#modes').scrollIntoView({ behavior: 'smooth' }); };
  }

  // ---------- catégorie ----------
  // ---------- Boutique : monnaie premium de chaque jeu ----------
  const SHOP = {
    voxide: { mon: 'éclats', col: '#38e6ff' },
    valhook: { mon: 'runes', col: '#ffb340' },
    concierge: { mon: 'gemmes', col: '#b44dff' },
    yeet: { mon: 'gemmes', col: '#3ee08a' },
  };
  const packCache = {};
  const themeTab = on => WP() ? `<button class="shtab th ${on ? 'on' : ''}" data-shop="themes" style="--c:var(--a2)"><span class="thico">${WP().COIN}</span><span><b>Thèmes du site</b><small>Avec tes jetons</small></span></button>` : '';
  function themesPage() {
    const jeux = JEUX.filter(x => SHOP[x.id]);
    renderNav('boutique'); document.title = 'Thèmes du site | Walax Games'; setMeta('Change les couleurs de Walax Games avec des thèmes gagnés en jouant.');
    $('#view').innerHTML = `<div class="wrap shop5">
      <header class="shh"><span class="eyebrow">Boutique</span><h1 class="big2">Thèmes du <em>site</em></h1>
        <p>Change les couleurs de tout Walax Games. Gagne des thèmes en montant de niveau, en réussissant des succès, ou achète-les avec les jetons que tu gagnes en jouant.</p></header>
      <div class="shtabs">${jeux.map(x => `<button class="shtab ${isSoon(x) ? 'soon' : ''}" data-shop="${x.id}" style="--c:${SHOP[x.id].col}"><img src="${esc(x.image)}" alt=""><span><b>${esc(x.titre)}</b><small>${isSoon(x) ? 'Bientôt' : esc(SHOP[x.id].mon)}</small></span></button>`).join('')}${themeTab(true)}</div>
      <div id="thz"></div></div>`;
    $$('[data-shop]').forEach(b => b.onclick = () => go({ boutique: b.dataset.shop }));
    scrollTo(0, 0);
    const draw = () => { const el = $('#thz'); if (el) WP().boutiqueThemes(el, { go, toast, compte: m => accountModal(m) }); };
    draw(); WP().sync({ silencieux: true }).then(draw);
  }
  async function shopPage(id, achat) {
    if (id === 'themes' && WP()) return themesPage();
    const jeux = JEUX.filter(x => SHOP[x.id]);
    const g = jeux.find(x => x.id === id) || jeux.find(x => !isSoon(x)) || jeux[0]; if (!g) return home();
    const cfg = SHOP[g.id], soon = isSoon(g), ITCH = !!(window.WalaxAchats && WalaxAchats.itch);
    renderNav('boutique'); document.title = 'Boutique — ' + g.titre + ' | Walax Games';
    setMeta('Achète des ' + cfg.mon + ' pour ' + g.titre + ' sur Walax Games. Paiement sécurisé par Stripe, livré dans le jeu.');
    $('#view').innerHTML = `<div class="wrap shop5">
      <header class="shh"><span class="eyebrow">Boutique</span><h1 class="big2">Recharge tes <em>${esc(cfg.mon)}</em></h1>
        <p>${ITCH ? 'Achète la monnaie premium de tes jeux sur itch.io. Elle arrive toute seule dans ta sauvegarde dès que ton compte itch.io est connecté dans le jeu.' : 'Achète la monnaie premium de tes jeux. Elle arrive dans le jeu dès ta prochaine partie, sur le même compte Walax.'}</p></header>
      <div class="shtabs">${jeux.map(x => `<button class="shtab ${x.id === g.id ? 'on' : ''} ${isSoon(x) ? 'soon' : ''}" data-shop="${x.id}" style="--c:${SHOP[x.id].col}"><img src="${esc(x.image)}" alt=""><span><b>${esc(x.titre)}</b><small>${isSoon(x) ? 'Bientôt' : esc(SHOP[x.id].mon)}</small></span></button>`).join('')}${themeTab(false)}</div>
      ${achat === 'ok' ? `<div class="shok">${I.check}<div><b>Paiement réussi, merci !</b><span>Tes ${esc(cfg.mon)} sont ajoutés à ton compte. Lance ${esc(g.titre)} en étant connecté pour les recevoir.</span></div>${soon ? '' : `<button class="btn pri" data-playg="${g.id}">${I.play} Jouer à ${esc(g.titre)}</button>`}</div>` : ''}
      ${ITCH && !soon ? `<div class="shsteps"><div><i>1</i><b>Choisis ton pack</b><span>Le paiement se fait sur itch.io, par carte ou PayPal.</span></div><div><i>2</i><b>Ouvre ${esc(g.titre)}</b><span>Va dans Boutique, puis ${esc(cfg.mon[0].toUpperCase() + cfg.mon.slice(1))}.</span></div><div><i>3</i><b>Connecte ton compte itch.io</b><span>Le même que pour l'achat : tes ${esc(cfg.mon)} arrivent tout seuls.</span></div></div>` : '<div class="shacc" id="shacc"></div>'}
      <div class="shpk" id="shpk" style="--wc:${cfg.col}"><p class="shload">Chargement des offres…</p></div>
      <div class="shsec">${I.lock || ''}<span>Paiement sécurisé par ${ITCH ? 'itch.io' : 'Stripe'}. Nous ne voyons jamais tes informations bancaires. Les ${esc(cfg.mon)} n'ont pas de valeur en argent réel et restent propres à ${esc(g.titre)}. <a href="conditions">Conditions</a></span></div>
    </div>`;
    $$('[data-shop]').forEach(b => b.onclick = () => go({ boutique: b.dataset.shop }));
    $$('[data-playg]').forEach(b => b.onclick = () => { location.href = 'jeux/' + b.dataset.playg + '/index.html'; });
    if (achat) history.replaceState(null, '', '?boutique=' + g.id);
    scrollTo(0, 0);
    const accBox = () => {
      const el = $('#shacc'); if (!el) return;
      el.innerHTML = S.jeton ? `<span class="av">${esc((S.nom || '?')[0].toUpperCase())}</span><div><b>${esc(S.nom)}</b><small>Les achats iront sur ce compte</small></div><button class="btn ghost sm" id="sh-sw">Changer de compte</button>`
        : `<div><b>Connecte-toi pour acheter</b><small>Utilise le même compte que dans le jeu, sinon tu ne recevras pas tes ${esc(cfg.mon)}.</small></div><button class="btn pri sm" id="sh-in">Se connecter</button>`;
      const a = $('#sh-in'); if (a) a.onclick = () => accountModal('connexion');
      const b = $('#sh-sw'); if (b) b.onclick = () => accountModal();
    };
    accBox(); const iv = setInterval(() => { if (!$('#shacc')) return clearInterval(iv); const k = S.jeton || ''; if (iv.k !== k) { iv.k = k; accBox(); } }, 700);
    let d = packCache[g.id];
    try { if (!d) d = packCache[g.id] = await api('packs?jeu=' + g.id); if (ITCH && !soon && !d.itch) { const ic = await api('itch/config?jeu=' + g.id); d.itch = Object.fromEntries((ic.packs || []).map(x => [x.pack, x])); } } catch (e) { const el = $('#shpk'); if (el) el.innerHTML = `<p class="shload">Impossible de charger les offres. Réessaie dans un instant.</p>`; return; }
    const el = $('#shpk'); if (!el) return;
    const ent = Object.entries(d.packs || {}), nb = ent.length;
    const illus = (i) => window.WalaxAchats && WalaxAchats.illus ? WalaxAchats.illus(Math.round(i * 4 / Math.max(1, nb - 1)), cfg.col) : '';
    const it = ITCH && d.itch || {}, dispo = ITCH ? !soon : d.actif && !soon;
    el.innerHTML = ent.map(([pid, pk], i) => {
      const tot = pk.runes + (pk.bonus || 0), tag = i === nb - 1 && nb > 2 ? '<span class="tg best">Meilleure valeur</span>' : i === 1 ? '<span class="tg">Populaire</span>' : '';
      return `<div class="spk rv" data-pk="${pid}">${tag}<div class="art">${illus(i)}</div><div class="bd">
        <div class="nm">${esc((pk.nom || '').replace(/gemmes/i, cfg.mon) || (tot + ' ' + cfg.mon))}</div>
        <div class="q">${tot.toLocaleString(LOCALE)} <small>${esc(cfg.mon)}</small></div>${pk.bonus ? `<div class="bn">dont ${pk.bonus.toLocaleString(LOCALE)} offerts</div>` : '<div class="bn">&nbsp;</div>'}
        ${ITCH ? (dispo && it[pid] ? `<a class="btn pri" href="${esc(it[pid].url)}" target="_blank" rel="noopener">${esc(it[pid].prix || 'Acheter')}</a>` : '<button class="btn pri" disabled>Bientôt</button>') : `<button class="btn pri" ${dispo ? '' : 'disabled'}>${soon ? 'Bientôt' : dispo ? prix(pk.cents) : 'Bientôt'}</button>`}</div></div>`;
    }).join('');
    $$('.spk', el).forEach(c => { tilt(c, 8); const b = $('button', c); if (b && !ITCH) b.onclick = () => buy(g, c.dataset.pk, b); const a = $('a.btn', c); if (a) a.onclick = () => toast('Après l\'achat, ouvre ' + g.titre + ' > Boutique et connecte ton compte itch.io'); });
    reveal(el);
  }
  const prix = c => (c / 100).toLocaleString(LOCALE, { style: 'currency', currency: 'CAD' });
  async function buy(g, pack, btn) {
    if (!S.jeton) { accountModal('connexion'); toast('Connecte-toi d\'abord'); return; }
    const win = window.open('', '_blank'); const t = btn.innerHTML; btn.disabled = true; btn.textContent = 'Ouverture…';
    try {
      const d = await api('acheter', { pack, jeu: g.id, retour: location.origin + '/?boutique=' + g.id });
      if (win) win.location = d.url; else location.href = d.url;
    } catch (e) { if (win) win.close(); toast(e.message); }
    btn.disabled = false; btn.innerHTML = t;
  }

  function catPage(id) {
    const c = catOf(id); if (!c) return home(); renderNav(''); pauseHero();
    document.title = c[1] + ' — Walax Games';
    const list = JEUX.filter(g => g.categories.includes(id));
    $('#view').innerHTML = `<div class="wrap page"><div class="crumbs"><a href="./" data-home>Accueil</a>${I.chev}<span>${c[1]}</span></div>
      <section class="sec"><div class="sh"><h2>Jeux ${c[1].toLowerCase()} <small>${list.length} jeu${list.length > 1 ? 'x' : ''}</small></h2></div>${list.length ? `<div class="grid">${list.map(card).join('')}</div>` : '<div class="empty">Aucun jeu ici pour le moment.</div>'}</section>${adSlot(C.blocBanniere, 970, 90)}</div>`;
    $('[data-home]').onclick = e => { e.preventDefault(); go({}); };
    bindCards($('#view')); reveal($('#view')); pushAds(); scrollTo(0, 0);
  }

  // ---------- page de jeu ----------
  // description + adresse canonique de la page affichée (sinon Google prend toutes les pages ?jeu=… pour l'accueil)
  function setMeta(desc) { let m = $('meta[name="description"]'); if (m) m.content = desc;
    const p = new URLSearchParams(location.search), garde = ['jeu', 'cat', 'boutique', 'classements', 'createurs', 'k'], q = new URLSearchParams();
    for (const k of garde) if (p.has(k)) q.set(k, p.get(k));
    const url = 'https://walaxgames.com/' + (q.toString() ? '?' + q.toString().replace(/=(&|$)/g, '$1') : '');
    const c = $('link[rel="canonical"]'); if (c) c.href = url; const og = $('meta[property="og:url"]'); if (og) og.content = url;
    const ot = $('meta[property="og:description"]'); if (ot) ot.content = desc; }
  function gamePage(g, autoplay) {
    pauseHero(); renderNav(g.id); document.title = g.titre + (isSoon(g) ? ' — Bientôt sur Walax Games' : ' — Joue gratuitement en ligne | Walax Games');
    setMeta(g.titre + ' : ' + g.description);
    const soon = isSoon(g), others = JEUX.filter(x => x.id !== g.id);
    const flou = g => `img/${g.id}-flou.jpg`;   // image minuscule déjà floutée : aucun filtre CSS coûteux
    const bgMedia = g.image ? `<img src="${esc(g.image)}" alt="">` : '';
    $('#view').innerHTML = `
      <section class="gh" style="--c:${g.couleur}"><div class="bg">${g.image ? `<img src="${flou(g)}" alt="">` : ''}</div><div class="gtop">
        <div class="crumbs"><a href="./" data-home>Accueil</a>${I.chev}<a href="?cat=${g.categories[0]}" data-cat="${g.categories[0]}">${esc((catOf(g.categories[0]) || [, 'Jeux'])[1])}</a>${I.chev}<span>${esc(g.titre)}</span></div>
        <div class="glay"><div>
          <div class="stage" id="stage"><div class="launch ${soon ? '' : 'can'}" id="launch">${AUTOVIDEO && g.video ? `<video muted loop playsinline autoplay src="${esc(vid(g, g.video))}" poster="${esc(g.image || '')}"></video>` : bgMedia}
            <div class="lc">${soon ? `<div class="lt">${esc(g.titre)}</div><span class="soonpill">${I.clock} Bientôt disponible</span>` : `<div class="bigplay">${I.play}</div><div class="lt">${esc(g.titre)}</div><div class="ls">Clique pour jouer gratuitement</div>`}</div></div></div>
          <div class="gbar"><h1>${esc(g.titre)}</h1>${g.video ? `<button class="ib" data-tr>${I.film} Bande-annonce</button>` : ''}<button class="ib" id="g-share">${I.share} Partager</button>${soon ? '' : `<button class="ib" id="g-cine">${I.cine} Mode cinéma</button><a class="ib" href="jeux/${g.id}/index.html" target="_blank" rel="noopener">${I.ext} Nouvel onglet</a><button class="ib pri" id="g-full">${I.full} Plein écran</button>`}</div>
        </div>
        <aside class="side"><div class="panel"><h3>En bref</h3><div class="facts">
          <div class="fact"><span class="fi">${I.tag}</span><div><small>Genre</small><b>${esc(genreTxt(g))}</b></div></div>
          <div class="fact"><span class="fi">${I.users}</span><div><small>Joueurs</small><b>${esc(g.joueurs || (g.multijoueur ? 'Multijoueur' : 'Solo'))}</b></div></div>
          <div class="fact"><span class="fi">${I.clock}</span><div><small>Statut</small><b>${soon ? 'Bientôt disponible' : 'Jouable maintenant'}</b></div></div>
          <div class="fact"><span class="fi">${I.devices}</span><div><small>Plateformes</small><div class="plats">${(g.plateformes || ['Navigateur']).map(p => `<span>${esc(p)}</span>`).join('')}</div></div></div>
        </div>${g.telecharger ? `<a class="dlbox" href="${esc(g.telecharger)}" target="_blank" rel="noopener"><span class="fi">${I.dl}</span><div><b>Version PC (Windows)</b><small>Plein écran, plus fluide. Gratuit sur itch.io</small></div>${I.chev}</a>` : ''}</div>${adSlot(C.blocCote, 360, 300)}</aside></div></div></section>
      <div class="gbody"><div class="about"><h2>À propos de ${esc(g.titre)}</h2>${(g.long || [g.description]).map(t => `<p>${esc(t)}</p>`).join('')}${g.id === 'voxide' ? `<p><a class="glink" href="guides/voxide">Lire le guide complet de VOXIDE : modes, contrôles et astuces</a></p>` : ''}
        ${g.modes ? `<div class="modes">${g.modes.map(m => `<div class="mode" style="--c:${g.couleur}"><i></i>${esc(m)}</div>`).join('')}</div>` : ''}
        ${g.controles ? `<div class="ctl">${I.keys}<span>${esc(g.controles)}</span></div>` : ''}${adSlot(C.blocBanniere, 728, 90)}</div><div></div></div>
      <div class="wrap"><section class="sec"><div class="sh"><h2>Tu aimeras aussi</h2></div><div class="rail">${others.map(card).join('')}</div></section></div>`;
    $('[data-home]').onclick = e => { e.preventDefault(); go({}); };
    $('[data-cat]').onclick = e => { e.preventDefault(); go({ cat: e.currentTarget.dataset.cat }); };
    const tr = $('[data-tr]'); if (tr) tr.onclick = () => trailer(g);
    $('#g-share').onclick = async () => { const u = location.origin + '/?jeu=' + g.id; try { if (navigator.share) await navigator.share({ title: g.titre, url: u }); else { await navigator.clipboard.writeText(u); toast('Lien copié'); } } catch (e) { } };
    if (!soon) {
      $('#launch').onclick = () => {
        addRecent(g.id);
        // Le jeu s'ouvre seul en pleine page (ordinateur et téléphone) : plus fluide que dans un cadre au milieu du site.
        // Mettre PLEINE_PAGE à false pour revenir au jeu intégré dans la page.
        if (PLEINE_PAGE || (touchDev && Math.min(innerWidth, innerHeight) < 600)) { location.href = 'jeux/' + g.id + '/index.html'; return; }
        const st = $('#stage');
        st.insertAdjacentHTML('beforeend', `<div class="gload"><div class="spin"></div><b>Chargement de ${esc(g.titre)}</b><small>Le premier lancement peut prendre quelques secondes</small></div><iframe src="jeux/${g.id}/index.html" allow="fullscreen; autoplay; gamepad; clipboard-write; microphone; pointer-lock" allowfullscreen></iframe>`);
        document.body.classList.add('playing');
        if (!$('#gtip')) st.insertAdjacentHTML('afterend', '<div class="gtip" id="gtip"><kbd>Échap</kbd> libère la souris pour revenir au site</div>'); $$('video').forEach(v => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { } });
        const f = $('iframe', st); f.onload = () => { const l = $('#launch'); l && l.remove(); const gl = $('.gload', st); gl && gl.classList.add('out'); setTimeout(() => gl && gl.remove(), 400); f.focus(); };
        if (st.getBoundingClientRect().top < 0 || st.getBoundingClientRect().bottom > innerHeight) st.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      $('#g-cine').onclick = () => { document.body.classList.toggle('cine'); $('#g-cine').classList.toggle('on'); if (document.body.classList.contains('cine')) $('#stage').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      if (autoplay && !PLEINE_PAGE && !(touchDev && Math.min(innerWidth, innerHeight) < 600)) setTimeout(() => $('#launch') && $('#launch').click(), 60);
      $('#g-full').onclick = () => { const s = $('#stage'); if (!s.querySelector('iframe')) $('#launch').click(); (s.requestFullscreen || s.webkitRequestFullscreen).call(s); };
    }
    bindCards($('#view')); reveal($('#view')); pushAds(); scrollTo(0, 0);
  }

  // ---------- routeur ----------
  // Quitter un jeu proprement : on libère ses contextes WebGL et on vide l'iframe AVANT de l'enlever de la page
  // (sinon la carte graphique garde des surfaces fantômes et l'affichage peut figer jusqu'à un Alt+Tab).
  function stopGame() {
    const f = $('#stage iframe'); if (!f) return;
    try { if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); } catch (e) { }
    try {
      const d = f.contentDocument; if (d && d.pointerLockElement) d.exitPointerLock();
      d && d.querySelectorAll('canvas[data-engine]').forEach(c => { for (const k of ['webgl2', 'webgl']) { try { const gl = c.getContext(k); const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) { x.loseContext(); break; } } catch (e) { } } });
      d && d.querySelectorAll('audio,video').forEach(m => { try { m.pause(); } catch (e) { } });
    } catch (e) { }
    try { f.src = 'about:blank'; } catch (e) { }
    f.remove();
  }
  // Images de partie en plein écran derrière l'accueil (s'efface quand on fait défiler)
  let hv = null, hvScroll = null;
  function heroVideo(g) {
    stopHeroVideo(); if (!g || !g.video || !AUTOVIDEO) return;
    hv = document.createElement('div'); hv.className = 'bgvid';
    hv.innerHTML = `<video muted loop playsinline autoplay preload="auto" poster="${esc(g.image || '')}" src="${esc(vid(g, g.video))}"></video><span class="bgshade"></span>`;
    document.body.prepend(hv);
    const v = hv.querySelector('video'); v.play && v.play().catch(() => { });
    hvScroll = () => { const s = Math.min(1.5, scrollY / Math.max(1, innerHeight)); hv.style.opacity = String(Math.max(0, 1 - s * .9)); const vv = hv.querySelector('video'); if (s > 1.3) { if (!vv.paused) vv.pause(); } else if (vv.paused) vv.play().catch(() => { }); };
    addEventListener('scroll', hvScroll, { passive: true }); hvScroll();
  }
  function stopHeroVideo() { if (hvScroll) removeEventListener('scroll', hvScroll); hvScroll = null; if (hv) { const v = hv.querySelector('video'); try { v.pause(); } catch (e) { } hv.remove(); hv = null; } }
  document.addEventListener('fullscreenchange', () => { try { if (document.fullscreenElement) navigator.keyboard && navigator.keyboard.lock && navigator.keyboard.lock().catch(() => { }); else navigator.keyboard && navigator.keyboard.unlock && navigator.keyboard.unlock(); } catch (e) { } });
  function enterAnim() { const v = $('#view'); v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter'); }
  function route(play) {
    stopGame(); stopHeroVideo(); if (window.Walax3D) window.Walax3D.unmount(); enterAnim();
    const p = new URLSearchParams(location.search); const id = p.get('jeu'), cat = p.get('cat');
    if (p.get('reinit')) { const t = p.get('reinit'); history.replaceState(null, '', location.pathname); setTimeout(() => resetModal(t), 50); }
    else if (p.has('oubli')) { history.replaceState(null, '', location.pathname); setTimeout(() => forgotModal(), 50); }
    else if (p.get('parrain')) { try { localStorage.setItem('walax-parrain', p.get('parrain').slice(0, 40)); } catch (e) { } history.replaceState(null, '', location.pathname); if (!S.jeton) setTimeout(() => accountModal('inscription'), 300); }
    else if (p.get('cadeau')) { try { localStorage.setItem('walax-cadeau', p.get('cadeau').slice(0, 40)); } catch (e) { } history.replaceState(null, '', location.pathname); if (S.jeton) setTimeout(cadeauAttente, 300); else setTimeout(() => { accountModal('connexion'); toast('Connecte-toi pour recevoir ton cadeau'); }, 300); }
    else if (p.get('createur')) { try { localStorage.setItem('walax-createur', p.get('createur').slice(0, 16)); } catch (e) { } history.replaceState(null, '', '?createurs'); if (!S.jeton) setTimeout(() => { accountModal('connexion'); toast('Connecte-toi pour soutenir ce créateur'); }, 300); }
    else if (p.has('connexion')) { history.replaceState(null, '', location.pathname); setTimeout(() => accountModal(S.jeton ? '' : 'connexion'), 50); }
    const g = JEUX.find(x => x.id === id);
    document.body.classList.remove('cine', 'playing');
    if (!g) setMeta('Joue gratuitement à VOXIDE, FPS en blocs multijoueur (zombies, PvP, Battle Royale), directement dans ton navigateur. Un seul compte pour tous les jeux Walax.');
    if (g) gamePage(g, play); else if (WP() && p.has('casier')) casierPage(p.get('casier')); else if (WP() && p.has('amis')) amisPage(); else if (window.WalaxCrea && (p.has('createurs') || p.has('createur'))) creaPage(); else if (window.WalaxCrea && p.has('admin')) adminPage(); else if (window.WalaxRecomp && p.has('classements')) clPage(); else if (WP() && (p.has('profil') || p.get('joueur'))) profilPage(p.get('joueur')); else if (p.has('boutique')) shopPage(p.get('boutique'), p.get('achat')); else if (cat) catPage(cat); else home();
    $('#top').classList.toggle('solid', scrollY > 30);
  }
  function go(o) { const u = o.jeu ? '?jeu=' + o.jeu : o.cat ? '?cat=' + o.cat : o.boutique ? '?boutique=' + o.boutique : o.amis ? '?amis' : o.createurs ? '?createurs' : o.classements ? '?classements' : o.admin ? '?admin' : o.casier ? '?casier' + (typeof o.casier === 'string' ? '=' + o.casier : '') : o.profil ? '?profil' : o.joueur ? '?joueur=' + encodeURIComponent(o.joueur) : location.pathname; history.pushState(null, '', u); route(o.play); if (!o.jeu && !o.cat) scrollTo(0, 0); }
  window.WalaxGo = go;
  addEventListener('popstate', () => route());
  $$('[data-nav]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.dataset.nav ? { cat: a.dataset.nav } : {}); }));
  $('#yr').textContent = new Date().getFullYear();

  // pubs (seulement si des blocs sont configurés)
  if (C.adsClient && (C.blocBanniere || C.blocCote) && !/X{6}/.test(C.adsClient)) { const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + C.adsClient; document.head.appendChild(s); }

  // choix de la langue (le site se traduit tout seul selon la langue de l'ordi)
  const LI = window.WalaxI18n, lb = $('#langbtn');
  if (LI && lb) {
    const glob = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/></svg>';
    lb.innerHTML = glob + '<b translate="no">' + LI.lang.toUpperCase() + '</b>';
    const lm = $('#langm'); lm.innerHTML = Object.entries(LI.langues).map(([k, v]) => `<button data-l="${k}" class="${k === LI.lang ? 'on' : ''}" translate="no"><b>${k.toUpperCase()}</b>${v}</button>`).join('');
    lb.onclick = e => { e.stopPropagation(); lm.hidden = !lm.hidden; };
    lm.onclick = e => { const b = e.target.closest('[data-l]'); if (b) LI.choisir(b.dataset.l); };
    addEventListener('click', () => { lm.hidden = true; });
  } else if (lb) $('#langw').remove();
  // bouton haut-parleur : coupe ou remet les sons du site
  const sonI = on => on ? '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg>';
  const sb = $('#sonbtn'); if (sb && window.WalaxSfx) { const maj = () => { sb.innerHTML = sonI(WalaxSfx.actif()); sb.classList.toggle('off', !WalaxSfx.actif()); }; maj(); sb.onclick = () => { WalaxSfx.basculer(!WalaxSfx.actif()); maj(); if (WalaxSfx.actif()) WalaxSfx.play('pop'); toast(WalaxSfx.actif() ? 'Sons activés' : 'Sons coupés'); }; } else if (sb) sb.remove();
  renderAcc();
  fetch('jeux.json', { cache: 'no-store' }).then(r => r.json()).then(d => {
    JEUX = d.jeux;
    $('#flinks').innerHTML = JEUX.map(g => `<a href="?jeu=${g.id}" data-id="${g.id}">${esc(g.titre)}</a>`).join('');
    $$('#flinks a').forEach(a => a.onclick = e => { e.preventDefault(); go({ jeu: a.dataset.id }); });
    route();
  }).catch(() => { $('#view').innerHTML = '<div class="wrap page"><div class="empty">Impossible de charger la liste des jeux.</div></div>'; });
  if (window.WalaxRecomp) WalaxRecomp.init({ modal, closeModal, toast, go, compte: m => accountModal(m) });
  if (WP()) { WP().ecouter(renderAcc); WP().ecouter(majAdmin); WP().sync(); } else if (S.jeton) api('moi').catch(() => { });
})();
