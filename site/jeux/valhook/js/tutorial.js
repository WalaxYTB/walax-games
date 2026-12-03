// Tutoriel complet de la première partie : de A à Z, toutes les mécaniques du jeu
import { THREE, G, on, emit } from './core.js';
import { P, VM } from './player.js';
import { W, groundAt, PLAZA } from './world.js';
import { keyName, UI, slotKey } from './ui.js';
import { sfx } from './audio.js';
import { GA } from './gather.js';
import { svg, ico } from './icons.js';

const k = id => `<kbd>${keyName(G.settings.keys[id])}</kbd>`;
const at = (x, z, dy = 1) => new THREE.Vector3(x, groundAt(x, z) + dy, z);
const near = (v, r) => v && Math.hypot(P.pos.x - v.x, P.pos.z - v.z) < r;
const res = id => (G.slot.res[id] || 0);
const has = id => G.slot.tools.has[id];
const slotOf = id => { const i = G.slot.hotbar.indexOf(id); return i < 0 ? null : slotKey(i); };
const npc = n => G.npcPos && G.npcPos[n] ? G.npcPos[n].clone().setY(G.npcPos[n].y + 1) : null;
function nearestTree(maxTier = 0) { let b = null, bd = 1e9; for (const t of GA.trees) { if (t.state !== 'up' || t.tier > maxTier || Math.abs(t.x) > 900) continue; const d = Math.hypot(t.x - P.pos.x, t.z - P.pos.z); if (d < bd) { bd = d; b = t; } } return b; }
function nearestOre(type) { let b = null, bd = 1e9; for (const o of GA.ores) { if (o.state !== 'up' || o.type !== type || Math.abs(o.x) > 900) continue; const d = Math.hypot(o.x - P.pos.x, o.z - P.pos.z); if (d < bd) { bd = d; b = o; } } return b; }
const treeT = () => { const t = nearestTree(); return t ? at(t.x, t.z, 2.5) : null; };
const oreT = () => { const o = nearestOre('pierre'); return o ? at(o.x, o.z, 1.2) : null; };
const hl = sel => ({ hl: sel });

