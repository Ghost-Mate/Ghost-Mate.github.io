import { Chess, sqName, sqIndex, colorOf } from './lib/chess.js';
import { pieceSvg } from './lib/pieces.js';
import { Engine } from './lib/engine.js';
import { cache } from './lib/cache.js';
import { book as openings } from './lib/book.js';
import { replaySans, classifyReview } from './lib/analysis.js';
import { puzzles } from './lib/puzzles.js';
import { estimatePuzzleSkill, updatePuzzleSkill } from './lib/elo.js';
import { buildGhost, bookMove, ghostDepth, pickLine, weakSpots } from './ghost.js';
import { beginLichessLogin, completeLichessLogin, getLinkedAccount, getPublicAccountProfile, saveLinkedAccount, unlinkAccount, verifyChessComLocation } from './lib/accounts.js';
import { finishOnlineRoom, openOnlineRoom, onlineConfigured } from './lib/online.js';

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const any = a => a[Math.random() * a.length | 0];
let library = {}, ghost, hist, sans, me = 'w', selected = -1, over = '', best = null, round = 0, engine, queue = Promise.resolve(), muted = localStorage.getItem('ghostmate-muted') === 'true', audio, spotArrow = null, lastPlayerMove = '', analysisTask = null, analysisRun = 0, analysisPosition = -1, reviewPositions = null, reviewMoves = null, analysisEvaluations = null, analysisReview = null; let analysisPlaybackTimer=null, analysisPlaybackMs=850;
let gameArrows = [], arrowDrag = null;
let linkedAccount=getLinkedAccount(), sharedReplay=false, pendingChessProof=null, onlineRoom=null, pendingOnlineStart=null, accountProfile=null, accountProfileKey='', accountProfileRun=0;
let eloPuzzles = [], eloPuzzleCount = 10, eloIndex = 0, eloScore = 0, eloEligible = 0, eloRatedRatings = [], eloPuzzle = null, eloSkillEstimate = 1400, eloPosition = null, eloSelected = -1, eloResolved = false, eloUsedHint = false, eloUserSide = 'w', eloSolutionIndex = 1, eloLastMove = null, eloReplyPending = false, eloBestArrow = null, eloPointerDrag = null, eloIgnoreClickUntil = 0, gamePointerDrag = null, gameIgnoreClickUntil = 0, gameFocusSquare = -1, eloFocusSquare = -1;
const pos = () => analysisPosition >= 0 && reviewPositions ? reviewPositions[analysisPosition] : hist[hist.length - 1].pos;

