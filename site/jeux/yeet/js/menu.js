/* Yeet Express v2 — menus (live background), settings, solo/custom/multi screens, pause, main loop */
(function () {
  const Y = window.Y, { $, $$, V, clamp } = Y, G = Y.game, P = Y.player, camera = Y.camera;
  let cur = 'main', settingsFrom = 'main';
  Y.showScreen = (id, instant) => { if (!instant && cur !== id && !Y.inGame && Y.wipe) { Y.wipe(() => showNow(id)); return; } showNow(id); };
  function showNow(id) {
    $$('.scr').forEach(s => s.classList.remove('on')); const el = $('#s-' + id); if (el) el.classList.add('on'); cur = id; document.body.classList.toggle('menu', !Y.inGame); if (id === 'main') { Y.renderFeat && Y.renderFeat(); const need = 200 + Y.meta.lvl * 120; Y.setLevelRing && Y.setLevelRing(Y.meta.lvl, Y.meta.xp / need); }
    if (id === 'main') refreshProfile(); if (id === 'solo') renderDiffs(); if (id === 'custom') renderCustom(); if (id === 'settings') renderSettings(); if (id === 'multi') renderMulti();
    if (id === 'shop') Y.renderShop(); if (id === 'pass') Y.renderPass(); if (id === 'locker') Y.renderLocker(); if (id === 'garage') Y.renderGarage();
    if (!Y.inGame) Y.avatarVis && Y.avatarVis(true);
    Y.menuView = id === 'locker' ? 'locker' : id === 'garage' ? 'garage' : 'fly'; if (Y.menuView !== 'fly' && !Y.inGame) { Y.truck.place(Y.depot.truckPos, Y.depot.truckYaw); Y.truck.rearOpen = false; } Y.refreshBadges && Y.refreshBadges();
    Y.music(!Y.inGame);
  }
  function refreshProfile() { Y.refreshBadges && Y.refreshBadges(); $('#pname').textContent = Y.set.name; $('#plv').textContent = 'Niveau ' + Y.meta.lvl + (Y.meta.crown ? ' · couronne' : '') + ' · ' + Y.meta.xp + ' XP'; if (Y.setLevelRing) Y.setLevelRing(Y.meta.lvl, Y.meta.xp / (200 + Y.meta.lvl * 120)); }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (!b) return; Y.ac(); Y.sfx('click');
    const go = b.dataset.go;
    if (go === 'soon') { const w = b.dataset.what; $('#soonT').textContent = Y.t(w); $('#soonB').innerHTML = ({ shop: 'Boutique avec monnaie du jeu, personnages, camos d’armes et styles de camion, confirmation d’achat, et boîtes mystère en forme de colis : couteau qui tourne et coupe le ruban, roulette façon CS avec les chances affichées, objet qui tourne avec « Équiper » ou « Passer ».', pass: 'Passe de combat avec paliers gratuits et premium : skins, camos, camions exclusifs.', locker: 'Personnalisation du livreur (chapeau, haut, bas, souliers, lunettes) avec ton personnage en 3D à droite. Ta couronne du jackpot ' + (Y.meta.crown ? 'est déjà débloquée.' : 'se débloque avec 3 couronnes à la machine à sous.'), garage: 'Garage façon Need for Speed : peinture, jantes, autocollants, catégories propres, et le camion du chef de groupe utilisé en partie.' })[w] || ''; Y.showScreen('soon'); return; }
    if (go === 'main' && Y.inGame) { G.finish(true); }
    Y.showScreen(go);
  });
  document.addEventListener('mouseover', e => { if (e.target.closest && e.target.closest('.mb,.btn,.dc')) Y.sfx('hover'); });

  /* ---------- difficulty ---------- */
  const DIFF = {
    easy: { quests: 5, thiefRate: .4, thiefMax: 2, thiefSpd: .85, dmg: .6, winRatio: .15, fragile: .1, express: 0 },
    normal: { quests: 10, thiefRate: .8, thiefMax: 3, thiefSpd: 1, dmg: 1, winRatio: .25, fragile: .15, express: .1 },
    hard: { quests: 15, thiefRate: 1.3, thiefMax: 5, thiefSpd: 1.15, dmg: 1.4, winRatio: .4, fragile: .2, express: .2 }
  };
  let diff = 'normal';
  function renderDiffs() {
    $('#diffs').innerHTML = ['easy', 'normal', 'hard'].map((k, i) => `<button class="dc ${diff === k ? 'sel' : ''}" data-d="${k}"><b>${Y.t(k)}</b><div class="pips">${[0, 1, 2].map(j => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div><span>${Y.t(k + 'D')}</span></button>`).join('');
  }
  $('#diffs').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; diff = b.dataset.d; Y.sfx('click'); renderDiffs(); });
  $('#go-solo').onclick = () => startRun(Object.assign({ mode: 'quests', startMoney: 0 }, DIFF[diff]));
  /* ---------- custom ---------- */
  const C = { quests: 8, thiefRate: 1, startMoney: 100, winRatio: .3, casino: false };
  function renderCustom() {
    $('#cform').innerHTML = `
      <div class="frow"><label>${Y.t('nQuests')}</label><input type="range" id="c-q" min="1" max="20" step="1" value="${C.quests}"><output>${C.quests}</output></div>
      <div class="frow"><label>${Y.t('thiefRate')}</label><input type="range" id="c-t" min="0" max="3" step=".1" value="${C.thiefRate}"><output>×${C.thiefRate.toFixed(1)}</output></div>
      <div class="frow"><label>${Y.t('winRatio')}</label><input type="range" id="c-w" min="0" max="1" step=".05" value="${C.winRatio}"><output>${Math.round(C.winRatio * 100)} %</output></div>
      <div class="frow"><label>${Y.t('startMoney')}</label><input type="range" id="c-m" min="0" max="5000" step="50" value="${C.startMoney}"><output>${C.startMoney} $</output></div>
      <div class="frow"><label>${Y.t('casinoInf')}</label><span></span><button class="tgl ${C.casino ? 'on' : ''}" id="c-c" aria-label="${Y.t('casinoInf')}"></button></div>`;
  }
  $('#cform').addEventListener('input', e => { const t = e.target; const o = t.nextElementSibling; if (t.id === 'c-q') { C.quests = +t.value; o.textContent = t.value; } if (t.id === 'c-t') { C.thiefRate = +t.value; o.textContent = '×' + (+t.value).toFixed(1); } if (t.id === 'c-w') { C.winRatio = +t.value; o.textContent = Math.round(t.value * 100) + ' %'; } if (t.id === 'c-m') { C.startMoney = +t.value; o.textContent = t.value + ' $'; } });
  $('#cform').addEventListener('click', e => { if (e.target.id === 'c-c') { C.casino = !C.casino; e.target.classList.toggle('on', C.casino); Y.sfx('click'); } });
  $('#go-custom').onclick = () => startRun({ mode: C.casino ? 'casino' : 'quests', quests: C.quests, thiefRate: Math.max(.01, C.thiefRate), thiefMax: Math.round(1 + C.thiefRate * 3), thiefSpd: 1, dmg: 1, winRatio: C.winRatio, fragile: .15, express: .1, startMoney: C.casino ? Math.max(C.startMoney, 1000) : C.startMoney });
  /* ---------- multi ---------- */
  const code = n => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
  const gc = code(5), rc = (Y.set.name.slice(0, 4).toUpperCase().replace(/[^A-Z0-9]/g, 'X') + code(4));
  function renderMulti() { Y.net && Y.net.render(); }

  /* ---------- settings ---------- */
  let tab = 'general', capture = null;
  $('#stabs').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; tab = b.dataset.t; $$('#stabs .tab').forEach(x => x.classList.toggle('on', x === b)); Y.sfx('click'); renderSettings(); };
  const seg = (id, opts, val) => `<div class="seg" data-seg="${id}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(val) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const FMT = {};
  const rng = (id, min, max, step, val, fmt) => { FMT[id] = fmt; return `<input type="range" data-r="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><output>${fmt(val)}</output>`; };
  const pct = v => Math.round(v * 100) + ' %';
  function renderSettings() {
    const s = Y.set; let h = '';
    const tg = (p, v) => `<span></span><button class="tgl ${v ? 'on' : ''}" data-tg="${p}"></button>`;
    const row = (lbl, ctl) => `<div class="frow"><label>${lbl}</label>${ctl}</div>`;
    const grp = k => `<div class="sgrp">${Y.t(k)}</div>`;
    const LANGS = [['fr', 'Français'], ['en', 'English'], ['es', 'Español'], ['de', 'Deutsch'], ['pt', 'Português'], ['it', 'Italiano']];
    const g = s.gfx;
    if (tab === 'general') h = grp('g_profile') + row(Y.t('nickname'), `<input type="text" id="s-name" maxlength="16" value="${s.name.replace(/[<>"&]/g, '')}"><span></span>`)
      + row(Y.t('language'), `<select id="s-lang">${LANGS.map(([k, l]) => `<option value="${k}" ${s.lang === k ? 'selected' : ''}>${l}</option>`).join('')}</select><span></span>`)
      + grp('g_game') + row(Y.t('blood'), tg('blood', s.blood))
      + row(Y.t('crouchMode'), seg('crouchMode', [['hold', Y.t('hold')], ['toggle', Y.t('toggle')]], s.crouchMode || 'hold') + '<span></span>')
      + row(Y.t('sprintMode'), seg('sprintMode', [['hold', Y.t('hold')], ['toggle', Y.t('toggle')]], s.sprintMode || 'hold') + '<span></span>')
      + row(Y.t('adsMode'), seg('adsMode', [['hold', Y.t('hold')], ['toggle', Y.t('toggle')]], s.adsMode || 'hold') + '<span></span>')
      + row(Y.t('unlimitedC'), tg('unlimited', s.unlimited));
    if (tab === 'controls') h = grp('g_mouse') + row(Y.t('sens'), rng('sens', .1, 4, .05, s.sens, v => (+v).toFixed(2)))
      + row(Y.t('sensAim'), rng('sensAim', .05, 4, .05, s.sensAim, v => (+v).toFixed(2)))
      + row(Y.t('sensScope'), rng('sensScope', .02, 2, .02, s.sensScope, v => (+v).toFixed(2)))
      + row(Y.t('sensVeh'), rng('sensVeh', .2, 3, .05, s.sensVeh, v => '×' + (+v).toFixed(2)))
      + row(Y.t('invert'), tg('invertY', s.invertY))
      + grp('g_keys') + Object.keys(Y.DEFKEYS).map(k => `<div class="frow"><label>${Y.t('k_' + k)}</label><button class="keyb ${capture === k ? 'wait' : ''}" data-key="${k}">${capture === k ? Y.t('press') : Y.keyName(s.keys[k])}</button><span></span></div>`).join('') + `<div style="margin-top:12px"><button class="btn sec" id="kreset">${Y.t('reset')}</button></div>`;
    if (tab === 'hud') h = grp('g_hud') + row(Y.t('hudScale'), rng('hud', .7, 1.4, .05, s.hud, v => Math.round(v * 100) + ' %'))
      + row(Y.t('xhStyle'), seg('xh', [['cross', Y.t('xhCross')], ['dot', Y.t('xhDot')], ['circle', Y.t('xhCircle')]], s.xh || 'cross') + '<span></span>')
      + row(Y.t('xhColor'), `<div class="xhcols">${['#ffffff', '#7dff9a', '#5ce1ff', '#ffd166', '#ff5c8a', '#ff3b3b'].map(c => `<button data-xhc="${c}" style="--c:${c}" class="${(s.xhCol || '#ffffff') === c ? 'on' : ''}"></button>`).join('')}</div><span></span>`)
      + row(Y.t('compass'), tg('compass', s.compass !== false)) + row(Y.t('popsS'), tg('pops', s.pops !== false)) + row(Y.t('namesS'), tg('names', s.names !== false))
      + row(Y.t('showFps'), tg('gfx.showFps', g.showFps)) + row(Y.t('shake'), rng('shake', 0, 1.5, .05, s.shake, v => Math.round(v * 100) + ' %'));
    if (tab === 'audio') h = grp('g_vol') + ['master', 'music', 'sfx', 'amb'].map(k => `<div class="frow"><label>${Y.t(k)}</label>${rng('vol.' + k, 0, 1, .05, s.vol[k], pct)}</div>`).join('') + row(Y.t('muteBlur'), tg('muteBlur', s.muteBlur));
    if (tab === 'graphics') { const W = Math.round(innerWidth * (window.devicePixelRatio || 1)), Hh = Math.round(innerHeight * (window.devicePixelRatio || 1));
      h = grp('g_display') + row(Y.t('display'), seg('gfx.full', [[0, Y.t('windowed')], [1, Y.t('fullscreen')]], g.full ? 1 : 0) + '<span></span>')
      + row(Y.t('renderScale'), rng('gfx.scale', .4, 1, .05, g.scale || 1, v => Math.round(W * v) + '×' + Math.round(Hh * v) + ' (' + Math.round(v * 100) + ' %)'))
      + row(Y.t('fpsCap'), seg('gfx.fpsCap', [[30, '30'], [60, '60'], [120, '120'], [144, '144'], [0, Y.t('unlim')]], g.fpsCap || 0) + '<span></span>')
      + row(Y.t('fov'), rng('fov', 60, 110, 1, s.fov, v => v + '°'))
      + grp('g_quality') + row(Y.t('quality'), seg('gfx.quality', [['low', Y.t('low')], ['med', Y.t('med')], ['high', Y.t('high')]], g.quality) + '<span></span>')
      + row(Y.t('pixel'), seg('gfx.pixel', [[1, '1×'], [2, '2×'], [3, '3×']], g.pixel) + '<span></span>')
      + row(Y.t('shadows'), tg('gfx.shadows', g.shadows))
      + row(Y.t('shadowQ'), seg('gfx.shadowQ', [[1024, Y.t('low')], [2048, Y.t('med')], [4096, Y.t('high')]], g.shadowQ || 2048) + '<span></span>')
      + row(Y.t('dist'), rng('gfx.dist', 120, 420, 10, g.dist, v => v + ' m'))
      + row(Y.t('particles'), rng('gfx.fx', .2, 1, .1, g.fx == null ? 1 : g.fx, v => Math.round(v * 100) + ' %'))
      + row(Y.t('clouds'), tg('gfx.clouds', g.clouds !== false))
      + row(Y.t('bob'), tg('gfx.bob', g.bob))
      + grp('g_image') + row(Y.t('bright'), rng('gfx.bright', .6, 1.5, .05, g.bright, v => Math.round(v * 100) + ' %'))
      + row(Y.t('contrast'), rng('gfx.contrast', .6, 1.5, .05, g.contrast, v => Math.round(v * 100) + ' %'))
      + row(Y.t('sat'), rng('gfx.sat', 0, 2, .05, g.sat, v => Math.round(v * 100) + ' %')); }
    $('#sbody').innerHTML = h;
  }
  const setPath = (p, v) => { const k = p.split('.'); let o = Y.set; while (k.length > 1) o = o[k.shift()]; o[k[0]] = v; };
  const getPath = p => p.split('.').reduce((o, k) => o[k], Y.set);
  function applyAll() { Y.saveSet(); Y.applyVolumes(); Y.applyGfx(); Y.applyI18n(); refreshProfile(); }
  $('#sbody').addEventListener('input', e => { const t = e.target; if (t.dataset.r) { setPath(t.dataset.r, +t.value); const o = t.nextElementSibling; const f = FMT[t.dataset.r]; o.textContent = f ? f(+t.value) : (+t.value).toFixed(2); if (t.dataset.r === 'gfx.scale') Y.resize(); else applyAll(); Y.saveSet(); } if (t.id === 's-name') { Y.set.name = t.value.trim() || 'Livreur'; Y.saveSet(); refreshProfile(); } });
  $('#sbody').addEventListener('change', e => { if (e.target.id === 's-lang') { Y.set.lang = e.target.value; applyAll(); renderSettings(); Y.net && Y.net.render(); } });
  $('#sbody').addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; Y.sfx('click');
    if (t.dataset.tg) { setPath(t.dataset.tg, !getPath(t.dataset.tg)); applyAll(); renderSettings(); }
    const sg = t.closest('[data-seg]'); if (sg) { const v = t.dataset.v; setPath(sg.dataset.seg, sg.dataset.seg === 'gfx.full' ? v === '1' : isNaN(+v) ? v : +v); applyAll(); renderSettings(); }
    if (t.dataset.xhc) { Y.set.xhCol = t.dataset.xhc; applyAll(); renderSettings(); }
    if (t.dataset.key) { capture = t.dataset.key; renderSettings(); Y.onKeyCapture = code => { if (code !== 'Escape') Y.set.keys[capture] = code; capture = null; Y.onKeyCapture = null; Y.saveSet(); renderSettings(); }; }
    if (t.id === 'kreset') { Y.set.keys = Object.assign({}, Y.DEFKEYS); Y.saveSet(); renderSettings(); } });
  $('#setback').onclick = () => { Y.sfx('click'); if (settingsFrom === 'pause') { Y.showScreen('pause'); } else Y.showScreen('main'); settingsFrom = 'main'; };

  /* ---------- run start / pause ---------- */
  let lastOpts = null;
  function startRun(opts) { document.body.classList.remove('menu'); setTimeout(() => Y.avatarVis && Y.avatarVis(false), 0); lastOpts = opts; Y.ac(); Y.music(false); if (camera.view && camera.view.enabled) camera.clearViewOffset(); Y.menuView = 'fly'; Y.avatarVis && Y.avatarVis(false); $$('.scr').forEach(s => s.classList.remove('on')); G.start(opts); Y.paused = false; Y.lock(Y.renderer.domElement); Y.applyLook && Y.applyLook(); }
  $('#again').onclick = () => { if (Y.net && Y.net.on) { Y.showScreen('multi'); return; } if (lastOpts) startRun(lastOpts); };
  Y.startRun = startRun; Y.DIFF = DIFF;
  Y.onLockChange = locked => {
    if (!Y.inGame) return;
    if (locked) { Y.paused = false; $('#clickplay').classList.remove('on'); $$('.scr').forEach(s => s.classList.remove('on')); }
    else if (!Y.uiOpen && !Y.mouse.free) { Y.mouse.l = Y.mouse.r = false; Y.paused = true; Y.showScreen('pause'); }
  };
  $('#resume').onclick = () => { Y.sfx('click'); $$('.scr').forEach(s => s.classList.remove('on')); Y.paused = false; Y.lock(Y.renderer.domElement); };
  $('#psettings').onclick = () => { settingsFrom = 'pause'; Y.showScreen('settings'); };
  $('#quit').onclick = () => { G.finish(true); };
  Y.renderer.domElement.addEventListener('click', () => { if (Y.inGame && !Y.mouse.locked && !Y.uiOpen) Y.lock(Y.renderer.domElement); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && Y.inGame && Y.uiOpen && G.ui()) { G.closeUI(); } if (e.code === 'Escape' && Y.inGame && Y.mouse.free) { Y.mouse.l = Y.mouse.r = false; Y.paused = !Y.paused; Y.paused ? Y.showScreen('pause') : $$('.scr').forEach(s => s.classList.remove('on')); } });

  /* ---------- menu background camera ---------- */
  const path = [[-70, 30, 40, -60, 2, 0], [10, 22, -20, 0, 4, -60], [80, 26, 30, 60, 2, 60], [30, 18, 90, 0, 2, 0], [-110, 30, -40, -60, 2, 0]];
  let mt = 0;
  const vt = V(), vl = V();
  function menuCam(dt) {
    if (Y.menuView === 'locker' || Y.menuView === 'garage') {
      if (Y.menuView === 'locker') { vt.set(-50.35, 1.55, 3.3); vl.set(-51.2, 1.05, .6); Y.avatarTick(dt, false); }
      else { const a = (Y.garageAng || 0) + .7 + performance.now() * .00008; vt.set(-47 + Math.sin(a) * 6.2, 2.6, -6 + Math.cos(a) * 6.2); vl.set(-47, 1.4, -6); }
      camera.position.lerp(vt, Math.min(1, dt * 3)); camera.lookAt(vl); camera.setViewOffset(innerWidth, innerHeight, innerWidth * .2, 0, innerWidth, innerHeight); camera.updateMatrixWorld(); Y.followSun(camera.position); return;
    }
    if (camera.view && camera.view.enabled) camera.clearViewOffset();
    Y.avatarTick && Y.avatarTick(dt, false);
    mt += dt * .035; const n = path.length, i = Math.floor(mt) % n, k = mt % 1, a = path[i], b = path[(i + 1) % n], e = k * k * (3 - 2 * k);
    const ang = mt * .6; camera.position.set(Y.lerp(a[0], b[0], e) + Math.cos(ang) * 8, Y.lerp(a[1], b[1], e), Y.lerp(a[2], b[2], e) + Math.sin(ang) * 8);
    camera.lookAt(Y.lerp(a[3], b[3], e), Y.lerp(a[4], b[4], e), Y.lerp(a[5], b[5], e)); camera.updateMatrixWorld(); Y.followSun(camera.position);
  }

  /* ---------- main loop ---------- */
  let last = performance.now();
  let fpsN = 0, fpsT = 0; const fpsEl = document.getElementById('fpsc');
  function loop(now) {
    requestAnimationFrame(loop); const cap = Y.set.gfx.fpsCap || 0; if (cap && now - last < 1000 / cap - 1.5) return;
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
    fpsN++; fpsT += dt; if (fpsT >= .5) { if (fpsEl && Y.set.gfx.showFps) fpsEl.textContent = Math.round(fpsN / fpsT) + ' FPS'; fpsN = 0; fpsT = 0; }
    Y.net && Y.net.pre(dt);
    if (Y.inGame) { if (!Y.paused || (Y.net && Y.net.inGame)) G.update(dt); }
    else { menuCam(dt); G.menuTick(dt); }
    Y.net && Y.net.tick(dt);
    Y.clouds.forEach(c => { c.position.x += dt * 2; if (c.position.x > 380) c.position.x = -380; });
    if (Y.crateOn && !Y.inGame) { Y.crateRender(dt); return; }
    Y.renderer.clear(); Y.renderer.render(Y.scene, camera);
    if (Y.inGame && P.mode !== 'machine' && !G.mach) P.renderVM();
  }
  Y.resize(); Y.applyGfx(); Y.applyI18n(); refreshProfile(); Y.renderFeat && Y.renderFeat(); Y.setLevelRing && Y.setLevelRing(Y.meta.lvl, Y.meta.xp / (200 + Y.meta.lvl * 120));
  $('#loading').style.display = 'none';
  requestAnimationFrame(loop);
  window.__Y = Y;
})();
