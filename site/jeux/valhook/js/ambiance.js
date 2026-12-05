// VALHOOK — ambiance : aurores boréales, météo (brume, pluie, orage), baleines et poissons qui sautent,
// événements en mer (marée dorée, banc d'argent, pluie d'étoiles), combos de trick shots et rayons de rareté.
// Tout est branché depuis main.js : initAmbiance(scene) une fois, updateAmbiance(dt, t) à chaque image de jeu.
import { THREE, G, on, emit, rand, RARITY } from './core.js';
import { W, groundAt } from './world.js';
import { burst, splash } from './fx.js';
import { ZONES } from './data.js';
import { banner, toast, flash } from './ui.js';
import { P } from './player.js';

const A = { weather: 'clair', wTarget: 'clair', wMix: 0, wNext: 120, rain: null, aur: [], whales: [], fish: [], ev: null, evNext: 150, combo: 0, comboT: 0, beams: [], meteors: [], hud: null, audio: null, fogBase: null };
G.ambiance = A; G.evMult = 1; G.evLuck = 0; G.weatherRain = false;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sens = () => !(G.settings && G.settings.reduceFlash);

// ---------------- son (Web Audio, aucun fichier) ----------------
function ac() {
  if (A.audio) return A.audio;
  try { const C = new (window.AudioContext || window.webkitAudioContext)(); const g = C.createGain(); g.connect(C.destination); A.audio = { C, g }; } catch (e) { A.audio = null; }
  return A.audio;
}
const vol = k => { const s = G.settings || {}; return (s.master ?? .8) * (s[k] ?? .7); };
function bruit(dur, f1, f2, v, type = 'lowpass') {
  const a = ac(); if (!a) return; const { C } = a; const n = C.sampleRate * dur | 0, b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = C.createBufferSource(); s.buffer = b; const f = C.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f1, C.currentTime); f.frequency.exponentialRampToValueAtTime(Math.max(20, f2), C.currentTime + dur);
  const g = C.createGain(); g.gain.value = v * vol('sfx'); s.connect(f); f.connect(g); g.connect(a.g); s.start();
}
function note(f, dur, v, type = 'sine', glide = 0, delay = 0) {
  const a = ac(); if (!a) return; const { C } = a; const t = C.currentTime + delay; const o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(f * glide, t + dur);
  const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * vol('sfx'), t + .04); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(a.g); o.start(t); o.stop(t + dur + .05);
}
const S = {
  tonnerre: () => { bruit(2.6, 900, 60, .55); setTimeout(() => bruit(1.8, 300, 40, .4), 180); },
  baleine: () => { note(110, 2.2, .12, 'sine', .55); note(165, 1.8, .06, 'triangle', .6, .3); },
  fanfare: () => [392, 494, 587, 784].forEach((f, i) => { note(f, .5, .09, 'triangle', 1, i * .12); note(f / 2, .6, .05, 'sawtooth', 1, i * .12); }),
  legende: r => { const base = [0, 0, 0, 440, 523, 659, 784][r] || 523; [1, 1.25, 1.5, 2].forEach((m, i) => note(base * m, 1.4, .07, 'sine', 1, i * .07)); },
  combo: n => note(520 + n * 80, .25, .1, 'square', 1.3),
};
// pluie qui tombe en continu (bruit filtré en boucle)
let pluieSrc = null, pluieG = null;
function sonPluie(niv) {
  const a = ac(); if (!a) return;
  if (!pluieSrc && niv > .02) {
    const { C } = a, n = C.sampleRate * 2, b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    pluieSrc = C.createBufferSource(); pluieSrc.buffer = b; pluieSrc.loop = true; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = .5;
    pluieG = C.createGain(); pluieG.gain.value = 0; pluieSrc.connect(f); f.connect(pluieG); pluieG.connect(a.g); pluieSrc.start();
  }
  if (pluieG) pluieG.gain.value = niv * .12 * vol('ambience');
}

