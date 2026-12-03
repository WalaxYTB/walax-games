// Sauvegardes : profil (cosmétiques, passe, runes), 4 slots de partie, paramètres
import { G, store } from './core.js';
import { DEFAULT_SKINS, DEFAULT_KEYS } from './data.js';

export const DEFAULT_SETTINGS = {
  preset: 'eleve',
  renderScale: 1, shadows: 2, viewDist: 260, fov: 80, fpsCap: 0, antialias: true, fog: true,
  particles: 1, vegetation: 1, water: 2, camShake: 1, headBob: true, showFps: false, bloom: true,
  master: .8, music: .45, sfx: .8, ambience: .6, ui: .7,
  sens: 1, invertY: false, keys: { ...DEFAULT_KEYS },
  hudScale: 1, crosshair: 'point', crossColor: '#ffffff', damageNumbers: true, autoSellCommon: false, slowmo: true, lang: 'fr',
  reduceFlash: false, textSize: 1, colorblind: 'aucun', subtitles: true,
};
export const PRESETS = {
  bas: { renderScale: .7, shadows: 0, viewDist: 160, antialias: false, particles: .4, vegetation: .3, water: 0, bloom: false },
  moyen: { renderScale: .85, shadows: 1, viewDist: 210, antialias: true, particles: .7, vegetation: .6, water: 1, bloom: false },
  eleve: { renderScale: 1, shadows: 2, viewDist: 260, antialias: true, particles: 1, vegetation: 1, water: 2, bloom: true },
  ultra: { renderScale: 1.25, shadows: 3, viewDist: 340, antialias: true, particles: 1.4, vegetation: 1.5, water: 2, bloom: true },
};

export function loadSettings() {
  const s = store.get('valhook_settings', {});
  G.settings = { ...DEFAULT_SETTINGS, ...s, keys: { ...DEFAULT_KEYS, ...(s.keys || {}) } };
  G.settings.testMoney = false; // mode test retiré
}
export function saveSettings() { store.set('valhook_settings', G.settings); }

export function newProfile() {
  return {
    name: 'Viking', runes: 250, level: 1, xp: 0,
    skins: Object.values(DEFAULT_SKINS), equipped: { ...DEFAULT_SKINS },
    pass: { xp: 0, premium: false, claimedFree: [], claimedPrem: [] },
    chests: { bois: 1 }, lastDaily: 0, dailyStreak: 0, stats: { chestsOpened: 0 },
  };
}
export function loadProfile() {
  const p = store.get('valhook_profile', null);
  G.profile = p ? { ...newProfile(), ...p, pass: { ...newProfile().pass, ...(p.pass || {}) }, equipped: { ...DEFAULT_SKINS, ...(p.equipped || {}) } } : newProfile();
  for (const v of Object.values(DEFAULT_SKINS)) if (!G.profile.skins.includes(v)) G.profile.skins.push(v);
  if (G.profile.realRunes !== undefined) { G.profile.runes = G.profile.realRunes; delete G.profile.realRunes; } // anciennes runes du mode test
}
export function saveProfile(fromServer) { if (!fromServer) G.profile._maj = Date.now(); store.set('valhook_profile', G.profile); if (!fromServer && G.onProfileSaved) G.onProfileSaved(); }

export function newSlot(name) {
  return {
    name, created: Date.now(), lastPlayed: Date.now(), playtime: 0,
    gold: 50, totalGold: 0, lifetimeGold: 0, zone: 0, zonesUnlocked: [0],
    buildings: {}, upgrades: {}, bag: [], codex: {}, rebirths: 0, valhalla: 0,
    hp: 100, best: { trick: 0, value: 0 }, catches: 0, kills: 0, thumb: '',
    raidTimer: 240,
  };
}
export function slotKey(i) { return 'valhook_slot_' + i; }
export function readSlot(i) { return store.get(slotKey(i), null); }
export function writeSlot(i, data) { store.set(slotKey(i), data); }
export function deleteSlot(i) { store.del(slotKey(i)); }

export function saveCurrent(withThumb = false) {
  if (!G.slot || G.slotIndex < 0) return;
  G.slot.lastPlayed = Date.now();
  if (withThumb) {
    try {
      const c = document.createElement('canvas'); c.width = 240; c.height = 135;
      const src = G.renderer.domElement; c.getContext('2d').drawImage(src, 0, 0, 240, 135);
      G.slot.thumb = c.toDataURL('image/jpeg', .6);
    } catch (e) { }
  }
  // en équipe, l'invité ne garde jamais la ville de l'hôte dans sa propre sauvegarde
  writeSlot(G.slotIndex, G.team && G.team.role === 'guest' && G.team.saved ? { ...G.slot, ...G.team.saved } : G.slot); saveProfile();
}
