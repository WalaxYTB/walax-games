// Interface : menus, sauvegardes, paramètres, passe, boutique, casier, HUD, panneaux
import { THREE, G, emit, on, fmt, fmtTime, RARITY, clamp, rand, pick } from './core.js';
import { iconFor, spawn, spawnCentered, TINTS } from './assets.js';
import { SKINS, SKIN_BY_ID, CHESTS, passRewards, PASS_XP, PASS_PREMIUM_PRICE, BUILDINGS, buildCost, buildProd, UPGRADES, upCost, ZONES, CATCHES, CATCH_BY_ID, KEY_LABELS, DEFAULT_KEYS } from './data.js';
import { saveSettings, saveProfile, readSlot, writeSlot, deleteSlot, newSlot, saveCurrent, DEFAULT_SETTINGS, PRESETS } from './save.js';
import { sfx, applyVolumes, initAudio } from './audio.js';
import { P, VM, makeHookHead, makeBow, startInspect, makeGrappin } from './player.js';
import { buildSpear, buildWeapon, gloveExtras } from './proc.js';
import { buildFish, speciesSpec, TOTAL_SPECIES } from './species.js';
import { EXPANSIONS } from './data.js';
import { ISLANDS } from './world.js';
import * as RPG from './rpg.js';
import { svg, ico, itemURL } from './icons.js';
const stars = (n, max = 0) => `<span class="stars">${svg('star').repeat(n)}${max ? svg('starO', 'o').repeat(Math.max(0, max - n)) : ''}</span>`;
import * as TY from './tycoon.js';
import { runesView } from './account.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
export const UI = { stack: [], from: 'menu' };
setTimeout(() => document.querySelectorAll('[data-si]').forEach(e => { e.innerHTML = svg(e.dataset.si); }), 0);

// ---------- Navigation ----------
const SCREENS = ['menu', 'online', 'slots', 'settings', 'pass', 'shop', 'locker', 'credits', 'pause', 'panel', 'death', 'chestopen'];
export function show(id, push = true) {
  if (id === 'online') setTimeout(renderOnline, 0);
  for (const s of SCREENS) $(s).classList.remove('show');
  if (id) $(id).classList.add('show');
  UI.cur = id;
  if (id === 'menu') refreshMenu(); if (id === 'slots') renderSlots(); if (id === 'settings') renderSettings();
  if (id === 'pass') renderPass(); if (id === 'shop') renderShop(); if (id === 'locker') renderLocker();
}
function goSub(id) { UI.back = UI.cur; show(id); sfx('click'); }
function goBack() { sfx('back'); show(UI.back === 'pause' ? 'pause' : 'menu'); }

export function initUI() {
  document.querySelectorAll('[data-go]').forEach(b => { b.addEventListener('click', () => goSub(b.dataset.go)); b.addEventListener('mouseenter', () => sfx('hover')); });
  document.querySelectorAll('.back').forEach(b => b.addEventListener('click', goBack));
  document.querySelectorAll('.mbtn').forEach(b => b.addEventListener('mouseenter', () => sfx('hover')));
  const MI = { slots: 'play', online: 'person', pass: 'star', shop: 'gift', locker: 'shield', settings: 'gear', credits: 'scroll', 'pa-resume': 'play', 'pa-bag': 'bag', 'pa-pass': 'star', 'pa-shop': 'gift', 'pa-locker': 'shield', 'pa-settings': 'gear', 'pa-save': 'check', 'pa-tuto': 'scroll', 'pa-home': 'castle', 'pa-quit': 'close', 'm-quit': 'close' };
  document.querySelectorAll('.mbtn').forEach(b => { const k = MI[b.dataset.go || b.id]; if (k) b.insertAdjacentHTML('afterbegin', `<em class="mi">${svg(k)}</em>`); });
  $('daily').addEventListener('click', claimDaily);
  $('p-buy').addEventListener('click', buyPremium);
  document.querySelectorAll('.parr').forEach(b => b.addEventListener('click', () => { $('passtrack').scrollBy({ left: (b.classList.contains('r') ? 1 : -1) * 600, behavior: 'smooth' }); sfx('click'); }));
  $('passtrack').addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { $('passtrack').scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  $('co-ok').addEventListener('click', () => { sfx('click'); show(UI.chestBack || 'shop'); });
  document.querySelectorAll('#shoptabs .tab').forEach(t => t.addEventListener('click', () => { document.querySelectorAll('#shoptabs .tab').forEach(x => x.classList.remove('on')); t.classList.add('on'); UI.shopTab = t.dataset.t; renderShop(); sfx('click'); }));
  $('set-apply').addEventListener('click', () => { saveSettings(); emit('settings'); toast('Paramètres appliqués', 'good'); sfx('click'); });
  $('set-reset').addEventListener('click', resetTab);
  $('pa-resume').addEventListener('click', () => emit('resume'));
  $('pa-bag').addEventListener('click', () => { openPanel('bag'); });
  $('pa-pass').addEventListener('click', () => goSub('pass'));
  $('pa-shop').addEventListener('click', () => goSub('shop'));
  $('pa-locker').addEventListener('click', () => goSub('locker'));
  $('pa-settings').addEventListener('click', () => goSub('settings'));
  $('pa-save').addEventListener('click', () => { saveCurrent(true); toast('Partie sauvegardée', 'good'); sfx('click'); });
  $('pa-quit').addEventListener('click', () => emit('quit'));
  $('pa-home').addEventListener('click', () => emit('home'));
  $('unlock').addEventListener('click', () => closeUnlock());
  $('pa-tuto').addEventListener('click', () => { import('./tutorial.js').then(t => { if (t.tutoOn()) t.skipTutorial(); else { emit('resume'); setTimeout(() => t.startTutorial(), 300); } }); emit('resume'); });
  setInterval(() => { if (UI.cur === 'pause') import('./tutorial.js').then(t => { $('pa-tuto').querySelector('span').textContent = t.tutoOn() ? 'Passer le tutoriel' : 'Revoir le tutoriel'; }); }, 400);
  $('respawn').addEventListener('click', () => emit('respawn'));
  document.querySelector('.pclose').addEventListener('click', () => closePanel());
  buildHotbar();
  on('gold', (n) => { if (n > 0) { const g = $('h-gold'); g.classList.remove('bump'); void g.offsetWidth; g.classList.add('bump'); } });
  on('toast', (m, k) => toast(m, k));
  on('profileLoaded', () => { refreshMenu(); if ($('shopbody') && UI.shopTab) renderShop(); });
  on('runesAchetees', () => { refreshMenu(); if (UI.shopTab) try { renderShop(); } catch (e) { } sfx('coin'); });
  on('panel', (k, arg) => openPanel(k, arg));
  setInterval(() => { if (UI.cur === 'menu') refreshMenu(); }, 3000);
}

// ---------- Menu ----------
function refreshMenu() {
  const p = G.profile; $('m-lvl').textContent = p.level; $('m-name').textContent = p.name; $('m-runes').textContent = fmt(p.runes);
  $('m-xp').style.width = (p.xp / xpNeed(p.level) * 100) + '%';
  $('m-pass').textContent = 'Palier ' + passTier() + ' / 50' + (p.pass.premium ? ' · Premium' : '');
  const can = dailyReady(); $('daily').classList.toggle('done', !can); $('daily').innerHTML = can ? `${svg('gift')} Récompense du jour` : `${svg('check')} Reviens demain`;
}
const dayNum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const dailyReady = () => G.profile.lastDaily !== dayNum();
function claimDaily() {
  if (!dailyReady()) { sfx('error'); return; }
  const p = G.profile; p.dailyStreak = p.lastDaily === dayNum() - 1 ? p.dailyStreak + 1 : 1; p.lastDaily = dayNum();
  const runes = 50 + Math.min(7, p.dailyStreak) * 15; p.runes += runes; p.chests.bois = (p.chests.bois || 0) + 1;
  saveProfile(); refreshMenu(); sfx('legend');
  modal('Récompense du jour', `<p style="font-size:18px">Série de <b>${p.dailyStreak}</b> jour(s) !</p><p style="margin-top:10px;font-size:22px">+${runes} <span class="cur rune small"></span> et <b>1 Coffre en bois</b></p>`, [{ t: 'Super !', c: 'gold' }]);
}

// ---------- Emplacements ----------
function renderSlots() {
  const g = $('slotgrid'); g.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const s = readSlot(i);
    if (!s) {
      const c = el('div', 'slot empty', `<div class="num">Emplacement ${i + 1}</div><div class="newsaga"><div class="ns-ring">${svg('rune')}</div><b>Nouvelle saga</b><small>Commence à mains nues sur le fjord</small></div>`);
      c.style.animationDelay = i * .07 + 's';
      c.onclick = () => { sfx('click'); modalInput('Nom de ta saga', 'Saga de ' + G.profile.name, name => { const ns = newSlot(name || 'Saga ' + (i + 1)); writeSlot(i, ns); emit('play', i); }); };
      g.appendChild(c); continue;
    }
    const c = el('div', 'slot');
    c.style.animationDelay = i * .07 + 's';
    c.innerHTML = `<div class="thumb" style="background-image:url(${s.thumb || ''})"><div class="num">Emplacement ${i + 1}</div><div class="slv">${svg('coin')} ${fmt(s.gold)}</div></div>
      <div class="info"><h3>${esc(s.name)}</h3>
      <div class="row"><span>Zone</span><b>${ZONES[s.zone].name}</b></div>
      <div class="row"><span>Renaissances</span><b>${s.rebirths} · ${svg('soul', 'sm')}${s.valhalla}</b></div>
      <div class="row"><span>Temps de jeu</span><b>${fmtTime(s.playtime)}</b></div>
      <div class="row"><span>Dernière partie</span><b>${new Date(s.lastPlayed).toLocaleDateString('fr-CA')}</b></div></div>
      <div class="acts"><button class="btn gold">Jouer</button><button class="btn ghost" title="Renommer">${svg('edit')}</button><button class="btn ghost" title="Supprimer">${svg('trash')}</button></div>`;
    const [bp, br, bd] = c.querySelectorAll('.acts button');
    bp.onclick = () => { sfx('click'); emit('play', i); };
    br.onclick = () => modalInput('Renommer la saga', s.name, n => { if (n) { s.name = n; writeSlot(i, s); renderSlots(); } });
    bd.onclick = () => modal('Supprimer cette saga ?', `<p>« ${esc(s.name)} » sera effacée pour toujours. Odin lui-même ne pourra pas la récupérer.</p>`, [{ t: 'Annuler' }, { t: 'Supprimer', c: 'red', f: () => { deleteSlot(i); renderSlots(); sfx('death'); } }]);
    g.appendChild(c);
  }
}
const esc = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

