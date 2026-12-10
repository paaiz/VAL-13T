const { DatabaseSync } = require("node:sqlite");
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.resolve(__dirname, "../../../data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, "val13t.db");
const db = new DatabaseSync(DB_PATH);

const MAX_ACCOUNTS_PER_USER = 5;
const MAX_WISHLIST_PER_ACCOUNT = 25;

db.exec("PRAGMA journal_mode = WAL;");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    user_id TEXT PRIMARY KEY,
    puuid TEXT,
    username TEXT,
    region TEXT,
    headers TEXT,
    ssid_cookie TEXT,
    is_blacklist INTEGER DEFAULT 0,
    updated_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS accounts (
    user_id TEXT NOT NULL,
    puuid TEXT NOT NULL,
    username TEXT,
    region TEXT,
    headers TEXT,
    ssid_cookie TEXT,
    refresh_token TEXT,
    daily_dm INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    updated_at INTEGER,
    PRIMARY KEY (user_id, puuid)
  );

  CREATE TABLE IF NOT EXISTS wishlists (
    user_id TEXT NOT NULL,
    puuid TEXT NOT NULL,
    skin_uuid TEXT NOT NULL,
    skin_name TEXT NOT NULL,
    created_at INTEGER,
    PRIMARY KEY (user_id, puuid, skin_uuid)
  );

  CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value TEXT,
    updated_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS command_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    command_name TEXT NOT NULL,
    user_id TEXT,
    guild_id TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_cmd_logs_created_at ON command_logs(created_at);
  CREATE INDEX IF NOT EXISTS idx_cmd_logs_command_name ON command_logs(command_name);

  CREATE TABLE IF NOT EXISTS store_scans (
    scan_date TEXT NOT NULL,
    account_hash TEXT NOT NULL,
    scanned_at INTEGER NOT NULL,
    PRIMARY KEY (scan_date, account_hash)
  );

  CREATE TABLE IF NOT EXISTS store_appearances (
    scan_date TEXT NOT NULL,
    account_hash TEXT NOT NULL,
    skin_uuid TEXT NOT NULL,
    skin_name TEXT NOT NULL,
    scanned_at INTEGER NOT NULL,
    PRIMARY KEY (scan_date, account_hash, skin_uuid)
  );

  CREATE INDEX IF NOT EXISTS idx_store_scans_scanned_at ON store_scans(scanned_at);
  CREATE INDEX IF NOT EXISTS idx_store_app_scanned_at ON store_appearances(scanned_at);
  CREATE INDEX IF NOT EXISTS idx_store_app_skin_uuid ON store_appearances(skin_uuid);

  CREATE TABLE IF NOT EXISTS nightmarket_scans (
    cycle_id TEXT NOT NULL,
    account_hash TEXT NOT NULL,
    scanned_at INTEGER NOT NULL,
    PRIMARY KEY (cycle_id, account_hash)
  );

  CREATE TABLE IF NOT EXISTS nightmarket_appearances (
    cycle_id TEXT NOT NULL,
    account_hash TEXT NOT NULL,
    skin_uuid TEXT NOT NULL,
    skin_name TEXT NOT NULL,
    discount_percent INTEGER NOT NULL DEFAULT 0,
    scanned_at INTEGER NOT NULL,
    PRIMARY KEY (cycle_id, account_hash, skin_uuid)
  );

  CREATE INDEX IF NOT EXISTS idx_nm_scans_scanned_at ON nightmarket_scans(scanned_at);
  CREATE INDEX IF NOT EXISTS idx_nm_app_cycle_id ON nightmarket_appearances(cycle_id);
  CREATE INDEX IF NOT EXISTS idx_nm_app_skin_uuid ON nightmarket_appearances(skin_uuid);

  CREATE TABLE IF NOT EXISTS user_settings (
    user_id TEXT PRIMARY KEY,
    default_currency TEXT DEFAULT 'USD',
    private_mode INTEGER DEFAULT 0,
    hide_riot_id INTEGER DEFAULT 0,
    updated_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS component_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    component_id TEXT NOT NULL,
    component_type TEXT NOT NULL,
    user_id TEXT,
    guild_id TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_comp_logs_created_at ON component_logs(created_at);
  CREATE INDEX IF NOT EXISTS idx_comp_logs_component_id ON component_logs(component_id);

  CREATE TABLE IF NOT EXISTS bot_activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL DEFAULT 'Playing',
    text TEXT NOT NULL,
    duration_sec INTEGER NOT NULL DEFAULT 60,
    created_at INTEGER NOT NULL
  );
`);

try {
  db.exec("ALTER TABLE accounts ADD COLUMN refresh_token TEXT;");
} catch (_) {}
try {
  db.exec("ALTER TABLE accounts ADD COLUMN daily_dm INTEGER DEFAULT 0;");
} catch (_) {}

module.exports = {
  db,
  DB_PATH,
  MAX_ACCOUNTS_PER_USER,
  MAX_WISHLIST_PER_ACCOUNT,
};
