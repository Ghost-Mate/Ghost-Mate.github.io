# GhostMate

GhostMate is an independent chess site for turning a player's public games into a personal rematch. Build a local rival from Chess.com or Lichess games, play against their learned tendencies, review the match move by move with Stockfish, or work through a short tactical challenge.

**Live site:** [ghost-mate.github.io](https://ghost-mate.github.io/)  
**Share preview:** custom GhostMate card is available to link-preview crawlers at [`social-preview.png`](https://ghost-mate.github.io/social-preview.png).  
**Repository:** [Ghost-Mate/Ghost-Mate.github.io](https://github.com/Ghost-Mate/Ghost-Mate.github.io)
**Pre-redesign backup:** [backup/pre-redesign-2026-12-13](https://github.com/Ghost-Mate/Ghost-Mate.github.io/tree/backup/pre-redesign-2026-12-13)

## Features

- Create an opponent from public Chess.com or Lichess games.
- See the player's profile image when the platform provides one.
- Play a local match against the opponent's learned opening and move tendencies.
- Review completed games on the board, move by move, with engine evaluations, best lines, move grades, approximate accuracy, an evaluation graph, and a control to show the engine’s best move before each played move.
- Get engine-grounded coaching reactions during play and move review. Drag Lil Ghost around the screen, click for Dance or Remove, and hear position-aware comments based on real move evaluations.
- Try **Guess your Elo** with 10 or 15 tactical puzzles. The result is a rough puzzle-skill estimate with a range, not a prediction of a Chess.com or Lichess game rating.
- Draw and toggle colored arrows on desktop by right-click dragging across the board. Shift, Ctrl, and Alt select red, blue, and gold. Both chessboards support pointer, touch, and keyboard controls in a responsive dark interface.
- Keep saved GhostMates, preferences, and recent puzzle history in this browser.

## Privacy and external services

- GhostMate saves generated opponent profiles, match records, preferences, recent puzzle history, and some engine evaluations in browser storage. It has no GhostMate account service or project database. See the [Privacy page](https://ghost-mate.github.io/privacy.html).
- Public game data and profile images are requested from Chess.com or Lichess when a visitor creates a GhostMate. Availability depends on each platform's public endpoints and rate limits.
- Stockfish analysis runs in the browser using the included engine files.
- Google Fonts are loaded from Google Fonts when a network connection is available.

## Guess your Elo

The challenge draws 10 or 15 distinct positions from a curated pool of 48 multi-move puzzles from the Lichess puzzle database. The positions span puzzle ratings from roughly 900 to 2,600 and include forks, pins, sacrifices, defensive moves, and mating lines. It starts near the middle of that range, then adjusts upcoming difficulty to unhinted results while trying to vary themes. The first move is an opponent setup move; you solve the full forced line. Your move appears on the board immediately, with clear correct/incorrect feedback and sound.

The estimate uses the puzzles’ published ratings and rating deviations with your unhinted full-line results. Recently served puzzles are avoided across visits when browser storage is available. The result reports sample accuracy and a deliberately broad uncertainty range. It estimates puzzle-solving strength on the Lichess puzzle scale; it does not predict an account, rapid, blitz, or over-the-board rating.

Puzzle positions, ratings, themes, and solution lines are from the [Lichess open puzzle database](https://database.lichess.org/#puzzles), released under CC0. The sample is curated for variety and includes popularity and rating filters.

## Credits

GhostMate uses [Stockfish.js](https://github.com/nmrugg/stockfish.js), a JavaScript and WebAssembly port of the Stockfish chess engine. Stockfish is distributed under the GNU General Public License v3.0; see the included engine distribution for its license and notices.