// ---------- Paramètres ----------
const SET_TABS = {
  'Graphismes': [
    { k: 'preset', t: 'seg', l: 'Préréglage', o: [['bas', 'Bas'], ['moyen', 'Moyen'], ['eleve', 'Élevé'], ['ultra', 'Ultra'], ['perso', 'Perso']] },
    { k: 'renderScale', t: 'range', l: 'Échelle de rendu', d: 'Résolution interne', min: .5, max: 2, step: .05, f: v => Math.round(v * 100) + ' %' },
    { k: 'shadows', t: 'seg', l: 'Ombres', o: [[0, 'Non'], [1, 'Basses'], [2, 'Hautes'], [3, 'Ultra']] },
    { k: 'viewDist', t: 'range', l: 'Distance d\'affichage', min: 120, max: 420, step: 10, f: v => v + ' m' },
    { k: 'fov', t: 'range', l: 'Champ de vision', min: 60, max: 115, step: 1, f: v => v + '°' },
    { k: 'fpsCap', t: 'seg', l: 'Limite d\'images/s', o: [[30, '30'], [60, '60'], [120, '120'], [144, '144'], [0, 'Illimité']] },
    { k: 'antialias', t: 'tog', l: 'Anticrénelage', d: 'Appliqué au prochain lancement' },
    { k: 'fog', t: 'tog', l: 'Brouillard atmosphérique' },
    { k: 'water', t: 'seg', l: 'Qualité de l\'eau', o: [[0, 'Basse'], [1, 'Moyenne'], [2, 'Haute']] },
    { k: 'particles', t: 'range', l: 'Densité des particules', min: .2, max: 1.5, step: .1, f: v => Math.round(v * 100) + ' %' },
    { k: 'vegetation', t: 'range', l: 'Densité de la végétation', d: 'Appliqué au prochain chargement', min: .2, max: 1.5, step: .1, f: v => Math.round(v * 100) + ' %' },
    { k: 'bloom', t: 'tog', l: 'Vignette et éclat' },
    { k: 'camShake', t: 'range', l: 'Tremblement de caméra', min: 0, max: 1.5, step: .1, f: v => Math.round(v * 100) + ' %' },
    { k: 'headBob', t: 'tog', l: 'Balancement de la tête' },
    { k: 'showFps', t: 'tog', l: 'Afficher les images/s' },
  ],
  'Audio': [
    { k: 'master', t: 'range', l: 'Volume général', min: 0, max: 1, step: .01, f: v => Math.round(v * 100) + ' %' },
    { k: 'music', t: 'range', l: 'Musique', min: 0, max: 1, step: .01, f: v => Math.round(v * 100) + ' %' },
    { k: 'sfx', t: 'range', l: 'Effets sonores', min: 0, max: 1, step: .01, f: v => Math.round(v * 100) + ' %' },
    { k: 'ambience', t: 'range', l: 'Ambiance (mer, vent, mouettes)', min: 0, max: 1, step: .01, f: v => Math.round(v * 100) + ' %' },
    { k: 'ui', t: 'range', l: 'Interface', min: 0, max: 1, step: .01, f: v => Math.round(v * 100) + ' %' },
  ],
  'Commandes': [
    { k: 'sens', t: 'range', l: 'Sensibilité de la souris', min: .1, max: 3, step: .05, f: v => v.toFixed(2) },
    { k: 'invertY', t: 'tog', l: 'Inverser l\'axe vertical' },
    ...Object.keys(KEY_LABELS).map(k => ({ k, t: 'key', l: KEY_LABELS[k] })),
  ],
  'Jeu': [
    { k: 'hudScale', t: 'range', l: 'Taille de l\'interface', min: .7, max: 1.4, step: .05, f: v => Math.round(v * 100) + ' %' },
    { k: 'crosshair', t: 'seg', l: 'Réticule', o: [['point', 'Point'], ['plus', 'Croix'], ['ring', 'Cercle'], ['aucun', 'Aucun']] },
    { k: 'crossColor', t: 'color', l: 'Couleur du réticule' },
    { k: 'damageNumbers', t: 'tog', l: 'Chiffres de dégâts' },
    { k: 'slowmo', t: 'tog', l: 'Ralenti sur les trick shots' },
    { k: 'autoSellCommon', t: 'tog', l: 'Vente auto des prises communes', d: 'Quand le sac est plein' },
    { k: 'lang', t: 'seg', l: 'Langue', o: [['fr', 'Français']] },
    { k: '_name', t: 'name', l: 'Nom du viking' },
    { k: 'testMoney', t: 'tog', l: 'Mode test : or illimité', d: 'Tout est gratuit pour tester le jeu' },
  ],
  'Accessibilité': [
    { k: 'textSize', t: 'range', l: 'Taille du texte', min: .8, max: 1.4, step: .05, f: v => Math.round(v * 100) + ' %' },
    { k: 'reduceFlash', t: 'tog', l: 'Réduire les flashs lumineux' },
    { k: 'subtitles', t: 'tog', l: 'Bulles des personnages' },
    { k: 'colorblind', t: 'seg', l: 'Mode daltonien', o: [['aucun', 'Aucun'], ['deut', 'Deutéranopie'], ['prot', 'Protanopie'], ['trit', 'Tritanopie']] },
  ],
};
let setTab = 'Graphismes', waitingKey = null;
function renderSettings() {
  const tabs = $('settabs'); tabs.innerHTML = '';
  for (const t in SET_TABS) { const b = el('button', 'tab' + (t === setTab ? ' on' : ''), t); b.onclick = () => { setTab = t; renderSettings(); sfx('click'); }; tabs.appendChild(b); }
  const body = $('setbody'); body.innerHTML = ''; const S = G.settings;
  SET_TABS[setTab].forEach((d, i) => {
    const row = el('div', 'setrow'); row.style.animationDelay = i * .025 + 's';
    row.innerHTML = `<label>${d.l}${d.d ? `<small>${d.d}</small>` : ''}</label>`;
    const ctl = el('div', 'ctl');
    if (d.t === 'range') {
      const r = el('input'); r.type = 'range'; r.min = d.min; r.max = d.max; r.step = d.step; r.value = S[d.k];
      const v = el('span', 'val', d.f(S[d.k]));
      r.oninput = () => { S[d.k] = +r.value; v.textContent = d.f(+r.value); markPerso(d.k); live(d.k); };
      ctl.append(r, v);
    } else if (d.t === 'seg') {
      const s = el('div', 'seg');
      d.o.forEach(([val, lab]) => { const b = el('button', S[d.k] == val ? 'on' : '', lab); b.onclick = () => { S[d.k] = val; if (d.k === 'preset' && PRESETS[val]) Object.assign(S, PRESETS[val]); else markPerso(d.k); live(d.k); renderSettings(); sfx('click'); }; s.appendChild(b); });
      ctl.appendChild(s);
    } else if (d.t === 'tog') {
      const b = el('button', 'toggle' + (S[d.k] ? ' on' : '')); b.onclick = () => { S[d.k] = !S[d.k]; b.classList.toggle('on'); markPerso(d.k); live(d.k); sfx('click'); }; ctl.appendChild(b);
    } else if (d.t === 'key') {
      const b = el('button', 'keybtn', keyName(S.keys[d.k]));
      b.onclick = () => { if (waitingKey) return; waitingKey = { k: d.k, b }; b.classList.add('wait'); b.textContent = 'Appuie…'; };
      ctl.appendChild(b);
    } else if (d.t === 'color') {
      const c = el('input'); c.type = 'color'; c.value = S[d.k]; c.oninput = () => { S[d.k] = c.value; live(d.k); }; ctl.appendChild(c);
    } else if (d.t === 'name') {
      const n = el('button', 'keybtn', esc(G.profile.name)); n.onclick = () => modalInput('Nom du viking', G.profile.name, v => { if (v) { G.profile.name = v.slice(0, 18); saveProfile(); renderSettings(); } }); ctl.appendChild(n);
    }
    row.appendChild(ctl); body.appendChild(row);
  });
}
function markPerso(k) { if (['renderScale', 'shadows', 'viewDist', 'antialias', 'particles', 'vegetation', 'water', 'bloom'].includes(k)) G.settings.preset = 'perso'; }
function live(k) { emit('settings', k); applyVolumes(); applyHudVars(); }
function resetTab() {
  for (const d of SET_TABS[setTab]) { if (d.t === 'key') G.settings.keys[d.k] = DEFAULT_KEYS[d.k]; else if (d.k in DEFAULT_SETTINGS) G.settings[d.k] = DEFAULT_SETTINGS[d.k]; }
  emit('settings'); applyVolumes(); applyHudVars(); renderSettings(); sfx('click');
}
export const slotKey = i => keyName(G.settings.keys['slot' + (i + 1)]);
export function keyName(code) { if (!code) return '—'; return code.replace('Key', '').replace('Digit', '').replace('ShiftLeft', 'Maj G').replace('ShiftRight', 'Maj D').replace('ControlLeft', 'Ctrl G').replace('Space', 'Espace').replace('AltLeft', 'Alt').replace('Arrow', '↑').replace('Tab', 'Tab'); }
window.addEventListener('keydown', e => {
  if (!waitingKey) return; e.preventDefault(); e.stopPropagation();
  if (e.code !== 'Escape') { G.settings.keys[waitingKey.k] = e.code; }
  waitingKey.b.classList.remove('wait'); waitingKey.b.textContent = keyName(G.settings.keys[waitingKey.k]); waitingKey = null; saveSettings(); sfx('click');
}, true);
export function applyHudVars() {
  const S = G.settings; const r = document.documentElement.style;
  r.setProperty('--hud', S.hudScale); r.setProperty('--txt', S.textSize);
  const c = $('cross'); c.className = 'cross' + (S.crosshair === 'plus' ? ' plus' : S.crosshair === 'ring' ? ' ring' : S.crosshair === 'aucun' ? ' hidden' : '');
  c.style.setProperty('--cc', S.crossColor); if (S.crosshair === 'point') c.style.background = S.crossColor;
  $('fps').style.display = S.showFps ? 'block' : 'none';
  $('vignette').style.display = S.bloom ? 'block' : 'none';
  const cb = { aucun: 'none', deut: 'url(#cb-deut)', prot: 'url(#cb-prot)', trit: 'url(#cb-trit)' }[S.colorblind];
  $('game').style.filter = cb === 'none' ? '' : cb;
}
// filtres daltoniens
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute"><filter id="cb-deut"><feColorMatrix type="matrix" values="0.625 0.375 0 0 0 0.7 0.3 0 0 0 0 0.3 0.7 0 0 0 0 0 1 0"/></filter><filter id="cb-prot"><feColorMatrix type="matrix" values="0.567 0.433 0 0 0 0.558 0.442 0 0 0 0 0.242 0.758 0 0 0 0 0 1 0"/></filter><filter id="cb-trit"><feColorMatrix type="matrix" values="0.95 0.05 0 0 0 0 0.433 0.567 0 0 0 0.475 0.525 0 0 0 0 0 1 0"/></filter></svg>`);

// ---------- Icônes ----------
function specFromId(id) { const [, z, r, i] = id.split('_').map(Number); return speciesSpec(z, r, i); }
export function catchIcon(c) {
  if (c.kind === 'fish' || (c.id && c.id.startsWith('f_'))) return iconFor('fish_' + c.id, () => buildFish(c.spec || specFromId(c.id)));
  if (!c.model) return null;
  return iconFor('c_' + (c.vid || c.id) + (c.tint || ''), () => spawn(c.model, { tint: c.tint }));
}
const EMO = { crabe: 'crab', draugr: 'skull', kraken: 'kraken', jormun: 'serpent' };
function catchImg(c, cls = '') { const u = catchIcon(c); return u ? `<img class="${cls}" src="${u}">` : `<div class="big crea">${svg(EMO[c.id] || 'skull')}</div>`; }
export function skinIcon(s) {
  return iconFor('s_' + s.id, () => {
    if (s.slot === 'grappin') { const g = makeGrappin(s); g.userData.rodG.rotation.set(0, 0, .5); return g; }
    if (s.slot === 'gants') { const g = new THREE.Group(); const m = new THREE.MeshLambertMaterial({ color: s.color, flatShading: true, emissive: s.emissive || 0, emissiveIntensity: s.emissive ? .5 : 0 }); const palm = new THREE.Mesh(new THREE.BoxGeometry(.6, .5, .55), m); const f = new THREE.Mesh(new THREE.BoxGeometry(.6, .34, .3), m); f.position.set(0, .05, -.4); const th = new THREE.Mesh(new THREE.BoxGeometry(.18, .18, .4), m); th.position.set(-.3, -.05, -.25); th.rotation.y = .5; g.add(palm, f, th); if (s.proc) { const ex = gloveExtras(s, m, 1); ex.scale.setScalar(2.6); ex.position.z = .45; g.add(ex); } g.rotation.set(.3, 2.4, 0); return g; }
    if (s.slot === 'arc') { const b = makeBow(s); b.rotation.set(0, Math.PI / 2, 0); return b; }
    if (s.slot === 'lance' && s.proc) { const l = buildSpear(s); l.rotation.z = .6; return l; }
    if (s.slot === 'arme') { const w = buildWeapon(s, .8, .12); w.rotation.z = .5; return w; }
    return spawn(s.model, { tint: s.tint });
  });
}
function chestIcon(c) { return iconFor('ch2_' + c.id, () => spawn(c.model, { tint: c.tint })); }
const RUNE_ICON = '<div class="big runeico">ᚱ</div>';
const GOLD_ICON = '<div class="big"><span class="coin" style="display:inline-block;width:56px;height:56px"></span></div>';

// ---------- XP / niveaux ----------
export const xpNeed = l => Math.floor(120 * Math.pow(l, 1.45));
export const passTier = () => Math.min(50, 1 + Math.floor(G.profile.pass.xp / PASS_XP));
export function addXP(n) {
  const p = G.profile; p.xp += n; const before = passTier(); p.pass.xp += n;
  while (p.xp >= xpNeed(p.level)) { p.xp -= xpNeed(p.level); p.level++; p.runes += 25; banner(`NIVEAU ${p.level}`, '+25 runes', 'blue'); sfx('levelup'); }
  if (passTier() > before) { toast(`Passe de combat : palier ${passTier()} atteint !`, 'rune'); }
}

