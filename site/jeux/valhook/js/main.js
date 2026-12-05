// VALHOOK — point d'entrée : rendu, boucle, entrées, états
import { THREE, G, on, emit, fmt, rand, RARITY } from './core.js';
import { loadAssets } from './assets.js';
import { loadSettings, loadProfile, saveSettings, saveProfile, readSlot, saveCurrent } from './save.js';
import { buildWorld, updateWorld, applyZone, applyFog, setShadowQuality, W } from './world.js';
import { initFX, updateFX, burst } from './fx.js';
import { P, VM, buildViewmodel, updatePlayer, selectSlot, respawn, rebuildHeld, startInspect, stopInspect, showHeld } from './player.js';
import { initBoat, updateBoat, boatPrompt, leaveHelm, returnHome, B as BOAT } from './boat.js';
import { AX, groundAt as gAt, autoColliders } from './world.js';
import { initHook, hookInput, updateHook, rebuildHookMesh, clearTargets } from './hook.js';
import { weaponInput, updateCombat, spawnCreature, startBoss, clearEnemies } from './combat.js';
import { buildTycoonStatic, loadSlotWorld, updateTycoon, addGold, bagCap, sellAll, offlineEarnings, T as TYC } from './tycoon.js';
import { initUI, show, updateHUD, setPrompt, toast, banner, showTrick, showCatch, flash, modal, openPanel, closePanel, UI, addXP, refreshHotbarIcons, applyHudVars, equipSkin, keyName, showUnlock, unlockOpen, catchIcon, skinIcon } from './ui.js';
import { initAudio, sfx, startMusic, startAmbience, applyVolumes } from './audio.js';
import { HOTBAR, SKINS, SKIN_BY_ID, ZONES, CATCH_BY_ID } from './data.js';
import { svg } from './icons.js';
import { initOnline, updateOnline, openChat, showPlayerList } from './online.js';
import { initAccount } from './account.js';
import { initAds, showBreak } from './ads.js';
import { adMute } from './audio.js';
import { startTutorial, updateTutorial, stopTutorial } from './tutorial.js';
import { ensureRPG, updateSurvival, addSkill, RES } from './rpg.js';
import { initGather, updateGather, nearFire, placeCampfire, defense } from './gather.js';
import { housePrompt, updateInterior, IN, exit as exitHouse } from './interior.js';
import { W as WORLD, setIndoors } from './world.js';
import { initAmbiance, updateAmbiance, rayonRarete } from './ambiance.js';

const $ = id => document.getElementById(id);

