/* Yeet Express — hospital: repairs (visible bandage), cheaper-but-worse / pricier-but-better prosthetics, care, insurance,
   blood bank, urgent medical runs, team kitty, wake-up bills + debt, body status HUD */
(function () {
  const Y = window.Y, { $, V, R } = Y, G = Y.game, P = Y.player, H = Y.hospital; if (!H || !G) return;
  const LIMB = {
    armL: { n: 'Bras gauche', sale: 3000, lost: 'Colis portés d’une main et plus lentement, plus d’échelle.' },
    armR: { n: 'Bras droit', sale: 4000, lost: 'Plus de couteau ni de pistolet.' },
    leg: { n: 'Jambe', sale: 2500, lost: 'Tu marches beaucoup plus lentement, plus de saut.' },
    eye: { n: 'Œil', sale: 1500, lost: 'La moitié de ta vision est noire.' }
  };
  /* hospital base prices (the Butcher pays about 2.5× less); repair = 2× base, basic = 1× (cheaper, worse), advanced = 3× (pricier, better) */
  const OPS = {
    repair: { n: 'Réparation', k: 2, tag: 'Pansement', desc: { armL: 'Ton vrai bras, comme avant. Pansement visible au poignet.', armR: 'Ton vrai bras, comme avant. Pansement visible au poignet.', leg: 'Ta vraie jambe, comme avant. Tu boites 40 s.', eye: 'Ton vrai œil, comme avant. Pansement dans le coin de l’écran.' } },
    basic: { n: 'Prothèse basique', k: 1, tag: 'Moins chère · moins bonne', desc: { armL: 'Main en métal rouillé. Colis portés 15 % plus lentement.', armR: 'Main en métal rouillé. Couteau −30 % de dégâts, rechargement 40 % plus lent.', leg: 'Jambe en métal. Vitesse −18 %, saut plus bas.', eye: 'Œil de verre. Vision floue de ce côté.' } },
    adv: { n: 'Prothèse avancée', k: 3, tag: 'Plus chère · meilleure', desc: { armL: 'Bras bionique. Colis lourds portés sans ralentir.', armR: 'Bras bionique. Couteau +30 % de dégâts, rechargement 25 % plus rapide.', leg: 'Jambe bionique. Vitesse +10 %, saut plus haut.', eye: 'Œil bionique. Les voleurs sont marqués à travers les murs.' } }
  };
  const fmt = v => Math.floor(v).toLocaleString('fr-CA') + ' $';
  const cost = (limb, op) => Math.round(LIMB[limb].sale * OPS[op].k * (G.insured ? .5 : 1) * (G.priceMul ? G.priceMul('hospital') : 1));
  const careCost = () => Math.max(50, Math.round((100 - P.hp) * 6 * (G.insured ? .5 : 1) * (G.priceMul ? G.priceMul('hospital') : 1)));
  let tab = 'limbs';
  const stateOf = k => P.lost[k] ? 'lost' : (P.prost || {})[k] ? (P.prost[k] === 'adv' ? 'adv' : 'basic') : (P.band || {})[k] ? 'band' : 'ok';
  const STN = { ok: 'En bon état', lost: 'Perdu', band: 'Réparé (pansement)', basic: 'Prothèse basique', adv: 'Prothèse avancée' };

  /* ---------- body visuals + effects ---------- */
  G.applyBody = () => {
    const arms = { armL: P.vm && P.vm.armL, armR: P.vm && P.vm.armR };
    for (const k of ['armL', 'armR']) { const a = arms[k]; if (!a || !a.userData.setLook) continue; const s = stateOf(k); a.userData.setLook(s === 'basic' ? 'basic' : s === 'adv' ? 'adv' : s === 'band' ? 'band' : 'skin'); }
    const s = stateOf('eye'); const ep = $('#eyepatch'); ep.style.display = s === 'lost' || s === 'basic' ? 'block' : 'none'; ep.classList.toggle('soft', s === 'basic');
    $('#eyeband').style.display = s === 'band' ? 'block' : 'none'; $('#eyebio').style.display = s === 'adv' ? 'block' : 'none';
    renderBodyHud();
  };
  function renderBodyHud() {
    const el = $('#hbody'); if (!el) return; const parts = Object.keys(LIMB).map(k => [k, stateOf(k)]).filter(([, s]) => s !== 'ok');
    el.innerHTML = parts.map(([k, s]) => `<div class="hb ${s}"><i></i><b>${LIMB[k].n}</b><small>${STN[s]}</small></div>`).join('') + (G.debt > 0 ? `<div class="hb debt"><i></i><b>Dette</b><small>${fmt(G.debt)}</small></div>` : '') + (G.insured ? `<div class="hb ins"><i></i><b>Assuré</b><small>−50 % à l’hôpital</small></div>` : '');
  }
  G.renderBodyHud = renderBodyHud;

  /* ---------- the counter screen ---------- */
  function fundPanel() {
    const F = G.fund; if (!F) return ''; const pct = Math.min(100, F.paid / F.total * 100);
    return `<div class="hfund"><div class="hf-h"><b>Cagnotte · ${OPS[F.op].n} — ${LIMB[F.limb].n}</b><span>${fmt(F.paid)} / ${fmt(F.total)}</span></div><div class="hf-bar"><i style="width:${pct}%"></i></div>
      <div class="hf-who"><div><span class="me"></span>Toi <b>${fmt(F.mine)}</b></div><div><span class="mate"></span>Coéquipiers <b>${fmt(F.mates)}</b><small>${F.mates ? '' : 'Aucun coéquipier connecté (multijoueur en ligne à venir)'}</small></div></div>
      <div class="hf-b"><button class="btn sec" data-h="give" data-v="100">+100 $</button><button class="btn sec" data-h="give" data-v="500">+500 $</button><button class="btn sec" data-h="give" data-v="1000">+1 000 $</button><button class="btn" data-h="give" data-v="all">Tout ce qu’il manque</button><button class="btn sec" data-h="cancel">Annuler (rembourse)</button></div></div>`;
  }
  G.uiR.hospital = () => {
    const top = `<div class="ovh hosp"><h2><span class="hx"></span>Hôpital Sainte-Livraison</h2><div class="ovm">${fmt(G.money)}${G.debt > 0 ? ` <em class="hdebt">dette ${fmt(G.debt)}</em>` : ''}</div><button class="xbtn" data-a="close" aria-label="Fermer">${Y.IC.x}</button></div>`;
    const tabs = [['limbs', 'Membres'], ['care', 'Soins & assurance'], ['blood', 'Don de sang'], ['runs', 'Livraisons urgentes']];
    let body = '';
    if (tab === 'limbs') {
      body = fundPanel() + `<div class="hlimbs">${Object.keys(LIMB).map(k => { const s = stateOf(k);
        const ops = s === 'lost' ? `<div class="hops">${Object.keys(OPS).map(op => `<button class="hop ${op}" data-h="op" data-l="${k}" data-o="${op}" ${G.fund ? 'disabled' : ''}><small>${OPS[op].tag}</small><b>${OPS[op].n}</b><span>${OPS[op].desc[k]}</span><i>${fmt(cost(k, op))}</i></button>`).join('')}</div>`
          : `<p class="hok">${s === 'ok' ? 'Rien à soigner.' : s === 'band' ? 'Réparé à l’hôpital. Le pansement reste visible.' : OPS[s].desc[k]}</p>`;
        return `<div class="hlimb ${s}"><div class="hl-h"><b>${LIMB[k].n}</b><span class="st ${s}">${STN[s]}</span></div>${s === 'lost' ? `<p class="hl-d">${LIMB[k].lost}</p>` : ''}${ops}</div>`; }).join('')}</div>
        <p class="hnote">Le Boucher paie bien moins que ce que coûte une réparation : perdre un membre coûte cher${G.insured ? ' · assurance : −50 %' : ''}. Tes coéquipiers peuvent remplir la cagnotte avec toi.</p>`;
    } else if (tab === 'care') {
      body = `<div class="hcards"><div class="hcard"><b>Soins complets</b><p>PV ${Math.round(P.hp)} / 100. Une infirmière te remet sur pied.</p><button class="btn" data-h="care" ${P.hp >= 100 ? 'disabled' : ''}>${P.hp >= 100 ? 'Déjà en pleine forme' : 'Soigner · ' + fmt(careCost())}</button></div>
        <div class="hcard"><b>Assurance santé</b><p>−50 % sur toutes les factures (réparations, prothèses, soins, réveil après K.O.) pour toute la partie.</p><button class="btn" data-h="ins" ${G.insured ? 'disabled' : ''}>${G.insured ? 'Tu es assuré' : 'Souscrire · 1 500 $'}</button></div>
        <div class="hcard"><b>Dette</b><p>${G.debt > 0 ? 'Tu dois ' + fmt(G.debt) + '. 50 % de chaque livraison sert à la rembourser.' : 'Aucune dette. Si tu tombes K.O., la facture de réveil est de ' + fmt(G.insured ? 400 : 800) + '.'}</p><button class="btn" data-h="debt" ${G.debt > 0 && G.money > 0 ? '' : 'disabled'}>Rembourser maintenant</button></div></div>`;
    } else if (tab === 'blood') {
      const cd = Math.ceil(G.bloodCd || 0);
      body = `<div class="hcards"><div class="hcard wide red"><b>Don de sang · +300 $</b><p>De l’argent tout de suite, sans parier. En échange, ton endurance se recharge 60 % moins vite pendant 2 minutes.</p><button class="btn" data-h="blood" ${cd > 0 ? 'disabled' : ''}>${cd > 0 ? 'Encore ' + cd + ' s avant le prochain don' : 'Donner mon sang'}</button></div></div>`;
    } else {
      const act = G.quests.filter(q => q.medical && q.state !== 'done' && q.state !== 'failed').length;
      body = `<div class="hcards"><div class="hcard wide green"><b>Livraison médicale urgente · 350 $</b><p>Médicaments à livrer chez un patient en 90 secondes. Colis fragile, gros pourboire. Il apparaît sur le chariot des livraisons urgentes.</p><button class="btn" data-h="run" ${act >= 2 ? 'disabled' : ''}>${act >= 2 ? '2 livraisons déjà en cours' : 'Accepter la livraison'}</button></div></div>`;
    }
    return top + `<div class="htabs">${tabs.map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-h="tab" data-t="${k}">${n}</button>`).join('')}</div><div class="hbody">${body}</div>`;
  };
  function rer() { G.renderUI(); renderBodyHud(); }
  function apply(limb, op) {
    P.lost[limb] = false; P.prost = P.prost || {}; P.band = P.band || {};
    if (op === 'repair') { P.band[limb] = true; P.prost[limb] = null; if (limb === 'leg') P.limpT = 40; }
    else { P.prost[limb] = op; P.band[limb] = false; }
    G.applyBody(); Y.sfx('unlock'); Y.sfx('good');
    const fl = $('#hflash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
    Y.toast((op === 'repair' ? LIMB[limb].n + ' réparé — pansement visible' : OPS[op].n + ' posée : ' + LIMB[limb].n.toLowerCase()), 3.5);
  }
  $('#ov').addEventListener('click', e => {
    const b = e.target.closest('[data-h]'); if (!b || b.disabled) return; const h = b.dataset.h;
    if (h === 'tab') { tab = b.dataset.t; rer(); return; }
    if (h === 'op') { const l = b.dataset.l, o = b.dataset.o; G.fund = { limb: l, op: o, total: cost(l, o), paid: 0, mine: 0, mates: 0 }; Y.sfx('ui'); rer(); return; }
    if (h === 'cancel' && G.fund) { G.money += G.fund.mine; G.fund = null; Y.sfx('chipStack'); rer(); return; }
    if (h === 'give' && G.fund) { const F = G.fund, need = F.total - F.paid; let v = b.dataset.v === 'all' ? need : Math.min(+b.dataset.v, need); v = Math.min(v, Math.floor(G.money)); if (v <= 0) { Y.sfx('bad'); Y.toast('Pas assez d’argent — gagne-en en livrant ou au casino, ou attends tes coéquipiers'); return; }
      G.money -= v; F.paid += v; F.mine += v; Y.sfx('coin'); if (F.paid >= F.total) { G.fund = null; apply(F.limb, F.op); } rer(); return; }
    if (h === 'care') { const c = careCost(); if (G.money < c) { Y.sfx('bad'); return; } G.money -= c; P.hp = 100; Y.sfx('good'); Y.toast('Soigné : PV au maximum'); rer(); return; }
    if (h === 'ins') { if (G.money < 1500) { Y.sfx('bad'); return; } G.money -= 1500; G.insured = true; Y.sfx('unlock'); if (G.fund) { G.fund.total = Math.max(G.fund.paid, Math.round(G.fund.total * .5)); } rer(); return; }
    if (h === 'debt') { const v = Math.min(G.debt, Math.floor(G.money)); G.money -= v; G.debt -= v; Y.sfx('coin'); rer(); return; }
    if (h === 'blood') { G.money += 300; P.bloodT = 120; G.bloodCd = 180; Y.sfx('coin'); Y.toast('Merci pour ton don ! +300 $ · endurance réduite 2 min'); rer(); return; }
    if (h === 'run') { const pool = Y.houses.filter(x => x !== Y.home && !G.quests.some(q => q.house === x && q.state === 'todo')); const hs = pool[Math.floor(Math.random() * pool.length)]; const r = G.addBonusQuest(hs, { medical: true, type: 'fragile', reward: 350, timer: 90, at: V(H.cart.x + R(-.3, .3), 1.35, H.cart.z + .1) }); r.q.timer = 90; r.q.type = 'express'; r.pk.type = 'fragile'; r.pk.tint = '#e8fff0'; Y.sfx('ui'); Y.toast('Livraison urgente : ' + hs.name + ' · 90 s', 4); G.closeUI(); return; }
  });
  Y.addInter({ p: () => V(H.desk.x, 1.2, H.desk.z + 1), r: 2.6, ok: () => P.mode === 'walk' && !P.carry, label: () => 'Hôpital : membres, soins, assurance', act: () => { tab = 'limbs'; G.openUI('hospital'); } });
  Y.addInter({ p: () => V(H.blood.x, 1.1, H.blood.z), r: 2.2, ok: () => P.mode === 'walk' && !P.carry, label: () => 'Don de sang (+300 $)', act: () => { tab = 'blood'; G.openUI('hospital'); } });
  Y.addInter({ p: () => V(H.cart.x, 1.2, H.cart.z + .4), r: 2.2, ok: () => P.mode === 'walk' && !P.carry, label: () => 'Livraisons médicales urgentes', act: () => { tab = 'runs'; G.openUI('hospital'); } });

  /* ---------- nurses ---------- */
  const nurses = H.nurses.map((p, i) => { const c = Y.makeChar({ shirt: i ? '#4fc3a1' : '#ffffff', pants: i ? '#4fc3a1' : '#90caf9', skin: ['#f1c27d', '#8d5524', '#ffdbac'][i % 3], hat: null }); c.g.position.copy(p); c.g.rotation.y = i === 0 ? Math.PI : 0; return { c, t: R(0, 5) }; });

  /* ---------- tick: timers, limp, bionic eye markers ---------- */
  const markG = new THREE.PlaneGeometry(.5, .5); const markM = new THREE.MeshBasicMaterial({ color: '#4fe3ff', transparent: true, opacity: .9, depthTest: false, side: THREE.DoubleSide });
  let last = performance.now();
  (function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; if (!Y.inGame) return;
    for (const n of nurses) { n.t += dt; n.c.head.rotation.y = Math.sin(n.t * .6) * .5; n.c.armR.rotation.x = -.4 + Math.sin(n.t * 1.3) * .15; }
    P.bloodT = Math.max(0, (P.bloodT || 0) - dt); G.bloodCd = Math.max(0, (G.bloodCd || 0) - dt); P.limpT = Math.max(0, (P.limpT || 0) - dt);
    const bio = (P.prost || {}).eye === 'adv';
    for (const th of G.thieves || []) { if (bio && th.st !== 'ko') { if (!th.mk) { th.mk = new THREE.Mesh(markG, markM); th.mk.renderOrder = 999; th.mk.position.y = 2.7; th.mk.rotation.z = Math.PI / 4; th.c.g.add(th.mk); } th.mk.visible = true; th.mk.lookAt(Y.camera.position); th.mk.rotateZ(Math.PI / 4); } else if (th.mk) th.mk.visible = false; }
    if (Math.floor(now / 500) !== loop.k) { loop.k = Math.floor(now / 500); renderBodyHud(); }
  })(performance.now());
  G.applyBody();
})();