function sound(kind = 'move') {
  if (muted) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const presets = {
      move: [[520, .055, 'sine'], [760, .035, 'sine']], capture: [[360, .09, 'triangle'], [220, .07, 'sine']],
      check: [[660, .07, 'sine'], [880, .09, 'sine']], summon: [[523, .10, 'sine'], [659, .10, 'sine'], [784, .17, 'sine']],
      win: [[523, .12, 'sine'], [659, .12, 'sine'], [784, .12, 'sine'], [1047, .26, 'sine']],
      lose: [[392, .13, 'triangle'], [294, .16, 'triangle'], [220, .24, 'sine']]
    };
    let at = audio.currentTime;
    for (const [hz, length, wave] of presets[kind] || presets.move) {
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = wave; osc.frequency.setValueAtTime(hz, at); osc.frequency.exponentialRampToValueAtTime(hz * .94, at + length);
      gain.gain.setValueAtTime(.0001, at); gain.gain.exponentialRampToValueAtTime(.075, at + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, at + length);
      osc.connect(gain).connect(audio.destination); osc.start(at); osc.stop(at + length + .015);
      at += length * .72;
    }
  } catch { /* Audio is a graceful enhancement on devices that block Web Audio. */ }
}
function avatarNode(g, className = 'profile-avatar') {
  const initial = (g.name || g.user || '?').trim().slice(0, 1).toUpperCase();
  const node = el('span', { className, textContent: initial, title: `${g.name || g.user} profile picture` });
  if (g.avatar) {
    const img = el('img', { src: g.avatar, alt: `${g.name || g.user} profile picture`, loading: 'lazy', referrerPolicy: 'no-referrer' });
    img.onerror = () => { img.remove(); node.textContent = initial; }; node.replaceChildren(img);
  }
  return node;
}
function addAnalysisRow(index, review) {
  const item = review.moves[index], move = item.move, grade = item.grade;
  const gradeClass = grade, moveNo = `${review.positions[index].full}${move.color === 'b' ? '…' : '.'}`;
  const detail = item.candidates.length ? `Best line: ${item.candidates[0].pvText||item.candidates[0].text}${item.candidates[1]?.pvText?` · Alternative: ${item.candidates[1].pvText}`:''}` : 'No engine line available.';
  const row = el('li', { className: `analysis-move ${gradeClass}`, role: 'button', tabIndex: 0, ariaLabel: `Review move ${moveNo} ${move.san}: ${grade}` },
    el('span', { className: 'analysis-number', textContent: moveNo }),
    el('span', { className: 'analysis-san', textContent: move.san }),
    el('span', { className: 'analysis-eval', textContent: item.scoreText }),
    el('span', { className: `analysis-grade ${gradeClass}`, textContent: grade }),
    el('small', { className: 'analysis-loss', textContent: `${item.loss.toFixed(1)} pp · ${Math.round(item.cpLoss)} CPL` }),
    el('small', { className: 'analysis-alternative', textContent: detail }));
  row.dataset.position = String(index + 1);
  return row;
}
function whiteWinChance(score) {
  if (!score) return 50;
  if (score.mate !== undefined) return (score.mate > 0 || score.winner === 'w') ? 100 : 0;
  return 100 / (1 + Math.exp(-.00368208 * Math.max(-10000, Math.min(10000, score.cp || 0))));
}
function analysisScoreAt(ply) { return analysisEvaluations?.[ply]?.lines?.[0]?.score || analysisEvaluations?.[ply]?.score || { cp: 0 }; }
function updateEvalBar(ply) {
  const bar = $('#evalbar'), score = analysisScoreAt(ply), chance = whiteWinChance(score);
  bar.hidden = !analysisReview;
  bar.classList.toggle('black-bottom', me === 'b');
  const fill = bar.querySelector('i');
  fill.style.height = `${chance}%`;
  fill.style.top = me === 'b' ? '0' : 'auto';
  fill.style.bottom = me === 'b' ? 'auto' : '0';
  $('#eval-score').textContent = score.mate !== undefined ? `${score.winner === 'w' || score.mate > 0 ? '+' : '−'}M${Math.abs(score.mate)}` : `${score.cp > 0 ? '+' : ''}${((score.cp || 0) / 100).toFixed(1)}`;
}
function renderAnalysisGraph(active = analysisPosition) {
  const graph = $('#analysis-graph'); graph.replaceChildren();
  if (!analysisEvaluations?.length) return;
  const n = Math.max(1, analysisEvaluations.length - 1), px = i => i / n * 1000, py = i => 100 - whiteWinChance(analysisScoreAt(i));
  const points = analysisEvaluations.map((_, i) => `${px(i)},${py(i)}`).join(' ');
  const make = (tag, attrs) => { const node = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k,v] of Object.entries(attrs)) node.setAttribute(k, v); return node; };
  graph.append(make('line', { x1: 0, y1: 50, x2: 1000, y2: 50, stroke: '#ffffff35', 'stroke-width': 1 }),
    make('polygon', { points: `0,100 ${points} ${px(analysisEvaluations.length - 1)},100`, fill: '#81b64c25' }),
    make('polyline', { points, fill: 'none', stroke: '#a9d17a', 'stroke-width': 3, 'vector-effect': 'non-scaling-stroke' }));
  if (active >= 0) graph.append(make('line', { x1: px(active), y1: 0, x2: px(active), y2: 100, stroke: '#f4d36f', 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke' }));
  graph.setAttribute('aria-valuemin', '0'); graph.setAttribute('aria-valuemax', String(n)); graph.setAttribute('aria-valuenow', String(Math.max(0, active)));
}
function showAnalysisCoach(ply) {
  const heading = $('#analysis-grade'), comment = $('#analysis-comment'), bestButton=$('#analysis-best'), item = analysisReview?.moves?.[ply - 1];
  bestButton.hidden=true;
  heading.className = item ? `analysis-grade-label ${item.grade}` : 'analysis-grade-label';
  reactLilGhost(item?.grade||'curious');
  if (!item) {
    heading.textContent = 'Lil Ghost';
    comment.textContent = ply === 0 ? 'Starting position. I’ll help you spot the moments that changed the game.' : 'The game is over here. Pick a move to see what I noticed.';
    return;
  }
  heading.textContent = `${item.grade} · ${item.move.color === 'w' ? 'White' : 'Black'} ${item.move.san}`;
  const pvLines=item.candidates.map(c=>c.pvText||c.san);
  const lines = pvLines.length ? ` Best line: ${pvLines[0]}.${pvLines[1]?` Alternative: ${pvLines[1]}.`:''}` : '';
  const moveNo=`${reviewPositions[ply-1].full}${item.move.color==='w'?'.':'…'}`, mover=item.move.color==='w'?'White':'Black';
  const phrase=item.grade==='brilliant'?'A rare engine-approved tactical find.':item.grade==='blunder'?'This is the biggest missed chance in the position.':item.grade==='miss'?'A winning opportunity was missed.':item.grade==='mistake'?'This gives the opponent a meaningful chance.':item.grade==='inaccuracy'?'A small but measurable edge slipped away.':item.grade==='great'?'The engine’s strongest move, with a clear difference from the alternatives.':item.grade==='book'?'This follows a recognized opening line.':'A precise move that keeps the position steady.';
  comment.textContent = `Move ${moveNo}, ${mover} ${item.move.san}. ${phrase} ${item.loss.toFixed(1)} win-chance points lost (${Math.round(item.cpLoss)} centipawns). Best was ${item.bestSan}.${lines}`;
  const bestUci=analysisEvaluations?.[ply-1]?.lines?.[0]?.pv?.[0];
  if(bestUci&&reviewPositions[ply-1]?.fromUci(bestUci)){bestButton.hidden=false;bestButton.textContent=`Show best move ${item.candidates[0]?.san||''} before ${item.move.san} ↗`;bestButton.onclick=()=>selectAnalysisPly(ply-1);}
  say(item.grade === 'blunder' || item.grade === 'miss' ? `Oof! ${item.explanation}` : item.explanation);
}
function stopAnalysisPlayback() {
  clearInterval(analysisPlaybackTimer); analysisPlaybackTimer=null;
  const button=$('#analysis-play'); if(button){button.textContent='▶ Play';button.setAttribute('aria-label','Play the game from this position');}
}
function startAnalysisPlayback(reset=false) {
  if(!reviewPositions?.length)return;
  stopAnalysisPlayback();
  if(reset||analysisPosition>=reviewPositions.length-1)selectAnalysisPly(0,true);
  const button=$('#analysis-play');if(button){button.textContent='Ⅱ Pause';button.setAttribute('aria-label','Pause game replay');}
  analysisPlaybackTimer=setInterval(()=>{
    if(analysisPosition>=reviewPositions.length-1){stopAnalysisPlayback();return;}
    selectAnalysisPly(analysisPosition+1,true);
  },analysisPlaybackMs);
}
function renderAnalysisKeyMoments() {
  const box=$('#analysis-key-moments');if(!box||!analysisReview)return;
  const keyGrades=new Set(['brilliant','great','miss','blunder','mistake','inaccuracy']);
  const moments=analysisReview.moves.map((item,i)=>({item,i})).filter(({item})=>keyGrades.has(item.grade));
  box.replaceChildren(...(moments.length?moments.map(({item,i})=>{
    const no=`${reviewPositions[i].full}${item.move.color==='w'?'.':'…'}`;
    const detail=item.grade==='blunder'||item.grade==='miss'?item.explanation:`${item.explanation} Best: ${item.bestSan}.`;
    const button=el('button',{type:'button',className:'analysis-key-moment','aria-label':`Go to ${item.grade} at move ${no} ${item.move.san}`,onclick:()=>selectAnalysisPly(i+1)},
      el('span',{className:`analysis-grade ${item.grade}`,textContent:item.grade}),
      el('b',{textContent:`${no} ${item.move.san}`}),
      el('small',{textContent:detail}),
      el('small',{className:'analysis-loss',textContent:`${item.loss.toFixed(1)} pp · ${Math.round(item.cpLoss)} CPL`}));
    return button;
  }):[el('p',{className:'analysis-no-moments',textContent:'No major swings. Step through the full move list to inspect every decision.'})]));
}
function selectAnalysisPly(ply, fromPlayback=false) {
  if (!reviewPositions) return;
  if(!fromPlayback)stopAnalysisPlayback();
  analysisPosition = Math.max(0, Math.min(reviewPositions.length - 1, ply));
  const best = analysisEvaluations?.[analysisPosition]?.lines?.[0]?.pv?.[0];
  spotArrow = analysisPosition < reviewPositions.length - 1 && typeof best==='string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(best) && reviewPositions[analysisPosition]?.fromUci(best) ? best : null;
  selected = -1; render(); updateEvalBar(analysisPosition); renderAnalysisGraph(analysisPosition); showAnalysisCoach(analysisPosition);
  const currentMove=analysisReview?.moves?.[analysisPosition-1];
  $('#analysis-ply').textContent = analysisPosition===0 ? `Start · ${reviewMoves.length} half-moves` : `${reviewPositions[analysisPosition-1].full}${currentMove?.move.color==='w'?'.':'…'} ${currentMove?.move.san||''} · ${currentMove?.grade||''}`;
  $('#analysis-progress').textContent=`Position ${analysisPosition} of ${reviewPositions.length-1}`;
  $('#analysis-prev').disabled = analysisPosition === 0;
  $('#analysis-next').disabled = analysisPosition >= reviewPositions.length - 1;
  $('#analysis-moves').querySelectorAll('[data-position]').forEach(row => {
    const active = +row.dataset.position === analysisPosition;
    row.setAttribute('aria-current', String(active));
    if (active) row.scrollIntoView({ block: 'nearest' });
  });
}
function cancelAnalysis(){analysisRun++;if(analysisTask){try{engine?.stop();}catch{}analysisTask=null;$('#analyse').disabled=false;}}
async function analyseGame() {
  if (analysisTask || !hist?.length) return analysisTask;
  const runId=++analysisRun,list = $('#analysis-moves'), status = $('#analysis-status'), summary = $('#analysis-summary');
  const button = $('#analyse'); button.disabled = true; list.replaceChildren(); summary.hidden = true;
  status.textContent = `Preparing review of ${sans.length} moves…`;
  analysisTask = (async () => {
    try {
      const review = replaySans(sans);
      reviewPositions = review.positions; reviewMoves = review.moves;
      analysisReview = null; analysisEvaluations = null;
      const evaluations = [];
      for (let i = 0; i < review.positions.length; i++) {
        status.textContent = `Analysing position ${i + 1} of ${review.positions.length}…`;
        const position = review.positions[i];
        if (!position.moves().length) {
          const winner = position.turn === 'w' ? 'b' : 'w';
          evaluations.push({ depth: 0, lines: [{ score: position.inCheck() ? { mate: 0, winner } : { cp: 0 }, pv: [] }] });
          continue;
        }
        const r = await think(position, 15, 600);
        if(runId!==analysisRun)return;
        evaluations.push(r || { depth: 0, lines: [{ score: { cp: 0 }, pv: [] }] });
      }
      if(runId!==analysisRun)return;
      analysisEvaluations = evaluations;
      analysisReview = classifyReview(review, evaluations, openings);
      const rows = analysisReview.moves.map((_, i) => addAnalysisRow(i, analysisReview));
      list.replaceChildren(...rows);
      const resultLabel = over === 'draw' ? 'Draw' : `${over === 'won' ? 'You won' : 'You lost'} · playing ${me === 'w' ? 'White' : 'Black'}`;
      const gradeLabels={brilliant:'Brilliant',great:'Great',best:'Best',excellent:'Excellent',good:'Good',book:'Book',inaccuracy:'Inaccuracy',mistake:'Mistake',miss:'Miss',blunder:'Blunder'};
      const sideCard=side=>{
        const stats=analysisReview[side==='w'?'white':'black'];
        const gradeChips=Object.entries(stats.counts).map(([grade,n])=>el('span',{className:`analysis-stat-chip ${grade}`,textContent:`${n} ${gradeLabels[grade]||grade}`}));
        return el('div',{className:'analysis-side-stats'},
          el('b',{textContent:`${side==='w'?'White':'Black'} · ${stats.accuracy==null?'—':stats.accuracy.toFixed(1)+'%'} accuracy`}),
          el('span',{textContent:`${stats.acpl==null?'—':stats.acpl.toFixed(0)+' average centipawn loss'}`}),
          el('div',{className:'analysis-stat-chips'},...(gradeChips.length?gradeChips:[el('span',{className:'analysis-stat-chip',textContent:'No moves'})])));
      };
      summary.hidden=false;
      summary.replaceChildren(
        el('b',{textContent:`${resultLabel} · ${review.moves.length} half-moves · depth ${Math.max(...evaluations.map(e=>e.depth||0))}`}),
        el('span',{textContent:analysisReview.opening?`Opening: ${analysisReview.opening.eco} · ${analysisReview.opening.name}`:'Opening not identified'}),
        el('div',{className:'analysis-side-grid'},sideCard('w'),sideCard('b')),
        el('small',{textContent:'Move grades and accuracy are estimated from Stockfish evaluations at the selected depth.'}));
      renderAnalysisGraph();renderAnalysisKeyMoments();selectAnalysisPly(0);startAnalysisPlayback(true);
      status.textContent='Review complete. Playing through the game; choose a key moment or any move to inspect it.';
    } catch (e) {
      if(runId===analysisRun){console.error('GhostMate analysis failed', e);status.textContent = `Analysis stopped: ${e.message}`;}
    } finally { if(runId===analysisRun){button.disabled=false;analysisTask=null;} }
  })();
  return analysisTask;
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
  cancelAnalysis();if(onlineRoom){finishOnlineRoom(onlineRoom);onlineRoom=null;}round++; document.body.classList.remove('analysis-open'); $('#home').hidden = false; $('#play').hidden = true; $('#elo-mode').hidden = true; $('#play').classList.remove('analysis-review-mobile'); $('#online-invite-share').hidden=$('#online-retry-connection').hidden=true; requestAnimationFrame(() => dispatchEvent(new Event('resize')));
  const cards = Object.values(library).map(g => {
    const first = Object.entries(g.book[new Chess().key()]?.m || {}).sort((a, b) => b[1] - a[1])[0];
    const fav = first ? new Chess().san(new Chess().fromUci(first[0])) : '–';
    return el('div', { className: 'card' }, avatarNode(g), el('b', { className: 'profile-name', textContent: `${g.name} · ${g.rating}` }),
      el('p', { textContent: `${g.site === 'lichess' ? 'Lichess' : 'Chess.com'} · learned from ${g.games} games` }),
      el('p', { textContent: `Scores ${pct(g.tally.w)} as White, ${pct(g.tally.b)} as Black · opens with ${fav}` }),
      el('p', { textContent: `You: ${g.record.w} wins · ${g.record.l} losses · ${g.record.d} draws` }),
      el('div', { className: 'row' }, el('button', { className: 'go', textContent: '⚔️ Play White', onclick: () => newGame(g, 'w') }), el('button', { textContent: 'Play Black', onclick: () => newGame(g, 'b') })),
      el('div', { className: 'row' }, el('button', { textContent: '🔄 Update', onclick: () => summon(g.site, g.user) }),
        el('button', { textContent: '🗑 Delete', onclick: () => { if (confirm(`Delete ${g.name}'s ghost?`)) { delete library[g.id]; save(); showLibrary(); } } })));
  });
  $('#library').replaceChildren(...(cards.length ? cards : [el('div',{className:'empty-state'},el('span',{className:'empty-state-mark','aria-hidden':'true',textContent:'♟'}),el('h3',{textContent:'Your collection starts here.'}),el('p',{textContent:'Enter a public Chess.com or Lichess username above. GhostMate learns from their recent standard games and keeps the profile in this browser.'}),el('small',{textContent:'No account or private game access required.'}))]));
}
async function summon(site, user) {
  const button = $('#form button'), idleLabel = button.textContent;
  let player = String(user || '').trim().replace(/^@/, '');
  const profileMatch = site === 'chesscom'
    ? player.match(/(?:https?:\/\/)?(?:www\.)?chess\.com\/(?:[a-z]{2}\/)?member\/([A-Za-z0-9_-]+)/i)
    : player.match(/(?:https?:\/\/)?(?:www\.)?lichess\.org\/(?:@\/)?([A-Za-z0-9_-]+)/i);
  if (profileMatch) player = profileMatch[1];
  if (!player) { $('#status').textContent = 'Enter a public player username or profile link to create a GhostMate.'; $('#user').focus(); return; }
  if (!/^[A-Za-z0-9_-]{2,30}$/.test(player)) {
    $('#status').textContent = 'That does not look like a username. Paste the player’s public profile link or enter the name after @.';
    $('#user').focus(); return;
  }
  $('#user').value = player;
  setLoading(button, 'Checking public games…', true);
  $('#status').textContent = `Looking up ${player}’s public games. Account linking is optional.`;
  try {
    const quota=useLocalRateLimit(`summon-${site}`,{limit:8,windowMs:15*60*1000,cooldownMs:5000});if(!quota.ok)throw new Error(`Please wait ${quota.seconds} seconds before creating another GhostMate.`);
    const filterAccount=$('#head-to-head-only').checked?linkedAccount:null;
    if(filterAccount&&filterAccount.site!==site)throw new Error(`Your linked ${filterAccount.site==='lichess'?'Lichess':'Chess.com'} account must match the selected platform.`);
    const g = await buildGhost(site, player, t => { $('#status').textContent = t; },300,filterAccount?.username||null);
    g.record = library[g.id]?.record || g.record;
    library[g.id] = g; await save(); $('#status').textContent = filterAccount?`${g.name}'s GhostMate learned from ${g.games} public games against your account.`:`${g.name}'s GhostMate is ready!`; sound('summon'); setupLilGhost();
    showLibrary();
  } catch (e) {
    console.error('GhostMate creation failed', e);
    $('#status').textContent = `${e.message || 'Could not create this GhostMate.'} Check that the selected site matches the profile link and that the profile has public standard games.`;
  }
  finally { setLoading(button, idleLabel, false); }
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
  cancelAnalysis();sharedReplay=false;gameArrows=[];arrowDrag=null;ghost = g; me = color; hist = [{ pos: new Chess(), last: null }]; sans = []; over = ''; selected = -1; lastPlayerMove = '';
  if(!onlineRoom)$('#online-invite-share').hidden=$('#online-retry-connection').hidden=true;
  document.body.classList.remove('analysis-open'); $('#home').hidden = true; $('#elo-mode').hidden = true; $('#play').hidden = false; $('#play').classList.remove('analysis-review-mobile'); $('#share').hidden = true; requestAnimationFrame(() => dispatchEvent(new Event('resize'))); $('#gname').textContent = `${g.name}'s GhostMate (${g.rating})`;
  $('#undo').disabled=$('#resign').disabled=$('#rematch').disabled=false;
  $('#analyse').hidden = true; $('#analyse').disabled = false; $('#analysis-panel').hidden = true; $('#analysis-moves').replaceChildren(); $('#analysis-status').textContent = 'Reviewing the game with Stockfish.'; analysisTask = null; analysisPosition = -1; reviewPositions = null; reviewMoves = null; analysisEvaluations = null; analysisReview = null; spotArrow = null;
  const opponentAvatar = avatarNode(g, 'avatar ghost-avatar'); opponentAvatar.id = 'ghost-avatar'; $('#ghost-avatar').replaceWith(opponentAvatar);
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
  over = result; round++; $('#share').hidden = false; $('#analyse').hidden = false;
  ghost.record[{ won: 'w', lost: 'l', draw: 'd' }[result]]++; save();
  say({ won: 'You got me this time. I’m absolutely telling your friend. 😅', lost: 'That felt familiar. Want to run it back? 😏', draw: 'A draw? Neither of us gets bragging rights. Rematch? 🤝' }[result]);
  $('#advice').textContent = { won: '🏆 You won!', lost: 'You lost. Press Take back to find the turning point.', draw: 'Draw.' }[result];
  if (result === 'won') { confetti(); sound('win'); } else sound(result === 'lost' ? 'lose' : 'move');
  render();
}
async function next() {
  const id = ++round, p = pos();
  best = null; selected = -1; spotArrow = null;
  const end = status(); if (end) return finish(end);
  render();
  if(onlineRoom){$('#hint').disabled=$('#show').disabled=true;$('#advice').textContent=!onlineRoom.ready?'Waiting for your opponent to join…':p.turn===me?'Live match connected. Your turn.':'Waiting for the other player…';return;}
  try {
    if (p.turn !== me) {
      await new Promise(r => setTimeout(r, 500 + Math.random() * 600));
      if (id !== round) return;
      let m = bookMove(ghost, p);
      if (!m) {
        const r = await think(p, ghostDepth(ghost.rating), 1500);
        if (id !== round || !r) return;
        const chosen=pickLine(r.lines,ghost.rating,p.turn),uci=chosen?.pv?.[0];m=typeof uci==='string'?p.fromUci(uci):null;if(!m)throw new Error('The chess engine did not return a legal reply. Please try the move again.');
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
  sound(m.captured ? 'capture' : 'move'); if (pos().inCheck()) sound('check');
}
async function userMove(m) {
  if(onlineRoom&&!onlineRoom.ready)return;
  const before = pos(), was = best, san = before.san(m);
  lastPlayerMove = san;
  gameArrows=[]; arrowDrag=null;
  apply(m);
  if(onlineRoom){$('#advice').textContent='Move sent. Waiting for your opponent…';onlineRoom.send('move',{uci:before.uci(m)}).catch(e=>{$('#advice').textContent=e.message||'The move could not be sent.';});return next();}
  $('#advice').textContent = ''; next();
  if (!$('#coach').checked || !was || over) return;
  const id = round, after = pos();
  try {
    const r = await think(after, 12, 1000);
    if (!r || hist.at(-1).pos !== after && hist.at(-2)?.pos !== after) return;
    const loss = win(was.score) - win(r.lines[0].score), top = before.fromUci(was.pv[0]), name = before.san(top);
    setMeter(r.lines[0].score);
    $('#advice').textContent = before.uci(m) === was.pv[0] || loss < 3 ? any(['🌟 Excellent move!', '✅ Perfect. Keep going!', '🔥 Strong!'])
      : loss < 10 ? `👍 Fine. ${name} was a bit better.` : loss < 20 ? `🤔 Careful! ${name} was much better. You can take it back.` : `😱 Blunder! ${name} was the move. Press Take back.`;
    if (before.uci(m) === was.pv[0] || loss < 3) { reactLilGhost('best'); speakLilGhost(any(['Lovely move. You spotted the point.', 'That move keeps everything together. Nicely played.', 'I like that one. Calm, clean, and strong.'])); }
    else if (loss >= 20) { reactLilGhost('blunder'); speakLilGhost(any([`Oh! ${name} was stronger. The idea was ${before.san(top)}.`, `I think ${san} lets me off the hook. Try ${name} next time.`])); }
    else if (loss >= 10) { reactLilGhost('worried'); speakLilGhost(`A little loose: ${name} was the more forcing move.`); }
    else if (loss < -8) { reactLilGhost('best'); speakLilGhost(any(['Ooh, that is stronger than my plan.', 'You found a real resource there. I need to rethink.', 'Sneaky. That move changes the position in your favor.'])); }
    else { reactLilGhost('curious'); }
    if (loss >= 20 && id <= round) say(any([`That ${san}?? You just gave me ${name}.`, `I was hoping you’d miss ${name}. Thanks! 😏`, `Oof. ${name} was hanging there the whole time.`]));
    else if (loss <= -8 && id <= round) say(any([`Wait, ${san} is actually strong. I’m a little worried now.`, `Okay, ${san} caught me off guard.`, `That’s a good move. I may need a better plan.`]));
    else if (loss < 3 && id <= round && Math.random() < .25) say(any([`You found ${name}. Nicely spotted.`, `I was hoping you’d miss that.`, `Okay, you know your way around a board.`]));
  } catch (e) { $('#advice').textContent = e.message; }
}
function setMeter(score) { $('#meter i').style.width = win(score) + '%'; }

// ---------- rendering ----------
function render() {
  const p = pos(), last = analysisPosition >= 0 && reviewMoves ? reviewMoves[analysisPosition - 1] : hist.at(-1).last, targets = selected < 0 ? [] : p.moves().filter(m => m.from === selected).map(m => m.to);
  const cells = [];
  for (let k = 0; k < 64; k++) {
    const i = me === 'w' ? k : 63 - k, piece = p.board[i];
    const c = el('div', { className: 'sq' + ((i % 8 + (i >> 3)) % 2 ? '' : ' l')+(i===gameFocusSquare?' keyboard-focus':''), role:'gridcell',tabIndex:-1,ariaLabel:`${sqName(i)} ${piece?piece.toUpperCase():'empty'}`,onclick:()=>{if(performance.now()>=gameIgnoreClickUntil)click(i);}});
    c.dataset.sq = sqName(i);c.id='game-square-'+sqName(i);
    c.onpointerdown=e=>{if(e.button!==0||!piece||colorOf(piece)!==me||p.turn!==me||over||analysisPosition>=0||(onlineRoom&&!onlineRoom.ready))return;gamePointerDrag={id:e.pointerId,from:i,cell:c,x:e.clientX,y:e.clientY,moved:false};c.setPointerCapture(e.pointerId);};
    c.onpointermove=e=>{const d=gamePointerDrag;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)>6)d.moved=true;if(d.moved){const pc=d.cell.querySelector('.pc');if(pc){pc.style.transform=`translate(${dx}px,${dy}px) scale(1.12)`;pc.style.zIndex='5';}}};
    c.onpointerup=e=>{const d=gamePointerDrag;if(!d||d.id!==e.pointerId)return;gamePointerDrag=null;if(!d.moved)return;gameIgnoreClickUntil=performance.now()+350;const pc=d.cell.querySelector('.pc');if(pc){pc.style.transform='';pc.style.zIndex='';}const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-sq]');selected=d.from;if(target&&$('#board').contains(target))click(sqIndex(target.dataset.sq));else render();};
    c.onpointercancel=()=>{if(gamePointerDrag?.cell===c){gamePointerDrag=null;render();}};
    if (last && (i === last.from || i === last.to)) c.classList.add('last');
    if (i === selected) c.classList.add('sel');
    if (targets.includes(i)) c.classList.add('dot');
    if (piece && piece.toLowerCase() === 'k' && colorOf(piece) === p.turn && p.inCheck()) c.classList.add('check');
    if (piece) c.append(el('span', { className: 'pc ' + colorOf(piece), innerHTML: pieceSvg(piece) }));
    cells.push(c);
  }
  $('#board').replaceChildren(...cells);if(gameFocusSquare>=0)$('#board').setAttribute('aria-activedescendant','game-square-'+sqName(gameFocusSquare));
  $('#arrows').replaceChildren();
  if (spotArrow) arrow(spotArrow);
  renderGameArrows();
  $('#turn').textContent = `${me === 'w' ? 'WHITE' : 'BLACK'} · ${over ? 'GAME OVER' : p.turn === me ? 'YOUR TURN' : 'GHOST THINKING'}`;
  $('#moves').textContent = sans.join(' ');
  $('#hint').disabled = $('#show').disabled = !!over || p.turn !== me || !!onlineRoom;
  renderSpots();
}
function arrow(uci) {
  if(typeof uci!=='string'||!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)||!pos().fromUci(uci))return;
  const xy = s => { const i = me === 'w' ? sqIndex(s) : 63 - sqIndex(s); return [i % 8 + .5, (i >> 3) + .5]; };
  const [x1, y1] = xy(uci.slice(0, 2)), [x2, y2] = xy(uci.slice(2, 4));
  const d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d, bx = x2 - ux * .4, by = y2 - uy * .4;
  const make = (tag, a) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in a) e.setAttribute(k, a[k]); $('#arrows').append(e); };
  make('line', { x1, y1, x2: bx, y2: by, stroke: '#22d3ee', 'stroke-width': .18, opacity: .85 });
  make('polygon', { points: `${x2},${y2} ${bx - uy * .25},${by + ux * .25} ${bx + uy * .25},${by - ux * .25}`, fill: '#22d3ee' });
}
function renderGameArrows() {
  const svg=$('#arrows'); if(!svg) return;
  const colors={green:'#77bd55',red:'#e56e66',blue:'#6ca9e8',gold:'#e8c35e'};
  const xy=s=>{const i=me==='w'?sqIndex(s):63-sqIndex(s);return [i%8+.5,(i>>3)+.5];};
  for(const item of [...gameArrows,...(arrowDrag?.to?[{from:arrowDrag.from,to:arrowDrag.to,color:arrowDrag.color,preview:true}]:[])]) {
    const [x1,y1]=xy(item.from),[x2,y2]=xy(item.to),d=Math.hypot(x2-x1,y2-y1);
    if(!d) continue;
    const ux=(x2-x1)/d,uy=(y2-y1)/d,bx=x2-ux*.34,by=y2-uy*.34,color=colors[item.color]||colors.green;
    const make=(tag,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);svg.append(n);};
    make('line',{x1,y1,x2:bx,y2:by,stroke:color,'stroke-width':.18,opacity:item.preview?.62:.78,'stroke-linecap':'round',class:item.preview?'arrow-preview':''});
    make('polygon',{points:`${x2},${y2} ${bx-uy*.24},${by+ux*.24} ${bx+uy*.24},${by-ux*.24}`,fill:color,opacity:item.preview?.62:.78,class:item.preview?'arrow-preview':''});
  }
}
function squareAtPoint(x,y) {
  const cell=document.elementFromPoint(x,y)?.closest('#board [data-sq]');
  return cell&&$('#board').contains(cell)?cell.dataset.sq:null;
}
$('#board').addEventListener('contextmenu',e=>e.preventDefault());
$('#board').addEventListener('pointerdown',e=>{
  if(e.button!==2||over||analysisPosition>=0)return;
  const from=e.target.closest('[data-sq]')?.dataset.sq;
  if(!from||!$('#board').contains(e.target.closest('[data-sq]')))return;
  e.preventDefault();const color=e.shiftKey?'red':e.ctrlKey?'blue':e.altKey?'gold':'green';
  arrowDrag={from,to:from,color,pointerId:e.pointerId};render();
});
$('#board').addEventListener('pointermove',e=>{
  if(!arrowDrag||e.pointerId!==arrowDrag.pointerId)return;
  const to=squareAtPoint(e.clientX,e.clientY);if(to&&to!==arrowDrag.to){arrowDrag.to=to;render();}
});
addEventListener('pointerup',e=>{
  if(!arrowDrag||e.pointerId!==arrowDrag.pointerId)return;
  const drag=arrowDrag;arrowDrag=null;
  if(drag.to&&drag.to!==drag.from){
    const i=gameArrows.findIndex(a=>a.from===drag.from&&a.to===drag.to&&a.color===drag.color);
    if(i>=0)gameArrows.splice(i,1);else gameArrows.push({from:drag.from,to:drag.to,color:drag.color});
  }
  render();
});
function renderSpots() {
  const box = $('#spots'), p = pos(); box.replaceChildren();
  if (over || p.turn !== me || !$('#coach').checked) return;
  const spots = weakSpots(ghost, p);
  if (!spots.length) return;
  box.append(el('b', { textContent: `🕵️ ${ghost.name}'s weak spots` }));
  for (const { m, e } of spots) box.append(el('div', { className: 'row' }, el('button', { textContent: `${p.san(m)} → they score only ${pct([e.s, e.n])} (${e.n} games)`, onclick: () => { spotArrow = p.uci(m); render(); } })));
}
function click(i) {
  const p = pos();gameFocusSquare=i;
  if (over || p.turn !== me || (onlineRoom&&!onlineRoom.ready)) return;
  const m = selected >= 0 && p.moves().find(x => x.from === selected && x.to === i); // promotes to a queen
  if (m) { playerMoveComment(m, p, p.play(m), p.san(m)); return userMove(m); }
  selected = colorOf(p.board[i]) === me && selected !== i ? i : -1;
  render();
}

