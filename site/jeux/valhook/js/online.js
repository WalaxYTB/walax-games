// VALHOOK — mode en ligne : voir les autres vikings en direct, chat, prises annoncées
// Repose sur la capacité « room » de la page : chacun garde sa propre sauvegarde,
// on partage sa position, son objet en main et ses exploits avec les joueurs du même serveur.
import { THREE, G, on, emit, clamp, damp } from './core.js';
import { makeNPC, labelSprite, drawLabel } from './tycoon.js';
import { SKIN_BY_ID } from './data.js';
import { RARITY } from './core.js';
import { sfx } from './audio.js';
import { svg } from './icons.js';
import * as TY from './tycoon.js';
import { cloudLobby } from './net.js';

G.team = null;
export const O = { lobby: null, room: null, roomName: '', status: 'off', avatars: new Map(), sendT: 0, last: '', chatOpen: false };
G.online = O;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cleanName = s => String(s || 'Viking').replace(/[^\p{L}\p{N} _.'-]/gu, '').slice(0, 18) || 'Viking';
const code = s => String(s || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24);

function setStatus(s) { O.status = s; emit('onlineStatus', s); renderBadge(); }

// ---------- Connexion ----------
export async function initOnline() {
  setStatus('connexion');
  let room = null;
  // Sur claude.ai : la « room » de Claude. Hébergé sur Cloudflare : notre propre serveur WebSocket.
  const onClaude = /(^|\.)claude\.ai$|claudeusercontent|anthropic/.test(location.hostname) || !!(window.claude && window.claude.use);
  if (onClaude) { try { room = window.claude && window.claude.use ? await window.claude.use('room') : null; } catch (e) { room = null; } }
  else if (window.VALHOOK_SERVER) { room = cloudLobby(window.VALHOOK_SERVER); O.cloud = true; O.cloudURL = window.VALHOOK_SERVER; }
  else if (location.protocol.startsWith('http')) {
    try { const h = await fetch('/health', { cache: 'no-store' }); if (h.ok && (await h.json()).jeu === 'VALHOOK') { room = cloudLobby(location.origin); O.cloud = true; } } catch (e) { room = null; }
    // itch.io ou autre site : on rejoint le serveur officiel
    if (!room) { const PUB = 'https://walaxgames.com'; room = cloudLobby(PUB); O.cloud = true; O.cloudURL = PUB; }
  }
  if (!room) { setStatus('indispo'); return; }
  O.lobby = room;
  room.onConnection(c => { if (!O.room) setStatus(c ? 'pret' : 'connexion'); }, () => setStatus('indispo'));
  const S = G.settings.online || { mode: 'public', code: '' };
  if (S.mode === 'prive' && S.code) joinServer('p-' + code(S.code), S.team || 'guest'); else if (S.mode !== 'off') joinPublic();
}
export async function joinServer(name, role = null) {
  if (!O.lobby) return false;
  O.world = 1; const seq = O.seq = (O.seq || 0) + 1; // une connexion plus récente annule les plus anciennes
  try {
    if (O.room) { try { await O.room.leave(); } catch (e) { } clearAvatars(); }
    endTeam();
    O.room = null; setStatus('connexion');
    const r = await O.lobby.join(name);
    if (seq !== O.seq) { try { await r.leave(); } catch (e) { } return 'superseded'; }
    O.room = r; O.roomName = name;
    r.onPeers(onPeers, () => { O.room = null; setStatus('indispo'); clearAvatars(); });
    r.on('chat', m => { if (!m.isMe) chatLine(nameOf(m), String(m.data?.t ?? '').slice(0, 140)); });
    r.on('catch', m => { if (m.isMe) return; const d = m.data || {}; const rr = clamp(+d.r || 0, 0, 5); if (rr >= 2) toastOnline(`${svg('fish')} <b>${esc(nameOf(m))}</b> a pêché <b style="color:${RARITY[rr].color}">${esc(String(d.n || '').slice(0, 40))}</b>`); const av = O.avatars.get(m.peer); if (av) av.cheer = 1.5; });
    r.on('emote', m => { const av = O.avatars.get(m.peer); if (av) av.cheer = 1.5; });
    r.on('hello', m => { if (!m.isMe) { toastOnline(`${svg('person')} <b>${esc(nameOf(m))}</b> a rejoint le serveur`); sfx('click'); } });
    r.on('tgold', m => { if (!m.isMe && G.team && G.team.role === 'host' && G.slot) TY.hostGold(m.data && m.data.n, nameOf(m)); });
    r.on('tbuy', m => { if (!m.isMe && G.team && G.team.role === 'host' && G.slot) TY.hostBuy(m.data, esc(nameOf(m))); });
    if (role) G.team = { role, hostPeer: null, saved: null, send: (t, d) => { if (O.room) O.room.emit(t, d).catch(() => { }); } };
    setStatus('en_ligne');
    setTimeout(() => { sendPresence(true); r.emit('hello', {}).catch(() => { }); }, 300);
    return true;
  } catch (e) { if (seq === O.seq) setStatus(O.lobby ? 'pret' : 'indispo'); return seq === O.seq ? false : 'superseded'; }
}
// Serveur public : si un monde est plein (32 joueurs), on passe au suivant
export async function joinPublic() { for (let i = 1; i <= 40; i++) { const r = await joinServer(i === 1 ? 'valhalla-public' : 'valhalla-public-' + i, null); if (r === 'superseded') return false; if (r) { O.world = i; return true; } if (!O.cloud) return false; } return false; }
export async function leaveServer() { O.seq = (O.seq || 0) + 1; endTeam(); if (O.room) { try { await O.room.leave(); } catch (e) { } } O.room = null; clearAvatars(); setStatus(O.lobby ? 'pret' : 'indispo'); }
export const playersOnline = () => O.room ? O.room.peers().filter(p => p.kind === 'viewer').length : 0;
function nameOf(m) { const p = O.room && O.room.peers().find(x => x.peer === m.peer); return cleanName(p && p.presence && p.presence.n); }

// ---------- Ville d'équipe ----------
function endTeam() { if (G.team && G.team.role === 'guest') restoreGuest(); G.team = null; }
function restoreGuest() {
  const T = G.team; if (!T || !T.saved || !G.slot) { if (T) { T.saved = null; T.hostPeer = null; } return; }
  Object.assign(G.slot, T.saved); T.saved = null; T.hostPeer = null; TY.reloadTown();
}
on('play', () => { if (G.team) { G.team.saved = null; G.team.hostPeer = null; } });
function teamTick() {
  const T = G.team; if (!T || !O.room || !G.slot) return;
  if (T.role === 'host') { const tw = JSON.stringify({ b: G.slot.buildings, e: G.slot.expansion || 0, g: Math.floor(G.slot.gold) }); if (tw !== T.lastTw) { T.lastTw = tw; O.room.presence({ host: 1, tw: JSON.parse(tw) }).catch(() => { }); } return; }
  const host = O.room.peers().filter(p => p.kind === 'viewer' && !p.sameTab && p.presence && p.presence.host === 1 && p.presence.tw).sort((a, b) => a.peer < b.peer ? -1 : 1)[0];
  if (host) {
    if (!T.saved) { const S = G.slot; T.saved = { buildings: { ...S.buildings }, expansion: S.expansion || 0, gold: S.gold }; toastOnline(`${svg('castle')} Tu joues dans la ville de <b>${esc(cleanName(host.presence.n))}</b> : tout l'or va au trésor de l'équipe`); }
    T.hostPeer = host.peer; TY.applyTown(host.presence.tw);
  } else if (T.saved) { toastOnline(`${svg('warning')} L'hôte est parti : retour dans ta propre ville`); restoreGuest(); }
}

// ---------- Avatars des autres joueurs ----------
const COLS = [0x8a3a2a, 0x2a5a8a, 0x3a6a2a, 0x6a2a6a, 0x8a6a1a, 0x2a6a6a, 0x5a3a1a, 0x7a1a3a];
function avatarFor(peer) {
  let av = O.avatars.get(peer.peer); if (av) return av;
  let h = 0; for (const ch of peer.peer) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const mesh = makeNPC({ tunic: COLS[h % COLS.length], beard: [0xd09040, 0x2a2a2a, 0xa04020, 0xe8e0d0][h % 4], helm: ['SM_Helmet_01_A', 'SM_Helmet_02_A', null][h % 3] });
  G.scene.add(mesh);
  const label = labelSprite(); label.scale.set(2.6, .8, 1); G.scene.add(label);
  const held = new THREE.Group(); mesh.userData.armR.add(held); held.position.set(0, -.35, .1);
  av = { mesh, label, held, heldId: '', pos: new THREE.Vector3(), tgt: new THREE.Vector3(), yaw: 0, tyaw: 0, seen: false, cheer: 0, act: '', t: Math.random() * 9 };
  O.avatars.set(peer.peer, av); return av;
}
function removeAvatar(id) { const av = O.avatars.get(id); if (!av) return; G.scene.remove(av.mesh); G.scene.remove(av.label); O.avatars.delete(id); }
function clearAvatars() { for (const id of [...O.avatars.keys()]) removeAvatar(id); }
function onPeers(ch) {
  for (const p of ch.left) removeAvatar(p.peer);
  for (const p of ch.peers) {
    if (p.sameTab || p.kind !== 'viewer') continue;
    const pr = p.presence || {}; if (!Array.isArray(pr.p)) { removeAvatar(p.peer); continue; }
    const av = avatarFor(p);
    av.tgt.set(+pr.p[0] || 0, +pr.p[1] || 0, +pr.p[2] || 0); av.tyaw = +pr.y || 0; av.zone = pr.z | 0; av.indoor = !!pr.i; av.act = String(pr.a || ''); av.drive = !!pr.d;
    if (!av.seen) { av.pos.copy(av.tgt); av.yaw = av.tyaw; av.seen = true; }
    const nm = cleanName(pr.n); const lv = clamp(pr.l | 0, 1, 999);
    drawLabel(av.label, nm, `Niveau ${lv}${p.guest ? ' · invité' : ''}`, '#7ad8ff');
    if (pr.h !== av.heldId) { av.heldId = String(pr.h || ''); setHeldMesh(av); }
  }
  renderBadge(); renderList();
}
function setHeldMesh(av) {
  av.held.clear(); const id = av.heldId; const L = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  if (id === 'arme') { const h = new THREE.Mesh(new THREE.BoxGeometry(.06, .7, .06), L(0x7a5230)); const b = new THREE.Mesh(new THREE.BoxGeometry(.06, .22, .3), L(0xb8c0c8)); b.position.set(0, .3, .12); av.held.add(h, b); av.held.rotation.x = 1.2; }
  else if (id === 'grappin') { const r = new THREE.Mesh(new THREE.CylinderGeometry(.02, .035, 1.6, 5), L(0x7a5230)); r.position.y = .6; av.held.add(r); av.held.rotation.x = .9; }
  else if (id === 'lance') { const r = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.8, 5), L(0x7a5230)); const t = new THREE.Mesh(new THREE.ConeGeometry(.07, .3, 4), L(0xb8c0c8)); t.position.y = 1; av.held.add(r, t); av.held.rotation.x = 1.3; }
  else if (id === 'arc') { const r = new THREE.Mesh(new THREE.TorusGeometry(.45, .025, 4, 12, Math.PI), L(0x7a5230)); r.rotation.z = -Math.PI / 2; av.held.add(r); av.held.rotation.x = .3; }
  else if (id === 'hydromel') { const f = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, .12), L(0xc8a050)); av.held.add(f); }
}

