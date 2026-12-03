/* Yeet Express — casino card games: Blackjack (6 decks, S17, 3:2, insurance, even money, double, split ×4, late surrender,
   Perfect Pairs + 21+3 side bets) and Texas Hold'em No-Limit vs 3 AI (blinds, side pots, full hand ranking) */
(function () {
  const Y = window.Y, G = Y.game, P = Y.player, V = (x, y, z) => new THREE.Vector3(x, y, z); if (!G || !G.cardGames) return;
  const CZ = G.CZ, fmt = G.fmtM, $ = s => CZ.querySelector(s), $$ = s => [...CZ.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  /* ---------- cards ---------- */
  const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], SUITS = ['s', 'h', 'd', 'c'];
  const SUITP = { s: 'M12 2C9 6 3 9 3 14a4.5 4.5 0 0 0 7.6 3.2L9 22h6l-1.6-4.8A4.5 4.5 0 0 0 21 14c0-5-6-8-9-12z', h: 'M12 21s-9-5.6-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.4-9 12-9 12z', d: 'M12 2l8 10-8 10-8-10z', c: 'M12 2a4.3 4.3 0 0 0-3.6 6.7A4.3 4.3 0 1 0 10.8 16L9 22h6l-1.8-6a4.3 4.3 0 1 0 2.4-7.3A4.3 4.3 0 0 0 12 2z' };
  const suitSVG = s => `<svg viewBox="0 0 24 24" class="sv ${s}"><path d="${SUITP[s]}"/></svg>`;
  const red = s => s === 'h' || s === 'd';
  const RN = { J: 'V', Q: 'D', K: 'R', A: 'A' }; /* French indices: Valet, Dame, Roi */
  const rk = c => RN[c.r] || c.r;
  const seen = new WeakSet();
  function cardHTML(c, down, cls) {
    const fresh = c && !seen.has(c) && !(cls || '').includes('slot'); if (c) seen.add(c); cls = (cls || '') + (fresh ? ' deal' : '');
    if (down || !c) return `<div class="pc3 ${cls || ''}"><div class="in"><div class="bk"></div></div></div>`;
    const face = ['J', 'Q', 'K'].includes(c.r);
    return `<div class="pc3 ${red(c.s) ? 'red' : 'blk'} ${cls || ''}"><div class="in"><div class="fc"><div class="ix tl"><b>${rk(c)}</b>${suitSVG(c.s)}</div>${face ? `<div class="face"><b>${rk(c)}</b>${suitSVG(c.s)}</div>` : c.r === 'A' ? `<div class="ace">${suitSVG(c.s)}</div>` : `<div class="mid">${suitSVG(c.s)}</div>`}<div class="ix br"><b>${rk(c)}</b>${suitSVG(c.s)}</div></div><div class="bk"></div></div></div>`;
  }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const newDeck = n => { const d = []; for (let k = 0; k < n; k++) for (const s of SUITS) for (const r of RANKS) d.push({ r, s }); return shuffle(d); };
  const CHIPS = [[10, '#ecf0f1', '#2e86de'], [25, '#27ae60', '#ffffff'], [50, '#e74c3c', '#ffffff'], [100, '#1b1b1b', '#f2c14e'], [500, '#8e44ad', '#ffffff'], [1000, '#f2c14e', '#1b1b1b']];
  const chipBtn = (v, on) => { const c = CHIPS.find(x => x[0] === v); return `<button class="cz-ch ${on ? 'on' : ''}" data-cg="chip" data-v="${v}" style="--c:${c[1]};--e:${c[2]}"><b>${v >= 1000 ? '1K' : v}</b></button>`; };
  const stackHTML = v => { if (!v) return ''; let s = '', left = v, i = 0; for (const [cv, c, e] of CHIPS.slice().reverse()) while (left >= cv && i < 8) { s += `<i style="--c:${c};--e:${e};--k:${i}"></i>`; left -= cv; i++; } return `<div class="cstk">${s}<b>${fmt(v)}</b></div>`; };
  const balEl = () => { const b = CZ.querySelector('#czbal'); if (b) b.textContent = fmt(G.money); };

  /* ================= BLACKJACK ================= */
  const val = c => c.r === 'A' ? 11 : ['J', 'Q', 'K'].includes(c.r) ? 10 : +c.r;
  function total(cards) { let t = 0, a = 0; for (const c of cards) { t += val(c); if (c.r === 'A') a++; } while (t > 21 && a) { t -= 10; a--; } return { t, soft: a > 0 && t <= 21 }; }
  const isBJ = h => h.cards.length === 2 && total(h.cards).t === 21 && !h.split;
  const BJ = {
    hud(M) {
      CZ.dataset.k = 'bj'; M.g = { shoe: newDeck(6), cut: 0, bet: 0, pp: 0, t21: 0, chip: 25, phase: 'bet', hands: [], dealer: [], hole: true, act: 0, msg: 'Mise puis distribue', last: G.bjLast || null, busy: false, lock: false, ins: 0, log: [] };
      M.g.cut = Math.floor(M.g.shoe.length * .25);
      BJ.render(M);
    },
    draw(g) { if (g.shoe.length <= g.cut) { g.shoe = newDeck(6); g.cut = Math.floor(g.shoe.length * .25); g.msg = 'Nouveau sabot mélangé'; } return g.shoe.pop(); },
    render(M) {
      const g = M.g, bet = g.phase === 'bet';
      const handHTML = (h, i) => { const tt = total(h.cards); const lab = h.cards.length ? (isBJ(h) ? 'BLACKJACK' : tt.soft && tt.t < 21 ? (tt.t - 10) + ' / ' + tt.t : tt.t) : ''; return `<div class="bj-hand ${i === g.act && g.phase === 'play' ? 'act' : ''} ${h.res || ''}"><div class="cards">${h.cards.map((c, k) => cardHTML(c, false, h.dbl && k === 2 ? 'rot' : '')).join('')}</div>${lab !== '' ? `<div class="tot ${tt.t > 21 ? 'bust' : ''}">${lab}</div>` : ''}${stackHTML(h.bet)}${h.res ? `<div class="res ${h.res}">${{ win: 'GAGNÉ', lose: 'PERDU', push: 'ÉGALITÉ', bj: 'BLACKJACK 3:2', bust: 'SAUTÉ', sur: 'ABANDON' }[h.res]}</div>` : ''}</div>`; };
      const dt = total(g.hole ? g.dealer.slice(0, 1) : g.dealer);
      const h = g.hands[g.act], canDbl = g.phase === 'play' && h && h.cards.length === 2 && G.money >= h.bet && !h.splitAce, canSplit = g.phase === 'play' && h && h.cards.length === 2 && val(h.cards[0]) === val(h.cards[1]) && g.hands.length < 4 && G.money >= h.bet, canSur = g.phase === 'play' && g.hands.length === 1 && h && h.cards.length === 2 && !h.split;
      CZ.innerHTML = `<div class="cz-top"><div class="cz-t">BLACKJACK<small>${g.msg}</small></div><div class="cz-bal"><small>SOLDE</small><b id="czbal">${fmt(G.money)}</b></div></div>
      <div class="cg-table bj"><div class="cg-felt"><div class="cg-arc">LE BLACKJACK PAIE 3 POUR 2 · LE CROUPIER RESTE SUR TOUS LES 17 · L’ASSURANCE PAIE 2 POUR 1</div>
        <div class="cg-shoe"><i></i><span>${g.shoe.length} cartes</span></div>
        <div class="bj-dealer"><div class="who">CROUPIER</div><div class="cards">${g.dealer.map((c, k) => cardHTML(c, k === 1 && g.hole)).join('')}</div>${g.dealer.length ? `<div class="tot">${g.hole ? dt.t : (total(g.dealer).t > 21 ? 'SAUTÉ · ' : '') + total(g.dealer).t}</div>` : ''}</div>
        <div class="bj-hands">${g.hands.length ? g.hands.map(handHTML).join('') : `<div class="bj-spot"><button class="spot main" data-cg="spot" data-k="bet">${g.bet ? stackHTML(g.bet) : '<span>MISE</span>'}</button><div class="sides"><button class="spot side" data-cg="spot" data-k="pp">${g.pp ? stackHTML(g.pp) : '<span>PAIRE<br>PARFAITE</span>'}</button><button class="spot side" data-cg="spot" data-k="t21">${g.t21 ? stackHTML(g.t21) : '<span>21+3</span>'}</button></div></div>`}</div>
        ${g.side ? `<div class="bj-side">${g.side}</div>` : ''}
      </div></div>
      <div class="cg-bar">${bet ? `<div class="cg-rack">${CHIPS.map(c => chipBtn(c[0], c[0] === g.chip)).join('')}</div><div class="cg-acts"><button data-cg="clear">Effacer</button><button data-cg="rebet" ${g.last ? '' : 'disabled'}>Re-miser</button><button data-cg="x2">Doubler la mise</button></div><button class="cz-go" data-cg="deal" ${g.bet ? '' : 'disabled'}>DISTRIBUER<small>Espace</small></button><button class="cz-q" data-a="quit">Quitter <kbd>${Y.keyName(Y.set.keys.use)}</kbd></button>`
        : g.phase === 'ins' ? `<div class="cg-q">Le croupier montre un As. ${isBJ(g.hands[0]) ? 'Prendre l’argent égal (1:1) ?' : 'Prendre l’assurance (' + fmt(g.hands[0].bet / 2) + ', paie 2:1) ?'}</div><button class="cg-a ok" data-cg="ins1">${isBJ(g.hands[0]) ? 'Argent égal' : 'Assurance'}</button><button class="cg-a" data-cg="ins0">Non merci</button>`
        : g.phase === 'play' ? `<button class="cg-a hit" data-cg="hit">Tirer<small>T</small></button><button class="cg-a stand" data-cg="stand">Rester<small>R</small></button><button class="cg-a dbl" data-cg="dbl" ${canDbl ? '' : 'disabled'}>Doubler<small>D</small></button><button class="cg-a spl" data-cg="split" ${canSplit ? '' : 'disabled'}>Séparer<small>S</small></button><button class="cg-a sur" data-cg="sur" ${canSur ? '' : 'disabled'}>Abandonner<small>½ mise</small></button>`
        : g.phase === 'done' ? `<div class="cg-q">${g.sum || ''}</div><button class="cz-go" data-cg="again">REJOUER<small>Espace</small></button><button class="cz-q" data-a="quit">Quitter <kbd>${Y.keyName(Y.set.keys.use)}</kbd></button>` : `<div class="cg-q">${g.msg}</div>`}
        <details class="rt-help"><summary>Règles</summary><p>But : faire plus que le croupier sans dépasser 21. As = 1 ou 11, figures = 10. Blackjack (As + 10 en 2 cartes) paie 3:2. Le croupier tire jusqu’à 17 et reste sur tous les 17. Doubler : une seule carte, mise ×2. Séparer : une paire devient deux mains (jusqu’à 4 ; As séparés : une carte chacun). Abandonner : tu récupères la moitié de ta mise (avant toute autre action). Assurance : si le croupier montre un As, mise la moitié, payée 2:1 s’il a blackjack. Paire parfaite : paire mixte 6:1, de même couleur 12:1, parfaite 25:1. 21+3 (tes 2 cartes + carte du croupier) : couleur 5:1, suite 10:1, brelan 30:1, suite couleur 40:1, brelan assorti 100:1.</p></details></div>`;
    },
    async deal(M) {
      const g = M.g; if (!g.bet) return; g.busy = true; g.phase = 'deal'; g.hands = [{ cards: [], bet: g.bet }]; g.dealer = []; g.hole = true; g.side = ''; g.ins = 0; G.bjLast = { bet: g.bet, pp: g.pp, t21: g.t21 }; g.last = G.bjLast;
      const H = g.hands[0];
      for (const who of ['p', 'd', 'p', 'd']) { (who === 'p' ? H.cards : g.dealer).push(BJ.draw(g)); Y.sfx('draw'); BJ.render(M); await wait(380); }
      /* side bets */
      let sideTxt = [];
      if (g.pp) { const [a, b] = H.cards; let m = 0, n = ''; if (a.r === b.r) { if (a.s === b.s) { m = 25; n = 'Paire parfaite'; } else if (red(a.s) === red(b.s)) { m = 12; n = 'Paire de même couleur'; } else { m = 6; n = 'Paire mixte'; } } if (m) { G.money += g.pp * (m + 1); sideTxt.push(`<b>${n}</b> +${fmt(g.pp * (m + 1))}`); Y.sfx('coins'); } else sideTxt.push('Paire parfaite perdue'); }
      if (g.t21) { const cs = [H.cards[0], H.cards[1], g.dealer[0]]; const rs = cs.map(c => RANKS.indexOf(c.r)).sort((x, y) => x - y); const fl = cs.every(c => c.s === cs[0].s), tr = rs[0] === rs[2], st = (rs[1] === rs[0] + 1 && rs[2] === rs[1] + 1) || (rs[0] === 0 && rs[1] === 1 && rs[2] === 12); let m = 0, n = '';
        if (tr && fl) { m = 100; n = 'Brelan assorti'; } else if (st && fl) { m = 40; n = 'Suite couleur'; } else if (tr) { m = 30; n = 'Brelan'; } else if (st) { m = 10; n = 'Suite'; } else if (fl) { m = 5; n = 'Couleur'; }
        if (m) { G.money += g.t21 * (m + 1); sideTxt.push(`<b>21+3 : ${n}</b> +${fmt(g.t21 * (m + 1))}`); Y.sfx('coins'); } else sideTxt.push('21+3 perdu'); }
      g.side = sideTxt.join(' · '); balEl();
      const up = g.dealer[0];
      if (up.r === 'A') { g.phase = 'ins'; g.busy = false; g.msg = 'Assurance ?'; BJ.render(M); return; }
      await BJ.afterIns(M);
    },
    async afterIns(M) {
      const g = M.g, up = g.dealer[0], H = g.hands[0]; g.busy = true;
      const dBJ = total(g.dealer).t === 21;
      if ((up.r === 'A' || val(up) === 10) && dBJ) { g.hole = false; g.msg = 'Le croupier a blackjack'; Y.sfx('bad'); if (g.ins) { G.money += g.ins * 3; } H.res = isBJ(H) ? 'push' : 'lose'; if (H.res === 'push') G.money += H.bet; return BJ.finish(M); }
      if (g.ins) { g.msg = 'Pas de blackjack : assurance perdue'; }
      if (isBJ(H)) { if (g.evenMoney) { H.res = 'win'; G.money += H.bet * 2; } else { H.res = 'bj'; G.money += H.bet * 2.5; } g.hole = false; Y.sfx('jackpot'); return BJ.finish(M); }
      g.phase = 'play'; g.act = 0; g.busy = false; g.msg = 'À toi de jouer'; BJ.render(M);
    },
    async next(M) { const g = M.g; while (g.act < g.hands.length && (g.hands[g.act].done)) g.act++; if (g.act >= g.hands.length) return BJ.dealerPlay(M); const h = g.hands[g.act]; if (h.cards.length === 1) { h.cards.push(BJ.draw(g)); Y.sfx('draw'); if (h.splitAce) { h.done = true; BJ.render(M); await wait(400); g.act++; return BJ.next(M); } } BJ.render(M); },
    async act(M, a) {
      const g = M.g; if (g.phase !== 'play' || g.busy) return; const h = g.hands[g.act]; g.busy = true;
      if (a === 'hit') { h.cards.push(BJ.draw(g)); Y.sfx('draw'); const t = total(h.cards).t; if (t > 21) { h.done = true; h.res = 'bust'; Y.sfx('bad'); } else if (t === 21) h.done = true; }
      if (a === 'stand') { h.done = true; Y.sfx('click'); }
      if (a === 'dbl') { if (G.money < h.bet || h.cards.length !== 2) { g.busy = false; return; } G.money -= h.bet; h.bet *= 2; h.dbl = true; h.cards.push(BJ.draw(g)); Y.sfx('chip'); Y.sfx('draw'); h.done = true; if (total(h.cards).t > 21) { h.res = 'bust'; Y.sfx('bad'); } }
      if (a === 'split') { if (G.money < h.bet) { g.busy = false; return; } G.money -= h.bet; const c2 = h.cards.pop(); const ace = h.cards[0].r === 'A'; h.split = true; h.splitAce = ace; const nh = { cards: [c2], bet: h.bet, split: true, splitAce: ace }; g.hands.splice(g.act + 1, 0, nh); Y.sfx('chipStack'); h.cards.push(BJ.draw(g)); Y.sfx('draw'); if (ace) { h.done = true; } }
      if (a === 'sur') { if (g.hands.length !== 1 || h.cards.length !== 2) { g.busy = false; return; } h.res = 'sur'; h.done = true; G.money += h.bet / 2; g.hole = false; balEl(); g.busy = false; return BJ.finish(M); }
      balEl(); BJ.render(M); await wait(320); g.busy = false;
      if (h.done) { g.act++; await BJ.next(M); }
    },
    async dealerPlay(M) {
      const g = M.g; g.busy = true; g.phase = 'dealer'; g.hole = false; g.msg = 'Le croupier joue'; Y.sfx('draw'); BJ.render(M); await wait(650);
      const live = g.hands.some(h => h.res !== 'bust');
      if (live) while (total(g.dealer).t < 17) { g.dealer.push(BJ.draw(g)); Y.sfx('draw'); BJ.render(M); await wait(650); }
      const d = total(g.dealer).t;
      for (const h of g.hands) { if (h.res) continue; const t = total(h.cards).t; if (d > 21 || t > d) { h.res = 'win'; G.money += h.bet * 2; } else if (t === d) { h.res = 'push'; G.money += h.bet; } else h.res = 'lose'; }
      BJ.finish(M);
    },
    finish(M) {
      const g = M.g; g.phase = 'done'; g.busy = false; let staked = 0, back = 0;
      for (const h of g.hands) { staked += h.bet; back += h.res === 'win' ? h.bet * 2 : h.res === 'bj' ? h.bet * 2.5 : h.res === 'push' ? h.bet : h.res === 'sur' ? h.bet / 2 : 0; }
      const net = back - staked; G.stats.casino += net; if (net > 0) { Y.meta.st.casinoWin = (Y.meta.st.casinoWin || 0) + net; Y.sfx('win'); Y.sfx('coins'); } else if (net < 0) Y.sfx('stop');
      g.sum = net > 0 ? `Tu gagnes <b class="pos">+${fmt(net)}</b>` : net < 0 ? `Tu perds <b class="neg">${fmt(-net)}</b>` : 'Égalité : mise rendue'; g.msg = 'Main terminée';
      g.bet = 0; g.pp = 0; g.t21 = 0; g.evenMoney = false; balEl(); BJ.render(M);
    },
    click(M, b) {
      const g = M.g, k = b.dataset.cg;
      if (k === 'chip') { g.chip = +b.dataset.v; Y.sfx('chip'); BJ.render(M); return; }
      if (k === 'spot' && g.phase === 'bet') { const f = b.dataset.k; if (G.money < g.chip) { Y.sfx('bad'); return; } if (f !== 'bet' && g[f] + g.chip > Math.max(g.bet, 1) * 1) { g.msg = 'Mise annexe limitée à ta mise principale'; Y.sfx('bad'); BJ.render(M); return; } G.money -= g.chip; g[f] += g.chip; Y.sfx('chip'); BJ.render(M); return; }
      if (k === 'clear' && g.phase === 'bet') { G.money += g.bet + g.pp + g.t21; g.bet = g.pp = g.t21 = 0; Y.sfx('chipStack'); BJ.render(M); return; }
      if (k === 'x2' && g.phase === 'bet') { const n = g.bet + g.pp + g.t21; if (!n || G.money < n) { Y.sfx('bad'); return; } G.money -= n; g.bet *= 2; g.pp *= 2; g.t21 *= 2; Y.sfx('chip'); BJ.render(M); return; }
      if (k === 'rebet' && g.phase === 'bet' && g.last) { const L = g.last, n = L.bet + L.pp + L.t21; if (g.bet || G.money < n) { Y.sfx('bad'); return; } G.money -= n; Object.assign(g, { bet: L.bet, pp: L.pp, t21: L.t21 }); Y.sfx('chip'); BJ.render(M); return; }
      if (k === 'deal' && g.phase === 'bet') { BJ.deal(M); return; }
      if (k === 'again' && g.phase === 'done') { g.phase = 'bet'; g.hands = []; g.dealer = []; g.side = ''; g.msg = 'Mise puis distribue'; BJ.render(M); return; }
      if (k === 'ins1' || k === 'ins0') { const H = g.hands[0]; if (k === 'ins1') { if (isBJ(H)) g.evenMoney = true; else if (G.money >= H.bet / 2) { G.money -= H.bet / 2; g.ins = H.bet / 2; } } g.phase = 'deal'; BJ.render(M); BJ.afterIns(M); return; }
      if (['hit', 'stand', 'dbl', 'split', 'sur'].includes(k)) BJ.act(M, k);
    },
    logic(M, dt, go) {
      const g = M.g; if (!g) return;
      if (go) { if (g.phase === 'bet') BJ.deal(M); else if (g.phase === 'done') BJ.click(M, { dataset: { cg: 'again' } }); }
      if (g.phase === 'play' && !g.busy) { if (Y.pressed.KeyT) { Y.pressed.KeyT = false; BJ.act(M, 'hit'); } if (Y.pressed.KeyR) { Y.pressed.KeyR = false; BJ.act(M, 'stand'); } if (Y.pressed.KeyD) { Y.pressed.KeyD = false; BJ.act(M, 'dbl'); } if (Y.pressed.KeyS) { Y.pressed.KeyS = false; BJ.act(M, 'split'); } }
      g.lock = !(g.phase === 'bet' || g.phase === 'done');
    },
    leave(M) { const g = M.g; if (g && g.phase === 'bet') { G.money += g.bet + g.pp + g.t21; g.bet = g.pp = g.t21 = 0; } }
  };

  /* ================= TEXAS HOLD'EM ================= */
  const HN = ['Carte haute', 'Paire', 'Double paire', 'Brelan', 'Quinte', 'Couleur', 'Full', 'Carré', 'Quinte flush', 'Quinte flush royale'];
  function eval5(cs) { const r = cs.map(c => RANKS.indexOf(c.r)).sort((a, b) => b - a), cnt = {}; r.forEach(x => cnt[x] = (cnt[x] || 0) + 1); const grp = Object.entries(cnt).map(([k, v]) => [v, +k]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    const fl = cs.every(c => c.s === cs[0].s); let u = [...new Set(r)], st = -1; if (u.length === 5) { if (u[0] - u[4] === 4) st = u[0]; else if (u[0] === 12 && u[1] === 3) st = 3; }
    if (st >= 0 && fl) return [st === 12 ? 9 : 8, st]; if (grp[0][0] === 4) return [7, grp[0][1], grp[1][1]]; if (grp[0][0] === 3 && grp[1][0] === 2) return [6, grp[0][1], grp[1][1]];
    if (fl) return [5, ...r]; if (st >= 0) return [4, st]; if (grp[0][0] === 3) return [3, grp[0][1], ...grp.slice(1).map(g => g[1])]; if (grp[0][0] === 2 && grp[1][0] === 2) return [2, grp[0][1], grp[1][1], grp[2][1]]; if (grp[0][0] === 2) return [1, grp[0][1], ...grp.slice(1).map(g => g[1])]; return [0, ...r]; }
  const cmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };
  function best7(cs) { let best = null, bc = null; const n = cs.length; const rec = (st, pick) => { if (pick.length === 5) { const five = pick.map(i => cs[i]); const e = eval5(five); if (!best || cmp(e, best) > 0) { best = e; bc = five; } return; } for (let i = st; i <= n - (5 - pick.length); i++) rec(i + 1, pick.concat(i)); }; rec(0, []); return { v: best, cards: bc }; }
  function equity(hole, board, nOpp, sims) { let w = 0; const known = hole.concat(board); for (let s = 0; s < sims; s++) { const deck = newDeck(1).filter(c => !known.some(k => k.r === c.r && k.s === c.s)); const b = board.concat(deck.splice(0, 5 - board.length)); const me = best7(hole.concat(b)).v; let win = true, tie = false; for (let o = 0; o < nOpp; o++) { const oh = deck.splice(0, 2); const ov = best7(oh.concat(b)).v; const c = cmp(ov, me); if (c > 0) { win = false; break; } if (c === 0) tie = true; } if (win) w += tie ? .5 : 1; } return w / sims; }
  const BOTN = [['Margot', '#e84393', .55, .35], ['Le Requin', '#2e86de', .35, .7], ['Tonton Gus', '#f39c12', .7, .2], ['Sacha', '#16a085', .5, .5], ['La Baronne', '#8e44ad', .45, .6], ['Bob', '#c0392b', .65, .3]];
  const PK = {
    hud(M) { CZ.dataset.k = 'poker'; M.g = { phase: 'buy', seats: [], dealer: 0, pot: 0, board: [], deck: [], sb: 25, bb: 50, msg: 'Choisis ta cave', lock: false, raise: 0, logT: [] }; PK.render(M); },
    bot(i) { const b = BOTN[(Math.random() * BOTN.length) | 0]; return { name: b[0], col: b[1], loose: b[2], aggr: b[3], stack: 2500, bot: true, cards: [], bet: 0, inHand: true, allin: false, acted: false, last: '' }; },
    async start(M, buy) { const g = M.g; if (G.money < buy) return; G.money -= buy; const used = new Set(); const pick = () => { let b; do b = BOTN[(Math.random() * BOTN.length) | 0]; while (used.has(b[0])); used.add(b[0]); return { name: b[0], col: b[1], loose: b[2], aggr: b[3], stack: Math.max(1500, buy), bot: true, cards: [], bet: 0, inHand: true }; };
      g.seats = [{ name: 'Toi', col: '#ff8a1f', stack: buy, me: true, cards: [], bet: 0, inHand: true }, pick(), pick(), pick()]; g.dealer = (Math.random() * 4) | 0; g.phase = 'idle'; PK.newHand(M); },
    async newHand(M) {
      const g = M.g; g.seats.forEach(s => { if (s.bot && s.stack <= 0) { const nb = PK.bot(); Object.assign(s, nb); s.stack = Math.max(1500, g.seats[0].stack || 1500); g.msg = nb.name + ' s’installe à la table'; } });
      if (g.seats[0].stack <= 0) { g.phase = 'bust'; g.msg = 'Tu n’as plus de jetons'; PK.render(M); return; }
      g.busy = true; g.deck = newDeck(1); g.board = []; g.pot = 0; g.pots = null; g.win = null; g.dealer = (g.dealer + 1) % 4; g.seats.forEach(s => Object.assign(s, { cards: [], bet: 0, inHand: s.stack > 0, allin: false, acted: false, last: '', show: false, total: 0 }));
      const nx = i => { for (let k = 1; k <= 4; k++) { const j = (i + k) % 4; if (g.seats[j].inHand) return j; } return i; };
      const sbI = nx(g.dealer), bbI = nx(sbI); PK.post(g, sbI, g.sb, 'Petite blinde'); PK.post(g, bbI, g.bb, 'Grosse blinde'); g.cur = g.bb; g.minR = g.bb; g.phase = 'pre';
      for (let r = 0; r < 2; r++) for (let k = 1; k <= 4; k++) { const s = g.seats[(g.dealer + k) % 4]; if (s.inHand) s.cards.push(g.deck.pop()); }
      Y.sfx('draw'); PK.render(M); await wait(600); g.turn = nx(bbI); g.lastAgg = bbI; g.busy = false; PK.loop(M);
    },
    post(g, i, a, l) { const s = g.seats[i]; const v = Math.min(a, s.stack); s.stack -= v; s.bet += v; s.total += v; s.last = l; if (!s.stack) s.allin = true; },
    active(g) { return g.seats.filter(s => s.inHand); },
    async loop(M) {
      const g = M.g;
      while (true) {
        const act = PK.active(g); if (act.length === 1) return PK.award(M);
        const canAct = act.filter(s => !s.allin); const settled = act.every(s => s.allin || (s.acted && s.bet === g.cur));
        if (settled || canAct.length === 0 || (canAct.length === 1 && canAct[0].bet >= g.cur && canAct[0].acted)) { if (await PK.nextStreet(M)) return; continue; }
        const s = g.seats[g.turn]; if (!s.inHand || s.allin) { g.turn = (g.turn + 1) % 4; continue; }
        if (s.me) { g.wait = true; g.raise = Math.min(s.stack + s.bet, Math.max(g.cur + g.minR, g.bb)); PK.render(M); return; }
        g.busy = true; PK.render(M); await wait(650 + Math.random() * 500); PK.botAct(g, g.turn); Y.sfx(s.last.startsWith('Couché') ? 'click' : 'chip'); PK.render(M); g.turn = (g.turn + 1) % 4; g.busy = false;
      }
    },
    doAct(g, i, a, amt) { const s = g.seats[i], call = g.cur - s.bet; s.acted = true;
      if (a === 'fold') { s.inHand = false; s.last = 'Couché'; return; }
      if (a === 'check') { s.last = 'Parole'; return; }
      if (a === 'call') { const v = Math.min(call, s.stack); s.stack -= v; s.bet += v; s.total += v; s.last = v < call ? 'Tapis' : 'Suit'; if (!s.stack) s.allin = true; return; }
      if (a === 'raise') { const to = Math.min(amt, s.stack + s.bet); const add = to - s.bet; const inc = to - g.cur; if (inc >= g.minR) g.minR = inc; s.stack -= add; s.bet = to; s.total += add; g.cur = Math.max(g.cur, to); s.last = (s.stack ? (call ? 'Relance à ' : 'Mise ') + fmt(to) : 'Tapis ' + fmt(to)); if (!s.stack) s.allin = true; g.seats.forEach((o, j) => { if (j !== i && o.inHand && !o.allin) o.acted = false; }); s.acted = true; g.lastAgg = i; } },
    botAct(g, i) { const s = g.seats[i], call = g.cur - s.bet, opp = PK.active(g).length - 1; const eq = equity(s.cards, g.board, Math.max(1, opp), g.board.length ? 70 : 45); const potOdds = call / (g.pot + PK.bets(g) + call || 1); const r = Math.random();
      const strength = eq + (s.loose - .5) * .12 + (r - .5) * .1;
      if (call === 0) { if (strength > .62 - s.aggr * .1 || (r < s.aggr * .12)) { const amt = Math.round((g.pot + PK.bets(g)) * (.5 + r * .5) / 25) * 25 + g.cur; return PK.doAct(g, i, 'raise', Math.max(g.cur + g.minR, g.bb, Math.min(amt, s.stack + s.bet))); } return PK.doAct(g, i, 'check'); }
      if (strength < potOdds * .9 && !(r < s.aggr * .06)) return PK.doAct(g, i, 'fold');
      if (strength > .72 - s.aggr * .08 && s.stack > call) { const amt = g.cur + Math.max(g.minR, Math.round((g.pot + PK.bets(g)) * (.6 + r * .6) / 25) * 25); return PK.doAct(g, i, 'raise', Math.min(amt, s.stack + s.bet)); }
      return PK.doAct(g, i, 'call'); },
    bets: g => g.seats.reduce((a, s) => a + s.bet, 0),
    async nextStreet(M) {
      const g = M.g; g.pot += PK.bets(g); g.seats.forEach(s => { s.bet = 0; s.acted = false; if (s.inHand && !s.allin) s.last = ''; }); g.cur = 0; g.minR = g.bb; Y.sfx('chipStack');
      const nx = i => { for (let k = 1; k <= 4; k++) { const j = (i + k) % 4; if (g.seats[j].inHand) return j; } return i; };
      if (g.board.length === 5) { await PK.showdown(M); return true; }
      const n = g.board.length === 0 ? 3 : 1; g.deck.pop(); for (let k = 0; k < n; k++) g.board.push(g.deck.pop()); g.phase = ['flop', 'flop', 'flop', 'flop', 'turn', 'river'][g.board.length] || 'river'; Y.sfx('draw'); g.busy = true; PK.render(M); await wait(800); g.busy = false;
      g.turn = nx(g.dealer); const canAct = PK.active(g).filter(s => !s.allin); if (canAct.length <= 1) { PK.render(M); await wait(600); return PK.nextStreet(M); }
      return false;
    },
    async showdown(M) {
      const g = M.g; g.busy = true; g.phase = 'show'; const live = PK.active(g); live.forEach(s => { s.show = true; s.hv = best7(s.cards.concat(g.board)); }); PK.render(M); await wait(900);
      /* side pots by contribution */
      const all = g.seats.filter(s => s.total > 0), levels = [...new Set(all.map(s => s.total))].sort((a, b) => a - b); let prev = 0; const pots = [];
      for (const L of levels) { const amt = all.reduce((a, s) => a + Math.max(0, Math.min(s.total, L) - prev), 0); const elig = live.filter(s => s.total >= L); const lp = pots[pots.length - 1]; if (amt > 0 && elig.length && lp && lp.elig.length === elig.length) lp.amt += amt; else if (amt > 0 && elig.length) pots.push({ amt, elig }); else if (amt > 0 && pots.length) pots[pots.length - 1].amt += amt; prev = L; }
      const lines = [];
      pots.forEach((p, i) => { let best = null, ws = []; p.elig.forEach(s => { const c = best ? cmp(s.hv.v, best) : 1; if (c > 0) { best = s.hv.v; ws = [s]; } else if (c === 0) ws.push(s); }); const share = Math.floor(p.amt / ws.length); ws.forEach(w => { w.stack += share; w.won = true; }); lines.push(`${pots.length > 1 ? (i ? 'Pot annexe' : 'Pot principal') + ' · ' : ''}${ws.length === 1 && ws[0].me ? 'Tu gagnes' : ws.map(w => w.me ? 'toi' : w.name).join(' & ') + (ws.length > 1 ? ' partagent' : ' gagne')} ${fmt(p.amt)} · ${HN[best[0]]}`); });
      g.win = lines.join('<br>'); g.pot = 0; const me = g.seats[0]; Y.sfx(me.won ? 'win' : 'stop'); if (me.won) Y.sfx('coins'); g.phase = 'end'; g.busy = false; PK.render(M);
    },
    award(M) { const g = M.g; g.pot += PK.bets(g); g.seats.forEach(s => s.bet = 0); const w = PK.active(g)[0]; w.stack += g.pot; w.won = true; g.win = `${w.me ? 'Tu remportes' : w.name + ' remporte'} ${fmt(g.pot)} (tout le monde s’est couché)`; g.pot = 0; g.phase = 'end'; g.busy = false; Y.sfx(w.me ? 'win' : 'stop'); PK.render(M); },
    render(M) {
      const g = M.g, me = g.seats[0];
      if (g.phase === 'buy') { CZ.innerHTML = `<div class="cz-top"><div class="cz-t">TEXAS HOLD’EM<small>No-Limit · blindes 25 / 50</small></div><div class="cz-bal"><small>SOLDE</small><b id="czbal">${fmt(G.money)}</b></div></div>
        <div class="cg-table pk"><div class="cg-felt"><div class="pk-buy"><h3>Prends place à la table</h3><p>Tu joues contre 3 joueurs. Choisis combien de jetons tu apportes ; ils retournent dans ton solde quand tu te lèves entre deux mains.</p><div class="pk-bopts">${[1000, 2500, 5000, 10000].map(v => `<button class="cg-a ${G.money >= v ? '' : 'dis'}" data-cg="buy" data-v="${v}" ${G.money >= v ? '' : 'disabled'}>${fmt(v)}</button>`).join('')}${G.money > 0 && G.money < 1000 ? `<button class="cg-a" data-cg="buy" data-v="${Math.floor(G.money)}">Tout (${fmt(G.money)})</button>` : ''}</div></div></div></div>
        <div class="cg-bar"><button class="cz-q" data-a="quit">Quitter <kbd>${Y.keyName(Y.set.keys.use)}</kbd></button><details class="rt-help"><summary>Règles</summary><p>Chaque joueur reçoit 2 cartes cachées, puis 5 cartes communes arrivent : le flop (3), le turn (1) et la river (1), avec un tour d’enchères avant et après chacune. Fais la meilleure main de 5 cartes avec tes 2 cartes et les 5 du milieu. Ordre des mains : carte haute, paire, double paire, brelan, quinte, couleur, full, carré, quinte flush, quinte flush royale. Tu peux te coucher, parler (check), suivre, miser ou relancer (au moins la dernière relance), ou faire tapis. Les pots annexes sont calculés automatiquement.</p></details></div>`; return; }
      const seatPos = ['me', 'left', 'top', 'right'];
      const seat = (s, i) => `<div class="pk-seat ${seatPos[i]} ${g.turn === i && !['end', 'show'].includes(g.phase) && s.inHand ? 'turn' : ''} ${s.inHand ? '' : 'out'} ${s.won ? 'won' : ''}" style="--c:${s.col}"><div class="av">${s.name.slice(0, 1)}</div><div class="nm"><b>${s.name}</b><span>${fmt(s.stack)}</span></div>${g.dealer === i ? '<div class="btnD">D</div>' : ''}
        <div class="hole">${s.cards.map(c => cardHTML(c, !(s.me || s.show))).join('')}</div>${s.last ? `<div class="lst">${s.last}</div>` : ''}${s.bet ? `<div class="bet">${stackHTML(s.bet)}</div>` : ''}${s.show && s.hv ? `<div class="hv">${HN[s.hv.v[0]]}</div>` : ''}</div>`;
      const myTurn = g.wait && g.turn === 0 && me.inHand && !me.allin && !g.busy && !['end', 'show'].includes(g.phase); const call = g.cur - me.bet, pot = g.pot + PK.bets(g);
      const minR = Math.min(me.stack + me.bet, Math.max(g.cur + g.minR, g.bb)), maxR = me.stack + me.bet;
      const myHand = me.cards.length === 2 ? (g.board.length >= 3 ? HN[best7(me.cards.concat(g.board)).v[0]] : me.cards[0].r === me.cards[1].r ? 'Paire servie' : '') : '';
      CZ.innerHTML = `<div class="cz-top"><div class="cz-t">TEXAS HOLD’EM<small>${['pre', 'idle'].includes(g.phase) ? 'Pré-flop' : g.phase === 'flop' ? 'Flop' : g.phase === 'turn' ? 'Turn' : g.phase === 'river' ? 'River' : g.phase === 'show' ? 'Abattage' : g.phase === 'end' ? 'Fin de la main' : ''} · blindes 25 / 50</small></div><div class="cz-bal"><small>SOLDE HORS TABLE</small><b id="czbal">${fmt(G.money)}</b></div></div>
      <div class="cg-table pk"><div class="cg-felt oval"><div class="pk-logo">YEET HOLD’EM</div>
        <div class="pk-board">${[0, 1, 2, 3, 4].map(k => g.board[k] ? cardHTML(g.board[k], false) : '<div class="pc3 slot"></div>').join('')}</div>
        ${g.win ? `<div class="pk-win">${g.win}</div>` : `<div class="pk-pot">POT <b>${fmt(pot)}</b></div>`}
        ${g.seats.map(seat).join('')}${myHand && !g.win ? `<div class="pk-my">${myHand}</div>` : ''}</div></div>
      <div class="cg-bar">${g.phase === 'bust' ? `<div class="cg-q">Tu n’as plus de jetons.</div><button class="cz-q" data-a="quit">Quitter <kbd>${Y.keyName(Y.set.keys.use)}</kbd></button>` : g.phase === 'end' ? `<button class="cz-go" data-cg="next">MAIN SUIVANTE<small>Espace</small></button><button class="cg-a" data-cg="cash">Se lever (${fmt(me.stack)})</button>` :
        myTurn ? `<button class="cg-a fold" data-cg="fold">Se coucher<small>F</small></button>${call ? `<button class="cg-a call" data-cg="call">Suivre ${fmt(Math.min(call, me.stack))}<small>C</small></button>` : `<button class="cg-a call" data-cg="check">Parole<small>C</small></button>`}
          ${maxR > g.cur ? `<div class="pk-raise"><div class="pk-pre"><button data-cg="pre" data-v="${Math.max(minR, Math.round(g.cur + pot * .5))}">½ pot</button><button data-cg="pre" data-v="${Math.max(minR, Math.round(g.cur + pot * .75))}">¾ pot</button><button data-cg="pre" data-v="${Math.max(minR, Math.round(g.cur + pot))}">Pot</button></div><input type="range" id="pkR" min="${minR}" max="${maxR}" step="25" value="${Math.min(maxR, Math.max(minR, g.raise))}"><button class="cg-a raise" data-cg="raise">${g.cur ? 'Relancer à' : 'Miser'} <b id="pkRv">${fmt(Math.min(maxR, Math.max(minR, g.raise)))}</b></button></div><button class="cg-a allin" data-cg="allin">Tapis ${fmt(maxR)}</button>` : ''}`
        : `<div class="cg-q">${me.inHand ? (me.allin ? 'Tu es à tapis' : 'Les autres réfléchissent…') : 'Tu t’es couché'}</div>`}</div>`;
      const rr = CZ.querySelector('#pkR'); if (rr) rr.oninput = () => { g.raise = +rr.value; const e = CZ.querySelector('#pkRv'); if (e) e.textContent = fmt(+rr.value); };
    },
    async click(M, b) {
      const g = M.g, k = b.dataset.cg;
      if (k === 'buy') return PK.start(M, +b.dataset.v);
      if (k === 'next' && g.phase === 'end') return PK.newHand(M);
      if (k === 'cash' && g.phase === 'end') { G.money += g.seats[0].stack; g.seats[0].stack = 0; g.phase = 'buy'; g.seats = []; Y.sfx('coins'); return PK.render(M); }
      if (!(g.wait && g.turn === 0) || g.busy) return; const me = g.seats[0];
      if (k === 'pre') { g.raise = Math.min(me.stack + me.bet, +b.dataset.v); return PK.render(M); }
      let a = null, amt = 0; if (k === 'fold') a = 'fold'; if (k === 'check') a = 'check'; if (k === 'call') a = 'call'; if (k === 'raise') { a = 'raise'; amt = Math.max(g.raise, Math.min(me.stack + me.bet, g.cur + g.minR)); } if (k === 'allin') { a = 'raise'; amt = me.stack + me.bet; }
      if (!a) return; g.wait = false; PK.doAct(g, 0, a, amt); Y.sfx(a === 'fold' ? 'click' : 'chip'); g.turn = 1; PK.render(M); PK.loop(M);
    },
    logic(M, dt, go) { const g = M.g; if (!g) return; g.lock = !(g.phase === 'buy' || g.phase === 'end' || g.phase === 'bust');
      if (go && g.phase === 'end') PK.newHand(M);
      if (g.wait && g.turn === 0 && !g.busy) { if (Y.pressed.KeyF) { Y.pressed.KeyF = false; PK.click(M, { dataset: { cg: 'fold' } }); } if (Y.pressed.KeyC) { Y.pressed.KeyC = false; PK.click(M, { dataset: { cg: g.cur - g.seats[0].bet ? 'call' : 'check' } }); } } },
    leave(M) { const g = M.g; if (g && g.seats && g.seats[0] && (g.phase === 'end' || g.phase === 'buy' || g.phase === 'bust')) { G.money += g.seats[0].stack || 0; g.seats[0].stack = 0; } }
  };
  /* exit locking for poker mid-hand */
  const PKwrap = PK;

  G.cardGames.bj = BJ; G.cardGames.poker = PKwrap;
  CZ.addEventListener('click', e => { const b = e.target.closest('[data-cg]'); if (!b || !G.mach || !G.cardGames[G.mach.kind] || b.disabled) return; Y.sfx('click'); G.cardGames[G.mach.kind].click(G.mach, b); });

  /* ---------- tables in the casino ---------- */
  const cx = 0, cz = -60;
  (Y.casino.dealers || []).forEach((d, i) => { const tx = cx - 13, tz = d.p.z; Y.addInter({ p: V(tx + 2.2, 1.1, tz), r: 2.8, ok: () => P.mode === 'walk' && !P.carry, label: () => 'Jouer au blackjack', act: () => G.startMachine('bj', { eye: V(tx + 2.75, 2.35, tz), look: V(tx + .1, .85, tz) }) }); });
  { const px = cx + 6.2, pz = cz + 9; Y.addInter({ p: V(px, 1.1, pz + 1.4), r: 3, ok: () => P.mode === 'walk' && !P.carry, label: () => 'Jouer au poker (Texas Hold’em)', act: () => G.startMachine('poker', { eye: V(px, 2.9, pz + 2.6), look: V(px, .85, pz - .3) }) }); }
})();
