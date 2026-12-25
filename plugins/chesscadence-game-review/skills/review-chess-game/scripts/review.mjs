// Checks a finished chess game, or one position, with Stockfish and prints the facts as JSON.
//
//   node review.mjs game <file.pgn> [--side white|black | --player <name>] [--rating <n>] [--site chesscom|lichess] [--time blitz|rapid]
//   node review.mjs position "<FEN>" [--try e4,Nf3]
//
// Everything is computed on this machine. The only connection is the first download of Stockfish (engine.mjs).
// Every move is graded with Stockfish 19 lite at depth 12, the settings behind the typical figures in typical.json, so a game can be compared
// with them. The turning points are then checked a second time at depth 18, and one that does not hold up is dropped.
import fs from 'node:fs';
import os from 'node:os';
import { Chess } from './vendor/chess.mjs';
import { Engine, prepare } from './engine.mjs';

const GRADE = { depth: 12, movetime: 250 }, CHECK = { depth: 18, movetime: 4000 };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const TYPICAL = JSON.parse(fs.readFileSync(new URL('./typical.json', import.meta.url), 'utf8'));
const SIDE = { w: 'white', b: 'black' };
const round = (x, d = 0) => (x == null ? null : Math.round(x * 10 ** d) / 10 ** d);
const print = (x) => console.log(JSON.stringify(x, null, 1));
class Stop extends Error {}

// ---------- scores ----------
// A score from the side to move, in centipawns between -1000 and 1000, a checkmate a little beyond.
const pawns = (s) => (s.mate != null ? (s.mate > 0 ? 1100 - Math.min(s.mate, 99) : -1100 - Math.max(s.mate, -99)) : Math.max(-1000, Math.min(1000, s.cp)));
// Winning chances in percent, on the curve that Lichess publishes.
const chances = (s) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * pawns(s))) - 1);
const other = (s) => (s.mate != null ? { mate: s.mate === 0 ? 0 : -s.mate, won: s.mate === 0 } : { cp: -s.cp });
const chancesOf = (s) => (s.won ? 100 : s.mate === 0 ? 0 : chances(s));
const written = (s) => (s.won ? 'checkmate' : s.mate != null ? (s.mate > 0 ? `mate in ${s.mate}` : `gets mated in ${-s.mate}`) : `${s.cp >= 0 ? '+' : ''}${(s.cp / 100).toFixed(1)}`);

// A finished position needs no engine.
function ended(fen) {
  const c = new Chess(fen);
  if (c.isCheckmate()) return [{ mate: 0, pv: [] }];
  return c.isStalemate() || c.isInsufficientMaterial() ? [{ cp: 0, pv: [] }] : null;
}
async function evaluateAll(engines, jobs) {
  const out = new Array(jobs.length); let next = 0;
  await Promise.all(engines.map(async (engine) => { while (next < jobs.length) { const i = next++, { fen, ...how } = jobs[i]; out[i] = ended(fen) || await engine.search(fen, how); } }));
  return out;
}

// ---------- lines ----------
const material = (c, color) => c.board().flat().reduce((t, p) => t + (p ? (p.color === color ? 1 : -1) * VALUE[p.type] : 0), 0);
// An engine line in standard notation, and the material it wins or loses for one side, once the captures have stopped.
// A line that ends in the middle of an exchange gets no figure.
function line(fen, moves, color, before = fen) {
  const c = new Chess(fen), start = material(new Chess(before), color), text = []; let settled = null;
  for (const [i, u] of moves.slice(0, 8).entries()) {
    const number = +c.fen().split(' ')[5], turn = c.turn();
    const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    text.push(`${turn === 'w' ? `${number}.` : i ? '' : `${number}...`}${m.san}`);
    if (c.isCheckmate()) break;
    if (i >= 3 && !m.captured && !m.promotion && !c.inCheck()) { settled = material(c, color) - start; break; }
  }
  return text.length ? { moves: text.join(' '), materialChange: settled } : null;
}
const sanOf = (fen, u) => (u ? new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san : null);