// ---------- Passe ----------
function renderPass() {
  const p = G.profile; const tier = passTier();
  $('p-runes').textContent = fmt(p.runes); $('p-tier').textContent = tier;
  const into = tier >= 50 ? PASS_XP : p.pass.xp % PASS_XP; $('p-xp').style.width = (into / PASS_XP * 100) + '%'; $('p-xptxt').textContent = tier >= 50 ? 'Passe terminé !' : `${into} / ${PASS_XP} XP jusqu'au palier ${tier + 1}`;
  $('p-buy').style.display = p.pass.premium ? 'none' : ''; $('p-buy').innerHTML = `${svg('star')} Débloquer le Premium · <b class="rnc">ᚱ</b> ${PASS_PREMIUM_PRICE}`;
  $('p-prem').classList.toggle('owned', !!p.pass.premium);
  const claimN = passRewards().filter(r => r.tier <= tier && (!p.pass.claimedFree.includes(r.tier) || (p.pass.premium && !p.pass.claimedPrem.includes(r.tier)))).length; $('p-claim').textContent = claimN ? `${claimN} récompense${claimN > 1 ? 's' : ''} à récupérer` : 'Tout est récupéré';
  // prochaine grosse récompense (skin du passe)
  const R = passRewards(); const nx = R.find(r => r.tier > tier && (r.prem.type === 'skin' || r.free.type === 'skin')) || R.find(r => r.prem.type === 'skin');
  if (nx) { const rw = nx.prem.type === 'skin' ? nx.prem : nx.free; const sk = SKIN_BY_ID[rw.id]; const col = RARITY[sk.r].color;
    $('p-next').style.setProperty('--rc', col);
    $('p-next').innerHTML = `<div class="pn-rays"></div><img src="${skinIcon(sk)}"><div class="pn-t"><small>Prochaine récompense phare · palier ${nx.tier}</small><b style="color:${col}">${esc(sk.name)}</b><span>${RARITY[sk.r].name} · ${slotName(sk.slot)}${nx.prem.type === 'skin' ? ' · Premium' : ''}</span></div>`; }
  $('p-claimall').style.display = claimN ? '' : 'none'; $('p-claimall').innerHTML = `${svg('gift')} Tout récupérer (${claimN})`;
  $('p-claimall').onclick = () => { let n = 0; for (const r of R) { if (r.tier > tier) continue; if (!p.pass.claimedFree.includes(r.tier)) { grantReward(r.free, 'pass'); p.pass.claimedFree.push(r.tier); n++; } if (p.pass.premium && !p.pass.claimedPrem.includes(r.tier)) { grantReward(r.prem, 'pass'); p.pass.claimedPrem.push(r.tier); n++; } } saveProfile(); sfx('legend'); renderPass(); };
  $('p-dots').innerHTML = R.map(r => `<i class="${r.tier < tier ? 'on' : r.tier === tier ? 'now' : ''} ${r.prem.type === 'skin' ? 'big' : ''}" data-tt="${r.tier}"></i>`).join('');
  $('p-dots').querySelectorAll('i').forEach(d => d.onclick = () => { $('passtrack').scrollLeft = Math.max(0, (+d.dataset.tt - 3) * 150); });
  const tr = $('passtrack'); tr.innerHTML = '';
  for (const r of R) {
    const col = el('div', 'ptier' + (r.tier <= tier ? ' reached' : '')); col.style.animationDelay = Math.min(r.tier, 12) * .03 + 's';
    col.innerHTML = `<div class="tn ${r.tier === tier ? 'now' : ''}"><span>${r.tier}</span></div>`;
    for (const [rw, prem] of [[r.free, false], [r.prem, true]]) {
      const claimed = (prem ? p.pass.claimedPrem : p.pass.claimedFree).includes(r.tier);
      const can = r.tier <= tier && !claimed && (!prem || p.pass.premium);
      const box = el('div', 'reward' + (prem ? ' prem' : '') + (claimed ? ' claimed' : '') + (can ? ' claimable' : '') + (prem && !p.pass.premium ? ' locked' : '') + (rw.type === 'skin' ? ' skin' : '')); box.style.setProperty('--rc', rewardColor(rw));
      box.innerHTML = rewardHTML(rw) + (can ? '<div class="claim">Récupérer</div>' : claimed ? `<div class="done">${svg('check')}</div>` : (prem && !p.pass.premium) ? `<div class="lk">${svg('lock')}</div>` : '');
      if (can) box.onclick = () => { grantReward(rw, 'pass'); (prem ? p.pass.claimedPrem : p.pass.claimedFree).push(r.tier); saveProfile(); renderPass(); };
      col.appendChild(box);
    }
    tr.appendChild(col);
  }
  setTimeout(() => { tr.scrollLeft = Math.max(0, (tier - 3) * 150); }, 50);
}
function rewardColor(rw) { if (rw.type === 'skin') return RARITY[SKIN_BY_ID[rw.id].r].color; if (rw.type === 'chest') return CHESTS.find(c => c.id === rw.id).color; if (rw.type === 'runes') return '#58c8e8'; return '#f2b34c'; }
function rewardHTML(rw) {
  if (rw.type === 'runes') return RUNE_ICON + `<div class="rn">${rw.n} runes</div>`;
  if (rw.type === 'gold') return GOLD_ICON + `<div class="rn">${fmt(rw.n)} or</div>`;
  if (rw.type === 'chest') { const c = CHESTS.find(c => c.id === rw.id); return `<img src="${chestIcon(c)}"><div class="rn">${c.name}</div>`; }
  if (rw.type === 'skin') { const s = SKIN_BY_ID[rw.id]; return `<div class="rtier" style="color:${RARITY[s.r].color}">${RARITY[s.r].name}</div><img src="${skinIcon(s)}"><div class="rn" style="color:${RARITY[s.r].color}">${s.name}</div>`; }
  return '';
}
export function grantReward(rw, src) {
  const p = G.profile;
  if (rw.type === 'runes') { p.runes += rw.n; toast(`+${rw.n} runes`, 'rune'); sfx('coin'); }
  else if (rw.type === 'gold') { if (G.slot) TY.addGold(rw.n, 'pass'); else p.pendingGold = (p.pendingGold || 0) + rw.n; toast(`+${fmt(rw.n)} or`, 'good'); sfx('sell'); }
  else if (rw.type === 'chest') { p.chests[rw.id] = (p.chests[rw.id] || 0) + 1; toast(`+1 ${CHESTS.find(c => c.id === rw.id).name}`, 'good'); sfx('chestshake'); }
  else if (rw.type === 'skin') giveSkin(rw.id);
  saveProfile();
}
function giveSkin(id) {
  const p = G.profile; const s = SKIN_BY_ID[id];
  if (p.skins.includes(id)) { const n = [10, 25, 60, 150, 400, 1000][s.r]; p.runes += n; toast(`Doublon : ${s.name} → +${n} runes`, 'rune'); return false; }
  p.skins.push(id); toast(`Nouveau skin : ${s.name} !`, 'good'); sfx('rare'); return true;
}
function buyPremium() {
  const p = G.profile; if (p.pass.premium) return;
  if (p.runes < PASS_PREMIUM_PRICE) { sfx('error'); modal('Pas assez de runes', `<p>Il te faut ${PASS_PREMIUM_PRICE} runes. Tu en gagnes en montant de niveau, avec le passe gratuit, la récompense du jour et les prises mythiques.</p>`, [{ t: 'OK', c: 'gold' }]); return; }
  modal('Passe Premium', `<p>Débloquer le Passe Premium de la Saison 1 pour <b>${PASS_PREMIUM_PRICE} runes</b> ? Tu récupères tout de suite les récompenses des paliers déjà atteints.</p>`, [{ t: 'Annuler' }, { t: 'Débloquer', c: 'gold', f: () => { p.runes -= PASS_PREMIUM_PRICE; p.pass.premium = true; saveProfile(); sfx('legend'); renderPass(); banner('PASSE PREMIUM', 'Débloqué !', 'gold'); } }]);
}

// ---------- Boutique ----------
function renderShop() {
  $('s-runes').textContent = fmt(G.profile.runes);
  const body = $('shopbody'); body.innerHTML = ''; const tab = UI.shopTab || 'coffres';
  if (tab === 'coffres') {
    const best = CHESTS[3]; const hero = el('div', 'shophero'); hero.style.setProperty('--cc', best.color);
    const seed = dayNum(); const myth = SKINS.filter(s => s.r >= 4); const feat = [0, 1, 2, 3, 4].map(k => myth[(seed * 31 + k * 97) % myth.length]);
    hero.innerHTML = `<div class="sh-txt"><small>À la une</small><h3>${best.name}</h3><p>10 % de chances d'obtenir un skin <b style="color:${RARITY[5].color}">Mythique</b> avec une inspection de légende. Aucun objet commun.</p>
      <div class="sh-feat">${feat.map(f => `<div class="sf" style="--rc:${RARITY[f.r].color}" title="${esc(f.name)}"><img src="${skinIcon(f)}"></div>`).join('')}<span>et ${fmt(SKINS.filter(s => s.r >= 2).length)} autres skins possibles</span></div>
      <button class="btn gold big" id="sh-buyhero">Ouvrir · <b class="rnc">ᚱ</b> ${best.price}</button></div><div class="sh-art"><div class="pn-rays"></div><img src="${chestIcon(best)}"></div><div class="sh-tm">${svg('star')} Nouvelles offres du jour dans ${(() => { const m = 1440 - (new Date().getHours() * 60 + new Date().getMinutes()); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); })()}</div>`;
    body.appendChild(hero);
    hero.querySelector('#sh-buyhero').onclick = () => { if (G.profile.runes < best.price) { sfx('error'); toast('Pas assez de runes', 'warn'); return; } G.profile.runes -= best.price; saveProfile(); openChest(best); };
    body.appendChild(el('div', 'shsec', `<h3>Coffres</h3><span>Chaque coffre donne un skin. Les doublons se changent en runes.</span>`));
    const g = el('div', 'chestgrid');
    CHESTS.forEach((c, i) => {
      const owned = G.profile.chests[c.id] || 0;
      const d = el('div', 'chest'); d.style.setProperty('--cc', c.color); d.style.animationDelay = i * .06 + 's';
      const odds = c.odds.map((o, r) => ({ o, r })).filter(x => x.o);
      d.innerHTML = `${owned ? `<div class="owned">x${owned}</div>` : ''}<div class="ch-tier">${['Commun', 'Solide', 'Royal', 'Divin'][i]}</div><div class="podium"><img src="${chestIcon(c)}"></div><h3>${c.name}</h3>
        <div class="maxr">Jusqu'à <b style="color:${RARITY[odds[odds.length - 1].r].color}">${RARITY[odds[odds.length - 1].r].name}</b></div>
        <div class="oddbar">${odds.map(x => `<i style="flex:${x.o};background:${RARITY[x.r].color}"></i>`).join('')}</div>
        <div class="oddlist">${odds.map(x => `<div><span style="color:${RARITY[x.r].color}">${RARITY[x.r].name}</span><b>${x.o}%</b></div>`).join('')}</div>
        <div class="btns">${owned ? `<button class="btn gold big">Ouvrir · ${owned}</button>` : ''}<button class="btn ${owned ? 'ghost' : 'gold big'}">Acheter · <b class="rnc">ᚱ</b> ${c.price}</button></div>`;
      const bs = d.querySelectorAll('button');
      if (owned) bs[0].onclick = () => { G.profile.chests[c.id]--; openChest(c); };
      bs[owned ? 1 : 0].onclick = () => { if (G.profile.runes < c.price) { sfx('error'); toast('Pas assez de runes', 'warn'); return; } G.profile.runes -= c.price; saveProfile(); openChest(c); };
      g.appendChild(d);
    });
    body.appendChild(g);
  } else if (tab === 'jour') {
    const seed = dayNum(); const pool = SKINS.filter(s => s.r > 0);
    const picks = [1, 2, 3, 4].map(r => { const pr = pool.filter(x => x.r === r); return pr[(seed * 7919 + r * 131) % pr.length]; }).filter(Boolean);
    const g = el('div', 'offerrow');
    picks.forEach((s, i) => {
      const price = [0, 200, 400, 800, 1500, 2600][s.r]; const owned = G.profile.skins.includes(s.id);
      const d = el('div', 'chest offer' + (owned ? ' owned' : '')); d.style.setProperty('--cc', RARITY[s.r].color); d.style.animationDelay = i * .06 + 's';
      d.innerHTML = `${owned ? '<div class="ribbon">Possédé</div>' : ''}<div class="ch-tier" style="color:${RARITY[s.r].color}">${RARITY[s.r].name}</div><div class="podium"><div class="pn-rays"></div><img src="${skinIcon(s)}"></div><h3 style="color:${RARITY[s.r].color}">${s.name}</h3><div class="oddlist"><div><span>${slotName(s.slot)}</span><b>${['', 'Peu commun', 'Rare', 'Épique', 'Légendaire', 'Mythique'][s.r]}</b></div></div><div class="insp">${INSP_DESC[s.r]}</div><div class="btns"><button class="btn gold big" ${owned ? 'disabled' : ''}>${owned ? 'Possédé' : `Acheter · <b class="rnc">ᚱ</b> ${price}`}</button></div>`;
      d.querySelector('button').onclick = () => { if (G.profile.runes < price) { sfx('error'); toast('Pas assez de runes', 'warn'); return; } G.profile.runes -= price; giveSkin(s.id); saveProfile(); renderShop(); };
      g.appendChild(d);
    });
    const m = 1440 - (new Date().getHours() * 60 + new Date().getMinutes());
    body.appendChild(el('div', 'shsec', `<h3>Offres du jour</h3><span>${svg('star')} Quatre skins choisis par les dieux · nouvelles offres dans <b>${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}</b></span>`));
    body.appendChild(g);
  } else {
    runesView(body, () => { if (UI.shopTab === 'runes') renderShop(); });
  }
}
const slotName = s => ({ grappin: 'Grappin', arme: 'Arme', gants: 'Gants', arc: 'Arc', lance: 'Lance' }[s]);