// ---------- Démarrage ----------
loadSettings(); loadProfile();
const S = G.settings;
const renderer = new THREE.WebGLRenderer({ antialias: S.antialias, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;   // PCF simple : bien moins coûteux que PCFSoft
$('game').appendChild(renderer.domElement);
G.renderer = renderer;
G.scene = new THREE.Scene();
G.camera = new THREE.PerspectiveCamera(S.fov, innerWidth / innerHeight, .08, 1200);
G.camera.rotation.order = 'YXZ';
G.vmScene = new THREE.Scene(); G.vmCamera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .01, 10);
G.vmScene.add(new THREE.HemisphereLight(0xfff4e0, 0x6a5a4a, 1.6));
const vmSun = new THREE.DirectionalLight(0xffffff, 1.6); vmSun.position.set(1, 2, 1.5); G.vmScene.add(vmSun);

function resize() {
  // résolution : écran (max 1.5) × réglage × résolution dynamique (baisse toute seule si le jeu rame)
  const pr = Math.min(devicePixelRatio || 1, 1.5) * G.settings.renderScale * (G.dynScale || 1);
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight);
  G.camera.aspect = G.vmCamera.aspect = innerWidth / innerHeight; G.camera.updateProjectionMatrix(); G.vmCamera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

function applySettings(k) {
  const s = G.settings; resize();
  renderer.shadowMap.enabled = s.shadows > 0; setShadowQuality(s.shadows);
  G.scene.traverse(o => { if (o.material && o.isMesh && o.material.needsUpdate !== undefined && (k === 'shadows' || !k)) o.material.needsUpdate = true; });
  applyFog(); applyHudVars(); applyVolumes();
  G.camera.fov = s.fov; G.camera.updateProjectionMatrix();
}

(async function boot() {
  const lt = $('loadtxt'), lf = $('loadfill');
  const tips = ['Astuce : lance en sautant pour un trick shot EN PLEIN VOL', 'Astuce : fais un 360 avant de lancer…', 'Astuce : un lancer rasant fait des ricochets sur l\'eau', 'Astuce : vise les anneaux dorés qui flottent', 'Astuce : les bâtiments produisent même quand tu es absent'];
  lt.textContent = pick(tips);
  await loadAssets(p => lf.style.width = (p * 80) + '%');
  lf.style.width = '85%'; lt.textContent = 'Construction du village…'; await frame();
  buildWorld(G.scene); initFX(G.scene); initAmbiance(G.scene);
  lf.style.width = '92%'; await frame();
  buildTycoonStatic(); initHook(G.scene); initBoat(); autoColliders(); initGather(); G.defenseFn = defense; initOnline(); initAccount(); initAds(); on('adPause', adMute); buildViewmodel();
  initUI(); applySettings(); applyZone(0);
  lf.style.width = '100%'; await frame();
  // pré-compilation
  renderer.compile(G.scene, G.camera);
  $('loading').classList.remove('show');
  G.state = 'menu'; show('menu');
  requestAnimationFrame(loop);
})();
function frame() { return new Promise(r => requestAnimationFrame(() => r())); }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

// ---------- Entrées ----------
const inp = G.input;
let audioStarted = false;
function ensureAudio() { initAudio(); if (!audioStarted) { audioStarted = true; startAmbience(); startMusic(); } }
addEventListener('pointerdown', ensureAudio);
addEventListener('keydown', e => {
  ensureAudio();
  if (e.target.tagName === 'INPUT') return;
  inp.keys[e.code] = true;
  const K = G.settings.keys;
  if (e.code === 'Escape') {
    if ($('modal').classList.contains('show')) { document.querySelector('#mo-btns .btn')?.click(); return; }
    if (G.state === 'panel') { closePanel(); return; }
    if (G.state === 'paused' && UI.cur === 'pause') { resume(); return; }
    if (G.state === 'paused' && UI.cur !== 'pause') { show('pause'); return; }
    if (G.state === 'play' && !document.pointerLockElement) { pause(); return; }
    if (['online', 'slots', 'settings', 'pass', 'shop', 'locker', 'credits'].includes(UI.cur) && G.state === 'menu') { show('menu'); return; }
    if (['settings', 'pass', 'shop', 'locker'].includes(UI.cur) && G.state === 'paused') { show('pause'); return; }
  }
  if (G.state !== 'play') return;
  if (!BOAT.driving) { const n = [1, 2, 3, 4, 5, 6].findIndex(i => K['slot' + i] === e.code); if (n >= 0) { selectSlot(n); UI.hintT = 1.5; } }
  if (e.code === K.sac) { exitLock(); openPanel('bag'); }
  if (e.code === K.chat) { e.preventDefault(); openChat(); return; }
  if (e.code === K.joueurs) { e.preventDefault(); showPlayerList(true); }
  if (e.code === K.interagir) { const bp = boatPrompt() || housePrompt(); if (bp && !(nearInter && nearInter.r < 3 && IN.cur)) bp.action(); else if (nearInter) nearInter.action(); }
  if (e.code === K.inspecter && !BOAT.driving) startInspect();
  if (e.code === K.poings && !BOAT.driving) selectSlot(-1);
  if (e.code === K.personnage) { exitLock(); openPanel('char'); }
  if (e.code === K.quetes) { exitLock(); openPanel('quests'); }
  if (e.code === K.feu && !BOAT.driving && !IN.cur) placeCampfire();
  if (e.code === K.passe) { pause(); UI.back = 'pause'; show('pass'); }
  if (e.code === K.vendre) { const npc = TYC.npcs[0]; if (npc && npc.mesh.position.distanceTo(P.pos) < 5) sellAll(); }
  if (e.code === 'Space' || e.code === 'Tab') e.preventDefault();
});
addEventListener('keyup', e => { inp.keys[e.code] = false; if (e.code === G.settings.keys.joueurs) showPlayerList(false); });
addEventListener('blur', () => { inp.keys = {}; inp.mouse.l = false; });
let lockAt = 0;
addEventListener('mousemove', e => {
  if (G.state !== 'play') return;
  const free = G.noLock && (e.buttons & 2); // secours si le verrouillage est refusé : clic droit maintenu
  if (!inp.locked && !free) return;
  if (performance.now() - lockAt < 120) return; // le premier mouvement après verrouillage est souvent faux
  const mx = e.movementX || 0, my = e.movementY || 0;
  if (Math.abs(mx) > 220 || Math.abs(my) > 220) return; // pic parasite du navigateur
  inp.mouse.dx += mx; inp.mouse.dy += my;
});
document.addEventListener('pointerlockerror', () => { G.noLock = true; toast('Souris non verrouillée : maintiens le clic droit pour regarder autour', 'warn'); });
renderer.domElement.addEventListener('mousedown', e => {
  if (G.state !== 'play') return;
  if (!document.pointerLockElement) requestLock();
  if (e.button === 0) { inp.mouse.l = true; inp.mouse.lPressed = true; }
  if (e.button === 2) { inp.mouse.r = true; inp.mouse.rPressed = true; }
});
addEventListener('mouseup', e => { if (e.button === 0) { if (inp.mouse.l) inp.mouse.lReleased = true; inp.mouse.l = false; } if (e.button === 2) inp.mouse.r = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (G.state !== 'play' || BOAT.driving) return; const n = ((P.slot < 0 ? (e.deltaY > 0 ? -1 : 0) : P.slot) + (e.deltaY > 0 ? 1 : -1) + 6) % 6; selectSlot(n); UI.hintT = 1.5; }, { passive: true });
function requestLock() { if (unlockOpen() || $('modal').classList.contains('show')) return; try { const r = renderer.domElement.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } }
function exitLock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } }
document.addEventListener('pointerlockchange', () => {
  inp.locked = !!document.pointerLockElement; if (inp.locked) lockAt = performance.now();
  $('clickstart').style.display = 'none';
  if (!inp.locked && G.state === 'play' && !$('death').classList.contains('show') && !unlockOpen()) pause();
});

