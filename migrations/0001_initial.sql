-- Cloudflare D1 initial SQL schema for Messenger Clone (Option-01 db0 persistence).
-- Mirrors SCHEMA_STATEMENTS in src/core/db/schema.ts 1:1.
-- Apply locally:  npx wrangler d1 execute messenger-db --local --file=./migrations/0001_initial.sql
-- Apply remotely: npx wrangler d1 execute messenger-db --remote --file=./migrations/0001_initial.sql

CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  schema_version INTEGER NOT NULL DEFAULT 1,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS page_configs (
  page_id TEXT PRIMARY KEY,
  page_group TEXT NOT NULL,
  schema_version INTEGER NOT NULL DEFAULT 1,
  config_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chats (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  avatar TEXT NOT NULL,
  fallback_avatar TEXT,
  last_msg TEXT NOT NULL,
  time TEXT NOT NULL,
  has_blue_dot INTEGER NOT NULL DEFAULT 0,
  is_unread INTEGER NOT NULL DEFAULT 0,
  is_muted INTEGER NOT NULL DEFAULT 0,
  is_missed_call INTEGER NOT NULL DEFAULT 0,
  chat_category TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id INTEGER NOT NULL,
  chat_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  date TEXT,
  time TEXT,
  text TEXT,
  sender TEXT,
  PRIMARY KEY (chat_id, id)
);

CREATE TABLE IF NOT EXISTS workspace_tasks (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  details TEXT,
  linked_chat_id INTEGER,
  status TEXT NOT NULL,
  priority TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS profile_state (
  id INTEGER PRIMARY KEY,
  mode TEXT NOT NULL,
  scope TEXT NOT NULL,
  source_used TEXT NOT NULL,
  seed INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS config_history (
  id TEXT PRIMARY KEY,
  saved_at TEXT NOT NULL,
  config_json TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
