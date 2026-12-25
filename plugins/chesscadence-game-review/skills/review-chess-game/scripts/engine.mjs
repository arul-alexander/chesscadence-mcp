// Stockfish 19 (the small single-threaded WebAssembly build) as a child process that speaks UCI.
//
// The engine is not part of this plugin. The first run fetches two files of one exact version of the public npm package "stockfish"
// from registry.npmjs.org, checks each against the SHA-256 below, and keeps them in the system's folder for temporary files.
// The two files stand near the start of the package, so the download stops after about 4 MB. Nothing is sent.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createGunzip } from 'node:zlib';

const VERSION = '19.0.2';
const PACKAGE = `https://registry.npmjs.org/stockfish/-/stockfish-${VERSION}.tgz`;
const NAME = 'stockfish-19-lite-single';
const FILES = {
  [`${NAME}.js`]: '2ecba87750dc4dbd47085c1975610980f0cedba87ebab2e47a91f43ba5c3404c',
  [`${NAME}.wasm`]: 'ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de',
};
const FOLDER = path.join(os.tmpdir(), `chesscadence-stockfish-${VERSION}`);
const right = (name, data) => createHash('sha256').update(data).digest('hex') === FILES[name];
const present = () => Object.keys(FILES).every((f) => { try { return right(f, fs.readFileSync(path.join(FOLDER, f))); } catch { return false; } });

// Reads the package as it arrives and ends the download once both files are there.
// curl does the transfer, because it follows the proxy settings of the machine.
function download() {
  return new Promise((resolve, reject) => {
    const curl = spawn('curl', ['-sSfL', '--max-time', '120', PACKAGE], { stdio: ['ignore', 'pipe', 'pipe'] });
    const unzip = createGunzip(), found = {};
    let rest = Buffer.alloc(0), file = null, said = '', over = false;
    const end = (error) => { if (over) return; over = true; curl.kill(); if (error) reject(error); else resolve(found); };
    curl.on('error', () => end(new Error('curl is not available, so Stockfish could not be downloaded.')));
    curl.stderr.on('data', (d) => { said += d; });
    curl.on('close', (code) => { if (code) end(new Error(`Stockfish could not be downloaded: ${said.trim().slice(0, 200)}`)); });
    unzip.on('error', (e) => end(e));
    unzip.on('end', () => end(new Error('The package does not hold the files that were expected.')));
    unzip.on('data', (chunk) => {
      if (over) return;
      rest = Buffer.concat([rest, chunk]);
      // A tar file: a 512-byte header with the name and the size, then the content, filled up to the next 512 bytes.
      for (;;) {
        if (!file) {
          if (rest.length < 512) return;
          const name = path.posix.basename(rest.toString('utf8', 0, 100).replace(/\0.*$/s, ''));
          const size = parseInt(rest.toString('ascii', 124, 136), 8) || 0;
          file = { name, size, padded: Math.ceil(size / 512) * 512 }; rest = rest.subarray(512);
        }
        if (rest.length < file.padded) return;
        if (FILES[file.name]) {
          const data = Buffer.from(rest.subarray(0, file.size));
          if (!right(file.name, data)) return end(new Error(`${file.name} is not the file that was expected, so it was not used.`));
          found[file.name] = data;
          if (Object.keys(found).length === Object.keys(FILES).length) return end();
        }
        rest = rest.subarray(file.padded); file = null;
      }
    });
    curl.stdout.pipe(unzip);
  });
}

export async function prepare() {
  if (present()) return;
  const found = await download();
  fs.mkdirSync(FOLDER, { recursive: true });
  for (const [name, data] of Object.entries(found)) fs.writeFileSync(path.join(FOLDER, name), data);
}

export class Engine {
  constructor() {
    this.proc = spawn(process.execPath, [path.join(FOLDER, `${NAME}.js`)], { stdio: ['pipe', 'pipe', 'ignore'] });
    this.listener = null; this.fail = null;
    let text = '';
    this.proc.stdout.on('data', (d) => {
      text += d;
      for (let i; (i = text.indexOf('\n')) >= 0;) { const line = text.slice(0, i).trim(); text = text.slice(i + 1); this.listener?.(line); }
    });
    this.proc.stdin.on('error', () => {});
    this.proc.on('exit', () => this.fail?.(new Error('Stockfish stopped.')));
    this.proc.on('error', (e) => this.fail?.(e));
  }

  until(command, last, each) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.fail(new Error('Stockfish did not answer.')), 60000);
      const done = (f, x) => { clearTimeout(timer); this.listener = null; this.fail = null; f(x); };
      this.fail = (e) => done(reject, e);
      this.listener = (line) => { each?.(line); if (line.startsWith(last)) done(resolve, line); };
      this.proc.stdin.write(`${command}\n`);
    });
  }

  start() { return this.until('uci', 'uciok'); }

  stop() { this.fail = null; this.proc.kill(); }

  // Lines for one position, the best first: [{ cp | mate, pv }], seen from the side to move.
  async search(fen, { depth, movetime, lines = 1 }) {
    const found = [];
    this.proc.stdin.write(`ucinewgame\nsetoption name MultiPV value ${lines}\nposition fen ${fen}\n`);
    await this.until(`go depth ${depth} movetime ${movetime}`, 'bestmove', (line) => {
      const s = /^info .* score (cp|mate) (-?\d+).* pv (.+)$/.exec(line);
      if (s) { const n = +(/ multipv (\d+)/.exec(line)?.[1] || 1); found[n - 1] = { [s[1]]: +s[2], pv: s[3].trim().split(' ') }; }
    });
    return found.filter(Boolean);
  }
}
