import { Chess } from './chess.js';

// Rebuild the recorded game from its notation so analysis never depends on
// mutable UI state or a move object that may no longer be present.
export function replaySans(sans) {
  let position = new Chess();
  const positions = [position], moves = [], notation = [];
  for (let i = 0; i < sans.length; i++) {
    const san = String(sans[i] || '').replace(/^\d+\.\s*/, '').trim();
    const move = san && position.fromSan(san);
    if (!move) throw new Error(`Could not replay move ${i + 1}: ${san || '(empty notation)'}`);
    notation.push(position.san(move));
    moves.push(move);
    position = position.play(move);
    positions.push(position);
  }
  return { positions, moves, notation };
}

