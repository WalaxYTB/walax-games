// Audio procédural (WebAudio) : effets, ambiance de mer, musique nordique
import { G, rand, pick } from './core.js';

let ctx = null, master, bus = {}, noiseBuf, musicOn = false, ambOn = false;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = ctx.createGain(); master.connect(ctx.destination);
  for (const b of ['music', 'sfx', 'ambience', 'ui']) { bus[b] = ctx.createGain(); bus[b].connect(master); }
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes();
}
export function adMute(on) { if (ctx) { if (on) ctx.suspend(); else ctx.resume(); } }
export function applyVolumes() {
  if (!ctx) return; const s = G.settings;
  master.gain.value = s.master; bus.music.gain.value = s.music * .55; bus.sfx.gain.value = s.sfx; bus.ambience.gain.value = s.ambience * .7; bus.ui.gain.value = s.ui;
}
const now = () => ctx.currentTime;
function env(g, t, a, d, peak = 1) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(freq, dur, type = 'sine', vol = .3, out = 'sfx', slide = 0, delay = 0) {
  if (!ctx) return; const t = now() + delay;
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
  env(g, t, .005, dur, vol); o.connect(g); g.connect(bus[out]); o.start(t); o.stop(t + dur + .05);
}
function noise(dur, f1, f2, vol = .3, out = 'sfx', type = 'bandpass', q = 1, delay = 0) {
  if (!ctx) return; const t = now() + delay;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = rand(.8, 1.2);
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain(); env(g, t, .01, dur, vol); s.connect(f); f.connect(g); g.connect(bus[out]); s.start(t, rand(0, 1)); s.stop(t + dur + .05);
}

export function sfx(name, p = 1) {
  if (!ctx) return;
  switch (name) {
    case 'click': tone(900, .05, 'square', .08, 'ui'); break;
    case 'hover': tone(1400, .03, 'sine', .04, 'ui'); break;
    case 'back': tone(500, .07, 'triangle', .1, 'ui', .6); break;
    case 'whoosh': noise(.35 * p, 400, 2600, .35, 'sfx', 'bandpass', 1.4); break;
    case 'swing': noise(.22, 600, 3000, .4, 'sfx', 'bandpass', 2); break;
    case 'splash': noise(.6, 1800, 300, .5, 'sfx', 'lowpass', .8); noise(.25, 3000, 900, .25); break;
    case 'bigsplash': noise(1.2, 2200, 150, .8, 'sfx', 'lowpass', .7); tone(80, .5, 'sine', .5, 'sfx', .5); break;
    case 'plop': tone(500, .12, 'sine', .25, 'sfx', .35); break;
    case 'bite': tone(300, .08, 'square', .12, 'sfx', 1.5); tone(450, .1, 'square', .1, 'sfx', 1.5, .09); break;
    case 'reel': noise(.04, 3000, 2500, .12, 'sfx', 'highpass', 1); tone(1800 + rand(-200, 200), .02, 'square', .03); break;
    case 'tension': tone(160 + p * 300, .08, 'sawtooth', .05 + p * .05); break;
    case 'snap': noise(.3, 5000, 800, .6, 'sfx', 'highpass'); tone(120, .3, 'square', .2, 'sfx', .4); break;
    case 'catch': [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'triangle', .18, 'sfx', 1, i * .07)); break;
    case 'rare': [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .4, 'triangle', .2, 'sfx', 1, i * .08)); tone(130, 1.2, 'sawtooth', .08); break;
    case 'legend': [261, 329, 392, 523, 659, 784, 1046, 1318, 1568].forEach((f, i) => { tone(f, .6, 'triangle', .2, 'sfx', 1, i * .09); tone(f * 1.5, .5, 'sine', .08, 'sfx', 1, i * .09 + .04); }); noise(2, 8000, 2000, .15, 'sfx', 'highpass'); break;
    case 'coin': tone(1320 * rand(.95, 1.05), .08, 'square', .06); tone(1760 * rand(.95, 1.05), .12, 'square', .05, 'sfx', 1, .05); break;
    case 'sell': for (let i = 0; i < 6; i++) tone(1100 + i * 140, .1, 'square', .05, 'sfx', 1, i * .04); break;
    case 'build': noise(.5, 300, 100, .6, 'sfx', 'lowpass'); for (let i = 0; i < 3; i++) tone(180, .08, 'square', .2, 'sfx', .7, i * .12); break;
    case 'levelup': [392, 494, 587, 784].forEach((f, i) => tone(f, .3, 'square', .1, 'sfx', 1, i * .08)); break;
    case 'trick': tone(220, .5, 'sawtooth', .15, 'sfx', 3); noise(.6, 1000, 6000, .25, 'sfx', 'bandpass', 2); break;
    case 'hit': noise(.12, 2500, 400, .5, 'sfx', 'bandpass', 1.5); tone(140, .12, 'square', .25, 'sfx', .5); break;
    case 'hurt': tone(200, .2, 'sawtooth', .25, 'sfx', .5); noise(.2, 800, 300, .3); break;
    case 'death': tone(220, .6, 'sawtooth', .2, 'sfx', .3); noise(.5, 1200, 200, .4, 'sfx', 'lowpass'); break;
    case 'bow': tone(180, .15, 'triangle', .3, 'sfx', 2.5); noise(.15, 2000, 6000, .2, 'sfx', 'highpass'); break;
    case 'draw': noise(.6, 300, 900, .08, 'sfx', 'bandpass', 4); break;
    case 'drink': for (let i = 0; i < 4; i++) tone(300 + i * 30, .12, 'sine', .15, 'sfx', .7, i * .18); break;
    case 'horn': tone(110, 2.2, 'sawtooth', .25, 'sfx', 1.02); tone(165, 2.2, 'sawtooth', .12, 'sfx', 1.01); break;
    case 'chestshake': noise(.12, 600, 300, .4, 'sfx', 'lowpass'); tone(90, .1, 'square', .15); break;
    case 'tick': tone(2200, .025, 'square', .06, 'ui'); break;
    case 'chestopen': noise(.8, 300, 4000, .4, 'sfx', 'bandpass'); [523, 784, 1046].forEach((f, i) => tone(f, .5, 'triangle', .2, 'sfx', 1, .2 + i * .1)); break;
    case 'equip': tone(700, .05, 'square', .08); noise(.08, 3000, 6000, .1, 'sfx', 'highpass'); break;
    case 'jump': noise(.12, 300, 600, .12, 'sfx', 'lowpass'); break;
    case 'land': noise(.12, 400, 120, .25 * p, 'sfx', 'lowpass'); break;
    case 'step': noise(.07, 500, 250, .06, 'sfx', 'lowpass'); break;
    case 'error': tone(180, .15, 'square', .12, 'ui'); tone(140, .2, 'square', .12, 'ui', 1, .1); break;
    case 'whistle': tone(1800, .4, 'sine', .08, 'sfx', 1.4); break;
  }
}

