import { createOnlineRoom, listPublicRooms, onlineConfigured } from './lib/online.js';

const $ = selector => document.querySelector(selector);
const home = new URL('./index.html', location.href);
let serverReady = false;

function localLimit(key, gap = 5000) {
  const storeKey = `ghostmate-online-limit-${key}`, now = Date.now();
  try { const last = Number(localStorage.getItem(storeKey) || 0); if (now - last < gap) return Math.ceil((gap - now + last) / 1000); localStorage.setItem(storeKey, String(now)); }
  catch { }
  return 0;
}
function busy(button, value, label) { button.disabled = value; button.setAttribute('aria-busy', String(value)); button.classList.toggle('is-loading', value); if (value) { button.dataset.label ||= button.textContent; button.textContent = label; } else if (button.dataset.label) { button.textContent = button.dataset.label; delete button.dataset.label; } }
function status(message, type = '') { const el = $('#online-status'); el.textContent = message; el.className = `online-feedback ${type}`.trim(); }
function serverStatus(message, state) { const el = $('#online-server-status'); el.textContent = message; el.className = `online-server-status ${state}`.trim(); }
function setLobbyEnabled(enabled) { $('#online-create-private').disabled = $('#online-create-public').disabled = $('#online-refresh-public').disabled = !enabled; if (!enabled) $('#online-join-confirm').disabled = true; }
function name(field = '#online-display-name') { return ($(field)?.value.trim().replace(/[<>\u0000-\u001f]/g, '').slice(0, 24) || 'Guest'); }

async function refreshRooms() {
  const box = $('#online-public-rooms'), button = $('#online-refresh-public');
  if (!serverReady) return;
  busy(button, true, 'Loading…');
  try {
    const rooms = await listPublicRooms(); box.replaceChildren();
    if (!rooms.length) { box.append(Object.assign(document.createElement('div'), { className: 'online-list-empty', textContent: 'No open games right now. Start one and invite someone in.' })); return; }
    for (const room of rooms) {
      const card = document.createElement('div'); card.className = 'online-public-room';
      const info = document.createElement('span'), title = document.createElement('b'), detail = document.createElement('small');
      title.textContent = `${room.hostName} · White`; detail.textContent = 'Waiting for an opponent'; info.append(title, detail);
      const join = document.createElement('button'); join.type = 'button'; join.textContent = 'Join';
      join.onclick = () => { const seconds = localLimit('room-join'); if (seconds) { status(`Please wait ${seconds} seconds before joining another room.`, 'error'); return; } join.disabled = true; join.textContent = 'Opening…'; location.assign(`${home.href}?room=${encodeURIComponent(room.id)}&name=${encodeURIComponent(name())}`); };
      card.append(info, join); box.append(card);
    }
  } catch (error) { status(error.message, 'error'); }
  finally { busy(button, false, '↻'); }
}

async function makeRoom(isPublic, event) {
  const button = event.currentTarget, seconds = localLimit('room-create', 8000);
  if (seconds) { status(`Please wait ${seconds} seconds before creating another room.`, 'error'); return; }
  busy(button, true, isPublic ? 'Opening public game…' : 'Creating invite game…'); status('Preparing your room…');
  try {
    const room = await createOnlineRoom(name(), isPublic);
    const invite = new URL('./online.html', location.href); invite.searchParams.set('join', room.roomId);
    const board = new URL('./index.html', location.href); board.searchParams.set('host', room.roomId); board.searchParams.set('name', name());
    $('#online-invite-link').value = invite.href; $('#online-open-board').href = board.href;
    $('#online-created').hidden = false;
    $('#online-created-label').textContent = isPublic ? 'PUBLIC GAME INVITE' : 'PRIVATE INVITE LINK';
    status(isPublic ? 'Public room created. Open your board, then wait for a player to join.' : 'Invite room created. Share the link, then open your board.', '');
    if (isPublic) await refreshRooms();
  } catch (error) { status(error.message, 'error'); }
  finally { busy(button, false, isPublic ? 'Open a public game' : '↗ Create invite game'); }
}

async function initialize() {
  const joinId = new URLSearchParams(location.search).get('join');
  if (joinId) {
    $('#online-join-card').hidden = false; $('#online-lobby').hidden = true;
    const valid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(joinId);
    if (!valid) { $('#online-join-status').textContent = 'This invite link is invalid.'; $('#online-join-confirm').disabled = true; }
    else {
      $('#online-join-status').textContent = 'You’ve been invited to a friendly match. Pick a name and join when you’re ready.';
      $('#online-join-confirm').onclick = () => { const seconds = localLimit('room-join'); if (seconds) { status(`Please wait ${seconds} seconds before joining.`, 'error'); return; } location.assign(`${home.href}?room=${encodeURIComponent(joinId)}&name=${encodeURIComponent(name('#online-join-display-name'))}`); };
    }
  }
  if (!onlineConfigured()) {
    serverStatus('Matchmaking server setup is required before live games can start.', 'offline');
    setLobbyEnabled(false);
    $('#online-public-rooms').replaceChildren(Object.assign(document.createElement('div'), { className: 'online-list-empty', textContent: 'Live matchmaking is not connected yet. The Cloudflare game server needs to be deployed.' }));
    status('The lobby page is ready. I need Cloudflare access to deploy and connect the live game server.'); return;
  }
  try {
    const response = await fetch(`${(await import('./lib/online-config.js')).PLAY_SERVER_URL}/health`, { cache: 'no-store' });
    if (!response.ok) throw new Error('Matchmaking server is unavailable.');
    serverReady = true; setLobbyEnabled(true); serverStatus('Game server online · matchmaking ready', 'ready'); await refreshRooms();
  } catch (error) { setLobbyEnabled(false); serverStatus('Could not reach the live game server.', 'offline'); status(error.message, 'error'); }
}

$('#online-create-private').onclick = event => makeRoom(false, event);
$('#online-create-public').onclick = event => makeRoom(true, event);
$('#online-refresh-public').onclick = refreshRooms;
$('#online-copy-invite').onclick = async () => { try { await navigator.clipboard.writeText($('#online-invite-link').value); status('Invite link copied. Send it to your opponent.'); } catch { $('#online-invite-link').select(); status('Select and copy the invite link.'); } };
initialize();

