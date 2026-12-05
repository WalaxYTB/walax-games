/* Walax Games — récompense du jour, défis de la semaine et classements.
   Tout est calculé par le serveur (src/bank.js : recompenses(), majScores()) ; ici on affiche seulement.
   Jamais d'éclats : jetons du site, XP et objets exclusifs. */
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const LOC = () => (window.WalaxI18n && WalaxI18n.loc) || 'fr-CA';
  const nb = n => Number(n || 0).toLocaleString(LOC());
  const sess = () => { try { return JSON.parse(localStorage.getItem('valhook_compte') || 'null') || {}; } catch (e) { return {}; } };
  const WP = () => window.WalaxProfil;
  const sfx = n => { try { window.WalaxSfx && WalaxSfx.play(n); } catch (e) { } };
  const svg = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
  const IC = {
    gift: svg('<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5.5 12.5v8h13v-8M12 8.5v12M12 8.5C10.5 4.5 6.8 4.8 7.2 7.2c.3 1.3 2.6 1.3 4.8 1.3 2.2 0 4.5 0 4.8-1.3.4-2.4-3.3-2.7-4.8 1.3"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    trophy: svg('<path d="M8 4.5h8v5a4 4 0 01-8 0zM8 6.5H4.5c0 3 1.5 4.6 3.7 4.9M16 6.5h3.5c0 3-1.5 4.6-3.7 4.9M12 13.5v3.5M8.5 20h7M9.5 17h5"/>'),
    flame: svg('<path d="M12 21c3.9 0 6.5-2.6 6.5-6.2 0-4-3.3-6.4-4.4-10.3-2.6 1.8-3.4 4.3-3.2 6.3-1.3-.6-2.1-1.9-2.3-3.3C6.4 9.2 5.5 11.3 5.5 14.8 5.5 18.4 8.1 21 12 21z"/>'),
    clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    skull: svg('<path d="M12 3.5c-4.4 0-7.5 3-7.5 7 0 2.4 1.1 4 2.5 5v3h10v-3c1.4-1 2.5-2.6 2.5-5 0-4-3.1-7-7.5-7z"/><circle cx="9" cy="11" r="1.6"/><circle cx="15" cy="11" r="1.6"/><path d="M10.5 18.5v-2M13.5 18.5v-2"/>'),
    target: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>'),
    crown: svg('<path d="M4 8l4 4 4-6 4 6 4-4-1.5 10h-13z"/>'),
    swords: svg('<path d="M4 4l9 9M4 4v4M4 4h4M20 4l-9 9M20 4v4M20 4h-4M7.5 16.5l-3 3M16.5 16.5l3 3M9 15l-3-3M15 15l3-3"/>'),
    star: svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
    medal: svg('<circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 9.8L6 3.5h4l2 4 2-4h4l-2.5 6.3"/>'),
    coin: svg('<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.5-.8-1.6-1.3-2.8-1.3-1.6 0-2.8.8-2.8 2 0 2.8 5.8 1.4 5.8 4.2 0 1.2-1.2 2-2.9 2-1.3 0-2.4-.5-2.9-1.4M12 6v1.9M12 16.1V18"/>'),
  };
  // textes des défis (le serveur envoie l'identifiant et le but)
  const DEF = {
    temps: { ic: 'clock', t: b => `Joue ${Math.round(b / 60)} minutes à des jeux Walax` },
    kills: { ic: 'skull', t: b => `Élimine ${nb(b)} zombies` },
    heads: { ic: 'target', t: b => `Fais ${nb(b)} tirs à la tête en Zombies` },
    bosses: { ic: 'crown', t: b => `Bats ${b} boss en Zombies` },
    round: { ic: 'flame', t: b => `Bats ton record de manche en Zombies (manche ${b} minimum)` },
    pvpk: { ic: 'swords', t: b => `Fais ${nb(b)} éliminations en multijoueur` },
    pvpw: { ic: 'trophy', t: b => `Gagne ${b} parties en multijoueur` },
    rank: { ic: 'medal', t: b => `Gagne ${b} parties classées` },
    brw: { ic: 'crown', t: () => 'Gagne une partie de Battle Royale' },
  };
  let O = {};   // fonctions du portail : modal, closeModal, toast, go

  const R = () => (WP() && WP().extra() || {}).recomp;
  const jourQc = () => Math.floor((Date.now() - 5 * 3600e3) / 864e5);
  function majBouton() {
    const b = document.getElementById('recbtn'); if (!b) return;
    const r = R(), on = !!sess().jeton; b.hidden = !on; if (!on) return;
    b.innerHTML = IC.gift + (r && r.quot && r.quot.dispo ? '<i class="recdot"></i>' : '');
  }
  // notifications des défis réussis / bonus, et ouverture automatique une fois par jour
  let vus = new Set();
  function apresSync() {
    majBouton(); const r = R(); if (!r) return;
    for (const g of r.gains || []) { const k = JSON.stringify(g); if (vus.has(k)) continue; vus.add(k);
      if (g.type === 'defi') { sfx('succes'); O.toast && O.toast(`Défi réussi : +${nb(g.j)} jetons, +${nb(g.xp)} XP`); }
      if (g.type === 'bonus') { sfx('succes'); O.toast && O.toast(`Les 3 défis de la semaine sont faits : +${nb(g.j)} jetons`); } }
    let deja = ''; try { deja = localStorage.getItem('walax-quot-vu') || ''; } catch (e) { }
    if (r.quot && r.quot.dispo && deja !== String(jourQc()) && !document.body.classList.contains('playing')) {
      try { localStorage.setItem('walax-quot-vu', String(jourQc())); } catch (e) { }
      setTimeout(() => { const m = document.getElementById('modal'); if (m && m.hidden && !document.body.classList.contains('playing')) ouvrir(); }, 1500);
    }
  }

  function ouvrir() {
    const r = R(); if (!O.modal) return;
    if (!sess().jeton) { O.compte && O.compte('inscription'); return; }
    if (!r) { O.modal(`<div class="mhead"><h2>Récompenses</h2><p>Chargement…</p></div>`); WP() && WP().sync({ silencieux: true }).then(() => R() && ouvrir()); return; }
    const q = r.quot, cyc = q.dispo ? q.serie % 7 : (q.serie - 1) % 7;   // case du jour dans le cycle de 7
    const jours = q.table.map((n, i) => { const fait = q.dispo ? i < cyc : i <= cyc, cur = q.dispo && i === cyc;
      return `<div class="rqd ${fait ? 'ok' : ''} ${cur ? 'cur' : ''} ${i === 6 ? 'big' : ''}"><small>Jour ${i + 1}</small>${fait ? IC.check : IC.coin}<b>${nb(n)}</b></div>`; }).join('');
    const fin = Math.max(0, Math.ceil((r.fin - Date.now()) / 864e5));
    const defis = r.defis.map(d => { const D = DEF[d.id] || { ic: 'star', t: () => d.id }, pc = Math.round(100 * d.prog / d.but);
      return `<div class="rdf ${d.fait ? 'ok' : ''}"><span class="rdic">${d.fait ? IC.check : IC[D.ic]}</span><div class="rdt"><b>${esc(D.t(d.but))}</b><div class="rdbar"><i style="width:${pc}%"></i></div><small>${d.fait ? 'Réussi' : d.id === 'temps' ? `${Math.floor(d.prog / 60)} / ${Math.round(d.but / 60)} min` : d.id === 'round' ? 'Pas encore de nouveau record' : `${nb(d.prog)} / ${nb(d.but)}`}</small></div><span class="rdg">+${nb(d.j)} jetons<small>+${nb(d.xp)} XP</small></span></div>`; }).join('');
    O.modal(`<div class="rec">
      <div class="rech"><span class="eyebrow">Récompenses</span><h2>Récompense du jour</h2>
        <div class="rqser">${IC.flame}<b>${q.serie ? `Série de ${q.serie} jour${q.serie > 1 ? 's' : ''}` : 'Commence ta série aujourd\'hui'}</b>${q.max > q.serie ? `<small>Record : ${q.max} jours</small>` : ''}</div>
        <p>Reviens chaque jour pour garder ta série. 7, 30 et 100 jours de suite débloquent des cadres et des titres exclusifs.</p></div>
      <div class="rqg">${jours}</div>
      <button class="btn pri big rqbtn" data-q ${q.dispo ? '' : 'disabled'}>${q.dispo ? `Récupérer ${nb(q.table[cyc])} jetons` : 'Reviens demain'}</button>
      <div class="rech2"><h3>Défis de la semaine</h3><small>${IC.clock} Nouveaux défis dans ${fin} jour${fin > 1 ? 's' : ''}</small></div>
      ${r.vx ? '' : `<p class="rnote">Joue à VOXIDE en étant connecté à ton compte Walax pour faire avancer les défis.</p>`}
      <div class="rdl">${defis}</div>
      <div class="rbonus ${r.bonusFait ? 'ok' : ''}">${r.bonusFait ? IC.check : IC.gift}<span>${r.bonusFait ? 'Bonus de la semaine récupéré' : 'Fais les 3 défis'} : +${nb(r.bonus)} jetons</span></div>
      <button class="btn ghost rqcl" data-cl>${IC.trophy} Voir les classements</button>
    </div>`);
    const mb = document.getElementById('mbox');
    const bq = mb.querySelector('[data-q]');
    if (bq && q.dispo) bq.onclick = async () => {
      bq.disabled = true;
      try { await WP().sync({ quotidien: 1, silencieux: true }); const g = (R().gains || []).find(x => x.type === 'quot'); sfx('achat'); O.toast && O.toast(g ? `+${nb(g.j)} jetons · série de ${g.serie} jour${g.serie > 1 ? 's' : ''}` : 'Récompense récupérée'); ouvrir(); majBouton(); }
      catch (e) { O.toast && O.toast(e.message || 'Erreur'); bq.disabled = false; }
    };
    mb.querySelector('[data-cl]').onclick = () => { O.closeModal && O.closeModal(); O.go && O.go({ classements: 1 }); };
  }

  // ---------- classements ----------
  const CL = [
    { k: 'round', t: 'Meilleure manche', s: 'Zombies', ic: 'flame' },
    { k: 'kills', t: 'Zombies éliminés', s: 'Zombies', ic: 'skull' },
    { k: 'pvpw', t: 'Victoires', s: 'Multijoueur', ic: 'trophy' },
    { k: 'rank', t: 'Victoires classées', s: 'Multijoueur', ic: 'medal' },
    { k: 'brw', t: 'Victoires', s: 'Battle Royale', ic: 'crown' },
    { k: 'xp', t: 'Niveau Walax', s: 'Tous les jeux', ic: 'star' },
  ];
  const niveau = xp => Math.min(100, Math.floor(Math.sqrt(xp / 50)) + 1);
  const val = (k, v) => k === 'xp' ? `Niveau ${niveau(v)}<small>${nb(v)} XP</small>` : k === 'round' ? `Manche ${nb(v)}` : nb(v);
  async function classements(view, o = {}) {
    const p = new URLSearchParams(location.search), k = CL.some(c => c.k === p.get('k')) ? p.get('k') : 'round', amis = p.get('amis') === '1';
    document.title = 'Classements | Walax Games';
    const tabs = CL.map(c => `<button class="clt ${c.k === k ? 'on' : ''}" data-k="${c.k}">${IC[c.ic]}<span><b>${c.t}</b><small>${c.s}</small></span></button>`).join('');
    view.innerHTML = `<div class="cl wrap"><div class="amhead"><div><span class="eyebrow">VOXIDE et Walax Games</span><h1>Classements</h1></div>
      <div class="clseg"><button class="${amis ? '' : 'on'}" data-a="0">Tous les joueurs</button><button class="${amis ? 'on' : ''}" data-a="1">Mes amis</button></div></div>
      <div class="cltabs">${tabs}</div><div id="cll"><p class="shload">Chargement…</p></div></div>`;
    const nav = (nk, na) => { const u = '?classements' + (nk !== 'round' ? '&k=' + nk : '') + (na ? '&amis=1' : ''); history.replaceState(null, '', u); classements(view, o); };
    view.querySelectorAll('[data-k]').forEach(b => b.onclick = () => nav(b.dataset.k, amis));
    view.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { if (b.dataset.a === '1' && !sess().jeton) { o.compte && o.compte('inscription'); return; } nav(k, b.dataset.a === '1'); });
    let d; try { const s = sess(), hd = s.jeton ? { Authorization: 'Bearer ' + s.jeton } : {}; const r = await fetch('/api/classement?k=' + k + (amis ? '&amis=1' : ''), { headers: hd }); d = await r.json(); if (!r.ok) throw 0; }
    catch (e) { view.querySelector('#cll').innerHTML = `<div class="empty">Impossible de charger le classement. Réessaie dans un instant.</div>`; return; }
    const moi = sess().nom, L = d.liste || [];
    const av = id => { try { return WP() ? WP().avatar(id || 'recrue') : ''; } catch (e) { return ''; } };
    const ligne = (r, i) => `<a class="clr ${i < 3 ? 'p' + (i + 1) : ''} ${r.nom === moi ? 'moi' : ''}" href="?joueur=${encodeURIComponent(r.nom)}" data-j="${esc(r.nom)}"><span class="clp">${i < 3 ? IC.medal : ''}<b>${i + 1}</b></span><span class="pfav sm2">${av(r.avatar)}</span><b class="cln" translate="no">${esc(r.nom)}</b><span class="clv">${val(k, r.val)}</span></a>`;
    view.querySelector('#cll').innerHTML = L.length ? `<div class="cllist">${L.map(ligne).join('')}</div>
      ${d.rang && !L.slice(0, 100).some(r => r.nom === moi) ? `<div class="clme"><span>Ta position</span><b>#${nb(d.rang.pos)}</b><span class="clv">${val(k, d.rang.val)}</span></div>` : ''}
      <p class="crfine">${nb(d.total)} joueurs classés. Les scores VOXIDE viennent de ta sauvegarde en ligne : joue connecté à ton compte Walax (sur le site, itch.io ou le .exe) pour apparaître ici.</p>`
      : `<div class="pfinv">${IC.trophy}<div><b>${amis ? 'Aucun ami classé pour l\'instant' : 'Personne n\'est encore classé'}</b><span>Joue à VOXIDE en étant connecté à ton compte Walax pour apparaître ici.</span></div></div>`;
    view.querySelectorAll('[data-j]').forEach(a => a.onclick = e => { e.preventDefault(); o.go && o.go({ joueur: a.dataset.j }); });
  }

  function init(o) {
    O = o || {};
    const b = document.getElementById('recbtn'); if (b) b.onclick = ouvrir;
    if (WP()) WP().ecouter(apresSync);
    window.addEventListener('storage', e => { if (e.key === 'valhook_compte') majBouton(); });
    majBouton();
  }
  window.WalaxRecomp = { init, ouvrir, classements, majBouton };
})();
