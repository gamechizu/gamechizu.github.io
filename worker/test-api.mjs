// Run from worker/ while `npm run dev` is running: node test-api.mjs [API address]
// Plays through the API against the LOCAL database (default http://localhost:8787) and removes
// its own rows at the end. Never point it at the live API: it would add test rows there.
import fs from 'fs';

const API = process.argv[2] || 'http://localhost:8787';
const KEY = (fs.existsSync('.dev.vars') && fs.readFileSync('.dev.vars', 'utf8').match(/^ADMIN_KEY\s*=\s*"?([^"\r\n]+)/m) || [])[1];
const ORIGIN = 'http://localhost:8000';
let pass = 0, fail = 0;
const check = (ok, msg) => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', msg); };
const call = async (path, body, headers = {}) => {
  const r = await fetch(API + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ORIGIN, ...headers }, body: JSON.stringify(body) } : { headers: { Origin: ORIGIN, ...headers } });
  return { status: r.status, cors: r.headers.get('Access-Control-Allow-Origin'), ...(await r.json()) };
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const B = 'taiwan/place', A = crypto.randomUUID(), C = crypto.randomUUID();
const play = async (player, name, pts, wait = 0) => {
  const s = await call('/start', { board: B, player });
  if (wait) await sleep(wait);
  return call('/finish', { token: s.token, player, name, pts });
};

check((await call('/start', { board: 'nowhere/place', player: A })).error === 'board', 'unknown board is refused');
check((await call('/start', { board: B, player: 'me' })).error === 'player', 'player ID must be a UUID');
for (const [name, code] of [['', 'name_length'], ['1234567890123', 'name_length'], ['Pat #3F2A', 'name_chars'], ['FUCK', 'name_bad'], ['f.u.c.k', 'name_bad'],
  ['屌你', 'name_bad'], ['チンコ', 'name_bad'], ['visit x.com', 'name_bad'], ['ass', 'name_bad']])
  check((await play(A, name, 1)).error === code, `name "${name}" is refused (${code})`);
for (const name of ['Cassie', 'Dickson', 'grape', '鳩山', 'Fukuoka'])
  check(!(await play(A, name, 0)).error, `ordinary name "${name}" is accepted`);

const a1 = await play(A, 'Mika', 18, 300);
check(a1.best && a1.best.pts === 18 && a1.best.ms >= 300 && /^[0-9A-F]{4}$/.test(a1.best.tag) && a1.improved, `first result kept, time measured by the server (${a1.ms} ms), tag ${a1.best && a1.best.tag}`);
check(a1.cors === ORIGIN, 'answers carry CORS for the game page');
const s = await call('/start', { board: B, player: A });
await call('/finish', { token: s.token, player: A, name: 'Mika', pts: 1 });
check((await call('/finish', { token: s.token, player: A, name: 'Mika', pts: 22 })).error === 'used', 'a run can be finished only once');
const s2 = await call('/start', { board: B, player: A });
check((await call('/finish', { token: s2.token, player: C, name: 'Mika', pts: 22 })).error === 'token', "another player cannot finish someone else's run");
check((await call('/finish', { token: s2.token, player: A, name: 'Mika', pts: 23 })).error === 'score', 'a score above the full score is refused');

// the clock stops at the last answer: typing a nickname afterwards takes no time on the board
const N = crypto.randomUUID(), st = async (token, player = N) => call('/stop', { token, player });
const s3 = await call('/start', { board: B, player: N }); await sleep(300);
const p1 = await st(s3.token); await sleep(1200);
const p2 = await st(s3.token), n0 = await call('/finish', { token: s3.token, player: N, name: 'fuck', pts: 5 }), n1 = await call('/finish', { token: s3.token, player: N, name: 'Nana', pts: 5 });
check(p1.ms >= 300 && p1.ms < 1200 && p2.ms === p1.ms && n0.error === 'name_bad' && n1.ms === p1.ms && n1.best.ms === p1.ms && n1.improved, `stop: the time until the nickname is sent does not count (${n1.ms} ms)`);
check((await st(s3.token)).error === 'used' && (await call('/finish', { token: s3.token, player: N, name: 'Nana', pts: 22 })).error === 'used', 'stop: a saved run can be neither stopped nor finished again');
const s4 = await call('/start', { board: B, player: N }), theirs = await st(s4.token, A);
await call('/finish', { token: s4.token, player: N, name: 'fuck', pts: 6 }); await sleep(1200);
const n2 = await call('/finish', { token: s4.token, player: N, name: 'Nana', pts: 6 });
check(theirs.error === 'token' && n2.ms < 1200, `stop: nobody else can stop a run, and a refused nickname stops it too (${n2.ms} ms)`);