// ---------- Boucle ----------
function sendPresence(force) {
  if (!O.room || !G.slot) return; const P = G.player; const B = G.boat;
  const drv = B && B.driving; const src = drv ? B.pos : P.pos;
  const pr = { n: cleanName(G.profile.name), l: G.profile.level || 1, z: G.zone || 0, p: [+src.x.toFixed(1), +(drv ? B.deckH + .2 : P.pos.y).toFixed(1), +src.z.toFixed(1)], y: +(drv ? B.yaw + Math.PI : P.yaw).toFixed(1), h: G.vmHeld || '', a: G.vmAction || '', i: P.pos.x < -2000 ? 1 : 0, d: drv ? 1 : 0 };
  const key = JSON.stringify(pr); if (!force && key === O.last) return; O.last = key;
  O.room.presence(pr).catch(() => { });
}
export function updateOnline(dt) {
  if (!O.room) return;
  O.teamT = (O.teamT || 0) - G.rdt; if (O.teamT <= 0) { O.teamT = .4; teamTick(); }
  if (G.state === 'menu' && O.wasPlaying) { O.wasPlaying = false; O.last = ''; O.room.presence({ p: null }).catch(() => { }); }
  O.sendT -= G.rdt; if (O.sendT <= 0 && G.state !== 'menu' && G.slot) { O.wasPlaying = true; O.sendT = .1; sendPresence(false); }   // 10 envois/s max, et rien si le joueur ne bouge pas
  const myZone = G.zone || 0, meIn = G.player && G.player.pos.x < -2000;
  for (const av of O.avatars.values()) {
    const vis = G.state !== 'menu' && av.seen && av.zone === myZone && !av.indoor && !meIn;
    av.mesh.visible = vis; av.label.visible = vis; if (!vis) continue;
    const before = av.pos.clone();
    av.pos.lerp(av.tgt, 1 - Math.pow(.0005, G.rdt)); if (av.pos.distanceTo(av.tgt) > 25) av.pos.copy(av.tgt);
    let dy = av.tyaw - av.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); av.yaw += dy * Math.min(1, G.rdt * 10);
    av.mesh.position.copy(av.pos); av.mesh.rotation.y = av.yaw + Math.PI;
    const sp = before.distanceTo(av.pos) / Math.max(G.rdt, 1e-3); av.t += G.rdt * (2 + Math.min(sp, 8));
    const u = av.mesh.userData; const walk = Math.min(1, sp / 4);
    u.armL.rotation.x = Math.sin(av.t * 1.6) * .6 * walk;
    u.armR.rotation.x = av.act === 'swing' || av.act === 'punch' ? -1.6 + Math.sin(G.time * 18) * .8 : av.cheer > 0 ? -2.6 + Math.sin(G.time * 12) * .3 : -.5 - Math.sin(av.t * 1.6) * .4 * walk;
    if (av.cheer > 0) { av.cheer -= G.rdt; av.mesh.position.y += Math.abs(Math.sin(G.time * 10)) * .25; }
    av.label.position.set(av.pos.x, av.pos.y + 2.55, av.pos.z);
    const d = G.camera.position.distanceTo(av.label.position); const k = clamp(d / 9, .5, 1.6); av.label.scale.set(2.6 * k, .8 * k, 1); av.label.material.opacity = clamp((d - 1.5) / 2, 0, 1);
  }
}