function reactLilGhost(mood='curious') {
  const cls={great:'is-happy',best:'is-happy',book:'is-happy',blunder:'is-worried',miss:'is-worried',inaccuracy:'is-curious',mistake:'is-curious',curious:'is-curious',brilliant:'is-excited'};
  for(const pet of [$('#lil-ghost'),$('#analysis-lil-ghost')]){
    if(!pet)continue;
    pet.classList.remove('is-happy','is-worried','is-bonk','is-curious','is-excited');
    if(cls[mood])pet.classList.add(cls[mood]);
    if(!calm){pet.classList.remove('is-reacting');void pet.offsetWidth;pet.classList.add('is-reacting');setTimeout(()=>pet.classList.remove('is-reacting'),650);}
  }
}
function positionLilGhostSpeech(){
  const pet=$('#lil-ghost'),bubble=$('#lil-ghost-speech');if(!pet||!bubble||bubble.hidden||pet.hidden)return;
  const r=pet.getBoundingClientRect(),width=Math.min(210,innerWidth-24),height=bubble.offsetHeight||48,gap=8;
  let left=Math.max(12,Math.min(innerWidth-width-12,r.left+r.width/2-width/2));
  const menu=$('#lil-ghost-menu');let top=r.top-height-gap;if(menu&&!menu.hidden)top=Math.min(innerHeight-height-8,r.bottom+gap);else if(top<64)top=Math.min(innerHeight-height-8,r.bottom+gap);
  bubble.style.left=left+'px';bubble.style.top=Math.max(8,top)+'px';
}
function speakLilGhost(message) {
  const pet=$('#lil-ghost'),bubble=$('#lil-ghost-speech');if(!pet||!bubble||pet.hidden||document.body.classList.contains('analysis-open'))return;
  bubble.textContent=message;bubble.hidden=false;requestAnimationFrame(positionLilGhostSpeech);
  clearTimeout(speakLilGhost.timer);speakLilGhost.timer=setTimeout(()=>{bubble.hidden=true;},3400);
}
function setupLilGhost() {
  const pet=$('#lil-ghost'),menu=$('#lil-ghost-menu'),bubble=$('#lil-ghost-speech');
  if(!pet||pet.dataset.interactive==='true')return;pet.dataset.interactive='true';
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)),key='ghostmate-lil-ghost-position',modeKey='ghostmate-lil-ghost-mode';
  const rightGap=parseFloat(getComputedStyle(pet).right)||18,bottomGap=parseFloat(getComputedStyle(pet).bottom)||18;
  let x=innerWidth-pet.offsetWidth-rightGap,y=innerHeight-pet.offsetHeight-bottomGap,drag=null,lastDragEnd=0,danceTimer=0;
  try{if(localStorage.getItem(modeKey)!=='quiet-v1'){localStorage.removeItem(key);localStorage.setItem(modeKey,'quiet-v1');}else{const p=JSON.parse(localStorage.getItem(key));if(Number.isFinite(p?.x)&&Number.isFinite(p?.y)){x=p.x;y=p.y;}}}catch{}
  function place(nx,ny){x=clamp(nx,6,innerWidth-pet.offsetWidth-6);y=clamp(ny,Math.max(66,(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('padding-top'))||0)+6),innerHeight-pet.offsetHeight-6);pet.style.left=x+'px';pet.style.top=y+'px';pet.style.right='auto';pet.style.bottom='auto';positionLilGhostSpeech();if(menu&&!menu.hidden)positionMenu();}
  function positionMenu(){if(!menu||menu.hidden)return;const r=pet.getBoundingClientRect(),w=menu.offsetWidth||130,h=menu.offsetHeight||42;let left=clamp(r.left+r.width/2-w/2,8,innerWidth-w-8),top=r.top-h-8;if(top<64)top=Math.min(innerHeight-h-8,r.bottom+8);menu.style.left=left+'px';menu.style.top=top+'px';}
  place(x,y);
  pet.onpointerdown=e=>{if(e.button!==undefined&&e.button!==0)return;pet.classList.add('is-dragging');drag={id:e.pointerId,offsetX:e.clientX-x,offsetY:e.clientY-y,startX:e.clientX,startY:e.clientY,moved:false};pet.setPointerCapture(e.pointerId);};
  pet.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4)drag.moved=true;if(drag.moved)place(e.clientX-drag.offsetX,e.clientY-drag.offsetY);};
  pet.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;if(drag.moved){lastDragEnd=performance.now()+350;try{localStorage.setItem(key,JSON.stringify({x,y}));}catch{}}drag=null;pet.classList.remove('is-dragging');};
  pet.onpointercancel=()=>{drag=null;pet.classList.remove('is-dragging');};
  pet.onclick=()=>{if(performance.now()<lastDragEnd||!menu)return;menu.hidden=!menu.hidden;pet.setAttribute('aria-expanded',String(!menu.hidden));if(!menu.hidden)positionMenu();else if(bubble)bubble.hidden=true;};
  if(menu)menu.addEventListener('click',e=>{
    const action=e.target.closest('button')?.dataset.action;if(!action)return;
    menu.hidden=true;pet.setAttribute('aria-expanded','false');
    if(action==='dance'){
      clearTimeout(danceTimer);pet.classList.remove('is-dancing');void pet.offsetWidth;pet.classList.add('is-dancing');
      speakLilGhost('A tiny victory dance, just for you.');danceTimer=setTimeout(()=>{pet.classList.remove('is-dancing');if(bubble)bubble.hidden=true;},1500);
    }else if(action==='remove'){
      clearTimeout(danceTimer);pet.classList.remove('is-dancing');pet.hidden=true;if(bubble)bubble.hidden=true;
    }
  });
  document.addEventListener('pointerdown',e=>{if(menu&&!menu.hidden&&!pet.contains(e.target)&&!menu.contains(e.target)){menu.hidden=true;pet.setAttribute('aria-expanded','false');}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu&&!menu.hidden){menu.hidden=true;pet.setAttribute('aria-expanded','false');pet.focus();}});
  pet.onkeydown=e=>{const d={ArrowLeft:[-18,0],ArrowRight:[18,0],ArrowUp:[0,-18],ArrowDown:[0,18]}[e.key];if(d){e.preventDefault();place(x+d[0],y+d[1]);try{localStorage.setItem(key,JSON.stringify({x,y}));}catch{}}else if(e.key==='Enter'||e.key===' '){e.preventDefault();pet.click();}};
  addEventListener('resize',()=>place(x,y));
  $('#analysis-lil-ghost').onclick=()=>{const item=analysisReview?.moves?.[analysisPosition-1],comment=$('#analysis-comment');reactLilGhost(item?.grade||'great');comment.textContent=item?'Lil Ghost says: '+item.explanation+' Keep stepping through the moves to see the idea on the board.':'Lil Ghost says: Pick any move below and I will show you the position and what changed.';};
}
// ---------- Calibrated Elo puzzle challenge ----------
const puzzleThemeNames={fork:'Fork',pin:'Pin',sacrifice:'Sacrifice',discoveredAttack:'Discovered attack',hangingPiece:'Hanging piece',trappedPiece:'Trapped piece',defensiveMove:'Defensive move',deflection:'Deflection',intermezzo:'Intermezzo',attraction:'Attraction',clearance:'Clearance',capturingDefender:'Remove the defender',backRankMate:'Back-rank mate',mateIn2:'Mate in two',mateIn3:'Mate in three',skewer:'Skewer',xRayAttack:'X-ray attack',doubleCheck:'Double check',quietMove:'Quiet move',promotion:'Promotion',smotheredMate:'Smothered mate',exposedKing:'Exposed king',kingsideAttack:'King attack',advancedPawn:'Advanced pawn'};
const puzzleHints={fork:'Look for one move that attacks two valuable targets.',pin:'Can a piece attack through a more valuable piece?',sacrifice:'Consider giving material to open lines toward the king.',discoveredAttack:'Move one piece to uncover an attack from another.',hangingPiece:'Check which enemy piece is least protected.',trappedPiece:'Look for a piece with very few safe squares.',defensiveMove:'Find the move that stops the opponent’s threat first.',deflection:'Can you lure a defender away from its duty?',intermezzo:'Look for a forcing move before the obvious recapture.',attraction:'Can you draw the king or a defender onto a vulnerable square?',clearance:'Which piece should move to open a line?',capturingDefender:'Can you remove the piece protecting the target?',backRankMate:'Check the king’s escape squares on the back rank.',mateIn2:'Look for a forcing check that limits every reply.',mateIn3:'Start with checks and keep the king boxed in.',skewer:'Can you attack a valuable piece behind another one?',xRayAttack:'Look through the front piece to the target behind it.',doubleCheck:'A double check can force the king to move.',quietMove:'Check for a calm move that creates a hard-to-answer threat.',promotion:'Can a pawn advance with a promotion threat?',smotheredMate:'The king may be trapped by its own pieces.',exposedKing:'Find a forcing way to expose the king.',kingsideAttack:'Look for a forcing line near the enemy king.',advancedPawn:'Can the passed pawn become decisive?'};
function chooseEloPuzzles(count) {
  let recent=[];
  try{recent=JSON.parse(localStorage.getItem('ghostmate-recent-puzzles')||'[]');if(!Array.isArray(recent))recent=[];}catch{}
  const available=puzzles.filter(p=>!recent.includes(p.id));
  return available.length>=count?available:[...puzzles];
}
function rememberEloPuzzle(id) {
  try{let recent=JSON.parse(localStorage.getItem('ghostmate-recent-puzzles')||'[]');if(!Array.isArray(recent))recent=[];localStorage.setItem('ghostmate-recent-puzzles',JSON.stringify([...recent.filter(x=>x!==id),id].slice(-15)));}catch{}
}
function setEloFeedback(kind,message) {
  const box=$('#elo-feedback');box.className='elo-feedback '+kind;box.textContent=message;box.hidden=false;
}
function startElo() {
  const count=+$('#puzzle-count').value;
  eloPuzzleCount=count;eloPuzzles=chooseEloPuzzles(count);eloSkillEstimate=1400;eloPuzzles.sort((a,b)=>Math.abs(a.rating-eloSkillEstimate)-Math.abs(b.rating-eloSkillEstimate));eloIndex=0;eloScore=0;eloEligible=0;eloRatedRatings=[];
  $('#home').hidden=true;$('#play').hidden=true;$('#elo-mode').hidden=false;
  sound('summon');loadEloPuzzle();requestAnimationFrame(()=>dispatchEvent(new Event('resize')));
}
function loadEloPuzzle() {
  eloPuzzle=eloPuzzles[eloIndex];
  rememberEloPuzzle(eloPuzzle.id);
  const base=new Chess(eloPuzzle.fen),setup=base.fromUci(eloPuzzle.moves[0]);
  if(!setup)throw new Error('This puzzle has an invalid setup move.');
  eloPosition=base.play(setup);eloUserSide=eloPosition.turn;eloSolutionIndex=1;
  eloSelected=-1;eloResolved=false;eloUsedHint=false;eloLastMove={from:setup.from,to:setup.to,result:'reply'};eloReplyPending=false;eloBestArrow=null;eloFocusSquare=eloPosition.board.findIndex(p=>p&&colorOf(p)===eloUserSide);
  $('#elo-progress').textContent=`Puzzle ${eloIndex+1} of ${eloPuzzleCount} · ${eloScore} solved`;
  $('#elo-theme').textContent='TACTICAL POSITION';$('#elo-rating').textContent='RATED PUZZLE';
  $('#elo-comment').textContent=`Find the full best line. You play as ${eloUserSide==='w'?'White':'Black'}. Drag a piece or tap it, then choose its destination.`;
  $('#elo-feedback').hidden=true;$('#elo-feedback').className='elo-feedback';
  $('#elo-hint').hidden=false;$('#elo-hint').disabled=false;$('#elo-next').hidden=true;$('#elo-next').textContent=eloIndex===eloPuzzleCount-1?'See estimate →':'Next puzzle →';$('#elo-result').hidden=true;
  renderEloBoard();
}
function renderEloBoard() {
  const p=eloPosition,cells=[]; $('#elo-board').dataset.puzzleId=eloPuzzle.id; $('#elo-board').dataset.step=String(eloSolutionIndex);
  for(let k=0;k<64;k++){
    const i=eloUserSide==='w'?k:63-k,piece=p.board[i],own=piece&&colorOf(piece)===eloUserSide;
    const c=el('div',{className:'sq'+((i%8+(i>>3))%2?'':' l')+(i===eloFocusSquare?' keyboard-focus':''),role:'gridcell',tabIndex:-1,ariaLabel:`${sqName(i)} ${piece?piece.toUpperCase():'empty'}`,onclick:()=>{if(performance.now()>=eloIgnoreClickUntil)eloClick(i);} });
    c.dataset.sq=sqName(i);c.id='elo-square-'+sqName(i);
    if(i===eloSelected)c.classList.add('sel');
    if(eloLastMove&&(i===eloLastMove.from||i===eloLastMove.to))c.classList.add('elo-'+eloLastMove.result);
    if(own&&!eloResolved&&!eloReplyPending){
      c.onpointerdown=e=>{if(e.button!==0)return;eloPointerDrag={id:e.pointerId,from:i,cell:c,x:e.clientX,y:e.clientY,moved:false};c.setPointerCapture(e.pointerId);};
      c.onpointermove=e=>{const d=eloPointerDrag;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)>6)d.moved=true;if(d.moved){const pc=d.cell.querySelector('.pc');if(pc){pc.style.transform=`translate(${dx}px,${dy}px) scale(1.12)`;pc.style.zIndex='5';}}};
      c.onpointerup=e=>{const d=eloPointerDrag;if(!d||d.id!==e.pointerId)return;eloPointerDrag=null;if(!d.moved)return;eloIgnoreClickUntil=performance.now()+350;const pc=d.cell.querySelector('.pc');if(pc){pc.style.transform='';pc.style.zIndex='';}const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-sq]');if(target&&$('#elo-board').contains(target)&&eloTryMove(d.from,sqIndex(target.dataset.sq)))return;eloSelected=-1;eloClick(d.from);};
      c.onpointercancel=()=>{if(eloPointerDrag?.cell===c){eloPointerDrag=null;eloSelected=-1;renderEloBoard();}};
    }
    if(piece)c.append(el('span',{className:'pc '+colorOf(piece),innerHTML:pieceSvg(piece)}));
    cells.push(c);
  }
  $('#elo-board').classList.toggle('is-replying',eloReplyPending);
  $('#elo-board').replaceChildren(...cells);if(eloFocusSquare>=0)$('#elo-board').setAttribute('aria-activedescendant','elo-square-'+sqName(eloFocusSquare));
  if(eloBestArrow){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','elo-best-arrow');svg.setAttribute('viewBox','0 0 8 8');svg.setAttribute('aria-hidden','true');
    const xy=sq=>{const d=eloUserSide==='w'?sq:63-sq;return[d%8+.5,(d>>3)+.5]};
    const [x1,y1]=xy(eloBestArrow.from),[x2,y2]=xy(eloBestArrow.to);
    const defs=document.createElementNS(svg.namespaceURI,'defs'),marker=document.createElementNS(svg.namespaceURI,'marker');marker.setAttribute('id','elo-arrow-head');marker.setAttribute('viewBox','0 0 1 1');marker.setAttribute('refX','.82');marker.setAttribute('refY','.5');marker.setAttribute('markerWidth','.8');marker.setAttribute('markerHeight','.8');marker.setAttribute('orient','auto');
    const head=document.createElementNS(svg.namespaceURI,'path');head.setAttribute('d','M 0 0 L 1 0.5 L 0 1 z');head.setAttribute('fill','#b9ee84');marker.append(head);defs.append(marker);svg.append(defs);
    const line=document.createElementNS(svg.namespaceURI,'line');line.setAttribute('x1',x1);line.setAttribute('y1',y1);line.setAttribute('x2',x2);line.setAttribute('y2',y2);line.setAttribute('marker-end','url(#elo-arrow-head)');svg.append(line);$('#elo-board').append(svg);
    $('#elo-board').querySelectorAll('[data-sq]').forEach(cell=>{const sq=sqIndex(cell.dataset.sq);if(sq===eloBestArrow.from)cell.classList.add('elo-best-from');if(sq===eloBestArrow.to)cell.classList.add('elo-best-to');});
  }
}
function eloClick(i) {
  if(eloResolved||eloReplyPending)return;eloFocusSquare=i;
  const moves=eloPosition.moves();
  if(eloSelected>=0&&eloTryMove(eloSelected,i))return;
  eloSelected=colorOf(eloPosition.board[i])===eloUserSide?i:-1;
  renderEloBoard();
  if(eloSelected>=0)$('#elo-board').querySelectorAll('[data-sq]').forEach(cell=>{const to=sqIndex(cell.dataset.sq);if(moves.some(m=>m.from===eloSelected&&m.to===to))cell.classList.add('dot');});
}
function eloTryMove(from,to) {
  const move=eloPosition.moves().find(m=>m.from===from&&m.to===to);
  if(!move)return false;
  resolveEloMove(move);return true;
}
function resolveEloMove(move) {
  if(eloResolved||eloReplyPending)return;
  const wantedUci=eloPuzzle.moves[eloSolutionIndex],wanted=eloPosition.fromUci(wantedUci),before=eloPosition;
  if(!wanted)throw new Error('This puzzle has an invalid best move.');
  const san=before.san(move),correct=before.uci(move)===wantedUci;
  eloSelected=-1;eloLastMove={from:move.from,to:move.to,result:correct?'good':'wrong'};
  if(!correct){
    eloPosition=before;eloBestArrow={from:wanted.from,to:wanted.to};
    sound('lose');reactLilGhost('blunder');
    const bestSan=before.san(wanted);
    const reason=puzzleHints[eloPuzzle.theme]||'Look for a forcing move that wins material or improves your attack.';
    setEloFeedback('wrong',`✕ Not quite. Your move ${san} is shown in red. The board is back at the puzzle position: follow the green arrow for ${bestSan}. ${eloUsedHint?'This hinted puzzle is not counted. ':''}${reason}`);
    $('#elo-comment').textContent=`Keep the move in mind: ${bestSan} starts the ${puzzleThemeNames[eloPuzzle.theme]||'tactical'} idea.`;
    finishEloPuzzle(false);renderEloBoard();return;
  }
  eloPosition=before.play(move);eloBestArrow=null;
  eloSolutionIndex++;
  sound(move.captured?'capture':eloPosition.inCheck()?'check':'move');reactLilGhost('great');renderEloBoard();
  if(eloSolutionIndex>=eloPuzzle.moves.length){finishEloPuzzle(true);return;}
  continueEloLine();
}
function continueEloLine() {
  if(eloResolved)return;
  if(eloSolutionIndex>=eloPuzzle.moves.length){finishEloPuzzle(true);return;}
  if(eloPosition.turn===eloUserSide){
    const solvedSoFar=eloPuzzle.moves.slice(1,eloSolutionIndex).filter((_,i)=>i%2===0).length;
    setEloFeedback('good',`✓ Correct — keep going. Find the next move in the line (${solvedSoFar+1} of ${Math.ceil((eloPuzzle.moves.length-1)/2)}).`);
    $('#elo-comment').textContent='Nice find. Keep calculating before you move.';
    return;
  }
  eloReplyPending=true;renderEloBoard();
  const reply=eloPosition.fromUci(eloPuzzle.moves[eloSolutionIndex]);
  if(!reply){eloReplyPending=false;setEloFeedback('wrong','This puzzle line could not be loaded. Please move to the next puzzle.');finishEloPuzzle(false);renderEloBoard();return;}
  setTimeout(()=>{
    if(eloResolved)return;
    const san=eloPosition.san(reply);eloPosition=eloPosition.play(reply);
    eloLastMove={from:reply.from,to:reply.to,result:'reply'};eloSolutionIndex++;eloReplyPending=false;
    sound(reply.captured?'capture':eloPosition.inCheck()?'check':'move');renderEloBoard();
    if(eloSolutionIndex>=eloPuzzle.moves.length){finishEloPuzzle(true);return;}
    setEloFeedback('good',`✓ Lil Ghost replies ${san}. Your move — find the next step.`);
    $('#elo-comment').textContent='I made the forced reply. What is your follow-up?';
  },480);
}
function finishEloPuzzle(solved) {
  if(eloResolved)return;
  eloResolved=true;eloReplyPending=false;
  if(!eloUsedHint){eloEligible++;eloRatedRatings.push({rating:eloPuzzle.rating,rd:eloPuzzle.rd,solved});if(solved)eloScore++;eloSkillEstimate=updatePuzzleSkill(eloSkillEstimate,eloPuzzle,solved);}
  $('#elo-hint').hidden=true;$('#elo-next').hidden=false;
  $('#elo-next').textContent=eloIndex===eloPuzzleCount-1?'See estimate →':'Next puzzle →';
  $('#elo-progress').textContent=`Puzzle ${eloIndex+1} of ${eloPuzzleCount} · ${eloScore} solved`;
  if(solved){
    sound('win');reactLilGhost('great');
    setEloFeedback('good',eloUsedHint?'✓ Line solved. Your hint means this puzzle is not included in the estimate.':`✓ Full line solved on the first try! Rating ${eloPuzzle.rating} · ${puzzleThemeNames[eloPuzzle.theme]||'Tactics'}.`);
    $('#elo-comment').textContent='Beautiful calculation! Want another position?';
  } else {
    setEloFeedback('wrong',$('#elo-feedback').textContent||'✕ Puzzle missed. Lil Ghost has marked your move in red.');
    $('#elo-comment').textContent='That one got away. Take a breath and try the next position.';
  }
}
function estimatePuzzleRating() {
  return estimatePuzzleSkill(eloRatedRatings);
}
function nextEloPuzzle() {
  if(eloIndex+1<eloPuzzleCount){eloIndex++;const completed=eloPuzzles.slice(0,eloIndex),lastTheme=completed.at(-1)?.theme,upcoming=eloPuzzles.slice(eloIndex).sort((a,b)=>(Math.abs(a.rating-eloSkillEstimate)+(a.theme===lastTheme?180:0))-(Math.abs(b.rating-eloSkillEstimate)+(b.theme===lastTheme?180:0)));eloPuzzles=[...completed,...upcoming];loadEloPuzzle();return;}
  const estimate=estimatePuzzleRating(),accuracy=eloEligible?Math.round(eloScore/eloEligible*100):null;
  $('#elo-progress').textContent='Challenge complete';
  $('#elo-theme').textContent='YOUR RESULT';$('#elo-rating').textContent='PUZZLE SKILL ESTIMATE';
  $('#elo-comment').textContent=estimate?`This estimates how you solved this small sample of Lichess-rated puzzles. It is not your Chess.com, Lichess rapid, blitz, or over-the-board rating.`:'Complete at least six unhinted puzzles for a rough puzzle-skill estimate.';
  $('#elo-next').hidden=true;
  const result=$('#elo-result');result.hidden=false;result.replaceChildren(
    el('strong',{textContent:estimate?`Estimated puzzle rating: ${estimate.rating}`:'Not enough scored puzzles'}),
    el('span',{textContent:estimate?`Puzzle rating ${estimate.rating} · rough range ${estimate.low}–${estimate.high} · ${eloScore}/${eloEligible} solved (${accuracy}% full-line accuracy)`:`${eloScore}/${eloEligible} unhinted puzzles correct`}),
    el('small',{textContent:'This is a rough puzzle-solving estimate only. Ten to fifteen puzzles cannot reliably predict a Chess.com or Lichess game rating; the range shows the uncertainty.'}));
  setEloFeedback('info',estimate?'This is a rough puzzle-rating estimate with a broad uncertainty range, not a prediction of your real game Elo.':'Challenge complete. There were not enough unhinted puzzles for an estimate.');
  sound('win');
}
$('#start-elo').onclick=startElo;
$('#elo-back').onclick=showLibrary;
$('#elo-next').onclick=nextEloPuzzle;
$('#elo-hint').onclick=()=>{
  if(eloResolved)return;
  eloUsedHint=true;$('#elo-hint').disabled=true;sound('move');
  const hint=puzzleHints[eloPuzzle.theme]||'Look for a forcing move and calculate your opponent’s best reply.';
  $('#elo-comment').textContent=hint;
  setEloFeedback('info','Hint used — this puzzle will not count toward your rating estimate.');
};