// ---------------- aurores boréales ----------------
function makeAurora(scene) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, a: { value: 0 }, c1: { value: new THREE.Color(0x3dffa8) }, c2: { value: new THREE.Color(0x7a5cff) } },
    vertexShader: `varying vec2 vU; uniform float t; void main(){ vU = uv; vec3 p = position; p.z += sin(p.x*.012 + t*.25)*30.0 + sin(p.x*.031 - t*.4)*12.0; p.y += sin(p.x*.02 + t*.3)*8.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
    fragmentShader: `varying vec2 vU; uniform float t; uniform float a; uniform vec3 c1; uniform vec3 c2;
      void main(){ float bands = .55 + .45*sin(vU.x*60.0 + t*1.3 + sin(vU.x*13.0 - t*.7)*2.0);
        float fall = pow(1.0 - vU.y, 1.6) * smoothstep(0.0, .18, vU.y);
        float edge = smoothstep(0.0,.08,vU.x)*smoothstep(1.0,.92,vU.x);
        vec3 c = mix(c1, c2, smoothstep(.35, 1.0, vU.y));
        gl_FragColor = vec4(c, bands*fall*edge*a*.55); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  for (let i = 0; i < 5; i++) {   // rideaux tout autour du ciel
    const g = new THREE.PlaneGeometry(700, 170, 110, 1); const m = new THREE.Mesh(g, i % 2 ? mat.clone() : mat);
    if (i % 2) { m.material.uniforms.c1.value = new THREE.Color(0x48d8ff); m.material.uniforms.c2.value = new THREE.Color(0xff4fd8); }
    const ang = i / 5 * Math.PI * 2 + .4, d = 380 + (i % 3) * 50;
    m.userData = { off: new THREE.Vector3(Math.sin(ang) * d, 120 + (i % 3) * 25, Math.cos(ang) * d), rot: ang };
    m.frustumCulled = false; m.renderOrder = -1; scene.add(m); A.aur.push(m);
  }
}

// ---------------- pluie ----------------
function makeRain(scene) {
  const n = Math.round(1800 * ((G.settings && G.settings.particles) || 1)) || 600;
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { const x = rand(-40, 40), y = rand(0, 40), z = rand(-40, 40); p.set([x, y, z, x - .15, y - 1.1, z], i * 6); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xbfd6f2, transparent: true, opacity: 0, depthWrite: false }));
  m.frustumCulled = false; m.visible = false; scene.add(m); A.rain = m;
}

// ---------------- baleines et poissons ----------------
const mBal = new THREE.MeshStandardMaterial({ color: 0x2b3a4e, roughness: .6, flatShading: true }), mVentre = new THREE.MeshStandardMaterial({ color: 0xbfc8d4, roughness: .7, flatShading: true });
function makeWhale() {
  const g = new THREE.Group();
  const corps = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 11), mBal); g.add(corps);
  const tete = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.0, 3), mBal); tete.position.set(0, -.1, 6.5); g.add(tete);
  const ventre = new THREE.Mesh(new THREE.BoxGeometry(2.6, .6, 12), mVentre); ventre.position.set(0, -1.15, .6); g.add(ventre);
  const queue = new THREE.Group(); queue.position.set(0, .2, -5.8); g.add(queue);
  const q1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 4), mBal); q1.position.z = -2; queue.add(q1);
  const nag = new THREE.Mesh(new THREE.BoxGeometry(6, .35, 2), mBal); nag.position.z = -4.2; queue.add(nag);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(2.6, .25, 1.2), mBal); f.position.set(s * 2.4, -.8, 3); f.rotation.z = s * .4; g.add(f); }
  g.userData = { queue }; g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}
const mPoisson = new THREE.MeshStandardMaterial({ color: 0xcfe3f2, metalness: .6, roughness: .25, flatShading: true });
function makeFish() { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(.18, .26, .7), mPoisson); g.add(b); const q = new THREE.Mesh(new THREE.BoxGeometry(.04, .3, .22), mPoisson); q.position.z = -.42; g.add(q); return g; }

function spawnWhale() {
  const c = G.camera.position, ang = rand(0, Math.PI * 2), d = rand(70, 160);
  const w = makeWhale(); const x = c.x + Math.cos(ang) * d, z = c.z + Math.sin(ang) * d; const dir = rand(0, Math.PI * 2);
  w.position.set(x, -4, z); w.rotation.y = dir; G.scene.add(w); A.whales.push({ m: w, t: 0, dur: 9, x, z, dir, souffle: false });
}
function spawnFish() {
  const c = G.camera.position, ang = G.camera.rotation.y + Math.PI + rand(-.9, .9), d = rand(10, 32);
  const x = c.x + Math.sin(ang) * d, z = c.z + Math.cos(ang) * d; if (groundAt(x, z) > -.3) return;
  const n = Math.random() < .3 ? 3 : 1;
  for (let i = 0; i < n; i++) { const f = makeFish(); const dir = rand(0, Math.PI * 2); f.position.set(x + i * .6, 0, z + i * .4); G.scene.add(f); A.fish.push({ m: f, t: -i * .18, dur: rand(.9, 1.3), x: x + i * .6, z: z + i * .4, dir, h: rand(1.2, 2.4), done: false }); }
}

