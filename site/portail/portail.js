// Walax Games — portail v2 (accueil, catégories, page de jeu, recherche, compte unique)
(() => {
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
  function saveS() { try { localStorage.setItem(KEY, JSON.stringify({ nom: S.nom, jeton: S.jeton })); } catch (e) { } renderAcc(); }
  function logoutLocal() { S.nom = S.jeton = null; try { localStorage.removeItem(KEY); } catch (e) { } renderAcc(); }
  function renderAcc() {
    const b = $('#accbtn');
    if (S.jeton) { b.className = 'acc'; b.innerHTML = `<span class="av">${esc(S.nom[0].toUpperCase())}</span><span class="nm">${esc(S.nom)}</span>`; }
    else { b.className = 'acc out'; b.innerHTML = 'Se connecter'; }
  }
  function modal(html) { $('#mbox').innerHTML = `<button class="mx" data-x aria-label="Fermer">${I.x}</button>` + html; $('#modal').hidden = false; $('#mbox [data-x]').onclick = closeModal; }
  function closeModal() { $('#modal').hidden = true; }
  $('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });
  function accountModal(mode = 'inscription') {
    if (S.jeton) {
      modal(`<div class="prof"><div class="av">${esc(S.nom[0].toUpperCase())}</div><div><h2>${esc(S.nom)}</h2><p style="margin:0">Compte Walax Games</p></div></div>
        <div class="perks" style="margin-bottom:20px"><div class="perk"><span class="pi">${I.save}</span><div><b>Progression sauvegardée</b><small>Tes skins, tes achats et ta collection te suivent.</small></div></div><div class="perk"><span class="pi">${I.devices}</span><div><b>Partout</b><small>Sur le site, sur itch.io et sur la version PC.</small></div></div></div>
        <button class="btn ghost" id="m-out">Se déconnecter</button>`);
      $('#m-out').onclick = async () => { try { await api('deconnexion', {}); } catch (e) { } logoutLocal(); closeModal(); toast('Déconnecté'); };
      return;
    }
    const isNew = mode === 'inscription';
    modal(`<h2>${isNew ? 'Crée ton compte' : 'Bon retour !'}</h2><p>${isNew ? 'Gratuit. Un seul compte pour tous les jeux Walax : ta progression, tes skins et tes achats te suivent partout.' : 'Connecte-toi pour retrouver ta progression dans tous les jeux.'}</p>
      <div class="mtabs"><button data-m="inscription" class="${isNew ? 'on' : ''}">Créer un compte</button><button data-m="connexion" class="${isNew ? '' : 'on'}">Connexion</button></div>
      <label class="fld"><span>Nom de joueur</span><input id="m-n" maxlength="20" autocomplete="username" placeholder="3 à 20 lettres ou chiffres"></label>
      <label class="fld"><span>Mot de passe</span><input id="m-p" type="password" maxlength="100" autocomplete="${isNew ? 'new-password' : 'current-password'}" placeholder="6 caractères minimum"></label>
      <button class="btn pri" id="m-go">${isNew ? 'Créer mon compte' : 'Se connecter'}</button><div class="merr" id="m-err"></div>`);
    $$('#mbox [data-m]').forEach(b => b.onclick = () => accountModal(b.dataset.m));
    const go = async () => {
      const nom = $('#m-n').value.trim(), pass = $('#m-p').value; $('#m-err').textContent = ''; $('#m-go').disabled = true;
      try { const d = await api(mode, { nom, pass }); S.nom = d.nom; S.jeton = d.jeton; saveS(); closeModal(); toast(isNew ? `Bienvenue, ${d.nom} !` : `Content de te revoir, ${d.nom}`); }
      catch (e) { $('#m-err').textContent = e.message; } $('#m-go').disabled = false;
    };
    $('#m-go').onclick = go; $('#m-p').onkeydown = e => { if (e.key === 'Enter') go(); }; setTimeout(() => $('#m-n').focus(), 50);
  }
  $('#accbtn').onclick = () => accountModal();
  $('#f-acc').onclick = e => { e.preventDefault(); accountModal(); };
  let tt; function toast(m) { const t = $('#toast'); t.innerHTML = I.check + esc(m); t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
  addEventListener('storage', e => { if (e.key === KEY) { try { const v = JSON.parse(e.newValue || '{}'); S.nom = v.nom || null; S.jeton = v.jeton || null; } catch (_) { S.nom = S.jeton = null; } renderAcc(); } });

  // ---------- bande-annonce ----------
  function trailer(g) {
    const v = $('#vplayer'); v.src = g.trailer || g.video; v.muted = false; $('#vmodal').hidden = false; v.currentTime = 0; v.play().catch(() => { });
    pauseHero();
  }
  function closeTrailer() { const v = $('#vplayer'); v.pause(); v.removeAttribute('src'); v.load(); $('#vmodal').hidden = true; }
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

  // ---------- briques ----------
  const isSoon = g => g.statut === 'bientot';
  const genreTxt = g => g.genre || (catOf(g.categories[0]) || [, ''])[1];
  const badges = g => `<div class="badges">${isSoon(g) ? '<span class="bd soon">Bientôt</span>' : g.nouveau ? '<span class="bd new">Nouveau</span>' : ''}${g.multijoueur ? `<span class="bd r">${I.users} En ligne</span>` : ''}</div>`;
  const media = g => (g.image ? `<img src="${esc(g.image)}" alt="${esc(g.titre)}" loading="lazy">` : '') + (g.video ? `<video muted loop playsinline preload="none" src="${esc(g.video)}"></video><span class="vtag">${I.play} Aperçu</span>` : '');
  const card = g => `<article class="card rv ${isSoon(g) ? 'soon' : 'live'}" style="--c:${g.couleur}" data-id="${g.id}" tabindex="0"><div class="thumb">${badges(g)}${media(g)}${isSoon(g) ? '' : `<span class="cplay">${I.play} Jouer</span>`}</div>
    <div class="ci"><div class="t"><b>${esc(g.titre)}</b><span class="g">${esc(genreTxt(g))}</span></div><small>${esc(g.accroche)}</small>
    <div class="row"><span>${I.users} ${esc(g.joueurs || (g.multijoueur ? 'Multijoueur' : 'Solo'))}</span><span>${isSoon(g) ? `${I.clock} Bientôt` : `<em class="live">Jouable</em>`}</span></div></div></article>`;
  function bindCards(root) {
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
  function renderNav(active) {
    $('#nav').innerHTML = `<button data-c="" class="${!active ? 'on' : ''}">Accueil</button>` + CATS.filter(c => JEUX.some(g => g.categories.includes(c[0]))).map(c => `<button data-c="${c[0]}" class="${active === c[0] ? 'on' : ''}">${c[1]}</button>`).join('');
    $$('#nav button').forEach(b => b.onclick = () => go(b.dataset.c ? { cat: b.dataset.c } : {}));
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

  // ---------- accueil ----------
  function pauseHero() { clearTimeout(heroT); $$('.hs video').forEach(v => v.pause()); }
  function home() {
    document.title = 'Walax Games — Jeux gratuits en ligne'; renderNav('');
    const feat = JEUX.filter(g => g.image);
    const list = JEUX.filter(g => filter === 'tous' || g.categories.includes(filter)).sort((a, b) => isSoon(a) - isSoon(b));
    const live = JEUX.filter(g => !isSoon(g));
    const spot = () => live.length ? `<section class="sec"><div class="sh"><h2><span class="dot"></span>Joue maintenant <small>Gratuit, sans téléchargement</small></h2></div><div class="spots">${live.map(g => `<article class="spot rv" style="--c:${g.couleur}" data-id="${g.id}" tabindex="0"><div class="sm">${g.video ? `<video muted loop playsinline autoplay preload="metadata" src="${esc(g.video)}" poster="${esc(g.image)}"></video>` : `<img src="${esc(g.image)}" alt="">`}</div>
      <div class="sc"><span class="kick"><i></i>Disponible maintenant</span><h3>${esc(g.titre)}</h3><p>${esc(g.accroche)}</p>${g.modes ? `<div class="smodes">${g.modes.slice(0, 4).map(m => `<span>${esc(m)}</span>`).join('')}</div>` : ''}<button class="btn pri">${I.play} Jouer gratuitement</button></div></article>`).join('')}</div></section>` : '';
    const rec = recents().map(id => JEUX.find(g => g.id === id && !isSoon(g))).filter(Boolean);
    const recentRow = () => rec.length && live.length > 1 ? `<section class="sec"><div class="sh"><h2>Continuer à jouer</h2></div><div class="rail">${rec.map(card).join('')}</div></section>` : '';
    const genres = CATS.map(c => [c, JEUX.filter(g => g.categories.includes(c[0])).length]).filter(x => x[1]);
    $('#view').innerHTML = `
      <section class="hero" id="hero">${feat.map((g, i) => `<div class="hs ${i ? '' : 'on'}" data-i="${i}">${g.video ? `<video muted loop playsinline preload="${i ? 'none' : 'auto'}" src="${esc(g.video)}" poster="${esc(g.image)}"></video>` : `<img src="${esc(g.image)}" alt="">`}
        <div class="hc"><span class="kick ${isSoon(g) ? 'soon' : ''}"><i></i>${isSoon(g) ? 'Bientôt disponible' : 'Jouable maintenant · Gratuit'}</span><h1>${esc(g.titre)}</h1><p>${esc(g.description)}</p>
        <div class="meta"><span class="chip">${I.tag} ${esc(genreTxt(g))}</span><span class="chip">${I.users} ${esc(g.joueurs || 'Solo')}</span><span class="chip">${I.globe} Gratuit dans le navigateur</span></div>
        <div class="btns">${isSoon(g) ? `<button class="btn pri" data-go="${g.id}">Découvrir le jeu ${I.chev}</button>` : `<button class="btn pri" data-go="${g.id}">${I.play} Jouer gratuitement</button>`}${g.video ? `<button class="btn ghost" data-tr="${g.id}">${I.film} Voir la bande-annonce</button>` : ''}</div></div></div>`).join('')}
        <button class="sound" id="snd" hidden aria-label="Son">${I.mute}</button>
        <div class="hsel">${feat.map((g, i) => `<button class="${i ? '' : 'on'}" data-i="${i}" aria-label="${esc(g.titre)}"><img src="${esc(g.image)}" alt=""><span>${esc(g.titre)}</span><i></i></button>`).join('')}</div>
      </section>
      <div class="wrap">
        ${spot()}
        ${recentRow()}
        <section class="sec" id="jeux"><div class="sh"><h2>Nos jeux <small>${JEUX.length} jeux</small></h2>
          <div class="filters"><button data-f="tous" class="${filter === 'tous' ? 'on' : ''}">Tous</button>${genres.map(([c]) => `<button data-f="${c[0]}" class="${filter === c[0] ? 'on' : ''}">${c[1]}</button>`).join('')}</div></div>
          ${list.length ? `<div class="grid">${list.map(card).join('')}</div>` : '<div class="empty">Aucun jeu dans cette catégorie pour le moment.</div>'}</section>
        ${adSlot(C.blocBanniere, 970, 90)}
        <section class="sec"><div class="sh"><h2>Explorer par genre</h2></div><div class="genres">${genres.map(([c, n]) => `<div class="genre rv" style="--c:${c[3]}" data-c="${c[0]}">${I[c[2]]}<div><b>${c[1]}</b><small>${n} jeu${n > 1 ? 'x' : ''}</small></div></div>`).join('')}</div></section>
        <section class="promo rv"><div><h2>Un compte. Tous les jeux.</h2><p>Crée ton compte Walax gratuitement : ta progression, tes skins et tes achats te suivent dans chaque jeu, sur le site comme sur PC.</p>
          <button class="btn pri" id="p-acc">${S.jeton ? 'Voir mon compte' : 'Créer mon compte gratuit'}</button></div>
          <div class="perks"><div class="perk"><span class="pi">${I.save}</span><div><b>Sauvegarde en ligne</b><small>Ne perds jamais ta collection.</small></div></div>
          <div class="perk"><span class="pi">${I.devices}</span><div><b>Sur tous tes appareils</b><small>Navigateur, PC et plus encore.</small></div></div>
          <div class="perk"><span class="pi">${I.card}</span><div><b>Achats sécurisés</b><small>Paiement protégé par Stripe.</small></div></div></div></section>
      </div>`;
    // vedette
    const sls = $$('.hs'), sbs = $$('.hsel button'), snd = $('#snd'); let k = 0, muted = true;
    const dur = i => { const v = $('video', sls[i]); return v && v.duration ? Math.min(v.duration, 40) * 1000 : 8000; };
    const set = i => {
      k = i; clearTimeout(heroT);
      sls.forEach((s, j) => { s.classList.toggle('on', j === i); const v = $('video', s); if (v) { if (j === i) { v.muted = muted; v.currentTime = 0; v.play().catch(() => { }); } else v.pause(); } });
      sbs.forEach((b, j) => { b.classList.toggle('on', j === i); b.style.setProperty('--d', dur(i) + 'ms'); const p = $('i', b); p.style.animation = 'none'; p.offsetWidth; p.style.animation = ''; });
      snd.hidden = !$('video', sls[i]);
      heroT = setTimeout(() => set((k + 1) % sls.length), dur(i));
    };
    sbs.forEach(b => b.onclick = () => set(+b.dataset.i));
    snd.onclick = () => { muted = !muted; const v = $('video', sls[k]); if (v) v.muted = muted; snd.innerHTML = muted ? I.mute : I.vol; };
    const v0 = $('video', sls[0]); if (v0 && !v0.duration) v0.addEventListener('loadedmetadata', () => k === 0 && set(0), { once: true });
    if (sls.length) set(0);
    $$('[data-go]').forEach(b => b.onclick = () => { const g = JEUX.find(x => x.id === b.dataset.go); go({ jeu: b.dataset.go, play: g && !isSoon(g) ? 1 : 0 }); });
    $$('[data-tr]').forEach(b => b.onclick = () => trailer(JEUX.find(g => g.id === b.dataset.tr)));
    $$('.filters button').forEach(b => b.onclick = () => { filter = b.dataset.f; const y = scrollY; home(); scrollTo(0, y); });
    $$('.genre').forEach(t => t.onclick = () => go({ cat: t.dataset.c }));
    $$('.spot').forEach(t => { t.onclick = () => go({ jeu: t.dataset.id, play: 1 }); t.onkeydown = e => { if (e.key === 'Enter') t.click(); }; });
    $('#p-acc').onclick = () => accountModal();
    bindCards($('#view')); reveal($('#view')); pushAds();
  }

  // ---------- catégorie ----------
  function catPage(id) {
    const c = catOf(id); if (!c) return home(); renderNav(id); pauseHero();
    document.title = c[1] + ' — Walax Games';
    const list = JEUX.filter(g => g.categories.includes(id));
    $('#view').innerHTML = `<div class="wrap page"><div class="crumbs"><a href="./" data-home>Accueil</a>${I.chev}<span>${c[1]}</span></div>
      <section class="sec"><div class="sh"><h2>Jeux ${c[1].toLowerCase()} <small>${list.length} jeu${list.length > 1 ? 'x' : ''}</small></h2></div>${list.length ? `<div class="grid">${list.map(card).join('')}</div>` : '<div class="empty">Aucun jeu ici pour le moment.</div>'}</section>${adSlot(C.blocBanniere, 970, 90)}</div>`;
    $('[data-home]').onclick = e => { e.preventDefault(); go({}); };
    bindCards($('#view')); reveal($('#view')); pushAds(); scrollTo(0, 0);
  }

  // ---------- page de jeu ----------
  function setMeta(desc) { let m = $('meta[name="description"]'); if (m) m.content = desc; }
  function gamePage(g, autoplay) {
    pauseHero(); renderNav(''); document.title = g.titre + (isSoon(g) ? ' — Bientôt sur Walax Games' : ' — Joue gratuitement en ligne | Walax Games');
    setMeta(g.titre + ' : ' + g.description);
    const soon = isSoon(g), others = JEUX.filter(x => x.id !== g.id);
    const bgMedia = g.image ? `<img src="${esc(g.image)}" alt="">` : '';
    $('#view').innerHTML = `
      <section class="gh" style="--c:${g.couleur}"><div class="bg">${bgMedia}</div><div class="gtop">
        <div class="crumbs"><a href="./" data-home>Accueil</a>${I.chev}<a href="?cat=${g.categories[0]}" data-cat="${g.categories[0]}">${esc((catOf(g.categories[0]) || [, 'Jeux'])[1])}</a>${I.chev}<span>${esc(g.titre)}</span></div>
        <div class="glay"><div>
          <div class="stage" id="stage"><div class="launch ${soon ? '' : 'can'}" id="launch">${g.video ? `<video muted loop playsinline autoplay src="${esc(g.video)}" poster="${esc(g.image || '')}"></video>` : bgMedia}
            <div class="lc">${soon ? `<div class="lt">${esc(g.titre)}</div><span class="soonpill">${I.clock} Bientôt disponible</span>` : `<div class="bigplay">${I.play}</div><div class="lt">${esc(g.titre)}</div><div class="ls">Clique pour jouer gratuitement</div>`}</div></div></div>
          <div class="gbar"><h1>${esc(g.titre)}</h1>${g.video ? `<button class="ib" data-tr>${I.film} Bande-annonce</button>` : ''}<button class="ib" id="g-share">${I.share} Partager</button>${soon ? '' : `<button class="ib" id="g-cine">${I.cine} Mode cinéma</button><a class="ib" href="jeux/${g.id}/index.html" target="_blank" rel="noopener">${I.ext} Nouvel onglet</a><button class="ib pri" id="g-full">${I.full} Plein écran</button>`}</div>
        </div>
        <aside class="side"><div class="panel"><h3>En bref</h3><div class="facts">
          <div class="fact"><span class="fi">${I.tag}</span><div><small>Genre</small><b>${esc(genreTxt(g))}</b></div></div>
          <div class="fact"><span class="fi">${I.users}</span><div><small>Joueurs</small><b>${esc(g.joueurs || (g.multijoueur ? 'Multijoueur' : 'Solo'))}</b></div></div>
          <div class="fact"><span class="fi">${I.clock}</span><div><small>Statut</small><b>${soon ? 'Bientôt disponible' : 'Jouable maintenant'}</b></div></div>
          <div class="fact"><span class="fi">${I.devices}</span><div><small>Plateformes</small><div class="plats">${(g.plateformes || ['Navigateur']).map(p => `<span>${esc(p)}</span>`).join('')}</div></div></div>
        </div></div>${adSlot(C.blocCote, 360, 300)}</aside></div></div></section>
      <div class="gbody"><div class="about"><h2>À propos du jeu</h2><p>${esc(g.description)}</p>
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
        if (touchDev && innerWidth < 900) { location.href = 'jeux/' + g.id + '/index.html'; return; }   // sur téléphone : le jeu en plein page
        const st = $('#stage');
        st.insertAdjacentHTML('beforeend', `<div class="gload"><div class="spin"></div><b>Chargement de ${esc(g.titre)}</b><small>Le premier lancement peut prendre quelques secondes</small></div><iframe src="jeux/${g.id}/index.html" allow="fullscreen; autoplay; gamepad; clipboard-write; microphone; pointer-lock" allowfullscreen></iframe>`);
        const f = $('iframe', st); f.onload = () => { const l = $('#launch'); l && l.remove(); const gl = $('.gload', st); gl && gl.classList.add('out'); setTimeout(() => gl && gl.remove(), 400); f.focus(); };
        if (st.getBoundingClientRect().top < 0 || st.getBoundingClientRect().bottom > innerHeight) st.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      $('#g-cine').onclick = () => { document.body.classList.toggle('cine'); $('#g-cine').classList.toggle('on'); if (document.body.classList.contains('cine')) $('#stage').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      if (autoplay && !(touchDev && innerWidth < 900)) setTimeout(() => $('#launch') && $('#launch').click(), 60);
      $('#g-full').onclick = () => { const s = $('#stage'); if (!s.querySelector('iframe')) $('#launch').click(); (s.requestFullscreen || s.webkitRequestFullscreen).call(s); };
    }
    bindCards($('#view')); reveal($('#view')); pushAds(); scrollTo(0, 0);
  }

  // ---------- routeur ----------
  function route(play) {
    const p = new URLSearchParams(location.search); const id = p.get('jeu'), cat = p.get('cat');
    const g = JEUX.find(x => x.id === id);
    document.body.classList.remove('cine');
    if (!g) setMeta('Joue gratuitement à VOXIDE, FPS en blocs multijoueur (zombies, PvP, Battle Royale), directement dans ton navigateur. Un seul compte pour tous les jeux Walax.');
    if (g) gamePage(g, play); else if (cat) catPage(cat); else { home(); if (location.hash === '#jeux') setTimeout(() => $('#jeux').scrollIntoView(), 50); }
    $('#top').classList.toggle('solid', scrollY > 30);
  }
  function go(o) { const u = o.jeu ? '?jeu=' + o.jeu : o.cat ? '?cat=' + o.cat : location.pathname; history.pushState(null, '', u); route(o.play); if (!o.jeu && !o.cat) scrollTo(0, 0); }
  addEventListener('popstate', () => route());
  $$('[data-nav]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.dataset.nav ? { cat: a.dataset.nav } : {}); }));
  $('#yr').textContent = new Date().getFullYear();

  // pubs (seulement si des blocs sont configurés)
  if (C.adsClient && (C.blocBanniere || C.blocCote) && !/X{6}/.test(C.adsClient)) { const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + C.adsClient; document.head.appendChild(s); }

  renderAcc();
  fetch('jeux.json', { cache: 'no-store' }).then(r => r.json()).then(d => {
    JEUX = d.jeux;
    $('#flinks').innerHTML = JEUX.map(g => `<a href="?jeu=${g.id}" data-id="${g.id}">${esc(g.titre)}</a>`).join('');
    $$('#flinks a').forEach(a => a.onclick = e => { e.preventDefault(); go({ jeu: a.dataset.id }); });
    route();
  }).catch(() => { $('#view').innerHTML = '<div class="wrap page"><div class="empty">Impossible de charger la liste des jeux.</div></div>'; });
  if (S.jeton) api('moi').catch(() => { });
})();
