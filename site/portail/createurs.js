/* Walax Games — programme créateurs (page ?createurs) et page d'administration (?admin, compte Walax seulement).
   Le serveur (src/bank.js, CREA) calcule la part du créateur : 5 % de ce que Walax reçoit vraiment sur les achats
   des joueurs qui ont entré son code, pendant 30 jours. Le paiement au créateur est fait à la main par Cédrik. */
(() => {
  const API = '/api/';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const sess = () => { try { return JSON.parse(localStorage.getItem('valhook_compte') || 'null') || {}; } catch (e) { return {}; } };
  const LOC = () => (window.WalaxI18n && WalaxI18n.loc) || 'fr-CA';
  const nb = n => Number(n || 0).toLocaleString(LOC());
  const argent = (c, dev) => (Number(c || 0) / 100).toLocaleString(LOC(), { style: 'currency', currency: dev || 'USD' });
  const date = t => new Date(t).toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: 'numeric' });
  const jours = t => Math.max(0, Math.ceil((t - Date.now()) / 864e5));
  async function api(path, body) {
    const s = sess(), hd = { 'Content-Type': 'application/json' }; if (s.jeton) hd.Authorization = 'Bearer ' + s.jeton;
    const r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: hd, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(d.erreur || 'Erreur ' + r.status); e.status = r.status; throw e; } return d;
  }
  const sfx = n => { try { window.WalaxSfx && WalaxSfx.play(n); } catch (e) { } };
  const ic = {
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
    video: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/></svg>',
    coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.5-.8-1.6-1.3-2.8-1.3-1.6 0-2.8.8-2.8 2 0 2.8 5.8 1.4 5.8 4.2 0 1.2-1.2 2-2.9 2-1.3 0-2.4-.5-2.9-1.4M12 6v1.9M12 16.1V18"/></svg>',
    users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 19.5c.8-3.3 3.4-5 6.5-5s5.7 1.7 6.5 5M16 4.8a3.5 3.5 0 010 6.4M18 14.8c1.8.6 3.1 2.2 3.5 4.7"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/></svg>',
  };
  const plat = { youtube: 'YouTube', tiktok: 'TikTok', twitch: 'Twitch', instagram: 'Instagram', autre: 'Autre' };

  // ---------- page publique ----------
  async function page(view, o = {}) {
    document.title = 'Créateurs | Walax Games';
    const connecte = !!sess().jeton;
    view.innerHTML = `<div class="cr wrap"><div class="amhead"><div><span class="eyebrow">Programme créateurs</span><h1>Créateurs Walax</h1></div></div><p class="shload">Chargement…</p></div>`;
    let d = { liste: [], moi: null, soutien: null, regles: { part: .05, jours: 30, minAbonnes: 1000, bonusJoueur: 100 } };
    if (connecte) { try { d = await api('createurs'); } catch (e) { if (e.status !== 401) { view.innerHTML = `<div class="wrap page"><div class="empty">Impossible de charger la page. Réessaie dans un instant.</div></div>`; return; } } }
    const R = d.regles, pc = Math.round(R.part * 100);
    const soutien = d.soutien && d.soutien.fin > Date.now() ? d.soutien : null;
    view.innerHTML = `<div class="cr wrap">
      <div class="amhead"><div><span class="eyebrow">Programme créateurs</span><h1>Créateurs Walax</h1></div>${d.admin ? `<button class="btn ghost sm" data-c="admin">${ic.shield} Administration</button>` : ''}</div>
      <section class="crhero">
        <div class="crsup">
          <h2>Soutiens ton créateur</h2>
          <p>Entre le code d'un créateur : il touche une part de tes achats pendant ${R.jours} jours, sans que tu paies un sou de plus.${R.bonusJoueur ? ` La première fois, tu reçois <b>${nb(R.bonusJoueur)} jetons</b>.` : ''}</p>
          ${soutien ? `<div class="crcur">${ic.check}<div><b>Tu soutiens <span translate="no">${esc(soutien.code)}</span></b><small>Encore ${jours(soutien.fin)} jour${jours(soutien.fin) > 1 ? 's' : ''}</small></div><button class="btn ghost sm" data-c="retirer">Retirer</button></div>` : ''}
          <form class="amlink crform1" data-c="soutenir"><input name="code" maxlength="16" placeholder="Code créateur" autocomplete="off" spellcheck="false" value=""><button class="btn pri">${soutien ? 'Changer' : 'Valider'}</button></form>
        </div>
        <div class="crpts">
          <div>${ic.coin}<b>${pc} % pour le créateur</b><span>sur les achats des joueurs qui utilisent son code</span></div>
          <div>${ic.clock}<b>${R.jours} jours</b><span>le code reste actif ${R.jours} jours, puis il faut le remettre</span></div>
          <div>${ic.users}<b>Aucun coût pour toi</b><span>le prix des packs ne change pas</span></div>
        </div>
      </section>
      ${d.liste.length ? `<h2 class="crh">Créateurs partenaires</h2><div class="crg">${d.liste.map(c => `<div class="crc"><div class="crav">${esc((c.code || '?').slice(0, 2))}</div><div class="crid"><b translate="no">${esc(c.code)}</b><small>${esc(plat[c.plateforme] || 'Créateur')}</small></div><div class="cract">${/^https?:\/\//.test(c.chaine) ? `<a class="btn ghost sm" href="${esc(c.chaine)}" target="_blank" rel="noopener">${ic.video} Chaîne</a>` : ''}<button class="btn pri sm" data-sout="${esc(c.code)}">Soutenir</button></div></div>`).join('')}</div>` : ''}
      <h2 class="crh">Deviens créateur</h2>
      <div id="crme"></div>
    </div>`;
    const me = view.querySelector('#crme');
    if (!connecte) me.innerHTML = `<div class="pfinv">${ic.video}<div><b>Crée ton compte Walax pour postuler</b><span>Il faut au moins ${nb(R.minAbonnes)} abonnés. Chaque candidature est vérifiée à la main.</span></div><button class="btn pri" data-c="compte">Créer mon compte</button></div>`;
    else if (!d.moi || d.moi.statut === 'refuse') me.innerHTML = formulaire(R, d.moi);
    else if (d.moi.statut === 'attente') me.innerHTML = `<div class="pfinv">${ic.clock}<div><b>Candidature envoyée</b><span>Code demandé : <b translate="no">${esc(d.moi.code)}</b>. On vérifie ta chaîne et on te répond sous quelques jours.</span></div></div>`;
    else me.innerHTML = tableau(d.moi, R);

    const q = s => view.querySelector(s);
    const soutenir = async code => {
      if (!sess().jeton) { o.compte && o.compte('connexion'); return; }
      try { const r = await api('createur/soutenir', { code }); sfx('succes'); o.toast && o.toast(`Tu soutiens ${r.code} pendant ${R.jours} jours` + (r.bonus ? ` · +${nb(r.bonus)} jetons` : '')); try { localStorage.removeItem('walax-createur'); } catch (e) { } window.WalaxProfil && WalaxProfil.sync && WalaxProfil.sync({ force: 1 }); page(view, o); }
      catch (e) { o.toast && o.toast(e.message); }
    };
    q('[data-c=soutenir]').onsubmit = e => { e.preventDefault(); const v = e.target.code.value.trim(); if (v) soutenir(v); };
    view.querySelectorAll('[data-sout]').forEach(b => b.onclick = () => soutenir(b.dataset.sout));
    const ret = q('[data-c=retirer]'); if (ret) ret.onclick = async () => { try { await api('createur/soutenir', { code: '' }); page(view, o); } catch (e) { o.toast && o.toast(e.message); } };
    const cpt = q('[data-c=compte]'); if (cpt) cpt.onclick = () => o.compte && o.compte('inscription');
    const adm = q('[data-c=admin]'); if (adm) adm.onclick = () => o.go ? o.go({ admin: 1 }) : (location.href = '?admin');
    const f = q('[data-c=postuler]');
    if (f) f.onsubmit = async e => {
      e.preventDefault(); const v = Object.fromEntries(new FormData(f)); const b = f.querySelector('button'); b.disabled = true;
      try { await api('createur/postuler', v); sfx('succes'); o.toast && o.toast('Candidature envoyée'); page(view, o); } catch (x) { o.toast && o.toast(x.message); b.disabled = false; }
    };
    const cp = q('[data-c=copier]');
    if (cp) cp.onclick = () => { const i = q('#crlien'); i.select(); try { navigator.clipboard.writeText(i.value); } catch (e) { document.execCommand('copy'); } o.toast && o.toast('Lien copié'); };
    // lien walaxgames.com/?createur=CODE : on remplit et on valide tout seul
    let att = ''; try { att = localStorage.getItem('walax-createur') || ''; } catch (e) { }
    if (att && connecte) soutenir(att); else if (att) q('[data-c=soutenir] input').value = att;
  }

  function formulaire(R, avant) {
    return `<form class="crapply" data-c="postuler">
      ${avant && avant.statut === 'refuse' ? `<p class="crwarn">Ta candidature précédente n'a pas été retenue. Tu peux en envoyer une nouvelle.</p>` : ''}
      <div class="crcond"><span>${ic.check} Au moins ${nb(R.minAbonnes)} abonnés</span><span>${ic.check} Du contenu de jeux vidéo</span><span>${ic.check} Vérifié à la main</span></div>
      <div class="crfg">
        <label>Plateforme<select name="plateforme">${Object.entries(plat).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        <label class="w2">Lien de ta chaîne<input name="chaine" type="url" required maxlength="200" placeholder="https://youtube.com/@tachaine"></label>
        <label>Abonnés<input name="abonnes" type="number" min="0" required placeholder="${nb(R.minAbonnes)}"></label>
        <label>Vues moyennes par vidéo<input name="vues" type="number" min="0" placeholder="5 000"></label>
        <label>Ton code créateur<input name="code" required minlength="3" maxlength="16" pattern="[A-Za-z0-9_]{3,16}" placeholder="MONCODE" spellcheck="false" autocomplete="off"></label>
        <label class="w2">Courriel ou Discord<input name="contact" required maxlength="120" placeholder="toi@exemple.com"></label>
        <label class="w2">Comment veux-tu être payé ?<input name="paiement" maxlength="160" placeholder="PayPal (courriel), Interac…"></label>
      </div>
      <p class="crfine">Tu touches ${Math.round(R.part * 100)} % de ce que Walax Games reçoit (après les frais d'itch.io ou de paiement) sur les achats des joueurs qui ont entré ton code dans les ${R.jours} derniers jours. Les gains sont versés chaque mois.</p>
      <button class="btn pri big">Envoyer ma candidature</button>
    </form>`;
  }

  function tableau(c, R) {
    const s = c.stats || { joueurs: 0, actifs: 0, acheteurs: 0, ventes: [] };
    const tot = k => s.ventes.length ? s.ventes.map(v => argent(v[k], v.devise)).join(' + ') : argent(0, 'USD');
    const lien = location.origin + '/?createur=' + encodeURIComponent(c.code);
    return `<div class="crdash">
      <div class="crdhead"><div class="crav big">${esc(c.code.slice(0, 2))}</div><div><span class="eyebrow">Ton code créateur</span><b class="crcode" translate="no">${esc(c.code)}</b><small>Créateur depuis le ${date(c.decide || c.cree)}</small></div></div>
      <div class="amlink"><input id="crlien" readonly value="${esc(lien)}"><button class="btn pri" data-c="copier">${ic.link} Copier mon lien</button></div>
      <small class="amnote">Mets ce lien dans tes descriptions : tes abonnés soutiennent ton code en un clic.</small>
      <div class="crstats">
        <div><span>Joueurs amenés</span><b>${nb(s.joueurs)}</b><small>${nb(s.actifs)} actif${s.actifs > 1 ? "s" : ""} (${R.jours} j)</small></div>
        <div><span>Acheteurs</span><b>${nb(s.acheteurs)}</b><small>ont acheté avec ton code</small></div>
        <div><span>Gagné ce mois-ci</span><b>${tot('mois')}</b><small>${Math.round(R.part * 100)} % de ce que Walax reçoit</small></div>
        <div class="hl"><span>À recevoir</span><b>${tot('du')}</b><small>total gagné : ${tot('part')}</small></div>
      </div>
    </div>`;
  }

  // ---------- administration (compte Walax) ----------
  async function admin(view, o = {}) {
    document.title = 'Administration | Walax Games';
    view.innerHTML = `<div class="cr wrap"><div class="amhead"><div><span class="eyebrow">Administration</span><h1>Créateurs</h1></div></div><p class="shload">Chargement…</p></div>`;
    let d; try { d = await api('admin/createurs'); } catch (e) { view.innerHTML = `<div class="wrap page"><div class="empty">${e.status === 403 || e.status === 401 ? 'Cette page est réservée à l\'administrateur.' : 'Impossible de charger la page.'}</div></div>`; return; }
    const att = d.liste.filter(c => c.statut === 'attente'), acc = d.liste.filter(c => c.statut === 'accepte'), ref = d.liste.filter(c => c.statut === 'refuse');
    const du = c => (c.stats && c.stats.ventes || []).filter(v => v.du > 0);
    const fiche = (c, actions) => `<div class="adc"><div class="adh"><div class="crav">${esc(c.code.slice(0, 2))}</div><div class="crid"><b translate="no">${esc(c.code)}</b><small>compte <span translate="no">${esc(c.nom)}</span> · ${esc(plat[c.plateforme] || c.plateforme || '')} · le ${date(c.cree)}</small></div></div>
      <dl><dt>Chaîne</dt><dd><a href="${esc(c.chaine)}" target="_blank" rel="noopener">${esc(c.chaine)}</a></dd><dt>Abonnés</dt><dd>${nb(c.abonnes)}</dd><dt>Vues / vidéo</dt><dd>${nb(c.vues)}</dd><dt>Contact</dt><dd>${esc(c.contact)}</dd><dt>Paiement</dt><dd>${esc(c.paiement || '—')}</dd>
      ${c.stats ? `<dt>Joueurs</dt><dd>${nb(c.stats.joueurs)} (${nb(c.stats.actifs)} actifs) · ${nb(c.stats.acheteurs)} acheteurs</dd><dt>Gagné</dt><dd>${c.stats.ventes.map(v => argent(v.part, v.devise) + ' sur ' + argent(v.brut, v.devise) + ' de ventes').join(' + ') || '—'}</dd><dt>À payer</dt><dd class="addu">${du(c).map(v => argent(v.du, v.devise)).join(' + ') || '0'}</dd>` : ''}</dl>
      <div class="amact">${actions}</div></div>`;
    view.innerHTML = `<div class="cr wrap">
      <div class="amhead"><div><span class="eyebrow">Administration</span><h1>Créateurs</h1></div><button class="btn ghost sm" data-c="retour">Page Créateurs</button></div>
      <p class="crfine">Part du créateur : ${Math.round(d.regles.part * 100)} % de ce que tu reçois (prix itch.io moins ${Math.round(d.regles.itchPart * 100)} % pour itch.io ; Stripe moins ses frais), pendant ${d.regles.jours} jours après que le joueur a entré le code. Tu paies toi-même le créateur, puis tu cliques « Marquer payé ».</p>
      <h2 class="crh">En attente (${att.length})</h2>${att.length ? `<div class="adg">${att.map(c => fiche(c, `<button class="btn pri" data-a="accepter" data-k="${esc(c.code)}">Accepter</button><button class="btn ghost" data-a="refuser" data-k="${esc(c.code)}">Refuser</button>`)).join('')}</div>` : '<p class="crfine">Aucune candidature en attente.</p>'}
      <h2 class="crh">Créateurs acceptés (${acc.length})</h2>${acc.length ? `<div class="adg">${acc.map(c => fiche(c, `${du(c).length ? `<button class="btn pri" data-a="payer" data-k="${esc(c.code)}">Marquer payé</button>` : ''}<button class="btn ghost" data-a="refuser" data-k="${esc(c.code)}">Retirer</button>`)).join('')}</div>` : '<p class="crfine">Aucun créateur pour l\'instant.</p>'}
      ${ref.length ? `<h2 class="crh">Refusés (${ref.length})</h2><div class="adg">${ref.map(c => fiche(c, `<button class="btn ghost" data-a="accepter" data-k="${esc(c.code)}">Accepter quand même</button>`)).join('')}</div>` : ''}
    </div>`;
    view.querySelector('[data-c=retour]').onclick = () => o.go ? o.go({ createurs: 1 }) : (location.href = '?createurs');
    view.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
      const a = b.dataset.a, k = b.dataset.k;
      if (a === 'payer' && !confirmer(b, 'Confirmer : payé')) return;
      if (a === 'refuser' && !confirmer(b, 'Confirmer')) return;
      b.disabled = true;
      try { await api('admin/createur', { code: k, action: a }); o.toast && o.toast(a === 'accepter' ? k + ' accepté' : a === 'payer' ? 'Paiement noté pour ' + k : k + ' refusé'); admin(view, o); }
      catch (e) { o.toast && o.toast(e.message); b.disabled = false; }
    });
  }
  // double clic de confirmation (pas de fenêtre du navigateur)
  function confirmer(b, txt) { if (b.dataset.ok) return true; b.dataset.ok = 1; b.dataset.av = b.textContent; b.textContent = txt; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = b.dataset.av; } }, 3500); return false; }

  window.WalaxCrea = { page, admin };
})();