// ---------- the game ----------
function clocksOf(pgn) {
  const all = [...pgn.matchAll(/\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/g)].map(([, h, m, s]) => +h * 3600 + +m * 60 + +s);
  return all.length ? all : null;
}
// Site and kind of time control, as far as the headers say it. Only blitz and rapid have typical figures.
function poolOf(h) {
  const where = `${h.Site || ''} ${h.Link || ''}`, site = /lichess\.org/i.test(where) ? 'lichess' : /chess\.com/i.test(where) ? 'chesscom' : null;
  const [, base, plus] = /^(\d+)(?:\+(\d+))?$/.exec(h.TimeControl || '') || [], total = base ? +base + 40 * (+plus || 0) : null;
  const time = total == null ? null : total < 180 ? 'bullet' : total < (site === 'lichess' ? 480 : 600) ? 'blitz' : total < (site === 'lichess' ? 1500 : 3600) ? 'rapid' : 'classical';
  return { site, time };
}
function typicalFor(rating, site, time) {
  const row = TYPICAL.pools[`${site}_${time}`], r = TYPICAL.ratings;
  if (!row || !(rating >= r[0] && rating <= r.at(-1))) return null;
  const i = Math.min(r.length - 2, Math.floor((rating - r[0]) / 100));
  return row[i] + ((row[i + 1] - row[i]) * (rating - r[i])) / 100;
}
const variantOf = (h) => (h.Variant && !/^(standard|chess|from position)$/i.test(h.Variant) ? h.Variant : null);
// The link that opens the game on a board. A game with a number from Chess.com or Lichess goes in by that number, and the website loads it from
// there. Many links on Chess.com hold a long id instead of a number (seen in December 2026), and the website does not know those.
// Any other game stands in the link itself, behind the #, a part that a browser does not send to a server. Clock times are left out to keep it short.
const REVIEW = 'https://chesscadence.com/?utm_source=claude_plugin&utm_medium=ai_assistant&utm_campaign=game_review#';
const KEEP = ['White', 'Black', 'Result', 'Date', 'WhiteElo', 'BlackElo', 'TimeControl'];
function reviewLink(h, moves) {
  const lichess = /lichess\.org\/(?:game\/)?([A-Za-z0-9]{8})(?:$|[/?#])/.exec(`${h.Site || ''}`), chesscom = /chess\.com\/game\/(live|daily)\/(\d{4,15})(?![\w-])/.exec(h.Link || h.Site || '');
  if (lichess) return `${REVIEW}link/lichess/any/${lichess[1]}`;
  if (chesscom) return `${REVIEW}link/chesscom/${chesscom[1]}/${chesscom[2]}`;
  if (h.FEN) return null;
  const tags = KEEP.filter((k) => known(h[k])).map((k) => `[${k} "${h[k]}"]`).join('\n'), text = moves.map((m, i) => (i % 2 ? m.san : `${i / 2 + 1}. ${m.san}`)).join(' ');
  const code = Buffer.from(`${tags}\n\n${text}${known(h.Result) ? ` ${h.Result}` : ''}`.trim(), 'utf8').toString('base64url');
  return code.length <= 8000 ? `${REVIEW}pgn/${code}` : null;
}

function readGame(file) {
  // Some programs write several comments in a row or a quote inside a header. The reader of moves accepts neither.
  const pgn = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').trim().replace(/\}\s*\{/g, ' ')
    .replace(/^(\s*\[\w+\s+")(.*)("\]\s*)$/gm, (_, a, v, z) => a + v.replace(/\\"/g, '').replace(/"/g, "'") + z), c = new Chess();
  if ((pgn.match(/^\[Event /gm) || []).length > 1) throw new Stop('This file holds more than one game. Give one game at a time.');
  const variant = variantOf(Object.fromEntries([...pgn.matchAll(/^\[(\w+) "(.*)"\]/gm)].map(([, k, v]) => [k, v])));
  if (variant) throw new Stop(`This is a game of ${variant}. Only standard chess can be checked.`);
  try { c.loadPgn(pgn); } catch (e) { throw new Stop(`The moves could not be read: ${String(e.message || e).slice(0, 200)}`); }
  if (c.history().length < 2) throw new Stop('There are no moves in this file.');
  return { pgn, c };
}

async function reviewGame(file, opts) {
  const { pgn, c } = readGame(file), h = c.getHeaders(), moves = c.history({ verbose: true }), link = reviewLink(h, moves);
  const named = opts.player && ['White', 'Black'].find((k) => (h[k] || '').toLowerCase() === opts.player.toLowerCase());
  if (opts.player && !named) throw new Stop(`"${opts.player}" is not a player of this game. White: ${h.White || 'not given'}, Black: ${h.Black || 'not given'}.`);
  if (opts.side && !['white', 'black'].includes(opts.side)) throw new Stop('The side is white or black.');
  const me = named ? named[0].toLowerCase() : opts.side ? opts.side[0] : null;

  let engines;
  try { await prepare(); engines = await open(moves.length); }
  catch (e) { return print({ error: 'engine_unavailable', why: e.message, fullReview: link }); }
  try {
    const fens = [moves[0].before, ...moves.map((m) => m.after)];
    const evals = (await evaluateAll(engines, fens.map((fen) => ({ fen, ...GRADE })))).map((x) => x[0]);
    const clocks = clocksOf(pgn), timed = clocks?.length === moves.length ? clocks : null, plus = +(/\+(\d+)$/.exec(h.TimeControl || '')?.[1] || 0);
    const graded = moves.map((m, i) => {
      const before = evals[i], after = other(evals[i + 1]), was = chancesOf(before), is = chancesOf(after), drop = Math.max(0, was - is), best = before.pv[0], same = best === m.lan;
      const grade = same || drop < 5 ? null : was >= 80 && is < 60 && drop >= 10 ? 'missed win' : drop < 10 ? 'inaccuracy' : drop < 20 ? 'mistake' : 'blunder';
      // A move that lets the other side force checkmate within three moves can cost few points in a lost position, and is still the one to see.
      const intoMate = !same && before.mate == null && after.mate < 0 && after.mate >= (before.cp > -1000 ? -3 : -1) ? -after.mate : null;
      const spent = timed && i >= 2 ? Math.max(0, timed[i - 2] + plus - timed[i]) : null;
      return { i, color: m.color, name: `${m.before.split(' ')[5]}${m.color === 'w' ? '.' : '...'}${m.san}`, grade, drop, was, is, mateMissed: !same && before.mate === 1 && !after.won, intoMate, spent };
    });

    // The costliest moves of the side that asked, or of both, looked at again with more depth.
    const special = (m) => m.mateMissed || m.intoMate, weight = (m) => Math.max(m.drop, special(m) ? 15 : 0);
    const first = graded.filter((m) => (!me || m.color === me) && weight(m) >= 10).sort((a, b) => weight(b) - weight(a) || a.i - b.i).slice(0, 5);
    const again = await evaluateAll(engines, first.flatMap((m) => [{ fen: fens[m.i], ...CHECK }, { fen: fens[m.i + 1], ...CHECK }]));
    const turning = first.map((m, k) => {
      const before = again[2 * k][0], reply = again[2 * k + 1][0], after = other(reply), was = chancesOf(before), is = chancesOf(after), move = moves[m.i], best = before.pv[0];
      if (best === move.lan || (was - is < 7 && !special(m))) return null;
      // Taking back is not winning material: the count starts before the capture that this move may answer.
      const base = m.i && moves[m.i - 1].captured ? moves[m.i - 1].before : move.before;
      return {
        move: m.name, by: SIDE[m.color], grade: m.mateMissed ? 'missed checkmate in one' : m.intoMate ? `allowed checkmate in ${m.intoMate}` : m.grade, positionBefore: move.before,
        chancesBefore: round(was), chancesAfter: round(is), valueBefore: written(before), valueAfter: written(after),
        better: sanOf(move.before, best), betterLine: line(move.before, before.pv, m.color, base),
        whatItAllowed: sanOf(move.after, reply.pv[0]), playedLine: line(move.before, [move.lan, ...reply.pv], m.color, base),
        secondsSpent: round(m.spent), cost: was - is, weight: Math.max(was - is, special(m) ? 15 : 0), order: m.i,
      };
    }).filter(Boolean).sort((a, b) => b.weight - a.weight).slice(0, 3).sort((a, b) => a.order - b.order).map(({ cost, weight: _, order, ...t }) => ({ ...t, chancesLost: round(Math.max(0, cost)) }));

    const pool = { ...poolOf(h) }; if (opts.site) pool.site = opts.site; if (opts.time) pool.time = opts.time;
    const total = (color) => {
      const own = graded.filter((m) => m.color === color && !(m.i < 4 && m.drop < 5)), n = (...g) => own.filter((m) => g.includes(m.grade)).length;
      const rating = (color === me && opts.rating) || +h[color === 'w' ? 'WhiteElo' : 'BlackElo'] || null, blunders = n('blunder', 'missed win');
      const t = typicalFor(rating, pool.site, pool.time), up = t && typicalFor(rating + 200, pool.site, pool.time);
      return {
        name: known(h[color === 'w' ? 'White' : 'Black']), rating, movesChecked: own.length, blundersAndMissedWins: blunders, mistakes: n('mistake'), inaccuracies: n('inaccuracy'),
        typicalAtThisRating: t ? { rating, blundersPer100Moves: round(t, 1), inThisManyMoves: round((t * own.length) / 100, 1), at200PointsHigher: up ? round((up * own.length) / 100, 1) : null } : null,
      };
    };
    print({
      result: known(h.Result) || null, ending: c.isCheckmate() ? 'checkmate' : c.isStalemate() ? 'stalemate' : known(h.Termination), opening: known(h.Opening), site: pool.site, timeControl: pool.time,
      sideAsked: me ? SIDE[me] : null, white: total('w'), black: total('b'), turningPoints: turning,
      typicalFigures: { source: TYPICAL.source, date: TYPICAL.date, url: `${TYPICAL.url}?utm_source=claude_plugin&utm_medium=ai_assistant&utm_campaign=typical_figures` },
      engine: 'Stockfish 19 lite, every move at depth 12, turning points again at up to depth 18', fullReview: link,
    });
  } finally { for (const e of engines) e.stop(); }
}
const known = (v) => (v && !/^[?.*\s]*$/.test(v) ? v : null);

// ---------- one position ----------
async function reviewPosition(fen, opts) {
  let c; try { c = new Chess(fen); } catch (e) { throw new Stop(`That is not a legal position: ${e.message}`); }
  const over = ended(fen);
  if (over) return print({ position: fen, over: over[0].mate === 0 ? 'checkmate' : 'draw' });
  const color = c.turn(), tried = (opts.try || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 4).map((san) => { try { const k = new Chess(fen), m = k.move(san); return { san: m.san, lan: m.lan, after: k.fen() }; } catch { return { san, legal: false }; } });
  let engines;
  try { await prepare(); engines = await open(4); } catch (e) { return print({ error: 'engine_unavailable', why: e.message }); }
  try {
    const legal = tried.filter((t) => t.after), [best, ...rest] = await evaluateAll(engines, [{ fen, ...CHECK, lines: 3 }, ...legal.map((t) => ({ fen: t.after, ...CHECK }))]);
    const about = (s, l) => ({ value: written(s), chances: round(chancesOf(s)), line: l });
    print({
      position: fen, sideToMove: SIDE[color], inCheck: c.inCheck(), materialAhead: material(c, color),
      best: best.map((s) => ({ move: sanOf(fen, s.pv[0]), ...about(s, line(fen, s.pv, color)) })),
      tried: tried.map((t) => { if (!t.after) return { move: t.san, legal: false }; const s = rest[legal.indexOf(t)][0]; return { move: t.san, legal: true, ...about(other(s), line(fen, [t.lan, ...s.pv], color)), answer: sanOf(t.after, s.pv[0]) }; }),
      engine: 'Stockfish 19 lite, up to depth 18',
    });
  } finally { for (const e of engines) e.stop(); }
}

async function open(jobs) {
  const engines = Array.from({ length: Math.max(1, Math.min(4, jobs, os.availableParallelism())) }, () => new Engine());
  try { await Promise.all(engines.map((e) => e.start())); } catch (e) { for (const x of engines) x.stop(); throw e; }
  return engines;
}

// ---------- start ----------
const [what, input, ...rest] = process.argv.slice(2), opts = {};
for (let i = 0; i < rest.length; i += 2) opts[rest[i].replace(/^--/, '')] = rest[i + 1];
if (opts.rating) opts.rating = Number(opts.rating);
if (opts.side) opts.side = opts.side.toLowerCase();
try {
  if (what === 'game' && input) await reviewGame(input, opts);
  else if (what === 'position' && input) await reviewPosition(input, opts);
  else throw new Stop('Usage: node review.mjs game <file.pgn> [--side white|black] or node review.mjs position "<FEN>" [--try e4,Nf3]');
} catch (e) { print({ error: e instanceof Stop ? 'input' : 'failed', why: e.message }); process.exitCode = 1; }