function rollChest(c) {
  let x = Math.random() * 100, r = 0; for (; r < 5; r++) { if (x < c.odds[r]) break; x -= c.odds[r]; }
  while (r >= 0 && !c.odds[r]) r++;
  const pool = SKINS.filter(s => s.r === r && s.id.indexOf('_base') < 0);
  return pick(pool.length ? pool : SKINS.filter(s => s.r === 1));
}
function openChest(c) {
  UI.chestBack = UI.cur; show('chestopen'); G.profile.stats.chestsOpened++;
  $('co-title').textContent = c.name; $('co-result').innerHTML = ''; $('co-ok').style.visibility = 'hidden';
  const win = rollChest(c);
  const strip = $('ro-strip'); strip.innerHTML = ''; strip.style.transition = 'none'; strip.style.transform = 'translateX(0)';
  const items = []; for (let i = 0; i < 46; i++) items.push(i === 40 ? win : rollChest(c));
  for (const s of items) { const d = el('div', 'ro-item'); d.style.setProperty('--rc', RARITY[s.r].color); d.innerHTML = `<img src="${skinIcon(s)}"><div>${s.name}</div>`; strip.appendChild(d); }
  sfx('chestshake');
  const W = 180, rw = document.querySelector('.roulette').clientWidth;
  const target = 40 * W + 85 - rw / 2 + rand(-60, 60);
  requestAnimationFrame(() => requestAnimationFrame(() => { strip.style.transition = 'transform 6s cubic-bezier(.08,.6,.12,1)'; strip.style.transform = `translateX(${-target}px)`; }));
  // tics sonores
  let lastIdx = -1; const t0 = performance.now();
  const tick = () => {
    const m = new DOMMatrix(getComputedStyle(strip).transform); const x = -m.m41; const idx = Math.floor((x + rw / 2) / W);
    if (idx !== lastIdx) { lastIdx = idx; sfx('tick'); }
    if (performance.now() - t0 < 6100) requestAnimationFrame(tick);
    else {
      const isNew = giveSkin(win.id); saveProfile();
      sfx(win.r >= 4 ? 'legend' : win.r >= 2 ? 'rare' : 'chestopen');
      $('co-result').innerHTML = `<div class="rrar" style="color:${RARITY[win.r].color}">${RARITY[win.r].name}</div><div class="rname" style="color:${RARITY[win.r].color};text-shadow:0 0 30px ${RARITY[win.r].color}">${win.name}</div><div style="color:var(--muted)">${slotName(win.slot)}${isNew ? '' : ' · doublon converti en runes'}</div>`;
      $('co-ok').style.visibility = 'visible';
      if (win.r >= 3 && !G.settings.reduceFlash) flash(.5, RARITY[win.r].color);
    }
  };
  requestAnimationFrame(tick);
}

// ---------- Casier ----------
let lockTab = 'arme', lockR = -1, lockOwned = false, lockShow = 60, lockSel = null;
const iconObs = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { const im = e.target; const sk = SKIN_BY_ID[im.dataset.sk]; if (sk) im.src = skinIcon(sk); iconObs.unobserve(im); } }, { rootMargin: '200px' });
const INSP_DESC = ['Petit coup d\'œil', 'Rotation stylée', 'Lancers et jongles', 'Spin 360 et figures', 'Boomerang, hélico, effets lumineux', 'Spectacle mythique de plus de 10 s : lévitation, orbites, impacts'];
function renderLocker() {
  const tabs = $('lockertabs'); tabs.innerHTML = '';
  for (const s of ['arme', 'grappin', 'arc', 'lance', 'gants']) { const own = SKINS.filter(k => k.slot === s && G.profile.skins.includes(k.id)).length, tot = SKINS.filter(k => k.slot === s).length; const b = el('button', 'tab' + (s === lockTab ? ' on' : ''), `${slotName(s)} <small style="opacity:.6">${own}/${tot}</small>`); b.onclick = () => { lockTab = s; lockShow = 60; renderLocker(); sfx('click'); }; tabs.appendChild(b); }
  const body = $('lockerbody'); body.className = ''; body.style.cssText = 'display:flex;flex-direction:column;flex:1;min-height:0';
  body.innerHTML = `<div class="lockbar">${[-1, 0, 1, 2, 3, 4, 5].map(r => `<button class="chip ${lockR === r ? 'on' : ''}" data-r="${r}" style="--cc:${r < 0 ? '#ffcf6a' : RARITY[r].color}">${r < 0 ? 'Toutes' : RARITY[r].name}</button>`).join('')}<button class="chip ${lockOwned ? 'on' : ''}" id="lk-own">Possédés seulement</button></div><div class="lockwrap"><div class="skingrid" id="lk-grid"></div><div class="lockprev" id="lk-prev"></div></div>`;
  body.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { lockR = +b.dataset.r; lockShow = 60; renderLocker(); sfx('click'); });
  $('lk-own').onclick = () => { lockOwned = !lockOwned; lockShow = 60; renderLocker(); sfx('click'); };
  const list = SKINS.filter(s => s.slot === lockTab && (lockR < 0 || s.r === lockR) && (!lockOwned || G.profile.skins.includes(s.id)))
    .sort((a, b) => (G.profile.skins.includes(b.id) - G.profile.skins.includes(a.id)) || b.r - a.r);
  const g = $('lk-grid');
  list.slice(0, lockShow).forEach((s, i) => {
    const own = G.profile.skins.includes(s.id), eq = G.profile.equipped[s.slot] === s.id;
    const d = el('div', 'skin' + (own ? '' : ' locked') + (eq ? ' eq' : '')); d.style.setProperty('--rc', RARITY[s.r].color); d.style.animationDelay = Math.min(i, 30) * .015 + 's';
    d.innerHTML = `<img data-sk="${s.id}"><div class="sn">${s.name}</div><div class="sr">${RARITY[s.r].name}</div>`;
    iconObs.observe(d.querySelector('img'));
    d.onclick = () => { lockSel = s; renderPrev(); sfx('hover'); if (own) { equipSkin(s); renderLocker(); } };
    g.appendChild(d);
  });
  if (list.length > lockShow) { const m = el('button', 'btn ghost more', `Afficher plus (${list.length - lockShow} restants)`); m.onclick = () => { lockShow += 120; renderLocker(); }; g.appendChild(m); }
  if (!list.length) g.innerHTML = '<p style="color:var(--muted);padding:20px">Aucun skin ici. Ouvre des coffres à la boutique !</p>';
  if (!lockSel || lockSel.slot !== lockTab) lockSel = SKIN_BY_ID[G.profile.equipped[lockTab]] || list[0];
  renderPrev();
}
function renderPrev() {
  const s = lockSel, pv = $('lk-prev'); if (!s || !pv) return;
  const own = G.profile.skins.includes(s.id), eq = G.profile.equipped[s.slot] === s.id;
  pv.innerHTML = `<img src="${skinIcon(s)}"><div class="sr" style="color:${RARITY[s.r].color};font-weight:900;letter-spacing:3px;text-transform:uppercase;font-size:12px">${RARITY[s.r].name}</div><div class="pn" style="color:${RARITY[s.r].color}">${s.name}</div><div class="pa">Inspection : ${INSP_DESC[s.r]}</div>${own ? `<button class="btn gold" id="lk-try">${eq ? 'Équipé · ' : ''}Équiper et inspecter</button>` : `<div class="pa">${svg('lock', 'sm')} Trouve-le dans un coffre</div>`}`;
  const b = $('lk-try'); if (b) b.onclick = () => { equipSkin(s); if (G.slot) { emit('resume'); setTimeout(() => { const slotIdx = s.slot === 'gants' ? -1 : G.slot.hotbar.indexOf(s.slot); if (s.slot !== 'gants' && slotIdx < 0) return; import('./player.js').then(m => { if (P.slot !== slotIdx) m.selectSlot(slotIdx); setTimeout(() => m.startInspect(), 700); }); }, 200); } else renderLocker(); };
}
export function equipSkin(s) { G.profile.equipped[s.slot] = s.id; saveProfile(); sfx('equip'); emit('skin', s.slot); }

