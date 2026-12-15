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

