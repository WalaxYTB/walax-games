// VALHOOK — état partagé et utilitaires
import * as THREE from './three.module.min.js';
export { THREE };

export const G = {
  state: 'boot',          // boot | menu | play | paused | panel
  time: 0, dt: 0, timeScale: 1, slowmo: 0,
  scene: null, camera: null, renderer: null,
  vmScene: null, vmCamera: null,
  settings: null, profile: null, slot: null, slotIndex: -1,
  input: { keys: {}, mouse: { dx: 0, dy: 0, l: false, r: false, lPressed: false, lReleased: false, rPressed: false }, locked: false },
  colliders: [], interactables: [], enemies: [], particles: null,
  windUniform: { value: 0 }, sunUniform: { value: 1 },
  player: null, zone: 0,
};

const listeners = {};
export function on(ev, fn) { (listeners[ev] ||= []).push(fn); }
export function emit(ev, ...a) { (listeners[ev] || []).forEach(f => f(...a)); }

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
export const easeInOut = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
export function fmt(n) {
  if (!isFinite(n)) return '∞';
  n = Math.floor(n);
  if (Math.abs(n) < 1000) return '' + n;
  let i = 0, v = n;
  while (Math.abs(v) >= 1000 && i < SUF.length - 1) { v /= 1000; i++; }
  if (Math.abs(v) >= 1000) return n.toExponential(2).replace('+', '');
  return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUF[i];
}
export function fmtTime(s) {
  s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`;
}

export const RARITY = [
  { id: 0, name: 'Commun', color: '#b8b8b8' },
  { id: 1, name: 'Peu commun', color: '#5fd35f' },
  { id: 2, name: 'Rare', color: '#4aa3ff' },
  { id: 3, name: 'Épique', color: '#b36bff' },
  { id: 4, name: 'Légendaire', color: '#ffb52e' },
  { id: 5, name: 'Mythique', color: '#ff3b5c' },
];

// Storage sécurisé (peut lever une exception selon le contexte)
export const store = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return memStore[k] ?? d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { memStore[k] = v; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { delete memStore[k]; } },
};
const memStore = {};
