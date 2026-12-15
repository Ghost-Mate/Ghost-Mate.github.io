// Official Chess.com Published Data API only. Requests are serial; 429 is retried with backoff.
import { cache } from './cache.js';
let chain = Promise.resolve();
let lastRequestAt = 0;
const inFlight = new Map();
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function request(url) {
  for (let attempt = 0; ; attempt++) {
    let res;
    try { const wait=Math.max(0,350-(Date.now()-lastRequestAt));if(wait)await sleep(wait);lastRequestAt=Date.now();res = await fetch(url, { signal: AbortSignal.timeout(20000) }); }
    catch { if (attempt < 2) { await sleep(1000); continue; } throw new Error('Could not reach the Chess.com API. Check your connection.'); }
    if (res.ok) return res.json();
    if (res.status === 404) throw new Error('Not found on Chess.com (check the username).');
    if ((res.status === 429 || res.status >= 500) && attempt < 3) { await sleep((+res.headers.get('retry-after') || 2 ** attempt * 2) * 1000); continue; }
    throw new Error(res.status === 429 ? 'Chess.com rate limit reached. Try again in a minute.' : `Chess.com API error ${res.status}.`);
  }
}
const get = url => {
  if(inFlight.has(url))return inFlight.get(url);
  const task=chain.catch(() => {}).then(() => request(url));
  chain=task.then(()=>{},()=>{});inFlight.set(url,task);task.then(()=>inFlight.delete(url),()=>inFlight.delete(url));
  return task;
};
const user = u => `https://api.chess.com/pub/player/${encodeURIComponent(u.trim().toLowerCase())}`;

export const archives = async u => (await get(user(u) + '/games/archives')).archives.reverse();

export async function month(url) {
  const current = url.endsWith(new Date().toISOString().slice(0, 7).replace('-', '/'));
  if (!current) { const c = await cache.get(url); if (c) return c; }
  const games = (await get(url)).games.filter(g => g.pgn).reverse();
  if (!current) await cache.set(url, games);
  return games;
}

export function parseGameUrl(text) {
  const m = String(text).match(/chess\.com\/(?:[a-z]{2}\/)?(?:analysis\/)?game\/(?:(live|daily)\/)?(\d+)/);
  return m ? { type: m[1] || 'live', id: m[2] } : null;
}
export const sameGame = (g, ref) => new RegExp(`/game/${ref.type}/${ref.id}$`).test(g.url);

export async function findGame(ref, users, onStatus, maxMonths = 24) {
  let lastError;
  for (const u of users.slice(0, 2)) {
    try {
      for (const url of (await archives(u)).slice(0, maxMonths)) {
        onStatus?.(`Searching ${u}'s games ${url.slice(-7)}…`);
        const g = (await month(url)).find(g => sameGame(g, ref));
        if (g) return g;
      }
    } catch (e) { lastError = e; }
  }
  throw lastError || new Error('Game not found in the public archive (very new games can take a while to appear).');
}

