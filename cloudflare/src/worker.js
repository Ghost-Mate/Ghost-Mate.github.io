const SITE_ORIGINS = new Set(['https://ghost-mate.github.io', 'https://ghostmate.github.io', 'http://localhost:8788', 'http://127.0.0.1:8788']);
const allowedOrigin = origin => SITE_ORIGINS.has(origin) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
const MAX_NAME = 24, ROOM_TTL = 2 * 60 * 1000;
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const validId = id => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
const cleanName = name => String(name || 'Guest').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, MAX_NAME) || 'Guest';
const lobbyStub = env => env.PUBLIC_LOBBY.get(env.PUBLIC_LOBBY.idFromName('global'));

export default {
  async fetch(request, env) {
    const url = new URL(request.url), origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') {
      if (!allowedOrigin(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors(origin) });
    }
    if (url.pathname === '/health' && request.method === 'GET') return json({ ok: true, service: 'GhostMate matchmaking' }, 200, origin && allowedOrigin(origin) ? cors(origin) : {});
    if (!allowedOrigin(origin)) return json({ error: 'This origin is not allowed.' }, 403);
    if (url.pathname === '/api/rooms' && request.method === 'GET') {
      if (!await withinLimit(env.LOBBY_LIMIT, request)) return json({ error: 'Too many lobby refreshes. Wait a moment and try again.' }, 429, { ...cors(origin), 'retry-after': '60' });
      const response = await lobbyStub(env).fetch('https://lobby/rooms');
      return new Response(response.body, { status: response.status, headers: { ...cors(origin), 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (url.pathname === '/api/rooms' && request.method === 'POST') {
      if (!await withinLimit(env.CREATE_LIMIT, request)) return json({ error: 'Too many rooms created from this network. Please wait a minute.' }, 429, { ...cors(origin), 'retry-after': '60' });
      let raw, body; try { raw = await request.text(); if (raw.length > 1024) return json({ error: 'Room request is too large.' }, 413, cors(origin)); body = JSON.parse(raw); } catch { return json({ error: 'Invalid room request.' }, 400, cors(origin)); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid room details.' }, 400, cors(origin));
      const id = crypto.randomUUID(), hostName = cleanName(body.hostName), isPublic = body.isPublic === true;
      if (isPublic) {
        const response = await lobbyStub(env).fetch('https://lobby/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, hostName, expiresAt: Date.now() + ROOM_TTL }) });
        if (!response.ok) return json(await response.json().catch(() => ({ error: 'Could not open a public room.' })), response.status, cors(origin));
      }
      return json({ id, hostName, isPublic, expiresAt: Date.now() + ROOM_TTL }, 201, cors(origin));
    }
    const roomMatch = url.pathname.match(/^\/api\/room\/([0-9a-f-]+)$/i);
    if (roomMatch && request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      if (!await withinLimit(env.CONNECT_LIMIT, request)) return json({ error: 'Too many matchmaking connections. Please wait before reconnecting.' }, 429, cors(origin));
      const id = roomMatch[1], role = url.searchParams.get('role');
      if (!validId(id) || !['host', 'guest'].includes(role)) return json({ error: 'Invalid room link or player seat.' }, 400, cors(origin));
      const room = env.ROOM_HUB.get(env.ROOM_HUB.idFromName(id));
      const target = new URL(request.url); target.searchParams.set('role', role); target.searchParams.delete('name');
      return room.fetch(new Request(target, request));
    }
    return json({ error: 'Not found.' }, 404, cors(origin));
  }
};

async function withinLimit(binding, request) {
  if (!binding?.limit) return true;
  const key = request.headers.get('CF-Connecting-IP') || 'unknown';
  try { return (await binding.limit({ key })).success; } catch { return false; }
}

function cors(origin) {
  return { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'Origin' };
}

export class PublicLobby {
  constructor(state) { this.state = state; }
  async fetch(request) {
    const url = new URL(request.url), now = Date.now();
    if (url.pathname === '/rooms' && request.method === 'GET') {
      const items = await this.state.storage.list({ prefix: 'room:' }), rooms = [];
      for (const [key, room] of items) {
        if (room.expiresAt <= now) await this.state.storage.delete(key);
        else rooms.push({ id: room.id, hostName: room.hostName, createdAt: room.createdAt, expiresAt: room.expiresAt });
      }
      await this.scheduleCleanup();
      rooms.sort((a, b) => b.createdAt - a.createdAt);
      return json({ rooms: rooms.slice(0, 40) });
    }
    if (url.pathname === '/rooms' && request.method === 'POST') {
      let room; try { room = await request.json(); } catch { return json({ error: 'Invalid room.' }, 400); }
      if (!validId(room.id) || !Number.isFinite(room.expiresAt) || room.expiresAt <= now || room.expiresAt > now + 2 * ROOM_TTL) return json({ error: 'Invalid or expired room.' }, 400);
      const entries = await this.state.storage.list({ prefix: 'room:' });
      for (const [key, value] of entries) if (value.expiresAt <= now) await this.state.storage.delete(key);
      if (entries.size >= 100) return json({ error: 'The public lobby is full right now. Try again shortly.' }, 429);
      await this.state.storage.put(`room:${room.id}`, { id: room.id, hostName: cleanName(room.hostName), createdAt: now, expiresAt: room.expiresAt });
      await this.scheduleCleanup();
      return json({ ok: true }, 201);
    }
    const id = url.pathname.match(/^\/rooms\/([0-9a-f-]+)$/i)?.[1];
    if (id && request.method === 'DELETE' && validId(id)) { await this.state.storage.delete(`room:${id}`); await this.scheduleCleanup(); return json({ ok: true }); }
    return json({ error: 'Not found.' }, 404);
  }
  async scheduleCleanup() {
    const entries = await this.state.storage.list({ prefix: 'room:' }), now = Date.now();
    let next = Infinity;
    for (const [key, room] of entries) {
      if (room.expiresAt <= now) await this.state.storage.delete(key);
      else next = Math.min(next, room.expiresAt);
    }
    if (Number.isFinite(next)) await this.state.storage.setAlarm(next);
    else await this.state.storage.deleteAlarm();
  }
  async alarm() { await this.scheduleCleanup(); }
}

export class RoomHub {
  constructor(state, env) { this.state = state; this.env = env; }
  async fetch(request) {
    const url = new URL(request.url);
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return json({ error: 'WebSocket upgrade required.' }, 426);
    const role = url.searchParams.get('role');
    if (!['host', 'guest'].includes(role)) return json({ error: 'Invalid room seat.' }, 400);
    const peers = this.state.getWebSockets();
    if (peers.some(socket => socket.deserializeAttachment()?.role === role && socket.readyState === WebSocket.OPEN)) return json({ error: `A ${role} is already connected to this room.` }, 409);
    const pair = new WebSocketPair(), client = pair[0], server = pair[1];
    this.state.acceptWebSocket(server); server.serializeAttachment({ role, name: null, helloReceived: false, roomId: url.pathname.split('/').pop(), connectedAt: Date.now() });
    await this.state.storage.setAlarm(Date.now() + ROOM_TTL);
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(socket, message) {
    if (typeof message !== 'string' || message.length > 512) { socket.close(1009, 'Message too large'); return; }
    let data; try { data = JSON.parse(message); } catch { return; }
    const attachment = socket.deserializeAttachment() || {};
    if (!attachment.helloReceived) {
      if (data.event !== 'hello' || typeof data.payload?.name !== 'string') { socket.close(1008, 'Player hello required'); return; }
      attachment.name = cleanName(data.payload.name); attachment.helloReceived = true; socket.serializeAttachment(attachment);
      const peers = this.state.getWebSockets().filter(peer => peer.readyState === WebSocket.OPEN && peer.deserializeAttachment()?.helloReceived);
      const host = peers.find(peer => peer.deserializeAttachment()?.role === 'host'), guest = peers.find(peer => peer.deserializeAttachment()?.role === 'guest');
      if (host && guest) {
        this.send(host, 'room-join', { name: guest.deserializeAttachment()?.name || 'Guest' });
        const payload = { hostName: host.deserializeAttachment()?.name || 'Host', guestName: guest.deserializeAttachment()?.name || 'Guest' };
        this.send(host, 'game-start', payload); this.send(guest, 'game-start', payload);
        await lobbyStub(this.env).fetch(`https://lobby/rooms/${attachment.roomId}`, { method: 'DELETE' }).catch(() => {});
        await this.state.storage.deleteAlarm();
      } else this.send(socket, 'room-waiting', { role: attachment.role });
      return;
    }
    const peers = this.state.getWebSockets(), opponent = peers.find(peer => peer !== socket && peer.readyState === WebSocket.OPEN && peer.deserializeAttachment()?.helloReceived);
    if (!opponent || !['host', 'guest'].includes(attachment.role)) return;
    if (data.event === 'move' && typeof data.payload?.uci === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(data.payload.uci)) this.send(opponent, 'move', { uci: data.payload.uci });
    else if (data.event === 'resign') this.send(opponent, 'resign', { role: attachment.role });
  }
  async webSocketClose(socket, code, reason) {
    const attachment = socket.deserializeAttachment() || {};
    for (const peer of this.state.getWebSockets()) if (peer !== socket && peer.readyState === WebSocket.OPEN) this.send(peer, 'peer-left', { name: attachment.name || 'Opponent' });
    if (attachment.role === 'host' && attachment.roomId) await lobbyStub(this.env).fetch(`https://lobby/rooms/${attachment.roomId}`, { method: 'DELETE' }).catch(() => {});
    try { socket.close(code, reason); } catch {}
  }
  webSocketError(socket) { try { socket.close(1011, 'Room connection error'); } catch {} }
  async alarm() { for (const socket of this.state.getWebSockets()) { try { socket.close(1000, 'Room expired'); } catch {} } }
  send(socket, event, payload) { try { socket.send(JSON.stringify({ event, payload })); } catch {} }
  broadcast(sender, event, payload) { for (const socket of this.state.getWebSockets()) if (socket !== sender && socket.readyState === WebSocket.OPEN) this.send(socket, event, payload); }
}
