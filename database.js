const Database = require('better-sqlite3');
const path = require('path');
const fs   = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'streamvault.db');
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    username   TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    email      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    password   TEXT    NOT NULL,
    avatar     TEXT    DEFAULT NULL,
    theme      TEXT    DEFAULT 'dark',
    created_at INTEGER DEFAULT (strftime('%s','now'))
  );

  CREATE TABLE IF NOT EXISTS watchlist (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tmdb_id    INTEGER NOT NULL,
    media_type TEXT    NOT NULL CHECK(media_type IN ('movie','tv')),
    title      TEXT    NOT NULL,
    poster     TEXT,
    year       TEXT,
    rating     REAL,
    added_at   INTEGER DEFAULT (strftime('%s','now')),
    UNIQUE(user_id, tmdb_id, media_type)
  );

  CREATE TABLE IF NOT EXISTS watch_history (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tmdb_id      INTEGER NOT NULL,
    media_type   TEXT    NOT NULL CHECK(media_type IN ('movie','tv')),
    title        TEXT    NOT NULL,
    poster       TEXT,
    season       INTEGER DEFAULT NULL,
    episode      INTEGER DEFAULT NULL,
    progress     REAL    DEFAULT 0,
    timestamp_s  REAL    DEFAULT 0,
    duration_s   REAL    DEFAULT 0,
    watched_at   INTEGER DEFAULT (strftime('%s','now')),
    UNIQUE(user_id, tmdb_id, media_type, season, episode)
  );

  CREATE TABLE IF NOT EXISTS user_ratings (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tmdb_id    INTEGER NOT NULL,
    media_type TEXT    NOT NULL CHECK(media_type IN ('movie','tv')),
    rating     INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
    rated_at   INTEGER DEFAULT (strftime('%s','now')),
    UNIQUE(user_id, tmdb_id, media_type)
  );

  CREATE TABLE IF NOT EXISTS user_lists (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name        TEXT    NOT NULL,
    description TEXT    DEFAULT '',
    is_public   INTEGER DEFAULT 0,
    created_at  INTEGER DEFAULT (strftime('%s','now'))
  );

  CREATE TABLE IF NOT EXISTS list_items (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    list_id    INTEGER NOT NULL REFERENCES user_lists(id) ON DELETE CASCADE,
    tmdb_id    INTEGER NOT NULL,
    media_type TEXT    NOT NULL CHECK(media_type IN ('movie','tv')),
    title      TEXT    NOT NULL,
    poster     TEXT,
    year       TEXT,
    added_at   INTEGER DEFAULT (strftime('%s','now')),
    UNIQUE(list_id, tmdb_id, media_type)
  );

  CREATE INDEX IF NOT EXISTS idx_watchlist_user   ON watchlist(user_id);
  CREATE INDEX IF NOT EXISTS idx_history_user     ON watch_history(user_id);
  CREATE INDEX IF NOT EXISTS idx_history_watched  ON watch_history(watched_at DESC);
  CREATE INDEX IF NOT EXISTS idx_ratings_user     ON user_ratings(user_id);
  CREATE INDEX IF NOT EXISTS idx_lists_user       ON user_lists(user_id);
  CREATE INDEX IF NOT EXISTS idx_list_items_list  ON list_items(list_id);
`);

module.exports = db;
