const ACCOUNT_KEY = 'ghostmate-linked-account';
const OAUTH_KEY = 'ghostmate-lichess-oauth';
const CLIENT_ID = 'https://ghost-mate.github.io';

const base64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
const randomToken = size => { const bytes = crypto.getRandomValues(new Uint8Array(size)); return base64url(bytes); };
const redirectUri = () => `${location.origin}${location.pathname}`;

export function getLinkedAccount() {
  try {
    const account = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || 'null');
    return account && ['lichess', 'chesscom'].includes(account.site) && account.username ? account : null;
  } catch { return null; }
}

export function saveLinkedAccount(account) {
  const clean = { site: account.site, username: account.username, verifiedAt: Date.now() };
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(clean));
  return clean;
}

export function unlinkAccount() { localStorage.removeItem(ACCOUNT_KEY); }

export async function beginLichessLogin() {
  const verifier = randomToken(64), state = randomToken(24);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = base64url(new Uint8Array(digest));
  sessionStorage.setItem(OAUTH_KEY, JSON.stringify({ verifier, state }));
  const authorize = new URL('https://lichess.org/oauth');
  authorize.searchParams.set('response_type', 'code');
  authorize.searchParams.set('client_id', CLIENT_ID);
  authorize.searchParams.set('redirect_uri', redirectUri());
  authorize.searchParams.set('code_challenge_method', 'S256');
  authorize.searchParams.set('code_challenge', challenge);
  authorize.searchParams.set('state', state);
  location.assign(authorize.href);
}

export async function completeLichessLogin() {
  const params = new URLSearchParams(location.search);
  const code = params.get('code'), error = params.get('error');
  if (!code && !error) return null;
  const stored = JSON.parse(sessionStorage.getItem(OAUTH_KEY) || 'null');
  sessionStorage.removeItem(OAUTH_KEY);
  history.replaceState(null, '', `${location.origin}${location.pathname}${location.hash}`);
  if (error) throw new Error('Lichess sign-in was cancelled or declined.');
  if (!stored?.verifier || !stored?.state || params.get('state') !== stored.state) throw new Error('Lichess sign-in could not be verified. Please try again.');

  const form = new URLSearchParams({ grant_type: 'authorization_code', code, code_verifier: stored.verifier, redirect_uri: redirectUri(), client_id: CLIENT_ID });
  const response = await fetch('https://lichess.org/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form });
  if (!response.ok) throw new Error(`Lichess sign-in failed (${response.status}). Please try again.`);
  const tokenData = await response.json(), token = tokenData.access_token;
  if (!token) throw new Error('Lichess did not return an access token.');
  let account;
  try {
    const profile = await fetch('https://lichess.org/api/account', { headers: { Authorization: `Bearer ${token}` } });
    if (!profile.ok) throw new Error('Lichess could not confirm the signed-in account.');
    const data = await profile.json();
    if (!data.username) throw new Error('Lichess returned no account name.');
    account = saveLinkedAccount({ site: 'lichess', username: data.username });
  } finally {
    // GhostMate only needs the confirmed username. Revoke the temporary token instead of storing it.
    const revoked = await fetch('https://lichess.org/api/token', { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
    if (!revoked?.ok && revoked?.status !== 204) throw new Error('Account confirmed, but Lichess could not revoke the temporary token. Revoke it in Lichess account settings before signing in again.');
  }
  return account;
}

export async function verifyChessComLocation(username, code) {
  const user = String(username || '').trim().toLowerCase();
  if (!/^[a-z0-9_-]{2,30}$/.test(user)) throw new Error('Enter a valid Chess.com username.');
  const url = `https://api.chess.com/pub/player/${encodeURIComponent(user)}?ghostmate_check=${Date.now()}`;
  const response = await fetch(url, { cache: 'no-store', headers: { Accept: 'application/json' } });
  if (response.status === 404) throw new Error('Chess.com username not found.');
  if (!response.ok) throw new Error(`Chess.com profile check failed (${response.status}).`);
  const profile = await response.json(), locationText = String(profile.location || '');
  if (!locationText.toLowerCase().includes(String(code).toLowerCase())) return { verified: false, location: locationText };
  return { verified: true, account: saveLinkedAccount({ site: 'chesscom', username: profile.username || user }) };
}

export async function getPublicAccountProfile(account) {
  const username = String(account?.username || '').trim();
  if (!username || !['lichess', 'chesscom'].includes(account.site)) throw new Error('No linked account was found.');
  if (account.site === 'lichess') {
    const response = await fetch(`https://lichess.org/api/user/${encodeURIComponent(username)}`, { headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!response.ok) throw new Error(`Lichess profile data is unavailable (${response.status}).`);
    const data = await response.json(), perfs = data.perfs || {}, count = data.count || {};
    const ratings = ['rapid', 'blitz', 'bullet', 'classical', 'puzzle'].filter(key => perfs[key]?.games).map(key => ({ label: key[0].toUpperCase() + key.slice(1), value: perfs[key].rating, games: perfs[key].games }));
    return { site: 'lichess', username: data.username || username, name: [data.profile?.firstName, data.profile?.lastName].filter(Boolean).join(' ') || data.username || username, avatar: '', url: `https://lichess.org/@/${encodeURIComponent(data.username || username)}`, location: data.profile?.location || '', bio: data.profile?.bio || '', joined: data.createdAt, seen: data.seenAt, ratings, games: count.all || 0, wins: count.win || 0, draws: count.draw || 0, losses: count.loss || 0, followers: data.followers, statsAvailable: true };
  }
  const base = `https://api.chess.com/pub/player/${encodeURIComponent(username)}`;
  const [profileResponse, statsResponse] = await Promise.all([
    fetch(`${base}?ghostmate_profile=${Date.now()}`, { headers: { Accept: 'application/json' }, cache: 'no-store' }),
    fetch(`${base}/stats?ghostmate_stats=${Date.now()}`, { headers: { Accept: 'application/json' }, cache: 'no-store' }).catch(() => null)
  ]);
  if (!profileResponse.ok) throw new Error(`Chess.com profile data is unavailable (${profileResponse.status}).`);
  const data = await profileResponse.json(), stats = statsResponse?.ok ? await statsResponse.json().catch(() => ({})) : {};
  const records = ['chess_rapid', 'chess_blitz', 'chess_bullet', 'chess_daily'].map(key => stats[key]?.record).filter(Boolean);
  const ratings = ['chess_rapid', 'chess_blitz', 'chess_bullet', 'chess_daily'].filter(key => stats[key]?.last?.rating).map(key => ({ label: ({ chess_rapid: 'Rapid', chess_blitz: 'Blitz', chess_bullet: 'Bullet', chess_daily: 'Daily' })[key], value: stats[key].last.rating, games: stats[key].record ? stats[key].record.win + stats[key].record.loss + stats[key].record.draw : 0 }));
  const wins = records.reduce((n, r) => n + (r.win || 0), 0), losses = records.reduce((n, r) => n + (r.loss || 0), 0), draws = records.reduce((n, r) => n + (r.draw || 0), 0);
  return { site: 'chesscom', username: data.username || username, name: data.name || data.username || username, avatar: data.avatar || '', url: data.url || `https://www.chess.com/member/${encodeURIComponent(username)}`, location: data.location || '', joined: data.joined ? data.joined * 1000 : null, seen: data.last_online ? data.last_online * 1000 : null, ratings, games: wins + losses + draws, wins, draws, losses, followers: data.followers, statsAvailable: !!statsResponse?.ok };
}

