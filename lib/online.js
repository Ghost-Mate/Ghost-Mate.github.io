import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, supabaseConfigured } from './supabase-config.js';

let clientPromise;
function client() {
  if (!supabaseConfigured()) throw new Error('Online rooms need a Supabase project URL and publishable key.');
  clientPromise ||= (async () => {
    if (!window.supabase?.createClient) await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      script.onload = resolve; script.onerror = () => reject(new Error('Could not load the Supabase client.'));
      document.head.append(script);
    });
    return window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
  })();
  return clientPromise;
}

const validRoomId = id => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
async function connect(roomId, handlers = {}) {
  if (!validRoomId(roomId)) throw new Error('This room link is invalid.');
  const db = await client(), channel = db.channel(`ghostmate-room:${roomId}`, { config: { broadcast: { self: false } } });
  channel.on('broadcast', { event: 'room-join' }, ({ payload }) => handlers.onJoin?.(payload || {}));
  channel.on('broadcast', { event: 'game-start' }, ({ payload }) => handlers.onStart?.(payload || {}));
  channel.on('broadcast', { event: 'move' }, ({ payload }) => handlers.onMove?.(payload || {}));
  channel.on('broadcast', { event: 'resign' }, () => handlers.onResign?.());
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('The room server took too long to respond.')), 12000);
    channel.subscribe(state => {
      if (state === 'SUBSCRIBED') { clearTimeout(timer); resolve(); }
      else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(state)) { clearTimeout(timer); reject(new Error(`Could not connect to the room (${state.toLowerCase()}).`)); }
    });
  });
  return {
    roomId, channel,
    send: (event, payload) => channel.send({ type: 'broadcast', event, payload }),
    close: () => db.removeChannel(channel)
  };
}

export async function createOnlineRoom(hostName, isPublic, handlers = {}) {
  const db = await client(), id = crypto.randomUUID();
  if (isPublic) {
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const { error } = await db.from('ghostmate_rooms').insert({ id, host_name: String(hostName || 'Guest').slice(0, 24), is_public: true, status: 'waiting', expires_at: expiresAt });
    if (error) throw new Error(`Could not publish the room: ${error.message}`);
  }
  try { return { ...await connect(id, handlers), isPublic, hostName: String(hostName || 'Guest').slice(0, 24) }; }
  catch (error) {
    if (isPublic) await db.from('ghostmate_rooms').update({ status: 'finished' }).eq('id', id);
    throw error;
  }
}

export async function joinOnlineRoom(roomId, displayName, handlers = {}) {
  const room = await connect(roomId, handlers);
  try {
    await room.send('room-join', { name: String(displayName || 'Guest').slice(0, 24) });
    return { ...room, isPublic: false, guestName: String(displayName || 'Guest').slice(0, 24) };
  } catch (error) { await room.close(); throw error; }
}

export async function listPublicRooms() {
  const db = await client();
  const { data, error } = await db.from('ghostmate_rooms').select('id,host_name,created_at').eq('is_public', true).eq('status', 'waiting').gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(25);
  if (error) throw new Error(`Could not load public rooms: ${error.message}`);
  return data || [];
}

export async function markOnlineRoomPlaying(room) {
  if (!room?.isPublic) return;
  const db = await client(); await db.from('ghostmate_rooms').update({ status: 'playing' }).eq('id', room.roomId);
}

export async function finishOnlineRoom(room) {
  if (!room) return;
  try { if (room.isPublic) { const db = await client(); await db.from('ghostmate_rooms').update({ status: 'finished' }).eq('id', room.roomId); } } catch {}
  try { await room.close(); } catch {}
}

export { supabaseConfigured };