// ---------- En ligne ----------
function renderOnline() {
  const O = G.online; const S = G.settings.online ||= { mode: 'public', code: '' };
  const st = { off: 'Hors ligne', connexion: 'Connexion…', pret: 'Prêt', en_ligne: 'Connecté', indispo: 'Indisponible' }[O ? O.status : 'indispo'];
  const n = O && O.room ? O.room.peers().filter(p => p.kind === 'viewer').length : 0;
  const card = (mode, ic, t, d, extra = '') => `<div class="onc ${S.mode === mode ? 'on' : ''}" data-om="${mode}"><div class="oi">${svg(ic)}</div><div class="ot"><b>${t}</b><small>${d}</small>${extra}</div></div>`;
  $('onl').innerHTML = `<div class="onl-st ${O ? O.status : 'indispo'}"><span class="dot"></span>${st}${O && O.room ? ` · <b>${n}</b> joueur${n > 1 ? 's' : ''} sur ce serveur${O.world > 1 ? ' (monde ' + O.world + ')' : ''}` : ''}</div>
    ${O && O.status === 'indispo' ? `<p class="onl-warn">${svg('warning')} Le mode en ligne n'est pas disponible ici. Joue sur le lien Cloudflare du jeu (n'importe qui peut rejoindre), ou sur claude.ai en étant connecté à ton compte.</p>` : ''}
    ${O && O.cloud ? `<div class="onl-share">${svg('map')} <span>Serveur Cloudflare · tes amis jouent avec le .exe ou sur ce lien :</span><b id="onl-url">${esc(O.cloudURL || location.origin)}</b><button class="btn ghost" id="onl-copy">Copier</button></div>` : ''}
    <div class="onl-grid">
      ${card('public', 'map', 'Serveur public', 'Tout le monde qui a accès au jeu se retrouve dans le même monde.')}
      ${card('prive', 'key', 'Partie en équipe', 'Seuls les amis qui entrent le même code te rejoignent, et vous construisez la même ville ensemble.', `<div class="ocode"><input id="onl-code" maxlength="24" placeholder="code (ex. drakkar42)" value="${esc(S.code || '')}"><button class="btn ghost" id="onl-rand">${svg('dice')}</button></div><div class="orole"><button class="${(S.team || 'guest') === 'host' ? 'on' : ''}" data-role="host">${svg('castle')} J'héberge ma ville</button><button class="${(S.team || 'guest') === 'guest' ? 'on' : ''}" data-role="guest">${svg('person')} Je rejoins l'équipe</button></div>`)}
      ${card('off', 'close', 'Hors ligne', 'Tu joues seul, personne ne te voit.')}
    </div>
    <p class="onl-help"><b>En équipe</b> : un ami héberge sa ville avec sa sauvegarde, les autres la rejoignent. Tout l'or que les invités gagnent (ventes, quêtes) va au <b>trésor de l'équipe</b>, et chacun peut construire et améliorer les bâtiments et agrandir la ville avec ce trésor. Ton inventaire, tes outils et ta propre ville restent intacts dans ta sauvegarde.<br>Sur le serveur public, vous vous voyez dans le même monde, vous discutez avec <kbd>${keyName(G.settings.keys.chat)}</kbd>, la liste des joueurs s'affiche avec <kbd>${keyName(G.settings.keys.joueurs)}</kbd> et vos plus belles prises sont annoncées à tout le serveur.</p>
    <div class="onl-act"><button class="btn gold" id="onl-go">${svg('play')} Appliquer et jouer</button></div>`;
  $('onl').querySelectorAll('[data-om]').forEach(c => c.onclick = e => { if (e.target.closest('input,button')) return; S.mode = c.dataset.om; saveSettings(); renderOnline(); sfx('click'); });
  const ci = $('onl-code'); if (ci) { ci.onclick = e => e.stopPropagation(); ci.oninput = () => { S.code = ci.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''); S.mode = 'prive'; saveSettings(); }; ci.onkeydown = e => e.stopPropagation(); }
  $('onl').querySelectorAll('[data-role]').forEach(b => b.onclick = e => { e.stopPropagation(); S.team = b.dataset.role; S.mode = 'prive'; saveSettings(); renderOnline(); sfx('click'); });
  const cp = $('onl-copy'); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(G.online.cloudURL || location.origin); cp.textContent = 'Copié'; } catch (e) { cp.textContent = 'Sélectionne le lien'; } };
  const rb = $('onl-rand'); if (rb) rb.onclick = e => { e.stopPropagation(); S.code = 'viking' + Math.floor(Math.random() * 9000 + 1000); S.mode = 'prive'; saveSettings(); renderOnline(); };
  $('onl-go').onclick = async () => {
    sfx('click'); const m = await import('./online.js');
    if (S.mode === 'off') await m.leaveServer(); else if (S.mode === 'prive' && !S.code) { toast('Entre un code pour ta partie privée', 'warn'); return; } else if (S.mode === 'prive') await m.joinServer('p-' + S.code, S.team || 'guest'); else await m.joinPublic();
    if (G.state === 'paused') show('pause'); else { UI.back = 'menu'; show('slots'); }
  };
}
on('onlineStatus', () => { if (UI.cur === 'online') renderOnline(); const mo = $('m-online'); if (mo && G.online) mo.textContent = G.online.status === 'en_ligne' ? `Connecté · ${G.online.room ? G.online.room.peers().filter(p => p.kind === 'viewer').length : 0} joueur(s)` : G.online.status === 'indispo' ? 'Indisponible ici' : 'Joue avec tes amis'; });

// ---------- HUD ----------
function buildHotbar() {
  const hb = $('hotbar'); hb.innerHTML = '';
  for (let i = 0; i < 6; i++) { const d = el('div', 'hs', `<span class="k">${i + 1}</span><img><span class="em"></span><span class="fist">${svg('fist')}</span><span class="n"></span><div class="cd" style="display:none"></div>`); hb.appendChild(d); }
}
// icône d'un objet de la barre (outil avec son skin, ou nourriture)
export function itemIcon(id) {
  if (!id) return { img: '' };
  if (id.startsWith('f:')) return { img: itemURL(id.slice(2)) };
  const eq = G.profile.equipped; const sk = SKIN_BY_ID[eq[id]] || (id === 'lance' ? SKIN_BY_ID['l_WP_Spear_01_brut'] : null);
  return sk ? { img: skinIcon(sk) } : { img: itemURL('t_' + id) };
}
export const itemName = id => !id ? 'Vide (poings)' : id.startsWith('f:') ? RPG.FOODS[id.slice(2)]?.n : RPG.TOOLS[id]?.n;
let hbSig = '';
export function refreshHotbarIcons(force = true) {
  const S = G.slot; if (!S) return; const items = $('hotbar').children; if (!items.length) return;
  const sig = S.hotbar.map(h => h ? h + ':' + RPG.itemCount(h) : '-').join('|') + JSON.stringify(G.profile.equipped) + [0, 1, 2, 3, 4, 5].map(slotKey).join('') + JSON.stringify(G.settings.keys);
  if (!force && sig === hbSig) return; hbSig = sig;
  { const K = G.settings.keys; $('keyhint').textContent = `[${keyName(K.sac)}] Inventaire · [${keyName(K.personnage)}] Personnage et artisanat · [${keyName(K.quetes)}] Quêtes · [${keyName(K.feu)}] Feu de camp`; }
  S.hotbar.forEach((id, i) => {
    const d = items[i]; d.querySelector('.k').textContent = slotKey(i); const ic = itemIcon(id); const im = d.querySelector('img'); const em = d.querySelector('.em'); const n = d.querySelector('.n');
    im.style.display = ic.img ? '' : 'none'; if (ic.img && im.src !== ic.img) im.src = ic.img; em.textContent = ic.em || ''; 
    const c = id && id.startsWith('f:') ? RPG.itemCount(id) : -1; n.textContent = c >= 0 ? '×' + c : ''; d.classList.toggle('zero', c === 0); d.classList.toggle('empty', !id); d.title = itemName(id);
  });
}
on('hotbarChanged', () => refreshHotbarIcons(true));
let hudT = 0, lastGold = -1, shownGold = 0;
export function updateHUD(dt) {
  const S = G.slot; if (!S) return;
  shownGold += (S.gold - shownGold) * Math.min(1, dt * 10); if (Math.abs(S.gold - shownGold) < 1) shownGold = S.gold;
  $('h-gold').textContent = fmt(shownGold); { const tg = $('h-team'); if (tg) { const on2 = G.team && (G.team.role === 'host' || G.team.hostPeer); tg.style.display = on2 ? '' : 'none'; if (on2) tg.textContent = G.team.role === 'host' ? 'Trésor d\'équipe · hôte' : 'Trésor d\'équipe'; } }
  hudT -= dt; if (hudT > 0) return; hudT = .1;
  const p = G.profile;
  $('h-runes').textContent = fmt(p.runes); $('h-lvl').textContent = p.level; $('h-xp').style.width = (p.xp / xpNeed(p.level) * 100) + '%';
  $('h-pass').textContent = `Passe · palier ${passTier()}`;
  $('h-zone').textContent = ZONES[G.zone].name; $('h-prod').textContent = `+${fmt(TY.T.prodRate)} /s`;
  $('h-raid').textContent = Object.keys(S.buildings).length ? `Prochain raid : ${Math.max(0, Math.ceil(S.raidTimer / 60))} min` : '';
  $('h-hp').style.width = (P.hp / P.maxHp * 100) + '%'; $('h-hptxt').textContent = Math.ceil(P.hp);
  if (S.surv) { const sv = S.surv; const sm = 100 * (1 + RPG.stat('stam'));
    $('s-hun').style.width = sv.hunger + '%'; $('s-war').style.width = sv.warmth + '%'; $('s-sta').style.width = (sv.stam / sm * 100) + '%';
    $('s-hun').parentElement.parentElement.classList.toggle('low', sv.hunger < 20); $('s-war').parentElement.parentElement.classList.toggle('low', sv.warmth < 25);
    const h = Math.floor(S.day * 24), mi = Math.floor((S.day * 24 - h) * 60); const night = G.world && G.world.night;
    $('h-clock').innerHTML = `${svg(night ? 'moon' : 'sun')} ${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')} · jour ${(S.dayCount || 0) + 1}`;
    const bf = Object.entries(S.buffs || {}).filter(([k]) => k !== '_').map(([k, v]) => `<div class="buff">${{ force: svg('arm') + ' Force', chaud: svg('warmth') + ' Chaleur', chance: svg('clover') + ' Chance', endurance: svg('stamina') + ' Endurance', tout: svg('feast') + ' Festin', hydromel: svg('horn') + ' Hydromel', malade: svg('sick') + ' Malade' }[k] || k} · ${Math.ceil(v)} s</div>`).join('');
    $('buffs').innerHTML = bf + (S.bait && S.baitStock && S.baitStock[S.bait] ? `<div class="buff">${svg('worm')} ${RPG.BAITS[S.bait].n} ×${S.baitStock[S.bait]}</div>` : ''); }
  const cap = TY.bagCap(); $('h-bag').textContent = `${S.bag.length}/${cap}`; $('bagbtn').classList.toggle('full', S.bag.length >= cap);
  refreshHotbarIcons(false);
  [...$('hotbar').children].forEach((d, i) => { d.classList.toggle('on', i === P.slot); const cd = d.querySelector('.cd'); const v = S.hotbar[i] === 'lance' ? P.spearCd : 0; cd.style.display = v > 0 ? 'grid' : 'none'; cd.textContent = v > 0 ? Math.ceil(v) : ''; });
  $('hurt').style.opacity = Math.max(P.hurtFlash * .9, P.hp < 30 ? .35 + Math.sin(G.time * 5) * .15 : 0);
  // barre de lancer
  const ch = VM.action === 'charge' || VM.action === 'draw' || VM.action === 'aim';
  $('charge').classList.toggle('on', ch); $('chargefill').style.width = (VM.charge * 100) + '%';
  // combat de remontée
  const H = G.hook; const st = $('struggle');
  if (H && H.state === 'reel' && H.catch) {
    st.classList.add('on'); $('st-name').textContent = '???'; $('st-name').style.color = RARITY[H.catch.r].color;
    $('st-hp').style.width = (H.stamina * 100) + '%'; $('st-ten').style.width = (Math.min(1, H.tension) * 100) + '%';
    const wb = $('st-ten').parentElement; wb.classList.toggle('hot', H.tension > .6); wb.classList.toggle('crit', H.tension > .85);
    const pl = $('st-pull'); pl.textContent = H.pullDir < 0 ? '◀◀' : H.pullDir > 0 ? '▶▶' : ''; pl.className = 'st-pull ' + (H.pullDir < 0 ? 'l' : H.pullDir > 0 ? 'r' : '');
  } else st.classList.remove('on');
  // boss
  const B = G.combat.boss; const bb = $('bossbar');
  if (B) { bb.classList.add('on'); $('bb-name').textContent = B.name; $('bb-fill').style.width = Math.max(0, B.hp / B.maxHp * 100) + '%'; $('bb-time').textContent = `S'enfuit dans ${Math.ceil(B.timer)} s`; } else bb.classList.remove('on');
  $('insphint').textContent = `Inspecter [${keyName(G.settings.keys.inspecter)}]`;
  const ins = $('inspname'); const inspecting = !!VM.insp;
  if (inspecting) { const sk = VM.insp.skin; const r = RARITY[sk.r || 0]; ins.innerHTML = `<small style="color:${r.color}">Inspection ${r.name}</small><b style="color:${r.color}">${sk.name}</b>`; }
  ins.classList.toggle('on', inspecting);
  $('tuto').style.display = G.state === 'play' || G.state === 'panel' ? '' : 'none'; $('tuto').classList.toggle('overpanel', G.state === 'panel');
  const Bt = G.boat; const drv = Bt && Bt.driving; $('boathud').classList.toggle('on', !!drv); $('hotbar').style.display = drv ? 'none' : ''; $('insphint').style.display = drv ? 'none' : '';
  if (drv) { $('bh-kn').textContent = Math.round(Math.abs(Bt.speed) * 1.94); $('bh-thr').style.width = Math.abs(Bt.throttle) * 100 + '%'; }
  // boussole
  const yaw = drv ? Bt.yaw + Math.PI + Bt.look : P.yaw; const deg = a => ((a * 180 / Math.PI) % 360 + 360) % 360;
  const heading = deg(-yaw); const W2 = $('compass').clientWidth || 500; const pxDeg = W2 / 120;
  const marks = [['N', 180], ['E', 270], ['S', 0], ['O', 90]].map(([n, a]) => ({ n, a, c: '' }));
  const pos = drv ? Bt.pos : P.pos;
  for (const is of ISLANDS) { const a = deg(Math.atan2(-(is.x - pos.x), -(is.z - pos.z))); marks.push({ n: '▲ ' + is.name + ' ' + Math.round(Math.hypot(is.x - pos.x, is.z - pos.z)) + ' m', a: (360 - a) % 360, c: 'isl' }); }
  if (Math.hypot(pos.x, pos.z) > 120) { const a = deg(Math.atan2(-(0 - pos.x), -(30 - pos.z))); marks.push({ n: '⌂ Village', a: (360 - a) % 360, c: 'isl' }); }
  $('cp-strip').innerHTML = marks.map(m => { let d = ((m.a - heading + 540) % 360) - 180; if (Math.abs(d) > 60) return ''; return `<span class="${m.c}" style="left:${W2 / 2 + d * pxDeg}px">${m.n}</span>`; }).join('');
  const near = ISLANDS.map(is => ({ is, d: Math.hypot(is.x - pos.x, is.z - pos.z) - is.R })).sort((a, b) => a.d - b.d)[0];
  $('compass').style.display = G.interior && G.interior.cur ? 'none' : '';
  $('cp-near').textContent = near && near.d < 150 ? `${near.is.name} · ${near.is.desc}` : (Math.hypot(pos.x, pos.z) > 230 && pos.x < 2000 && pos.x > -2000 ? 'Haute mer · prises plus rares' : '');
}
export function setPrompt(txt) { const p = $('prompt'); if (txt) { if (p.textContent !== txt) p.textContent = txt; p.classList.add('on'); } else p.classList.remove('on'); }

