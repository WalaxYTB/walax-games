/* Walax Games — petits effets sonores du site, synthétisés (aucun fichier à télécharger).
   WalaxSfx.play('clic' | 'survol' | 'onglet' | 'casse' | 'pop' | 'achat' | 'succes' | 'niveau' | 'verrou' | 'ouvrir' | 'jouer').
   Volume bas, coupé avec le bouton haut-parleur (localStorage 'walax-son' = '0'). Rien ne joue avant le premier clic (règle des navigateurs). */
(() => {
  let A = null, M = null, dernier = {}, bruit = null;
  const on = () => { try { return localStorage.getItem('walax-son') !== '0'; } catch (e) { return true; } };
  function ctx() {
    if (!A) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; A = new AC(); M = A.createGain(); M.gain.value = .5; M.connect(A.destination);
      const n = A.sampleRate * .6, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; bruit = b; }
    if (A.state === 'suspended') A.resume(); return A;
  }
  // note simple : forme d'onde, fréquence (avec glissé), durée, volume, départ
  function ton(type, f1, f2, dur, vol, t = 0) {
    const a = A.currentTime + t, o = A.createOscillator(), g = A.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, a); if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), a + dur);
    g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(vol, a + .005); g.gain.exponentialRampToValueAtTime(.0001, a + dur);
    o.connect(g); g.connect(M); o.start(a); o.stop(a + dur + .02);
  }
  // souffle filtré (cassure, ouverture)
  function souffle(dur, vol, f1, f2, t = 0, q = 1, type = 'lowpass') {
    const a = A.currentTime + t, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain();
    s.buffer = bruit; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f1, a); f.frequency.exponentialRampToValueAtTime(Math.max(30, f2), a + dur);
    g.gain.setValueAtTime(vol, a); g.gain.exponentialRampToValueAtTime(.0001, a + dur);
    s.connect(f); f.connect(g); g.connect(M); s.start(a, Math.random() * .3); s.stop(a + dur + .02);
  }
  const SONS = {
    clic: () => ton('sine', 820, 560, .06, .09),
    survol: () => ton('sine', 1900, 1700, .025, .018),
    onglet: () => { ton('triangle', 520, 520, .07, .07); ton('triangle', 780, 780, .09, .06, .05); },
    pop: () => { ton('sine', 420, 980, .11, .12); ton('triangle', 1400, 1400, .05, .03, .06); },
    verrou: () => { ton('square', 140, 90, .1, .05); souffle(.06, .08, 900, 300); },
    ouvrir: () => souffle(.22, .05, 300, 2600, 0, .8, 'bandpass'),
    jouer: () => { ton('sawtooth', 220, 880, .25, .05); souffle(.3, .06, 400, 4000, 0, 1, 'bandpass'); ton('triangle', 880, 880, .18, .07, .18); },
    // blocs qui cassent : craquement + débris
    casse: () => { souffle(.35, .35, 2400, 120); ton('square', 180, 50, .22, .09); for (let i = 0; i < 7; i++) { const t = .02 + Math.random() * .25; souffle(.05, .12, 2000 + Math.random() * 2500, 600, t, 4, 'bandpass'); } },
    achat: () => { [523, 659, 784, 1047].forEach((f, i) => ton('triangle', f, f, .22, .08, i * .07)); ton('sine', 2093, 2093, .4, .03, .3); },
    succes: () => { [659, 784, 988, 1319].forEach((f, i) => ton('triangle', f, f, .25, .07, i * .08)); [1319, 1568].forEach((f, i) => ton('sine', f, f, .5, .03, .35 + i * .05)); souffle(.5, .03, 6000, 9000, .3, 1, 'highpass'); },
    niveau: () => { ton('sawtooth', 300, 1200, .35, .04); [523, 659, 784].forEach(f => ton('triangle', f, f, .6, .05, .32)); ton('triangle', 1047, 1047, .7, .06, .45); },
  };
  function play(nom) {
    if (!on() || !SONS[nom]) return; const now = performance.now();
    if (now - (dernier[nom] || 0) < (nom === 'survol' ? 70 : 40)) return; dernier[nom] = now;
    if (!ctx()) return; try { SONS[nom](); } catch (e) { }
  }
  // sons automatiques : clic sur les boutons, petit tic au survol des cartes
  let special = 0;
  addEventListener('pointerdown', () => ctx(), { once: true, capture: true });
  document.addEventListener('click', e => {
    const b = e.target.closest('button,a,#launch'); if (!b || b.disabled) return;
    const nom = b.matches('.nav button,.cztabs button,.shtab,.pftabs button,.czseg button,.mtabs button') ? 'onglet' : b.matches('.btn.pri.big,[data-play],#launch') ? 'jouer' : 'clic';
    const t = performance.now(); setTimeout(() => { if (special < t) play(nom); }, 0);   // un son précis (pop, verrou…) remplace le clic
  }, true);
  let surv = null;
  document.addEventListener('pointerover', e => {
    const c = e.target.closest('.card,.czt,.thc,.amc,.spk,.m5,.pfj,.h3win,.nav button'); if (c === surv) return; surv = c; if (c) play('survol');
  }, { passive: true });
  window.WalaxSfx = { play: n => { special = performance.now(); play(n); }, actif: on, basculer(v) { try { localStorage.setItem('walax-son', v ? '1' : '0'); } catch (e) { } } };
})();
