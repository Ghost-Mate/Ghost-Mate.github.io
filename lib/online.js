import { PLAY_SERVER_URL, onlineConfigured } from './online-config.js';

const apiBase = () => {
  if (!onlineConfigured()) throw new Error('Online matchmaking is not connected yet. The Cloudflare game server must be deployed and its URL configured.');
  return PLAY_SERVER_URL.replace(/\/$/, '');
};
async function request(path, options = {}) {
  let response;
  try { response = await fetch(`${apiBase()}${path}`, { ...options, headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers } }); }
  catch { throw new Error('Could not reach the live game server. Please try again in a moment.'); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `The game server returned ${response.status}.`);
  return data;
}
const validRoomId = id => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

export async function createOnlineRoom(hostName, isPublic) {
  const data = await request('/api/rooms', { method: 'POST', body: JSON.stringify({ hostName: String(hostName || 'Guest').slice(0, 24), isPublic: !!isPublic }) });
  return { roomId: data.id, isPublic: !!isPublic, hostName: String(hostName || 'Guest').slice(0, 24) };
}

export async function openOnlineRoom(roomId, role, displayName, handlers = {}) {
  if (!validRoomId(roomId)) throw new Error('This game link is invalid.');
  if (!['host', 'guest'].includes(role)) throw new Error('This game seat is invalid.');
  const base = apiBase().replace(/^http:/, 'ws:').replace(/^https:/, 'wss:');
  const url = new URL(`${base}/api/room/${roomId}`);
  url.searchParams.set('role', role);
  const socket = new WebSocket(url.href);
  socket.addEventListener('message', event => {
    let message; try { message = JSON.parse(event.data); } catch { return; }
    const payload = message.payload || {};
    if (message.event === 'room-waiting') handlers.onWaiting?.(payload);
    else if (message.event === 'room-join') handlers.onJoin?.(payload);
    else if (message.event === 'game-start') handlers.onStart?.(payload);
    else if (message.event === 'move') handlers.onMove?.(payload);
    else if (message.event === 'resign') handlers.onResign?.(payload);
    else if (message.event === 'peer-left') handlers.onPeerLeft?.(payload);
    else if (message.event === 'room-error') handlers.onError?.(payload);
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { try { socket.close(1000, 'Connection timed out'); } catch {} reject(new Error('The game server took too long to connect.')); }, 12000);
    socket.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
    socket.addEventListener('error', () => { clearTimeout(timer); try { socket.close(); } catch {} reject(new Error('Could not reach the live game server. Check your connection and retry.')); }, { once: true });
    socket.addEventListener('close', event => { if (socket.readyState !== WebSocket.OPEN) { clearTimeout(timer); reject(new Error(event.reason || 'The game room is unavailable.')); } }, { once: true });
  });
  try { socket.send(JSON.stringify({ event: 'hello', payload: { name: String(displayName || 'Guest').replace(/[<>\u0000-\u001f]/g, '').slice(0, 24) } })); }
  catch { socket.close(); throw new Error('The room connection closed before joining. Please retry.'); }
  socket.addEventListener('close', event => handlers.onClose?.(event));
  return {
    roomId, role, socket,
    send: (event, payload = {}) => new Promise((resolve, reject) => {
      if (socket.readyState !== WebSocket.OPEN) return reject(new Error('Your live game connection has closed.'));
      socket.send(JSON.stringify({ event, payload })); resolve();
    }),
    close: () => { if (socket.readyState < WebSocket.CLOSING) socket.close(1000, 'Player left the game'); }
  };
}

export async function listPublicRooms() { return (await request('/api/rooms')).rooms || []; }
export async function finishOnlineRoom(room) { try { room?.close?.(); } catch {} }

