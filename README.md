# GhostMate

GhostMate is a browser based chess project that turns a player's public games into a lightweight chess opponent. Play a GhostMate, review a finished game move by move with Stockfish, or try a short puzzle challenge with Lil Ghost.

**Live site:** [ghost-mate.github.io](https://ghost-mate.github.io/)  
**Repository:** [Ghost-Mate/Ghost-Mate.github.io](https://github.com/Ghost-Mate/Ghost-Mate.github.io)

## Features

- Create an opponent from public Chess.com or Lichess games.
- See the player's profile image when the platform provides one.
- Play a local match against the opponent's learned opening and move tendencies.
- Review completed games on the board, move by move, with engine evaluations, best lines, move grades, accuracy estimates, and an evaluation graph.
- Ask Lil Ghost for hints and move explanations. The animated character can be clicked or dragged, reacts to reviewed moves, and bumps away from the board so it does not cover a square.
- Try **Guess your Elo** with 10 or 15 tactical puzzles, including mating patterns and forks.
- Use the responsive interface on desktop and mobile, including dark mobile styling.
- Keep saved GhostMates in the current browser using local storage.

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

- GhostMate saves generated opponent profiles and preferences in the visitor's browser. It does not have a GhostMate account service or a project database.
- Public game data and profile images are requested from Chess.com or Lichess when a visitor creates a GhostMate. Availability depends on each platform's public endpoints and rate limits.
- Stockfish analysis runs in the browser using the included engine files.
- Google Fonts are loaded from Google Fonts when a network connection is available.

## Guess your Elo

The challenge presents 10 or 15 positions from the app's small tactical puzzle set. It includes mating patterns, knight and queen forks, and positions where a major piece can be won. Only a correct first attempt counts; using a hint removes that puzzle from the scored sample. The result shows the percentage solved among unhinted puzzles and an Elo style estimate adjusted for their labeled difficulty.

This is a small, informal feature, not a standardized rating test. Puzzle selection and difficulty labels are curated for the app and do not produce an official Chess.com, FIDE, or US Chess rating.

## Project structure

- `index.html` — page structure and accessible controls
- `app.css` — layout, board, analysis, challenge, and mobile styles
- `app.js` — application flow, chess interaction, game analysis, and puzzle challenge
- `ghost.js` — opponent behavior and game style
- `lib/chess.js` — chess rules and legal move generation
- `lib/analysis.js` — game replay and move review classification
- `lib/engine.js` — Stockfish worker interface
- `lib/puzzles.js` — puzzle positions, solutions, and challenge labels
- `lib/cache.js` — local browser storage
- `engine/` — Stockfish JavaScript and WebAssembly runtime

## AdSense placement

The home page has two visibly labeled, responsive ad placeholders: one in the hero area and one between the challenge and GhostMate collection. They do not load ad scripts or display paid ads yet.

After Google approves the site and you create responsive display ad units, replace each placeholder with its official AdSense code and the matching publisher and ad-unit IDs. Keep the **Advertisements** label and make sure ads remain clearly separate from game controls and navigation. See Google's guides for [creating display ad units](https://support.google.com/adsense/answer/9274025) and [responsive display ads](https://support.google.com/adsense/answer/9183362).

## Credits

GhostMate uses [Stockfish.js](https://github.com/nmrugg/stockfish.js), a JavaScript and WebAssembly port of the Stockfish chess engine. Stockfish is distributed under the GNU General Public License v3.0; see the included engine distribution for its license and notices.
