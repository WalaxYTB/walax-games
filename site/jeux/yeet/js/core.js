/* Yeet Express v2 — core: utils, settings, i18n, audio, input, pixel textures */
window.Y = {};
(function () {
  const Y = window.Y;
  Y.R = (a, b) => a + Math.random() * (b - a);
  Y.RI = (a, b) => Math.floor(Y.R(a, b + 1));
  Y.pick = a => a[Math.floor(Math.random() * a.length)];
  Y.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  Y.lerp = (a, b, t) => a + (b - a) * t;
  Y.V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  Y.$ = s => document.querySelector(s);
  Y.$$ = s => Array.from(document.querySelectorAll(s));
  Y.angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

  /* ---------- storage ---------- */
  const load = (k, d) => { try { const s = JSON.parse(localStorage.getItem(k) || 'null'); return s ? Object.assign(JSON.parse(JSON.stringify(d)), s) : JSON.parse(JSON.stringify(d)); } catch (e) { return JSON.parse(JSON.stringify(d)); } };
  Y.store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  Y.DEFKEYS = { fwd: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', jump: 'Space', sprint: 'ShiftLeft', use: 'KeyE', drop: 'KeyG', reload: 'KeyR', slot1: 'Digit1', slot2: 'Digit2', slot3: 'Digit3', slot4: 'Digit4', quests: 'Tab', horn: 'KeyH', map: 'KeyM', inspect: 'KeyF', crouch: 'KeyC', flash: 'KeyV' };
  Y.DEFSET = { lang: 'fr', name: 'Livreur' + Math.floor(Math.random() * 900 + 100), sens: 1, fov: 78, invertY: false,
    vol: { master: .8, music: .45, sfx: .9, amb: .6 }, gfx: { quality: 'high', shadows: true, pixel: 1, dist: 280, bob: true, scale: 1, fpsCap: 0, showFps: false, shadowQ: 2048, bright: 1, contrast: 1, sat: 1, fx: 1, clouds: true, full: false }, blood: true,
    sensAim: .7, sensScope: .28, sensVeh: 1, adsMode: 'hold', hud: 1, xh: 'cross', xhCol: '#ffffff', shake: 1, pops: true, names: true, compass: true, muteBlur: false, keys: Object.assign({}, Y.DEFKEYS) };
  Y.set = load('yx2-settings', Y.DEFSET); Y.set.gfx = Object.assign({}, Y.DEFSET.gfx, Y.set.gfx || {}); Y.set.vol = Object.assign({}, Y.DEFSET.vol, Y.set.vol || {}); Y.set.keys = Object.assign({}, Y.DEFKEYS, Y.set.keys || {}); if (!Y.set.v3) { Y.set.v3 = 1; Y.set.gfx = Object.assign({}, Y.set.gfx || {}, { pixel: 1 }); }
  Y.set.vol = Object.assign({}, Y.DEFSET.vol, Y.set.vol); Y.set.gfx = Object.assign({}, Y.DEFSET.gfx, Y.set.gfx); Y.set.keys = Object.assign({}, Y.DEFKEYS, Y.set.keys);
  Y.saveSet = () => Y.store('yx2-settings', Y.set);
  Y.set.unlimited = false; // option test retirée
  Y.DEFMETA = { coins: 0, xp: 0, lvl: 1, crown: false, best: {}, runs: 0, st: { kills: 0, heads: 0, deliv: 0 } };
  Y.meta = load('yx2-meta', Y.DEFMETA);
  Y.saveMeta = () => Y.store('yx2-meta', Y.meta);

  /* ---------- i18n ---------- */
  const L = {
    fr: {
      solo: 'Solo', multi: 'Multijoueur', custom: 'Partie perso', settings: 'Paramètres', shop: 'Boutique', pass: 'Passe', locker: 'Casier', garage: 'Garage', quit: 'Quitter',
      soon: 'Phase 2', play: 'Jouer', back: 'Retour', diff: 'Difficulté', easy: 'Facile', normal: 'Normal', hard: 'Difficile',
      easyD: '5 quêtes · peu de voleurs · livraisons simples', normalD: '10 quêtes · voleurs réguliers · quelques fenêtres à l’échelle', hardD: '15 quêtes · beaucoup de voleurs · fenêtres, colis fragiles et express',
      general: 'Général', controls: 'Contrôles', audio: 'Audio', graphics: 'Graphismes', language: 'Langue', nickname: 'Pseudo', sens: 'Sensibilité souris', fov: 'Champ de vision', invert: 'Inverser l’axe Y',
      master: 'Volume général', music: 'Musique', sfx: 'Effets', amb: 'Ambiance', quality: 'Qualité', shadows: 'Ombres', pixel: 'Pixelisation', dist: 'Distance d’affichage', bob: 'Balancement de la caméra', blood: 'Effets de sang (pixel)',
      low: 'Basse', med: 'Moyenne', high: 'Haute', on: 'Oui', off: 'Non', reset: 'Réinitialiser', press: 'Appuie sur une touche…',
      k_inspect: 'Inspecter l’arme', k_crouch: 'S’accroupir', k_fwd: 'Avancer', k_back: 'Reculer', k_left: 'Gauche', k_right: 'Droite', k_jump: 'Sauter / frein à main', k_sprint: 'Courir', k_use: 'Interagir', k_drop: 'Lâcher l’objet', k_reload: 'Recharger', k_slot1: 'Mains', k_slot2: 'Couteau', k_slot3: 'Pistolet', k_slot4: 'Fusil de précision', k_quests: 'Liste des quêtes', k_horn: 'Klaxon', k_map: 'Carte',
      clickplay: 'Clique pour jouer', paused: 'Pause', resume: 'Reprendre', toMenu: 'Retour au menu',
      quests: 'Quêtes', money: 'Argent', fuel: 'Essence', hp: 'Santé',
      enter: 'Conduire', passenger: 'Monter (passager)', exit: 'Sortir', open: 'Ouvrir', close: 'Fermer', take: 'Prendre', stow: 'Ranger dans le camion', takeOut: 'Sortir un colis', place: 'Placer l’échelle ici', climb: 'Grimper', pickLadder: 'Prendre l’échelle', deliverWin: 'Livrer par la fenêtre', pump: 'Faire le plein', shopC: 'Acheter', roulette: 'Roulette', slots: 'Machine à sous', body: 'Pari corporel',
      door: 'porte', window: 'fenêtre (échelle)', fragile: 'Fragile', express: 'Express', normalP: 'Colis', heavy: 'Lourd',
      customTitle: 'Partie personnalisée', nQuests: 'Nombre de quêtes', thiefRate: 'Voleurs', startMoney: 'Argent de départ', casinoInf: 'Mode casino infini', winRatio: 'Livraisons par fenêtre',
      multiTitle: 'Multijoueur', results: 'Fin de la tournée'
    },
    en: {
      solo: 'Solo', multi: 'Multiplayer', custom: 'Custom game', settings: 'Settings', shop: 'Shop', pass: 'Battle pass', locker: 'Locker', garage: 'Garage', quit: 'Quit',
      soon: 'Phase 2', play: 'Play', back: 'Back', diff: 'Difficulty', easy: 'Easy', normal: 'Normal', hard: 'Hard',
      easyD: '5 quests · few thieves · simple drops', normalD: '10 quests · regular thieves · some ladder windows', hardD: '15 quests · lots of thieves · windows, fragile and express parcels',
      general: 'General', controls: 'Controls', audio: 'Audio', graphics: 'Graphics', language: 'Language', nickname: 'Nickname', sens: 'Mouse sensitivity', fov: 'Field of view', invert: 'Invert Y axis',
      master: 'Master volume', music: 'Music', sfx: 'Effects', amb: 'Ambience', quality: 'Quality', shadows: 'Shadows', pixel: 'Pixelation', dist: 'View distance', bob: 'Camera bob', blood: 'Blood effects (pixel)',
      low: 'Low', med: 'Medium', high: 'High', on: 'On', off: 'Off', reset: 'Reset', press: 'Press a key…',
      k_inspect: 'Inspect weapon', k_crouch: 'Crouch', k_fwd: 'Forward', k_back: 'Back', k_left: 'Left', k_right: 'Right', k_jump: 'Jump / handbrake', k_sprint: 'Sprint', k_use: 'Interact', k_drop: 'Drop item', k_reload: 'Reload', k_slot1: 'Hands', k_slot2: 'Knife', k_slot3: 'Pistol', k_slot4: 'Sniper rifle', k_quests: 'Quest list', k_horn: 'Horn', k_map: 'Map',
      clickplay: 'Click to play', paused: 'Paused', resume: 'Resume', toMenu: 'Back to menu',
      quests: 'Quests', money: 'Money', fuel: 'Fuel', hp: 'Health',
      enter: 'Drive', passenger: 'Get in (passenger)', exit: 'Exit', open: 'Open', close: 'Close', take: 'Pick up', stow: 'Stow in truck', takeOut: 'Take a parcel', place: 'Place ladder here', climb: 'Climb', pickLadder: 'Take ladder', deliverWin: 'Deliver through window', pump: 'Refuel', shopC: 'Buy', roulette: 'Roulette', slots: 'Slot machine', body: 'Body bet',
      door: 'door', window: 'window (ladder)', fragile: 'Fragile', express: 'Express', normalP: 'Parcel', heavy: 'Heavy',
      customTitle: 'Custom game', nQuests: 'Number of quests', thiefRate: 'Thieves', startMoney: 'Starting money', casinoInf: 'Infinite casino mode', winRatio: 'Window deliveries',
      multiTitle: 'Multiplayer', results: 'Shift complete'
    }
  };
  Y.L = L;
  Y.t = k => (L[Y.set.lang] && L[Y.set.lang][k]) || L.fr[k] || k;
  Y.applyI18n = () => { Y.$$('[data-i]').forEach(el => { el.textContent = Y.t(el.dataset.i); }); document.documentElement.lang = Y.set.lang; };

  /* ---------- audio ---------- */
  let AC = null; const G = {};
  Y.ac = () => {
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        G.master = AC.createGain(); G.master.connect(AC.destination);
        ['music', 'sfx', 'amb'].forEach(k => { G[k] = AC.createGain(); G[k].connect(G.master); });
        Y.applyVolumes();
      } catch (e) { AC = null; }
    }
    if (AC && AC.state === 'suspended') AC.resume().catch(() => {});
    return AC;
  };
  Y.muteAll = m => { if (AC) G.master.gain.value = m ? 0 : Y.set.vol.master; };
  Y.applyVolumes = () => { if (!AC) return; G.master.gain.value = Y.set.vol.master; G.music.gain.value = Y.set.vol.music * .5; G.sfx.gain.value = Y.set.vol.sfx; G.amb.gain.value = Y.set.vol.amb; };
  function tone(f, t0, dur, type, vol, f2, bus) {
    const a = AC; if (!a) return; const t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol || .2, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(G[bus || 'sfx']); o.start(t); o.stop(t + dur + .05);
  }
  let NB = null;
  function noise(t0, dur, vol, freq, q, f2, bus) {
    const a = AC; if (!a) return; if (!NB) { NB = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = a.currentTime + t0, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = NB; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur); f.Q.value = q || 1;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(G[bus || 'sfx']); s.start(t); s.stop(t + dur + .05);
  }
  const S = {
    click() { tone(900, 0, .05, 'square', .05); }, hover() { tone(1300, 0, .03, 'sine', .03); },
    step() { noise(0, .07, .12, Y.R(300, 500), 1.2); },
    pick() { tone(300, 0, .1, 'sine', .2, 520); noise(0, .06, .1, 1200, 2); }, drop() { tone(160, 0, .15, 'sine', .35, 60); noise(0, .1, .2, 400, 1); },
    thud() { tone(120, 0, .2, 'sine', .5, 45); noise(0, .12, .25, 300, 1); },
    ding() { tone(659, 0, .9, 'triangle', .3); tone(1318, 0, .5, 'sine', .08); tone(523, .38, 1.2, 'triangle', .3); tone(1046, .38, .6, 'sine', .08); },
    coin() { tone(988, 0, .09, 'square', .08); tone(1319, .08, .35, 'square', .08); },
    door() { noise(0, .35, .2, 500, 1.5, 200); tone(90, .25, .12, 'sine', .3, 60); },
    doorShut() { tone(80, 0, .18, 'sine', .55, 40); noise(0, .1, .3, 300, 1); },
    sniper() { noise(0, .45, 1, 1200, .6, 200); tone(90, 0, .4, 'sawtooth', .4, 35); noise(.05, .6, .25, 500, .8, 150); },
    bolt() { tone(900, 0, .05, 'square', .07, 500); noise(0, .08, .2, 2500, 3); tone(500, .25, .05, 'square', .07, 1100); noise(.25, .08, .2, 3000, 3); },
    scope() { noise(0, .12, .12, 2000, 3, 4000); },
    gun() { noise(0, .22, .9, 1800, .7, 300); tone(140, 0, .18, 'sawtooth', .35, 50); },
    empty() { tone(2200, 0, .03, 'square', .08); },
    magOut() { tone(700, 0, .05, 'square', .07, 400); noise(0, .05, .15, 2500, 3); }, magIn() { tone(500, 0, .05, 'square', .09, 900); noise(0, .05, .2, 3000, 3); }, slide() { noise(0, .1, .25, 3500, 2, 1500); tone(1200, .08, .04, 'square', .07); },
    knife() { noise(0, .18, .35, 3000, 2.5, 6000); }, knifeHit() { noise(0, .12, .4, 800, 1); tone(200, 0, .1, 'sawtooth', .15, 80); }, draw() { noise(0, .25, .2, 5000, 4, 2000); },
    hitm() { tone(900, 0, .05, 'square', .06); }, head() { tone(1760, 0, .1, 'square', .07); tone(2637, .04, .25, 'sine', .12); }, kill() { tone(110, 0, .25, 'sine', .45, 40); },
    yelp() { tone(700, 0, .25, 'sawtooth', .12, 260); }, hurt() { tone(220, 0, .2, 'sawtooth', .2, 110); noise(0, .1, .3, 600, 1); },
    alarm() { for (let i = 0; i < 3; i++) { tone(880, i * .22, .1, 'square', .06); tone(660, i * .22 + .11, .1, 'square', .06); } },
    bad() { tone(220, 0, .45, 'sawtooth', .15, 80); }, good() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * .07, .25, 'triangle', .16)); },
    jackpot() { [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => tone(f, i * .09, .45, 'triangle', .18)); },
    fanfare() { const ch = [[523, 659, 784], [587, 740, 880], [659, 831, 988], [784, 988, 1175, 1568]]; ch.forEach((c, i) => c.forEach(f => { tone(f, i * .16, i === 3 ? 1.1 : .2, 'sawtooth', .05); tone(f, i * .16, i === 3 ? 1.2 : .22, 'triangle', .08); })); tone(130, .48, 1, 'sine', .35); tone(196, .48, 1, 'sine', .2); noise(.46, .6, .25, 6000, .7, 1500); [2093, 2637, 3136].forEach((f, i) => tone(f, .62 + i * .07, .5, 'sine', .05)); },
    anthem() { const N = [392, 523, 659, 784, 659, 784, 1047, 0, 988, 880, 784, 880, 988, 1175, 1319, 1568]; N.forEach((f, i) => { if (f) { tone(f, i * .19, .3, 'square', .045); tone(f / 2, i * .19, .28, 'triangle', .07); } if (i % 2 === 0) { tone(60, i * .19, .18, 'sine', .45, 40); } if (i % 4 === 2) noise(i * .19, .12, .25, 2500, 1); }); [[262, 330, 392], [294, 370, 440], [330, 415, 494], [392, 494, 587, 784]].forEach((c, i) => c.forEach(f => tone(f, i * .76, i === 3 ? 1.6 : .76, 'sawtooth', .025))); noise(2.9, 1.2, .3, 7000, .6, 1200); [1568, 2093, 2637, 3136, 4186].forEach((f, i) => tone(f, 3.05 + i * .06, .9, 'sine', .05)); tone(98, 3.04, 1.6, 'sine', .4); },
    whoosh() { noise(0, .35, .28, 900, 1.2, 4200); }, shimmer() { [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, i * .05, .35, 'sine', .05)); }, shatter() { noise(0, .4, .35, 3500, 1.5, 9000); [2200, 2900, 3500].forEach((f, i) => tone(f, i * .03, .2, 'triangle', .06)); }, catchIt() { noise(0, .06, .3, 1200, 2); tone(180, 0, .07, 'square', .08, 120); }, spin() { noise(0, .5, .15, 2500, 6, 600); },
    tick() { tone(1500, 0, .025, 'square', .05); }, ball() { tone(2400, 0, .02, 'triangle', .04); },
    reel() { tone(400, 0, .05, 'square', .04); }, stop() { tone(250, 0, .12, 'square', .1, 120); },
    horn() { tone(392, 0, .5, 'sawtooth', .12); tone(494, 0, .5, 'sawtooth', .1); },
    pump() { noise(0, 1.4, .12, 700, 3); }, ui() { tone(600, 0, .06, 'triangle', .08, 900); },
    climb() { tone(Y.R(180, 240), 0, .06, 'square', .06); },
    unlock() { [523, 784, 1046, 1568, 2093].forEach((f, i) => tone(f, i * .1, .5, 'triangle', .18)); tone(65, 0, .8, 'sine', .4); },
    chip() { for (let i = 0; i < 3; i++) { const f = Y.R(2600, 4200); tone(f, i * .035, .05, 'triangle', .06); } noise(0, .06, .12, 5000, 4); },
    chipStack() { for (let i = 0; i < 6; i++) { tone(Y.R(2400, 4400), i * .045, .05, 'triangle', .05); } noise(0, .25, .1, 4500, 3); },
    lever() { tone(180, 0, .25, 'square', .08, 90); noise(0, .2, .2, 900, 2, 300); },
    leverUp() { tone(120, 0, .1, 'square', .06, 220); },
    reelStop() { tone(260, 0, .08, 'square', .12, 140); noise(0, .05, .2, 1500, 2); },
    win() { [784, 988, 1175, 1568].forEach((f, i) => { tone(f, i * .08, .2, 'square', .06); tone(f * 2, i * .08 + .02, .15, 'triangle', .04); }); },
    coins() { for (let i = 0; i < 14; i++) tone(Y.R(1800, 3200), i * .06, .07, 'square', .05); },
    saw() { noise(0, 1.2, .45, 2000, 1.5, 800); tone(90, 0, 1.2, 'sawtooth', .15, 140); }
  };
  Y.synth = L => { if (!AC) return; try { for (const x of L) { if (x[0] === 't') tone(x[1], x[2], x[3], x[4], x[5], x[6]); else noise(x[1], x[2], x[3], x[4], x[5], x[6]); } } catch (e) {} };
  Y.sfx = (n, ...a) => { if (!AC) return; try { S[n] && S[n](...a); } catch (e) {} };
  /* engine hum */
  let eng = null;
  Y.engine = (on, rpm) => {
    if (!AC) return;
    if (!eng) { const o = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(G.sfx); o.start(); o2.start(); eng = { o, o2, g }; }
    const t = AC.currentTime; eng.o.frequency.setTargetAtTime(38 + rpm * 70, t, .08); eng.o2.frequency.setTargetAtTime(19 + rpm * 35, t, .08); eng.g.gain.setTargetAtTime(on ? .05 + rpm * .04 : 0, t, .12);
  };
  /* ambience: birds + wind */
  let ambT = 0;
  Y.ambience = (dt, outdoor) => { if (!AC) return; ambT -= dt; if (ambT <= 0) { ambT = Y.R(1.5, 5); if (outdoor) { const f = Y.R(2200, 3600); tone(f, 0, .08, 'sine', .04, f * 1.3, 'amb'); tone(f * 1.1, .12, .1, 'sine', .035, f * .9, 'amb'); } } };
  /* simple music: soft chord pad in menu */
  let mus = null;
  Y.music = (on) => {
    if (!AC) return;
    if (on && !mus) {
      const chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]]; let i = 0;
      const play = () => { const c = chords[i++ % chords.length]; c.forEach(f => { tone(f, 0, 3.8, 'triangle', .05, 0, 'music'); tone(f * 2, .02, 3.6, 'sine', .015, 0, 'music'); }); tone(c[0] / 2, 0, 3.8, 'sine', .07, 0, 'music');
        [0, .5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((d, k) => { if (Math.random() < .55) tone(c[k % 3] * 2, d, .4, 'triangle', .025, 0, 'music'); }); };
      play(); mus = setInterval(play, 4000);
    } else if (!on && mus) { clearInterval(mus); mus = null; }
  };

  /* ---------- input ---------- */
  Y.keys = {}; Y.pressed = {};
  Y.act = a => !Y.paused && !!Y.keys[Y.set.keys[a]];
  Y.hit = a => { const c = Y.set.keys[a]; if (Y.paused) return false; if (Y.pressed[c]) { Y.pressed[c] = false; return true; } return false; };
  Y.mouse = { dx: 0, dy: 0, l: false, r: false, lp: false, rp: false, locked: false };
  addEventListener('keydown', e => { if (Y.onKeyCapture) { e.preventDefault(); Y.onKeyCapture(e.code); return; } if (!Y.keys[e.code]) Y.pressed[e.code] = true; Y.keys[e.code] = true; if (Y.inGame && (e.code === 'Tab' || e.code === 'Space')) e.preventDefault(); });
  addEventListener('keyup', e => { Y.keys[e.code] = false; });
  addEventListener('blur', () => { Y.keys = {}; Y.mouse.l = Y.mouse.r = false; if (Y.set.muteBlur && Y.muteAll) Y.muteAll(true); });
  addEventListener('focus', () => { Y.muteAll && Y.muteAll(false); });
  let lastMv = 0;
  addEventListener('mousemove', e => { if (!(Y.mouse.locked || Y.mouse.free) || Y.paused) return; const mx = e.movementX || 0, my = e.movementY || 0;
    /* drop Chrome pointer-lock spikes (sudden huge deltas) */
    if (Math.abs(mx) > 220 || Math.abs(my) > 220) return; if (Math.abs(mx) > 80 && Math.abs(mx) > lastMv * 6 + 40) { lastMv = Math.abs(mx) * .2; return; } lastMv = Math.abs(mx);
    Y.mouse.dx += mx; Y.mouse.dy += my; });
  addEventListener('mousedown', e => { if (Y.inGame && (Y.paused || (!Y.mouse.locked && e.target !== Y.renderer.domElement))) return; if (e.button === 2) Y.mouse.rt = true; if (e.button === 0) { Y.mouse.l = true; Y.mouse.lp = true; } if (e.button === 2) { Y.mouse.r = true; Y.mouse.rp = true; } });
  addEventListener('mouseup', e => { if (e.button === 0) Y.mouse.l = false; if (e.button === 2) Y.mouse.r = false; });
  addEventListener('contextmenu', e => { if (Y.inGame) e.preventDefault(); });
  document.addEventListener('pointerlockchange', () => { Y.mouse.locked = !!document.pointerLockElement; Y.mouse.dx = Y.mouse.dy = 0; if (Y.onLockChange) Y.onLockChange(Y.mouse.locked); });
  Y.lock = (el) => { Y.mouse.dx = Y.mouse.dy = 0; try { const p = el.requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch(() => { try { const q = el.requestPointerLock(); if (q && q.catch) q.catch(() => { Y.mouse.free = true; }); } catch (e) { Y.mouse.free = true; } }); } catch (e) { try { el.requestPointerLock(); } catch (e2) { Y.mouse.free = true; } } };
  Y.keyName = c => { if (!c) return '?'; if (c.startsWith('Key')) return c.slice(3); if (c.startsWith('Digit')) return c.slice(5); return ({ Space: 'Espace', ShiftLeft: 'Maj G', ShiftRight: 'Maj D', ControlLeft: 'Ctrl', Tab: 'Tab', AltLeft: 'Alt', Enter: 'Entrée', Backspace: '⌫', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' })[c] || c; };

  /* ---------- pixel textures ---------- */
  const texCache = {};
  function seeded(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function hex(c) { return '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  function jit(base, amt, r) { return base.map(v => v + (r() - .5) * amt); }
  function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  Y.pixTex = (kind) => {
    if (texCache[kind]) return texCache[kind];
    const S = 32, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), r = seeded(kind.length * 977 + kind.charCodeAt(0) * 31);
    const px = (i, j, col) => { x.fillStyle = Array.isArray(col) ? hex(col) : col; x.fillRect(i, j, 1, 1); };
    const fill = (base, amt) => { const b = rgb(base); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) px(i, j, jit(b, amt, r)); };
    switch (kind) {
      case 'grass': fill('#6fbf4a', 34); for (let k = 0; k < 70; k++) { const i = Math.floor(r() * S), j = Math.floor(r() * S); px(i, j, r() < .5 ? '#8fd45e' : '#58a43b'); px(i, j - 1 < 0 ? 0 : j - 1, '#9ee06c'); } for (let k = 0; k < 4; k++) px(Math.floor(r() * S), Math.floor(r() * S), r() < .5 ? '#ffe46b' : '#ffffff'); break;
      case 'asphalt': fill('#5a5f6b', 22); for (let k = 0; k < 40; k++) px(Math.floor(r() * S), Math.floor(r() * S), r() < .5 ? '#6d7380' : '#4a4e58'); break;
      case 'sidewalk': fill('#d9d2c3', 14); for (let i = 0; i < S; i++) { px(i, 0, '#b9b2a3'); px(0, i, '#b9b2a3'); px(i, 16, '#c3bcad'); px(16, i, '#c3bcad'); } break;
      case 'siding': for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const b = (j % 8 === 7) ? 190 : (j % 8 === 0 ? 255 : 238); px(i, j, jit([b, b, b], 10, r)); } break;
      case 'brick': for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const row = Math.floor(j / 4), off = row % 2 ? 4 : 0; const mortar = j % 4 === 3 || (i + off) % 8 === 7; px(i, j, mortar ? jit([205, 196, 180], 10, r) : jit([170, 78, 58], 26, r)); } break;
      case 'shingle': for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const row = Math.floor(j / 4), off = row % 2 ? 3 : 0; const edge = j % 4 === 3 || (i + off) % 6 === 5; const b = edge ? 150 : 225; px(i, j, jit([b, b, b], 22, r)); } break;
      case 'wood': for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const g = Math.sin((i + Math.sin(j * .4) * 2) * .9) * 14; const seam = j % 8 === 7; px(i, j, seam ? [120, 78, 44] : jit([176 + g, 122 + g, 72 + g * .6], 10, r)); } break;
      case 'concrete': fill('#b8b6ae', 20); for (let k = 0; k < 20; k++) px(Math.floor(r() * S), Math.floor(r() * S), '#9d9b93'); break;
      case 'metal': for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const b = (i % 8 === 0) ? 150 : 205 + (j % 16 < 2 ? 25 : 0); px(i, j, jit([b, b, b + 6], 12, r)); } break;
      case 'dirt': fill('#9b7653', 28); break;
      case 'plain': fill('#ffffff', 8); break;
      case 'carpet': for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const p = ((i >> 2) + (j >> 2)) % 2; const d = (i % 8 === 4 && j % 8 === 4); px(i, j, d ? [255, 210, 80] : p ? jit([150, 22, 40], 14, r) : jit([120, 14, 32], 14, r)); } break;
      case 'felt': fill('#1f7a46', 16); break;
      case 'tile': for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const g = i % 8 === 0 || j % 8 === 0; const ch = ((i >> 3) + (j >> 3)) % 2; px(i, j, g ? [150, 150, 150] : ch ? jit([235, 235, 228], 8, r) : jit([60, 64, 74], 8, r)); } break;
      case 'leaves': fill('#4caf50', 50); for (let k = 0; k < 60; k++) px(Math.floor(r() * S), Math.floor(r() * S), r() < .5 ? '#2e7d32' : '#81c784'); break;
      case 'bark': for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) px(i, j, jit(i % 4 === 0 ? [90, 60, 36] : [126, 88, 54], 16, r)); break;
      case 'cardboard': fill('#c79a5e', 16); for (let i = 0; i < S; i++) { px(i, 14, '#e8cf9e'); px(i, 15, '#e8cf9e'); px(i, 16, '#e8cf9e'); px(i, 17, '#e8cf9e'); } for (let k = 0; k < 10; k++) px(Math.floor(r() * S), Math.floor(r() * S), '#a77c45'); break;
      case 'water': fill('#3ea7d8', 26); for (let k = 0; k < 30; k++) px(Math.floor(r() * S), Math.floor(r() * S), '#8fdcff'); break;
      case 'gunmetal': for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const b = ((i >> 2) + (j >> 2)) % 3 === 0 ? 236 : 220; px(i, j, jit([b, b, b + 4], 26, r)); } break;
      case 'glass': for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const s = (i + j) % 16 < 3; px(i, j, s ? [230, 248, 255] : jit([150, 205, 235], 8, r)); } break;
      default: fill('#ff00ff', 0);
    }
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapNearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 1;
    texCache[kind] = t; return t;
  };
  /* small canvas text/label textures */
  Y.labelTex = (txt, bg, fg, w = 128, h = 48, font = 'bold 30px monospace') => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 2);
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; return t;
  };
  Y.faceTex = (skin, mood) => {
    if (mood === true) mood = 'angry'; if (!mood) mood = 'neutral';
    const k = 'face' + skin + mood; if (texCache[k]) return texCache[k];
    const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d'); x.fillStyle = skin; x.fillRect(0, 0, 8, 8);
    const p = (i, j, col) => { x.fillStyle = col || '#1b1b1b'; x.fillRect(i, j, 1, 1); };
    if (mood === 'angry') { p(2, 3); p(5, 3); x.fillStyle = '#1b1b1b'; x.fillRect(1, 2, 2, 1); x.fillRect(5, 2, 2, 1); x.fillRect(3, 6, 2, 1); }
    else if (mood === 'happy') { p(1, 3); p(2, 2); p(3, 3); p(4, 3); p(5, 2); p(6, 3); p(2, 5); p(3, 6); p(4, 6); p(5, 5); p(1, 5, 'rgba(255,110,110,.7)'); p(6, 5, 'rgba(255,110,110,.7)'); }
    else if (mood === 'excited') { p(2, 2); p(2, 3); p(5, 2); p(5, 3); x.fillStyle = '#1b1b1b'; x.fillRect(2, 5, 4, 2); p(3, 6, '#e05a5a'); p(4, 6, '#e05a5a'); p(1, 4, 'rgba(255,110,110,.7)'); p(6, 4, 'rgba(255,110,110,.7)'); }
    else if (mood === 'sad') { p(2, 3); p(5, 3); p(2, 6); p(3, 5); p(4, 5); p(5, 6); p(6, 4, '#5ab4ff'); p(6, 5, '#5ab4ff'); }
    else { p(2, 3); p(5, 3); p(2, 5); p(5, 5); x.fillStyle = '#1b1b1b'; x.fillRect(3, 6, 2, 1); p(1, 5, 'rgba(255,120,120,.5)'); p(6, 5, 'rgba(255,120,120,.5)'); }
    const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; texCache[k] = t; return t;
  };

  /* hotbar pixel icons */
  const iconC = {};
  Y.iconURL = (k) => {
    if (iconC[k]) return iconC[k]; const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d'); const r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    if (k === 'hand') { r(7, 9, 10, 9, '#f1c27d'); r(7, 4, 2, 6, '#f1c27d'); r(10, 3, 2, 7, '#f1c27d'); r(13, 3, 2, 7, '#f1c27d'); r(16, 5, 2, 6, '#f1c27d'); r(4, 10, 3, 3, '#f1c27d'); r(7, 18, 10, 3, '#ff8a1f'); }
    if (k === 'knife') { for (let i = 0; i < 11; i++) r(5 + i, 17 - i, 3, 2, '#dfe6ec'); r(15, 6, 2, 2, '#ffffff'); r(3, 17, 4, 2, '#777'); for (let i = 0; i < 4; i++) r(1 + i, 19 + i, 3, 2, '#6b4a2a'); }
    if (k === 'pistol') { r(4, 8, 16, 5, '#7f8b99'); r(4, 8, 16, 2, '#a3adba'); r(6, 13, 9, 2, '#3d434c'); r(13, 13, 5, 9, '#2f3238'); r(10, 14, 3, 3, '#3d434c'); r(18, 7, 2, 2, '#24272d'); }
    if (k === 'sniper') { r(1, 12, 22, 3, '#7f8b99'); r(1, 12, 22, 1, '#a3adba'); r(6, 7, 11, 3, '#24272d'); r(5, 6, 3, 5, '#24272d'); r(16, 6, 3, 5, '#24272d'); r(9, 10, 2, 2, '#3d434c'); r(15, 15, 6, 4, '#3d434c'); r(19, 15, 4, 6, '#3d434c'); r(10, 15, 3, 4, '#24272d'); r(5, 7, 1, 3, '#8fd3ff'); }
    if (k === 'box') { r(4, 6, 16, 14, '#c99a5e'); r(4, 6, 16, 2, '#e0b57a'); r(11, 6, 3, 14, '#f2d49b'); r(4, 12, 16, 2, '#f2d49b'); r(4, 6, 1, 14, '#8a6438'); r(19, 6, 1, 14, '#8a6438'); }
    if (k === 'ladder') { r(6, 2, 2, 20, '#c9d1d9'); r(16, 2, 2, 20, '#c9d1d9'); for (let i = 0; i < 5; i++) r(8, 4 + i * 4, 8, 2, '#9aa5b1'); }
    return (iconC[k] = c.toDataURL());
  };
  Y.bubbleTex = (kind) => {
    const k = 'bub' + kind; if (texCache[k]) return texCache[k];
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.strokeStyle = '#1b1b1b'; x.lineWidth = 4; x.beginPath(); x.roundRect ? x.roundRect(6, 4, 52, 44, 14) : x.rect(6, 4, 52, 44); x.fill(); x.stroke(); x.beginPath(); x.moveTo(24, 46); x.lineTo(32, 60); x.lineTo(40, 46); x.fill(); x.stroke(); x.fillStyle = '#ffffff'; x.fillRect(25, 42, 14, 6);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (kind === 'heart') { x.fillStyle = '#ff3b5c'; x.beginPath(); x.moveTo(32, 40); x.bezierCurveTo(10, 26, 16, 8, 32, 18); x.bezierCurveTo(48, 8, 54, 26, 32, 40); x.fill(); }
    else if (kind === 'wow') { x.fillStyle = '#ff8a1f'; x.font = 'bold 34px sans-serif'; x.fillText('!!', 32, 27); }
    else if (kind === 'star') { x.fillStyle = '#ffc300'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 7 : 16; x.lineTo(32 + Math.cos(a) * r, 26 + Math.sin(a) * r); } x.fill(); }
    else if (kind === 'sad') { x.fillStyle = '#5ab4ff'; x.font = 'bold 32px sans-serif'; x.fillText('?', 32, 27); }
    else { x.fillStyle = '#2bb673'; x.font = 'bold 18px sans-serif'; x.fillText('Merci', 32, 27); }
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; texCache[k] = t; return t;
  };
})();