// ---------- Retours visuels ----------
export function toast(msg, kind = '') {
  const t = el('div', 'toast ' + kind, msg); $('toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 3200);
  while ($('toasts').children.length > 5) $('toasts').firstChild.remove();
}
let bannerTO;
export function banner(t, s = '', kind = '') {
  const b = $('banner'); b.className = 'banner on ' + kind; b.innerHTML = `<div class="bt">${t}</div><div class="bs">${s}</div>`;
  clearTimeout(bannerTO); bannerTO = setTimeout(() => b.classList.remove('on'), 2800);
}
let trickTO;
export function showTrick(list, mult) {
  const tr = $('trick'); tr.className = ''; tr.innerHTML = '<div class="tk title">TRICK SHOT</div>';
  list.forEach((t, i) => { const d = el('div', 'tk', t.n); d.style.animationDelay = (i * .12 + .1) + 's'; tr.appendChild(d); });
  const m = el('div', 'tk mult', 'x' + mult.toFixed(1)); m.style.animationDelay = (list.length * .12 + .2) + 's'; tr.appendChild(m);
  clearTimeout(trickTO); trickTO = setTimeout(() => { tr.classList.add('out'); }, 2600);
  if (!G.settings.reduceFlash) flash(.25, '#ffd34a');
}
let cardTO;
export function showCatch(c, isNew) {
  const d = $('catchcard'); const col = RARITY[c.r].color; d.style.setProperty('--rc', col);
  d.innerHTML = `${catchImg(c, 'cimg')}<div class="cr">${RARITY[c.r].name}${isNew ? '<span class="new">NOUVEAU</span>' : ''}</div><div class="cn" style="color:${col}">${c.name}</div><div class="cs">${stars(c.stars, 5)}</div><div class="cv"><span class="price">${fmt(c.value)}</span>${c.trick > 1 ? ` <small style="color:#ffb02a">(trick x${c.trick.toFixed(1)})</small>` : ''}</div>`;
  d.classList.remove('on'); void d.offsetWidth; d.classList.add('on');
  clearTimeout(cardTO); cardTO = setTimeout(() => d.classList.remove('on'), 3200);
  if (c.r >= 4 && !G.settings.reduceFlash) flash(.6, col);
}
export function flash(a = .5, color = '#fff') { const f = $('flash'); f.style.background = color; f.style.transition = 'none'; f.style.opacity = G.settings.reduceFlash ? a * .3 : a; requestAnimationFrame(() => { f.style.transition = 'opacity .6s'; f.style.opacity = 0; }); }

// ---------- Modales ----------
// les fenêtres libèrent la souris pendant la partie, puis la reverrouillent
let moWasPlay = false, moDefault = null;
export function modal(title, body, btns) {
  $('mo-title').textContent = title; $('mo-body').innerHTML = body; const b = $('mo-btns'); b.innerHTML = '';
  if (G.state === 'play') { moWasPlay = true; G.state = 'panel'; try { document.exitPointerLock(); } catch (e) { } }
  const close = f => { $('modal').classList.remove('show'); sfx('click'); moDefault = null; if (moWasPlay) { moWasPlay = false; emit('panelClose'); } f && f(); };
  for (const x of btns) { const bt = el('button', 'btn ' + (x.c || 'ghost'), x.t); bt.onclick = () => close(x.f); b.appendChild(bt); }
  moDefault = () => close(btns[btns.length - 1].f);
  $('modal').classList.add('show');
}
addEventListener('keydown', e => { if (moDefault && $('modal').classList.contains('show') && e.code === 'Enter' && !$('mo-in')) { e.preventDefault(); moDefault(); } }, true);
function modalInput(title, val, cb) {
  modal(title, `<input type="text" id="mo-in" maxlength="24" value="${esc(val)}">`, [{ t: 'Annuler' }, { t: 'Valider', c: 'gold', f: () => cb($('mo-in').value.trim()) }]);
  const i = $('mo-in'); setTimeout(() => { i.focus(); i.select(); }, 50);
  i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { $('modal').classList.remove('show'); cb(i.value.trim()); } };
}

