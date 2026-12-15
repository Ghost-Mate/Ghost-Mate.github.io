// Builds a "ghost" from a player's public games: what they play in each position and how they score.
import { Chess, sqIndex } from './lib/chess.js';
import { archives, month } from './lib/api.js';

const memo = new Map();
export function readSan(pos, token) {
  const id = pos.key() + token;
  if (memo.has(id)) return memo.get(id);
  const s = token.replace(/[+#!?]/g, '').replace(/0/g, 'O'), legal = pos.moves();
  let m;
  if (s.startsWith('O-O')) m = legal.find(x => x.castle === (s === 'O-O' ? 'K' : 'Q'));
  else {
    const p = s.match(/^([KQRBN])?([a-h])?([1-8])?x?([a-h][1-8])(?:=?([QRBN]))?$/);
    if (p) m = legal.find(x => x.to === sqIndex(p[4]) && x.piece.toUpperCase() === (p[1] || 'P') &&
      (!p[2] || x.from % 8 === p[2].charCodeAt(0) - 97) && (!p[3] || 8 - (x.from >> 3) === +p[3]) && (x.promo || '') === (p[5] || '').toLowerCase());
  }
  memo.set(id, m);
  return m;
}

async function fromChessCom(user, max, say, againstUser = null) {
  const out = [];
  for (const url of (await archives(user)).slice(0, 18)) {
    say(`Reading ${url.slice(-7)}… ${out.length} games`);
    for (const g of await month(url)) {
      if (g.rules !== 'chess' || g.pgn.includes('[SetUp')) continue;
      const white = g.white.username.toLowerCase() === user.toLowerCase(), me = white ? g.white : g.black, opp = white ? g.black : g.white;
      if (againstUser && opp.username.toLowerCase() !== againstUser.toLowerCase()) continue;
      const sans = g.pgn.replace(/\[[^\]]*\]\s*\n/g, '').replace(/\{[^}]*\}/g, ' ').replace(/\d+\.+/g, ' ').split(/\s+/)
        .filter(t => t && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t));
      out.push({ white, name: me.username, rating: me.rating, score: me.result === 'win' ? 1 : opp.result === 'win' ? 0 : .5, sans });
      if (out.length >= max) return out;
    }
  }
  return out;
}

async function fromLichess(user, max, say, againstUser = null) {
  say('Asking Lichess…');
  const res = await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=${max}&moves=true&perfType=bullet,blitz,rapid,classical,correspondence`,
    { headers: { Accept: 'application/x-ndjson' } });
  if (res.status === 404) throw new Error('No such Lichess user.');
  if (res.status === 429) throw new Error('Lichess is busy. Wait one minute and try again.');
  if (!res.ok) throw new Error('Lichess error ' + res.status);
  return (await res.text()).trim().split('\n').filter(Boolean).map(JSON.parse)
    .filter(g => g.variant === 'standard' && g.moves && !g.initialFen).filter(g => {
      if (!againstUser) return true;
      const a = g.players.white.user?.name?.toLowerCase(), b = g.players.black.user?.name?.toLowerCase();
      return (a === user.toLowerCase() ? b : a) === againstUser.toLowerCase();
    }).map(g => {
      const white = g.players.white.user?.name.toLowerCase() === user.toLowerCase(), color = white ? 'white' : 'black', me = g.players[color];
      return { white, name: me.user?.name || user, rating: me.rating, score: !g.winner ? .5 : g.winner === color ? 1 : 0, sans: g.moves.split(' ') };
    });
}

export async function buildGhost(site, user, say, max = 300, againstUser = null) {
  const games = await (site === 'lichess' ? fromLichess : fromChessCom)(user, max, say, againstUser);
  if (!games.length) throw new Error(againstUser ? `No public standard games found between ${user} and ${againstUser}.` : 'No standard games found for this player.');
  const book = {}, tally = { w: [0, 0], b: [0, 0] };
  let n = 0;
  for (const g of games) {
    if (n++ % 20 === 0) { say(`Learning their habits… ${n}/${games.length}`); await new Promise(r => setTimeout(r)); }
    const t = tally[g.white ? 'w' : 'b']; t[0] += g.score; t[1]++;
    let pos = new Chess();
    for (let i = 0; i < Math.min(30, g.sans.length); i++) {
      const m = readSan(pos, g.sans[i]);
      if (!m) break;
      if ((pos.turn === 'w') === g.white) {
        const e = book[pos.key()] ||= { n: 0, s: 0, m: {} }, u = pos.uci(m);
        e.n++; e.s += g.score; e.m[u] = (e.m[u] || 0) + 1;
      }
      pos = pos.play(m);
    }
  }
  memo.clear();
  const recent = games.filter(g => g.rating).slice(0, 30);
  let avatar = '';
  try {
    const profileUrl = site === 'chesscom'
      ? `https://api.chess.com/pub/player/${encodeURIComponent(user.trim().toLowerCase())}`
      : `https://lichess.org/api/user/${encodeURIComponent(user.trim())}`;
    const response = await fetch(profileUrl, { signal: AbortSignal.timeout(8000) });
    if (response.ok) {
      const profile = await response.json();
      const candidate = site === 'chesscom' ? profile.avatar : profile.profile?.picture;
      if (typeof candidate === 'string' && /^https:\/\//i.test(candidate)) avatar = candidate;
    }
  } catch { /* A profile picture is optional; the initials avatar is the fallback. */ }
  return { id: `${site}:${user.toLowerCase()}${againstUser ? `:vs:${againstUser.toLowerCase()}` : ''}`, site, user, name: games[0].name, avatar, games: games.length, book, tally,
    rating: Math.round(recent.reduce((s, g) => s + g.rating, 0) / recent.length) || 1200, record: { w: 0, l: 0, d: 0 } };
}

export function bookMove(ghost, pos, random = Math.random) {
  const e = ghost.book[pos.key()];
  if (!e) return null;
  let r = random() * e.n;
  for (const [u, c] of Object.entries(e.m)) if ((r -= c) < 0) return pos.fromUci(u);
  return null;
}

// Outside the book: a weaker ghost thinks less and picks worse lines more often.
export const ghostDepth = rating => Math.max(1, Math.min(14, Math.round((rating - 400) / 160)));
export function pickLine(lines, rating, turn, random = Math.random) {
  const sign = turn === 'w' ? 1 : -1, temp = Math.max(12, Math.min(220, (2300 - rating) / 8));
  const cp = l => sign * (l.score.mate === undefined ? l.score.cp : Math.sign(l.score.mate) * 3000);
  const best = Math.max(...lines.map(cp)), w = lines.map(l => Math.exp((cp(l) - best) / temp));
  let r = random() * w.reduce((a, b) => a + b, 0);
  return lines[w.findIndex(x => (r -= x) < 0)] || lines[0];
}

// Positions the friend has struggled in, reachable with one move of yours.
export function weakSpots(ghost, pos) {
  return pos.moves().map(m => ({ m, e: ghost.book[pos.play(m).key()] }))
    .filter(x => x.e && x.e.n >= 3 && x.e.s / x.e.n < .45)
    .sort((a, b) => a.e.s / a.e.n - b.e.s / b.e.n || b.e.n - a.e.n).slice(0, 3);
}

