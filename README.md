# 👻 Ghost Friend
Play a ghost of any Chess.com or Lichess player, built from their public games.

## Run on your computer
1. Engine: if `engine/` has no `.wasm` file, run `get-engine.bat` (Windows) or `sh get-engine.sh`, or copy the two files from your old project.
2. In this folder: `python -m http.server`
3. Open http://localhost:8000  (opening index.html directly will not work).

## Put it online
Upload the whole folder (with the engine files) to GitHub Pages or any HTTPS host.

Ghost libraries are saved only in each visitor's browser.
