// Minimal legal move generator. Squares 0..63, 0 = a8. Pieces "PNBRQK" white, lowercase black.
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
export const sqName = i => 'abcdefgh'[i % 8] + (8 - (i >> 3));
export const sqIndex = s => (8 - +s[1]) * 8 + s.charCodeAt(0) - 97;
export const colorOf = p => p ? (p === p.toUpperCase() ? 'w' : 'b') : null;
const other = c => c === 'w' ? 'b' : 'w';
const N = [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
const D = [[1,1],[1,-1],[-1,1],[-1,-1]], O = [[1,0],[-1,0],[0,1],[0,-1]], A = [...D, ...O];
const off = (i, dx, dy) => { const x = i % 8 + dx, y = (i >> 3) + dy; return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : y * 8 + x; };

export class Chess {
  constructor(fen = START) {
    const [b, t, c, ep, half, full] = fen.split(' ');
    this.board = [];
    for (const ch of b.replace(/\//g, '')) if (+ch) for (let i = 0; i < +ch; i++) this.board.push(''); else this.board.push(ch);
    this.turn = t; this.castle = c === '-' ? '' : c; this.ep = ep && ep !== '-' ? sqIndex(ep) : -1;
    this.half = +half || 0; this.full = +full || 1;
  }
  fen() {
    let rows = [];
    for (let y = 0; y < 8; y++) rows.push(this.board.slice(y * 8, y * 8 + 8).map(p => p || '1').join('').replace(/1+/g, m => m.length));
    return `${rows.join('/')} ${this.turn} ${this.castle || '-'} ${this.ep < 0 ? '-' : sqName(this.ep)} ${this.half} ${this.full}`;
  }
  key() { return this.fen().split(' ').slice(0, 3).join(' '); }
  attacked(sq, by) {
    const is = (i, types) => i >= 0 && colorOf(this.board[i]) === by && types.includes(this.board[i].toLowerCase());
    const dy = by === 'w' ? 1 : -1;
    if (is(off(sq, 1, dy), 'p') || is(off(sq, -1, dy), 'p')) return true;
    if (N.some(([x, y]) => is(off(sq, x, y), 'n')) || A.some(([x, y]) => is(off(sq, x, y), 'k'))) return true;
    for (const [dirs, types] of [[D, 'bq'], [O, 'rq']]) for (const [x, y] of dirs) {
      let i = off(sq, x, y);
      while (i >= 0 && !this.board[i]) i = off(i, x, y);
      if (is(i, types)) return true;
    }
    return false;
  }
  kingSq(c) { return this.board.indexOf(c === 'w' ? 'K' : 'k'); }
  inCheck(c = this.turn) { return this.attacked(this.kingSq(c), other(c)); }
  pseudo() {
    const out = [], us = this.turn;
    const add = (from, to, extra = {}) => out.push({ from, to, piece: this.board[from], captured: this.board[to] || '', ...extra });
    this.board.forEach((p, i) => {
      if (colorOf(p) !== us) return;
      const t = p.toLowerCase();
      if (t === 'p') {
        const dy = us === 'w' ? -1 : 1, start = us === 'w' ? 6 : 1, last = us === 'w' ? 0 : 7;
        const push = (to, extra) => (to >> 3) === last ? [...'qrbn'].forEach(promo => add(i, to, { ...extra, promo })) : add(i, to, extra);
        const one = off(i, 0, dy);
        if (one >= 0 && !this.board[one]) {
          push(one);
          if ((i >> 3) === start && !this.board[off(i, 0, 2 * dy)]) add(i, off(i, 0, 2 * dy), { double: true });
        }
        for (const x of [-1, 1]) {
          const to = off(i, x, dy);
          if (to < 0) continue;
          if (colorOf(this.board[to]) === other(us)) push(to);
          else if (to === this.ep) add(i, to, { enpassant: true, captured: us === 'w' ? 'p' : 'P' });
        }
        return;
      }
      const dirs = { n: N, k: A, b: D, r: O, q: A }[t], slide = 'brq'.includes(t);
      for (const [x, y] of dirs) {
        let to = off(i, x, y);
        while (to >= 0) {
          if (colorOf(this.board[to]) === us) break;
          add(i, to);
          if (!slide || this.board[to]) break;
          to = off(to, x, y);
        }
      }
      if (t === 'k') {
        const home = us === 'w' ? 60 : 4, them = other(us), rook = us === 'w' ? 'R' : 'r';
        if (i !== home || this.attacked(home, them)) return;
        const [K, Q] = us === 'w' ? ['K', 'Q'] : ['k', 'q'];
        if (this.castle.includes(K) && this.board[home + 3] === rook && !this.board[home + 1] && !this.board[home + 2] && !this.attacked(home + 1, them)) add(i, home + 2, { castle: 'K' });
        if (this.castle.includes(Q) && this.board[home - 4] === rook && !this.board[home - 1] && !this.board[home - 2] && !this.board[home - 3] && !this.attacked(home - 1, them)) add(i, home - 2, { castle: 'Q' });
      }
    });
    return out;
  }
  play(m) {
    const n = Object.create(Chess.prototype), b = this.board.slice();
    b[m.to] = m.promo ? (this.turn === 'w' ? m.promo.toUpperCase() : m.promo) : b[m.from];
    b[m.from] = '';
    if (m.enpassant) b[m.to + (this.turn === 'w' ? 8 : -8)] = '';
    if (m.castle) {
      const [rf, rt] = m.castle === 'K' ? [m.from + 3, m.from + 1] : [m.from - 4, m.from - 1];
      b[rt] = b[rf]; b[rf] = '';
    }
    let c = this.castle;
    for (const [sq, flags] of [[60, 'KQ'], [4, 'kq'], [63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']])
      if (m.from === sq || m.to === sq) for (const f of flags) c = c.replace(f, '');
    n.board = b; n.castle = c; n.turn = other(this.turn);
    n.ep = m.double ? (m.from + m.to) / 2 : -1;
    n.half = m.captured || m.piece.toLowerCase() === 'p' ? 0 : this.half + 1;
    n.full = this.full + (this.turn === 'b' ? 1 : 0);
    return n;
  }
  moves() { return this.pseudo().filter(m => !this.play(m).inCheck(this.turn)); }
  uci(m) { return sqName(m.from) + sqName(m.to) + (m.promo || ''); }
  fromUci(u) { return this.moves().find(m => this.uci(m) === u); }
  san(m, legal = this.moves()) {
    let s;
    if (m.castle) s = m.castle === 'K' ? 'O-O' : 'O-O-O';
    else {
      const t = m.piece.toUpperCase(), to = sqName(m.to);
      if (t === 'P') s = (m.captured ? sqName(m.from)[0] + 'x' : '') + to + (m.promo ? '=' + m.promo.toUpperCase() : '');
      else {
        const amb = legal.filter(o => o.piece === m.piece && o.to === m.to && o.from !== m.from);
        let d = '';
        if (amb.length) d = !amb.some(o => o.from % 8 === m.from % 8) ? sqName(m.from)[0]
          : !amb.some(o => (o.from >> 3) === (m.from >> 3)) ? sqName(m.from)[1] : sqName(m.from);
        s = t + d + (m.captured ? 'x' : '') + to;
      }
    }
    const next = this.play(m);
    if (next.inCheck()) s += next.moves().length ? '+' : '#';
    return s;
  }
  fromSan(san) {
    const norm = s => s.replace(/[+#!?=]/g, '').replace(/0/g, 'O');
    const legal = this.moves(), want = norm(san);
    return legal.find(m => norm(this.san(m, legal)) === want) || legal.find(m => this.uci(m) === san);
  }
}

// Static exchange: material the side to move can win by capturing on sq.
export function see(pos, sq, depth = 0) {
  const caps = pos.moves().filter(m => m.to === sq && m.captured)
    .sort((a, b) => VALUE[a.piece.toLowerCase()] - VALUE[b.piece.toLowerCase()]);
  if (!caps.length || depth > 10) return 0;
  return Math.max(0, VALUE[caps[0].captured.toLowerCase()] - see(pos.play(caps[0]), sq, depth + 1));
}