// ---------- Panneaux en jeu ----------
export function openPanel(kind, arg) {
  UI.panel = { kind, arg }; emit('panelOpen', kind);
  for (const s of SCREENS) if (s !== 'panel') $(s).classList.remove('show');
  $('panel').classList.add('show'); renderPanel(); sfx('click');
}
export function closePanel() { $('panel').classList.remove('show'); UI.panel = null; emit('panelClose'); sfx('back'); }
const ph = (ic, kicker, title, sub = '', right = '') => `<header class="ph"><div class="ph-ic">${svg(ic)}</div><div class="ph-t">${kicker ? `<small>${kicker}</small>` : ''}<h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${right ? `<div class="ph-r">${right}</div>` : ''}</header>`;
const goldChip = n => `<div class="chipc gold"><span class="coin"></span>${fmt(n)}</div>`;
const runeChip = n => `<div class="chipc rune"><b>ᚱ</b>${fmt(n)}</div>`;
const emptyState = (ic, t, d) => `<div class="emptyst">${svg(ic)}<b>${t}</b><small>${d}</small></div>`;
export function renderPanel() {
  if (!UI.panel) return; const { kind, arg } = UI.panel; const c = $('pcontent'); const S = G.slot;
  if (kind === 'market') {
    const total = S.bag.reduce((s, i) => s + i.value, 0); const byR = [0, 0, 0, 0, 0, 0]; S.bag.forEach(i => byR[i.r || 0]++);
    c.innerHTML = ph('fish', 'Marché du port', 'Gunnar le Marchand', '« Montre-moi ce que le fjord t\'a donné ! »', goldChip(S.gold)) + `
      <div class="sellhero"><div class="sh-val"><small>Valeur du sac</small><b><span class="coin"></span>${fmt(total)}</b><div class="sh-cap"><div class="bar"><div style="width:${Math.min(100, S.bag.length / TY.bagCap() * 100)}%"></div></div><span>${S.bag.length} / ${TY.bagCap()} places</span></div></div>
      <div class="sh-r">${byR.map((n, r) => n ? `<span class="rpill" style="--rc:${RARITY[r].color}">${n} ${RARITY[r].name}</span>` : '').join('')}</div>
      <div class="sh-b"><button class="btn ghost" id="sell-c" ${S.bag.some(i => i.r <= 1) ? '' : 'disabled'}>Vendre les communs</button><button class="btn gold big" id="sell-all" ${S.bag.length ? '' : 'disabled'}>${svg('coin')} Tout vendre</button></div></div>
      <div class="baggrid">${S.bag.map((it, i) => bagItem(it, i)).join('') || emptyState('fish', 'Ton sac est vide', 'Va lancer ton grappin au bout du quai.')}</div>`;
    $('sell-all').onclick = () => { TY.sellAll(); renderPanel(); };
    $('sell-c').onclick = () => { TY.sellAll(it => it.r <= 1); renderPanel(); };
  } else if (kind === 'forge') {
    c.innerHTML = ph('anvil', 'Forge du village', 'Brokk le Forgeron', 'Des améliorations sans limite pour ton matériel.', goldChip(S.gold)) + `<div class="upgrid">${UPGRADES.map((u, i) => { const l = S.upgrades[u.id] || 0; const cost = upCost(u, l); const pip = l % 10; return `<div class="upc ${S.gold >= cost ? 'can' : ''}" style="animation-delay:${i * .04}s"><div class="upc-ic">${svg(u.icon)}<span class="lvl">${l}</span></div><div class="upc-t"><b>${u.name}</b><small>${u.desc}</small><div class="pips">${Array.from({ length: 10 }, (_, k) => `<i class="${k < pip ? 'on' : ''}"></i>`).join('')}</div></div><button class="btn gold" data-up="${u.id}" ${S.gold >= cost ? '' : 'disabled'}><span class="coin"></span>${fmt(cost)}</button></div>`; }).join('')}</div>`;
    c.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { TY.buyUpgrade(UPGRADES.find(u => u.id === b.dataset.up)); renderPanel(); });
  } else if (kind === 'build') {
    const pl = arg, b = pl.b, l = S.buildings[b.id] || 0; const cost = buildCost(b, l);
    let c10 = 0, g = S.gold; for (let i = 0; i < 10; i++) c10 += buildCost(b, l + i);
    let mx = 0, lv = l; while (g >= buildCost(b, lv) && mx < 1000) { g -= buildCost(b, lv); lv++; mx++; }
    const icon = iconFor('b_' + b.id, () => spawn(b.model));
    const st = TY.stageOf(l); const nextM = TY.STAGES.find(m => m > l); const prevM = TY.STAGES[st];
    const prog = nextM ? (l - prevM) / (nextM - prevM) : 1;
    c.innerHTML = ph('castle', l ? `Niveau ${l} · ${TY.STAGE_NAMES[st] || 'Bâtiment'}` : 'Nouveau bâtiment', b.name, b.desc, goldChip(S.gold)) + `
      <div class="bhero"><div class="podium"><img src="${icon}"></div><div class="bh-r">
        <div class="tiles"><div class="tile"><small>Production</small><b>+${fmt(buildProd(b, l) * TY.prodMult())}<i>/s</i></b></div><div class="tile up"><small>Au prochain niveau</small><b>+${fmt((buildProd(b, l + 1) - buildProd(b, l)) * TY.prodMult())}<i>/s</i></b></div><div class="tile"><small>Niveau</small><b>${l}</b></div></div>
        <div class="stages"><div class="st-head"><span>Évolution du bâtiment</span><span>${nextM ? `prochaine forme au niveau <b>${nextM}</b> · production x2` : 'forme ultime atteinte'}</span></div>
          <div class="st-track">${TY.STAGES.map((m, k) => `<div class="stn ${k <= st && l > 0 ? 'on' : ''} ${k === st && l > 0 ? 'cur' : ''}"><i></i><small>${k === 0 ? 'Base' : TY.STAGE_NAMES[k]}</small><em>${m || 1}</em></div>`).join('')}</div>
          <div class="bar gold"><div style="width:${prog * 100}%"></div></div></div>
        <div class="bbtns"><button class="btn gold big" id="b1" ${S.gold >= cost ? '' : 'disabled'}>${l ? 'Améliorer' : 'Construire'} · <span class="coin"></span>${fmt(cost)}</button>
        <button class="btn ghost" id="b10" ${S.gold >= c10 ? '' : 'disabled'}>x10 · ${fmt(c10)}</button>
        <button class="btn ghost" id="bmax" ${mx ? '' : 'disabled'}>Max · ${mx}</button></div></div></div>`;
    $('b1').onclick = () => { TY.buyBuilding(pl, 1); renderPanel(); }; $('b10').onclick = () => { TY.buyBuilding(pl, 10); renderPanel(); }; $('bmax').onclick = () => { TY.buyBuilding(pl, 'max'); renderPanel(); };
  } else if (kind === 'zones') {
    c.innerHTML = ph('compass', 'Pierre de navigation', 'Les mers du Nord', 'Chaque zone multiplie la valeur des prises… et la force des monstres.', goldChip(S.gold)) + `<div class="route">${ZONES.map((z, i) => { const u = S.zonesUnlocked.includes(z.id); const cur = G.zone === z.id; const col = '#' + new THREE.Color(z.water).getHexString(); const can = !u && S.gold >= z.cost;
      return `<div class="zc ${cur ? 'cur' : ''} ${u ? 'open' : 'locked'}" style="--zc:${col};animation-delay:${i * .05}s"><div class="zc-n">${u ? (z.abyss ? svg('trident') : String(i + 1)) : svg('lock')}</div><div class="zc-t"><b>${z.name}</b><small>${z.desc}</small></div><div class="zc-m"><small>Valeur</small><b>x${fmt(z.mult)}</b></div>
        ${cur ? '<div class="here">Tu es ici</div>' : `<button class="btn ${u ? 'ghost' : 'gold'}" data-z="${z.id}" ${!u && !can ? 'disabled' : ''}>${u ? `${svg('boat')} Naviguer` : `<span class="coin"></span>${fmt(z.cost)}`}</button>`}</div>`; }).join('')}</div>`;
    c.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { if (TY.unlockZone(+b.dataset.z)) closePanel(); else renderPanel(); });
  } else if (kind === 'valhalla') {
    const req = TY.rebirthReq(), gain = TY.rebirthGain(), ok = S.totalGold >= req; const g2 = Math.max(ok ? 1 : 0, gain);
    c.innerHTML = ph('soul', 'Autel des dieux', 'Renaissance au Valhalla', 'Recommence plus fort : chaque âme rend ta ville et tes armes plus puissantes pour toujours.', `<div class="chipc soul">${svg('soul')}${S.valhalla} âmes</div>`) + `
      <div class="valh"><div class="orb ${ok ? 'ready' : ''}"><div class="orb-c">${svg('soul')}</div><b>+${g2}</b><small>âme${g2 > 1 ? 's' : ''} à gagner</small></div>
        <div class="vh-r"><div class="vh-prog"><div class="st-head"><span>Or gagné dans cette vie</span><span><b>${fmt(S.totalGold)}</b> / ${fmt(req)}</span></div><div class="bar soul"><div style="width:${Math.min(100, S.totalGold / req * 100)}%"></div></div></div>
          <div class="tiles"><div class="tile"><small>Bonus actuel</small><b>+${S.valhalla * 50}%<i> or</i></b></div><div class="tile"><small>Dégâts</small><b>+${S.valhalla * 25}%</b></div><div class="tile up"><small>Après renaissance</small><b>+${(S.valhalla + g2) * 50}%<i> or</i></b></div></div>
          <div class="keeplose"><div class="kl keep"><h4>${svg('check')} Tu gardes</h4><ul><li>Tes skins et ta collection</li><li>Ton passe de combat et tes runes</li><li>Tes outils, ressources et compétences</li><li>Tes âmes de Valhalla</li></ul></div><div class="kl lose"><h4>${svg('close')} Tu perds</h4><ul><li>Ton or</li><li>Tes bâtiments</li><li>Les améliorations de Brokk</li><li>Les zones débloquées</li></ul></div></div>
          <button class="btn gold big" id="reb" ${ok ? '' : 'disabled'}>${svg('soul')} ${ok ? 'Renaître au Valhalla' : `Encore ${fmt(req - S.totalGold)} or à gagner`}</button></div></div>`;
    $('reb').onclick = () => modal('Renaître ?', '<p>Ta progression de cette vie sera remise à zéro, en échange de bonus permanents.</p>', [{ t: 'Annuler' }, { t: 'Renaître', c: 'gold', f: () => { const g = TY.doRebirth(); if (g) { closePanel(); } } }]);
  } else if (kind === 'expansion') {
    const cur = S.expansion || 0;
    c.innerHTML = ph('castle', 'Hall du Jarl', 'Jarl Sigrid', '« Agrandissons la ville ! Chaque palier construit un nouveau quartier et multiplie toute ta production. »', goldChip(S.gold)) + `<div class="route exp">${EXPANSIONS.map((e, i) => { const done = i <= cur, next = i === cur + 1; return `<div class="zc ${i === cur ? 'cur' : ''} ${done ? 'open' : 'locked'}" style="--zc:${done ? '#c8902a' : next ? '#8a6a3a' : '#3a2a1a'};animation-delay:${i * .05}s"><div class="zc-n">${done ? svg('check') : next ? String(i + 1) : svg('lock')}</div><div class="zc-t"><b>${e.name}</b><small>${e.desc}</small></div><div class="zc-m"><small>Production</small><b>x${fmt(e.mult)}</b></div>${next ? `<button class="btn gold" id="exp-buy" ${S.gold >= e.cost || G.settings.testMoney ? '' : 'disabled'}><span class="coin"></span>${fmt(e.cost)}</button>` : `<div class="here ${done ? '' : 'mut'}">${i === cur ? 'Ta ville' : done ? 'Construit' : 'Verrouillé'}</div>`}</div>`; }).join('')}</div>`;
    const eb = $('exp-buy'); if (eb) eb.onclick = () => { if (TY.buyExpansion()) closePanel(); };
  } else if (kind === 'craft') {
    const cat = UI.craftCat || 'Outils'; const cats = ['Outils', 'Survie', 'Vêtements', 'Pêche', 'Bateau'];
    const tierN = ['pierre', 'fer', 'acier', 'runique'][S.tools.tier]; const station = UI.panel.arg && UI.panel.arg.station;
    c.innerHTML = ph(station ? 'hammer' : 'hand', station ? 'Atelier' : 'Sans établi', station ? 'Établi' : 'Artisanat à la main', `${station ? '' : `Sans établi, tu ne fabriques que les objets marqués ${svg('hand', 'sm')}. Pour le reste, va à l'établi du village ou dans une maison. `}Hache : <b>${S.tools.has.arme ? tierN : 'pas encore fabriquée'}</b> · Feux de camp : <b>${S.owned.feu || 0}</b> (pose avec [${keyName(G.settings.keys.feu)}])`) + `<div class="tabs">${cats.map(k => `<button class="tab ${k === cat ? 'on' : ''}" data-cc="${k}">${k}</button>`).join('')}</div>
      <div class="rgrid">${RPG.RECIPES.filter(r => r.cat === cat).map(r => { const ok = (RPG.hasNeed(r.need) || G.settings.testMoney) && (station || r.hand) && (!r.tool || S.tools.has.arme); const done = (r.tool && S.tools.has.arme && S.tools.tier >= r.tool) || (r.unique && S.owned[r.id]) || (r.give && S.tools.has[r.give]); const own = r.equip && S.owned[r.id]; const eq = own && Object.values(S.equip).includes(r.id);
        return `<div class="rc ${ok && !done ? 'ok' : ''} ${done ? 'done' : ''}"><div class="rh"><div class="ri">${r.i}</div><div><div class="rn">${r.hand ? svg('hand', 'sm') + ' ' : ''}${r.n}</div><small>${r.d || ''}${!station && !r.hand ? ' <b style="color:#ff9a7a">· Établi requis</b>' : ''}</small></div></div>${own ? '' : `<div class="need">${Object.entries(r.need).map(([k, n]) => `<span class="${RPG.countOf(k) >= n ? 'yes' : 'no'}">${RPG.needLabel(k)} ${RPG.countOf(k)}/${n}</span>`).join('')}</div>`}<button class="btn ${own ? 'ghost' : 'gold'}" data-cr="${r.id}" ${done || (!ok && !own) ? 'disabled' : ''}>${done ? 'Fabriqué' : own ? (eq ? 'Retirer' : 'Équiper') : 'Fabriquer'}</button></div>`; }).join('')}</div>`;
    c.querySelectorAll('[data-cc]').forEach(b => b.onclick = () => { UI.craftCat = b.dataset.cc; renderPanel(); sfx('click'); });
    c.querySelectorAll('[data-cr]').forEach(b => b.onclick = () => { RPG.craft(b.dataset.cr); renderPanel(); });
  } else if (kind === 'cook') {
    c.innerHTML = ph('pot', 'Au coin du feu', 'Cuisine', `Les plats cuits nourrissent bien plus et donnent des bonus. Pour manger : mets le plat dans ta barre (sac [${keyName(G.settings.keys.sac)}] → Inventaire), prends-le et fais clic gauche.`) + `
      <div class="rgrid">${RPG.COOK.map(r => { const f = RPG.FOODS[r.id]; const ok = RPG.hasNeed(r.need) || G.settings.testMoney; return `<div class="rc ${ok ? 'ok' : ''}"><div class="rh"><div class="ri">${f.i}</div><div><div class="rn">${f.n} <small>×${S.food[r.id] || 0}</small></div><small>Faim +${f.hunger}${f.warm ? ' · chaleur +' + f.warm : ''}${f.buff ? ' · ' + f.buff.n : ''}</small></div></div><div class="need">${Object.entries(r.need).map(([k, n]) => `<span class="${RPG.countOf(k) >= n ? 'yes' : 'no'}">${RPG.needLabel(k)} ${RPG.countOf(k)}/${n}</span>`).join('')}</div><button class="btn gold" data-ck="${r.id}" ${ok ? '' : 'disabled'}>Cuisiner</button></div>`; }).join('')}</div>`;
    c.querySelectorAll('[data-ck]').forEach(b => b.onclick = () => { b.disabled = true; b.textContent = 'Ça grille…'; sfx('reel'); setTimeout(() => { RPG.cook(b.dataset.ck); renderPanel(); }, 700); });
  } else if (kind === 'char') {
    const sv = S.surv; const ER = RPG.EQUIP;
    c.innerHTML = ph('shield', 'Fiche du viking', esc(G.profile.name), '') + `<div class="lead">Défense ${Math.round(G.defenseFn() * 100)} % · protection contre le froid ${Math.round(Math.min(.9, RPG.stat('warm')) * 100)} % · chance +${Math.round(RPG.stat('luck') * 100)} % · dégâts +${Math.round(RPG.stat('dmg') * 100)} %</div>
      <div class="eqslots">${['tete', 'corps', 'cape', 'amulette'].map(sl => { const id = S.equip[sl]; return `<div class="eqs"><b>${id ? ER[id].i : '·'}</b>${id ? ER[id].n : { tete: 'Tête', corps: 'Corps', cape: 'Cape', amulette: 'Amulette' }[sl] + ' (vide)'}</div>`; }).join('')}</div>
      <h3 style="margin:10px 0 6px">Compétences</h3>${Object.keys(RPG.SKILLS).map(k => { const sp = RPG.skillProgress(k); return `<div class="sk"><b style="width:150px">${RPG.SKILLS[k].i} ${RPG.SKILLS[k].n}</b><span style="width:60px">niv. ${sp.l}</span><div class="xpbar"><div style="width:${sp.p * 100}%"></div></div><small style="width:230px;color:var(--muted)">${RPG.SKILLS[k].b}</small></div>`; }).join('')}
      <h3 style="margin:14px 0 4px">Ressources</h3><div class="reslist">${Object.keys(RPG.RES).map(k => `<div><span>${RPG.RES[k].i} ${RPG.RES[k].n}</span><b>${S.res[k] || 0}</b></div>`).join('')}</div>
      <h3 style="margin:14px 0 4px">Nourriture</h3><div class="reslist">${Object.keys(RPG.FOODS).filter(k => !RPG.FOODS[k].raw).map(k => `<div><span>${RPG.FOODS[k].i} ${RPG.FOODS[k].n}</span><b>${S.food[k] || 0}</b></div>`).join('')}</div>
      <div style="margin-top:14px;display:flex;gap:8px"><button class="btn gold" id="ch-craft">${svg('hand')} Artisanat à la main</button><button class="btn ghost" id="ch-inv">${svg('bag')} Inventaire</button><button class="btn ghost" id="ch-q">Quêtes</button></div>`;
    $('ch-craft').onclick = () => { UI.panel = { kind: 'craft' }; renderPanel(); }; $('ch-inv').onclick = () => { UI.panel = { kind: 'bag' }; UI.bagTab = 'inv'; renderPanel(); }; $('ch-q').onclick = () => { UI.panel = { kind: 'quests' }; renderPanel(); };
  } else if (kind === 'quests') {
    c.innerHTML = ph('scroll', 'Contrats du village', 'Tableau des quêtes', `Les habitants ont besoin de toi. Quêtes terminées : <b>${S.questDone}</b>`) + `<div style="display:flex;flex-direction:column;gap:10px">${S.quests.map((q, i) => `<div class="qcard ${q.p >= q.n ? 'done' : ''}"><div class="qt"><small style="color:var(--gold)">${q.giver}</small><div style="font-weight:900;font-size:17px">${q.txt}</div><div class="xpbar"><div style="width:${q.p / q.n * 100}%"></div></div><small>${q.p} / ${q.n} · récompense : <span class="price">${fmt(q.gold)}</span> · ${q.runes} ᚱ</small></div><button class="btn gold" data-q="${i}" ${q.p >= q.n ? '' : 'disabled'}>Rendre</button></div>`).join('')}</div>`;
    c.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { RPG.claimQuest(+b.dataset.q); renderPanel(); });
  } else if (kind === 'bag') {
    const tab = UI.bagTab || 'inv';
    let html = ph('bag', 'Équipement', 'Sac et inventaire', '', goldChip(S.gold)) + `<div class="tabs"><button class="tab ${tab === 'inv' ? 'on' : ''}" data-bt="inv">Inventaire</button><button class="tab ${tab === 'sac' ? 'on' : ''}" data-bt="sac">Sac (${S.bag.length}/${TY.bagCap()})</button><button class="tab ${tab === 'codex' ? 'on' : ''}" data-bt="codex">Collection (${Object.keys(S.codex).length}/${fmt(TOTAL_SPECIES * (ISLANDS.length + 1) + CATCHES.length * 24)})</button><button class="tab ${tab === 'stats' ? 'on' : ''}" data-bt="stats">Statistiques</button></div>`;
    if (tab === 'inv') html += invHTML();
    else if (tab === 'sac') html += `<div class="lead">Vends tes prises à Gunnar, au marché près du quai (ou touche [${keyName(G.settings.keys.vendre)}] près de lui).</div><div class="baggrid">${S.bag.map((it, i) => bagItem(it, i)).join('') || '<p style="color:var(--muted);padding:20px">Vide.</p>'}</div>`;
    else if (tab === 'codex') { const ent = Object.entries(S.codex).map(([id, k]) => ({ id, ...k, ...(CATCH_BY_ID[id] && !k.name ? CATCH_BY_ID[id] : {}) })).sort((a, b) => (b.r || 0) - (a.r || 0));
      const byR = [0, 0, 0, 0, 0, 0]; ent.forEach(e => byR[e.r || 0]++);
      html += `<div class="lead">Des milliers d'espèces et de trésors, tous différents. Chaque zone et chaque île cache les siennes.</div><div class="lockbar">${byR.map((n, r) => `<span class="chip" style="color:${RARITY[r].color}">${RARITY[r].name} : ${n}</span>`).join('')}</div><div class="codex">${ent.slice(0, 300).map(k => `<div class="cx" style="--rc:${RARITY[k.r || 0].color}">${catchImg(k)}<div class="nm"><b>${k.name || '?'}</b></div><small style="color:${RARITY[k.r || 0].color}">${RARITY[k.r || 0].name}</small><div style="color:var(--muted)">x${k.n} · ${stars(k.s || 1)}</div></div>`).join('') || '<p style="color:var(--muted)">Rien encore. Va pêcher !</p>'}</div>`; }
    else html += `<div class="bstats"><div class="bstat"><small>Prises</small><b>${S.catches}</b></div><div class="bstat"><small>Monstres vaincus</small><b>${S.kills}</b></div><div class="bstat"><small>Meilleur trick shot</small><b>x${(S.best.trick || 1).toFixed(1)}</b></div><div class="bstat"><small>Meilleure prise</small><b>${fmt(S.best.value)}</b></div><div class="bstat"><small>Or gagné (total)</small><b>${fmt(S.lifetimeGold)}</b></div><div class="bstat"><small>Temps de jeu</small><b>${fmtTime(S.playtime)}</b></div></div>`;
    c.innerHTML = html;
    c.querySelectorAll('[data-bt]').forEach(b => b.onclick = () => { UI.bagTab = b.dataset.bt; renderPanel(); sfx('click'); });
    if (tab === 'inv') bindInv(c);
  }
}
// ---------- Inventaire : barre d'action modifiable ----------
function invHTML() {
  const S = G.slot; const sel = UI.invSel;
  const cell = (id, extra = '') => { const ic = itemIcon(id); return `${ic.img ? `<img src="${ic.img}">` : `<span class="em">${ic.em || ''}</span>`}${extra}`; };
  const bar = S.hotbar.map((id, i) => `<div class="ivs ${id ? '' : 'empty'} ${i === P.slot ? 'cur' : ''}" data-hs="${i}" draggable="${id ? 'true' : 'false'}" data-drag="${id || ''}"><span class="k">${slotKey(i)}</span>${id ? cell(id) : `<span class="em ghost">${svg('fist')}</span>`}<small>${itemName(id)}</small>${id && id.startsWith('f:') ? `<b class="cnt">×${RPG.itemCount(id)}</b>` : ''}</div>`).join('');
  const tools = Object.keys(RPG.TOOLS).map(t => { const own = S.tools.has[t]; const id = t; return `<div class="ivi ${own ? '' : 'lock'} ${sel === id ? 'sel' : ''} ${S.hotbar.includes(id) ? 'inbar' : ''}" ${own ? `data-it="${id}" draggable="true" data-drag="${id}"` : ''}>${own ? cell(id) : `<span class="em" style="filter:grayscale(1);opacity:.4">${RPG.TOOLS[t].i}</span>`}<small>${RPG.TOOLS[t].n}${t === 'arme' && own ? ' (' + ['pierre', 'fer', 'acier', 'runique'][S.tools.tier] + ')' : ''}</small>${own ? '' : `<b class="cnt">${svg('lock', 'sm')} à fabriquer</b>`}</div>`; }).join('');
  const foods = Object.keys(RPG.FOODS).filter(k => RPG.foodCount(k) > 0).map(k => { const id = 'f:' + k; const f = RPG.FOODS[k]; return `<div class="ivi ${sel === id ? 'sel' : ''} ${S.hotbar.includes(id) ? 'inbar' : ''}" data-it="${id}" draggable="true" data-drag="${id}"><span class="em">${f.i}</span><small>${f.n}</small><b class="cnt">×${RPG.foodCount(k)}</b><span class="fi">Faim +${f.hunger}${f.raw ? ' · cru' : ''}${f.buff ? ' · ' + f.buff.n : ''}</span></div>`; }).join('');
  return `<div class="lead">Ta barre d'action a <b>6 emplacements</b>. <b>Glisse</b> un objet sur un emplacement (ou clique sur l'objet puis sur l'emplacement, ou survole-le et appuie sur la touche d'un emplacement). Clique sur un emplacement rempli pour le vider. Un emplacement vide = tes poings.</div>
    <h3 style="margin:6px 0">Barre d'action</h3><div class="ivbar">${bar}</div>
    <h3 style="margin:14px 0 6px">Outils</h3><div class="ivgrid">${tools}</div>
    <h3 style="margin:14px 0 6px">Nourriture</h3><div class="ivgrid">${foods || '<p style="color:var(--muted)">Rien à manger. Pêche, chasse ou cueille, puis cuisine au feu. (Le poisson de ton sac se mange aussi cru.)</p>'}</div>`;
}
function bindInv(c) {
  emit('invShown');
  const put = (i, id) => { RPG.setHotbar(i, id); UI.invSel = null; sfx('equip'); renderPanel(); };
  c.querySelectorAll('[data-it]').forEach(b => { b.onclick = () => { UI.invSel = UI.invSel === b.dataset.it ? null : b.dataset.it; sfx('click'); renderPanel(); }; b.onmouseenter = () => { UI.invHover = b.dataset.it; }; b.onmouseleave = () => { if (UI.invHover === b.dataset.it) UI.invHover = null; }; });
  c.querySelectorAll('[data-hs]').forEach(b => {
    const i = +b.dataset.hs;
    b.onclick = () => { if (UI.invSel) put(i, UI.invSel); else if (G.slot.hotbar[i]) put(i, null); };
    b.ondragover = e => { e.preventDefault(); b.classList.add('over'); }; b.ondragleave = () => b.classList.remove('over');
    b.ondrop = e => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); const from = e.dataTransfer.getData('from'); if (!id) return; if (from !== '') { const j = +from; const other = G.slot.hotbar[i]; G.slot.hotbar[i] = id; G.slot.hotbar[j] = other; emit('hotbarChanged'); UI.invSel = null; sfx('equip'); renderPanel(); } else put(i, id); };
  });
  c.querySelectorAll('[data-drag]').forEach(b => { if (!b.dataset.drag) return; b.ondragstart = e => { e.dataTransfer.setData('text/plain', b.dataset.drag); e.dataTransfer.setData('from', b.dataset.hs ?? ''); }; });
  // glisser un emplacement hors de la barre = le vider
  const box = c.querySelector('.ivgrid'); if (box) { box.parentElement.ondragover = e => e.preventDefault(); }
}
addEventListener('keydown', e => {
  if (!UI.panel || UI.panel.kind !== 'bag' || (UI.bagTab || 'inv') !== 'inv') return;
  const n = [1, 2, 3, 4, 5, 6].findIndex(i => G.settings.keys['slot' + i] === e.code); if (n < 0) return; e.stopImmediatePropagation();
  if (UI.invHover) { RPG.setHotbar(n, UI.invHover); sfx('equip'); renderPanel(); }
}, true);
function bagItem(it, i) { const c = it.name ? it : (CATCH_BY_ID[it.id] || it); const r = it.r || 0; return `<div class="bi r${r}" style="--rc:${RARITY[r].color};animation-delay:${Math.min(i, 20) * .02}s"><span class="rtag">${RARITY[r].name}</span><div class="bi-img">${catchImg(c)}</div><div class="bi-n">${c.name}</div><div class="st">${stars(it.stars || 1)}</div><div class="v"><span class="coin"></span>${fmt(it.value)}</div></div>`; }