// ---------- Chat ----------
export function openChat() {
  if (!O.room || O.chatOpen) return; O.chatOpen = true;
  const box = $('chatin'); box.style.display = 'flex'; const i = box.querySelector('input'); i.value = ''; setTimeout(() => i.focus(), 0);
  try { document.exitPointerLock(); } catch (e) { }
}
function closeChat(send) {
  const box = $('chatin'); const i = box.querySelector('input'); const t = i.value.trim().slice(0, 140);
  O.chatOpen = false; box.style.display = 'none'; i.blur();
  if (send && t && O.room) { O.room.emit('chat', { t }).catch(() => toastOnline('Message non envoyé')); chatLine(cleanName(G.profile.name), t, true); }
  try { document.querySelector('canvas').requestPointerLock(); } catch (e) { }
}
function chatLine(name, text, me) {
  const log = $('chatlog'); const d = document.createElement('div'); d.className = 'cl' + (me ? ' me' : '');
  const b = document.createElement('b'); b.textContent = name + ' : '; const s = document.createElement('span'); s.textContent = text; d.append(b, s);
  log.appendChild(d); while (log.children.length > 8) log.firstChild.remove();
  setTimeout(() => d.classList.add('old'), 9000); if (!me) sfx('click');
}
function toastOnline(html) { emit('toast', html, 'online'); }
on('caught', c => { if (O.room && c && c.name) O.room.emit('catch', { n: String(c.name).slice(0, 40), r: c.r | 0 }).catch(() => { }); });

