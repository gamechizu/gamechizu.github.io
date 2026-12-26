// Chizu leaderboard API: a Cloudflare Worker with a D1 database. See ../README.md.
//   POST /start         {board, player}             -> {token}        (when a game starts)
//   POST /stop          {token, player}             -> {ms}           (the last answer is given: the clock stops)
//   POST /finish        {token, player, name, pts}  -> {best, rank, total, ms, improved, day, week, month: {rank, total}}
//   GET  /board?b=<board>[&limit=50][&period=day|week|month] -> {board, max, rows: [{name, tag, pts, max, ms}]}  (no period: all time)
// The daily challenge (board "daily") counts only each player's first result of the day, and has only
// today's board: its /finish answers {best, rank, total, ms, improved, first, day} and /board is always today.
//   POST /admin/delete  {tag, name?, board?}        (header "Authorization: Bearer <ADMIN_KEY>")
// Errors come back as {error: "<code>"} with status 400 (401 for admin, 404 for unknown paths).
import BOARDS from './boards.json';
import { badName } from './badwords.js';

const PLAYER = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_RUN_MS = 6 * 3600e3; // a game must be finished within 6 hours
const DAILY = 'daily';
const isBoard = b => typeof b === 'string' && Object.hasOwn(BOARDS, b);

export default {
  async fetch(req, env) {
    // only the game's own pages may call the API from a browser (ORIGINS in wrangler.toml)
    const origin = req.headers.get('Origin') || '';
    const cors = (env.ORIGINS || '').split(',').map(s => s.trim()).includes(origin)
      ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', Vary: 'Origin' }
      : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);
    try {
      let r = { error: 'not_found', status: 404 };
      if (req.method === 'GET' && url.pathname === '/board') r = await board(url, env);
      else if (req.method === 'POST') {
        const body = await req.json().catch(() => null);
        if (!body || typeof body !== 'object') r = { error: 'bad_request' };
        else if (url.pathname === '/start') r = await start(body, env);
        else if (url.pathname === '/stop') r = await stop(body, env);
        else if (url.pathname === '/finish') r = await finish(body, env);
        else if (url.pathname === '/admin/delete') r = await adminDelete(req, body, env);
      }
      const { status, ...out } = r;
      return json(out, r.error ? status || 400 : 200, cors);
    } catch (e) {
      console.error(e);
      return json({ error: 'server' }, 500, cors);
    }
  },
};

function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });
}

// the code after the name: 4 hex characters from the player ID and a secret key, so it cannot be chosen
async function tagOf(player, env) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(env.TAG_SALT || 'local-dev'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(player)));
  return [...sig.slice(0, 2)].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

// 1 to 12 characters, no control characters, no "#" (it would look like a tag), no bad words
function cleanName(s) {
  const name = String(s ?? '').normalize('NFKC').replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim();
  const n = [...name].length;
  if (!n || n > 12) return { error: 'name_length' };
  if (name.includes('#')) return { error: 'name_chars' };
  if (badName(name)) return { error: 'name_bad' };
  return { name };
}

