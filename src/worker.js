// VALHOOK — serveur Cloudflare : héberge le jeu (dossier public/) et relaie le multijoueur en temps réel.
// Une salle = un Durable Object (un par code de partie). Protocole JSON sur WebSocket :
//   client -> serveur : { t:'presence', p:{...} }   { t:'emit', topic, data }
//   serveur -> client : { t:'welcome', peer, peers:[{peer,presence}] }  { t:'peer', peer, presence }
//                       { t:'left', peer }  { t:'msg', peer, topic, data }
import { DurableObject } from 'cloudflare:workers';
export { Bank } from './bank.js';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS' };

const MAX_PLAYERS = 32;
const MAX_BYTES = 4096;
const TOPIC = /^[a-z][a-z0-9_.-]{0,47}$/;
const ROOMNAME = /^[a-z0-9][a-z0-9_.-]{0,47}$/;

let cacheStatuts = { t: 0, v: {} };
async function statuts(env, url) {
  if (Date.now() - cacheStatuts.t < 30000) return cacheStatuts.v;
  try {
    const r = await env.ASSETS.fetch(new Request(url.origin + '/jeux.json'));
    const d = await r.json(); const v = {}; for (const g of d.jeux || []) v[g.id] = g.statut;
    cacheStatuts = { t: Date.now(), v };
  } catch (e) { }
  return cacheStatuts.v;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket attendu', { status: 426 });
      const room = (url.searchParams.get('room') || 'lobby').toLowerCase();
      if (!ROOMNAME.test(room)) return new Response('Nom de salle invalide', { status: 400 });
      const id = env.ROOMS.idFromName(room);
      return env.ROOMS.get(id).fetch(request);
    }
    if (url.pathname === '/health') return Response.json({ ok: true, jeu: 'VALHOOK', paiements: !!env.STRIPE_SECRET });
    if (url.pathname.startsWith('/api/')) {
      if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
      const r = await env.BANK.get(env.BANK.idFromName('banque')).fetch(request);
      const h = new Headers(r.headers); for (const k in CORS) h.set(k, CORS[k]);
      return new Response(r.body, { status: r.status, headers: h });
    }
    // Jeu marqué « bientot » dans jeux.json : sa page de jeu renvoie vers la fiche du site
    // (aperçu pour Cédrik : ajouter ?apercu à l'adresse du jeu)
    const m = url.pathname.match(/^\/jeux\/([a-z0-9_-]+)(\/(index\.html)?)?$/i);
    if (m && !url.searchParams.has('apercu')) {
      const st = await statuts(env, url);
      if (st[m[1]] === 'bientot') return Response.redirect(url.origin + '/?jeu=' + m[1], 302);
    }
    return env.ASSETS.fetch(request);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); }

  all() { return this.ctx.getWebSockets(); }
  info(ws) { try { return ws.deserializeAttachment() || {}; } catch (e) { return {}; } }
  send(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch (e) { } }
  broadcast(obj, except) { const s = JSON.stringify(obj); for (const w of this.all()) if (w !== except) { try { w.send(s); } catch (e) { } } }

  async fetch(request) {
    if (this.all().length >= MAX_PLAYERS) return new Response('Salle pleine', { status: 503 });
    const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    const peer = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    server.serializeAttachment({ peer, presence: {} });
    const peers = this.all().filter(w => w !== server).map(w => this.info(w)).filter(i => i.peer).map(i => ({ peer: i.peer, presence: i.presence || {} }));
    this.send(server, { t: 'welcome', peer, peers });
    this.broadcast({ t: 'peer', peer, presence: {} }, server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    if (typeof message !== 'string' || message.length > MAX_BYTES * 2) return;
    let m; try { m = JSON.parse(message); } catch (e) { return; }
    const me = this.info(ws); if (!me.peer) return;
    if (m.t === 'presence' && m.p && typeof m.p === 'object' && !Array.isArray(m.p)) {
      const pr = { ...(me.presence || {}) };
      for (const k of Object.keys(m.p).slice(0, 32)) { if (m.p[k] === null) delete pr[k]; else pr[k] = m.p[k]; }
      if (JSON.stringify(pr).length > MAX_BYTES) return;
      ws.serializeAttachment({ peer: me.peer, presence: pr });
      this.broadcast({ t: 'peer', peer: me.peer, presence: pr }, ws);
    } else if (m.t === 'emit' && typeof m.topic === 'string' && TOPIC.test(m.topic)) {
      const out = JSON.stringify({ t: 'msg', peer: me.peer, topic: m.topic, data: m.data ?? null });
      if (out.length > MAX_BYTES + 200) return;
      for (const w of this.all()) { try { w.send(out); } catch (e) { } }
    } else if (m.t === 'ping') this.send(ws, { t: 'pong' });
  }

  async webSocketClose(ws) { const me = this.info(ws); if (me.peer) this.broadcast({ t: 'left', peer: me.peer }, ws); try { ws.close(); } catch (e) { } }
  async webSocketError(ws) { await this.webSocketClose(ws); }
}
