/* Walax Games — achats en vrai argent pour n'importe quel jeu du site.
   Utilisation dans un jeu :
     <script src="../../portail/walax-achats.js"></script>
     WalaxAchats.init({ jeu: 'yeet', crediter: n => { ...ajoute n à la monnaie du jeu... } });
   Options : bouton (true par défaut) affiche un bouton flottant quand la souris n'est pas capturée ;
             WalaxAchats.ouvrir() ouvre la boutique depuis un bouton du jeu.
   Le compte est le même que sur le site (localStorage 'valhook_compte'). */
(() => {
  const KEY = 'valhook_compte';
  const ORIGIN = /walaxgames\.com$|workers\.dev$|localhost|127\.0\.0\.1/.test(location.hostname) ? '' : 'https://walaxgames.com';
  const API = ORIGIN + '/api/';
  const W = { cfg: null, S: {}, packs: null, monnaie: '', actif: false, last: 0 };
  // français ou anglais selon la langue du navigateur (certains jeux traduisent la page eux-mêmes)
  const FR = /^fr/i.test(navigator.language || 'fr');
  const T = FR ? {} : { 'Acheter des': 'Buy', 'Boutique': 'Shop', 'Changer de compte': 'Switch account', 'Nom de joueur': 'Player name', 'Mot de passe': 'Password', 'Connexion': 'Log in', 'Créer un compte': 'Create account',
    'intro': 'Log in with your Walax Games account (the same as on the website) to buy.', 'offertes': 'free', 'Bientôt': 'Soon', 'Chargement des offres…': 'Loading offers…',
    'secure': 'Secure payment by Stripe. Your {m} arrive in the game a few seconds after payment.', 'merci': 'added. Thank you!', 'Ouverture…': 'Opening…',
    'reviens': 'Finish the payment in the new tab, then come back here.', 'login1': 'Log in first.', 'gemmes': 'gems', 'runes': 'runes' };
  const t = (k, fr) => FR ? fr : (T[k] || fr);
  const mon = m => FR ? m : (T[m] || m);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICON = {
    gem: '<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M9 3l3 6 3-6M12 9v12"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.2-6.5 8-6.5s7 2 8 6.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>',
  };
  const PACK_IC = [
    '<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1.5 12h-11z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/></svg>',
    '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M3 12h18M12 8v12M7 8c0-3 5-3 5 0 0-3 5-3 5 0"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M3 20h18M5 20V9l7-5 7 5v11"/><path d="M9 20v-6h6v6"/></svg>',
  ];
  const CSS = `
  #wa-btn{position:fixed;left:16px;bottom:16px;z-index:2147483000;display:none;align-items:center;gap:8px;height:42px;padding:0 16px 0 12px;border:0;border-radius:12px;cursor:pointer;font:800 14px Rubik,system-ui,sans-serif;letter-spacing:.4px;color:#1a0d02;background:linear-gradient(180deg,#ffb04a,#ff7a1a);box-shadow:0 8px 22px rgba(0,0,0,.4)}
  #wa-btn.on{display:flex}#wa-btn svg,#wa svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  #wa{position:fixed;inset:0;z-index:2147483001;display:none;place-items:center;background:rgba(5,6,10,.72);backdrop-filter:blur(6px);font-family:Rubik,system-ui,sans-serif;color:#eef0f8}
  #wa.on{display:grid}#wa .bx{position:relative;width:min(760px,94vw);max-height:92vh;overflow:auto;padding:28px;border-radius:20px;background:linear-gradient(180deg,#1c1f33,#141624);border:1px solid rgba(255,255,255,.08);box-shadow:0 40px 80px rgba(0,0,0,.6)}
  #wa h2{margin:0 0 4px;font:900 26px Rubik,Nunito,system-ui,sans-serif}#wa p{margin:0 0 16px;color:#9aa0b8;font-size:14px;line-height:1.5}
  #wa .x{position:absolute;top:14px;right:14px;width:36px;height:36px;border:0;border-radius:10px;background:none;color:#9aa0b8;cursor:pointer;display:grid;place-items:center}#wa .x:hover{background:rgba(255,255,255,.06);color:#fff}
  #wa .acc{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px;background:rgba(255,255,255,.04);margin-bottom:16px;font-size:14px}#wa .acc b{flex:1}
  #wa .acc .ic{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:linear-gradient(135deg,#7c5cff,#4fa3ff)}
  #wa .lk{background:none;border:0;color:#ffb347;font:700 13px Rubik,Nunito,system-ui,sans-serif;cursor:pointer}
  #wa .frm{display:grid;grid-template-columns:1fr 1fr auto auto;gap:8px;margin-bottom:6px}
  #wa input{height:44px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.35);color:#fff;font:500 15px Rubik,Nunito,system-ui,sans-serif;outline:0}#wa input:focus{border-color:#ff7a1a}
  #wa .b{height:44px;padding:0 16px;border:0;border-radius:10px;font:800 14px Rubik,Nunito,system-ui,sans-serif;cursor:pointer;color:#1a0d02;background:linear-gradient(180deg,#ffb04a,#ff7a1a)}#wa .b.g{background:#22263b;color:#fff;border:1px solid rgba(255,255,255,.1)}#wa .b[disabled]{opacity:.5;cursor:default}
  #wa .err{min-height:18px;color:#ff7a7a;font:600 13px Rubik,Nunito,system-ui,sans-serif;margin-bottom:8px}
  #wa .fg{display:inline-block;margin:-4px 0 10px;color:#ff9a6a;font:700 13px Rubik,Nunito,system-ui,sans-serif;text-decoration:none}#wa .fg:hover{text-decoration:underline}
  #wa .pk{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
  #wa .p{position:relative;padding:30px 12px 14px;border-radius:14px;text-align:center;background:linear-gradient(180deg,#232741,#181a2b);border:1px solid rgba(255,255,255,.08)}
  #wa .p .i{width:58px;height:58px;margin:0 auto 10px;border-radius:50%;display:grid;place-items:center;color:#ffd27a;background:radial-gradient(circle at 50% 35%,#5a3f1c,#241709);border:1px solid rgba(244,197,106,.4)}#wa .p .i svg{width:30px;height:30px}
  #wa .p .n{font:900 24px Rubik,Nunito,system-ui,sans-serif}#wa .p .m{color:#9aa0b8;font:600 12px Rubik,Nunito,system-ui,sans-serif;text-transform:uppercase;letter-spacing:1px;margin:2px 0 12px}
  #wa .p .bn{position:absolute;top:10px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:3px 10px;border-radius:20px;background:linear-gradient(180deg,#ffe08a,#e2a43a);color:#2a1606;font:800 11px Rubik,Nunito,system-ui,sans-serif;text-transform:uppercase}
  #wa .p .b{width:100%}#wa .sec{display:flex;align-items:center;gap:8px;margin-top:14px;color:#6f7590;font-size:12px}#wa .sec svg{width:14px;height:14px}
  #wa-t{position:fixed;left:50%;top:22px;transform:translate(-50%,-20px);opacity:0;z-index:2147483002;padding:12px 18px;border-radius:12px;background:#22263b;border:1px solid rgba(255,255,255,.1);color:#fff;font:700 14px Rubik,Nunito,system-ui,sans-serif;transition:.25s;pointer-events:none}#wa-t.on{opacity:1;transform:translate(-50%,0)}
  @media (max-width:700px){#wa .pk{grid-template-columns:repeat(2,1fr)}#wa .frm{grid-template-columns:1fr 1fr}}`;

  function readS() { try { W.S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { W.S = {}; } }
  function saveS() { try { if (W.S.jeton) localStorage.setItem(KEY, JSON.stringify({ nom: W.S.nom, jeton: W.S.jeton })); else localStorage.removeItem(KEY); } catch (e) { } }
  async function api(path, body, method) {
    const h = { 'Content-Type': 'application/json' }; if (W.S.jeton) h.Authorization = 'Bearer ' + W.S.jeton;
    const r = await fetch(API + path, { method: method || (body ? 'POST' : 'GET'), headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    const d = await r.json().catch(() => ({})); if (!r.ok) { if (r.status === 401 && path.startsWith('reclamer')) { W.S = {}; saveS(); } throw new Error(d.erreur || 'Erreur ' + r.status); } return d;
  }
  let tt; function toast(m) { const el = document.getElementById('wa-t'); el.textContent = m; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 3200); }
  const prix = c => (c / 100).toLocaleString('fr-CA', { style: 'currency', currency: 'CAD' });

  async function reclamer() {
    readS(); if (!W.S.jeton || !W.cfg) return 0; W.last = Date.now();
    try {
      const d = await api('reclamer?jeu=' + encodeURIComponent(W.cfg.jeu), {});
      const n = d.montant || 0;
      if (n > 0) {
        const msg = FR ? `+${n.toLocaleString('fr-CA')} ${d.monnaie} ajoutées. Merci !` : `+${n.toLocaleString('en-CA')} ${mon(d.monnaie)} ${T.merci}`; let r;
        try { r = W.cfg.crediter(n, d.monnaie); } catch (e) { console.error(e); }
        if (r === 'recharger') { try { sessionStorage.setItem('wa-msg', msg); } catch (e) { } location.reload(); return n; }
        toast(msg);
      }
      return n;
    } catch (e) { return 0; }
  }
  function render() {
    const bx = document.querySelector('#wa .bx'); readS();
    const acc = W.S.jeton
      ? `<div class="acc"><span class="ic">${ICON.user}</span><b>${esc(W.S.nom)}</b><button class="lk" data-a="out">${t('Changer de compte', 'Changer de compte')}</button></div>`
      : `<p>${t('intro', 'Connecte-toi avec ton compte Walax Games (le même que sur le site) pour acheter.')}</p><div class="frm"><input id="wa-n" maxlength="254" placeholder="${FR ? 'Nom de joueur ou courriel' : 'Player name or email'}" autocomplete="username"><input id="wa-p" type="password" maxlength="100" placeholder="${t('Mot de passe', 'Mot de passe')}" autocomplete="current-password"><button class="b g" data-a="in">${t('Connexion', 'Connexion')}</button><button class="b" data-a="new">${t('Créer un compte', 'Créer un compte')}</button></div><div class="err" id="wa-e"></div><a class="fg" href="${ORIGIN}/?oubli" target="_blank" rel="noopener">${FR ? 'Mot de passe oublié ?' : 'Forgot your password?'}</a>`;
    const packs = W.packs ? Object.entries(W.packs).map(([id, p], i) => `<div class="p">${p.bonus ? `<span class="bn">+${p.bonus.toLocaleString('fr-CA')} ${t('offertes', 'offertes')}</span>` : ''}<div class="i">${PACK_IC[i] || PACK_IC[0]}</div><div class="n">${(p.runes + p.bonus).toLocaleString('fr-CA')}</div><div class="m">${esc(mon(W.monnaie))}</div><button class="b" data-p="${id}" ${W.actif ? '' : 'disabled'}>${W.actif ? prix(p.cents) : t('Bientôt', 'Bientôt')}</button></div>`).join('') : `<p>${t('Chargement des offres…', 'Chargement des offres…')}</p>`;
    bx.innerHTML = `<button class="x" data-a="x">${ICON.x}</button><h2>${FR ? 'Boutique ' + esc(W.monnaie) : esc(mon(W.monnaie)).replace(/^./, c => c.toUpperCase()) + ' shop'}</h2>${acc}<div class="pk">${packs}</div><div class="sec">${ICON.lock} ${FR ? `Paiement sécurisé par Stripe. Tes ${esc(W.monnaie)} arrivent dans le jeu quelques secondes après le paiement.` : T.secure.replace('{m}', esc(mon(W.monnaie)))}</div>`;
    ['wa-n', 'wa-p'].forEach(id => { const e = document.getElementById(id); if (e) e.addEventListener('keydown', ev => ev.stopPropagation()); });
  }
  async function login(create) {
    const n = document.getElementById('wa-n').value.trim(), p = document.getElementById('wa-p').value, e = document.getElementById('wa-e'); e.textContent = '';
    try { const d = await api(create ? 'inscription' : 'connexion', { nom: n, pass: p }); W.S = { nom: d.nom, jeton: d.jeton }; saveS(); render(); reclamer(); }
    catch (err) { e.textContent = err.message; }
  }
  async function acheter(pack, btn) {
    readS(); if (!W.S.jeton) { const e = document.getElementById('wa-e'); if (e) e.textContent = t('login1', "Connecte-toi d'abord."); return; }
    // fenêtre ouverte tout de suite (sinon le navigateur bloque la fenêtre de paiement)
    W.attente = Date.now(); const win = window.open('', '_blank'); btn.disabled = true; btn.textContent = t('Ouverture…', 'Ouverture…');
    try {
      const retour = location.origin + location.pathname;
      const d = await api('acheter', { jeu: W.cfg.jeu, pack, retour });
      if (win) win.location.href = d.url; else location.href = d.url;
      toast(t('reviens', 'Termine le paiement dans le nouvel onglet, puis reviens ici.'));
    } catch (e) { if (win) win.close(); toast(e.message); }
    setTimeout(render, 1500);
  }
  function ouvrir() { document.getElementById('wa').classList.add('on'); if (document.exitPointerLock) try { document.exitPointerLock(); } catch (e) { } render(); }
  function fermer() { document.getElementById('wa').classList.remove('on'); }

  async function init(cfg) {
    W.cfg = Object.assign({ bouton: true }, cfg);
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const ov = document.createElement('div'); ov.id = 'wa'; ov.innerHTML = '<div class="bx"></div>'; document.body.appendChild(ov);
    const tw = document.createElement('div'); tw.id = 'wa-t'; document.body.appendChild(tw);
    ov.addEventListener('mousedown', e => { if (e.target === ov) fermer(); });
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') fermer(); e.stopPropagation(); });
    ov.addEventListener('click', e => {
      const a = e.target.closest('[data-a]'), p = e.target.closest('[data-p]');
      if (p) return acheter(p.dataset.p, p);
      if (!a) return; const k = a.dataset.a;
      if (k === 'x') fermer(); else if (k === 'in') login(false); else if (k === 'new') login(true); else if (k === 'out') { W.S = {}; saveS(); render(); }
    });
    if (W.cfg.bouton) {
      const b = document.createElement('button'); b.id = 'wa-btn'; b.innerHTML = ICON.gem + '<span>' + t('Acheter des', 'Acheter des') + ' gemmes</span>'; b.onclick = ouvrir; document.body.appendChild(b);
      setInterval(() => b.classList.toggle('on', !document.pointerLockElement && !ov.classList.contains('on') && (!W.cfg.visible || W.cfg.visible())), 400);
    }
    // on ne vérifie au retour sur l'onglet que si un paiement a été lancé (moins de requêtes au serveur)
    addEventListener('focus', () => { if (W.attente && Date.now() - W.attente < 30 * 60e3 && Date.now() - W.last > 4000) reclamer(); });
    addEventListener('storage', e => { if (e.key === KEY) { readS(); if (ov.classList.contains('on')) render(); } });
    try { const ck = 'wa-packs-' + W.cfg.jeu; let d = null; try { const c = JSON.parse(localStorage.getItem(ck) || 'null'); if (c && Date.now() - c.t < 30 * 60e3) d = c.d; } catch (e) { } if (!d) { d = await api('packs?jeu=' + encodeURIComponent(W.cfg.jeu)); try { localStorage.setItem(ck, JSON.stringify({ t: Date.now(), d })); } catch (e) { } } W.packs = d.packs; W.monnaie = d.monnaie; W.actif = d.actif; const bt = document.getElementById('wa-btn'); if (bt) bt.querySelector('span').textContent = t('Acheter des', 'Acheter des') + ' ' + mon(d.monnaie); } catch (e) { }
    try { const m = sessionStorage.getItem('wa-msg'); if (m) { sessionStorage.removeItem('wa-msg'); setTimeout(() => toast(m), 800); } } catch (e) { }
    setTimeout(reclamer, 1200);   // au lancement du jeu (seulement si connecté)
  }
  window.WalaxAchats = { init, ouvrir, fermer, reclamer };
})();
