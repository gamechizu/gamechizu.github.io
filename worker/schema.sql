-- Chizu leaderboard tables (Cloudflare D1 / SQLite). Safe to run again: it only creates what is missing.

-- One row per game started. The server keeps the start time itself, so the answer time on the
-- board is measured by the server. A run can be finished once, within 6 hours.
CREATE TABLE IF NOT EXISTS runs (
  token      TEXT PRIMARY KEY,
  board      TEXT NOT NULL,
  player     TEXT NOT NULL,
  started_at INTEGER NOT NULL,          -- ms since 1970
  used       INTEGER NOT NULL DEFAULT 0 -- 0: being played, 1: result saved, below 0: over but not saved yet, minus the answer time in ms
);
CREATE INDEX IF NOT EXISTS runs_started ON runs (started_at);

-- The best result of each player on each board.
-- player is the random ID kept in the player's browser; it is never sent back out.
-- tag is the 4-character code shown after the name, derived from player with a secret key.
CREATE TABLE IF NOT EXISTS scores (
  board      TEXT NOT NULL,
  player     TEXT NOT NULL,
  name       TEXT NOT NULL,
  tag        TEXT NOT NULL,
  pts        INTEGER NOT NULL,
  max        INTEGER NOT NULL,
  ms         INTEGER NOT NULL,          -- answer time measured by the server
  created_at INTEGER NOT NULL,
  PRIMARY KEY (board, player)
);
CREATE INDEX IF NOT EXISTS scores_rank ON scores (board, pts DESC, ms ASC);
CREATE INDEX IF NOT EXISTS scores_player ON scores (player);

-- The best result of each player on each board, per day (days change at midnight in Hong Kong and
-- Taiwan, UTC+8). Today's and this month's boards are worked out from these rows; scores above
-- stays the all-time board.
CREATE TABLE IF NOT EXISTS day_scores (
  board      TEXT NOT NULL,
  day        TEXT NOT NULL,             -- e.g. 2026-12-11
  player     TEXT NOT NULL,
  name       TEXT NOT NULL,
  tag        TEXT NOT NULL,
  pts        INTEGER NOT NULL,
  max        INTEGER NOT NULL,
  ms         INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (board, day, player)
);
CREATE INDEX IF NOT EXISTS day_scores_player ON day_scores (player);