// ---------- events ----------
$('#form').onsubmit = e => { e.preventDefault(); summon($('#site').value, $('#user').value.trim()); };
$('#logo').onclick = $('#back').onclick = showLibrary;
$('#mute').onclick = () => { muted = !muted; localStorage.setItem('ghostmate-muted', String(muted)); $('#mute').textContent = muted ? '🔇' : '🔊'; $('#mute').setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound'); };
$('#coach').onchange = () => { $('#advice').textContent = ''; if (!over && pos().turn === me) next(); else render(); };
async function help(full) {
  const p = pos(), id = round;
  try {
    if (!best) { $('#advice').textContent = 'Thinking…'; const r = await think(p, 14, 1500); if (id !== round || !r) return; best = r.lines[0]; }
    const uci=best?.pv?.[0],m=typeof uci==='string'?p.fromUci(uci):null;if(!m)throw new Error('The chess engine did not return a legal hint. Please try again.');
    if (full) { spotArrow = best.pv[0]; $('#advice').textContent = `🎯 Play ${p.san(m)}.`; }
    else { selected = -1; $('#advice').textContent = `💡 Look at your piece on ${sqName(m.from)}.`; }
    render();
    if (!full) $(`[data-sq="${sqName(m.from)}"]`).classList.add('sel');
  } catch (e) { $('#advice').textContent = e.message; }
}
$('#hint').onclick = () => help(false);
$('#show').onclick = () => help(true);
$('#analyse').onclick = () => { stopAnalysisPlayback(); $('#analysis-panel').hidden = false; document.body.classList.add('analysis-open'); if (matchMedia('(max-width: 700px)').matches) $('#play').classList.add('analysis-review-mobile'); analysisPosition = -1; analysisReview = null; analysisEvaluations = null; $('#evalbar').hidden = true; $('#analysis-graph').replaceChildren(); render(); analyseGame(); };
$('#close-analysis').onclick = () => { stopAnalysisPlayback(); cancelAnalysis();$('#analysis-panel').hidden = true; document.body.classList.remove('analysis-open'); $('#play').classList.remove('analysis-review-mobile'); requestAnimationFrame(() => dispatchEvent(new Event('resize'))); analysisPosition = -1; reviewPositions = null; reviewMoves = null; analysisEvaluations = null; analysisReview = null; spotArrow = null; $('#evalbar').hidden = true; render(); };
$('#analysis-start').onclick=()=>selectAnalysisPly(0);
$('#analysis-prev').onclick = () => selectAnalysisPly(analysisPosition - 1);
$('#analysis-play').onclick=()=>analysisPlaybackTimer?stopAnalysisPlayback():startAnalysisPlayback();
$('#analysis-speed').onchange=e=>{analysisPlaybackMs=Number(e.target.value)||850;if(analysisPlaybackTimer)startAnalysisPlayback(false);};
$('#analysis-next').onclick = () => selectAnalysisPly(analysisPosition + 1);
$('#analysis-end').onclick=()=>selectAnalysisPly(reviewPositions?.length-1||0);
$('#analysis-moves').onclick = e => { const row = e.target.closest('[data-position]'); if (row) selectAnalysisPly(+row.dataset.position); };
$('#analysis-moves').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { const row = e.target.closest('[data-position]'); if (row) { e.preventDefault(); selectAnalysisPly(+row.dataset.position); } } };
$('#analysis-graph').onclick = e => { if (!reviewPositions) return; const rect = e.currentTarget.getBoundingClientRect(); selectAnalysisPly(Math.round((e.clientX - rect.left) / rect.width * (reviewPositions.length - 1))); };
$('#analysis-graph').onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); selectAnalysisPly(analysisPosition + (e.key === 'ArrowRight' ? 1 : -1)); } };
function stepBoardSquare(square,key,side){const valid=Number.isInteger(square)&&square>=0&&square<64,d=side==='w'?(valid?square:0):valid?63-square:0;let n=d;if(key==='ArrowLeft'&&d%8)n--;else if(key==='ArrowRight'&&d%8<7)n++;else if(key==='ArrowUp'&&d>=8)n-=8;else if(key==='ArrowDown'&&d<56)n+=8;return side==='w'?n:63-n;}
$('#board').onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();gameFocusSquare=stepBoardSquare(gameFocusSquare,e.key,me);render();}else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(gameFocusSquare>=0)click(gameFocusSquare);}else if(e.key==='Escape'){selected=-1;render();}};
$('#elo-board').onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();eloFocusSquare=stepBoardSquare(eloFocusSquare,e.key,eloUserSide);renderEloBoard();}else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(eloFocusSquare>=0)eloClick(eloFocusSquare);}else if(e.key==='Escape'){eloSelected=-1;renderEloBoard();}};
$('#undo').onclick = () => {
  cancelAnalysis();
  if (hist.length < 2) return;
  document.body.classList.remove('analysis-open'); $('#play').classList.remove('analysis-review-mobile');
  if (over) { ghost.record[{ won: 'w', lost: 'l', draw: 'd' }[over]]--; save(); $('#analyse').hidden = true; $('#analysis-panel').hidden = true; analysisTask = null; analysisPosition = -1; reviewPositions = null; reviewMoves = null; analysisEvaluations = null; analysisReview = null; spotArrow = null; $('#evalbar').hidden = true; }
  do { hist.pop(); sans.pop(); } while (hist.length > 1 && pos().turn !== me);
  over = ''; $('#share').hidden = true; $('#advice').textContent = ''; next();
};
$('#resign').onclick = () => { if (!over) { if(onlineRoom)onlineRoom.send('resign',{}).catch(()=>{}); finish('lost'); } };
$('#rematch').onclick = () => newGame(ghost, me);
function makeSharedGameUrl() {
  if(!ghost||!sans?.length)return location.href;
  const data={v:1,opponent:ghost.name,rating:ghost.rating,site:ghost.site,color:me,result:['won','lost','draw'].includes(over)?over:'draw',sans};
  const bytes=new TextEncoder().encode(JSON.stringify(data));let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
  const token=btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');
  const url=new URL(location.origin+location.pathname);url.searchParams.set('game',token);return url.href;
}
function openSharedGameFromUrl() {
  const token=new URLSearchParams(location.search).get('game');if(!token)return false;
  try{
    const b64=token.replace(/-/g,'+').replace(/_/g,'/'),binary=atob(b64+'='.repeat((4-b64.length%4)%4));
    const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0)),data=JSON.parse(new TextDecoder().decode(bytes));
    if(data?.v!==1||!Array.isArray(data.sans)||!data.sans.length||data.sans.length>800||data.sans.some(s=>typeof s!=='string'||s.length>40))throw new Error('This game link is invalid or too long.');
    const replay=replaySans(data.sans);cancelAnalysis();sharedReplay=true;gameArrows=[];arrowDrag=null;
    ghost={id:'shared-game',name:String(data.opponent||'GhostMate player').slice(0,40),rating:Number(data.rating)||1200,site:data.site==='lichess'?'lichess':'chesscom',book:{},record:{w:0,l:0,d:0}};
    me=data.color==='b'?'b':'w';sans=replay.notation;hist=replay.positions.map((position,i)=>({pos:position,last:i?replay.moves[i-1]:null}));over=['won','lost','draw'].includes(data.result)?data.result:'draw';selected=-1;analysisPosition=-1;reviewPositions=null;reviewMoves=null;analysisEvaluations=null;analysisReview=null;spotArrow=null;
    document.body.classList.remove('analysis-open');$('#home').hidden=true;$('#elo-mode').hidden=true;$('#play').hidden=false;$('#play').classList.remove('analysis-review-mobile');$('#analysis-panel').hidden=true;$('#analyse').hidden=false;$('#analyse').disabled=false;$('#share').hidden=false;$('#share').textContent='Share this game link ↗';$('#undo').disabled=$('#resign').disabled=$('#rematch').disabled=true;
    $('#gname').textContent=ghost.name+' · shared game';document.querySelector('.match-label')?.replaceChildren(document.createTextNode('SHARED REPLAY · READ ONLY'));
    const avatar=avatarNode(ghost,'avatar ghost-avatar');avatar.id='ghost-avatar';$('#ghost-avatar').replaceWith(avatar);
    $('#bubble').textContent='A shared, read-only replay. Step through the moves or run the Stockfish review.';$('#advice').textContent='This game was shared by link. You can review it, but cannot change the moves.';
    render();return true;
  }catch(error){history.replaceState(null,'',location.origin+location.pathname);$('#status').textContent=error.message||'This shared game link could not be opened.';return false;}
}
$('#share').onclick = async () => {
  const text = `Replay my GhostMate game with ${ghost.name} (${Math.ceil(sans.length / 2)} moves). Anyone with this link can view it.`;
  const data = { title: 'GhostMate game replay', text, url: makeSharedGameUrl() };
  try {
    if (navigator.share) await navigator.share(data);
    else { await navigator.clipboard.writeText(data.url); $('#advice').textContent = 'Unlisted replay link copied. Anyone with the link can view this game.'; }
  } catch {}
};