// ---------- États ----------
function startSlot(i) {
  const data = readSlot(i); if (!data) return;
  G.slot = data; G.slotIndex = i; ensureRPG(G.slot);
  clearEnemies(); clearTargets();
  loadSlotWorld(); respawn(); P.slot = -1; buildViewmodel(); rebuildHookMesh(); refreshHotbarIcons();
  G.state = 'play'; show(null); $('hud').classList.add('show'); document.body.classList.add('playing');
  flash(.8, '#000');
  const off = offlineEarnings();
  if (off > 0) { addGold(off, 'offline'); setTimeout(() => modal('Pendant ton absence…', `<p>Tes vikings ont travaillé dur !</p><p style="font-size:30px;font-weight:900;color:var(--gold);margin-top:10px"><span class="price">${fmt(off)}</span></p>`, [{ t: 'Ha ! Parfait', c: 'gold' }]), 600); }
  if (G.profile.pendingGold) { addGold(G.profile.pendingGold, 'pass'); toast(`+${fmt(G.profile.pendingGold)} or du passe`, 'good'); G.profile.pendingGold = 0; }
  G.slot.lastPlayed = Date.now();
  banner(ZONES[G.zone].name.toUpperCase(), data.name, 'blue');
  requestLock(); $('clickstart').style.display = 'block'; setTimeout(() => $('clickstart').style.display = 'none', 2500);
  if (!data.tutorialDone) setTimeout(() => startTutorial(), 1200); else stopTutorial();
}
function pause() { if (G.state !== 'play') return; G.state = 'paused'; exitLock(); UI.back = 'pause'; show('pause'); inp.mouse.l = false; }
function resume() { G.state = 'play'; show(null); requestLock(); sfx('click'); }
function quitToMenu() {
  showBreak('menu');
  if (IN.cur) exitHouse(); if (BOAT.driving) returnHome();
  document.getElementById('shoot').classList.remove('on'); stopTutorial(); saveCurrent(true); clearEnemies(); clearTargets();
  if (G.hook.busy()) G.hook.cancel();
  G.slot = null; G.slotIndex = -1; G.state = 'menu'; $('hud').classList.remove('show'); document.body.classList.remove('playing');
  applyZone(0); show('menu'); exitLock();
}
on('play', i => startSlot(i));
on('resume', resume);
on('quit', quitToMenu);
on('panelOpen', () => { if (G.state === 'play' || G.state === 'paused') { G.state = 'panel'; exitLock(); } });
on('panelClose', () => { if (G.state === 'panel') { G.state = 'play'; requestLock(); } });
// pendant un écran de déblocage, n'importe quel clic continue
addEventListener('mousedown', e => { if (unlockOpen()) { e.stopPropagation(); document.getElementById('unlock').click(); } }, true);
on('settings', k => applySettings(k));