// the boards of today, this week (from Monday) and this month; the day changes at midnight in Hong Kong and Taiwan (UTC+8)
const dayOf = ms => new Date(ms + 8 * 3600e3).toISOString().slice(0, 10);
const mondayOf = ms => { const d = new Date(ms + 8 * 3600e3); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
const SINCE = { day: dayOf, week: mondayOf, month: ms => dayOf(ms).slice(0, 8) + '01' };
// each player's best row on board ?1 since day ?2
const PERIOD = `WITH p AS (SELECT * FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY player ORDER BY pts DESC, ms ASC, created_at ASC) AS n
  FROM day_scores WHERE board = ?1 AND day >= ?2) WHERE n = 1) `;
const periodRank = (env, period, board, player, now) => env.DB.prepare(PERIOD + `SELECT COUNT(*) AS total,
  1 + SUM(p.pts > me.pts OR (p.pts = me.pts AND p.ms < me.ms)) AS rank FROM p, (SELECT pts, ms FROM p WHERE player = ?3) AS me`)
  .bind(board, SINCE[period](now), player).first();

async function start({ board, player }, env) {
  if (!isBoard(board)) return { error: 'board' };
  if (!PLAYER.test(player || '')) return { error: 'player' };
  const token = crypto.randomUUID(), now = Date.now();
  await env.DB.prepare('INSERT INTO runs (token, board, player, started_at) VALUES (?1, ?2, ?3, ?4)').bind(token, board, player, now).run();
  // now and then, clear runs that can no longer be finished
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM runs WHERE started_at < ?1').bind(now - MAX_RUN_MS).run();
  return { token };
}

// The game is over, but its result comes later: the player may still have to type a nickname.
// runs.used keeps the answer time as a negative number until then (see schema.sql); only the first stop counts.
async function stopClock(run, env) {
  if (run.used < 0) return -run.used;
  const ms = Math.max(1, Date.now() - run.started_at);
  await env.DB.prepare('UPDATE runs SET used = ?1 WHERE token = ?2 AND used = 0').bind(-ms, run.token).run();
  return ms;
}

async function stop({ token, player }, env) {
  const run = await env.DB.prepare('SELECT * FROM runs WHERE token = ?1').bind(String(token || '')).first();
  if (!run || run.player !== player) return { error: 'token' };
  if (run.used > 0) return { error: 'used' };
  return { ms: await stopClock(run, env) };
}

async function finish({ token, player, name, pts }, env) {
  const run = await env.DB.prepare('SELECT * FROM runs WHERE token = ?1').bind(String(token || '')).first();
  if (!run || run.player !== player) return { error: 'token' };
  if (run.used > 0) return { error: 'used' };
  const now = Date.now(), ms = run.used < 0 ? -run.used : now - run.started_at, max = BOARDS[run.board];
  if (now - run.started_at > MAX_RUN_MS) return { error: 'expired' };
  if (!Number.isInteger(pts) || pts < 0 || pts > max) return { error: 'score' };
  const nm = cleanName(name);
  if (nm.error) { await stopClock(run, env); return nm; } // the time to think of another name does not count
  const tag = await tagOf(player, env);
  if (run.board === DAILY) return finishDaily(run, player, nm.name, tag, pts, max, ms, now, env);
  await env.DB.batch([
    env.DB.prepare('UPDATE runs SET used = 1 WHERE token = ?1').bind(token),
    // keep only the player's best: a higher score, or the same score in less time
    env.DB.prepare(`INSERT INTO scores (board, player, name, tag, pts, max, ms, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
      ON CONFLICT (board, player) DO UPDATE SET pts = excluded.pts, ms = excluded.ms, max = excluded.max, created_at = excluded.created_at
      WHERE excluded.pts > scores.pts OR (excluded.pts = scores.pts AND excluded.ms < scores.ms)`)
      .bind(run.board, player, nm.name, tag, pts, max, ms, now),
    // the same for today
    env.DB.prepare(`INSERT INTO day_scores (board, day, player, name, tag, pts, max, ms, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
      ON CONFLICT (board, day, player) DO UPDATE SET pts = excluded.pts, ms = excluded.ms, max = excluded.max, created_at = excluded.created_at
      WHERE excluded.pts > day_scores.pts OR (excluded.pts = day_scores.pts AND excluded.ms < day_scores.ms)`)
      .bind(run.board, dayOf(now), player, nm.name, tag, pts, max, ms, now),
    // the name always follows the latest one the player used, on every board
    env.DB.prepare('UPDATE scores SET name = ?1 WHERE player = ?2 AND name <> ?1').bind(nm.name, player),
    env.DB.prepare('UPDATE day_scores SET name = ?1 WHERE player = ?2 AND name <> ?1').bind(nm.name, player),
  ]);
  const best = await env.DB.prepare('SELECT name, tag, pts, max, ms FROM scores WHERE board = ?1 AND player = ?2').bind(run.board, player).first();
  const { rank } = await env.DB.prepare('SELECT COUNT(*) + 1 AS rank FROM scores WHERE board = ?1 AND (pts > ?2 OR (pts = ?2 AND ms < ?3))')
    .bind(run.board, best.pts, best.ms).first();
  const { total } = await env.DB.prepare('SELECT COUNT(*) AS total FROM scores WHERE board = ?1').bind(run.board).first();
  const [day, week, month] = await Promise.all(['day', 'week', 'month'].map(p => periodRank(env, p, run.board, player, now)));
  return { board: run.board, ms, improved: best.pts === pts && best.ms === ms, best, rank, total, day, week, month };
}

// the daily challenge: today's puzzle only (a game started yesterday no longer counts), first result only
async function finishDaily(run, player, name, tag, pts, max, ms, now, env) {
  const day = dayOf(now);
  if (dayOf(run.started_at) !== day) return { error: 'expired' };
  const [, first] = await env.DB.batch([
    env.DB.prepare('UPDATE runs SET used = 1 WHERE token = ?1').bind(run.token),
    env.DB.prepare(`INSERT INTO day_scores (board, day, player, name, tag, pts, max, ms, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
      ON CONFLICT (board, day, player) DO NOTHING`).bind(DAILY, day, player, name, tag, pts, max, ms, now),
    env.DB.prepare('UPDATE scores SET name = ?1 WHERE player = ?2 AND name <> ?1').bind(name, player),
    env.DB.prepare('UPDATE day_scores SET name = ?1 WHERE player = ?2 AND name <> ?1').bind(name, player),
  ]);
  const best = await env.DB.prepare('SELECT name, tag, pts, max, ms FROM day_scores WHERE board = ?1 AND day = ?2 AND player = ?3').bind(DAILY, day, player).first();
  const today = await periodRank(env, 'day', DAILY, player, now);
  return { board: DAILY, ms, improved: false, first: first.meta.changes === 1, best, rank: today.rank, total: today.total, day: today };
}

async function board(url, env) {
  const b = url.searchParams.get('b');
  if (!isBoard(b)) return { error: 'board' };
  const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit'), 10) || 50, 1), 100);
  const period = b === DAILY ? 'day' : url.searchParams.get('period');
  if (period && !Object.hasOwn(SINCE, period)) return { error: 'period' };
  const { results } = await (period
    ? env.DB.prepare(PERIOD + 'SELECT name, tag, pts, max, ms FROM p ORDER BY pts DESC, ms ASC, created_at ASC LIMIT ?3').bind(b, SINCE[period](Date.now()), limit)
    : env.DB.prepare('SELECT name, tag, pts, max, ms FROM scores WHERE board = ?1 ORDER BY pts DESC, ms ASC, created_at ASC LIMIT ?2').bind(b, limit)).all();
  return { board: b, max: BOARDS[b], rows: results };
}

// delete a player's rows by tag (and name and board, to be precise); for the site owner only
async function adminDelete(req, { tag, name, board }, env) {
  if (!env.ADMIN_KEY || req.headers.get('Authorization') !== 'Bearer ' + env.ADMIN_KEY) return { error: 'auth', status: 401 };
  if (typeof tag !== 'string' || !/^[0-9A-Fa-f]{4}$/.test(tag)) return { error: 'tag' };
  let sql = ' WHERE tag = ?1';
  const args = [tag.toUpperCase()];
  if (name) { args.push(String(name)); sql += ` AND name = ?${args.length}`; }
  if (board) { args.push(String(board)); sql += ` AND board = ?${args.length}`; }
  // today's and this month's rows go too; the answer counts the all-time rows
  const [r] = await env.DB.batch(['scores', 'day_scores'].map(t => env.DB.prepare('DELETE FROM ' + t + sql).bind(...args)));
  return { deleted: r.meta.changes };
}
