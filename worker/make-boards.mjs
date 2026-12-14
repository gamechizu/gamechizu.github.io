// Run from worker/: node make-boards.mjs -> writes src/boards.json
// Lists every leaderboard and its full score, from MAPS in ../index.html and the map data files.
// Board names are the game's gameName(): "<map>/<mode>" plus "/<line>" (MTR) or "/<set>" (world).
// The Worker accepts only these boards and only scores up to the full score.
// Run again (and deploy) after adding a map, a mode, an MTR line or a world set.
import fs from 'fs';

const src = fs.readFileSync('../index.html', 'utf8');
const MAPS = new Function('return ' + src.match(/const MAPS = (\[[\s\S]*?\r?\n\]);/)[1])();
// starter mode asks a fixed number of places, whatever the map
const EASY_N = +src.match(/const EASY_N = (\d+);/)[1];
// the daily challenge: one board, today's results only; DAILY_N questions (10 until the game says otherwise)
const DAILY_N = +((src.match(/const DAILY_N = (\d+);/) || [])[1] || 10);
const boards = { daily: DAILY_N };
for (const m of MAPS) {
  const R = JSON.parse(fs.readFileSync('../' + m.file, 'utf8'));
  for (const mode of m.modes) {
    if (mode === 'mtr') {
      for (const l of R.lines) boards[`${m.id}/mtr/${l.id}`] = new Set(l.segs.flat()).size;
      boards[`${m.id}/mtr/all`] = new Set(R.lines.flatMap(l => l.segs.flat())).size;
    } else if (mode === 'easy') {
      boards[`${m.id}/easy`] = EASY_N;
    } else if (R.sets) {
      for (const [k, s] of Object.entries(R.sets)) boards[`${m.id}/${mode}/${k}`] = s.ids.length;
    } else {
      // typing mode scores the name and the reading separately
      boards[`${m.id}/${mode}`] = R.areas.length * (mode === 'type' ? 2 : 1);
    }
  }
}
fs.writeFileSync('src/boards.json', JSON.stringify(boards, null, 1) + '\n');
console.log(Object.keys(boards).length, 'boards');