// ---------- Événements de jeu ----------
on('caught', c => {
  // événements en mer (marée dorée…) et combos de trick shots
  const evm = (G.evMult || 1) * (c.trick && G.comboBonus > 1 ? G.comboBonus : 1);
  if (evm !== 1) { c.value = Math.floor(c.value * evm); c.xp = Math.floor(c.xp * Math.min(2, evm)); }
  G.comboBonus = 1;
  if (c.r >= 3) rayonRarete(c.r);
  const S = G.slot; S.catches++; addSkill('peche', 8 + c.r * c.r * 8);
  const isNew = !S.codex[c.id]; const cx = S.codex[c.id] ||= { n: 0, s: 0, name: c.name, r: c.r, kind: c.kind, model: c.model, tint: c.tint }; cx.n++; cx.s = Math.max(cx.s, c.stars);
  S.best.value = Math.max(S.best.value, c.value);
  const item = { id: c.id, r: c.r, stars: c.stars, value: c.value, name: c.name, kind: c.kind, model: c.model, tint: c.tint };
  if (S.bag.length >= bagCap()) {
    const v = Math.floor(c.value * (G.settings.autoSellCommon ? .8 : .6)); addGold(v, 'sell');
    toast(`Sac plein ! ${c.name} vendu sur place (${fmt(v)})`, 'warn');
  } else S.bag.push(item);
  showCatch(c, isNew); addXP(c.xp);
  if (c.r >= 4 && isNew) setTimeout(() => showUnlock({ kind: `Prise ${RARITY[c.r].name.toLowerCase()} découverte`, title: c.name.toUpperCase(), sub: `${svg('star').repeat(c.stars)} · valeur ${fmt(c.value)}${c.spot ? ' · ' + c.spot : ''}`, img: catchIcon(c), color: RARITY[c.r].color }), 900);
});
on('creature', (c, pos) => { spawnCreature(c, pos); const cx = G.slot.codex[c.id] ||= { n: 0, s: 0 }; cx.n++; cx.s = Math.max(cx.s, 1); toast(`Tu as remonté un ${c.name} ! Combats-le !`, 'warn'); selectSlotSoon(1); });
on('boss', (c, pos) => { startBoss(c, pos); banner(c.name, 'Abats-le avant qu\'il ne s\'enfuie !'); selectSlotSoon(2); if (!G.settings.reduceFlash) flash(.6, '#ff3b5c'); });
on('bossEnd', (b, won) => {
  if (won) {
    const v = Math.floor(b.c.v * ZONES[G.zone].mult * (1 + G.slot.valhalla * .5)); addGold(v, 'boss');
    const runes = b.c.id === 'jormun' ? 150 : 100; G.profile.runes += runes; saveProfile();
    const cx = G.slot.codex[b.c.id] ||= { n: 0, s: 0 }; cx.n++; cx.s = 5;
    showUnlock({ kind: 'Boss vaincu', title: `${b.name} VAINCU !`, sub: `+${fmt(v)} or · +${runes} runes`, icon: svg(b.c.id === 'jormun' ? 'serpent' : 'kraken'), color: '#ff3b5c' }); addXP(2500);
  } else banner(`${b.name} S'EST ENFUI…`, 'La prochaine fois, peut-être.');
});
function selectSlotSoon(i) { setTimeout(() => { if (G.state === 'play') { selectSlot(i); UI.hintT = 0; } }, 400); }
on('kill', (e, gold) => { addGold(gold, 'kill'); G.slot.kills++; addXP(e.kind === 'draugr' ? 40 : 25); });
on('trick', (list, mult) => showTrick(list, mult));
on('snap', c => toast(`La corde a cédé… ${c ? 'C\'était peut-être ' + (c.r >= 3 ? 'un objet ' + RARITY[c.r].name.toLowerCase() : 'quelque chose') : ''}`, 'warn'));
on('raid', n => { banner('RAID DE DRAUGR !', `${n} morts-vivants attaquent le village`); toast('Les bâtiments attaqués ne produisent plus !', 'warn'); });
on('death', () => {
  if (BOAT.driving) { BOAT.driving = false; BOAT.speed = 0; emit('drive', false); G._diedAtSea = true; }
  sfx('death'); const S = G.slot; const lost = Math.floor(S.bag.length / 2); S.bag.splice(0, lost);
  let lostRes = 0; for (const k in S.res) { const n = Math.floor(S.res[k] / 2); S.res[k] -= n; lostRes += n; } for (const k in S.food) S.food[k] = Math.ceil(S.food[k] / 2);
  if (lostRes) setTimeout(() => toast(`Tu as perdu ${lostRes} ressources`, 'warn'), 1200);
  setTimeout(() => { exitLock(); $('death').classList.add('show'); if (lost) toast(`Tu as perdu ${lost} objet(s) de ton sac`, 'warn'); }, 900);
});
on('respawn', () => {
  $('death').classList.remove('show'); if (IN.cur) exitHouse(); respawn(); const S = G.slot; S.surv.hunger = Math.max(S.surv.hunger, 40); S.surv.warmth = Math.max(S.surv.warmth, 60);
  if (BOAT.driving || G._diedAtSea) { BOAT.driving = false; G._diedAtSea = false; returnHome(); emit('drive', false); } // le drakkar revient au quai
  if (ZONES[G.zone] && ZONES[G.zone].abyss) { P.pos.set(AX, gAt(AX, 28) + .2, 28); P.yaw = 0; } // on réapparaît dans la zone où l'on est
  else if (S.spawn) { P.pos.set(S.spawn.x, S.spawn.y + .2, S.spawn.z); }
  requestLock();
});
on('sleep', room => {
  const S = G.slot; S.spawn = { x: room.ret.x, y: room.ret.y, z: room.ret.z };
  if (!WORLD.night) { toast('Point de réapparition enregistré. Tu ne peux dormir que la nuit.', 'good'); return; }
  flash(1, '#000'); exitLock(); G.state = 'panel';
  setTimeout(() => { S.day = .27; S.dayCount = (S.dayCount || 0) + 1; P.hp = P.maxHp; S.surv.warmth = 100; S.surv.hunger = Math.max(10, S.surv.hunger - 15); S.surv.stam = 100; G.state = 'play'; requestLock();
    showUnlock({ kind: 'Bien dormi', title: 'NOUVEAU JOUR', sub: `Jour ${S.dayCount + 1} · vie, chaleur et endurance restaurées`, icon: svg('sun'), color: '#ffcf6a' }); }, 700);
});
on('indoors', v => setIndoors(v));
on('questDone', q => { addXP(q.xp); toast(`${svg('scroll')} Quête rendue : +${fmt(q.gold)} or, +${q.runes} runes`, 'good'); });
on('res', (id, n) => { const el = document.createElement('div'); el.className = 'respop'; el.innerHTML = `${RES[id].i}<b>+${n}</b> ${RES[id].n}`; document.getElementById('respops').appendChild(el); setTimeout(() => el.remove(), 2200); });
on('travel', z => {
  flash(1, ZONES[z].abyss ? '#0a4a6a' : '#fff'); banner(ZONES[z].name.toUpperCase(), `Valeur des prises x${fmt(ZONES[z].mult)}`, 'blue');
  if (BOAT.driving) leaveHelm();
  setTimeout(() => { if (ZONES[z].abyss) { P.pos.set(AX, gAt(AX, 28) + .2, 28); P.yaw = 0; } else { P.pos.set(0, gAt(0, 38) + .2, 38); P.yaw = Math.PI; } P.vel.set(0, 0, 0); }, 360);
});
on('home', () => { returnHome(); P.pos.set(0, gAt(0, 38) + .2, 38); P.yaw = Math.PI; if (ZONES[G.zone].abyss) import('./tycoon.js').then(t => t.travel(0)); resume(); flash(.8, '#000'); });
on('drive', d => { if (!d) showHeld(); else stopInspect(); });
on('temple', () => { G.state = 'paused'; exitLock(); UI.back = 'pause'; show('locker'); });
on('unlockClosed', () => { if (G.state === 'play') requestLock(); });
on('zoneUnlocked', z => showUnlock({ kind: 'Nouvelle zone de pêche', title: ZONES[z].name.toUpperCase(), sub: `${ZONES[z].desc}<br>Valeur des prises x${fmt(ZONES[z].mult)}`, icon: svg(ZONES[z].abyss ? 'trident' : 'compass'), color: '#7ad8ff' }));
on('rebirth', g => { respawn(); showUnlock({ kind: 'Renaissance au Valhalla', title: 'RENAISSANCE', sub: `+${g} âme(s) de Valhalla · +${g * 100} runes<br>Tout ton or rapporte maintenant +${G.slot.valhalla * 50} %`, icon: svg('soul'), color: '#ffd34a' }); });
on('sold', (total, n) => { toast(`Vendu ${n} objet(s) pour ${fmt(total)} or`, 'good'); addXP(n * 3); });
on('built', (pl, first) => { if (first) { import('./assets.js').then(a => showUnlock({ kind: 'Nouveau bâtiment', title: pl.b.name.toUpperCase(), sub: pl.b.desc, img: a.iconFor('b_' + pl.b.id, () => a.spawn(pl.b.model)), color: '#ffcf6a' })); } });
on('buff', () => toast('Hydromel ! Vitesse, force et chance pendant 40 s', 'good'));
on('skin', slot => {
  if (slot === 'gants') buildViewmodel(); else if (slot === 'grappin') { rebuildHeld('grappin'); rebuildHookMesh(); } else rebuildHeld(slot);
  refreshHotbarIcons();
});
on('slot', () => { });

