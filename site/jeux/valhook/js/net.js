// VALHOOK — transport multijoueur par WebSocket (serveur Cloudflare).
// Reproduit la même interface que la « room » de claude.ai, pour que online.js marche avec les deux.
export function cloudLobby(base) {
  const lobby = {
    kind: 'cloudflare',
    onConnection(cb) { setTimeout(() => cb(true), 0); return () => { }; },
    join(name) { return new Promise((res, rej) => { let done = false; const r = wsRoom(base, name, () => { done = true; res(r); }, () => { if (!done) { done = true; r.leave(); rej(new Error('refusé')); } }); setTimeout(() => { if (!done) { done = true; r.leave(); rej(new Error('timeout')); } }, 9000); }); },
  };
  return lobby;
}

function wsRoom(base, name, onReady, onFail) {
  const R = { name, _ok: false, me: null, ws: null, closed: false, conn: false, peersMap: new Map(), snap: Object.freeze([]), handlers: {}, peerCbs: new Set(), connCbs: new Set(), myPres: {}, retry: 0 };
  const mk = (peer, presence) => Object.freeze({ peer, by: null, isMe: peer === R.me, sameTab: peer === R.me, kind: 'viewer', guest: false, presence: Object.freeze({ ...presence }), updatedAt: Date.now() });
  const fire = (joined = [], left = [], updated = []) => { R.snap = Object.freeze([...R.peersMap.values()]); const ch = { peers: R.snap, joined, left, updated }; for (const cb of R.peerCbs) { try { cb(ch); } catch (e) { console.error(e); } } };
  const setConn = v => { if (R.conn === v) return; R.conn = v; for (const cb of R.connCbs) { try { cb(v); } catch (e) { } } };
  const send = o => { if (R.ws && R.ws.readyState === 1) { try { R.ws.send(JSON.stringify(o)); return true; } catch (e) { } } return false; };
  function connect() {
    if (R.closed) return;
    const url = base.replace(/^http/, 'ws') + '/ws?room=' + encodeURIComponent(name);
    let ws; try { ws = new WebSocket(url); } catch (e) { return retry(); }
    R.ws = ws;
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === 'welcome') {
        R.me = m.peer; R.retry = 0; const old = [...R.peersMap.values()]; R.peersMap.clear();
        const me = mk(R.me, R.myPres); R.peersMap.set(R.me, me); const joined = [me];
        for (const p of m.peers || []) { const x = mk(p.peer, p.presence || {}); R.peersMap.set(p.peer, x); joined.push(x); }
        if (Object.keys(R.myPres).length) send({ t: 'presence', p: R.myPres });
        setConn(true); fire(joined, old.filter(o => !R.peersMap.has(o.peer)), []);
        if (!R._ok) { R._ok = true; onReady(); }
      } else if (m.t === 'peer') {
        const had = R.peersMap.has(m.peer); const x = mk(m.peer, m.presence || {}); R.peersMap.set(m.peer, x); had ? fire([], [], [x]) : fire([x], [], []);
      } else if (m.t === 'left') {
        const x = R.peersMap.get(m.peer); if (x) { R.peersMap.delete(m.peer); fire([], [x], []); }
      } else if (m.t === 'msg') {
        const hs = R.handlers[m.topic]; if (!hs) return;
        const msg = { topic: m.topic, data: m.data, peer: m.peer, by: null, isMe: m.peer === R.me, sameTab: m.peer === R.me, kind: 'viewer', guest: false };
        for (const h of hs) { try { h(msg); } catch (e) { console.error(e); } }
      }
    };
    ws.onclose = () => { setConn(false); if (!R._ok && onFail) { onFail(); return; } retry(); }; // salle pleine ou serveur absent au premier essai
    ws.onerror = () => { try { ws.close(); } catch (e) { } };
  }
  function retry() { if (R.closed) return; R.retry = Math.min(R.retry + 1, 6); setTimeout(connect, 500 * 2 ** R.retry); }
  const pingT = setInterval(() => send({ t: 'ping' }), 25000);
  Object.assign(R, {
    emit(topic, data) { send({ t: 'emit', topic, data }); return Promise.resolve(); },
    on(topic, h) { (R.handlers[topic] ||= new Set()).add(h); return () => R.handlers[topic].delete(h); },
    presence(patch) {
      for (const k in patch) { if (patch[k] === null) delete R.myPres[k]; else R.myPres[k] = patch[k]; }
      if (R.me) { R.peersMap.set(R.me, mk(R.me, R.myPres)); R.snap = Object.freeze([...R.peersMap.values()]); }
      send({ t: 'presence', p: patch }); return Promise.resolve();
    },
    peers() { return R.snap; },
    onPeers(cb) { R.peerCbs.add(cb); setTimeout(() => { if (R.peerCbs.has(cb) && R.snap.length) cb({ peers: R.snap, joined: R.snap, left: [], updated: [] }); }, 0); return () => R.peerCbs.delete(cb); },
    connected() { return R.conn; },
    onConnection(cb) { R.connCbs.add(cb); setTimeout(() => cb(R.conn), 0); return () => R.connCbs.delete(cb); },
    leave() { R.closed = true; clearInterval(pingT); try { R.ws && R.ws.close(); } catch (e) { } return Promise.resolve(); },
  });
  connect();
  return R;
}
