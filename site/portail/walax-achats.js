/* Walax Games — achats en vrai argent pour n'importe quel jeu du site.
   Utilisation dans un jeu :
     <script src="../../portail/walax-achats.js"></script>
     WalaxAchats.init({ jeu: 'yeet', crediter: n => { ...ajoute n à la monnaie du jeu... } });
   Options : bouton (true par défaut) affiche un bouton flottant quand la souris n'est pas capturée ;
             WalaxAchats.ouvrir() ouvre la boutique depuis un bouton du jeu ; ouvrir('p2') met ce pack en avant.
             couleur : couleur des gemmes ('#38e6ff' par défaut) ; monnaie : nom affiché (ex. 'éclats').
             WalaxAchats.illus(0..4, couleur) donne l'illustration SVG d'un pack (pochette, sac, coffre, trésor, montagne).
   Le compte est le même que sur le site (localStorage 'valhook_compte'). */
(() => {
  const KEY = 'valhook_compte';
  // TEMPORAIRE (en attendant la vérification Stripe) : les éclats s'achètent sur itch.io. Remettre à false quand Stripe est en mode réel.
  // Avec true : pas de bouton flottant Stripe, et VOXIDE ouvre sa boutique itch.io (connexion du compte itch.io = éclats livrés).
  const ITCH = true;
  // chargé par le portail (boutique du site) : on garde seulement les illustrations, pas les protections propres aux jeux
  const PORTAIL = !!(document.currentScript && document.currentScript.dataset.portail);
  const ORIGIN = /walaxgames\.com$|workers\.dev$|localhost|127\.0\.0\.1/.test(location.hostname) ? '' : 'https://walaxgames.com';
  const API = ORIGIN + '/api/';
  const W = { cfg: null, S: {}, packs: null, monnaie: '', actif: false, last: 0 };
  // français ou anglais selon la langue du navigateur (certains jeux traduisent la page eux-mêmes)
  // la langue du jeu (<html lang>) passe avant celle du navigateur, et elle est relue à chaque affichage
  const isFR = () => /^fr/i.test((document.documentElement.lang || '').trim() || navigator.language || 'fr');
  let FR = isFR();
  const T = { 'Acheter des': 'Buy', 'Boutique': 'Shop', 'Changer de compte': 'Switch account', 'Nom de joueur': 'Player name', 'Mot de passe': 'Password', 'Connexion': 'Log in', 'Créer un compte': 'Create account',
    'intro': 'Log in with your Walax Games account (the same as on the website) to buy.', 'offertes': 'free', 'Bientôt': 'Soon', 'Chargement des offres…': 'Loading offers…',
    'secure': 'Secure payment by Stripe. Your {m} arrive in the game a few seconds after payment.', 'merci': 'added. Thank you!', 'Ouverture…': 'Opening…',
    'reviens': 'Finish the payment in the new tab, then come back here.', 'login1': 'Log in first.', 'gemmes': 'gems', 'runes': 'runes', 'éclats': 'shards', 'oubli': 'Forgot password?' };
  const t = (k, fr) => FR ? fr : (T[k] || fr);
  const mon = m => FR ? m : (T[m] || m);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICON = {
    gem: '<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M9 3l3 6 3-6M12 9v12"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.2-6.5 8-6.5s7 2 8 6.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>',
  };
  // ---------- illustrations des packs (dessinées, de plus en plus grosses) ----------
  let UID = 0;
  function illus(tier, col) {
    col = col || '#38e6ff'; const u = 'wi' + (++UID);
    const g = (x, y, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-9-4l4-5h10l4 5-9 13z" fill="url(#${u}g)" stroke="#0b1530" stroke-width=".9" stroke-linejoin="round"/><path d="M-9-4h18M-5-9l1.5 5L0 9M5-9l-1.5 5L0 9M-4-4l4-5 4 5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".6"/><path d="M-5-9h4l-2 5z" fill="#fff" opacity=".7"/></g>`;
    const spark = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-6C.6-1.2 1.2-.6 6 0 1.2.6.6 1.2 0 6-.6 1.2-1.2.6-6 0-1.2-.6-.6-1.2 0-6z" fill="#fff"/>`;
    const defs = `<defs><linearGradient id="${u}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="${col}"/><stop offset="1" stop-color="${col}" stop-opacity=".75"/></linearGradient>
      <radialGradient id="${u}h"><stop offset="0" stop-color="${col}" stop-opacity=".55"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>
      <linearGradient id="${u}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b07a43"/><stop offset="1" stop-color="#6b4220"/></linearGradient>
      <linearGradient id="${u}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b6cff"/><stop offset="1" stop-color="#4a2fb8"/></linearGradient>
      <linearGradient id="${u}o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe089"/><stop offset="1" stop-color="#d89a2b"/></linearGradient></defs>`;
    const halo = (r) => `<ellipse cx="60" cy="56" rx="${r}" ry="${r * .8}" fill="url(#${u}h)"/>`;
    const sh = (w) => `<ellipse cx="60" cy="90" rx="${w}" ry="4.5" fill="#000" opacity=".35"/>`;
    let b = '';
    if (tier <= 0) b = halo(34) + sh(20) + g(52, 30, .9, -15) + g(66, 28, 1, 12) +
      `<path d="M44 44c-6 10-8 22-2 34 4 9 32 9 36 0 6-12 4-24-2-34z" fill="url(#${u}s)" stroke="#2a1a70" stroke-width="1.5"/><path d="M42 40h36l-3 7H45z" fill="#6d52e8" stroke="#2a1a70" stroke-width="1.5"/><path d="M47 58c3 8 3 16 0 22" stroke="#fff" stroke-opacity=".18" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M60 47v8" stroke="#ffd36b" stroke-width="2.4" stroke-linecap="round"/><circle cx="60" cy="57" r="2.6" fill="#ffd36b"/>` + spark(80, 26, .8);
    else if (tier === 1) b = halo(40) + sh(28) + g(46, 26, 1, -20) + g(60, 20, 1.15, 0) + g(74, 27, 1, 18) + g(53, 33, .8, 10) + g(68, 34, .8, -8) +
      `<path d="M36 46c-9 12-10 26-3 37 6 8 48 8 54 0 7-11 6-25-3-37z" fill="url(#${u}s)" stroke="#2a1a70" stroke-width="1.6"/><path d="M34 41q26-8 52 0l-4 8q-22-6-44 0z" fill="#6d52e8" stroke="#2a1a70" stroke-width="1.5"/><path d="M42 60c2 10 2 18-1 24" stroke="#fff" stroke-opacity=".18" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="54" y="60" width="12" height="12" rx="3" fill="#ffd36b" stroke="#8a5a12" stroke-width="1.2"/>` + g(30, 86, .7, -30) + g(90, 85, .75, 25) + spark(86, 18, .9) + spark(34, 22, .6);
    else if (tier === 2) b = halo(46) + sh(36) +
      `<path d="M28 50V32q32-18 64 0v18z" fill="url(#${u}c)" stroke="#3a210b" stroke-width="1.6"/><path d="M28 32q32-18 64 0" fill="none" stroke="url(#${u}o)" stroke-width="4"/><path d="M34 46V30M86 46V30" stroke="url(#${u}o)" stroke-width="5"/><path d="M34 44h52" stroke="#000" stroke-opacity=".35" stroke-width="6"/>` +
      g(44, 40, 1, -15) + g(58, 36, 1.2, 5) + g(73, 39, 1.05, 20) + g(50, 46, .9, 0) + g(66, 46, .9, -10) +
      `<rect x="26" y="48" width="68" height="38" rx="4" fill="url(#${u}c)" stroke="#3a210b" stroke-width="1.6"/><path d="M26 58h68" stroke="#3a210b" stroke-width="1.4"/><rect x="26" y="48" width="68" height="5" fill="url(#${u}o)"/><rect x="34" y="48" width="7" height="38" fill="url(#${u}o)" opacity=".9"/><rect x="79" y="48" width="7" height="38" fill="url(#${u}o)" opacity=".9"/><rect x="54" y="56" width="12" height="13" rx="2.5" fill="url(#${u}o)" stroke="#7a4d10" stroke-width="1.2"/><circle cx="60" cy="62" r="2" fill="#5a3508"/>` + spark(92, 26, 1) + spark(28, 30, .7);
    else if (tier === 3) b = halo(52) + sh(44) +
      `<path d="M18 88q6-26 22-32 10-12 20-12t20 12q16 6 22 32z" fill="${col}" opacity=".25"/>` +
      [[26, 82, .9, -20], [40, 80, 1, 10], [56, 82, 1, -5], [72, 81, 1, 15], [88, 82, .9, -12], [96, 86, .7, 30], [32, 70, 1, 8], [48, 68, 1.1, -14], [66, 68, 1.1, 12], [84, 70, 1, -6], [40, 57, 1, 18], [58, 54, 1.2, -4], [76, 57, 1, 10], [50, 44, 1, -12], [68, 44, 1, 14]].map(a => g(...a)).join('') +
      g(59, 30, 1.7, 0) + `<path d="M48 18l3-8 4 7 5-9 5 9 4-7 3 8z" fill="url(#${u}o)" stroke="#7a4d10" stroke-width="1.2" stroke-linejoin="round"/>` + spark(90, 34, 1.1) + spark(26, 44, .8) + spark(78, 16, .7);
    else b = halo(58) +
      `<path d="M4 92 36 44l10 10 14-34 16 30 10-8 30 50z" fill="${col}" opacity=".22"/>` +
      [[14, 86, .9, 10], [28, 86, 1, -15], [44, 86, 1, 8], [60, 86, 1, -6], [76, 86, 1, 12], [92, 86, 1, -10], [106, 86, .9, 20], [22, 74, 1, -8], [38, 73, 1.1, 14], [54, 72, 1.1, -10], [70, 72, 1.1, 6], [86, 73, 1.05, -14], [100, 76, .9, 18], [32, 60, 1, 12], [48, 59, 1.1, -6], [64, 58, 1.15, 10], [80, 60, 1, -12], [92, 64, .9, 6], [42, 47, 1, -16], [58, 45, 1.1, 8], [74, 47, 1, -8], [52, 34, 1, 12], [66, 34, 1, -10]].map(a => g(...a)).join('') +
      g(59, 22, 1.7, 0) + spark(98, 34, 1.2) + spark(18, 46, 1) + spark(84, 12, .8) + spark(36, 22, .7);
    return `<svg class="wi" viewBox="0 0 120 100" xmlns="http://www.w3.org/2000/svg">${defs}${b}</svg>`;
  }
  const CSS = `
  #wa-btn{position:fixed;left:16px;bottom:16px;z-index:2147483000;display:none;align-items:center;gap:8px;height:42px;padding:0 16px 0 12px;border:0;border-radius:12px;cursor:pointer;font:800 14px Rubik,system-ui,sans-serif;letter-spacing:.4px;color:#1a0d02;background:linear-gradient(180deg,#ffb04a,#ff7a1a);box-shadow:0 8px 22px rgba(0,0,0,.4)}
  #wa-btn.on{display:flex}#wa-btn svg,#wa svg:not(.wi){width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  #wa-back{position:fixed;left:16px;top:16px;z-index:2147483000;display:none;align-items:center;gap:6px;height:38px;padding:0 14px 0 10px;border-radius:11px;background:rgba(12,14,24,.88);border:1px solid rgba(255,255,255,.14);color:#fff;text-decoration:none;font:800 13px Rubik,Nunito,system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.4)}#wa-back.on{display:flex}#wa-back:hover{background:rgba(30,34,52,.95)}#wa-back svg{width:16px;height:16px;fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
  #wa{position:fixed;inset:0;z-index:2147483001;display:none;place-items:center;background:rgba(4,5,10,.9);font-family:Rubik,system-ui,sans-serif;color:#eef0f8}
  #wa.on{display:grid}#wa .bx{position:relative;width:min(900px,95vw);max-height:94vh;overflow:auto;padding:26px 26px 20px;border-radius:22px;background:radial-gradient(ellipse at 50% -10%,rgba(56,230,255,.14),transparent 55%),linear-gradient(180deg,#151827,#0d0f19);border:1px solid rgba(255,255,255,.08);box-shadow:0 50px 100px rgba(0,0,0,.65)}
  #wa .hd{display:flex;align-items:center;gap:14px;margin-bottom:18px;padding-right:40px}#wa .hd .hi{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(135deg,var(--wc),#7b4dff);color:#06121a;box-shadow:0 8px 24px rgba(56,230,255,.3)}#wa .hd .hi svg{width:26px;height:26px;stroke-width:2.2}
  #wa h2{margin:0;font:900 italic 26px/1 Rubik,Nunito,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.5px}#wa .hd small{display:block;margin-top:5px;color:#8d93ad;font-size:13px}
  #wa p{margin:0 0 12px;color:#9aa0b8;font-size:14px;line-height:1.5}
  #wa .x{position:absolute;top:16px;right:16px;width:38px;height:38px;border:0;border-radius:11px;background:rgba(255,255,255,.05);color:#9aa0b8;cursor:pointer;display:grid;place-items:center}#wa .x:hover{background:rgba(255,255,255,.1);color:#fff}
  #wa .acc{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06);margin-bottom:16px;font-size:14px}#wa .acc b{flex:1}
  #wa .acc .ic{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:linear-gradient(135deg,#7c5cff,#4fa3ff)}
  #wa .lk{background:none;border:0;color:var(--wc);font:700 13px Rubik,Nunito,system-ui,sans-serif;cursor:pointer}
  #wa .lg{padding:16px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.07);margin-bottom:16px}
  #wa .frm{display:grid;grid-template-columns:1fr 1fr auto auto;gap:8px;margin-bottom:6px}
  #wa input{min-width:0;height:46px;padding:0 13px;border-radius:11px;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.35);color:#fff;font:500 15px Rubik,Nunito,system-ui,sans-serif;outline:0}#wa input:focus{border-color:var(--wc);box-shadow:0 0 0 3px rgba(56,230,255,.15)}
  #wa .b{height:46px;padding:0 18px;border:0;border-radius:11px;font:900 italic 14px Rubik,Nunito,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.4px;cursor:pointer;color:#06121a;background:linear-gradient(180deg,#7ff1ff,var(--wc));box-shadow:0 6px 18px rgba(56,230,255,.25);transition:filter .15s,transform .15s}#wa .b:hover{filter:brightness(1.1)}#wa .b:active{transform:scale(.97)}
  #wa .b.g{background:#22263b;color:#fff;border:1px solid rgba(255,255,255,.12);box-shadow:none}#wa .b[disabled]{opacity:.5;cursor:default}
  #wa .err{min-height:18px;color:#ff7a7a;font:600 13px Rubik,Nunito,system-ui,sans-serif}
  #wa .fg{display:inline-block;color:var(--wc);font:700 13px Rubik,Nunito,system-ui,sans-serif;text-decoration:none}#wa .fg:hover{text-decoration:underline}
  #wa .pk{display:grid;grid-template-columns:repeat(var(--n,4),1fr);gap:12px}
  #wa .p{position:relative;display:flex;flex-direction:column;border-radius:16px;overflow:hidden;background:linear-gradient(180deg,#1b1e30,#141625);border:1px solid rgba(255,255,255,.08);transition:transform .2s cubic-bezier(.2,.8,.2,1),border-color .2s,box-shadow .2s;cursor:pointer}
  #wa .p:hover,#wa .p.hl{transform:translateY(-4px);border-color:var(--wc);box-shadow:0 18px 40px rgba(0,0,0,.5),0 0 30px -8px var(--wc)}
  #wa .p .art{position:relative;aspect-ratio:6/5;background:radial-gradient(ellipse at 50% 60%,rgba(56,230,255,.18),transparent 65%),linear-gradient(135deg,#0d3346,#1d0c3d)}
  #wa .p .art svg.wi{position:absolute;inset:8% 6% 2%;width:88%;height:90%;fill:initial;stroke:initial;filter:drop-shadow(0 8px 14px rgba(0,0,0,.45));transition:transform .3s cubic-bezier(.2,.8,.2,1)}#wa .p:hover svg.wi{transform:scale(1.06) translateY(-2px)}
  #wa .p .tg{position:absolute;top:10px;left:10px;z-index:1;padding:4px 9px;border-radius:7px;font:900 italic 10.5px Rubik,Nunito,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.6px;color:#1a0d02;background:linear-gradient(180deg,#ffe08a,#f0a93a)}#wa .p .tg.best{color:#fff;background:linear-gradient(135deg,#ff3d6e,#b44dff)}
  #wa .p .bd{padding:12px 13px 13px;display:flex;flex-direction:column;gap:4px;flex:1}
  #wa .p .nm{font:900 italic 13.5px/1.15 Rubik,Nunito,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.3px;color:#fff}
  #wa .p .q{display:flex;align-items:center;gap:6px;font:900 20px Rubik,Nunito,system-ui,sans-serif;color:var(--wc)}#wa .p .q svg{width:17px;height:17px}
  #wa .p .bn{font:700 12px Rubik,Nunito,system-ui,sans-serif;color:#ffd36b}
  #wa .p .b{margin-top:auto;width:100%;height:42px;font-size:15px}
  #wa .sec{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:16px;color:#6f7590;font-size:12.5px;text-align:center}#wa .sec svg{width:14px;height:14px;flex:none}
  #wa-t{position:fixed;left:50%;top:22px;transform:translate(-50%,-20px);opacity:0;z-index:2147483002;padding:12px 18px;border-radius:12px;background:#22263b;border:1px solid rgba(255,255,255,.1);color:#fff;font:700 14px Rubik,Nunito,system-ui,sans-serif;transition:.25s;pointer-events:none}#wa-t.on{opacity:1;transform:translate(-50%,0)}
  @media (max-width:860px){#wa .pk{grid-template-columns:repeat(3,1fr)}}@media (max-width:700px){#wa .pk{grid-template-columns:repeat(2,1fr)}#wa .frm{grid-template-columns:1fr 1fr}#wa .frm input{grid-column:1/-1}#wa .bx{padding:20px 14px}#wa h2{font-size:21px}}`;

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
        FR = isFR(); const msg = FR ? `Merci ! +${n.toLocaleString('fr-CA')} ${d.monnaie} dans ton jeu.` : `+${n.toLocaleString('en-CA')} ${mon(d.monnaie)} ${T.merci}`; let r;
        try { r = W.cfg.crediter(n, d.monnaie); } catch (e) { console.error(e); }
        if (r === 'recharger') { try { sessionStorage.setItem('wa-msg', msg); } catch (e) { } location.reload(); return n; }
        toast(msg);
      }
      return n;
    } catch (e) { return 0; }
  }
  const monNom = () => W.cfg.monnaie || W.monnaie;
  const PACK_EN = [[/^pochette/i, 'Pouch'], [/^sac/i, 'Bag'], [/^coffre/i, 'Chest'], [/^tr[ée]sor/i, 'Treasure'], [/^montagne/i, 'Mountain'], [/^poign[ée]e/i, 'Handful'], [/^caisse/i, 'Crate'], [/^bourse/i, 'Purse']];
  const nomPack = p => { if (!p.nom) return ''; if (FR) return p.nom.replace(/gemmes/i, monNom()); const e = PACK_EN.find(([r]) => r.test(p.nom)); return e ? e[1] + ' of ' + mon(monNom()) : ''; };
  function render() {
    FR = isFR();
    const bx = document.querySelector('#wa .bx'); readS(); const M = monNom();
    const acc = W.S.jeton
      ? `<div class="acc"><span class="ic">${ICON.user}</span><b>${esc(W.S.nom)}</b><button class="lk" data-a="out">${t('Changer de compte', 'Changer de compte')}</button></div>`
      : `<div class="lg"><p>${t('intro', 'Connecte-toi avec ton compte Walax Games (le même que sur le site) pour acheter.')}</p><div class="frm"><input id="wa-n" maxlength="254" placeholder="${FR ? 'Nom de joueur ou courriel' : 'Player name or email'}" autocomplete="username"><input id="wa-p" type="password" maxlength="100" placeholder="${t('Mot de passe', 'Mot de passe')}" autocomplete="current-password"><button class="b g" data-a="in">${t('Connexion', 'Connexion')}</button><button class="b" data-a="new">${t('Créer un compte', 'Créer un compte')}</button></div><div class="err" id="wa-e"></div><a class="fg" href="${ORIGIN}/?oubli" target="_blank" rel="noopener">${FR ? t('oubli', 'Mot de passe oublié ?') : 'Forgot your password?'}</a></div>`;
    const ent = W.packs ? Object.entries(W.packs) : [];
    const packs = ent.length ? ent.map(([id, p], i) => {
      const tag = i === ent.length - 1 && ent.length > 2 ? `<span class="tg best">${FR ? 'Meilleure valeur' : 'Best value'}</span>` : i === 1 ? `<span class="tg">${FR ? 'Populaire' : 'Popular'}</span>` : '';
      return `<div class="p ${W.hl === id ? 'hl' : ''}" data-p="${id}">${tag}<div class="art">${illus(Math.round(i * 4 / Math.max(1, ent.length - 1)), W.cfg.couleur)}</div><div class="bd">
        <div class="nm">${esc(nomPack(p) || (p.runes + p.bonus).toLocaleString('fr-CA') + ' ' + mon(M))}</div>
        <div class="q">${ICON.gem}${(p.runes + p.bonus).toLocaleString('fr-CA')}</div>${p.bonus ? `<div class="bn">+${p.bonus.toLocaleString('fr-CA')} ${t('offertes', 'offertes')}</div>` : ''}
        <button class="b" ${W.actif ? '' : 'disabled'}>${W.actif ? prix(p.cents) : t('Bientôt', 'Bientôt')}</button></div></div>`;
    }).join('') : `<p>${t('Chargement des offres…', 'Chargement des offres…')}</p>`;
    bx.style.setProperty('--wc', W.cfg.couleur || '#38e6ff');
    bx.innerHTML = `<button class="x" data-a="x">${ICON.x}</button><div class="hd"><span class="hi">${ICON.gem}</span><div><h2>${FR ? 'Boutique ' + (/^[aeiouéèêh]/i.test(M) ? "d'" : 'de ') + esc(M) : esc(mon(M)).replace(/^./, c => c.toUpperCase()) + ' shop'}</h2><small>${FR ? 'Plus le pack est gros, plus tu en as pour ton argent.' : 'Bigger packs give you more for your money.'}</small></div></div>${acc}<div class="pk" style="--n:${Math.min(5, Math.max(1, ent.length))}">${packs}</div><div class="sec">${ICON.lock} ${FR ? `Paiement sécurisé par Stripe. Tes ${esc(M)} arrivent dans le jeu quelques secondes après le paiement.` : T.secure.replace('{m}', esc(mon(M)))}</div>`;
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
    W.attente = Date.now(); const win = window.open('', '_blank'); btn = (btn && btn.querySelector && btn.querySelector('.b')) || btn; if (btn) { btn.disabled = true; btn.textContent = t('Ouverture…', 'Ouverture…'); }
    try {
      const retour = location.origin + location.pathname;
      const d = await api('acheter', { jeu: W.cfg.jeu, pack, retour });
      if (win) win.location.href = d.url; else location.href = d.url;
      toast(t('reviens', 'Termine le paiement dans le nouvel onglet, puis reviens ici.'));
    } catch (e) { if (win) win.close(); toast(e.message); }
    setTimeout(render, 1500);
  }
  // ouvrir() : la boutique ; ouvrir('p2') : met ce pack en avant (et lance le paiement direct si le joueur est connecté)
  function ouvrir(pack) {
    document.getElementById('wa').classList.add('on'); if (document.exitPointerLock) try { document.exitPointerLock(); } catch (e) { }
    W.hl = typeof pack === 'string' ? pack : null; render(); readS();
    if (W.hl && W.S.jeton && W.actif && W.packs && W.packs[W.hl]) acheter(W.hl, document.querySelector('#wa [data-p="' + W.hl + '"]'));
  }
  function fermer() { document.getElementById('wa').classList.remove('on'); }

  // ---------- temps de jeu pour le profil Walax (niveau) : compté seulement quand l'onglet est visible et actif ----------
  // Rangé dans localStorage, envoyé par le portail à sa prochaine ouverture : aucune requête pendant la partie.
  let chronoOn = false;
  function chrono(jeu) {
    if (chronoOn || PORTAIL || !/^[a-z0-9_-]{1,24}$/.test(jeu || '')) return; chronoOn = true;
    let act = Date.now(); ['pointerdown', 'keydown', 'mousemove', 'touchstart', 'wheel'].forEach(e => addEventListener(e, () => { act = Date.now(); }, { passive: true, capture: true }));
    setInterval(() => {
      if (document.hidden || !document.hasFocus() || Date.now() - act > 5 * 60e3) return;   // absent depuis 5 min : on ne compte plus
      try { const a = JSON.parse(localStorage.getItem('walax-temps-att') || '{}'); a[jeu] = (a[jeu] || 0) + 15; localStorage.setItem('walax-temps-att', JSON.stringify(a)); } catch (e) { }
    }, 15000);
  }
  // un jeu peut débloquer un succès du site : WalaxAchats.succes('v_...') (il apparaît sur le profil à la prochaine visite)
  function succes(id) { try { const a = JSON.parse(localStorage.getItem('walax-succes-att') || '[]'); if (!a.includes(id)) { a.push(String(id).slice(0, 30)); localStorage.setItem('walax-succes-att', JSON.stringify(a.slice(-50))); } } catch (e) { } }
  async function init(cfg) {
    W.cfg = Object.assign({ bouton: true }, cfg); if (ITCH) W.cfg.bouton = false;
    chrono(W.cfg.jeu);
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const ov = document.createElement('div'); ov.id = 'wa'; ov.setAttribute('translate', 'no'); ov.innerHTML = '<div class="bx"></div>'; document.body.appendChild(ov);
    const tw = document.createElement('div'); tw.id = 'wa-t'; tw.setAttribute('translate', 'no'); document.body.appendChild(tw);
    ov.addEventListener('mousedown', e => { if (e.target === ov) fermer(); });
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') fermer(); e.stopPropagation(); });
    ov.addEventListener('click', e => {
      const a = e.target.closest('[data-a]'), p = e.target.closest('[data-p]');
      if (p && !e.target.closest('[data-a]')) { if (p.querySelector('.b[disabled]')) return; return acheter(p.dataset.p, p); }
      if (!a) return; const k = a.dataset.a;
      if (k === 'x') fermer(); else if (k === 'in') login(false); else if (k === 'new') login(true); else if (k === 'out') { W.S = {}; saveS(); render(); }
    });
    if (W.cfg.bouton) {
      const b = document.createElement('button'); b.id = 'wa-btn'; b.setAttribute('translate', 'no'); b.innerHTML = ICON.gem + '<span>' + t('Acheter des', 'Acheter des') + ' ' + mon(W.cfg.monnaie || 'gemmes') + '</span>'; b.onclick = ouvrir; document.body.appendChild(b);
      // Jeu ouvert seul en pleine page depuis le site : petit bouton pour revenir à Walax Games (même visibilité que le bouton d'achat)
      let back = null;
      /* bouton « Walax Games » retiré : on cliquait dessus par erreur ; retour au site avec la flèche du navigateur */
      if (false) { back = document.createElement('a'); back.id = 'wa-back'; back.href = '../../'; back.setAttribute('translate', 'no'); back.innerHTML = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg><span>Walax Games</span>'; document.body.appendChild(back); }
      setInterval(() => { const L = isFR(); if (L !== b.__fr) { b.__fr = FR = L; b.querySelector('span').textContent = t('Acheter des', 'Acheter des') + ' ' + mon(W.cfg.monnaie || W.monnaie || 'gemmes'); } const vis = !document.pointerLockElement && !ov.classList.contains('on') && (!W.cfg.visible || W.cfg.visible()); b.classList.toggle('on', vis); if (back) back.classList.toggle('on', vis); }, 400);
    }
    // on ne vérifie au retour sur l'onglet que si un paiement a été lancé (moins de requêtes au serveur)
    addEventListener('focus', () => { if (W.attente && Date.now() - W.attente < 30 * 60e3 && Date.now() - W.last > 4000) reclamer(); });
    addEventListener('storage', e => { if (e.key === KEY) { readS(); if (ov.classList.contains('on')) render(); } });
    try { const ck = 'wa-packs-' + W.cfg.jeu; let d = null; try { const c = JSON.parse(localStorage.getItem(ck) || 'null'); if (c && Date.now() - c.t < 30 * 60e3) d = c.d; } catch (e) { } if (!d) { d = await api('packs?jeu=' + encodeURIComponent(W.cfg.jeu)); try { localStorage.setItem(ck, JSON.stringify({ t: Date.now(), d })); } catch (e) { } } W.packs = d.packs; W.monnaie = d.monnaie; W.actif = d.actif; const bt = document.getElementById('wa-btn'); if (bt) bt.querySelector('span').textContent = t('Acheter des', 'Acheter des') + ' ' + mon(W.cfg.monnaie || d.monnaie); } catch (e) { }
    try { const m = sessionStorage.getItem('wa-msg'); if (m) { sessionStorage.removeItem('wa-msg'); setTimeout(() => toast(m), 800); } } catch (e) { }
    setTimeout(reclamer, 1200);   // au lancement du jeu (seulement si connecté)
  }
  // ---------- Avertissement : le navigateur n'utilise pas la carte graphique (rendu logiciel = jeu à ~10 FPS) ----------
  function verifGPU() {
    try {
      if (sessionStorage.getItem('wa-gpu-vu')) return;
      const gl = document.createElement('canvas').getContext('webgl'); if (!gl) return;
      const ext = gl.getExtension('WEBGL_debug_renderer_info'); const r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
      try { const l = gl.getExtension('WEBGL_lose_context'); l && l.loseContext(); } catch (e) { }
      if (!/SwiftShader|Basic Render|llvmpipe|Software/i.test(r)) return;
      sessionStorage.setItem('wa-gpu-vu', '1');
      const d = document.createElement('div'); d.id = 'wa-gpu'; d.setAttribute('translate', 'no');
      d.innerHTML = FR
        ? '<b>Ton navigateur n\'utilise pas ta carte graphique</b><span>Le jeu va être très lent. Ferme complètement le navigateur et rouvre-le. Si ça continue : Paramètres du navigateur, Système, active « Utiliser l\'accélération graphique », puis redémarre l\'ordinateur.</span><button>OK</button>'
        : '<b>Your browser is not using your graphics card</b><span>The game will be very slow. Fully close and reopen your browser. If it continues: browser Settings, System, turn on "Use graphics acceleration", then restart your computer.</span><button>OK</button>';
      const st = document.createElement('style'); st.textContent = '#wa-gpu{position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:2147483002;width:min(560px,92vw);display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:14px;background:#2a0f16;border:1px solid #ff5a6e;color:#fff;font:500 13.5px/1.45 Rubik,Nunito,system-ui,sans-serif;box-shadow:0 16px 40px rgba(0,0,0,.5)}#wa-gpu b{font-size:15px}#wa-gpu span{color:#ffd9de}#wa-gpu button{align-self:flex-end;height:34px;padding:0 16px;border:0;border-radius:9px;background:#ff5a6e;color:#fff;font:800 13px Rubik,Nunito,system-ui,sans-serif;cursor:pointer}';
      document.head.appendChild(st); document.body.appendChild(d); d.querySelector('button').onclick = () => d.remove();
    } catch (e) { }
  }
  if (!PORTAIL) { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(verifGPU, 1500)); else setTimeout(verifGPU, 1500); }
  // ---------- Outils de développement (F12) : on les rend difficiles d'accès pendant le jeu ----------
  // Ce n'est PAS une vraie protection (un joueur décidé peut toujours les ouvrir par le menu du navigateur),
  // mais ça bloque les raccourcis, le clic droit, et cache le jeu tant que le panneau est ouvert en bas de l'écran.
  if (!PORTAIL) (function antiDevtools() {
    addEventListener('keydown', e => {
      const k = (e.key || '').toUpperCase(), c = e.ctrlKey || e.metaKey;
      if (k === 'F12' || (c && e.shiftKey && ['I', 'J', 'C', 'K'].includes(k)) || (c && k === 'U') || (e.metaKey && e.altKey && ['I', 'J', 'C'].includes(k))) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    // Raccourcis du navigateur pendant la partie (ex. Ctrl+Maj+A = recherche d'onglets en haut à gauche, qui met le jeu en pause) :
    // on les bloque tant que le joueur n'écrit pas dans un champ. Ctrl+R (recharger) et le zoom restent permis.
    addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = (e.key || '').toUpperCase(), champ = e.target && e.target.closest && e.target.closest('input,textarea,[contenteditable="true"]');
      if (champ && !e.shiftKey) return;
      if (['R', 'F5', '0', '-', '=', '+', 'CONTROL', 'SHIFT', 'META'].includes(k)) return;
      e.preventDefault();
    }, true);
    // plein écran : on garde aussi Ctrl+W, Ctrl+T, etc. pour le jeu (Chrome, Edge ; Échap maintenu pour sortir)
    document.addEventListener('fullscreenchange', () => { try { if (document.fullscreenElement) navigator.keyboard && navigator.keyboard.lock && navigator.keyboard.lock().catch(() => { }); else navigator.keyboard && navigator.keyboard.unlock && navigator.keyboard.unlock(); } catch (e) { } });
    addEventListener('contextmenu', e => { if (!e.target.closest || !e.target.closest('input,textarea')) e.preventDefault(); }, true);
    let ov = null;
    setInterval(() => {
      // zoom du navigateur estimé par la largeur (le panneau en bas ne change pas la largeur), pour ne pas se tromper à 125 % / 150 %
      const z = innerWidth > 0 ? outerWidth / innerWidth : 1;
      const ouvert = window.top === window && !document.fullscreenElement && z > .5 && z < 3 && (outerHeight - innerHeight * z) > 250;   // panneau ancré en bas
      if (ouvert && !ov) {
        try { document.pointerLockElement && document.exitPointerLock(); } catch (e) { }
        ov = document.createElement('div'); ov.id = 'wa-dt'; ov.setAttribute('translate', 'no');
        ov.innerHTML = '<div><b>' + (FR ? 'Outils de développement ouverts' : 'Developer tools are open') + '</b><span>' + (FR ? 'Ferme-les (F12) pour continuer à jouer.' : 'Close them (F12) to keep playing.') + '</span></div>';
        const st = document.createElement('style'); st.id = 'wa-dt-css'; st.textContent = '#wa-dt{position:fixed;inset:0;z-index:2147483003;display:grid;place-items:center;background:#07080d;color:#fff;font:500 15px Rubik,Nunito,system-ui,sans-serif;text-align:center}#wa-dt b{display:block;font:900 italic 24px Rubik,Nunito,system-ui,sans-serif;text-transform:uppercase;margin-bottom:8px}#wa-dt span{color:#9aa0b8}';
        document.head.appendChild(st); document.body.appendChild(ov);
      } else if (!ouvert && ov) { ov.remove(); ov = null; const st = document.getElementById('wa-dt-css'); st && st.remove(); }
    }, 1000);
  })();

  // Programme créateurs : quand un jeu vérifie ses achats itch.io depuis walaxgames.com, on joint la connexion Walax du joueur
  // pour que le serveur sache à quel compte (et donc à quel créateur) l'achat revient. Aucune requête en plus.
  if (!PORTAIL && window.fetch) {
    const f0 = window.fetch.bind(window);
    window.fetch = (u, o) => {
      try {
        const url = typeof u === 'string' ? u : u && u.url;
        if (url && /\/api\/itch\/reclamer/.test(url)) { const c = JSON.parse(localStorage.getItem('valhook_compte') || 'null');
          if (c && c.jeton) { o = Object.assign({}, o); const h = new Headers(o.headers || {}); if (!h.has('Authorization')) h.set('Authorization', 'Bearer ' + c.jeton); o.headers = h; } }
      } catch (e) { }
      return f0(u, o);
    };
  }

  // ---------- Pub en fin de partie (Google H5 Games Ads, adBreak) ----------
  // Le jeu appelle WalaxAchats.finPartie() quand une partie se termine (écran de fin, retour au menu).
  // Pub plein écran seulement aux pauses (règle Google), au plus une toutes les 3 minutes, jamais dans les 2 premières minutes.
  // Après une pub vue : carte « Joue sans pub : version PC gratuite sur itch.io ».
  // PUBS_JEU reste false tant que Google n'a pas accepté le site dans le programme H5 Games Ads.
  // Test avant l'approbation : ajouter ?pubtest à l'adresse du jeu (pubs factices de Google, data-adbreak-test).
  const PUBS_JEU = false;
  const ADS_CLIENT = 'ca-pub-6588358316206641';
  const SANS_PUB = { voxide: 'https://walax.itch.io/voxide' };
  const PUB = { pret: false, derniere: 0, debut: Date.now() };
  const pubTest = () => { try { return /[?&]pubtest\b/.test(location.search) || /[?&]pubtest\b/.test(window.top.location.search); } catch (e) { return /[?&]pubtest\b/.test(location.search); } };
  function pubPrep() {
    if (PUB.pret || PORTAIL || !(PUBS_JEU || pubTest())) return PUB.pret;
    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
    const sc = document.createElement('script'); sc.async = true; sc.crossOrigin = 'anonymous';
    sc.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADS_CLIENT;
    sc.dataset.adClient = ADS_CLIENT; if (pubTest()) sc.dataset.adbreakTest = 'on';
    document.head.appendChild(sc);
    try { adConfig({ preloadAdBreaks: 'on', sound: 'on' }); } catch (e) { }
    return PUB.pret = true;
  }
  function carteSansPub() {
    const url = W.cfg && SANS_PUB[W.cfg.jeu]; if (!url) return;
    let c = document.getElementById('wa-np'); if (c) c.remove();
    if (!document.getElementById('wa-np-css')) { const st = document.createElement('style'); st.id = 'wa-np-css'; st.textContent = '#wa-np{position:fixed;left:50%;bottom:22px;transform:translate(-50%,20px);opacity:0;z-index:2147483001;display:flex;align-items:center;gap:14px;width:min(520px,92vw);padding:14px 14px 14px 16px;border-radius:16px;background:#10131f;border:1px solid rgba(255,255,255,.12);color:#fff;font:500 13.5px/1.4 Rubik,Nunito,system-ui,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.55);transition:.35s}#wa-np.on{opacity:1;transform:translate(-50%,0)}#wa-np svg{flex:none;width:34px;height:34px;padding:7px;border-radius:10px;background:linear-gradient(135deg,#ff7a3d,#c63dff);fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#wa-np div{flex:1;min-width:0}#wa-np b{display:block;font-size:14.5px}#wa-np span{color:#a4abc4}#wa-np a{flex:none;height:36px;padding:0 14px;display:grid;place-items:center;border-radius:10px;background:#fff;color:#10131f;font:800 13px Rubik,Nunito,system-ui,sans-serif;text-decoration:none}#wa-np button{flex:none;width:28px;height:28px;border:0;border-radius:8px;background:rgba(255,255,255,.08);color:#fff;font:700 15px system-ui;cursor:pointer}'; document.head.appendChild(st); }
    c = document.createElement('div'); c.id = 'wa-np'; c.setAttribute('translate', 'no');
    c.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg><div><b>' + (FR ? 'Joue sans pub' : 'Play with no ads') + '</b><span>' + (FR ? 'Télécharge la version PC, gratuite sur itch.io.' : 'Get the free PC version on itch.io.') + '</span></div><a href="' + url + '" target="_blank" rel="noopener">' + (FR ? 'Télécharger' : 'Download') + '</a><button aria-label="Fermer">×</button>';
    document.body.appendChild(c); requestAnimationFrame(() => c.classList.add('on'));
    const off = () => { c.classList.remove('on'); setTimeout(() => c.remove(), 400); };
    c.querySelector('button').onclick = off; setTimeout(off, 12000);
  }
  // o.pause() / o.reprise() : facultatif, pour couper le son du jeu pendant la pub
  function finPartie(o) {
    o = o || {};
    if (!pubPrep()) return false;
    const now = Date.now(), test = pubTest();
    if (!test && (now - PUB.debut < 2 * 60e3 || now - PUB.derniere < 3 * 60e3)) return false;
    try { document.pointerLockElement && document.exitPointerLock(); } catch (e) { }
    PUB.derniere = now;
    try {
      adBreak({ type: 'next', name: 'fin-partie-' + ((W.cfg && W.cfg.jeu) || 'jeu'),
        beforeAd: () => { try { o.pause && o.pause(); } catch (e) { } },
        afterAd: () => { try { o.reprise && o.reprise(); } catch (e) { } },
        adBreakDone: info => { if (info && info.breakStatus === 'viewed') carteSansPub(); } });
    } catch (e) { return false; }
    return true;
  }
  if (!PORTAIL && (PUBS_JEU || pubTest())) { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', pubPrep); else pubPrep(); }

  window.WalaxAchats = { init, ouvrir, fermer, reclamer, illus, succes, finPartie, carteSansPub, itch: ITCH };
})();