// Chaque étape : chapitre, texte, condition de fin. info = « Entrée pour continuer »
const STEPS = [
  // ---- 1. Les bases ----
  { ch: 'Les bases', txt: () => `Bienvenue, viking ! Déplace-toi avec ${k('avancer')}${k('gauche')}${k('reculer')}${k('droite')} et regarde autour de toi avec la souris.`, init: s => { s.from = P.pos.clone(); }, done: s => P.pos.distanceTo(s.from) > 5 },
  { ch: 'Les bases', info: true, txt: () => `Maintiens ${k('sprint')} pour courir, ${k('sauter')} pour sauter et ${k('accroupir')} pour te pencher. Courir et sauter fatiguent : ça vide ta barre d'<b style="color:#7ad8ff">endurance</b>.` },
  { ch: 'Les bases', info: true, ...hl('#survbars'), txt: () => `Sous ta vie, 3 barres de survie :<br>${svg('hunger')} <b>Faim</b> : mange ou tu perds de la vie.<br>${svg('warmth')} <b>Chaleur</b> : elle baisse la nuit, dans le froid et près de l'eau. Un feu ou une maison te réchauffe.<br>${svg('stamina')} <b>Endurance</b> : courir, sauter, frapper.` },
  { ch: 'Les bases', info: true, ...hl('#h-clock'), txt: () => `En haut à droite : l'<b>heure</b>. Une journée dure 20 minutes. La nuit, il fait froid et des <b>loups et des draugr</b> sortent… mais certains poissons rares ne mordent que la nuit.` },
  { ch: 'Les bases', info: true, txt: () => `Les vikings <b>ne nagent pas</b> : l'eau glacée te bloque. Pour aller au large, il faudra un <b>drakkar</b>.` },
  // ---- 2. À mains nues ----
  { ch: 'À mains nues', txt: () => `Tu commences avec <b>rien d'autre que tes poings</b>. Va jusqu'à l'arbre indiqué et <b>maintiens le clic gauche</b> pour le frapper jusqu'à ce qu'il tombe. Objectif : <b>3 bois</b> (${res('bois')}/3).`, target: treeT, done: () => res('bois') >= 3 || has('arme') },
  { ch: 'À mains nues', txt: () => `Bien ! Maintenant frappe le <b>rocher gris</b> indiqué pour récupérer de la <b>pierre</b> (${res('pierre')}/2). Les poings ne cassent que la pierre : pour le fer et les autres minerais, il faut une hache.`, target: oreT, done: () => res('pierre') >= 2 || has('arme') },
  // ---- 3. Artisanat ----
  { ch: 'Artisanat', ...hl('#hotbar'), txt: () => `Fabrique ta première hache ! Appuie sur ${k('personnage')}, clique sur <b>${svg('hand')} Artisanat à la main</b>, puis <b>Fabriquer</b> la <b>Hache</b> (3 bois + 2 pierres).`, done: () => has('arme') },
  { ch: 'Artisanat', ...hl('#hotbar'), txt: () => `C'est <b>ta</b> hache : elle a le skin que tu as équipé au Temple. Elle s'est placée dans ta barre, emplacement <kbd>${slotOf('arme') || 1}</kbd>. Appuie sur <kbd>${slotOf('arme') || 1}</kbd> pour la prendre en main.`, done: () => VM.held === 'arme' },
  { ch: 'Artisanat', info: true, txt: () => `Astuces : appuie sur ${k('inspecter')} pour <b>inspecter</b> ton objet (les skins rares ont des inspections folles). Appuie sur ${k('poings')}, ou deux fois sur le même chiffre, pour ranger ton objet et revenir aux poings.` },
  { ch: 'Artisanat', txt: () => `Avec la hache, ça va bien plus vite. Coupe des arbres jusqu'à avoir <b>5 bois</b> (${res('bois')}/5). Tu monteras aussi ta compétence de <b>bûcheronnage</b>.`, target: treeT, done: () => res('bois') >= 5 || has('grappin') },
  { ch: 'Artisanat', txt: () => `Fabrique maintenant ton <b>Grappin de pêche</b> : ${k('personnage')} → <b>${svg('hand')} Artisanat à la main</b> → Grappin (5 bois).`, done: () => has('grappin') },
  // ---- 4. Arme de trick shot ----
  { ch: 'Ta première arme', txt: () => `Pour les <b>trick shots</b> (tirer sur tes prises quand elles jaillissent de l'eau), il te faut une arme de lancer. Avec ta hache, récolte <b>6 bois</b> (${Math.min(6, res('bois'))}/6) et mine <b>3 minerais de fer</b> (${Math.min(3, res('fer'))}/3), les rochers orangés.`, target: () => { if (res('fer') < 3) { const o = nearestOre('fer'); if (o) return at(o.x, o.z, 1.2); } return res('bois') < 6 ? treeT() : null; }, done: () => (res('bois') >= 6 && res('fer') >= 3) || has('lance') },
  { ch: 'Ta première arme', txt: () => `Va à l'<b>établi du village</b> (près de la forge), appuie sur ${k('interagir')} et fabrique la <b>Lance de chasse</b>. Les objets sans ${svg('hand')} se fabriquent seulement à un établi. Plus tard, tu pourras y faire un <b>arc</b> (plumes + cuir de chasse).`, target: () => at(12, 31, 1.6), done: () => has('lance') },
  { ch: 'Ta première arme', ...hl('#hotbar'), txt: () => `Ta lance est dans ta barre, emplacement <kbd>${slotOf('lance') || '?'}</kbd>. Pour la lancer : prends-la, <b>maintiens le clic</b> pour viser et charger, puis <b>relâche</b>. Elle revient dans ta main après quelques secondes. Essaie !`, init: s => { s.thrown = false; }, done: s => s.thrown },
  // ---- 5. Pêche ----
  { ch: 'La pêche', txt: () => `Direction le <b>bout du quai</b>, là où brille la balise dorée.`, target: () => W.dock ? new THREE.Vector3(0, W.dock.h, W.dock.z1 - 4) : null, done: () => W.dock && P.pos.z > W.dock.z1 - 8 && Math.abs(P.pos.x) < 4 },
  { ch: 'La pêche', id: 'cast', txt: () => `Prends ton grappin <kbd>${slotOf('grappin') || '?'}</kbd>. <b>Maintiens le clic gauche</b> pour charger, puis <b>relâche</b> pour le lancer dans l'eau.`, done: () => ['fishing', 'bite', 'reel'].includes(G.hook.state) },
  { ch: 'La pêche', id: 'bite', txt: () => `Attends que ça morde… Quand le <b style="color:#ffdf3a">!</b> apparaît, <b>clique vite</b> !`, init: () => { if (G.hook.state === 'fishing') G.hook.biteT = Math.min(G.hook.biteT, 2.5); }, done: () => G.hook.state === 'reel' },
  { ch: 'La pêche', id: 'reel', txt: () => `Maintiens le clic pour remonter. Si la barre blanche devient rouge, <b>relâche</b> sinon la corde casse ! Utilise ${k('gauche')} ${k('droite')} pour tirer contre le poisson.`, init: () => { G.tutoSlow = true; }, done: () => ['airborne', 'caught'].includes(G.hook.state) },
  { ch: 'La pêche', id: 'trick', txt: () => `TRICK SHOT ! Ta prise jaillit de l'eau au ralenti et reste longtemps en l'air : prends vite ta <b>lance</b> <kbd>${slotOf('lance') || '?'}</kbd>, vise et <b>lance-la dessus</b> ! (Ta hache marche aussi si elle passe tout près.) Plus c'est stylé (en l'air, en tournant, sans viser), plus le multiplicateur grimpe !`, init: () => { G.tutoSlow = true; }, done: s => s.caught, onEnter: s => { s.caught = false; } },
  { ch: 'La pêche', info: true, txt: () => `Ta prise est dans ton <b>sac</b> (onglet Sac). Il existe <b>des milliers d'espèces</b> toutes différentes : l'onglet <b>Collection</b> les répertorie. Le sac a une capacité limitée : vends ou cuisine tes prises.` },
  // ---- 6. Inventaire (maintenant que tu as un poisson) ----
  { ch: 'Inventaire', txt: () => `Ouvre ton sac avec ${k('sac')} et va dans l'onglet <b>Inventaire</b>. En haut : ta <b>barre d'action</b> (6 emplacements). En dessous : tes outils et ta <b>nourriture</b>, dont le poisson que tu viens d'attraper.`, onEnter: s => { s.invSeen = false; }, done: s => s.invSeen || G.slot.hotbar.some(h => h && h.startsWith('f:')) },
  { ch: 'Inventaire', txt: () => `Dans <b>Nourriture</b>, attrape le <b>${ico('poisson_cru', 'sm')} Poisson cru</b> avec la souris et <b>glisse-le</b> sur un emplacement vide de ta barre. (Ou clique dessus puis sur l'emplacement, ou survole-le et appuie sur un chiffre.)`, done: () => G.slot.hotbar.some(h => h && h.startsWith('f:')) },
  { ch: 'Inventaire', info: true, txt: () => `Parfait ! Tu peux mettre <b>n'importe quoi n'importe où</b> : remplacer ta hache par un plat, ranger ton grappin plus loin… Clique sur un emplacement pour le vider. Le poisson cru se mange, mais il nourrit peu et peut rendre <b>malade</b> : mieux vaut le cuire. Ferme le sac avec <kbd>Échap</kbd>.` },
  // ---- 6. Manger ----
  { ch: 'Manger', txt: () => `Va au <b>grand feu de la place</b> et appuie sur ${k('interagir')} pour cuisiner un <b>Poisson grillé</b>.`, target: () => at(PLAZA.x, PLAZA.z, 1.5), init: () => { if (!G.slot.bag.some(i => i.kind === 'fish')) emit('toast', 'Il te faut un poisson : pêche-en un si ton sac est vide', 'warn'); }, done: () => (G.slot.food.poisson_grille || 0) > 0 },
  { ch: 'Manger', ...hl('#hotbar'), txt: () => { const i = slotOf('f:poisson_grille'); return `Ton plat cuit${i ? ` est dans ta barre, emplacement <kbd>${i}</kbd>` : ` est dans ton inventaire : glisse-le dans ta barre (${k('sac')} → Inventaire), comme le poisson cru`}. Prends-le et fais <b>clic gauche</b> pour le manger. La nourriture cuite nourrit bien plus que la crue (qui peut rendre malade).`; }, done: s => s.ate },
  // ---- 7. Commerce et ville ----
  { ch: 'Commerce', txt: () => `Pêche encore <b>2 prises</b> (${Math.min(2, G.slot.catches - (this_s().c0 || 0))}/2). Astuce : la nuit et sur les îles lointaines, les prises sont plus rares.`, init: s => { s.c0 = G.slot.catches; }, done: s => G.slot.catches - s.c0 >= 2 },
  { ch: 'Commerce', txt: () => `Va voir <b>Gunnar le Marchand</b> près du quai et vends tes prises avec ${k('interagir')}. Près de lui, ${k('vendre')} vend tout d'un coup.`, target: () => W.marketPos ? W.marketPos.clone().setY(W.marketPos.y + 1.5) : null, done: s => s.sold },
  { ch: 'Commerce', txt: () => `Construis un <b>Séchoir à poissons</b> (anneau doré) avec ${k('interagir')}. Les bâtiments te rapportent de l'or <b>même quand tu n'es pas là</b>, et ils deviennent plus grands et plus beaux à chaque amélioration.`, target: () => W.plots.sechoir ? W.plots.sechoir.pos.clone() : null, init: () => { if (G.slot.gold < 130) { G.slot.gold = 130; emit('toast', 'Gunnar t\'offre un petit coup de pouce : 130 or', 'good'); } }, done: () => (G.slot.buildings.sechoir || 0) > 0 },
  // ---- 8. La nuit et le froid ----
  { ch: 'Les maisons', txt: () => `Approche-toi du mur d'une <b>maison</b>, regarde-la et appuie sur ${k('interagir')} pour entrer. À l'intérieur il fait chaud, même la nuit.`, done: s => s.indoors },
  { ch: 'Les maisons', info: true, txt: () => `Dans chaque maison : un <b>foyer</b> pour cuisiner, un <b>établi</b>, un <b>coffre</b> à fouiller chaque jour et un <b>lit</b>. Dormir passe la nuit et fait de cette maison ton <b>point de réapparition</b>. Ressors par la porte.` },
  { ch: 'Les maisons', info: true, txt: () => `Loin du village ? Fabrique un <b>feu de camp</b> (artisanat à la main : 5 bois + 3 pierres) et pose-le avec ${k('feu')}. Il réchauffe et permet de cuisiner pendant 5 minutes.` },
  // ---- 9. Le village ----
  { ch: 'Le village', txt: () => `Rappel : à l'<b>établi</b> tu fabriques aussi l'<b>arc</b>, les armures, lanterne, appâts, et les <b>améliorations de ta hache</b> (fer, acier, runique) qui coupent les bois rares et minent les minerais précieux.`, target: () => at(12, 31, 1.6), done: () => near({ x: 12, z: 31 }, 3.5) },
  { ch: 'Le village', txt: () => `Voici <b>Brokk le Forgeron</b> : contre de l'or, il améliore la puissance de tes outils, ton sac et ton bateau.`, target: () => npc('Brokk'), done: () => near(npc('Brokk'), 4) },
  { ch: 'Le village', txt: () => `Le <b>Tableau des quêtes</b> (${k('quetes')} de partout) : les habitants te confient des contrats payés en or et en runes.`, target: () => at(-5, 15, 1.8), done: () => near({ x: -5, z: 15 }, 4) },
  { ch: 'Le village', txt: () => `Le <b>Temple des Skalds</b> : <b>Völva</b> y change ton apparence. Tous les skins de hache, grappin, arc, lance et gants gagnés dans les <b>coffres</b>, la <b>boutique</b> et le <b>passe de combat</b> s'équipent ici.`, target: () => npc('Völva'), done: () => near(npc('Völva'), 5) },
  { ch: 'Le village', txt: () => `<b>Jarl Sigrid</b> agrandit la ville contre de l'or : chaque palier ajoute un quartier et <b>multiplie toute ta production</b>.`, target: () => npc('Jarl'), done: () => near(npc('Jarl'), 4.5) },
  { ch: 'Le village', txt: () => `La <b>Pierre de navigation</b> t'emmène vers d'autres zones (mer gelée, volcan… jusqu'aux <b>Abysses</b>), avec des prises plus précieuses.`, target: () => at(7.5, 41, 2), done: () => near({ x: 7.5, z: 41 }, 3.5) },
  { ch: 'Le village', txt: () => `Ton <b>drakkar</b> t'attend au quai. Approche-toi et appuie sur ${k('interagir')} pour prendre la barre : ${k('avancer')} accélère, ${k('gauche')}${k('droite')} tournent. Les <b>îles lointaines</b> ont des poissons, des bois et des minerais plus rares. Pour débarquer, ralentis près d'une rive et appuie sur ${k('interagir')}.`, target: () => G.boat && G.boat.pos ? G.boat.pos.clone().setY(2) : null, done: () => G.boat && near(G.boat.pos, 9) },
  // ---- 10. Aller plus loin ----
  { ch: 'Aller plus loin', info: true, txt: () => `<b>Chasse</b> les cerfs, sangliers, loups et ours pour la viande, le cuir et la fourrure. <b>Cueille</b> baies, champignons, miel et plumes avec ${k('interagir')}. La nuit, des <b>draugr</b> attaquent le village : défends-le !` },
  { ch: 'Aller plus loin', info: true, txt: () => `${k('personnage')} ouvre ta fiche : <b>7 compétences</b> qui montent en jouant (pêche, bûcheronnage, minage, chasse, cuisine, combat, navigation), ton <b>équipement</b> et tes ressources.` },
  { ch: 'Aller plus loin', info: true, txt: () => `Si tu meurs (faim, froid, monstres), tu perds <b>la moitié de ton sac et de tes ressources</b>, mais <b>jamais ton or</b>. Plus tard, l'<b>Autel du Valhalla</b> permet de renaître avec des bonus permanents.` },
  { ch: 'Fin', end: true, txt: () => `Tu sais tout ! Survis, pêche, construis et deviens le plus grand jarl du Nord. <b>+100 runes</b>`, done: s => s.t > 6 },
];
let curS = null; const this_s = () => curS || {};