// Ambiance de mer + vent
export function startAmbience() {
  if (!ctx || ambOn) return; ambOn = true;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
  const g = ctx.createGain(); g.gain.value = .35;
  const lfo = ctx.createOscillator(); lfo.frequency.value = .12; const lg = ctx.createGain(); lg.gain.value = .2; lfo.connect(lg); lg.connect(g.gain); lfo.start();
  s.connect(f); f.connect(g); g.connect(bus.ambience); s.start();
  // mouettes de temps en temps
  setInterval(() => { if (Math.random() < .35 && G.state !== 'boot') { const b = rand(1400, 1900); tone(b, .18, 'sine', .04, 'ambience', 1.3); tone(b * 1.1, .2, 'sine', .035, 'ambience', 1.25, .22); } }, 4000);
}

// Musique : bourdon + tambour + mélodie pentatonique mineure (style nordique)
let musicTimer = null, step = 0;
const SCALE = [0, 3, 5, 7, 10, 12, 15];
export function startMusic() {
  if (!ctx || musicOn) return; musicOn = true;
  const droneG = ctx.createGain(); droneG.gain.value = .0; droneG.connect(bus.music);
  [55, 82.4, 110].forEach((f, i) => { const o = ctx.createOscillator(); o.type = i === 2 ? 'triangle' : 'sawtooth'; o.frequency.value = f; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; const g = ctx.createGain(); g.gain.value = i === 2 ? .05 : .035; o.connect(lp); lp.connect(g); g.connect(droneG); o.start(); });
  droneG.gain.linearRampToValueAtTime(1, now() + 4);
  const bpm = 84, beat = 60 / bpm;
  let phrase = makePhrase();
  musicTimer = setInterval(() => {
    const t = step % 16;
    if (t % 4 === 0) { tone(60, .35, 'sine', .45, 'music', .5); noise(.15, 200, 80, .25, 'music', 'lowpass'); }
    if (t === 6 || t === 14) tone(70, .25, 'sine', .25, 'music', .5);
    if (t % 2 === 0) { const n = phrase[(step / 2) % phrase.length | 0]; if (n !== null) { const f = 220 * Math.pow(2, n / 12); tone(f, beat * 1.6, 'triangle', .07, 'music'); tone(f * 2, beat * 1.2, 'sine', .025, 'music'); } }
    step++; if (step % 64 === 0) phrase = makePhrase();
  }, beat * 1000 / 2);
}
function makePhrase() { const p = []; for (let i = 0; i < 8; i++) p.push(Math.random() < .25 ? null : pick(SCALE)); return p; }