// ---------- Interface ----------
function renderBadge() {
  const el = $('h-online'); if (!el) return;
  const n = playersOnline();
  el.className = 'h-online ' + O.status;
  el.innerHTML = O.status === 'en_ligne' ? `${svg('person')} ${n} en ligne` : O.status === 'connexion' ? 'Connexion…' : O.status === 'indispo' ? 'Hors ligne' : 'Hors ligne';
  el.style.display = G.state === 'menu' ? 'none' : '';
}
function renderList() {
  const el = $('plist'); if (!el || !O.room) return;
  const ps = O.room.peers().filter(p => p.kind === 'viewer');
  el.innerHTML = `<h3>${svg('person')} Joueurs sur le serveur · ${ps.length}</h3>` + ps.map(p => `<div class="pl ${p.sameTab ? 'me' : ''}"><b>${esc(cleanName(p.presence && p.presence.n))}</b><span>niv. ${clamp((p.presence && p.presence.l) | 0, 1, 999)}${p.sameTab ? ' · toi' : ''}${p.guest ? ' · invité' : ''}</span></div>`).join('');
}
export function showPlayerList(v) { const el = $('plist'); if (!el) return; if (v) renderList(); el.classList.toggle('on', !!v && !!O.room); }
addEventListener('keydown', e => {
  if (!O.chatOpen) return;
  if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); e.stopImmediatePropagation(); closeChat(true); }
  else if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeChat(false); }
}, true);
setInterval(renderBadge, 1000);