const a2 = await play(A, 'Mika', 10);
check(!a2.improved && a2.best.pts === 18, 'a worse result does not replace the best');
const c1 = await play(C, 'Mika', 20);
check(c1.best.tag !== a1.best.tag, `same name, other player: different tag (${a1.best.tag} / ${c1.best.tag})`);
const a3 = await play(A, 'Mika2', 18);
check(a3.best.name === 'Mika2' && a3.best.ms < a1.best.ms && a3.improved, 'same score in less time replaces the best, and the new name is used');
const rows = (await call('/board?b=' + encodeURIComponent(B) + '&limit=100')).rows;
const iA = rows.findIndex(r => r.tag === a1.best.tag && r.name === 'Mika2'), iC = rows.findIndex(r => r.tag === c1.best.tag);
check(iC >= 0 && iA > iC, 'board: higher score first');
check(rows.filter(r => r.tag === a1.best.tag).length === 1, 'board: one row per player');
check(rows.every(r => !('player' in r)), 'board: player IDs are never sent out');
check((await call('/board?b=nowhere')).error === 'board', 'board: unknown board is refused');

for (const p of ['day', 'week', 'month']){
  const pr = (await call('/board?b=' + encodeURIComponent(B) + '&limit=100&period=' + p)).rows, jA = pr.findIndex(r => r.tag === a1.best.tag && r.name === 'Mika2'), jC = pr.findIndex(r => r.tag === c1.best.tag);
  check(jC >= 0 && jA > jC && pr.filter(r => r.tag === a1.best.tag).length === 1 && pr.every(r => !('player' in r)), `board (${p}): one row per player, higher score first, newest name`);
  check(a3[p] && a3[p].rank === jA + 1 && a3[p].total === pr.length, `finish: rank on the ${p} board (${a3[p] && a3[p].rank} of ${a3[p] && a3[p].total})`);
}
// daily challenge: only the first result of the day counts, and the board is always today's
const dplay = async (player, pts, wait = 0) => { const s = await call('/start', { board: 'daily', player }); if (wait) await sleep(wait); return call('/finish', { token: s.token, player, name: 'Mika2', pts }); };
const d1 = await dplay(A, 6, 200), d2 = await dplay(A, 10);
check(d1.first && d1.best.pts === 6 && d1.rank >= 1 && d1.total >= 1, `daily: first result counts (${d1.best && d1.best.pts}/10, #${d1.rank} of ${d1.total})`);
check(!d2.first && d2.best.pts === 6 && d2.best.ms === d1.best.ms, 'daily: a second, better result the same day is not counted');
check((await dplay(A, 11)).error === 'score', 'daily: score above 10 is refused');
const dr = (await call('/board?b=daily&limit=100&period=month')).rows;
check(dr.filter(r => r.tag === a1.best.tag).length === 1 && dr.find(r => r.tag === a1.best.tag).pts === 6, "daily: the board is today's, one row per player");
check((await call('/board?b=' + encodeURIComponent(B) + '&period=year')).error === 'period', 'board: unknown period is refused');

const other = await fetch(API + '/board?b=' + encodeURIComponent(B), { headers: { Origin: 'https://example.com' } });
check(!other.headers.get('Access-Control-Allow-Origin'), 'no CORS for other sites');
check((await call('/admin/delete', { tag: a1.best.tag }, { Authorization: 'Bearer wrong' })).status === 401, 'admin: wrong key is refused');
if (KEY) {
  const d = await call('/admin/delete', { tag: a1.best.tag, name: 'Mika2' }, { Authorization: 'Bearer ' + KEY });
  check(d.deleted >= 1, `admin: delete by tag and name (${d.deleted} rows)`);
  for (const x of [c1, n1]) await call('/admin/delete', { tag: x.best.tag }, { Authorization: 'Bearer ' + KEY });
  const left = (await call('/board?b=' + encodeURIComponent(B) + '&limit=100&period=month')).rows;
  check(!left.some(r => r.tag === a1.best.tag || r.tag === c1.best.tag), 'admin: deleted players leave the month board too');
} else console.log('SKIP admin delete: no ADMIN_KEY in .dev.vars');

console.log(`${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
