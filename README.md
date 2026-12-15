# GhostMate

GhostMate is an independent chess site for turning a player's public games into a personal rematch. Build a local rival from Chess.com or Lichess games, play against their learned tendencies, review the match move by move with Stockfish, or work through a short tactical challenge.

**Live site:** [ghost-mate.github.io](https://ghost-mate.github.io/)  
**Share preview:** Lil Ghost artwork is served to link-preview crawlers at [`lil-ghost-preview.png`](https://ghost-mate.github.io/lil-ghost-preview.png).  
**Repository:** [Ghost-Mate/Ghost-Mate.github.io](https://github.com/Ghost-Mate/Ghost-Mate.github.io)
**Pre-redesign backup:** [backup/pre-redesign-2026-12-13](https://github.com/Ghost-Mate/Ghost-Mate.github.io/tree/backup/pre-redesign-2026-12-13)

## Features

- Create an opponent from public Chess.com or Lichess games.
- Link a Lichess account with PKCE or verify control of a Chess.com public profile with a one-time location code. View available public ratings and game results in the linked profile panel. Build a rival from your public head-to-head games with a linked account.
- See the player's profile image when the platform provides one.
- Play a local match against the opponent's learned opening and move tendencies.
- Review completed games with Stockfish move grades, best lines, centipawn loss, evaluation graph, per-side accuracy and grade counts, key-moment cards, and automatic move-by-move board replay with speed controls.
- Get engine-grounded coaching reactions during play and move review. Drag Lil Ghost around the screen, click for Dance or Remove, and hear position-aware comments based on real move evaluations.
- Try **Guess your Elo** with 10 or 15 tactical puzzles. The result is a rough puzzle-skill estimate with a range, not a prediction of a Chess.com or Lichess game rating.
- Share a finished game as a read-only replay link. The game record is encoded in the link; anyone who has it can view the moves and run the local analysis.
- Draw and toggle colored arrows on desktop by right-click dragging across the board. The board keeps its original appearance. Shift, Ctrl, and Alt select red, blue, and gold.
- Keep saved GhostMates, preferences, and recent puzzle history in this browser.

## Privacy and external services

- GhostMate saves generated opponent profiles, match records, preferences, recent puzzle history, and some engine evaluations in browser storage. It has no GhostMate user-account service. See the [Privacy page](https://ghost-mate.github.io/privacy.html).
- Linked-account usernames are saved in this browser. Lichess OAuth is used only to confirm the account name; the temporary access token is revoked after confirmation. Chess.com verification checks the public profile location field and does not provide private-game access.
- Public game data and profile images are requested from Chess.com or Lichess when a visitor creates a GhostMate. Availability depends on each platform's public endpoints and rate limits.
- Stockfish analysis runs in the browser using the included engine files.
- Live online rooms use a Cloudflare Worker and Durable Objects for WebSocket matchmaking. Private invites are unlisted bearer links; public rooms appear in a separate lobby page and expire after an hour.
- Google Fonts are loaded from Google Fonts when a network connection is available.

## Abuse and traffic limits

The browser spaces out Chess.com archive requests, shares duplicate in-flight requests, and applies per-browser cooldowns to GhostMate creation, profile verification, and room actions. The Cloudflare Worker also rate-limits room creation, matchmaking connections, and lobby refreshes by source IP, and limits room messages to small chess actions. Cloudflare rate-limit counters are approximate, so these controls help with abuse but are not a guarantee against large attacks. GitHub Pages still serves the static site and applies its own usage limits; review the [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). The Worker rate limits use [Cloudflare's Rate Limiting API](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).

## Enable live rooms

The separate [Play Online page](https://ghost-mate.github.io/online.html) and Cloudflare Worker source are included. To activate matchmaking:

1. In a terminal, run `npx wrangler login`, complete Cloudflare's browser authorization, then run `npx wrangler deploy` from the `cloudflare` folder. This deploys the [Worker and Durable Object WebSocket service](https://developers.cloudflare.com/durable-objects/best-practices/websockets/).
2. Copy the deployed `workers.dev` URL into `PLAY_SERVER_URL` in `lib/online-config.js`.
3. Publish the site files to GitHub Pages. The online page will check the Worker health endpoint and enable room actions only when it is reachable.

The Worker uses Durable Objects for room coordination and Cloudflare Rate Limiting bindings configured in `cloudflare/wrangler.toml`. It needs no database key or secret in browser code. Until the Worker is deployed and its URL is set, the lobby clearly reports that matchmaking is offline.

## Guess your Elo

The challenge draws 10 or 15 distinct positions from a curated pool of 48 multi-move puzzles from the Lichess puzzle database. The positions span puzzle ratings from roughly 900 to 2,600 and include forks, pins, sacrifices, defensive moves, and mating lines. It starts near the middle of that range, then adjusts upcoming difficulty to unhinted results while trying to vary themes. The first move is an opponent setup move; you solve the full forced line. Your move appears on the board immediately, with clear correct/incorrect feedback and sound.

The estimate uses the puzzles’ published ratings and rating deviations with your unhinted full-line results. Recently served puzzles are avoided across visits when browser storage is available. The result reports sample accuracy and a deliberately broad uncertainty range. It estimates puzzle-solving strength on the Lichess puzzle scale; it does not predict an account, rapid, blitz, or over-the-board rating.

Puzzle positions, ratings, themes, and solution lines are from the [Lichess open puzzle database](https://database.lichess.org/#puzzles), released under CC0. The sample is curated for variety and includes popularity and rating filters.

## Credits

GhostMate uses [Stockfish.js](https://github.com/nmrugg/stockfish.js), a JavaScript and WebAssembly port of the Stockfish chess engine. Stockfish is distributed under the GNU General Public License v3.0; see the included engine distribution for its license and notices.

