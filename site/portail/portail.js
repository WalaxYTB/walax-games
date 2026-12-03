// Walax Games — portail de jeux (accueil, page de jeu, compte unique)
(() => {
  const C = window.WALAX || {}; const API = (C.serveur || '') + '/api/';
  const KEY = 'valhook_compte';            // même session que dans les jeux
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>',
    users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.4 3.6 5.2"/></svg>',
    full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    keys: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h1M10 10h1M14 10h1M18 10h0M7 14h10"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
    bolt: '<svg viewBox="0 0 24 24"><path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/></svg>',
    ghost: '<svg viewBox="0 0 24 24"><path d="M5 20V10a7 7 0 0 1 14 0v10l-2.3-1.6L14.3 20 12 18.4 9.7 20l-2.4-1.6z"/><circle cx="9.5" cy="10.5" r="1"/><circle cx="14.5" cy="10.5" r="1"/></svg>',
    map: '<svg viewBox="0 0 24 24"><path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/></svg>',
  };
  const CATS = [['tous', 'Tous les jeux', 'grid'], ['multijoueur', 'Multijoueur', 'users'], ['action', 'Action', 'bolt'], ['aventure', 'Aventure', 'map'], ['coop', 'Coop', 'users'], ['horreur', 'Horreur', 'ghost'], ['infiltration', 'Infiltration', 'eye'], ['tir', 'Tir', 'target']];
  let JEUX = [], cat = 'tous', q = '', heroT = 0;
  const S = { nom: null, jeton: null };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }

  // ---------- compte ----------
  async function api(path, body) {
    const h = { 'Content-Type': 'application/json' }; if (S.jeton) h.Authorization = 'Bearer ' + S.jeton;
    const r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({})); if (!r.ok) { if (r.status === 401 && S.jeton && body === undefined) logoutLocal(); throw new Error(d.erreur || 'Erreur ' + r.status); } return d;
  }
  function saveS() { try { localStorage.setItem(KEY, JSON.stringify({ nom: S.nom, jeton: S.jeton })); } catch (e) { } renderAcc(); }
  function logoutLocal() { S.nom = S.jeton = null; try { localStorage.removeItem(KEY); } catch (e) { } renderAcc(); }
  function renderAcc() {
    const b = $('#accbtn');
    if (S.jeton) { b.className = 'acc'; b.innerHTML = `<span class="av">${esc(S.nom[0].toUpperCase())}</span><span class="nm">${esc(S.nom)}</span>`; }
    else { b.className = 'acc out'; b.innerHTML = 'Se connecter'; }
  }
  function modal(html) { $('#mbox').innerHTML = `<button class="mx" data-x>${I.x}</button>` + html; $('#modal').hidden = false; $('#mbox [data-x]').onclick = closeModal; }
  function closeModal() { $('#modal').hidden = true; }
  $('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  function accountModal(mode = 'inscription') {
    if (S.jeton) {
      modal(`<div class="prof"><div class="av">${esc(S.nom[0].toUpperCase())}</div><div><h2>${esc(S.nom)}</h2><p style="margin:0">Compte Walax Games</p></div></div>
        <div class="perks"><div>${I.check} Ta progression et tes achats te suivent dans tous les jeux</div><div>${I.check} Même compte sur le site, itch.io et la version PC</div></div>
        <button class="ib" id="m-out" style="width:100%;justify-content:center">Se déconnecter</button>`);
      $('#m-out').onclick = async () => { try { await api('deconnexion', {}); } catch (e) { } logoutLocal(); closeModal(); toast('Déconnecté'); };
      return;
    }
    const isNew = mode === 'inscription';
    modal(`<h2>${isNew ? 'Crée ton compte' : 'Bon retour !'}</h2><p>${isNew ? 'Un seul compte pour tous les jeux Walax : ta progression, tes skins et tes achats te suivent partout.' : 'Connecte-toi pour retrouver ta progression.'}</p>
      <div class="mtabs"><button data-m="inscription" class="${isNew ? 'on' : ''}">Créer un compte</button><button data-m="connexion" class="${isNew ? '' : 'on'}">Connexion</button></div>
      <label class="fld"><span>Nom de joueur</span><input id="m-n" maxlength="20" autocomplete="username" placeholder="3 à 20 lettres ou chiffres"></label>
      <label class="fld"><span>Mot de passe</span><input id="m-p" type="password" maxlength="100" autocomplete="${isNew ? 'new-password' : 'current-password'}" placeholder="6 caractères minimum"></label>
      <button class="play" id="m-go">${isNew ? 'Créer mon compte' : 'Se connecter'}</button><div class="merr" id="m-err"></div>`);
    $('#mbox').querySelectorAll('[data-m]').forEach(b => b.onclick = () => accountModal(b.dataset.m));
    const go = async () => {
      const nom = $('#m-n').value.trim(), pass = $('#m-p').value; $('#m-err').textContent = ''; $('#m-go').disabled = true;
      try { const d = await api(mode, { nom, pass }); S.nom = d.nom; S.jeton = d.jeton; saveS(); closeModal(); toast(isNew ? `Bienvenue, ${d.nom} !` : `Content de te revoir, ${d.nom}`); }
      catch (e) { $('#m-err').textContent = e.message; } $('#m-go').disabled = false;
    };
    $('#m-go').onclick = go; $('#m-p').onkeydown = e => { if (e.key === 'Enter') go(); }; setTimeout(() => $('#m-n').focus(), 50);
  }
  $('#accbtn').onclick = () => accountModal();
  let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
  // si on se connecte dans un jeu (autre onglet ou iframe), le site suit
  addEventListener('storage', e => { if (e.key === KEY) { try { const v = JSON.parse(e.newValue || '{}'); S.nom = v.nom || null; S.jeton = v.jeton || null; } catch (_) { S.nom = S.jeton = null; } renderAcc(); } });

  // ---------- rendu ----------
  const thumb = g => g.image ? `<img src="${esc(g.image)}" alt="${esc(g.titre)}" loading="lazy">` : `<div class="art" style="--c:${g.couleur}"><b>${esc(g.titre)}</b></div>`;
  const badges = g => `<div class="badges">${g.statut === 'bientot' ? '<span class="bd soon">Bientôt</span>' : ''}${g.nouveau && g.statut !== 'bientot' ? '<span class="bd new">Nouveau</span>' : ''}${g.multijoueur ? `<span class="bd mp">${I.users} En ligne</span>` : ''}</div>`;
  const card = g => `<div class="card ${g.statut === 'bientot' ? 'is-soon' : ''}" style="--c:${g.couleur}" data-id="${g.id}"><div class="thumb">${badges(g)}${thumb(g)}${g.statut !== 'bientot' ? `<div class="pov"><span>${I.play}</span></div>` : ''}</div><div class="ci"><b>${esc(g.titre)}</b><small>${esc(g.accroche)}</small></div></div>`;
  function renderCats() { $('#cats').innerHTML = CATS.map(([id, n, ic]) => `<button class="${cat === id ? 'on' : ''}" data-c="${id}">${I[ic]}${n}</button>`).join(''); $('#cats').querySelectorAll('button').forEach(b => b.onclick = () => { cat = b.dataset.c; go(''); }); }
  function filtered() { return JEUX.filter(g => (cat === 'tous' || g.categories.includes(cat)) && (!q || (g.titre + ' ' + g.accroche + ' ' + g.categories.join(' ')).toLowerCase().includes(q))); }
  function bindCards(root) { root.querySelectorAll('.card, .mini[data-id]').forEach(c => c.onclick = () => go(c.dataset.id)); }

  function home() {
    document.title = 'Walax Games — Jeux gratuits en ligne'; clearInterval(heroT);
    const feat = JEUX.filter(g => g.image);
    const list = filtered(); const playable = list.filter(g => g.statut === 'jouable'), soon = list.filter(g => g.statut !== 'jouable');
    const showHero = cat === 'tous' && !q && feat.length;
    $('#view').innerHTML = (showHero ? `<section class="hero">${feat.map((g, i) => `<div class="sl ${i ? '' : 'on'}"><img src="${esc(g.image)}" alt=""><div class="hc"><span class="kick">${g.statut === 'bientot' ? 'Bientôt disponible' : g.nouveau ? 'Nouveau' : 'À la une'}</span><h1>${esc(g.titre)}</h1><p>${esc(g.description)}</p><button class="play" data-play="${g.id}">${g.statut === 'bientot' ? 'Découvrir le jeu' : I.play + ' Jouer gratuitement'}</button></div></div>`).join('')}<div class="dots">${feat.map((g, i) => `<button class="${i ? '' : 'on'}" data-i="${i}" aria-label="${esc(g.titre)}"></button>`).join('')}</div></section>` : '')
      + (playable.length || !soon.length ? `<section class="sec"><h2>${cat === 'tous' ? 'Tous les jeux' : CATS.find(c => c[0] === cat)[1]} <small>${playable.length} jeu${playable.length > 1 ? 'x' : ''}</small></h2>${playable.length ? `<div class="grid">${playable.map(card).join('')}</div>` : '<div class="empty">Aucun jeu ne correspond.</div>'}</section>` : '')
      + adSlot(C.blocBanniere, 970, 90)
      + (soon.length ? `<section class="sec"><h2>Bientôt sur Walax Games</h2><div class="grid">${soon.map(card).join('')}</div></section>` : '');
    bindCards($('#view')); $('#view').querySelectorAll('[data-play]').forEach(b => b.onclick = () => go(b.dataset.play));
    if (showHero && feat.length > 1) {
      let k = 0; const sls = $('#view').querySelectorAll('.sl'), ds = $('#view').querySelectorAll('.dots button');
      const set = i => { k = i; sls.forEach((s, j) => s.classList.toggle('on', j === i)); ds.forEach((d, j) => d.classList.toggle('on', j === i)); };
      ds.forEach(d => d.onclick = () => { set(+d.dataset.i); clearInterval(heroT); heroT = setInterval(() => set((k + 1) % sls.length), 6500); });
      heroT = setInterval(() => set((k + 1) % sls.length), 6500);
    }
    pushAds();
  }
  function adSlot(slot, w, h) {
    if (!slot || !C.adsClient) return '';
    return `<div class="adbox"><small>Publicité</small><ins class="adsbygoogle" style="display:block;width:100%;max-width:${w}px;min-height:${h}px" data-ad-client="${C.adsClient}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"${C.adsTest ? ' data-adtest="on"' : ''}></ins></div>`;
  }
  function pushAds() { document.querySelectorAll('ins.adsbygoogle:not([data-done])').forEach(a => { a.dataset.done = 1; try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { } }); }
  function gamePage(g) {
    clearInterval(heroT); document.title = g.titre + ' — Joue gratuitement sur Walax Games';
    const others = JEUX.filter(x => x.id !== g.id);
    $('#view').innerHTML = `<div class="gp"><div>
        <div class="stage" id="stage"><div class="launch" id="launch">${g.image ? `<img src="${esc(g.image)}" alt="">` : `<div class="art" style="--c:${g.couleur};position:absolute;inset:0"></div>`}<div class="lc"><h1>${esc(g.titre)}</h1>${g.statut === 'bientot' ? '<span class="soonbig">Bientôt disponible</span>' : `<button class="play">${I.play} Jouer</button>`}</div></div></div>
        <div class="gbar"><button class="ib" id="g-back">${I.back} Accueil</button><h1>${esc(g.titre)}</h1>${g.statut === 'bientot' ? '' : `<button class="ib" id="g-full">${I.full} Plein écran</button>`}</div>
        <div class="tags">${g.categories.map(c => `<span class="tag">${esc(c)}</span>`).join('')}</div>
        <div class="desc">${esc(g.description)}</div>${g.controles ? `<div class="ctl">${I.keys} ${esc(g.controles)}</div>` : ''}
        ${adSlot(C.blocBanniere, 728, 90)}
      </div><aside class="side">${adSlot(C.blocCote, 300, 250)}<h3 style="margin-top:6px">Autres jeux</h3>${others.map(o => `<div class="mini" data-id="${o.id}"><div class="t">${thumb(o)}</div><div><b>${esc(o.titre)}</b><small>${o.statut === 'jouable' ? esc(o.accroche) : 'Bientôt'}</small></div></div>`).join('')}</aside></div>`;
    if (g.statut === 'bientot') { $('#launch').style.cursor = 'default'; $('#g-back').onclick = () => go(''); bindCards($('#view')); pushAds(); scrollTo(0, 0); return; }
    $('#launch').onclick = () => { $('#stage').innerHTML = `<iframe src="jeux/${g.id}/index.html" allow="fullscreen; autoplay; gamepad; clipboard-write; microphone; pointer-lock" allowfullscreen></iframe>`; setTimeout(() => { const f = $('#stage iframe'); f && f.focus(); }, 300); };
    $('#g-back').onclick = () => go('');
    $('#g-full').onclick = () => { const s = $('#stage'); if (!s.querySelector('iframe')) $('#launch').click(); (s.requestFullscreen || s.webkitRequestFullscreen).call(s); };
    bindCards($('#view')); pushAds(); scrollTo(0, 0);
  }
  function route() { const id = new URLSearchParams(location.search).get('jeu'); const g = JEUX.find(x => x.id === id); renderCats(); if (g) gamePage(g); else home(); }
  function go(id) { history.pushState(null, '', id ? '?jeu=' + id : location.pathname); route(); }
  addEventListener('popstate', route);
  $('#q').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); if (new URLSearchParams(location.search).get('jeu')) history.pushState(null, '', location.pathname); renderCats(); home(); });
  $('#yr').textContent = new Date().getFullYear();

  // pubs (seulement si des blocs sont configurés)
  if (C.adsClient && (C.blocBanniere || C.blocCote) && !/X{6}/.test(C.adsClient)) { const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + C.adsClient; document.head.appendChild(s); }

  renderAcc();
  fetch('jeux.json', { cache: 'no-store' }).then(r => r.json()).then(d => { JEUX = d.jeux; route(); }).catch(() => { $('#view').innerHTML = '<div class="empty">Impossible de charger la liste des jeux.</div>'; });
  if (S.jeton) api('moi').catch(() => { });
})();