// ---------- Écran « Vous avez déverrouillé » ----------
const ulQueue = []; let ulOpen = false, ulT0 = 0;
export function showUnlock(o) { ulQueue.push(o); if (!ulOpen) nextUnlock(); }
function nextUnlock() {
  const o = ulQueue.shift(); if (!o) { ulOpen = false; $('unlock').classList.remove('show'); emit('unlockClosed'); return; }
  ulOpen = true; ulT0 = performance.now(); const u = $('unlock'); u.style.setProperty('--uc', o.color || '#ffcf6a');
  $('ul-kind').textContent = o.kind || 'Vous avez déverrouillé'; $('ul-title').textContent = o.title; $('ul-sub').innerHTML = o.sub || '';
  $('ul-icon').innerHTML = o.img ? `<img src="${o.img}">` : (o.icon || svg('soul'));
  // relance les animations
  u.classList.remove('show'); void u.offsetWidth; u.querySelectorAll('.ul-box *').forEach(e => { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }); u.classList.add('show');
  const conf = $('ul-conf'); conf.innerHTML = '';
  const cols = [o.color || '#ffcf6a', '#ffffff', '#ffe08a', '#7ad8ff'];
  for (let i = 0; i < 70; i++) { const c = document.createElement('i'); c.style.left = Math.random() * 100 + '%'; c.style.background = cols[i % cols.length]; c.style.animationDuration = (2 + Math.random() * 2.5) + 's'; c.style.animationDelay = (.5 + Math.random() * 1.2) + 's'; conf.appendChild(c); }
  sfx('legend'); setTimeout(() => sfx('levelup'), 650); if (!G.settings.reduceFlash) flash(.7, o.color || '#ffcf6a');
  if (document.pointerLockElement) document.exitPointerLock(); setTimeout(() => { if (ulOpen && document.pointerLockElement) document.exitPointerLock(); }, 120);
}
function closeUnlock() { if (performance.now() - ulT0 < 900) return; sfx('click'); nextUnlock(); }
addEventListener('keydown', e => { if (ulOpen && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) { e.preventDefault(); e.stopImmediatePropagation(); closeUnlock(); } }, true);
on('unlock', o => showUnlock(o));
export const unlockOpen = () => ulOpen;