const T = { on: false, i: 0, s: {}, beam: null, hlEl: null };
on('caught', () => { T.s.caught = true; });
on('spearThrown', () => { T.s.thrown = true; });
on('sold', () => { T.s.sold = true; });
on('ate', () => { T.s.ate = true; });
on('invShown', () => { T.s.invSeen = true; });
on('indoors', v => { if (v) T.s.indoors = true; });
on('panelOpen', kind => { if (kind === 'bag') T.s.invSeen = (UI.bagTab || 'inv') === 'inv'; });
on('snap', () => { if (!T.on) return; const id = STEPS[T.i].id; if (id === 'bite' || id === 'reel') { T.i = STEPS.findIndex(s => s.id === 'cast'); enter(); emit('toast', 'La corde a cassé ! Relance ton grappin.', 'warn'); } });
addEventListener('keydown', e => { if (!T.on || G.state !== 'play') return; if (e.code === 'Enter' || e.code === 'NumpadEnter') { const st = STEPS[T.i]; if (st.info && performance.now() - T.s.t0 > 600) next(); } });

function makeBeam() {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd45a, transparent: true, opacity: .42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beam.position.y = 30; g.add(beam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.8, 1.05, 32), new THREE.MeshBasicMaterial({ color: 0xffd45a, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; g.add(ring); g.userData.ring = ring;
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(1, 2, 4), new THREE.MeshBasicMaterial({ color: 0xffcf4a, toneMapped: false })); arrow.rotation.x = Math.PI; arrow.position.y = 3; g.add(arrow); g.userData.arrow = arrow;
  G.scene.add(g); return g;
}

export function startTutorial() {
  T.on = true; T.i = 0; T.s = {}; if (!T.beam) T.beam = makeBeam();
  const te = document.getElementById('tuto'); if (te.parentElement !== document.body) document.body.appendChild(te); // au-dessus des panneaux
  document.getElementById('tuto').classList.add('on'); enter();
}
export function stopTutorial() {
  T.on = false; G.tutoSlow = false; document.getElementById('tuto').classList.remove('on');
  if (T.beam) T.beam.visible = false; setHL(null); if (wpEl) wpEl.style.display = 'none';
}
// repère à l'écran : losange doré + distance, collé au bord quand la cible est hors champ
let wpEl = null; const _v = new THREE.Vector3();
function updateWaypoint(tg) {
  if (!wpEl) { wpEl = document.createElement('div'); wpEl.id = 'wp'; wpEl.innerHTML = '<div class="wp-ar"></div><div class="wp-ic"></div><div class="wp-d"></div>'; document.body.appendChild(wpEl); }
  if (!tg || !T.on || G.state !== 'play') { wpEl.style.display = 'none'; return; }
  wpEl.style.display = '';
  const p = _v.copy(tg); p.y += 1.5; G.camera.updateMatrixWorld(); p.project(G.camera);
  const W = innerWidth, H = innerHeight; let x = (p.x * .5 + .5) * W, y = (-p.y * .5 + .5) * H; const behind = p.z > 1;
  if (behind) { x = W - x; y = H - y; }
  const m = 60; const off = behind || x < m || x > W - m || y < m || y > H - m;
  if (off) { const cx = W / 2, cy = H / 2; let dx = x - cx, dy = y - cy; if (behind && Math.abs(dy) < 1) dy = 1; const k = Math.min((W / 2 - m) / Math.abs(dx || 1e-3), (H / 2 - m) / Math.abs(dy || 1e-3)); x = cx + dx * k; y = cy + dy * k; wpEl.querySelector('.wp-ar').style.transform = `rotate(${Math.atan2(dy, dx)}rad)`; }
  wpEl.classList.toggle('off', off);
  wpEl.style.transform = `translate(${x}px,${y}px)`;
  wpEl.querySelector('.wp-d').textContent = Math.round(Math.hypot(tg.x - P.pos.x, tg.z - P.pos.z)) + ' m';
}
export const tutoOn = () => T.on;
export function skipTutorial() { if (!T.on) return; if (G.slot) G.slot.tutorialDone = true; stopTutorial(); emit('toast', 'Tutoriel passé', ''); }
function setHL(sel) { if (T.hlEl) T.hlEl.classList.remove('tuhl'); T.hlEl = sel ? document.querySelector(sel) : null; if (T.hlEl) T.hlEl.classList.add('tuhl'); }
function render() {
  const st = STEPS[T.i]; const n = STEPS.length - 1;
  document.getElementById('tu-step').innerHTML = st.end ? 'Tutoriel terminé' : `${st.ch} · étape ${T.i + 1} / ${n}<div class="tu-prog"><div style="width:${T.i / n * 100}%"></div></div>`;
  document.getElementById('tu-txt').innerHTML = st.txt() + (st.info ? `<div class="tu-cont">Appuie sur <kbd>Entrée</kbd> pour continuer</div>` : '');
}
function enter() {
  const st = STEPS[T.i]; T.s.t = 0; T.s.t0 = performance.now(); curS = T.s; st.init && st.init(T.s); st.onEnter && st.onEnter(T.s);
  if (st.id !== 'reel' && st.id !== 'trick') G.tutoSlow = false;
  render(); setHL(st.hl || null);
  const el = document.getElementById('tuto'); el.classList.toggle('tu-done', !!st.end); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}
function next() { sfx('levelup'); T.i++; enter(); }
export function updateTutorial(dt) {
  if (!T.on || !G.slot) return;
  const st = STEPS[T.i]; T.s.t += dt;
  // texte vivant (compteurs)
  T.s.rt = (T.s.rt || 0) - dt; if (T.s.rt <= 0) { T.s.rt = .4; render(); }
  const tg = st.target && st.target();
  if (T.beam) {
    T.beam.visible = !!tg;
    if (tg) { T.beam.position.copy(tg); T.beam.userData.arrow.position.y = 3 + Math.sin(G.time * 4) * .4; T.beam.userData.arrow.rotation.y += dt * 2; const rg = T.beam.userData.ring; const k = (G.time * .8) % 1; rg.scale.setScalar(.5 + k * 3); rg.material.opacity = .8 * (1 - k); rg.position.y = groundAt(tg.x, tg.z) - tg.y + .1; }
  }
  updateWaypoint(tg);
  if (st.info) return;
  if (st.done(T.s)) {
    if (st.end) { G.profile.runes += 100; G.slot.tutorialDone = true; sfx('legend'); stopTutorial(); emit('toast', '+100 runes : bon vent, viking !', 'rune'); return; }
    next();
  }
}
export function _tutoGoto(ch) { T.i = STEPS.findIndex(s => s.ch === ch); enter(); }
