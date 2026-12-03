/* Yeet Express — multijoueur en ligne (serveur Cloudflare Worker + Durable Object).
   Le chef du groupe (hôte) fait tourner le monde : colis, voleurs, quêtes, argent.
   Les autres joueurs envoient leurs actions au chef et affichent ses instantanés.
   Le conducteur du camion (n'importe qui) diffuse la position du camion. */
(function () {
  const Y = window.Y, { V, $ } = Y;
  const G = Y.game, P = Y.player, T = Y.truck, scene = Y.scene;
  const DEF_URL = 'https://yeet-express-serveur.cedrik-bastionz.workers.dev';
  const COLS = ['#ff8a1f', '#2e86de', '#27ae60', '#e84393', '#f1c40f', '#8e44ad', '#16a085', '#e74c3c'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const now = () => performance.now();

  const N = Y.net = { on: false, host: false, id: null, hostId: null, peers: [], inGame: false, ws: null, code: null, status: '', err: '', diff: 'normal', started: false };
  N.url = () => (Y.set.netUrl || DEF_URL).replace(/\/+$/, '');
  N.col = () => Y.set.netCol || COLS[0];
  N.send = (to, o) => { if (N.ws && N.ws.readyState === 1) { o.to = to; N.ws.send(JSON.stringify(o)); } };

  /* ---------- remote players ---------- */
  const rem = new Map(), thMap = new Map();
  N.remotes = () => [...rem.values()].filter(r => r.has && N.inGame);
  function tagTex(name, col) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = 'rgba(10,10,20,.72)'; x.beginPath(); x.roundRect ? x.roundRect(4, 8, 248, 48, 22) : x.rect(4, 8, 248, 48); x.fill();
    x.fillStyle = col; x.fillRect(18, 22, 20, 20); x.font = '700 28px Nunito, sans-serif'; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(name.slice(0, 14), 48, 33);
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; return t;
  }
  function getRem(id) {
    let r = rem.get(id); if (r) return r;
    const pe = N.peers.find(p => p.id === id) || { name: 'Livreur', col: '#ff8a1f' };
    const c = Y.makeChar({ shirt: pe.col, pants: '#2c3e50', skin: '#f1c27d', hat: pe.col, mood: 'happy' });
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex(pe.name, pe.col), depthTest: false, transparent: true })); tag.scale.set(1.4, .35, 1); tag.position.y = 2.6; tag.renderOrder = 9; c.g.add(tag);
    c.g.visible = false;
    r = { tag, id, name: pe.name, col: pe.col, c, pos: V(), tgt: V(), yaw: 0, tyaw: 0, mode: 'walk', seat: null, carry: -1, t: 0, has: false, dead: false, crouch: 0 };
    rem.set(id, r); N.onNewRem && N.onNewRem(r); return r;
  }
  function dropRem(id) { const r = rem.get(id); if (!r) return; scene.remove(r.c.g); rem.delete(id); }
  function clearRems() { for (const id of [...rem.keys()]) dropRem(id); }

  /* ---------- connection ---------- */
  function setStatus(s, err) { N.status = s; N.err = err || ''; renderLobby(); }
  N.connect = code => {
    N.leave(true); code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (code.length < 4) { setStatus('', 'Code invalide (4 à 8 lettres ou chiffres).'); return; }
    let u; try { u = new URL(N.url()); } catch (e) { setStatus('', 'Adresse du serveur invalide.'); return; }
    const ws = (u.protocol === 'http:' ? 'ws:' : 'wss:') + '//' + u.host + '/room/' + code + '?name=' + encodeURIComponent(Y.set.name || 'Livreur') + '&col=' + encodeURIComponent(N.col());
    N.code = code; setStatus('Connexion au serveur…');
    let w; try { w = new WebSocket(ws); } catch (e) { setStatus('', 'Connexion refusée par le navigateur. Essaie la version téléchargée du jeu.'); return; }
    N.ws = w; const opened = { v: false };
    const to = setTimeout(() => { if (!opened.v && N.ws === w) { try { w.close(); } catch (e) {} setStatus('', 'Le serveur ne répond pas. Vérifie qu’il est bien déployé et l’adresse dans « Serveur ».'); } }, 8000);
    w.onopen = () => { opened.v = true; clearTimeout(to); };
    w.onmessage = e => { let o; try { o = JSON.parse(e.data); } catch (er) { return; } onMsg(o); };
    w.onclose = ev => { clearTimeout(to); if (N.ws !== w) return; const wasOn = N.on; N.on = false; N.ws = null; N.peers = []; clearRems();
      if (N.inGame) { N.inGame = false; Y.toast('Connexion perdue avec le groupe', 4); setTimeout(() => { if (Y.inGame) G.finish(true); }, 1200); }
      setStatus('', ev.code === 4001 ? 'Ce groupe est plein (4 joueurs maximum).' : ev.code === 4002 ? 'Le chef t’a retiré du groupe.' : wasOn ? 'Déconnecté du groupe.' : opened.v ? 'Déconnecté.' : 'Impossible de joindre le serveur. Vérifie qu’il est déployé et l’adresse dans « Serveur ».'); };
  };
  N.leave = silent => { const w = N.ws; N.ws = null; if (w) { try { w.close(); } catch (e) {} } if (N.inGame) { N.inGame = false; if (Y.inGame) G.finish(true); } N.on = false; N.host = false; N.peers = []; clearRems(); if (!silent) setStatus(''); };

  /* ---------- messages ---------- */
  const H = {}; N.H = H; N.rem = rem;
  function onMsg(o) {
    if (o.t === 'hello') { N.on = true; N.id = o.id; N.hostId = o.host; N.host = o.host === o.id; N.peers = o.peers; setStatus('');
      if (o.start && !N.host) joinGame(o.start); return; }
    if (o.t === 'peers') { const gone = N.peers.filter(p => !o.peers.some(q => q.id === p.id)); N.peers = o.peers; N.hostId = o.host; const wasHost = N.host; N.host = o.host === N.id;
      gone.forEach(p => { if (N.host) releaseHeld(p.id); dropRem(p.id); });
      if (!wasHost && N.host && !N.inGame) Y.toast('Tu es maintenant le chef du groupe', 3);
      renderLobby(); return; }
    if (o.t === 'full') return;
    if (o.t === 'kicked') { N.leave(true); setStatus('', 'Le chef t’a retiré du groupe.'); return; }
    const f = H[o.t]; if (f) f(o);
  }

  /* ---------- starting a run ---------- */
  function spread() { const i = Math.max(0, N.peers.findIndex(p => p.id === N.id)); if (i > 0) { P.pos.x += (i % 2 ? 1 : -1) * 1.3 * Math.ceil(i / 2); } }
  function resetNetState() { N.pend = []; N.seq = 0; N.lastMoney = G.money; N.acks = {}; N.tr = null; N.sendT = 0; N.snapT = 0; N.slowT = 0; N.trT = 0; N.recent = {}; }
  N.hostStart = diff => {
    if (!N.on || !N.host) return;
    const opts = diff === 'casino' ? { mode: 'casino', quests: 0, thiefRate: .01, thiefMax: 0, thiefSpd: 1, dmg: 1, winRatio: 0, fragile: 0, express: 0, startMoney: 1000 } : Object.assign({ mode: 'quests', startMoney: 0 }, Y.DIFF[diff]);
    N.inGame = true; Y.startRun(opts); resetNetState(); N.lastMoney = G.money;
    N.send('all', { t: 'start', opts, spec: G.questSpec() });
  };
  function joinGame(o) {
    thMap.clear(); N.inGame = true; Y.startRun(Object.assign({}, o.opts, { spec: o.spec })); spread(); resetNetState(); N.lastMoney = G.money;
    Y.toast('Partie du groupe lancée !', 3);
  }
  H.start = o => { if (!N.host) joinGame(o); };
  H.end = () => { if (Y.inGame && N.inGame) { G.ended = true; setTimeout(() => G.finish(false), 1500); } };
  H.hostLeft = () => { if (N.inGame) { Y.toast('Le chef a quitté la partie', 4); setTimeout(() => { if (Y.inGame) G.finish(true); }, 1500); } };
  const origFinish = G.finish;
  G.finish = quit => { const wasNet = N.inGame; if (wasNet && N.host) N.send('all', { t: 'end' }); else if (wasNet) N.send('host', { t: 'left' }); N.inGame = false; clearRems(); origFinish(quit); };
  H.left = o => { if (N.host) releaseHeld(o.from); dropRem(o.from); };

  /* ---------- host: requests from clients ---------- */
  const byId = id => G.pkgs.find(p => p.id === id);
  const reply = (to, o) => N.send(to, o);
  function releaseHeld(pid) { const r = rem.get(pid); for (const pk of G.pkgs) if (pk.state === 'held' && pk.holder === pid) { pk.state = 'fly'; pk.holder = null; pk.vel.set(0, 1, 0); if (!pk.mesh.parent) scene.add(pk.mesh); if (r) pk.mesh.position.copy(r.pos).setY(r.pos.y + 1.2); } }
  H.pick = o => { if (!N.host) return; const pk = byId(o.id); if (!pk || !['ground', 'porch'].includes(pk.state) || pk.mesh.parent !== scene) return;
    if (pk.state === 'porch' && pk.q.state === 'waiting') { pk.q.state = 'todo'; pk.q.waitT = 0; }
    pk.state = 'held'; pk.holder = o.from; reply(o.from, { t: 'pickOk', id: pk.id }); };
  H.unstow = o => { if (!N.host || !T.bed.length) return; const pk = o.id != null ? T.take(byId(o.id)) : T.unstow(); if (!pk) return; scene.add(pk.mesh); pk.state = 'held'; pk.holder = o.from; reply(o.from, { t: 'pickOk', id: pk.id }); };
  H.stow = o => { if (!N.host) return; const pk = byId(o.id); if (!pk || pk.state !== 'held' || pk.holder !== o.from) return;
    if (pk.mesh.parent) pk.mesh.parent.remove(pk.mesh); if (T.stow(pk)) { pk.state = 'truck'; pk.holder = null; } else { scene.add(pk.mesh); reply(o.from, { t: 'pickOk', id: pk.id }); reply(o.from, { t: 'toast', s: 'Le camion est plein' }); } };
  H.throw = o => { if (!N.host) return; const pk = byId(o.id); if (!pk || pk.state !== 'held' || pk.holder !== o.from) return;
    pk.state = 'fly'; pk.holder = null; pk.by = o.from; if (!pk.mesh.parent) scene.add(pk.mesh); pk.mesh.position.set(o.p[0], o.p[1], o.p[2]); pk.vel.set(o.v[0], o.v[1], o.v[2]); pk.spin = o.s || 0; };
  H.win = o => { if (!N.host) return; const pk = byId(o.id); if (!pk || pk.holder !== o.from) return; const q = pk.q; if (q.state !== 'todo' || q.mode !== 'window') return; q.by = o.from; G.removePkg(pk); Y.sfx('ding'); G.completeQuest(q, 'window', q.house.winPos); };
  H.hit = o => { if (N.host) G.hitThief(o.id, o.z, o.p, o.d, o.n, o.k, o.dist); };
  H.$ = o => { if (!N.host) return; G.money += +o.d || 0; N.acks[o.from] = o.s; N.lastMoney = G.money; };
  H.bonus = o => { if (!N.host) return; const h = Y.houses[o.h]; if (!h) return; const r = G.addBonusQuest(h, o.o); if (o.o && o.o.medical) { r.q.timer = 90; r.q.type = 'express'; r.pk.type = 'fragile'; r.pk.tint = '#e8fff0'; } };

  /* ---------- everyone: shared events ---------- */
  H.pickOk = o => { const pk = byId(o.id); if (!pk) return; if (P.carry && P.carry !== pk) return; pk.state = 'held'; pk.holder = N.id; pk.req = 0; if (pk.mesh.parent) pk.mesh.parent.remove(pk.mesh); const i = T.bed.indexOf(pk); if (i >= 0) T.bed.splice(i, 1); P.carry = pk; P.slot = 1; Y.sfx('pick'); N.recent[pk.id] = now(); };
  H.toast = o => Y.toast(String(o.s).slice(0, 80), 2.5);
  H.dmg = o => { if (Y.inGame && !G.dead) P.damage(+o.n || 0); };
  H.pop = o => { Y.pop(String(o.s).slice(0, 40), V(o.p[0], o.p[1], o.p[2]), o.c, o.z); if (o.snd) Y.sfx(o.snd); };
  H.qx = o => G.applyQx(o);
  H.life = o => G.lifeEvent && G.lifeEvent(o);
  H.fxh = o => { const blood = Y.set.blood; G.burst(V(o.p[0], o.p[1], o.p[2]), o.b ? 22 : 10, blood ? ['#c4121f', '#e01b2b', '#8e0b16'] : ['#ffffff', '#cfefff'], o.b ? 4.5 : 3, 14, V(o.d[0], o.d[1], o.d[2]), 1.4); };
  H.lad = o => G.applyLadder(o);
  H.tp = o => { T.rearOpen = o.ro; T.ladder = o.ld; T.lights = o.li; N.recent.tp = now(); };
  H.door = o => { const d = Y.doors[o.i]; if (!d) return; N.applying = true; origToggle(d, V(o.f[0], 0, o.f[1]), o.o); N.applying = false; };
  const origToggle = Y.toggleDoor;
  Y.toggleDoor = (d, from, force) => { const r = origToggle(d, from, force); if (N.inGame && !N.applying) N.send('all', { t: 'door', i: Y.doors.indexOf(d), o: d.open, f: [from.x, from.z] }); return r; };
  const origEnter = P.enterTruck;
  P.enterTruck = seat => { if (N.inGame && N.remotes().some(r => r.mode === 'truck' && r.seat === seat)) { Y.toast('Cette place est déjà prise'); return; } return origEnter(seat); };

  /* poses */
  H.p = o => { if (!N.inGame) return; const r = getRem(o.from); r.tgt.set(o.x, o.y, o.z); if (!r.has) { r.pos.copy(r.tgt); r.c.g.visible = true; } r.has = true; r.tyaw = o.yw; r.mode = o.md; r.seat = o.se; r.carry = o.cy; r.crouch = o.cr || 0; r.dead = !!o.dd; r.t = now(); r.mach = !!o.mc; r.slot = o.sl; r.ads = o.ad; r.pitch = o.pt || 0; };
  /* truck */
  H.tr = o => { N.tr = o; N.tr.at = now(); };

  /* ---------- host snapshots ---------- */
  const STC = ['ground', 'porch', 'fly', 'held', 'truck', 'carried', 'cust'];
  function snapFast() {
    const pk = G.pkgs.map(p => { const m = p.mesh.position; return [p.id, STC.indexOf(p.state), +m.x.toFixed(2), +m.y.toFixed(2), +m.z.toFixed(2), +p.mesh.rotation.y.toFixed(2), p.state === 'held' ? (p.holder || N.id) : 0]; });
    const th = G.thieves.map(t => { const g = t.c.g; return [t.id, +g.position.x.toFixed(2), +g.position.y.toFixed(2), +g.position.z.toFixed(2), +g.rotation.y.toFixed(2), +g.rotation.x.toFixed(2), t.st, t.pkg ? t.pkg.id : -1, +g.scale.x.toFixed(2), t.stun > 0 ? 1 : 0, t.rival ? 1 : 0]; });
    N.send('all', { t: 's', pk, th });
  }
  const QS = ['todo', 'waiting', 'done', 'failed'];
  function snapSlow() {
    const s = G.stats; N.send('all', { t: 'S', q: G.quests.map(q => QS.indexOf(q.state)), tm: G.quests.map(q => Math.round(q.timer)), spec: G.questSpec(), m: Math.round(G.money * 100) / 100, ack: N.acks, bed: T.bed.map(p => p.id), tk: [+T.pos.x.toFixed(3), +T.pos.y.toFixed(3), +T.pos.z.toFixed(3), +T.yaw.toFixed(3)], ro: T.rearOpen, ld: T.ladder, li: T.lights, st: [s.deliv, s.failed, s.stolen, s.ko, s.heads, s.earned], life: G.lifeSnap ? G.lifeSnap() : null });
  }

  /* ---------- client: apply snapshots ---------- */
  H.s = o => {
    if (N.host || !N.inGame) return;
    const seen = new Set();
    for (const e of o.pk) {
      const [id, sc, x, y, z, ry, holder] = e; const pk = byId(id); if (!pk) continue; seen.add(pk); const st = STC[sc];
      const rec = N.recent[id] && now() - N.recent[id] < 700;
      if (st === 'held' && holder === N.id) { if (P.carry !== pk && !rec && !pk.netT) { if (pk.mesh.parent) pk.mesh.parent.remove(pk.mesh); pk.state = 'held'; pk.holder = N.id; if (!P.carry) { P.carry = pk; P.slot = 1; } } continue; }
      if (P.carry === pk) { if (rec) continue; P.carry = null; }
      if (pk.netT && now() - pk.netT < 600 && st === 'held') continue; pk.netT = 0;
      if (st === 'truck') { pk.state = 'truck'; pk.holder = null; continue; }
      if (st === 'held') { pk.state = 'held'; pk.holder = holder; if (pk.mesh.parent !== scene) { if (pk.mesh.parent) pk.mesh.parent.remove(pk.mesh); scene.add(pk.mesh); } continue; }
      if (pk.mesh.parent !== scene) { if (pk.mesh.parent) pk.mesh.parent.remove(pk.mesh); const bi = T.bed.indexOf(pk); if (bi >= 0) T.bed.splice(bi, 1); scene.add(pk.mesh); pk.mesh.position.set(x, y, z); }
      pk.state = st === 'fly' ? 'nfly' : st; pk.holder = null; pk.ntgt = pk.ntgt || V(); pk.ntgt.set(x, y, z); pk.nry = ry;
    }
    for (const pk of G.pkgs.slice()) if (!seen.has(pk) && pk.state !== 'cust' && !(N.recent[pk.id] && now() - N.recent[pk.id] < 700)) { if (P.carry === pk) P.carry = null; G.removePkg(pk); }
    /* thieves */
    const alive = new Set();
    for (const e of o.th) {
      const [id, x, y, z, ry, rx, st, , sc, stun, rv] = e; alive.add(id); let th = thMap.get(id);
      if (!th) { const c = rv ? Y.makeChar({ shirt: '#00b894', pants: '#055a46', skin: '#f1c27d', hat: '#00e0a8', bag: true }) : Y.makeChar({ shirt: '#2b2d42', pants: '#1d1e2c', skin: '#f1c27d', mask: true, bag: true, angry: true }); c.g.position.set(x, y, z); th = { id, c, hp: 100, st, tgt: V(x, y, z), ry, rx, sc: 1 }; thMap.set(id, th); G.thieves.push(th); Y.sfx('alarm'); Y.pop('VOLEUR !', V(x, 2.8, z), '#ff4d4d', 18, 'xp'); }
      if (st === 'ko' && th.st !== 'ko') { Y.sfx('kill'); Y.sfx('yelp'); }
      th.st = st; th.tgt.set(x, y, z); th.ry = ry; th.rx = rx; th.sc = sc; th.stunned = stun;
    }
    for (const [id, th] of thMap) if (!alive.has(id)) { scene.remove(th.c.g); thMap.delete(id); const i = G.thieves.indexOf(th); if (i >= 0) G.thieves.splice(i, 1); }
  };
  H.S = o => {
    if (N.host || !N.inGame) return;
    if (o.spec && o.spec.length > G.quests.length) G.syncSpec(o.spec);
    o.q.forEach((k, i) => { const q = G.quests[i]; if (!q) return; const st = QS[k]; if ((st === 'done' || st === 'failed') && q.state !== st) { G.clearQuest(q); } q.state = st; if (o.tm[i] != null && Math.abs(q.timer - o.tm[i]) > 1.5) q.timer = o.tm[i]; });
    const ack = (o.ack && o.ack[N.id]) || 0; N.pend = N.pend.filter(p => p.s > ack); G.money = o.m + N.pend.reduce((a, p) => a + p.d, 0); N.lastMoney = G.money;
    /* truck bed */
    const cur = T.bed.map(p => p.id).join(','), want = o.bed.join(',');
    if (cur !== want) { while (T.bed.length) T.unstow(); for (const id of o.bed) { const pk = byId(id); if (!pk || P.carry === pk) continue; if (pk.mesh.parent) pk.mesh.parent.remove(pk.mesh); T.stow(pk); pk.state = 'truck'; } }
    if (!(N.recent.tp && now() - N.recent.tp < 800)) { T.rearOpen = o.ro; T.ladder = o.ld; if (!localDriving()) T.lights = o.li; }
    const s = G.stats; [s.deliv, s.failed, s.stolen, s.ko, s.heads, s.earned] = o.st;
    if (o.life && G.lifeApply) G.lifeApply(o.life);
    N.tk = o.tk && !remoteDriving() && !localDriving() ? o.tk : null;
  };

  /* ---------- per-frame ---------- */
  const localDriving = () => (P.mode === 'truck' && T.seat === 'driver') || (N.host && T.auto && !remoteDriving());
  const remoteDriving = () => N.tr && now() - N.tr.at < 700 && N.tr.from !== N.id;
  N.pre = dt => {
    if (!N.inGame || !Y.inGame) return;
    if (remoteDriving() && !(P.mode === 'truck' && T.seat === 'driver')) {
      const o = N.tr; if (N.host) T.auto = null;
      const k = Math.min(1, dt * 14); T.pos.x += (o.x - T.pos.x) * k; T.pos.y += (o.y - T.pos.y) * k; T.pos.z += (o.z - T.pos.z) * k;
      if (T.pos.distanceTo(V(o.x, o.y, o.z)) > 6) T.pos.set(o.x, o.y, o.z);
      T.yaw += Y.angDiff(T.yaw, o.yw) * k; T.speed = o.sp; T.steer = o.st; T.fuel = o.f; T.lights = o.li;
      if (G.mach || Y.uiOpen) T.update(dt, false);
    }
    else if (!N.host && N.tk && !localDriving()) {
      /* nobody drives: keep the truck exactly where the chef sees it */
      const o = N.tk, k = Math.min(1, dt * 6); T.speed *= .8;
      if (Math.hypot(o[0] - T.pos.x, o[2] - T.pos.z) > 4) { T.pos.set(o[0], o[1], o[2]); T.yaw = o[3]; }
      else { T.pos.x += (o[0] - T.pos.x) * k; T.pos.y += (o[1] - T.pos.y) * k; T.pos.z += (o[2] - T.pos.z) * k; T.yaw += Y.angDiff(T.yaw, o[3]) * k; }
      if (G.mach || Y.uiOpen) T.update(dt, false);
    }
  };
  N.tick = dt => {
    if (!N.on || !N.inGame || !Y.inGame) return;
    const t = now();
    /* send my pose (15 Hz) */
    N.sendT -= dt; if (N.sendT <= 0) { N.sendT = 1 / 15;
      N.send('all', { t: 'p', x: +P.pos.x.toFixed(2), y: +P.pos.y.toFixed(2), z: +P.pos.z.toFixed(2), yw: +P.yaw.toFixed(2), md: G.mach ? 'machine' : P.mode, se: P.mode === 'truck' ? T.seat : null, cy: P.carry ? (P.carry.kind === 'pkg' ? P.carry.id : 'L') : -1, cr: +(P.crouchT || 0).toFixed(2), dd: G.dead ? 1 : 0, mc: G.mach ? 1 : 0, sl: P.slot, ad: P.ads > .5 ? 1 : 0, pt: +P.pitch.toFixed(2) }); }
    /* truck (driver, 20 Hz) */
    if (localDriving()) { N.trT -= dt; if (N.trT <= 0) { N.trT = .05; N.send('all', { t: 'tr', x: +T.pos.x.toFixed(3), y: +T.pos.y.toFixed(3), z: +T.pos.z.toFixed(3), yw: +T.yaw.toFixed(3), sp: +T.speed.toFixed(2), st: +T.steer.toFixed(3), f: +T.fuel.toFixed(2), li: T.lights }); } }
    /* money deltas (clients) */
    if (!N.host) { const d = G.money - N.lastMoney; if (Math.abs(d) > 1e-6) { N.seq++; N.pend.push({ s: N.seq, d }); N.send('host', { t: '$', d, s: N.seq }); N.lastMoney = G.money; } }
    /* host snapshots */
    if (N.host) { N.snapT -= dt; if (N.snapT <= 0) { N.snapT = .1; snapFast(); } N.slowT -= dt; if (N.slowT <= 0) { N.slowT = .5; snapSlow(); } }
    /* remote avatars */
    for (const r of rem.values()) {
      const g = r.c.g; if (!r.has) continue;
      if (t - r.t > 4000) { g.visible = false; continue; }
      g.visible = true; r.tag.visible = Y.set.names !== false; const k = Math.min(1, dt * 12);
      const prev = r.pos.clone(); r.pos.lerp(r.tgt, k); if (r.pos.distanceTo(r.tgt) > 8) r.pos.copy(r.tgt);
      r.yaw += Y.angDiff(r.yaw, r.tyaw) * k;
      if (r.mode === 'truck' && r.seat) { const s = T.seats.find(x => x.name === r.seat); if (s) { g.position.copy(T.local(s.eye.x, s.eye.y - 1.95, s.eye.z + .1)); g.rotation.set(0, T.yaw, 0); r.c.legL.rotation.x = r.c.legR.rotation.x = -1.4; r.c.armL.rotation.x = r.c.armR.rotation.x = -1.1; } }
      else {
        g.position.copy(r.pos); g.rotation.set(r.dead ? -Math.PI / 2 : 0, r.yaw + Math.PI, 0); g.scale.set(1, 1 - .25 * r.crouch, 1);
        const sp = Math.hypot(r.pos.x - prev.x, r.pos.z - prev.z) / Math.max(dt, 1e-3);
        if (sp > .6) Y.walkAnim(r.c, dt, Math.min(16, 5 + sp * 1.6)); else Y.idleAnim(r.c, dt);
        if (r.carry !== -1) { r.c.armL.rotation.x = r.c.armR.rotation.x = -1.25; }
      }
      N.remTick && N.remTick(r, dt);
    }
    /* packages held by other players: float in front of them */
    for (const pk of G.pkgs) {
      if (pk.state === 'held' && pk.holder && pk.holder !== N.id) { const r = rem.get(pk.holder); if (!r || !r.has) continue; if (pk.mesh.parent !== scene) scene.add(pk.mesh); const g = r.c.g; pk.mesh.position.copy(g.localToWorld(V(0, 1.2, .55))); pk.mesh.rotation.set(0, g.rotation.y, 0); }
      else if (!N.host && pk.ntgt && (pk.state === 'ground' || pk.state === 'porch' || pk.state === 'nfly' || pk.state === 'carried')) { const k = Math.min(1, dt * 15); pk.mesh.position.lerp(pk.ntgt, k); pk.mesh.rotation.y += Y.angDiff(pk.mesh.rotation.y, pk.nry || 0) * k; if (pk.state !== 'nfly') { pk.mesh.rotation.x = 0; pk.mesh.rotation.z = 0; } }
    }
    /* client thieves rendering */
    if (!N.host) for (const th of thMap.values()) { const g = th.c.g; const k = Math.min(1, dt * 12); const prev = g.position.clone(); g.position.lerp(th.tgt, k); g.rotation.y += Y.angDiff(g.rotation.y, th.ry) * k; g.rotation.x = th.rx; g.scale.setScalar(th.sc);
      if (th.st !== 'ko') { const sp = prev.distanceTo(g.position) / Math.max(dt, 1e-3); if (sp > .5) Y.walkAnim(th.c, dt, 12); else Y.idleAnim(th.c, dt); } }
  };

  /* ---------- lobby UI ---------- */
  const DIFFS = [['easy', 'Facile'], ['normal', 'Normal'], ['hard', 'Difficile'], ['casino', 'Casino infini']];
  function renderLobby() {
    const el = $('#mpBody'); if (!el) return;
    const srv = `<details class="mp-srv"><summary>Serveur</summary><div class="frow"><label>Adresse du serveur</label><input type="text" id="mpUrl" value="${esc(N.url())}" spellcheck="false"><span></span></div><p class="mp-hint">C’est l’adresse de ton Worker Cloudflare (dossier yeet-express-serveur). Tous les joueurs du groupe doivent utiliser la même.</p></details>`;
    const colors = `<div class="mp-cols">${COLS.map(c => `<button class="mp-col ${c === N.col() ? 'on' : ''}" data-mpcol="${c}" style="--c:${c}" aria-label="Couleur ${c}"></button>`).join('')}</div>`;
    if (!N.on) {
      el.innerHTML = `<div class="mp-intro"><div class="mp-me"><div class="av" style="background:${esc(N.col())}">${esc((Y.set.name || 'L')[0].toUpperCase())}</div><div><b>${esc(Y.set.name || 'Livreur')}</b><small>Ta couleur en partie</small>${colors}</div></div>
        <div class="mp-act"><button class="btn big" id="mpCreate">Créer un groupe</button><div class="mp-join"><input type="text" id="mpCode" maxlength="8" placeholder="CODE" autocomplete="off" spellcheck="false"><button class="btn" id="mpJoin">Rejoindre</button></div></div></div>
        ${N.status ? `<div class="mp-status">${esc(N.status)}</div>` : ''}${N.err ? `<div class="mp-err">${esc(N.err)}</div>` : ''}${srv}`;
      return;
    }
    const slots = [0, 1, 2, 3].map(i => { const p = N.peers[i]; if (!p) return `<div class="mp-slot empty"><div class="av"></div><b>Place libre</b><small>Donne le code à un ami</small></div>`;
      return `<div class="mp-slot ${p.id === N.id ? 'me' : ''}"><div class="av" style="background:${esc(p.col)}">${esc(p.name[0].toUpperCase())}</div><b>${esc(p.name)}</b><small>${p.id === N.hostId ? '<span class="mp-chef">CHEF</span>' : 'Livreur'}${p.id === N.id ? ' · toi' : ''}</small>${N.host && p.id !== N.id ? `<button class="mp-kick" data-kick="${esc(p.id)}">Retirer</button>` : ''}</div>`; }).join('');
    el.innerHTML = `<div class="mp-code"><small>CODE DU GROUPE</small><b>${esc(N.code)}</b><button class="btn sec" id="mpCopy">Copier</button></div>
      <div class="mp-slots">${slots}</div>
      ${N.host ? `<div class="mp-dl">Type de partie</div><div class="mp-diffs" id="mpDiff">${DIFFS.map(([k, l]) => `<button data-v="${k}" class="${N.diff === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div class="mp-act2"><button class="btn big" id="mpGo">Lancer la partie</button><button class="btn sec" id="mpLeave">Quitter le groupe</button></div>`
        : `<div class="mp-wait"><i></i>En attente du chef pour lancer la partie…</div><div class="mp-act2"><button class="btn sec" id="mpLeave">Quitter le groupe</button></div>`}
      <p class="mp-hint">Le chef fait tourner la partie (colis, voleurs, argent de l’équipe). Si le chef quitte, la partie s’arrête.</p>`;
  }
  N.render = renderLobby;
  document.addEventListener('click', e => {
    const b = e.target.closest('#mpBody button, #mpBody [data-mpcol]'); if (!b) return; Y.sfx('click');
    if (b.id === 'mpCreate') { const c = Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join(''); N.connect(c); }
    else if (b.id === 'mpJoin') N.connect($('#mpCode').value);
    else if (b.id === 'mpLeave') N.leave();
    else if (b.id === 'mpGo') N.hostStart(N.diff);
    else if (b.id === 'mpCopy') { try { navigator.clipboard.writeText(N.code); b.textContent = 'Copié'; } catch (er) {} }
    else if (b.dataset.v && b.closest('#mpDiff')) { N.diff = b.dataset.v; renderLobby(); }
    else if (b.dataset.mpcol) { Y.set.netCol = b.dataset.mpcol; Y.saveSet(); renderLobby(); }
    else if (b.dataset.kick) N.send('all', { t: 'kick', id: b.dataset.kick });
  });
  document.addEventListener('change', e => { if (e.target.id === 'mpUrl') { Y.set.netUrl = e.target.value.trim(); Y.saveSet(); } });
  document.addEventListener('keydown', e => { if (e.target && e.target.id === 'mpCode' && e.key === 'Enter') N.connect(e.target.value); });
})();
