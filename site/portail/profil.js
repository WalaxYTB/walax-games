/* Walax Games — profil joueur : avatar, cadre, bannière, titre, niveau (XP gagnée en jouant), succès par jeu.
   Données d'un profil : { cosm: {avatar, cadre, fond, titre}, mes: {jeu: secondes mesurées}, abs: {jeu: secondes lues dans la sauvegarde}, succes: {id: date} }
   - Les jeux (walax-achats.js) ajoutent leur temps de jeu dans localStorage 'walax-temps-att' : aucune requête pendant la partie.
   - Le portail envoie tout en UNE requête (/api/profil) à son ouverture, à la place de /api/moi.
   - Sans compte, le profil reste dans ce navigateur ('walax-profil') et rejoint le compte à la connexion. */
(() => {
  const LOCALE = (window.WalaxI18n && WalaxI18n.loc) || 'fr-CA';
  const KEY = 'valhook_compte', LOC = 'walax-profil', CACHE = 'walax-profil-cache', ATT = 'walax-temps-att', SATT = 'walax-succes-att';
  const API = '/api/';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const sess = () => rd(KEY, {}) || {};
  const vide = () => ({ cosm: {}, mes: {}, abs: {}, succes: {}, boutique: {} });
  const norm = d => { d = d && typeof d === 'object' ? d : {}; for (const k of ['cosm', 'mes', 'abs', 'succes', 'boutique']) if (!d[k] || typeof d[k] !== 'object') d[k] = {}; return d; };
  const PARR = { filleul: 250, parrain: 300 };

  const CAT = window.WalaxCatalogue, SUCCES = CAT.SUCCES, SX = CAT.SX, TIER = CAT.TIER, RAR = CAT.RAR;
  // ---------- avatars : pixel art dessiné dans un petit canvas, gardé en image (rapide même pour des centaines) ----------
  const imgCache = {};
  function avatarURL(id) {
    if (imgCache[id]) return imgCache[id];
    const a = CAT.sprite(id), cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 32); g.addColorStop(0, a.bg[0]); g.addColorStop(1, a.bg[1]); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 26, 32, 6);
    a.px.forEach((row, y) => { for (let i = 0; i < 12; i++) { const ch = row[i]; if (ch === '.') continue; x.fillStyle = a.pal[ch] || '#f0f'; x.fillRect((i + 2) * 2, (y + 3) * 2, 2, 2); } });
    return (imgCache[id] = cv.toDataURL());
  }
  function avatar(id, cls = '') { const a = CAT.sprite(id); return `<img class="pxav ${a.holo ? 'holo' : ''} ${cls}" src="${avatarURL(id)}" alt="" draggable="false">`; }
  const sfx = n => window.WalaxSfx && WalaxSfx.play(n);
  const NOMS = { walax: 'Walax Games', voxide: 'VOXIDE', valhook: 'VALHOOK', concierge: 'Le Concierge', yeet: 'Yeet Express', signal13: 'SIGNAL 13' };
  const IC = {
    user: '<circle cx="12" cy="9" r="3.6"/><path d="M5.5 19c1-3.6 3.5-5.2 6.5-5.2s5.5 1.6 6.5 5.2"/>',
    star: '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
    time: '<circle cx="12" cy="12" r="7.5"/><path d="M12 7.5V12l3 2"/>',
    grid: '<rect x="5" y="5" width="6" height="6" rx="1.2"/><rect x="13" y="5" width="6" height="6" rx="1.2"/><rect x="5" y="13" width="6" height="6" rx="1.2"/><rect x="13" y="13" width="6" height="6" rx="1.2"/>',
    heart: '<path d="M12 19s-7-4.3-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 1.8c0 4.9-7 9.2-7 9.2z"/>',
    skull: '<path d="M6 11a6 6 0 0 1 12 0v3l-1.5 1v3h-9v-3L6 14z"/><circle cx="9.5" cy="11.5" r="1.4"/><circle cx="14.5" cy="11.5" r="1.4"/><path d="M10.5 18v-2M13.5 18v-2"/>',
    shield: '<path d="M12 4l6.5 2.5v5c0 4-2.8 6.8-6.5 8.5-3.7-1.7-6.5-4.5-6.5-8.5v-5z"/><path d="M9 12l2 2 4-4"/>',
    horns: '<path d="M5 5c0 4 2 6 4 6M19 5c0 4-2 6-4 6"/><path d="M7 13a5 5 0 0 0 10 0v-1H7z"/><path d="M10 14h.01M14 14h.01"/>',
    target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/>',
    trophy: '<path d="M8 4.5h8v4a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.8 3.4M16 6h2.5a2.5 2.5 0 0 1-2.8 3.4M12 12.5v3M9 19.5h6M10 15.5h4v4h-4z"/>',
    bolt: '<path d="M13 3.5L6 13h5l-1 7.5 7-9.5h-5z"/>',
    rank: '<path d="M6 19V13M12 19V8M18 19v-9"/><path d="M4 19h16"/>',
    crown: '<path d="M4.5 17.5l-1-9 5 4 3.5-6 3.5 6 5-4-1 9z"/><path d="M5 20h14"/>',
    eye: '<path d="M3 12s3.2-5.5 9-5.5 9 5.5 9 5.5-3.2 5.5-9 5.5S3 12 3 12z"/><circle cx="12" cy="12" r="2.6"/>',
    lock: '<rect x="6" y="11" width="12" height="8.5" rx="2"/><path d="M9 11V8.5a3 3 0 0 1 6 0V11"/>',
  };
  // médaille hexagonale de la couleur du rang
  function medaille(s, ok, cls = '') {
    const c = ok ? TIER[s.t][1] : '#3a3f52';
    return `<svg class="med ${ok ? 'ok' : 'off'} ${cls}" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3l18 10.5v21L24 45 6 34.5v-21z" fill="${ok ? c : '#1c2030'}" opacity="${ok ? .22 : 1}"/><path d="M24 3l18 10.5v21L24 45 6 34.5v-21z" fill="none" stroke="${c}" stroke-width="2.5"/><path d="M24 9.5l12.5 7.2v14.6L24 38.5l-12.5-7.2V16.7z" fill="${ok ? c : '#262b3d'}" opacity="${ok ? .9 : 1}"/><g transform="translate(12 12)" fill="none" stroke="${ok ? '#14151f' : '#5a6078'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[ok ? s.ic : 'lock'] || IC.star}</g></svg>`;
  }

  // ---------- objets (catalogue partagé avec le serveur) ----------
  const LIST = CAT.LISTES, THEMES = LIST.theme;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
  function appliquer(id) {
    const t = THEMES.find(x => x.id === id) || THEMES[0], r = document.documentElement.style;
    const [a1, a2, a3, a4] = t.c;
    r.setProperty('--a1', a1); r.setProperty('--a2', a2); r.setProperty('--a3', a3); r.setProperty('--a4', a4);
    r.setProperty('--a1rgb', rgb(a1)); r.setProperty('--a2rgb', rgb(a2)); r.setProperty('--a4rgb', rgb(a4));
    for (const [i, k] of ['--bg', '--bg2', '--s1', '--s2'].entries()) t.bg ? r.setProperty(k, t.bg[i]) : r.removeProperty(k);
    document.documentElement.dataset.theme = t.id;
    if (window.WalaxFx) { if (t.fx) WalaxFx.set(t.fx, t.c); else WalaxFx.stop(); }
  }
  // jetons Walax : 1 par minute de jeu + 25 par succès, moins les achats (même calcul que le serveur)
  const jetons = st => Math.max(0, Math.floor(st.temps / 60) + 25 * st.nb + (st.data.bonus || 0) + ((st.data.recomp && st.data.recomp.j) | 0) + PARR.parrain * (st.data.parr || 0) - Object.values(st.data.boutique || {}).reduce((a, b) => a + (Number(b) || 0), 0));
  const COIN = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ffc83a" stroke="#a8700f" stroke-width="1.5"/><circle cx="12" cy="12" r="7" fill="none" stroke="#fff2b8" stroke-width="1.2" opacity=".8"/><path d="M7.5 9l1.6 6 2-4.5 1.8 4.5L14.6 9" fill="none" stroke="#8a5a08" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" transform="translate(.9 0)"/></svg>';
  const DEF = { avatar: 'recrue', cadre: 'aucun', fond: 'nuit', titre: 'nouveau', theme: 'walax' };
  const item = (k, id) => CAT.get(k, id);
  const achete = (it, st) => !!(st.data.boutique[it.k + ':' + it.id] || (it.k === 'theme' && st.data.boutique[it.id]));
  const debloque = (it, st) => !it.r || achete(it, st) || (it.r.niv ? st.niv >= it.r.niv : it.r.succes ? !!st.data.succes[it.r.succes] : it.r.parrain ? (st.data.parr || 0) >= it.r.parrain : it.r.filleul ? !!st.data.filleul : it.r.serie ? ((st.data.quot && st.data.quot.max) | 0) >= it.r.serie : false);
  const condTxt = it => !it.r ? 'Offert' : it.r.niv ? 'Niveau ' + it.r.niv : it.r.prix ? nb(it.r.prix) + ' jetons' : it.r.premium ? 'Premium' : it.r.parrain ? `Parraine ${it.r.parrain} ami${it.r.parrain > 1 ? 's' : ''}` : it.r.filleul ? 'Inscription avec un lien d\'invitation' : it.r.serie ? `Série de ${it.r.serie} jours` : 'Succès : ' + (SX[it.r.succes] || {}).nom;
  const choix = (k, st) => { const it = item(k, st.data.cosm[k]); return it && debloque(it, st) ? it.id : DEF[k]; };

  // ---------- niveau ----------
  const XPN = L => 50 * (L - 1) * (L - 1);              // XP totale pour atteindre le niveau L
  function etat(data) {
    data = norm(data); const tj = {}; let temps = 0;
    for (const j of new Set([...Object.keys(data.mes), ...Object.keys(data.abs)])) { tj[j] = Math.max(data.mes[j] || 0, data.abs[j] || 0); temps += tj[j]; }
    let xs = 0, nb = 0; for (const id in data.succes) if (SX[id]) { xs += TIER[SX[id].t][2]; nb++; }
    const xp = Math.floor(temps / 60) + xs + ((data.recomp && data.recomp.xp) | 0); let niv = Math.min(100, Math.floor(Math.sqrt(xp / 50)) + 1);
    return { data, tj, temps, xp, niv, nb, bas: XPN(niv), haut: XPN(niv + 1) };
  }

  // ---------- statistiques de VOXIDE (sauvegarde du jeu, même site) ----------
  function voxide() {
    let s = null; try { const r = localStorage.getItem('bastionz_save_v1'); s = r && JSON.parse(r); } catch (e) { }
    const st = s && s.stats || {}, pm = s && s.prog && s.prog.m || {};
    return { ok: !!s, kills: st.kills | 0, heads: st.heads | 0, bestRound: st.bestRound | 0, bosses: st.bosses | 0, secrets: st.secrets | 0, pvpKills: st.pvpKills | 0, pvpWins: st.pvpWins | 0,
      pvpBestStreak: st.pvpBestStreak | 0, rankedWins: st.rankedWins | 0, brWins: st.brWins | 0, niv: (pm.prestige | 0) > 0 || (pm.legend | 0) > 0 ? 99 : pm.level | 0,
      temps: (st.zTime | 0) + (st.pvpTime | 0) + (st.brTime | 0) };
  }
  function contexte(st, extra) {
    const vx = voxide(); return Object.assign({ vx, temps: st.temps, nbJeux: Object.values(st.tj).filter(v => v >= 300).length, compte: !!sess().jeton, look: !!st.data.cosm.avatar && st.data.cosm.avatar !== 'recrue' }, extra || {});
  }
  // succès atteints mais pas encore enregistrés
  function nouveaux(st, ctx) { return SUCCES.filter(s => !st.data.succes[s.id] && s.v(ctx) >= s.but).map(s => s.id); }

  // ---------- synchronisation (une requête à l'ouverture du portail) ----------
  const P = { st: etat(rd(CACHE, {}).data || rd(LOC, vide())), extra: {}, pret: false, ecoute: [] };
  appliquer(choix('theme', P.st));
  const notifier = () => { appliquer(choix('theme', P.st)); P.ecoute.forEach(f => { try { f(P.st); } catch (e) { } }); };
  async function api(path, body) {
    const s = sess(), hd = { 'Content-Type': 'application/json' }; if (s.jeton) hd.Authorization = 'Bearer ' + s.jeton;
    const r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: hd, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(d.erreur || 'Erreur ' + r.status); e.status = r.status; throw e; } return d;
  }
  let enCours = null;
  function sync(opts = {}) { if (enCours) return opts.quotidien ? enCours.then(() => sync(opts), () => sync(opts)) : enCours; enCours = faireSync(opts).finally(() => { enCours = null; }); return enCours; }
  async function faireSync(opts) {
    const s = sess(), avant = P.st, att = rd(ATT, {}), satt = rd(SATT, []), vx = voxide();
    const abs = vx.ok && vx.temps ? { voxide: vx.temps } : {};
    let data;
    if (s.jeton) {
      const loc = norm(rd(LOC, vide())), cache = rd(CACHE, {});
      const base = norm(cache.nom === s.nom ? cache.data : null);
      // le profil local (joué sans compte) rejoint le compte une seule fois
      const temps = Object.assign({}, att); for (const j in loc.mes) temps[j] = (temps[j] || 0) + loc.mes[j];
      const succesLoc = Object.keys(loc.succes).concat(satt.filter(id => SX[id]));
      const pre = etat(Object.assign({}, base, { mes: Object.assign({}, base.mes), abs: Object.assign({}, base.abs, abs) }));
      const neuf = nouveaux(pre, contexte(pre, P.extra)).concat(succesLoc);
      const cosm = Object.keys(base.cosm).length ? opts.cosm : Object.assign({}, loc.cosm, opts.cosm || {});
      let vxcode; try { const sv = JSON.parse(localStorage.getItem('bastionz_save_v1') || 'null'); vxcode = sv && sv.social && sv.social.code; } catch (e) { }
      let d; try { d = await api('profil', { temps, abs, succes: [...new Set(neuf)], cosm: cosm && Object.keys(cosm).length ? cosm : undefined, acheter: opts.acheter, vxcode, quotidien: opts.quotidien ? 1 : undefined }); }
      catch (e) { if (opts.acheter && e.status !== 401) { P.pret = true; throw e; } if (e.status === 401) { try { localStorage.removeItem(KEY); } catch (_) { } window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: null })); } P.pret = true; notifier(); return P.st; }
      try { localStorage.removeItem(ATT); localStorage.removeItem(SATT); localStorage.removeItem(LOC); } catch (e) { }
      P.extra = { achats: d.achats, cree: d.cree, demandes: d.demandes || 0, carriere: d.carriere, recomp: d.recomp, admin: d.admin }; data = norm(d.data);
      wr('walax-amis-vx', d.amisVx || []);
      // un succès débloqué par cette réponse (ex. achat) : on le renvoie la prochaine fois, il s'affiche déjà
      const st2 = etat(data); for (const id of nouveaux(st2, contexte(st2, P.extra))) data.succes[id] = Date.now();
      wr(CACHE, { nom: s.nom, data, extra: P.extra });
    } else {
      data = norm(rd(LOC, vide()));
      for (const j in att) data.mes[j] = (data.mes[j] || 0) + att[j];
      for (const j in abs) data.abs[j] = Math.max(data.abs[j] || 0, abs[j]);
      for (const id of satt) if (SX[id] && !data.succes[id]) data.succes[id] = Date.now();
      if (opts.cosm) Object.assign(data.cosm, opts.cosm);
      let st = etat(data); for (const id of nouveaux(st, contexte(st))) data.succes[id] = Date.now();
      wr(LOC, data); try { localStorage.removeItem(ATT); localStorage.removeItem(SATT); } catch (e) { }
    }
    P.st = etat(data); P.pret = true;
    if (!opts.silencieux && avant.data) annoncer(avant, P.st);
    notifier(); return P.st;
  }
  // petite notification pour chaque succès et niveau gagnés depuis la dernière visite
  function annoncer(a, b) {
    const tous = Object.keys(b.data.succes).filter(id => !a.data.succes[id] && SX[id]), neufs = tous.slice(0, tous.length > 4 ? 3 : 4);
    const lots = neufs.map(id => ({ med: medaille(SX[id], true), k: 'Succès débloqué', t: SX[id].nom, x: '+' + TIER[SX[id].t][2] + ' XP' }));
    if (tous.length > neufs.length) lots.push({ med: `<span class="pfn-lv">+${tous.length - neufs.length}</span>`, k: 'Et encore', t: (tous.length - neufs.length) + ' autres succès', x: 'Va voir ton profil' });
    if (b.niv > a.niv && a.xp > 0) lots.push({ med: `<span class="pfn-lv">${b.niv}</span>`, k: 'Niveau supérieur', t: 'Niveau ' + b.niv, x: debloquesAuNiveau(a.niv, b.niv) });
    let box = document.getElementById('pf-notes'); if (!box) { box = document.createElement('div'); box.id = 'pf-notes'; document.body.appendChild(box); }
    lots.forEach((l, i) => setTimeout(() => {
      if (window.WalaxSfx) WalaxSfx.play(l.k === 'Niveau supérieur' ? 'niveau' : 'succes');
      const n = document.createElement('div'); n.className = 'pfn'; n.innerHTML = `${l.med}<div><small>${esc(l.k)}</small><b>${esc(l.t)}</b>${l.x ? `<span>${esc(l.x)}</span>` : ''}</div>`;
      box.appendChild(n); requestAnimationFrame(() => n.classList.add('on')); setTimeout(() => { n.classList.remove('on'); setTimeout(() => n.remove(), 500); }, 5200);
    }, 600 + i * 900));
  }
  function debloquesAuNiveau(a, b) {
    let n = 0; for (const k in LIST) for (const it of LIST[k]) if (it.r && it.r.niv > a && it.r.niv <= b) n++;
    return n ? n + (n > 1 ? ' nouveaux objets dans ton casier' : ' nouvel objet dans ton casier') : '';
  }

  // ---------- rendu ----------
  // cadre : classes faites à la main (fr-or…) ou générées (couleurs + style)
  function frAttr(id) { const it = item('cadre', id) || item('cadre', 'aucun'); return it.f ? { c: `fr-gen fs-${it.s}`, st: `--f1:${it.f[0]};--f2:${it.f[1]}` } : { c: 'fr-' + it.id, st: '' }; }
  function cadre(st, cls = '', av, fr) {
    const a = av || choix('avatar', st), f = frAttr(fr || choix('cadre', st));
    return `<span class="pfav ${f.c} ${cls}" style="${f.st}">${avatar(a)}<b class="pflvb">${st.niv}</b></span>`;
  }
  function cadreSeul(fr, av, cls = '') { const f = frAttr(fr); return `<span class="pfav ${f.c} ${cls}" style="${f.st}">${avatar(av)}</span>`; }
  // bannière : classe + style
  function fd(id) { const it = item('fond', id) || item('fond', 'nuit'); return it.f ? { c: `fd-gen fds-${it.s}`, st: `--b1:${it.f[0]};--b2:${it.f[1]}` } : { c: 'fd-' + it.id, st: it.img ? `--fimg:url('/${it.img}')` : '' }; }
  const fondStyle = id => fd(id).st;
  const duree = s => { s = Math.round(s); const hh = Math.floor(s / 3600), mm = Math.floor(s % 3600 / 60); return hh ? `${hh} h ${String(mm).padStart(2, '0')}` : `${mm} min`; };
  const nb = n => Number(n || 0).toLocaleString(LOCALE);
  const pct = (v, b) => Math.max(0, Math.min(100, Math.round(v / b * 100)));
  const prog = (s, ctx) => { const v = s.v(ctx) || 0; return s.duree ? `${duree(Math.min(v, s.but))} / ${duree(s.but)}` : `${nb(Math.min(v, s.but))} / ${nb(s.but)}`; };

  // mini avatar pour l'en-tête du site
  function mini(nom) {
    const st = P.st; return `${cadre(st, 'sm')}<span class="nm">${esc(nom || 'Mon profil')}</span>`;
  }

  // page de profil : soi-même (nom vide) ou un autre joueur
  async function page(view, o) {
    const moi = !o.nom || (sess().nom || '').toLowerCase() === String(o.nom).toLowerCase();
    let st, nom, cree, ctx;
    if (moi) {
      view.innerHTML = `<div class="pf pfload"><div class="pfh fd-nuit"></div></div>`;
      st = await sync(); nom = sess().nom; cree = P.extra.cree; ctx = contexte(st, P.extra);
    } else {
      view.innerHTML = `<div class="pf pfload"><div class="pfh fd-nuit"></div></div>`;
      let rel = '', car = null, vu = 0;
      try { const d = await api('joueur?nom=' + encodeURIComponent(o.nom)); st = etat(d.data); nom = d.nom; cree = d.cree; rel = d.relation; car = d.carriere; vu = d.vu; o.rel = rel; o.car = car; o.vu = vu; }
      catch (e) { view.innerHTML = `<div class="wrap page"><div class="empty">${e.status === 404 ? 'Ce joueur n\'existe pas.' : 'Impossible de charger ce profil.'}</div></div>`; return; }
    }
    document.title = (nom || 'Mon profil') + ' — Profil | Walax Games';
    const fdc = choix('fond', st), titre = (item('titre', choix('titre', st)) || {}).nom, invite = moi && !sess().jeton;
    const jeux = (o.jeux || []).filter(g => g.statut !== 'bientot' || st.tj[g.id]);
    const parJeu = j => SUCCES.filter(s => s.jeu === j);
    const fait = s => !!st.data.succes[s.id];
    const suivants = [];
    for (const k of ['avatar', 'cadre', 'fond', 'titre', 'theme']) for (const it of LIST[k]) if (it.r && it.r.niv && it.r.niv > st.niv) suivants.push([k, it]);
    suivants.sort((a, b) => a[1].r.niv - b[1].r.niv || b[1].rar - a[1].rar);
    suivants.sort((a, b) => a[1].r.niv - b[1].r.niv);
    const apercu = (k, it) => visuel(k, it, st, 'sm2');
    const KN = { avatar: 'Avatar', cadre: 'Cadre', fond: 'Bannière', titre: 'Titre', theme: 'Thème du site' };
    const filtre = o.filtre || 'tous';
    const carte = s => { const ok = fait(s), v = ctx && !ok ? s.v(ctx) || 0 : 0; return `<div class="sc ${ok ? 'ok' : ''} t${s.t}">${medaille(s, ok)}<div class="scb"><small>${esc(NOMS[s.jeu])} · ${TIER[s.t][0]}</small><b>${esc(s.nom)}</b><p>${esc(s.desc)}</p>
      ${ok ? `<span class="scd">${I.chk} Débloqué le ${new Date(st.data.succes[s.id]).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' })}</span>` : ctx ? `<div class="scp"><i style="width:${pct(v, s.but)}%"></i></div><span class="scv">${prog(s, ctx)}</span>` : '<span class="scv">Pas encore débloqué</span>'}</div><em>+${TIER[s.t][2]} XP</em></div>`; };
    view.innerHTML = `<div class="pf">
      <section class="pfh ${fd(fdc).c}" style="${fd(fdc).st}"><div class="pfhin wrap">
        ${cadre(st, 'big')}
        <div class="pfid">${titre ? `<span class="pftt">${esc(titre)}</span>` : ''}<h1 translate="${nom ? 'no' : 'yes'}">${esc(nom || 'Joueur invité')}</h1>
          <div class="pflv"><span>Niveau <b>${st.niv}</b></span><div class="xpb"><i style="width:${st.niv >= 100 ? 100 : pct(st.xp - st.bas, st.haut - st.bas)}%"></i></div><small>${st.niv >= 100 ? 'Niveau maximum' : `${nb(st.xp - st.bas)} / ${nb(st.haut - st.bas)} XP pour le niveau ${st.niv + 1}`}</small>${moi ? `<button class="pfcoin" data-pf="themes" title="Dépense tes jetons dans la boutique de thèmes">${COIN}<b>${nb(jetons(st))}</b> jetons</button>` : ''}</div></div>
        <div class="pfact">${moi ? `<button class="btn pri" data-pf="perso">${I.brush} Ouvrir le casier</button><button class="btn ghost" data-pf="amis">${I.users} Amis</button>` : sess().jeton ? (o.rel === 'ami' ? `<span class="pfrel">${I.chk} Ami</span>` : o.rel === 'envoyee' ? `<span class="pfrel att">Demande envoyée</span>` : o.rel === 'recue' ? `<button class="btn pri" data-pf="accepter">${I.users} Accepter sa demande</button>` : `<button class="btn pri" data-pf="ajouter">${I.users} Ajouter en ami</button>`) : ''}${moi && sess().jeton ? `<button class="btn ghost" data-pf="partage">${I.share} Partager</button><button class="btn ghost ico" data-pf="reglages" title="Paramètres du compte" aria-label="Paramètres du compte">${I.gear}</button>` : !moi ? `<button class="btn ghost" data-pf="partage">${I.share} Partager</button>` : ''}</div>
      </div></section>
      <div class="wrap pfbody">
        ${invite ? `<div class="pfinv">${I.save}<div><b>Ta progression reste sur cet ordinateur</b><span>Crée un compte gratuit pour garder ton niveau, tes succès et ton avatar partout, et montrer ton profil à tes amis.</span></div><button class="btn pri" data-pf="compte">Créer mon compte</button></div>` : ''}
        <div class="pfstats">
          <div><span>${I.clock}</span><b>${duree(st.temps)}</b><small>Temps de jeu</small></div>
          <div><span>${I.trophy}</span><b>${st.nb} <em>/ ${SUCCES.length}</em></b><small>Succès</small></div>
          <div><span>${I.xp}</span><b>${nb(st.xp)}</b><small>XP totale</small></div>
          <div><span>${I.cal}</span><b>${cree ? new Date(cree).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' }) : moi && !sess().jeton ? 'Invité' : '—'}</b><small>${!moi && o.vu ? 'Membre depuis · vu ' + depuis(o.vu) : 'Membre depuis'}</small></div>
        </div>
        ${blocCarriere(moi ? plusAvancee(carriereLocale(), P.extra.carriere) : o.car)}
        <div class="pfcols">
          <section class="pfbox"><h2>Jeux</h2><div class="pfjeux">${jeux.map(g => { const L = parJeu(g.id), f = L.filter(fait).length; return `<a class="pfj" href="?jeu=${g.id}" data-jeu="${g.id}"><img src="${esc(g.image)}" alt=""><div><b>${esc(g.titre)}</b><small>${st.tj[g.id] ? duree(st.tj[g.id]) + ' de jeu' : g.statut === 'bientot' ? 'Bientôt' : 'Pas encore joué'}</small>${L.length ? `<div class="scp"><i style="width:${pct(f, L.length)}%"></i></div><span>${f} / ${L.length} succès</span>` : ''}</div></a>`; }).join('') || '<p class="pfvide">Aucun jeu pour l\'instant.</p>'}</div></section>
          ${moi ? `<section class="pfbox"><h2>Prochaines récompenses</h2><div class="pfnext">${suivants.slice(0, 4).map(([k, it]) => `<div>${apercu(k, it)}<div><b>${esc(it.nom)}</b><small>${KN[k]}</small></div><span class="nvp">Niv. ${it.r.niv}</span></div>`).join('') || '<p class="pfvide">Tu as tout débloqué. Respect.</p>'}</div>
            <p class="pfhow">${I.bolt} Tu gagnes 1 XP par minute de jeu, et entre 100 et 1 000 XP par succès.</p></section>` : `<section class="pfbox"><h2>Derniers succès</h2><div class="pfnext">${Object.entries(st.data.succes).filter(([id]) => SX[id]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => `<div>${medaille(SX[id], true, 'sm')}<div><b>${esc(SX[id].nom)}</b><small>${esc(NOMS[SX[id].jeu])}</small></div></div>`).join('') || '<p class="pfvide">Aucun succès pour l\'instant.</p>'}</div></section>`}
        </div>
        <section class="pfsucc"><div class="pfsh"><h2>Succès</h2><div class="pftabs">${[['tous', 'Tous'], ['walax', 'Walax Games'], ['voxide', 'VOXIDE']].map(([k, t]) => `<button data-f="${k}" class="${filtre === k ? 'on' : ''}">${t} <em>${(k === 'tous' ? SUCCES : parJeu(k)).filter(fait).length}/${(k === 'tous' ? SUCCES : parJeu(k)).length}</em></button>`).join('')}</div></div>
          <div class="scg">${SUCCES.filter(s => filtre === 'tous' || s.jeu === filtre).sort((a, b) => (fait(b) - fait(a)) || (a.t - b.t)).map(carte).join('')}</div></section>
      </div></div>`;
    view.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { o.filtre = b.dataset.f; const y = scrollY; page(view, o).then(() => scrollTo(0, y)); });
    view.querySelectorAll('[data-jeu]').forEach(a => a.onclick = e => { e.preventDefault(); o.go && o.go({ jeu: a.dataset.jeu }); });
    const ami = async a => { try { await api('amis', { action: a, nom }); o.toast && o.toast(a === 'ajouter' ? 'Demande envoyée' : 'Vous êtes maintenant amis'); page(view, o); } catch (e) { o.toast && o.toast(e.message); } };
    const act = { amis: () => o.go && o.go({ amis: 1 }), ajouter: () => ami('ajouter'), accepter: () => ami('accepter'), themes: () => o.go && o.go({ boutique: 'themes' }), perso: () => o.go && o.go({ casier: 1 }), compte: () => o.compte && o.compte('inscription'), reglages: () => o.reglages && o.reglages(),
      partage: async () => { const u = location.origin + '/?joueur=' + encodeURIComponent(nom); try { if (navigator.share) await navigator.share({ title: nom + ' sur Walax Games', url: u }); else { await navigator.clipboard.writeText(u); o.toast && o.toast('Lien du profil copié'); } } catch (e) { } } };
    view.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => act[b.dataset.pf]());
  }


  // ---------- visuel d'un objet (tuile, aperçu) ----------
  const thMini = (t, cls = '') => `<span class="thmini ${cls}" style="--t1:${t.c[0]};--t2:${t.c[1]};--t4:${t.c[3]};--tb:${t.bg ? t.bg[1] : '#0d0f17'}"><i></i><i></i><i></i></span>`;
  const thPage = t => `<span class="thpage" style="--t1:${t.c[0]};--t2:${t.c[1]};--t4:${t.c[3]};--tb:${t.bg ? t.bg[0] : '#07080d'};--ts:${t.bg ? t.bg[2] : '#161927'}"><i class="tb"><b></b><u></u><u></u></i><i class="tt"></i><i class="tl"></i><i class="tl s"></i><i class="tbt"></i><i class="tc"></i><i class="tc"></i><i class="tc"></i></span>`;
  function visuel(k, it, st, taille = '') {
    if (k === 'avatar') return `<span class="pfav ${taille}">${avatar(it.id)}</span>`;
    if (k === 'cadre') return cadreSeul(it.id, choix('avatar', st), taille);
    if (k === 'fond') { const f = fd(it.id); return `<span class="fdmini ${f.c} ${taille}" style="${f.st}"></span>`; }
    if (k === 'theme') return (taille === 'sm2' ? thMini(it) : thPage(it)) + (it.fx && taille !== 'sm2' ? `<span class="fxtag">${I.spark} Animé</span>` : '');
    return `<span class="ttmini r${it.rar}">${esc(it.nom)}</span>`;
  }
  const GEM = '<svg class="gem" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12l3.5 5.5L12 21 2.5 9z" fill="#ff5c9a" stroke="#8a1040" stroke-width="1.2" stroke-linejoin="round"/><path d="M2.5 9h19M9 3.5L12 9l3-5.5M12 9v12" fill="none" stroke="#ffd0e2" stroke-width="1" opacity=".8"/></svg>';

  // ---------- CASIER : page plein écran pour choisir avatar, cadre, bannière, titre et thème ----------
  const ONGLETS = [
    ['avatar', 'Avatars', '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 10h2M14 10h2M9 15h6"/></svg>'],
    ['cadre', 'Cadres', '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><rect x="7.5" y="7.5" width="9" height="9" rx="2"/></svg>'],
    ['fond', 'Bannières', '<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 15l5-4 4 3 4-5 6 5"/></svg>'],
    ['titre', 'Titres', '<svg viewBox="0 0 24 24"><path d="M4 7h16M7 12h10M9.5 17h5"/></svg>'],
    ['theme', 'Thèmes', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="8.5" cy="10" r="1.4"/><circle cx="12" cy="7.8" r="1.4"/><circle cx="15.5" cy="10" r="1.4"/><path d="M12 20.5c-1.5 0-2-1.2-1.3-2.3.8-1.2.2-2.7-1.3-2.7H8"/></svg>'],
  ];
  const ORDRE_SRC = it => !it.r ? 0 : it.r.niv ? 1 : it.r.prix ? 2 : it.r.succes ? 3 : it.r.parrain || it.r.filleul || it.r.serie ? 3.5 : 4;
  const sansAccent = x => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function casier(view, o) {
    const C = o.etatCasier = o.etatCasier || { onglet: o.onglet || 'avatar', vue: 'tout', rar: new Set(), q: '', sel: null };
    const st = P.st, connecte = !!sess().jeton, ctx = contexte(st, P.extra);
    const eq = { avatar: choix('avatar', st), cadre: choix('cadre', st), fond: choix('fond', st), titre: choix('titre', st), theme: choix('theme', st) };
    const solde = jetons(st);
    document.title = 'Casier | Walax Games';
    const L = LIST[C.onglet];
    const possede = it => debloque(it, st);
    const liste = L.filter(it => (!C.rar.size || C.rar.has(it.rar)) && (!C.q || sansAccent(it.nom).includes(C.q)));
    const tri = (a, b) => (b.id === eq[C.onglet]) - (a.id === eq[C.onglet]) || b.rar - a.rar || a.nom.localeCompare(b.nom, 'fr');
    const triB = (a, b) => ORDRE_SRC(a) - ORDRE_SRC(b) || (a.r.niv || 0) - (b.r.niv || 0) || (a.r.prix || 0) - (b.r.prix || 0) || a.rar - b.rar || a.nom.localeCompare(b.nom, 'fr');
    const A = liste.filter(possede).sort(tri), B = liste.filter(it => !possede(it)).sort(triB);
    const sel = item(C.onglet, C.sel) || item(C.onglet, eq[C.onglet]);
    const chip = it => { if (possede(it)) return it.id === eq[C.onglet] ? `<span class="czc on">${I.chk} Équipé</span>` : ''; const r = it.r;
      return r.niv ? `<span class="czc">Niv. ${r.niv}</span>` : r.prix ? `<span class="czc coin ${solde >= r.prix ? 'ok' : ''}">${COIN}${nb(r.prix)}</span>` : r.premium ? `<span class="czc prem">${GEM}${nb(r.premium)}</span>` : `<span class="czc">${I.trophy2}Succès</span>`; };
    const tuile = it => `<button class="czt r${it.rar} ${possede(it) ? 'own' : 'lk'} ${sel && sel.id === it.id ? 'sel' : ''} ${it.id === eq[C.onglet] ? 'eq' : ''}" data-id="${esc(it.id)}" title="${esc(it.nom)}">
        <span class="czv">${visuel(C.onglet, it, st)}</span>${C.onglet !== 'titre' ? `<b>${esc(it.nom)}</b>` : ''}<span class="czf">${chip(it) || `<span class="czrn">${RAR[it.rar].nom}</span>`}</span>${possede(it) ? '' : `<span class="czlk">${I.lock}</span>`}</button>`;
    const nbP = k => LIST[k].filter(possede).length;
    // carte du joueur (aperçu) avec l'objet survolé ou choisi
    const carteJ = (prev = {}) => { const v = Object.assign({}, eq, prev), f = fd(v.fond), tt = (item('titre', v.titre) || {}).nom;
      return `<div class="czcard ${f.c}" style="${f.st}"><div class="czcin">${cadre(st, 'big', v.avatar, v.cadre)}<div class="pfid">${tt ? `<span class="pftt">${esc(tt)}</span>` : ''}<h2 translate="${sess().nom ? 'no' : 'yes'}">${esc(sess().nom || 'Joueur invité')}</h2><div class="pflv"><span>Niveau <b>${st.niv}</b></span><div class="xpb"><i style="width:${st.niv >= 100 ? 100 : pct(st.xp - st.bas, st.haut - st.bas)}%"></i></div></div></div></div></div>`; };
    const detail = it => { if (!it) return ''; const own = possede(it), r = it.r || {}, isEq = it.id === eq[C.onglet];
      let act = '', info = '';
      if (own) act = isEq ? `<button class="btn ghost" disabled>${I.chk} Équipé</button>` : `<button class="btn pri" data-act="eq">Équiper</button>`;
      else if (r.niv) { info = `<div class="czprog"><div><b>Niveau ${st.niv} / ${r.niv}</b><div class="scp"><i style="width:${pct(st.xp, XPN(r.niv))}%"></i></div><small>Encore ${nb(Math.max(0, XPN(r.niv) - st.xp))} XP : joue et réussis des succès.</small></div></div>`; act = `<button class="btn ghost" disabled>${I.lock} Niveau ${r.niv}</button>`; }
      else if (r.succes) { const s = SX[r.succes], v = s ? s.v(ctx) || 0 : 0; info = s ? `<div class="czprog">${medaille(s, false, 'sm')}<div><b>${esc(s.nom)}</b><small>${esc(s.desc)}</small><div class="scp"><i style="width:${pct(v, s.but)}%"></i></div><small>${prog(s, ctx)}</small></div></div>` : ''; act = `<button class="btn ghost" disabled>${I.lock} Succès à réussir</button>`; }
      else if (r.prix) act = !connecte ? `<button class="btn pri" data-act="compte">Crée un compte pour acheter</button>` : `<button class="btn pri" data-act="buy" ${solde >= r.prix ? '' : 'disabled'}>${COIN} Acheter ${nb(r.prix)}</button>${solde < r.prix ? `<small class="czmiss">Il te manque ${nb(r.prix - solde)} jetons. Tu en gagnes 1 par minute de jeu et 25 par succès.</small>` : ''}`;
      else if (r.premium) act = `<button class="btn prem" disabled>${GEM} ${nb(r.premium)} gemmes Walax</button><small class="czmiss">Les objets premium arrivent bientôt. Ils soutiennent le studio et restent purement cosmétiques.</small>`;
      if (C.onglet === 'theme' && !isEq) act += `<button class="btn ghost" data-act="try">${I.eye} Essayer sur le site</button>`;
      return `<div class="czdet r${it.rar}"><div class="czdv">${visuel(C.onglet, it, st, 'xl')}</div><div class="czdi"><span class="czrar r${it.rar}">${RAR[it.rar].nom}</span><h3>${esc(it.nom)}</h3><p>${own ? (isEq ? 'Équipé en ce moment.' : 'Dans ta collection.') : 'Pour l\'obtenir : ' + esc(condTxt(it)) + '.'}${it.desc ? ' ' + esc(it.desc) : ''}</p>${info}<div class="czact">${act}</div></div></div>`; };
    const section = (t, arr, vide) => `<div class="czsh"><h3>${t}</h3><span>${arr.length}</span></div>${arr.length ? `<div class="czg k-${C.onglet}">${arr.map(tuile).join('')}</div>` : `<p class="czvide">${vide}</p>`}`;
    view.innerHTML = `<div class="cz">
      <aside class="czl"><div class="czstick"><div id="cz-card">${carteJ()}</div><div id="cz-det">${detail(sel)}</div></div></aside>
      <div class="czr">
        <div class="cztop"><div><span class="eyebrow">Mon profil</span><h1>Casier</h1></div>
          <div class="czbal"><span class="czcoin" title="1 jeton par minute de jeu, 25 par succès">${COIN}<b>${nb(solde)}</b><small>jetons</small></span><span class="czgem" title="Bientôt">${GEM}<b>0</b><small>gemmes</small></span></div></div>
        <nav class="cztabs">${ONGLETS.map(([k, t, ic]) => { const n = nbP(k), tot = LIST[k].length; return `<button data-tab="${k}" class="${C.onglet === k ? 'on' : ''}"><span class="czti">${ic}</span><span class="cztt"><b>${t}</b><small>${n} / ${tot}</small></span><i style="width:${pct(n, tot)}%"></i></button>`; }).join('')}</nav>
        <div class="czbar"><div class="czseg">${[['tout', 'Tout'], ['own', 'Possédés'], ['lk', 'À débloquer']].map(([k, t]) => `<button data-vue="${k}" class="${C.vue === k ? 'on' : ''}">${t}</button>`).join('')}</div>
          <div class="czrars">${RAR.map((r, i) => `<button data-rar="${i}" class="${C.rar.has(i) ? 'on' : ''}" style="--rc:${r.c}" title="${r.nom}"><i></i>${r.nom}</button>`).join('')}</div>
          <label class="czq">${I.search}<input id="cz-q" placeholder="Rechercher" value="${esc(C.qBrut || '')}"></label></div>
        ${C.onglet === 'theme' && window.WalaxFx ? `<div class="fxopt"><span>${I.spark}<b>Effets animés</b><small>Neige, braises, étoiles… derrière tout le site. Coupe-les si ton ordi rame.</small></span><button class="tgl ${WalaxFx.actif() ? 'on' : ''}" data-fx aria-label="Effets animés"><i></i></button></div>` : ''}
        ${!connecte ? `<div class="pfinv">${I.save}<div><b>Joue sans compte, garde tout avec un compte</b><span>Ton casier reste sur cet ordinateur. Crée un compte gratuit pour acheter avec tes jetons et tout garder partout.</span></div><button class="btn pri" data-act="compte">Créer mon compte</button></div>` : ''}
        ${C.vue !== 'lk' ? section('Possédés', A, 'Rien ici pour l\'instant.') : ''}${C.vue !== 'own' ? section('À débloquer', B, 'Tu as tout débloqué dans cette catégorie.') : ''}
      </div></div>`;
    const redessine = () => { const y = scrollY; casier(view, o); scrollTo(0, y); };
    view.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { C.onglet = b.dataset.tab; C.sel = null; C.rar.clear(); C.q = C.qBrut = ''; casier(view, o); });
    view.querySelectorAll('[data-vue]').forEach(b => b.onclick = () => { C.vue = b.dataset.vue; redessine(); });
    const fxb = view.querySelector('[data-fx]'); if (fxb) fxb.onclick = () => { WalaxFx.basculer(!WalaxFx.actif()); appliquer(P.essai || choix('theme', P.st)); redessine(); };
    view.querySelectorAll('[data-rar]').forEach(b => b.onclick = () => { const r = +b.dataset.rar; C.rar.has(r) ? C.rar.delete(r) : C.rar.add(r); redessine(); });
    const q = view.querySelector('#cz-q'); let qt;
    q.oninput = () => { clearTimeout(qt); qt = setTimeout(() => { C.qBrut = q.value; C.q = sansAccent(q.value.trim()); redessine(); const e = view.querySelector('#cz-q'); e.focus(); e.setSelectionRange(e.value.length, e.value.length); }, 250); };
    const card = view.querySelector('#cz-card'), det = view.querySelector('#cz-det');
    const prevDe = it => C.onglet === 'theme' ? {} : { [C.onglet]: it.id };
    const brancheDet = () => view.querySelectorAll('[data-act]').forEach(b => b.onclick = () => agir(b.dataset.act, b));
    async function agir(a, b) {
      const it = item(C.onglet, C.sel) || item(C.onglet, eq[C.onglet]);
      if (a === 'compte') return o.compte && o.compte('inscription');
      if (a === 'try') { P.essai = it.id; appliquer(it.id); o.toast && o.toast('Aperçu du thème ' + it.nom + ' : il disparaît quand tu quittes le casier'); return; }
      if (a === 'eq') { sfx('pop'); b.disabled = true; await sync({ cosm: { [C.onglet]: it.id }, silencieux: true }); P.essai = null; o.toast && o.toast(it.nom + ' équipé'); return redessine(); }
      if (a === 'buy') { b.disabled = true; try { await sync({ acheter: C.onglet + ':' + it.id, cosm: { [C.onglet]: it.id }, silencieux: true }); P.essai = null; sfx('achat'); o.toast && o.toast(it.nom + ' débloqué et équipé'); } catch (e) { sfx('verrou'); o.toast && o.toast(e.message); b.disabled = false; return; } return redessine(); }
    }
    brancheDet();
    view.querySelectorAll('.czt').forEach(t => {
      const it = item(C.onglet, t.dataset.id);
      t.onmouseenter = () => { if (C.onglet !== 'theme') card.innerHTML = carteJ(prevDe(it)); };
      t.onmouseleave = () => { const s2 = item(C.onglet, C.sel); card.innerHTML = carteJ(s2 && !possede(s2) ? prevDe(s2) : {}); };
      t.onclick = async () => {
        C.sel = it.id; view.querySelectorAll('.czt.sel').forEach(x => x.classList.remove('sel')); t.classList.add('sel');
        sfx(possede(it) ? 'pop' : 'verrou');
        if (possede(it) && it.id !== eq[C.onglet]) { P.essai = null; await sync({ cosm: { [C.onglet]: it.id }, silencieux: true }); o.toast && o.toast(it.nom + ' équipé'); return redessine(); }
        det.innerHTML = detail(it); brancheDet(); card.innerHTML = carteJ(possede(it) ? {} : prevDe(it));
        if (innerWidth < 1000) det.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
    });
    // quitter le casier annule l'essai d'un thème
    const obs = new MutationObserver(() => { if (!document.body.contains(det)) { obs.disconnect(); if (P.essai) { P.essai = null; appliquer(choix('theme', P.st)); } } }); obs.observe(document.body, { childList: true, subtree: true });
  }

  // ---------- carrière VOXIDE (profil) ----------
  const depuis = t => { if (!t) return 'jamais vu'; const s = (Date.now() - t) / 1000; if (s < 300) return 'à l\'instant'; if (s < 3600) return 'il y a ' + Math.round(s / 60) + ' min'; if (s < 86400) return 'il y a ' + Math.round(s / 3600) + ' h'; const j = Math.round(s / 86400); return j < 30 ? 'il y a ' + j + ' j' : 'il y a longtemps'; };
  function carriereLocale() { let s = null; try { s = JSON.parse(localStorage.getItem('bastionz_save_v1') || 'null'); } catch (e) { } if (!s || !s.stats) return null; const st = s.stats, pm = s.prog && s.prog.m || {};
    return { kills: st.kills | 0, heads: st.heads | 0, bestRound: st.bestRound | 0, bosses: st.bosses | 0, pvpKills: st.pvpKills | 0, pvpDeaths: st.pvpDeaths | 0, pvpWins: st.pvpWins | 0, pvpGames: st.pvpGames | 0, pvpBestStreak: st.pvpBestStreak | 0,
      rankedWins: st.rankedWins | 0, brWins: st.brWins | 0, brGames: st.brGames | 0, brKills: st.brKills | 0, niveau: pm.level | 0, prestige: pm.prestige | 0, temps: (st.zTime | 0) + (st.pvpTime | 0) + (st.brTime | 0) }; }
  // garde la plus avancée des deux (sauvegarde de ce navigateur ou sauvegarde en ligne)
  const plusAvancee = (a, b) => !a ? b : !b ? a : (a.kills + a.pvpKills + a.brKills >= b.kills + b.pvpKills + b.brKills ? a : b);
  function blocCarriere(c) {
    if (!c) return '';
    const kd = c.pvpDeaths ? (c.pvpKills / c.pvpDeaths).toFixed(2) : c.pvpKills ? c.pvpKills.toFixed(0) : '—';
    const t = (v, l) => `<div><b>${v}</b><small>${l}</small></div>`;
    return `<section class="pfbox pfcar"><div class="pfcarh"><img src="img/voxide.jpg" alt=""><div><h2>Carrière VOXIDE</h2><small>${c.prestige ? 'Prestige ' + c.prestige + ' · ' : ''}Niveau multijoueur ${c.niveau || 1} · ${duree(c.temps)} de jeu</small></div></div>
      <div class="pfcarg"><div class="pfcars"><h4>${IC2('skull')} Zombies</h4><div class="pfct">${t(nb(c.kills), 'Éliminations')}${t(nb(c.heads), 'Tirs à la tête')}${t(c.bestRound || '—', 'Meilleure manche')}${t(nb(c.bosses), 'Boss vaincus')}</div></div>
      <div class="pfcars"><h4>${IC2('target')} Multijoueur</h4><div class="pfct">${t(nb(c.pvpKills), 'Éliminations')}${t(`${nb(c.pvpWins)}<em>/${nb(c.pvpGames)}</em>`, 'Victoires')}${t(kd, 'Ratio K/D')}${t(c.pvpBestStreak, 'Meilleure série')}</div></div>
      <div class="pfcars"><h4>${IC2('crown')} Battle Royale</h4><div class="pfct">${t(`${nb(c.brWins)}<em>/${nb(c.brGames)}</em>`, 'Top 1')}${t(nb(c.brKills), 'Éliminations')}${t(nb(c.rankedWins), 'Classées gagnées')}${t(c.brGames ? Math.round(c.brWins / c.brGames * 100) + ' %' : '—', 'Taux de victoire')}</div></div></div></section>`;
  }
  const IC2 = k => `<svg viewBox="0 0 24 24">${IC[k]}</svg>`;

  // ---------- AMIS et PARRAINAGE ----------
  const PALIERS = [1, 3, 5, 10, 25];
  function recompensesPalier(n) { const L = []; for (const k in LIST) for (const it of LIST[k]) if (it.r && it.r.parrain === n) L.push(it); return L; }
  async function amis(view, o) {
    document.title = 'Amis | Walax Games';
    if (!sess().jeton) {
      view.innerHTML = `<div class="am wrap"><div class="amhead"><span class="eyebrow">Communauté</span><h1>Amis</h1></div><div class="pfinv">${I.users}<div><b>Crée un compte pour ajouter des amis</b><span>Tes amis du site sont aussi tes amis dans VOXIDE, et tu gagnes des récompenses exclusives en invitant des joueurs.</span></div><button class="btn pri" data-a="compte">Créer mon compte</button></div></div>`;
      view.querySelector('[data-a=compte]').onclick = () => o.compte && o.compte('inscription'); return;
    }
    view.innerHTML = `<div class="am wrap"><div class="amhead"><span class="eyebrow">Communauté</span><h1>Amis</h1></div><p class="shload">Chargement…</p></div>`;
    let vx = []; try { const s = JSON.parse(localStorage.getItem('bastionz_save_v1') || 'null'); vx = Object.keys(s && s.social && s.social.friends || {}); } catch (e) { }
    let d; try { d = await api('amis' + (vx.length ? '?vx=' + vx.slice(0, 100).join(',') : '')); } catch (e) { view.innerHTML = `<div class="wrap page"><div class="empty">Impossible de charger tes amis. Réessaie dans un instant.</div></div>`; return; }
    const lien = location.origin + '/?parrain=' + encodeURIComponent(d.parrainage.code), R = d.parrainage.regles || { filleul: 250, filleulNiv: 150, parrain: 300, niv: 3 }, val = d.parrainage.valides;
    const carte = (f, actions) => { const st = etat(f.data), fdc = choix('fond', st), F = fd(fdc), tt = (item('titre', choix('titre', st)) || {}).nom;
      return `<div class="amc" data-nom="${esc(f.nom)}"><div class="amb ${F.c}" style="${F.st}"></div><div class="amin">${cadre(st, 'md')}<div class="amid"><b translate="no">${esc(f.nom)}</b>${tt ? `<span class="pftt sm">${esc(tt)}</span>` : ''}<small>Niveau ${st.niv} · ${duree(st.temps)} de jeu</small><small class="vu">Vu ${depuis(f.vu)}</small></div></div>
        ${f.vx ? `<div class="amvx">${IC2('skull')} ${nb(f.vx.kills)} <i></i>${IC2('trophy')} ${nb(f.vx.pvpWins)} <i></i>${IC2('crown')} ${nb(f.vx.brWins)}</div>` : ''}<div class="amact">${actions}</div></div>`; };
    const vide = (t) => `<p class="czvide">${t}</p>`;
    view.innerHTML = `<div class="am wrap">
      <div class="amhead"><div><span class="eyebrow">Communauté</span><h1>Amis <em>${d.amis.length}</em></h1><p>Tes amis du site sont aussi tes amis dans VOXIDE : ils sont ajoutés tout seuls au prochain lancement du jeu.</p></div>
        <form class="amadd" id="am-add"><label>${I.users}<input id="am-nom" placeholder="Nom de joueur" maxlength="20" autocomplete="off"></label><button class="btn pri">Ajouter</button></form></div>
      <section class="amparr">
        <div class="amp1"><span class="eyebrow">Parrainage</span><h2>Invite tes amis, gagnez tous les deux</h2>
          <p>Ton ami reçoit <b>${nb(R.filleul)} jetons</b> et un avatar exclusif dès son inscription. Quand il atteint le niveau ${R.niv} (environ 1 h de jeu), il reçoit <b>${nb(R.filleulNiv)} jetons</b> de plus, et toi <b>${nb(R.parrain)} jetons</b>.</p>
          <div class="amlink"><input readonly value="${esc(lien)}" id="am-lien"><button class="btn pri" id="am-copy">${I.copy} Copier</button></div>
          <small class="amnote">${d.parrainage.filleuls.length ? `${d.parrainage.filleuls.length} invité${d.parrainage.filleuls.length > 1 ? 's' : ''} · ${val} validé${val > 1 ? 's' : ''} : ` + d.parrainage.filleuls.slice(0, 12).map(f => `<span class="${f.valide ? 'ok' : ''}">${esc(f.nom)}</span>`).join(', ') : 'Personne n\'a encore utilisé ton lien.'}</small></div>
        <div class="ampal">${PALIERS.map(n => { const ok = val >= n, rw = recompensesPalier(n); return `<div class="ampl ${ok ? 'ok' : ''}"><span class="amn">${n}</span><div class="amrw">${rw.slice(0, 3).map(it => `<span title="${esc(it.nom)}">${visuel(it.k, it, P.st, 'sm2')}</span>`).join('')}</div><small>${n} ami${n > 1 ? 's' : ''}</small>${ok ? `<i>${I.chk}</i>` : ''}</div>`; }).join('')}</div>
      </section>
      ${d.recus.length ? `<div class="czsh"><h3>Demandes reçues</h3><span>${d.recus.length}</span></div><div class="amg">${d.recus.map(f => carte(f, `<button class="btn pri sm" data-x="accepter">Accepter</button><button class="btn ghost sm" data-x="refuser">Refuser</button>`)).join('')}</div>` : ''}
      ${d.suggestions.length ? `<div class="czsh"><h3>Tes amis de VOXIDE</h3><span>${d.suggestions.length}</span></div><div class="amg">${d.suggestions.map(f => carte(f, `<button class="btn pri sm" data-x="ajouter">Ajouter</button>`)).join('')}</div>` : ''}
      <div class="czsh"><h3>Mes amis</h3><span>${d.amis.length}</span></div>${d.amis.length ? `<div class="amg">${d.amis.sort((a, b) => b.vu - a.vu).map(f => carte(f, `<button class="btn ghost sm" data-x="voir">Voir sa carrière</button><button class="btn ghost sm ico" data-x="retirer" title="Retirer">${I.x}</button>`)).join('')}</div>` : vide('Ajoute tes amis avec leur nom de joueur, ou envoie-leur ton lien d\'invitation.')}
      ${d.envoyes.length ? `<div class="czsh"><h3>Demandes envoyées</h3><span>${d.envoyes.length}</span></div><div class="amsent">${d.envoyes.map(f => `<div data-nom="${esc(f.nom)}"><b translate="no">${esc(f.nom)}</b><small>En attente</small><button class="btn ghost sm" data-x="annuler">Annuler</button></div>`).join('')}</div>` : ''}
    </div>`;
    const recharger = () => { const y = scrollY; amis(view, o).then(() => scrollTo(0, y)); };
    const act = async (action, nomA, b) => { if (b) b.disabled = true; try { const r = await api('amis', { action, nom: nomA }); o.toast && o.toast(action === 'ajouter' ? (r.etat === 'ok' ? 'Vous êtes maintenant amis' : 'Demande envoyée à ' + nomA) : action === 'accepter' ? 'Vous êtes maintenant amis' : action === 'retirer' ? nomA + ' retiré de tes amis' : 'C\'est fait'); sync({ silencieux: true }); recharger(); } catch (e) { o.toast && o.toast(e.message); if (b) b.disabled = false; } };
    view.querySelector('#am-add').onsubmit = e => { e.preventDefault(); const n = view.querySelector('#am-nom').value.trim(); if (n) act('ajouter', n, e.submitter); };
    view.querySelector('#am-copy').onclick = async () => { try { await navigator.clipboard.writeText(lien); } catch (e) { const i = view.querySelector('#am-lien'); i.select(); document.execCommand && document.execCommand('copy'); } o.toast && o.toast('Lien d\'invitation copié'); };
    view.querySelectorAll('[data-x]').forEach(b => b.onclick = e => { e.stopPropagation(); const n = b.closest('[data-nom]').dataset.nom, x = b.dataset.x;
      if (x === 'voir') return o.go && o.go({ joueur: n });
      if (x === 'retirer' && !b.dataset.ok) { b.dataset.ok = 1; b.classList.add('warn'); b.innerHTML = 'Confirmer'; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.classList.remove('warn'); b.innerHTML = I.x; } }, 3000); return; }
      act(x, n, b); });
    view.querySelectorAll('.amg .amc').forEach(c => c.onclick = () => o.go && o.go({ joueur: c.dataset.nom }));
  }
  // page « Thèmes du site » de la boutique : gagnés (niveau, succès) ou achetés avec les jetons gagnés en jouant
  function boutiqueThemes(el, o) {
    const st = P.st, actuel = choix('theme', st), solde = jetons(st), connecte = !!sess().jeton;
    let essai = null;
    const carte = t => { const ok = debloque(t, st), on = actuel === t.id, prix = t.r && t.r.prix, peut = prix && !ok && solde >= prix, prem = t.r && t.r.premium;
      return `<div class="thc ${on ? 'on' : ''} ${ok ? 'ok' : ''}" data-th="${t.id}" style="--t1:${t.c[0]};--t2:${t.c[1]};--t4:${t.c[3]};--tb:${t.bg ? t.bg[0] : '#07080d'};--ts:${t.bg ? t.bg[2] : '#12141f'}">
        <div class="thp"><div class="thbar"><i></i><i></i><i></i></div><div class="thbody"><b></b><span></span><span class="s"></span><em>Jouer</em></div><div class="thside"><i></i><i></i></div></div>
        ${t.fx ? `<span class="fxtag">${I.spark} Animé</span>` : ''}<div class="thb"><div><b>${esc(t.nom)}</b><small>${esc(t.desc || '')}</small></div>
        ${on ? `<span class="thst">${I.chk} Équipé</span>` : prem && !ok ? `<span class="thst prem">${GEM} Premium · bientôt</span>` : ok ? `<button class="btn pri sm" data-eq="${t.id}">Équiper</button>` : prix ? `<button class="btn ${peut ? 'pri' : 'ghost'} sm" data-buy="${t.id}" ${peut || !connecte ? '' : 'disabled'}>${COIN} ${nb(prix)}</button>` : `<span class="thst lk">${I.lock} ${esc(condTxt(t))}</span>`}</div>
        <button class="thtry" data-try="${t.id}">${I.eye} Essayer</button></div>`; };
    el.innerHTML = `<div class="thhead"><div class="thsolde">${COIN}<div><small>Tes jetons</small><b>${nb(solde)}</b></div></div>
      <p>Tu gagnes <b>1 jeton par minute de jeu</b> et <b>25 jetons par succès</b>. Certains thèmes se débloquent aussi avec ton niveau ou un succès. Le thème change les couleurs de tout le site.${connecte ? '' : ' <b>Connecte-toi pour acheter un thème.</b>'}</p></div>
      <div class="thg">${THEMES.slice().sort((a, b) => (debloque(b, st) - debloque(a, st)) || ((a.r && a.r.premium ? 1 : 0) - (b.r && b.r.premium ? 1 : 0)) || a.rar - b.rar).map(carte).join('')}</div>`;
    const remettre = () => { if (essai) { appliquer(actuel); essai = null; el.querySelectorAll('.thc.try').forEach(c => c.classList.remove('try')); } };
    el.querySelectorAll('[data-try]').forEach(b => b.onclick = () => { const id = b.dataset.try; if (essai === id) return remettre(); remettre(); essai = id; appliquer(id); b.closest('.thc').classList.add('try'); o.toast && o.toast('Aperçu du thème ' + (THEMES.find(t => t.id === id) || {}).nom + ' (reclique pour revenir)'); });
    const fini = () => boutiqueThemes(el, o);
    el.querySelectorAll('[data-eq]').forEach(b => b.onclick = async () => { b.disabled = true; essai = null; await sync({ cosm: { theme: b.dataset.eq }, silencieux: true }); o.toast && o.toast('Thème équipé'); fini(); });
    el.querySelectorAll('[data-buy]').forEach(b => b.onclick = async () => {
      if (!sess().jeton) { o.compte && o.compte('connexion'); return; }
      const t = THEMES.find(x => x.id === b.dataset.buy); b.disabled = true;
      try { await sync({ acheter: 'theme:' + t.id, cosm: { theme: t.id }, silencieux: true }); essai = null; sfx('achat'); o.toast && o.toast('Thème ' + t.nom + ' débloqué et équipé'); }
      catch (e) { o.toast && o.toast(e.message); b.disabled = false; return; }
      fini();
    });
    // quitter la page annule l'aperçu
    const obs = new MutationObserver(() => { if (!document.body.contains(el)) { obs.disconnect(); if (essai) appliquer(choix('theme', P.st)); } }); obs.observe(document.body, { childList: true, subtree: true });
  }

  const I = {
    spark: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 5.4L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.6z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>',
    users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.4 3.6 5.2"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    trophy2: '<svg viewBox="0 0 24 24">' + IC.trophy + '</svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    chk: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>',
    share: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></svg>',
    brush: '<svg viewBox="0 0 24 24"><path d="M14.5 4.5l5 5-8 8-5-5z"/><path d="M6.5 12.5c-2 0-3 1.5-3 3.5 0 1.5-.5 2.5-1.5 3 3 1 7 .5 7-3"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    trophy: '<svg viewBox="0 0 24 24">' + IC.trophy + '</svg>',
    xp: '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>',
    cal: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/></svg>',
    bolt: '<svg viewBox="0 0 24 24"><path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/></svg>',
  };

  window.WalaxProfil = { sync, page, mini, boutiqueThemes, casier, amis, extra: () => P.extra, jetons: () => jetons(P.st), COIN, appliquer, avatar, medaille, etat: () => P.st, pret: () => P.pret, ecouter: f => P.ecoute.push(f), SUCCES };
})();