$('#online-invite-share').onclick = async () => {
  const roomId=new URLSearchParams(location.search).get('host');if(!roomId)return;
  const invite=new URL('./online.html',location.href);invite.searchParams.set('join',roomId);
  try{await navigator.clipboard.writeText(invite.href);$('#advice').textContent='Invite link copied. Your opponent can join while you wait here.';}
  catch{$('#advice').textContent=invite.href;}
};
$('#online-retry-connection').onclick = () => location.reload();

function renderLinkedAccount(message='') {
  const status=$('#account-status'),disconnect=$('#account-disconnect'),headToHead=$('#head-to-head-only'),profileBox=$('#account-profile');
  $('#account-summary-title').textContent=linkedAccount?'Your chess profile':'Chess account (optional)';
  $('#account-summary-subtitle').textContent=linkedAccount?`@${linkedAccount.username} · public ratings and game stats`:'Not needed to create or play a GhostMate';
  if(linkedAccount){status.textContent=message||`Linked ${linkedAccount.site==='lichess'?'Lichess':'Chess.com'} account: @${linkedAccount.username}`;disconnect.hidden=false;profileBox.hidden=false;loadLinkedProfile();}
  else{status.textContent=message||'No account linked.';disconnect.hidden=true;profileBox.hidden=true;accountProfile=null;accountProfileKey='';accountProfileRun++;headToHead.checked=false;}
  headToHead.disabled=!linkedAccount||linkedAccount.site!==$('#site').value;
  if(linkedAccount&&linkedAccount.site!==$('#site').value)headToHead.checked=false;
}
const localRateFallback=new Map();
function useLocalRateLimit(key,{limit=6,windowMs=60*60*1000,cooldownMs=10000}={}) {
  const now=Date.now(),storageKey=`ghostmate-limit-${key}`;let hits=[];
  try{hits=JSON.parse(localStorage.getItem(storageKey)||'[]').filter(t=>Number.isFinite(t)&&now-t<windowMs);}catch{hits=(localRateFallback.get(storageKey)||[]).filter(t=>now-t<windowMs);}
  const last=hits.at(-1),wait=Math.max(last?cooldownMs-(now-last):0,hits.length>=limit?windowMs-(now-hits[0]):0);
  if(wait>0)return{ok:false,seconds:Math.max(1,Math.ceil(wait/1000))};
  hits.push(now);localRateFallback.set(storageKey,hits);try{localStorage.setItem(storageKey,JSON.stringify(hits));}catch{}return{ok:true,seconds:0};
}
function setLoading(button,label,loading) {
  if(loading){button.dataset.idleLabel||=button.textContent;button.textContent=label;button.disabled=true;button.classList.add('is-loading');button.setAttribute('aria-busy','true');}
  else{button.textContent=button.dataset.idleLabel||label;button.disabled=false;button.classList.remove('is-loading');button.removeAttribute('aria-busy');delete button.dataset.idleLabel;}
}
async function copyChessComCode() {
  const code=pendingChessProof?.code||JSON.parse(sessionStorage.getItem('ghostmate-chesscom-proof')||'null')?.code;if(!code)return;
  try{await navigator.clipboard.writeText(code);$('#chesscom-copy-hint').textContent='Copied! Click again to copy';renderLinkedAccount(`Code ${code} copied. Paste it into your Chess.com Location field.`);}
  catch{const input=el('textarea',{value:code,readonly:true,style:'position:fixed;opacity:0'});document.body.append(input);input.select();const copied=document.execCommand('copy');input.remove();$('#chesscom-copy-hint').textContent=copied?'Copied! Click again to copy':'Select and copy the code';renderLinkedAccount(copied?`Code ${code} copied. Paste it into your Chess.com Location field.`:'Tap and hold the code to copy it.');}
}
function renderProfileData(data) {
  const content=$('#account-profile-content'),loading=$('#account-profile-loading');
  loading.hidden=true;content.hidden=false;
  const avatar=$('#account-profile-avatar');avatar.replaceChildren();avatar.textContent=(data.name||data.username||'?').trim().slice(0,1).toUpperCase();
  if(data.avatar){const image=el('img',{src:data.avatar,alt:`${data.username} profile picture`,loading:'lazy',referrerPolicy:'no-referrer'});image.onerror=()=>{image.remove();avatar.textContent=(data.name||data.username||'?').trim().slice(0,1).toUpperCase();};avatar.replaceChildren(image);}
  $('#account-profile-name').textContent=data.name||data.username;$('#account-profile-handle').textContent=`${data.site==='lichess'?'Lichess':'Chess.com'} · @${data.username}`;
  const link=$('#account-profile-link');link.href=data.url;link.textContent=`View ${data.site==='lichess'?'Lichess':'Chess.com'} profile ↗`;
  const bio=$('#account-profile-bio');bio.hidden=!data.bio&&!data.location;bio.textContent=[data.location,data.bio].filter(Boolean).join(' · ');
  const ratings=$('#account-profile-ratings');ratings.replaceChildren(...(data.ratings||[]).map(r=>el('div',{className:'account-rating-card'},el('b',{textContent:Number(r.value).toLocaleString()}),el('small',{textContent:`${r.label} · ${Number(r.games||0).toLocaleString()} games`}))));
  for(const [id,value] of [['account-games',data.games],['account-wins',data.wins],['account-draws',data.draws],['account-losses',data.losses]])$('#'+id).textContent=data.statsAvailable===false?'—':Number(value||0).toLocaleString();
  const dates=[];if(data.joined)dates.push(`Member since ${new Date(data.joined).toLocaleDateString(undefined,{month:'short',year:'numeric'})}`);if(data.followers!=null)dates.push(`${Number(data.followers).toLocaleString()} followers`);
  $('#account-profile-note').textContent=data.statsAvailable===false?'Profile linked. Ratings and statistics are temporarily unavailable from the platform.':dates.length?`${dates.join(' · ')} · Public information from ${data.site==='lichess'?'Lichess':'Chess.com'}.`:`Public ratings and game information from ${data.site==='lichess'?'Lichess':'Chess.com'}.`;
}
async function loadLinkedProfile() {
  if(!linkedAccount)return;
  const key=`${linkedAccount.site}:${linkedAccount.username.toLowerCase()}`;
  if(accountProfileKey===key&&accountProfile){renderProfileData(accountProfile);return;}
  if(accountProfileKey===key)return;
  accountProfileKey=key;accountProfile=null;const run=++accountProfileRun;
  $('#account-profile-content').hidden=true;$('#account-profile-loading').hidden=false;
  try{const data=await getPublicAccountProfile(linkedAccount);if(run!==accountProfileRun)return;accountProfile=data;renderProfileData(data);}
  catch(error){if(run!==accountProfileRun)return;const fallback={site:linkedAccount.site,username:linkedAccount.username,name:linkedAccount.username,url:linkedAccount.site==='lichess'?`https://lichess.org/@/${encodeURIComponent(linkedAccount.username)}`:`https://www.chess.com/member/${encodeURIComponent(linkedAccount.username)}`,ratings:[],statsAvailable:false};accountProfile=fallback;renderProfileData(fallback);$('#account-profile-note').textContent=`Profile linked. Public statistics could not load right now. ${error.message}`;}
}
function onlineRoomHandlers(role) {
  return {
    onWaiting:()=>{if(onlineRoom)$('#advice').textContent='Waiting for your opponent to join this room…';},
    onJoin:payload=>{if(onlineRoom){onlineRoom.guestName=String(payload.name||'Guest').slice(0,24);$('#advice').textContent=`@${onlineRoom.guestName} joined. Starting the game…`; }},
    onStart:payload=>{if(!onlineRoom){pendingOnlineStart=payload;return;}if(role==='guest')startGuestOnlineGame(payload);else startHostOnlineGame(payload);},
    onMove:payload=>{
      if(!onlineRoom){pendingOnlineMoves.push(payload);return;}
      const p=pos();if(p.turn===me||typeof payload.uci!=='string')return;
      const move=p.fromUci(payload.uci);if(!move){$('#advice').textContent='The other player sent an invalid move. The room was stopped.';return;}
      gameArrows=[];apply(move);next();
    },
    onResign:()=>{if(!over)finish('won');},
    onPeerLeft:()=>{if(onlineRoom&&!over){$('#advice').textContent='Your opponent disconnected. They can rejoin with the same game link.';say('Looks like your opponent lost connection. They can rejoin from the same link.');}},
    onError:payload=>{if(payload?.message)$('#advice').textContent=payload.message;}
  };
}
function startGuestOnlineGame(payload) {
  pendingOnlineStart=null;
  const hostName=String(payload.hostName||'Host').slice(0,24),dummy={id:`online:${onlineRoom.roomId}`,name:hostName,rating:1200,site:'lichess',book:{},record:{w:0,l:0,d:0}};
  onlineRoom.hostName=hostName;onlineRoom.guestName=String(payload.guestName||'Guest').slice(0,24);
  onlineRoom.ready=true;newGame(dummy,'b');$('#undo').disabled=true;$('#resign').disabled=false;$('#rematch').disabled=true;$('#bubble').textContent=`Connected to ${hostName}. You are Black.`;$('#advice').textContent=`You’re playing ${hostName}. Your turn begins after White’s first move.`;
  for(const payload of pendingOnlineMoves.splice(0)){const p=pos(),move=typeof payload.uci==='string'?p.fromUci(payload.uci):null;if(move&&p.turn!==me){apply(move);next();}}
}
const pendingOnlineMoves=[];
function startHostOnlineGame(payload) {
  pendingOnlineStart=null;
  const guestName=String(payload.guestName||'Opponent').slice(0,24),dummy={id:`online:${onlineRoom.roomId}`,name:guestName,rating:1200,site:'lichess',book:{},record:{w:0,l:0,d:0}};
  onlineRoom.hostName=String(payload.hostName||onlineRoom.hostName||'Host').slice(0,24);onlineRoom.guestName=guestName;onlineRoom.ready=true;
  newGame(dummy,'w');$('#undo').disabled=true;$('#resign').disabled=false;$('#rematch').disabled=true;$('#bubble').textContent=`You’re playing ${guestName}. You have White.`;$('#advice').textContent='Live match connected. Your turn.';
}
function showWaitingOnlineBoard(role,roomId,name) {
  const opponent=role==='host'?'Opponent':'Host',dummy={id:`online:${roomId}`,name:opponent,rating:1200,site:'lichess',book:{},record:{w:0,l:0,d:0}};
  onlineRoom={roomId,role,hostName:role==='host'?name:opponent,guestName:role==='guest'?name:'',ready:false,send:async()=>{throw new Error('Connecting to the room…');},close:()=>{}};
  newGame(dummy,role==='host'?'w':'b');$('#undo').disabled=true;$('#resign').disabled=true;$('#rematch').disabled=true;$('#advice').textContent='Waiting for your opponent to connect…';
}
async function setupOnlineRooms() {
  const params=new URLSearchParams(location.search),roomId=params.get('room'),hostId=params.get('host'),role=hostId?'host':roomId?'guest':'';
  if(!role)return;
  const id=hostId||roomId||'invalid',name=getOnlineDefaultName();
  showWaitingOnlineBoard(role,id,name);
  $('#online-invite-share').hidden=role!=='host';$('#online-retry-connection').hidden=true;
  if(!onlineConfigured()){$('#bubble').textContent='The live game server is not connected.';$('#advice').textContent='The board is ready, but the live game server is not active yet. Return to the lobby and try again later.';return;}
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)){$('#bubble').textContent='This game link is invalid.';$('#advice').textContent='That invite link is incomplete or invalid. Return to the lobby and create a new room.';return;}
  try{
    const connection=await openOnlineRoom(id,role,name,onlineRoomHandlers(role));onlineRoom={...onlineRoom,...connection,role};
    if(pendingOnlineStart){const start=pendingOnlineStart;role==='host'?startHostOnlineGame(start):startGuestOnlineGame(start);}
    else $('#advice').textContent='Waiting for your opponent to connect…';
  }catch(error){$('#bubble').textContent='The live connection did not start.';$('#advice').textContent=`${error.message} Your room link is still available; retry the connection or go back to the lobby.`;$('#online-retry-connection').hidden=false;}
}
function getOnlineDefaultName() {
  const names=['Pawnstar','Knight Owl','Bishop Zoomies','Rook & Roll','The Checkmate Ghost','En Passant Pants','Queen Gambit','Castle Crashers','Blunder Buddy','Forklift Operator','The Cozy King','Lil Check'];
  try { const account=getLinkedAccount();if(account?.username&&sessionStorage.getItem('ghostmate-online-name-custom')!=='1'){const linked=String(account.username).replace(/[<>\u0000-\u001f]/g,'').slice(0,24);sessionStorage.setItem('ghostmate-online-name',linked);return linked;}let value=sessionStorage.getItem('ghostmate-online-name'); if(!value){value=names[Math.random()*names.length|0]+' '+(10+Math.random()*90|0);sessionStorage.setItem('ghostmate-online-name',value);} return value; }
  catch { return names[Math.random()*names.length|0]; }
}
function setupAccountActions() {
  const panel=$('#account-box'),proof=$('#chesscom-proof'),nameInput=$('#chesscom-account-name');
  $('#lichess-login').onclick=async event=>{const button=event.currentTarget;setLoading(button,'Connecting to Lichess…',true);try{await beginLichessLogin();}catch(e){setLoading(button,'Continue with Lichess ↗',false);panel.open=true;renderLinkedAccount(e.message||'Could not start Lichess sign-in.');}};
  $('#chesscom-code').onclick=copyChessComCode;
  $('#chesscom-start').onclick=async event=>{
    const button=event.currentTarget;
    const username=nameInput.value.trim();if(!/^[A-Za-z0-9_-]{2,30}$/.test(username)){renderLinkedAccount('Enter a valid Chess.com username.');return;}
    const quota=useLocalRateLimit('chesscom-code',{limit:5,windowMs:60*60*1000,cooldownMs:15000});if(!quota.ok){renderLinkedAccount(`For security, wait ${quota.seconds} seconds before creating another code.`);return;}
    setLoading(button,'Creating secure code…',true);
    const code='GM-'+Array.from(crypto.getRandomValues(new Uint8Array(4)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
    pendingChessProof={username,code,expiresAt:Date.now()+24*60*60*1000};sessionStorage.setItem('ghostmate-chesscom-proof',JSON.stringify(pendingChessProof));
    $('#chesscom-code-text').textContent=code;$('#chesscom-copy-hint').textContent='Tap code to copy';const instructions=$('#chesscom-instructions');instructions.replaceChildren(document.createTextNode('Step 1: Copy this code. Step 2: add it to the Location field on your public Chess.com profile and save. Step 3: return here and verify. Profile updates can take up to 12 hours to appear in the public API. '));
    const link=el('a',{href:`https://www.chess.com/member/${encodeURIComponent(username)}`,target:'_blank',rel:'noreferrer',textContent:'Open profile ↗'});instructions.append(link);proof.hidden=false;renderLinkedAccount(`Verification code ready for @${username}.`);
    setLoading(button,'Create verification code',false);await copyChessComCode();
  };
  $('#chesscom-confirm').onclick=async()=>{
    const button=$('#chesscom-confirm');let quota;
    try{
      pendingChessProof||=JSON.parse(sessionStorage.getItem('ghostmate-chesscom-proof')||'null');
      if(!pendingChessProof||pendingChessProof.expiresAt<Date.now())throw new Error('That verification code expired. Create a new code and try again.');
      quota=useLocalRateLimit(`chesscom-verify-${pendingChessProof.username.toLowerCase()}`,{limit:6,windowMs:60*60*1000,cooldownMs:10000});if(!quota.ok)throw new Error(`To prevent repeated checks, wait ${quota.seconds} seconds before trying again.`);
      setLoading(button,'Checking Chess.com…',true);renderLinkedAccount('Checking your public Chess.com profile…');
      const result=await verifyChessComLocation(pendingChessProof.username,pendingChessProof.code);
      if(!result.verified)throw new Error('The code is not visible on the public profile yet. Check the Location field and save it; Chess.com profile data can take up to 12 hours to refresh.');
      linkedAccount=result.account;pendingChessProof=null;sessionStorage.removeItem('ghostmate-chesscom-proof');proof.hidden=true;panel.open=true;renderLinkedAccount(`Verified Chess.com profile: @${linkedAccount.username}`);
    }catch(e){renderLinkedAccount(e.message||'Could not verify that profile.');}
    finally{setLoading(button,'I added the code — verify my profile',false);}
  };
  $('#account-disconnect').onclick=()=>{unlinkAccount();linkedAccount=null;renderLinkedAccount('Account unlinked.');};
  $('#site').addEventListener('change',()=>renderLinkedAccount());
  renderLinkedAccount();
}

async function restoreAccountCallback() {
  if(!new URLSearchParams(location.search).has('code')&&!new URLSearchParams(location.search).has('error'))return;
  $('#account-box').open=true;renderLinkedAccount('Confirming Lichess sign-in…');
  try{const account=await completeLichessLogin();if(account){linkedAccount=account;renderLinkedAccount(`Lichess account linked: @${account.username}`);}}
  catch(e){renderLinkedAccount(e.message||'Lichess sign-in failed.');}
}
library = await cache.get('ghosts') || {};
$('#mute').textContent = muted ? '🔇' : '🔊';
$('#mute').setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
showLibrary();
setupLilGhost();
setupAccountActions();
setupOnlineRooms();
await restoreAccountCallback();
openSharedGameFromUrl();
