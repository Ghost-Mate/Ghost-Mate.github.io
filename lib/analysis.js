import { Chess } from './chess.js';

// Rebuild the recorded game from its notation so analysis never depends on
// mutable UI state or a move object that may no longer be present.
export function replaySans(sans) {
  let position = new Chess();
  const positions = [position], moves = [], notation = [];
  for (let i = 0; i < sans.length; i++) {
    const san = String(sans[i] || '').replace(/^\d+\.\s*/, '').trim();
    const color = position.turn, move = san && position.fromSan(san);
    if (!move) throw new Error(`Could not replay move ${i + 1}: ${san || '(empty notation)'}`);
    notation.push(position.san(move));
    move.color = color; move.uci = position.uci(move); move.san = notation[i];
    moves.push(move);
    position = position.play(move);
    positions.push(position);
  }
  return { positions, moves, notation };
}

const cp = score => score?.mate !== undefined
  ? score.mate === 0 ? (score.winner === 'w' ? 10000 : -10000) : Math.sign(score.mate) * (10000 - Math.abs(score.mate) * 10)
  : Math.max(-10000, Math.min(10000, score?.cp || 0));
const winPct = score => score?.mate !== undefined ? (cp(score) > 0 ? 100 : 0) : 100 / (1 + Math.exp(-0.00368208 * cp(score)));
const accuracy = loss => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
const scoreText = score => score?.mate !== undefined
  ? `${score.winner === 'w' ? '+' : score.winner === 'b' ? '−' : score.mate > 0 ? '+' : '−'}M${Math.abs(score.mate)}`
  : `${score?.cp > 0 ? '+' : ''}${((score?.cp || 0) / 100).toFixed(2)}`;

export function classifyReview(review, evaluations, openingBook) {
  const results = review.moves.map((move, i) => {
    if (!move || !Number.isInteger(move.from) || !Number.isInteger(move.to)) throw new Error(`Analysis found an invalid recorded move at ply ${i + 1}.`);
    const pos = review.positions[i], after = review.positions[i + 1], beforeEval = evaluations[i], afterEval = evaluations[i + 1];
    const beforeScore = beforeEval?.lines?.[0]?.score || beforeEval?.score || { cp: 0 };
    const playedScore = afterEval?.lines?.[0]?.score || afterEval?.score || { cp: 0 };
    const sideSign = move.color === 'w' ? 1 : -1;
    const moverWin = score => sideSign > 0 ? winPct(score) : 100 - winPct(score);
    const candidates = (beforeEval?.lines || []).slice(0, 3).map(line => {
      const m = line.pv?.[0] && pos.fromUci(line.pv[0]);
      if (!m) return null;
      let cursor = pos; const pvSan = [];
      for (const token of (line.pv || []).slice(0, 8)) {
        const next = cursor.fromUci(token);
        if (!next) break;
        pvSan.push(cursor.san(next));
        cursor = cursor.play(next);
      }
      return { uci: pos.uci(m), san: pos.san(m), score: line.score, text: `${pos.san(m)} ${scoreText(line.score)}`, pvText: pvSan.join(' ') };
    }).filter(Boolean);
    const best = candidates[0], matchesBest = !!best && best.uci === move.uci;
    const loss = matchesBest ? 0 : Math.max(0, moverWin(beforeScore) - moverWin(playedScore));
    const cpLoss = matchesBest ? 0 : Math.min(1000, Math.max(0, sideSign * (cp(beforeScore) - cp(playedScore))));
    const hit = openingBook?.get(after.key());
    const secondGap = candidates[1] ? moverWin(beforeScore) - moverWin(candidates[1].score) : 0;
    let grade;
    if (matchesBest && hit?.name) grade = 'book';
    else if (!matchesBest && moverWin(beforeScore) >= 95 && moverWin(playedScore) < 50) grade = 'miss';
    else if (matchesBest && best?.score?.mate !== undefined && secondGap >= 10) grade = 'brilliant';
    else if (matchesBest && secondGap >= 10) grade = 'great';
    else if (matchesBest) grade = 'best';
    else if (loss < 2) grade = 'excellent';
    else if (loss < 5) grade = 'good';
    else if (loss < 10) grade = 'inaccuracy';
    else if (loss < 20) grade = 'mistake';
    else grade = 'blunder';
    let explanation;
    if (grade === 'book') explanation = `A familiar opening move${hit.eco ? ` from ${hit.eco} · ${hit.name}` : `: ${hit.name}`}.`;
    else if (grade === 'miss') explanation = `You let a winning chance slip. ${best?.san || 'The engine’s top move'} kept a clear advantage.`;
    else if (matchesBest) explanation = `${grade === 'brilliant' ? 'Brilliant! The top line forces mate.' : grade === 'great' ? 'A standout find!' : 'You found the engine’s top move.'} ${best?.san || move.san} keeps the position on track.`;
    else if (loss >= 5) explanation = `The engine preferred ${best?.san || 'another move'}. This move gave up about ${loss.toFixed(1)} percentage points of winning chances.`;
    else explanation = `A close choice. ${best?.san || 'The top engine line'} was a little more precise.`;
    return { move, side: move.color, grade, loss, cpLoss, accuracy: accuracy(loss), beforeScore, playedScore,
      scoreText: scoreText(playedScore), bestSan: best?.san || '—', candidates, explanation,
      depth: beforeEval?.depth || beforeEval?.lines?.[0]?.depth || 0 };
  });
  const side = color => {
    const moves = results.filter(r => r.side === color);
    const counts = Object.fromEntries(['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'].map(k => [k, moves.filter(r => r.grade === k).length]));
    if (!moves.length) return { accuracy: null, acpl: null, counts };
    const mean = moves.reduce((n, r) => n + r.accuracy, 0) / moves.length;
    const harmonic = moves.length / moves.reduce((n, r) => n + 1 / Math.max(1, r.accuracy), 0);
    return { accuracy: (mean + harmonic) / 2, acpl: moves.reduce((n, r) => n + r.cpLoss, 0) / moves.length, counts };
  };
  let opening = null;
  for (const position of review.positions) { const found = openingBook?.get(position.key()); if (found?.name) opening = found; }
  return { moves: results, positions: review.positions, white: side('w'), black: side('b'), opening };
}
