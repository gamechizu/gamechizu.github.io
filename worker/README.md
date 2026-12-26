# worker/ — leaderboard API (Cloudflare Worker + D1)

The game itself stays a static site. Only the leaderboard runs on Cloudflare:
a Worker (`src/index.js`) with a D1 (SQLite) database. Free plan limits (100,000 requests
and 100,000 row writes a day, 5 GB) are far above what the game needs: a game uses 3–5 requests.

What is stored, and shown in public: nickname, a 4-character tag, score, answer time.
Also stored, never shown: a random player ID made by the player's browser. No IP addresses or
other personal data are stored.

| File | What it is |
|---|---|
| `src/index.js` | The API (paths and answers are listed at the top of the file) |
| `src/badwords.js` | Nickname filter (zh / ja / en swear words, slurs, links) |
| `src/boards.json` | Every board and its full score; made by `make-boards.mjs` |
| `schema.sql` | The tables; safe to run again |
| `wrangler.toml` | Cloudflare settings: Worker name, allowed pages (`ORIGINS`), database |
| `test-api.mjs` | Plays through the API against the local Worker |
| `.dev.vars` | Local-only secrets (git-ignored), e.g. `ADMIN_KEY="local-admin"` and `TAG_SALT="local-dev"` |

## How it works
- **Game starts** → `POST /start`. The server stores the start time and gives back a one-time token.
- **Last answer** → `POST /stop`. The clock stops, so the time to look at that answer or to type a nickname
  does not count. A player who already has a nickname skips this in games that are sent at once (all but the quick quiz).
- **Result** → `POST /finish`. Answer time = stop time (or now) − start time, measured by the server.
  The server keeps only the player's best (higher score, or the same score in less time) and
  answers with the rank.
- **Today, this week and this month**: `day_scores` keeps each player's best per day; `/board?period=day`,
  `week` (from Monday) or `month` ranks from it. Days change at midnight in Hong Kong and Taiwan (UTC+8). `scores` is the
  all-time board.
- **Daily challenge** (board `daily`): everyone gets the same puzzle each day (the game picks it from the
  date). Only each player's first result of the day counts, only in `day_scores`, and a game started
  before midnight cannot be finished after it. Its board is always today's.
- **Same name, different people**: rows belong to the player ID, not the name, and the
  tag after the name comes from the player ID and the secret `TAG_SALT`, so nobody can take
  over someone else's row or copy their tag.
- **Boards** are the game's `gameName()`, e.g. `world/place/europe`, `japan/type`, `hongkong/mtr/ISL`;
  the quick quiz has `japan/quiz` (questions from a quiz file), `world/quick/europe` and `hongkong/quickmtr/ISL`.
  Unknown boards and scores above the full score are refused.

## Setup (once)
```sh
cd worker
npm install
npm run boards     # src/boards.json from ../index.html and the map files
npm run db:local   # local database for testing
```
Create `.dev.vars` with the two lines shown in the table above.

## Testing locally
```sh
npm run dev        # Worker on http://localhost:8787 (local database, nothing goes to Cloudflare)
npm test           # in a second terminal: 46 checks, removes its own rows at the end
```

## Going live (first time)
1. `npx wrangler login`: sign in to Cloudflare in the browser.
2. `npx wrangler d1 create chizu`: copy the `database_id` it prints into `wrangler.toml`.
3. `npm run db:remote`: create the tables in the live database.
4. `npx wrangler secret put ADMIN_KEY`: type a long password of your own (for deleting rows).
5. `npx wrangler secret put TAG_SALT`: type another long random text. Do not change it later,
   or every player's tag changes.
6. `npm run deploy`: prints the address, e.g. `https://chizu-api.<your-subdomain>.workers.dev`.
   That address goes into `API` in `../index.html`.

## After changing the game
- New map, mode, MTR line or world set, or another number of questions in the quick quiz: `npm run boards`, then `npm run deploy`.
- Site moved to another address: add it to `ORIGINS` in `wrangler.toml`, then `npm run deploy`.

## Deleting a row
Look up the name and tag on the board, then (`ADMIN_KEY` as set in step 4):
```sh
curl -X POST https://chizu-api.<your-subdomain>.workers.dev/admin/delete \
  -H "Authorization: Bearer <ADMIN_KEY>" -H "Content-Type: application/json" \
  -d '{"tag":"3F2A","name":"BadName"}'
```
Add `"board":"world/place/europe"` to delete on one board only. The answer says how many rows were deleted.
