// Original Staunton-style SVG pieces drawn for Free Review.
const base = '<path d="M11 36h23a2 2 0 012 2v2H9v-2a2 2 0 012-2z"/>';
const collar = y => `<rect x="14" y="${y}" width="17" height="4" rx="2"/>`;
const SHAPE = {
  p: `<path d="M19 20c0 8-6 9-6 16h19c0-7-6-8-6-16z"/>${collar(18)}<circle cx="22.5" cy="13" r="7"/>`,
  r: `<path d="M15 18h15l2 18H13z"/><path d="M11 7h6v4h3V7h5v4h3V7h6v10l-3 3H14l-3-3z"/>`,
  n: `<path d="M13 36c0-9 9-10 9-16l-6 4c-4 3-9 0-7-4l8-9 1-6 5 4c10 1 14 10 12 27z"/><circle class="d" cx="19" cy="14" r="1.6"/><path class="l" d="M28 14c4 4 5 10 4 17"/>`,
  b: `<path d="M18 27h9l4 9H14z"/>${collar(26)}<path d="M22.5 8c6 4 9 9 8 13-1 4-4 6-8 6s-7-2-8-6c-1-4 2-9 8-13z"/><circle cx="22.5" cy="6.5" r="3"/><path class="l" d="M25.5 13l-5 7"/>`,
  q: `<path d="M14 36l1-8-7-17 9 9 2-13 3.500 12 3.500-12 2 13 9-9-7 17 1 8z"/>${collar(29)}<circle cx="8" cy="10" r="3"/><circle cx="18.500" cy="6.500" r="3"/><circle cx="27" cy="6.500" r="3"/><circle cx="37" cy="10" r="3"/>`,
  k: `<path d="M20.500 3h4v4h4v4h-4v7h-4v-7h-4V7h4z"/><path d="M14 36l1-7c-9-7-7-15 0-15 4 0 6 2 7.500 5 1.500-3 3.500-5 7.500-5 7 0 9 8 0 15l1 7z"/>${collar(28)}`
};
export const pieceSvg = p => `<svg viewBox="0 0 45 45" aria-label="${p}">${SHAPE[p.toLowerCase()]}${base}</svg>`;