// ---------------- événements en mer ----------------
const EVS = [
  { id: 'maree', t: 'MARÉE DORÉE', s: 'Toutes tes prises valent le double pendant 75 secondes', dur: 75, mult: 2, luck: 0, col: '#ffd34a' },
  { id: 'banc', t: 'BANC D\'ARGENT', s: 'Les prises rares remontent bien plus souvent pendant 75 secondes', dur: 75, mult: 1, luck: .3, col: '#bfe6ff' },
  { id: 'etoiles', t: 'PLUIE D\'ÉTOILES', s: 'Les dieux regardent : chance des prises légendaires augmentée', dur: 60, mult: 1.25, luck: .45, col: '#c49bff', nuit: true },
];
function startEvent(e) {
  A.ev = { ...e, left: e.dur }; G.evMult = e.mult; G.evLuck = e.luck;
  banner(e.t, e.s); S.fanfare(); if (sens()) flash(.25, e.col); majHud();
}
function endEvent() { if (!A.ev) return; toast(`${A.ev.t.charAt(0) + A.ev.t.slice(1).toLowerCase()} terminée`); A.ev = null; G.evMult = 1; majHud(); }
function majHud() {
  if (!A.hud) { A.hud = document.createElement('div'); A.hud.id = 'vh-ev'; document.body.appendChild(A.hud);
    const st = document.createElement('style'); st.textContent = '#vh-ev{position:fixed;left:50%;top:50px;transform:translateX(-50%);z-index:30;display:none;align-items:center;gap:10px;padding:8px 16px;border-radius:12px;background:rgba(10,12,20,.72);border:1px solid var(--evc,#ffd34a);color:#fff;font:800 14px system-ui,sans-serif;letter-spacing:.06em;pointer-events:none;box-shadow:0 0 24px color-mix(in srgb,var(--evc,#ffd34a) 40%,transparent)}#vh-ev.on{display:flex}#vh-ev i{font-style:normal;color:var(--evc,#ffd34a)}#vh-ev small{opacity:.75;font-weight:700}'; document.head.appendChild(st); }
  const parts = [];
  if (A.ev) parts.push(`<i>${A.ev.t}</i><small>${Math.ceil(A.ev.left)} s</small>`);
  if (A.weather === 'orage' && A.wMix > .5) parts.push('<i style="color:#9fc3ff">ORAGE</i><small>prises rares +</small>');
  A.hud.style.setProperty('--evc', A.ev ? A.ev.col : '#9fc3ff');
  A.hud.innerHTML = parts.join('<small>·</small>'); A.hud.classList.toggle('on', parts.length > 0 && G.state === 'play');
}

