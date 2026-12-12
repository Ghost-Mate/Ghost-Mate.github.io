// Stockfish WASM in Web Workers, with a position queue supporting pause / resume / cancel.
export const ENGINE_FILE = 'engine/stockfish-19-lite-single.js';

export class Engine {
  constructor(url = ENGINE_FILE) { this.url = url; this.handler = null; this.fail = null; }
  async init(multipv) {
    this.worker = new Worker(this.url);
    this.worker.onmessage = e => String(e.data).split('\n').forEach(l => this.handler?.(l));
    this.worker.onerror = e => { e.preventDefault?.(); this.fail?.(new Error('Stockfish could not start. Run get-engine (see README), then reload the extension.')); };
    await this.wait('uci', 'uciok');
    this.send(`setoption name MultiPV value ${multipv}`);
    this.send('setoption name Hash value 32');
    await this.wait('isready', 'readyok');
  }
  send(c) { this.worker.postMessage(c); }
  wait(cmd, token) {
    return new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('Stockfish did not respond. Check the engine/ folder (see README).')), 30000);
      this.fail = e => { clearTimeout(t); rej(e); };
      this.handler = l => { if (l === token) { clearTimeout(t); res(); } };
      this.send(cmd);
    });
  }
  // Resolves {depth, lines} with scores from White's view, or null if stopped early.
  analyse(fen, depth, onInfo, movetime = 0) {
    const sign = fen.split(' ')[1] === 'w' ? 1 : -1, lines = [];
    this.stopped = false;
    return new Promise((res, rej) => {
      this.fail = rej;
      this.handler = l => {
        const m = l.match(/^info .*?\bdepth (\d+).*?(?:multipv (\d+) )?.*?score (cp|mate) (-?\d+)( lowerbound| upperbound)?.*? pv (.+)$/);
        if (m && !m[5]) {
          const n = +(l.match(/ multipv (\d+)/)?.[1] || 1) - 1;
          lines[n] = { depth: +m[1], score: { [m[3]]: +m[4] * sign }, pv: m[6].trim().split(/\s+/) };
          if (n === 0) onInfo?.(lines[0]);
        } else if (l.startsWith('bestmove')) {
          this.handler = null;
          res(this.stopped || !lines[0] ? null : { depth: lines[0].depth, lines: lines.filter(Boolean) });
        }
      };
      this.send('position fen ' + fen);
      this.send(`go depth ${depth}` + (movetime ? ` movetime ${movetime}` : ''));
    });
  }
  stop() { this.stopped = true; this.send('stop'); }
  quit() { this.worker?.terminate(); this.handler = null; }
}

const terminal = pos => pos.moves().length ? null
  : { depth: 0, lines: [], score: pos.inCheck() ? { mate: 0, winner: pos.turn === 'w' ? 'b' : 'w' } : { cp: 0 } };

export class Analysis {
  constructor({ positions, depth, multipv, threads, movetime = 0, cache, onProgress, engineUrl }) {
    Object.assign(this, { positions, depth, multipv, threads, movetime, cache, onProgress, engineUrl });
    this.results = new Array(positions.length); this.engines = []; this.paused = false; this.cancelled = false;
  }
  async run() {
    const queue = this.positions.map((_, i) => i);
    let done = 0;
    const tick = () => this.onProgress?.(++done, this.positions.length);
    const work = async () => {
      let engine;
      while (queue.length && !this.cancelled) {
        if (this.paused) { await new Promise(r => setTimeout(r, 150)); continue; }
        const i = queue.shift(), pos = this.positions[i];
        const key = `${pos.fen()}|${this.depth}|${this.multipv}|${this.movetime}|sf19lite`;
        let r = terminal(pos) || await this.cache?.get(key);
        if (!r) {
          if (!engine) {
            engine = new Engine(this.engineUrl); this.engines.push(engine);
            await engine.init(this.multipv);
            if (this.paused || this.cancelled) { queue.unshift(i); continue; }
          }
          r = await engine.analyse(pos.fen(), this.depth, null, this.movetime);
          if (!r) { if (this.cancelled) break; if (!engine.stopped) throw new Error('Engine returned no evaluation.'); queue.unshift(i); continue; }
          await this.cache?.set(key, r);
        }
        this.results[i] = r; tick();
      }
    };
    try { await Promise.all(Array.from({ length: this.threads }, work)); }
    finally { this.engines.forEach(e => e.quit()); }
    return this.cancelled ? null : this.results;
  }
  pause() { this.paused = true; this.engines.forEach(e => e.handler && e.stop()); }
  resume() { this.paused = false; }
  cancel() { this.cancelled = true; this.engines.forEach(e => e.quit()); }
}
