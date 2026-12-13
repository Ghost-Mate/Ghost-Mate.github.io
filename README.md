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
- Get contextual coaching inside a game or move review. Lil Ghost no longer floats over the interface.
- Try **Guess your Elo** with 10 or 15 tactical puzzles. The result is a rough puzzle-skill estimate with a range, not a prediction of a Chess.com or Lichess game rating.
- Switch between light and dark themes, with a responsive layout and pointer, touch, and keyboard controls for both chessboards.
- Keep saved GhostMates, preferences, and recent puzzle history in this browser.

## Run locally

GhostMate is a static web app using JavaScript modules and WebAssembly. Serve the project over HTTP; opening `index.html` directly will prevent modules and the chess engine from loading.

1. Install Python 3, Node.js, or another static file server.
2. From the project directory, start a server:

   ```sh
   python -m http.server 8000
   ```

3. Open [http://localhost:8000](http://localhost:8000).

The Stockfish JavaScript and WebAssembly files are included in `engine/`. Keep both files together when copying or deploying the site.

## Deploy with GitHub Pages

1. Push the project files to the repository's `main` branch.
2. In the repository settings, enable GitHub Pages for the `main` branch and root folder if Pages is not already configured.
3. Wait for the Pages deployment to finish, then open the published site over HTTPS.

The page is static; no application server or build step is required.

## Privacy and external services

- GhostMate saves generated opponent profiles, match records, preferences, recent puzzle history, and some engine evaluations in browser storage. It has no GhostMate account service or project database. See the [Privacy page](https://ghost-mate.github.io/privacy.html).
- Public game data and profile images are requested from Chess.com or Lichess when a visitor creates a GhostMate. Availability depends on each platform's public endpoints and rate limits.
- Stockfish analysis runs in the browser using the included engine files.
- Google Fonts are loaded from Google Fonts when a network connection is available.

## Guess your Elo

The challenge draws 10 or 15 distinct positions from a curated pool of 48 multi-move puzzles from the Lichess puzzle database. The positions span puzzle ratings from roughly 900 to 2,600 and include forks, pins, sacrifices, defensive moves, and mating lines. It starts near the middle of that range, then adjusts upcoming difficulty to unhinted results while trying to vary themes. The first move is an opponent setup move; you solve the full forced line. Your move appears on the board immediately, with clear correct/incorrect feedback and sound.

The estimate uses the puzzles’ published ratings and rating deviations with your unhinted full-line results. Recently served puzzles are avoided across visits when browser storage is available. The result reports sample accuracy and a deliberately broad uncertainty range. It estimates puzzle-solving strength on the Lichess puzzle scale; it does not predict an account, rapid, blitz, or over-the-board rating.

Puzzle positions, ratings, themes, and solution lines are from the [Lichess open puzzle database](https://database.lichess.org/#puzzles), released under CC0. The sample is curated for variety and includes popularity and rating filters.

## Project structure

- `index.html` — home page structure and accessible controls
- `privacy.html` — current storage and third-party-service disclosures
- `favicon.svg` — GhostMate site icon
- `social-preview.png` and `social-preview.svg` — link preview artwork and editable vector source
- `scripts/render-social-preview.ps1` — Windows script to rebuild the PNG card
- `app.css` — chessboard, game, analysis, and challenge component styles
- `design.css` — brand system, responsive product layouts, and light/dark themes
- `theme.js` — appearance preference control
- `app.js` — application flow, chess interaction, game analysis, and puzzle challenge
- `ghost.js` — opponent behavior and game style
- `lib/chess.js` — chess rules and legal move generation
- `lib/analysis.js` — game replay and move review classification
- `lib/elo.js` — adaptive puzzle difficulty and puzzle-skill estimate
- `lib/engine.js` — Stockfish worker interface
- `lib/puzzles.js` — puzzle positions, solutions, and challenge labels
- `lib/cache.js` — local browser storage
- `engine/` — Stockfish JavaScript and WebAssembly runtime

## AdSense placement

The home page has two clearly labeled, responsive sponsored placements. They do not load ad scripts or display paid ads yet.

After Google approves the site and you create responsive display ad units, replace each placement with its official AdSense code and the matching publisher and ad-unit IDs. Keep the **Sponsored** label and make sure ads remain clearly separate from game controls and navigation. See Google's guides for [creating display ad units](https://support.google.com/adsense/answer/9274025) and [responsive display ads](https://support.google.com/adsense/answer/9183362).

## Credits

GhostMate uses [Stockfish.js](https://github.com/nmrugg/stockfish.js), a JavaScript and WebAssembly port of the Stockfish chess engine. Stockfish is distributed under the GNU General Public License v3.0; see the included engine distribution for its license and notices.
