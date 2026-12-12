import { Chess, sqName, sqIndex, colorOf } from './lib/chess.js';
import { pieceSvg } from './lib/pieces.js';
import { Engine } from './lib/engine.js';
import { cache } from './lib/cache.js';
import { book as openings } from './lib/book.js';
import { buildGhost, bookMove, ghostDepth, pickLine, weakSpots } from './ghost.js';

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const any = a => a[Math.random() * a.length | 0];
let library = {}, ghost, hist, sans, me = 'w', selected = -1, over = '', best = null, round = 0, engine, queue = Promise.resolve(), muted = false, audio, spotArrow = null, lastPlayerMove = '';
const pos = () => hist.at(-1).pos;

function beep(...notes) {
  if (muted) return;
  audio ||= new AudioContext();
  notes.forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .09;
    o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.15, t); g.gain.exponentialRampToValueAtTime(.001, t + .12);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .12);
  });
}
function confetti() {
  if (calm) return;
  for (let i = 0; i < 90; i++) {
    const c = el('i', { className: 'confetti', style: `left:${Math.random() * 100}vw;background:hsl(${Math.random() * 360} 90% 65%)` });
    document.body.append(c);
    c.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `${Math.random() * 200 - 100}px 105vh`, rotate: `${Math.random() * 900}deg` }], 1400 + Math.random() * 1400).onfinish = () => c.remove();
  }
}
const say = t => { const b = $('#bubble'); if (!b) return; b.textContent = t; if (!calm) b.animate([{ opacity: .65, translate: '0 3px' }, { opacity: 1, translate: '0 0' }], 180); };
const pieceName = p => ({ p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' })[p.toLowerCase()] || 'piece';
function playerMoveComment(m, before, after, san) {
  if (san.endsWith('#')) return say(any(['Checkmate? I need a minute…', 'Wait, that’s mate? You’ve been practicing.', 'Okay, that was actually impressive.']));
  if (after.inCheck()) return say(any(['Check! All right, let me think.', 'My king is not enjoying this.', 'You found a check. I’m listening.']));
  if (m.captured) return say(any([`Hey! My ${pieceName(m.captured)}!`, `You took my ${pieceName(m.captured)}? Rude.`, `I was rather attached to that ${pieceName(m.captured)}.`]));
  if (m.promo) return say('A pawn promotion? That escalated quickly.');
  if (Math.random() < .28) say(any([`${san}… bold choice.`, `I know that move. ${san}, right?`, `Interesting. I’m not worried. Probably.`, `You’re making me work for this one.`]));
}

// ---------- library ----------
const save = () => cache.set('ghosts', library);
const pct = ([s, n]) => n ? Math.round(s / n * 100) + '%' : '–';
function showLibrary() {
  round++; $('#home').hidden = false; $('#play').hidden = true;
  const cards = Object.values(library).map(g => {
    const first = Object.entries(g.book[new Chess().key()]?.m || {}).sort((a, b) => b[1] - a[1])[0];
    const fav = first ? new Chess().san(new Chess().fromUci(first[0])) : '–';
    return el('div', { className: 'card' }, el('div', { className: 'big', textContent: '👻' }), el('b', { textContent: `${g.name} · ${g.rating}` }),
      el('p', { textContent: `${g.site === 'lichess' ? 'Lichess' : 'Chess.com'} · learned from ${g.games} games` }),
      el('p', { textContent: `Scores ${pct(g.tally.w)} as White, ${pct(g.tally.b)} as Black · opens with ${fav}` }),
      el('p', { textContent: `You: ${g.record.w} wins · ${g.record.l} losses · ${g.record.d} draws` }),
      el('div', { className: 'row' }, el('button', { className: 'go', textContent: '⚔️ Play White', onclick: () => newGame(g, 'w') }), el('button', { textContent: 'Play Black', onclick: () => newGame(g, 'b') })),
      el('div', { className: 'row' }, el('button', { textContent: '🔄 Update', onclick: () => summon(g.site, g.user) }),
        el('button', { textContent: '🗑 Delete', onclick: () => { if (confirm(`Delete ${g.name}'s ghost?`)) { delete library[g.id]; save(); showLibrary(); } } })));
  });
  $('#library').replaceChildren(...(cards.length ? cards : [el('p', { textContent: 'Your collection is empty. Make your first GhostMate above!' })]));
}
async function summon(site, user) {
  const button = $('#form button'); button.disabled = true;
  try {
    const g = await buildGhost(site, user, t => { $('#status').textContent = t; });
    g.record = library[g.id]?.record || g.record;
    library[g.id] = g; await save(); $('#status').textContent = `${g.name}'s GhostMate is ready!`; beep(523, 659, 784); showLibrary();
  } catch (e) { $('#status').textContent = e.message; }
  button.disabled = false;
}

// ---------- engine: one worker, requests run one after another ----------
function think(p, depth, ms) {
  const run = async () => {
    if (!engine) { const e = new Engine(); try { await e.init(5); } catch (err) { e.quit(); throw err; } engine = e; }
    return engine.analyse(p.fen(), depth, null, ms);
  };
  return queue = queue.catch(() => {}).then(run);
}
const win = score => {
  const w = score.mate !== undefined ? (score.mate > 0 ? 100 : 0) : 100 / (1 + Math.exp(-.0037 * score.cp));
  return me === 'w' ? w : 100 - w;
};

// ---------- game ----------
function newGame(g, color) {
  ghost = g; me = color; hist = [{ pos: new Chess(), last: null }]; sans = []; over = ''; selected = -1; lastPlayerMove = '';
  $('#home').hidden = true; $('#play').hidden = false; $('#share').hidden = true; $('#gname').textContent = `${g.name}'s GhostMate (${g.rating})`;
  say(any([`Hey, it’s me. Let’s see if you know ${g.name} as well as you think.`, 'Ready for a rematch? I’ve been studying.', 'I remember how your games usually go. Surprise me.']));
  next();
}
function status() {
  const p = pos();
  if (!p.moves().length) return p.inCheck() ? (p.turn === me ? 'lost' : 'won') : 'draw';
  const rest = p.board.filter(x => x && x.toLowerCase() !== 'k');
  if (p.half >= 100 || !rest.length || (rest.length === 1 && 'bn'.includes(rest[0].toLowerCase())) || hist.filter(h => h.pos.key() === p.key()).length >= 3) return 'draw';
  return '';
}
function finish(result) {
  over = result; round++; $('#share').hidden = false;
  ghost.record[{ won: 'w', lost: 'l', draw: 'd' }[result]]++; save();
  say({ won: 'You got me this time. I’m absolutely telling your friend. 😅', lost: 'That felt familiar. Want to run it back? 😏', draw: 'A draw? Neither of us gets bragging rights. Rematch? 🤝' }[result]);
  $('#advice').textContent = { won: '🏆 You won!', lost: 'You lost. Press Take back to find the turning point.', draw: 'Draw.' }[result];
  if (result === 'won') { confetti(); beep(523, 659, 784, 1046); } else beep(330, 220);
  render();
}
async function next() {
  const id = ++round, p = pos();
  best = null; selected = -1; spotArrow = null;
  const end = status(); if (end) return finish(end);
  render();
  try {
    if (p.turn !== me) {
      await new Promise(r => setTimeout(r, 500 + Math.random() * 600));
      if (id !== round) return;
      let m = bookMove(ghost, p);
      if (!m) {
        const r = await think(p, ghostDepth(ghost.rating), 1500);
        if (id !== round || !r) return;
        m = p.fromUci(pickLine(r.lines, ghost.rating, p.turn).pv[0]);
      }
      if (p.inCheck()) say(any(['Had to get my king out of trouble. Nice try.', 'That check made me think. Here’s my answer.', 'You nearly had me there. Nearly.']));
      else if (m.captured) say(any([`I’ll take that ${pieceName(m.captured)}, thanks.`, `That ${pieceName(m.captured)} was looking lonely.`, `You left your ${pieceName(m.captured)} open. I noticed.`]));
      else if (lastPlayerMove && Math.random() < .34) say(any([`After ${lastPlayerMove}, I had to try something.`, `You played ${lastPlayerMove}. Here’s my reply.`, 'I saw what you were setting up.']));
      apply(m); return next();
    }
    if (!$('#coach').checked) return;
    const r = await think(p, 14, 1500);
    if (id !== round || !r) return;
    best = r.lines[0]; setMeter(best.score);
    if (!$('#advice').textContent) $('#advice').textContent = 'Your move. Ask me if you need help.';
  } catch (e) { $('#advice').textContent = e.message; }
}
function apply(m) {
  const p = pos();
  sans.push((p.turn === 'w' ? p.full + '. ' : '') + p.san(m));
  hist.push({ pos: p.play(m), last: m });
  beep(m.captured ? 150 : 240); if (pos().inCheck()) beep(440, 330);
}
async function userMove(m) {
  const before = pos(), was = best, san = before.san(m);
  lastPlayerMove = san;
  apply(m); $('#advice').textContent = ''; next();
  if (!$('#coach').checked || !was || over) return;
  const id = round, after = pos();
  try {
    const r = await think(after, 12, 1000);
    if (!r || hist.at(-1).pos !== after && hist.at(-2)?.pos !== after) return;
    const loss = win(was.score) - win(r.lines[0].score), top = before.fromUci(was.pv[0]), name = before.san(top);
    setMeter(r.lines[0].score);
    $('#advice').textContent = before.uci(m) === was.pv[0] || loss < 3 ? any(['🌟 Excellent move!', '✅ Perfect. Keep going!', '🔥 Strong!'])
      : loss < 10 ? `👍 Fine. ${name} was a bit better.` : loss < 20 ? `🤔 Careful! ${name} was much better. You can take it back.` : `😱 Blunder! ${name} was the move. Press Take back.`;
    if (loss >= 20 && id <= round) say(any([`That ${san}?? You just gave me ${name}.`, `I was hoping you’d miss ${name}. Thanks! 😏`, `Oof. ${name} was hanging there the whole time.`]));
    else if (loss <= -8 && id <= round) say(any([`Wait, ${san} is actually strong. I’m a little worried now.`, `Okay, ${san} caught me off guard.`, `That’s a good move. I may need a better plan.`]));
    else if (loss < 3 && id <= round && Math.random() < .25) say(any([`You found ${name}. Nicely spotted.`, `I was hoping you’d miss that.`, `Okay, you know your way around a board.`]));
  } catch (e) { $('#advice').textContent = e.message; }
}
function setMeter(score) { $('#meter i').style.width = win(score) + '%'; }

// ---------- rendering ----------
function render() {
  const p = pos(), last = hist.at(-1).last, targets = selected < 0 ? [] : p.moves().filter(m => m.from === selected).map(m => m.to);
  const cells = [];
  for (let k = 0; k < 64; k++) {
    const i = me === 'w' ? k : 63 - k, piece = p.board[i];
    const c = el('div', { className: 'sq' + ((i % 8 + (i >> 3)) % 2 ? '' : ' l'), onclick: () => click(i) });
    c.dataset.sq = sqName(i);
    if (last && (i === last.from || i === last.to)) c.classList.add('last');
    if (i === selected) c.classList.add('sel');
    if (targets.includes(i)) c.classList.add('dot');
    if (piece && piece.toLowerCase() === 'k' && colorOf(piece) === p.turn && p.inCheck()) c.classList.add('check');
    if (piece) c.append(el('span', { className: 'pc ' + colorOf(piece), innerHTML: pieceSvg(piece) }));
    cells.push(c);
  }
  $('#board').replaceChildren(...cells);
  $('#arrows').replaceChildren();
  if (spotArrow) arrow(spotArrow);
  $('#turn').textContent = `${me === 'w' ? 'WHITE' : 'BLACK'} · ${over ? 'GAME OVER' : p.turn === me ? 'YOUR TURN' : 'GHOST THINKING'}`;
  $('#moves').textContent = sans.join(' ');
  $('#hint').disabled = $('#show').disabled = !!over || p.turn !== me;
  renderSpots();
}
function arrow(uci) {
  const xy = s => { const i = me === 'w' ? sqIndex(s) : 63 - sqIndex(s); return [i % 8 + .5, (i >> 3) + .5]; };
  const [x1, y1] = xy(uci.slice(0, 2)), [x2, y2] = xy(uci.slice(2, 4));
  const d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d, bx = x2 - ux * .4, by = y2 - uy * .4;
  const make = (tag, a) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in a) e.setAttribute(k, a[k]); $('#arrows').append(e); };
  make('line', { x1, y1, x2: bx, y2: by, stroke: '#22d3ee', 'stroke-width': .18, opacity: .85 });
  make('polygon', { points: `${x2},${y2} ${bx - uy * .25},${by + ux * .25} ${bx + uy * .25},${by - ux * .25}`, fill: '#22d3ee' });
}
function renderSpots() {
  const box = $('#spots'), p = pos(); box.replaceChildren();
  if (over || p.turn !== me || !$('#coach').checked) return;
  const spots = weakSpots(ghost, p);
  if (!spots.length) return;
  box.append(el('b', { textContent: `🕵️ ${ghost.name}'s weak spots` }));
  for (const { m, e } of spots) box.append(el('div', { className: 'row' }, el('button', { textContent: `${p.san(m)} → they score only ${pct([e.s, e.n])} (${e.n} games)`, onclick: () => { spotArrow = p.uci(m); render(); } })));
}
function click(i) {
  const p = pos();
  if (over || p.turn !== me) return;
  const m = selected >= 0 && p.moves().find(x => x.from === selected && x.to === i); // promotes to a queen
  if (m) { playerMoveComment(m, p, p.play(m), p.san(m)); return userMove(m); }
  selected = colorOf(p.board[i]) === me && selected !== i ? i : -1;
  render();
}