// ---------- Interaction ----------
let nearInter = null;
function updateInteract() {
  nearInter = null; let best = 1e9;
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(G.camera.quaternion);
  for (const it of G.interactables) {
    if (it.avail && !it.avail()) continue;
    const d = Math.hypot(it.pos.x - P.pos.x, it.pos.z - P.pos.z); if (d > it.r) continue;
    const to = it.pos.clone().sub(G.camera.position).normalize(); const dot = to.dot(fwd);
    if (dot < .35 && d > 1.8) continue;
    const score = d - dot * 2; if (score < best) { best = score; nearInter = it; }
  }
  const bp = (nearInter && IN.cur) ? null : (boatPrompt() || (nearInter ? null : housePrompt())); const lbl = bp ? bp.label : nearInter && !G.hook.busy() ? nearInter.label() : '';
  setPrompt(G.state === 'play' && lbl ? lbl.replace('[E]', `[${keyName(G.settings.keys.interagir)}]`) : '');
}

// ---------- Résolution dynamique ----------
// Sous 45 FPS pendant ~2 s : on baisse la résolution par paliers (jusqu'à 55 %) ; au-dessus de 58 FPS : on remonte doucement.
let dynLow = 0, dynHigh = 0;
function dynRes(fps) {
  if (G.state !== 'play' || !document.hasFocus() || G.settings.fpsCap && G.settings.fpsCap < 50) { dynLow = dynHigh = 0; return; }
  const cur = G.dynScale || 1;
  if (fps < 45) { dynHigh = 0; if (++dynLow >= 4 && cur > .55) { G.dynScale = Math.max(.55, cur - .15); dynLow = 0; resize(); } }
  else if (fps > 58) { dynLow = 0; if (++dynHigh >= 10 && cur < 1) { G.dynScale = Math.min(1, cur + .1); dynHigh = 0; resize(); } }
  else dynLow = dynHigh = 0;
}

