const $ = selector => document.querySelector(selector);
const PLAY_SERVER_URL = 'https://ghostmate-matchmaking.m-sp030436910.workers.dev';
const onlineConfigured = () => /^https:\/\/[a-z0-9.-]+\.workers\.dev$/i.test(PLAY_SERVER_URL);
const home = new URL('./index.html', location.href);
let serverReady = false;

function getLinkedAccount() {
  try {
    const account = JSON.parse(localStorage.getItem('ghostmate-linked-account') || 'null');
    return account && ['lichess', 'chesscom'].includes(account.site) && account.username ? account : null;
  } catch { return null; }
}
async function apiRequest(path, options = {}) {
  let response;
  try { response = await fetch(`${PLAY_SERVER_URL}${path}`, { ...options, headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers } }); }
  catch { throw new Error('Could not reach the live game server. Check your connection and try again.'); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `The game server returned ${response.status}.`);
  return data;
}
async function createOnlineRoom(hostName, isPublic) {
  const data = await apiRequest('/api/rooms', { method: 'POST', body: JSON.stringify({ hostName: String(hostName || 'Guest').slice(0, 24), isPublic: !!isPublic }) });
  return { roomId: data.id, isPublic: !!isPublic, hostName: String(hostName || 'Guest').slice(0, 24) };
}
async function listPublicRooms() { return (await apiRequest('/api/rooms')).rooms || []; }

function localLimit(key, gap = 5000) {
  const storeKey = `ghostmate-online-limit-${key}`, now = Date.now();
  try { const last = Number(localStorage.getItem(storeKey) || 0); if (now - last < gap) return Math.ceil((gap - now + last) / 1000); localStorage.setItem(storeKey, String(now)); }
  catch { }
  return 0;
}
function busy(button, value, label) { button.disabled = value; button.setAttribute('aria-busy', String(value)); button.classList.toggle('is-loading', value); if (value) { button.dataset.label ||= button.textContent; button.textContent = label; } else if (button.dataset.label) { button.textContent = button.dataset.label; delete button.dataset.label; } }
function status(message, type = '') { const el = $('#online-status'); el.textContent = message; el.className = `online-feedback ${type}`.trim(); }
function serverStatus(message, state) { const el = $('#online-server-status'); if (!el) return; el.textContent = message; el.className = `online-server-status ${state}`.trim(); }
function setLobbyEnabled(enabled) { $('#online-create-private').disabled = $('#online-create-public').disabled = $('#online-refresh-public').disabled = !enabled; const joinId = new URLSearchParams(location.search).get('join'); if (joinId && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(joinId)) $('#online-join-confirm').disabled = !enabled; }
function name(field = '#online-display-name') { return ($(field)?.value.trim().replace(/[<>\u0000-\u001f]/g, '').slice(0, 24) || 'Guest'); }
function saveName(value) { try { sessionStorage.setItem('ghostmate-online-name', value); sessionStorage.setItem('ghostmate-online-name-custom', '1'); } catch {} }
const chessNames = ['Pawnstar','Knight Owl','Bishop Zoomies','Rook & Roll','The Checkmate Ghost','En Passant Pants','Queen Gambit','Castle Crashers','Blunder Buddy','Forklift Operator','The Cozy King','Lil Check'];
function defaultName() {
  const account = getLinkedAccount();
  try {
    if (account?.username && sessionStorage.getItem('ghostmate-online-name-custom') !== '1') {
      const linkedName = String(account.username).replace(/[<>\u0000-\u001f]/g, '').slice(0, 24);
      sessionStorage.setItem('ghostmate-online-name', linkedName);
      return linkedName;
    }
    let value = sessionStorage.getItem('ghostmate-online-name');
    if (!value) { value = account?.username ? String(account.username).replace(/[<>\u0000-\u001f]/g, '').slice(0, 24) : chessNames[Math.random() * chessNames.length | 0] + ' ' + (10 + Math.random() * 90 | 0); sessionStorage.setItem('ghostmate-online-name', value); }
    return value;
  } catch { return chessNames[Math.random() * chessNames.length | 0]; }
}
function setupNames() {
  const initial = defaultName();
  const isJoin = new URLSearchParams(location.search).has('join');
  for (const selector of ['#online-display-name', '#online-join-display-name']) {
    const input = $(selector); if (!input) continue;
    input.value = initial;
    if (selector === '#online-join-display-name' && !isJoin) continue;
    input.addEventListener('input', () => { if (selector === '#online-display-name') { const join = $('#online-join-display-name'); if (join && !join.dataset.edited) join.value = input.value; } });
    input.addEventListener('input', () => { input.dataset.edited = 'true'; });
  }
}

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
      join.onclick = () => { const seconds = localLimit('room-join'); if (seconds) { status(`Please wait ${seconds} seconds before joining another room.`, 'error'); return; } saveName(name()); join.disabled = true; join.textContent = 'Opening…'; location.assign(`${home.href}?room=${encodeURIComponent(room.id)}`); };
      card.append(info, join); box.append(card);
    }
  } catch (error) { status(error.message, 'error'); }
  finally { busy(button, false, '↻'); }
}