// ---------- events ----------
$('#form').onsubmit = e => { e.preventDefault(); summon($('#site').value, $('#user').value.trim()); };
$('#logo').onclick = $('#back').onclick = showLibrary;
$('#mute').onclick = () => { muted = !muted; $('#mute').textContent = muted ? '🔇' : '🔊'; };
$('#coach').onchange = () => { $('#advice').textContent = ''; if (!over && pos().turn === me) next(); else render(); };
async function help(full) {
  const p = pos(), id = round;
  try {
    if (!best) { $('#advice').textContent = 'Thinking…'; const r = await think(p, 14, 1500); if (id !== round || !r) return; best = r.lines[0]; }
    const m = p.fromUci(best.pv[0]);
    if (full) { spotArrow = best.pv[0]; $('#advice').textContent = `🎯 Play ${p.san(m)}.`; }
    else { selected = -1; $('#advice').textContent = `💡 Look at your piece on ${sqName(m.from)}.`; }
    render();
    if (!full) $(`[data-sq="${sqName(m.from)}"]`).classList.add('sel');
  } catch (e) { $('#advice').textContent = e.message; }
}
$('#hint').onclick = () => help(false);
$('#show').onclick = () => help(true);
$('#undo').onclick = () => {
  if (hist.length < 2) return;
  if (over) { ghost.record[{ won: 'w', lost: 'l', draw: 'd' }[over]]--; save(); }
  do { hist.pop(); sans.pop(); } while (hist.length > 1 && pos().turn !== me);
  over = ''; $('#share').hidden = true; $('#advice').textContent = ''; next();
};
$('#resign').onclick = () => { if (!over) finish('lost'); };
$('#rematch').onclick = () => newGame(ghost, me);
$('#share').onclick = async () => {
  const text = `${{ won: 'I just beat', lost: 'I just lost to', draw: 'I just drew with' }[over]} ${ghost.name}'s GhostMate in ${Math.ceil(sans.length / 2)} moves!`;
  const data = { title: 'GhostMate', text, url: location.origin + location.pathname };
  try {
    if (navigator.share) await navigator.share(data);
    else { await navigator.clipboard.writeText(`${text} ${data.url}`); $('#advice').textContent = 'Copied! Send it to your friend.'; }
  } catch {}
};
library = await cache.get('ghosts') || {};
showLibrary();