// ---------- Boucle ----------
let last = performance.now(), fpsAcc = 0, fpsN = 0, saveT = 0, menuAng = 0;
function loop(now) {
  requestAnimationFrame(loop);
  // Limite d'images : réglage du joueur ; 30 FPS si la fenêtre n'est pas active (jeu visible à côté d'autre chose) ; 60 dans les menus.
  let cap = G.settings.fpsCap || 0;
  if (!document.hasFocus()) cap = cap ? Math.min(cap, 30) : 30;
  else if (G.state !== 'play') cap = cap ? Math.min(cap, 60) : 60;
  if (cap && now - last < 1000 / cap - 1) return;
  let rdt = Math.min(.05, (now - last) / 1000); last = now;
  G.rdt = rdt;
  // ralenti / hitstop
  if (G.hitstop > 0) { G.hitstop -= rdt; G.timeScale = .05; }
  else if (G.slowmo > 0) { G.slowmo -= rdt; G.timeScale = .3 + (1 - Math.min(1, G.slowmo * 2)) * .7; }
  else G.timeScale = 1;
  const dt = rdt * G.timeScale; G.dt = dt; G.time += dt;
  fpsAcc += rdt; fpsN++; if (fpsAcc > .5) { const fps = fpsN / fpsAcc; $('fps').textContent = Math.round(fps) + ' FPS'; dynRes(fps); fpsAcc = 0; fpsN = 0; }

  if (G.state === 'menu') {
    menuAng += rdt * .05;
    const cx = Math.sin(menuAng) * 34, cz = 30 + Math.cos(menuAng) * 26;
    G.camera.position.set(cx, 11 + Math.sin(menuAng * 2) * 2, cz); G.camera.lookAt(0, 4, 8);
    updateWorld(rdt, G.time); updateTycoon(rdt); updateFX(rdt); updateBoat(rdt);
  } else if (G.state === 'play' || G.state === 'panel') {
    if (G.state === 'play' && !BOAT.driving) { hookInput(dt); weaponInput(dt); }
    updateBoat(dt); updatePlayer(dt); updateHook(dt); updateCombat(dt); updateTycoon(dt);
    if (G.state === 'play') { const S0 = G.slot; S0.day += rdt / 1200; if (S0.day >= 1) { S0.day -= 1; S0.dayCount = (S0.dayCount || 0) + 1; } }
    updateGather(dt, WORLD.night); updateInterior(dt);
    updateSurvival(dt, { paused: G.state !== 'play' || P.dead, night: WORLD.night, zone: G.zone, sprint: P.sprinting, moving: P.moving,
      inWater: gAt(P.pos.x, P.pos.z) < -.15 && !BOAT.driving, lantern: G.slot.owned && G.slot.owned.lanterne, nearFire: !!nearFire(P.pos), indoors: !!IN.cur || BOAT.driving && false,
      raining: !!G.weatherRain, damage: d => { if (P.dead) return; P.hp -= d; if (P.hp <= 0) { P.hp = 0; P.dead = true; emit('death'); } } });
    updateWorld(dt, G.time); updateAmbiance(dt, G.time); updateFX(dt); updateInteract(); updateHUD(rdt); updateTutorial(rdt);
    G.slot.playtime += rdt;
    saveT += rdt; if (saveT > 30) { saveT = 0; G.wantThumb = true; }
    if (G.state === 'panel' && UI.panel && Math.random() < .05) { /* panneaux vivants */ }
  } else if (G.state === 'paused') {
    updateWorld(0, G.time);
  }
  updateOnline(rdt);
  inp.mouse.dx = inp.mouse.dy = 0; inp.mouse.lPressed = inp.mouse.lReleased = inp.mouse.rPressed = false;

  renderer.autoClear = true;
  renderer.render(G.scene, G.camera);
  if (G.state === 'play' || G.state === 'panel') {
    renderer.autoClear = false; renderer.clearDepth();
    renderer.render(G.vmScene, G.vmCamera);
  }
  if (G.wantThumb) { G.wantThumb = false; saveCurrent(true); }
}
addEventListener('beforeunload', () => { if (G.slot) saveCurrent(false); saveProfile(); saveSettings(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.slot) saveCurrent(false); });
// accès debug
window.VALHOOK = { G, P, emit, on };
