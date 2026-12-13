const MIN_RATING = 400;
const MAX_RATING = 3000;
const PRIOR = { rating: 1400, rd: 120 };
const PRIOR_WEIGHT = 0.5;

function scaleFor(puzzle) {
  return Math.hypot(400, Math.max(0, Number(puzzle.rd) || 80));
}

export function puzzleSolveProbability(skill, puzzle) {
  const rating = Number(puzzle.rating);
  if (!Number.isFinite(rating)) return 0.5;
  return 1 / (1 + 10 ** ((rating - skill) / scaleFor(puzzle)));
}

export function updatePuzzleSkill(skill, puzzle, solved, k = 120) {
  const current = Number.isFinite(skill) ? skill : PRIOR.rating;
  const expected = puzzleSolveProbability(current, puzzle);
  const next = current + k * ((solved ? 1 : 0) - expected);
  return Math.max(MIN_RATING, Math.min(MAX_RATING, next));
}

export function estimatePuzzleSkill(results) {
  const rated = (Array.isArray(results) ? results : []).filter(item =>
    item && Number.isFinite(Number(item.rating)) && typeof item.solved === 'boolean');
  if (rated.length < 6) return null;

  const correct = rated.filter(item => item.solved).length;
  const target = correct + PRIOR_WEIGHT / 2;
  let low = MIN_RATING, high = MAX_RATING;
  for (let i = 0; i < 48; i++) {
    const skill = (low + high) / 2;
    const expected = rated.reduce((sum, puzzle) => sum + puzzleSolveProbability(skill, puzzle), 0)
      + PRIOR_WEIGHT * puzzleSolveProbability(skill, PRIOR);
    if (expected < target) low = skill;
    else high = skill;
  }

  const rating = Math.round(((low + high) / 2) / 10) * 10;
  let information = PRIOR_WEIGHT * 0.25 * (Math.LN10 / scaleFor(PRIOR)) ** 2;
  for (const puzzle of rated) {
    const probability = puzzleSolveProbability(rating, puzzle);
    information += probability * (1 - probability) * (Math.LN10 / scaleFor(puzzle)) ** 2;
  }
  const margin = Math.ceil(1.96 / Math.sqrt(information) / 50) * 50;
  return {
    rating,
    low: Math.max(MIN_RATING, rating - margin),
    high: Math.min(MAX_RATING, rating + margin),
    correct,
    sampled: rated.length
  };
}