// ---------------- rayon de rareté ----------------
export function rayonRarete(r) {
  if (r < 3 || !G.camera) return;
  const col = new THREE.Color(RARITY[r].color);
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(G.camera.quaternion); fwd.y = 0; fwd.normalize();
  const p = G.camera.position.clone().addScaledVector(fwd, 16); p.y = 0;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(.25 + r * .08, .7 + r * .15, 90, 16, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.position.set(p.x, 40, p.z); G.scene.add(m); A.beams.push({ m, t: 0, dur: 2.4 + r * .3 });
  burst(p.x, 1, p.z, 40 + r * 20, { color: [col.getHex(), 0xffffff], speed: 6, up: 14, size: .22, life: 1.6, glow: 2, g: 3 });
  if (P) P.trauma = Math.min(1, (P.trauma || 0) + .2 + r * .1);
  S.legende(r);
}

// ---------------- initialisation ----------------
export function initAmbiance(scene) {
  makeAurora(scene); makeRain(scene);
  // combos : trick shots enchaînés en moins de 25 s
  on('trick', () => {
    const now = G.time; A.combo = now - A.comboT < 25 ? A.combo + 1 : 1; A.comboT = now;
    G.comboBonus = A.combo > 1 ? Math.min(3, 1 + (A.combo - 1) * .25) : 1;
    if (A.combo > 1) setTimeout(() => {
      const tr = document.getElementById('trick'); if (!tr) return;
      const d = document.createElement('div'); d.className = 'tk mult'; d.style.cssText = 'color:#ff7a2a;animation-delay:.5s'; d.textContent = `COMBO ×${A.combo}  (+${Math.round((G.comboBonus - 1) * 100)} %)`; tr.appendChild(d);
      S.combo(A.combo);
    }, 50);
  });
}

// ---------------- mise à jour ----------------
let hudT = 0; const _c = new THREE.Color();
export function updateAmbiance(dt, t) {
  if (!G.camera || !G.scene) return;
  const cam = G.camera.position, Z = ZONES[G.zone] || {}, dehors = !Z.abyss && !(G.interior && G.interior.cur);
  const enJeu = G.state === 'play';
  // aurores : la nuit, au fjord, dans la mer gelée et à Asgard
  const nuit = clamp(1 - (W.light ?? 1) * 1.8, 0, 1), aurOk = dehors && [0, 1, 4].includes(G.zone);
  for (const m of A.aur) {
    const u = m.userData; m.position.set(cam.x + u.off.x, u.off.y, cam.z + u.off.z); m.rotation.set(0, u.rot, 0); m.rotateX(.28);
    m.material.uniforms.t.value = t; m.material.uniforms.a.value = aurOk ? nuit * (1 - A.wMix * (A.weather === 'clair' ? 0 : .8)) : 0; m.visible = m.material.uniforms.a.value > .01;
  }
  // météo : change toutes les 3 à 6 minutes (fjord, mer gelée, Asgard)
  if (enJeu && dehors) {
    A.wNext -= dt;
    if (A.wNext <= 0) {
      const choix = G.zone === 0 ? ['clair', 'clair', 'brume', 'pluie', 'orage'] : G.zone === 1 ? ['clair', 'brume', 'brume'] : G.zone === 4 ? ['clair', 'clair', 'brume'] : ['clair'];
      const n = choix[Math.random() * choix.length | 0];
      if (n !== A.wTarget) { A.wTarget = n; if (n === 'orage') { toast('Un orage approche : les prises rares remontent plus souvent', 'warn'); } else if (n === 'pluie') toast('Il commence à pleuvoir'); else if (n === 'brume') toast('La brume se lève sur le fjord'); }
      A.wNext = rand(180, 360);
    }
  }
  if (!dehors && A.wTarget !== 'clair') A.wTarget = A.weather === 'clair' ? 'clair' : A.wTarget;
  // fondu entre deux météos
  if (A.weather !== A.wTarget) { A.wMix -= dt * .25; if (A.wMix <= 0) { A.wMix = 0; A.weather = A.wTarget; } }
  else if (A.weather !== 'clair') A.wMix = Math.min(1, A.wMix + dt * .2);
  const k = dehors ? A.wMix : 0, pluie = (A.weather === 'pluie' || A.weather === 'orage') ? k : 0, brume = A.weather === 'brume' ? k : A.weather === 'orage' ? k * .5 : A.weather === 'pluie' ? k * .3 : 0;
  G.weatherRain = pluie > .3; W.dim = dehors ? (A.weather === 'orage' ? k : A.weather === 'pluie' ? k * .6 : A.weather === 'brume' ? k * .3 : 0) : 0;
  if (A.rain) {
    A.rain.visible = pluie > .01; A.rain.material.opacity = pluie * .55;
    if (A.rain.visible) { A.rain.position.set(cam.x, cam.y - 20 + ((t * 38) % 40), cam.z); }   // décalage = chute ; la grille se répète tous les 40 m
  }
  sonPluie(enJeu ? pluie : 0);
  // brouillard plus dense (on part des réglages du joueur)
  if (G.scene.fog && W.fogFar && W.fogFar < 9e4) {
    const f = G.scene.fog; f.far = W.fogFar * (1 - brume * .6); f.near = W.fogNear * (1 - brume * .8);
    if (brume > .01) f.color.lerp(_c.set(A.weather === 'orage' ? 0x4a5566 : 0xc8d2dc), brume * .5);
  }
  // orage : éclairs et tonnerre, chance +
  G.evLuckMeteo = A.weather === 'orage' ? k * .15 : 0;
  if (A.weather === 'orage' && k > .6 && enJeu && Math.random() < dt * .09) {
    if (sens()) flash(.55, '#dfe8ff'); setTimeout(S.tonnerre, rand(300, 1600));
  }
  // baleines (fjord, mer gelée, haute mer) et poissons qui sautent
  if (enJeu && dehors && [0, 1, 4].includes(G.zone)) {
    if (A.whales.length < 1 && Math.random() < dt / 45) spawnWhale();
    if (A.fish.length < 6 && Math.random() < dt / 7) spawnFish();
  }
  for (let i = A.whales.length - 1; i >= 0; i--) {
    const w = A.whales[i]; w.t += dt; const f = w.t / w.dur;
    const y = -4 + Math.sin(f * Math.PI) * 4.6; w.m.position.set(w.x + Math.sin(w.dir) * f * 26, y, w.z + Math.cos(w.dir) * f * 26);
    w.m.rotation.x = Math.cos(f * Math.PI) * -.18; w.m.userData.queue.rotation.x = Math.sin(t * 2) * .35 + (f > .75 ? (f - .75) * 3 : 0);
    if (!w.souffle && f > .35) { w.souffle = true; const p = w.m.position; burst(p.x + Math.sin(w.dir) * 4, 3, p.z + Math.cos(w.dir) * 4, 60, { color: [0xffffff, 0xdff4ff], speed: 1.6, up: 13, upMin: 9, size: .25, life: 1.6, g: 6 }); if (cam.distanceTo(p) < 140) S.baleine(); }
    if (f > .08 && f < .12 || f > .88 && f < .92) splash(w.m.position.x, w.m.position.z, 2.2);
    if (f >= 1) { G.scene.remove(w.m); A.whales.splice(i, 1); }
  }
  for (let i = A.fish.length - 1; i >= 0; i--) {
    const s = A.fish[i]; s.t += dt; if (s.t < 0) { s.m.visible = false; continue; } s.m.visible = true; const f = s.t / s.dur;
    s.m.position.set(s.x + Math.sin(s.dir) * f * 2.5, Math.sin(f * Math.PI) * s.h - .1, s.z + Math.cos(s.dir) * f * 2.5);
    s.m.rotation.set(-Math.cos(f * Math.PI) * 1.1, s.dir, 0);
    if (f >= 1) { splash(s.m.position.x, s.m.position.z, .45); G.scene.remove(s.m); A.fish.splice(i, 1); }
    else if (!s.done && f > .02) { s.done = true; splash(s.x, s.z, .35); }
  }
  // rayons de rareté
  for (let i = A.beams.length - 1; i >= 0; i--) { const b = A.beams[i]; b.t += dt; const f = b.t / b.dur; b.m.material.opacity = .4 * (f < .1 ? f * 10 : 1 - (f - .1) / .9); b.m.scale.x = b.m.scale.z = 1 + Math.sin(t * 8) * .06; b.m.rotation.y += dt; if (f >= 1) { G.scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); A.beams.splice(i, 1); } }
  // événements
  if (enJeu && dehors && G.slot) {
    if (A.ev) { A.ev.left -= dt; if (A.ev.id === 'maree' && Math.random() < dt * 6) { const a = rand(0, 6.28), d = rand(4, 30); burst(cam.x + Math.cos(a) * d, .2, cam.z + Math.sin(a) * d, 6, { color: [0xffd34a, 0xfff2b0], speed: .6, up: 1.6, size: .14, life: 1.2, glow: 1.8, g: 1 }); }
      if (A.ev.id === 'etoiles' && Math.random() < dt * 2.5) meteore(); if (A.ev.left <= 0) endEvent(); }
    else { A.evNext -= dt; if (A.evNext <= 0) { const dispo = EVS.filter(e => !e.nuit || W.night); startEvent(dispo[Math.random() * dispo.length | 0]); A.evNext = rand(240, 420); } }
  }
  G.evLuck = (A.ev ? A.ev.luck : 0) + (G.evLuckMeteo || 0);
  for (let i = A.meteors.length - 1; i >= 0; i--) { const m = A.meteors[i]; m.t += dt; m.m.position.addScaledVector(m.v, dt); m.m.material.opacity = 1 - m.t / 1.2; if (m.t > 1.2) { G.scene.remove(m.m); A.meteors.splice(i, 1); } }
  hudT -= dt; if (hudT <= 0) { hudT = .5; majHud(); }
}
function meteore() {
  const c = G.camera.position, m = new THREE.Mesh(new THREE.BoxGeometry(.6, .6, 14), new THREE.MeshBasicMaterial({ color: 0xe8d8ff, transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }));
  m.position.set(c.x + rand(-200, 200), rand(110, 170), c.z + rand(-260, -120)); const v = new THREE.Vector3(rand(-60, 60), -45, rand(-20, 20)); m.lookAt(m.position.clone().add(v)); G.scene.add(m); A.meteors.push({ m, v, t: 0 });
}