async function checkServer() {
  const retry = $('#online-retry');
  if (retry) { retry.hidden = true; retry.disabled = true; retry.textContent = 'Checking…'; }
  const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`${PLAY_SERVER_URL}/health`, { cache: 'no-store', signal: controller.signal });
    if (!response.ok) throw new Error(`Matchmaking server returned ${response.status}.`);
    serverReady = true; setLobbyEnabled(true); serverStatus('Game server online · matchmaking ready', 'ready');
    await refreshRooms();
  } catch (error) {
    serverReady = false; setLobbyEnabled(false); serverStatus(error.name === 'AbortError' ? 'Matchmaking timed out. Try reconnecting.' : 'Could not reach matchmaking. Check your connection and retry.', 'offline');
    status(error.name === 'AbortError' ? 'The game server did not respond in time.' : error.message, 'error'); if (retry) retry.hidden = false;
  } finally { clearTimeout(timeout); if (retry) { retry.disabled = false; retry.textContent = 'Retry connection'; } }
}

async function makeRoom(isPublic, event) {
  const button = event.currentTarget, seconds = localLimit('room-create', 8000);
  if (seconds) { status(`Please wait ${seconds} seconds before creating another room.`, 'error'); return; }
  busy(button, true, isPublic ? 'Opening public game…' : 'Creating invite game…'); status('Preparing your room…');
  try {
    const playerName = name();
    saveName(playerName);
    const room = await createOnlineRoom(playerName, isPublic);
    const invite = new URL('./online.html', location.href); invite.searchParams.set('join', room.roomId);
    const board = new URL('./index.html', location.href); board.searchParams.set('host', room.roomId);
    if (isPublic) {
      status('Open lobby created. Joining your board now so you can wait for a player.');
      location.assign(board.href);
      return;
    }
    $('#online-invite-link').value = invite.href; $('#online-open-board').href = board.href;
    $('#online-created').hidden = false;
    $('#online-created-label').textContent = isPublic ? 'PUBLIC GAME INVITE' : 'PRIVATE INVITE LINK';
    status(isPublic ? 'Public room created. Open your board, then wait for a player to join.' : 'Invite room created. Share the link, then open your board.', '');
  } catch (error) { status(error.message, 'error'); }
  finally { busy(button, false, isPublic ? 'Open a public game' : '↗ Create invite game'); }
}

async function initialize() {
  setupNames();
  const joinId = new URLSearchParams(location.search).get('join');
  if (joinId) {
    $('#online-join-card').hidden = false; $('#online-lobby').hidden = true;
    const valid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(joinId);
    if (!valid) { $('#online-join-status').textContent = 'This invite link is invalid.'; $('#online-join-confirm').disabled = true; }
    else {
      $('#online-join-status').textContent = 'You’ve been invited to a friendly match. Pick a name and join when you’re ready.';
      $('#online-join-confirm').disabled = false;
      $('#online-join-confirm').onclick = () => { const seconds = localLimit('room-join'); if (seconds) { status(`Please wait ${seconds} seconds before joining.`, 'error'); return; } saveName(name('#online-join-display-name')); const board = new URL(home.href); board.searchParams.set('room', joinId); location.assign(board.href); };
    }
  }
  if (!onlineConfigured()) {
    serverStatus('Matchmaking server setup is required before live games can start.', 'offline');
    setLobbyEnabled(false);
    $('#online-public-rooms').replaceChildren(Object.assign(document.createElement('div'), { className: 'online-list-empty', textContent: 'Live matchmaking is not connected yet. The Cloudflare game server needs to be deployed.' }));
    status('Live games are temporarily unavailable because the matchmaking server is not configured.'); return;
  }
  await checkServer();
}

$('#online-create-private').onclick = event => makeRoom(false, event);
$('#online-create-public').onclick = event => makeRoom(true, event);
$('#online-refresh-public').onclick = refreshRooms;
if ($('#online-retry')) $('#online-retry').onclick = checkServer;
$('#online-copy-invite').onclick = async () => { try { await navigator.clipboard.writeText($('#online-invite-link').value); status('Invite link copied. Send it to your opponent.'); } catch { $('#online-invite-link').select(); status('Select and copy the invite link.'); } };
initialize().catch(error => {
  serverReady = false;
  setLobbyEnabled(false);
  serverStatus('Matchmaking could not start. Reload this page to retry.', 'offline');
  status(error?.message || 'The online lobby failed to start.', 'error');
  const retry = $('#online-retry'); if (retry) retry.hidden = false;
});

