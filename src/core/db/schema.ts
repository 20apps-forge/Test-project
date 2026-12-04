/**
 * Dialect-portable SQL schema definitions for Option-01 (`db0`) multi-database persistence.
 * Pure string constants with zero Node-only or browser-only imports so the exact
 * schema boots cleanly on Node.js (`node:sqlite`, `pg`), Cloudflare D1, and Neon Postgres.
 */

export type SqlDialect = 'sqlite' | 'postgresql';

export const APP_CONFIG_SECTION_KEYS = [
  'site',
  'routing',
  'popup',
  'profiles',
] as const;

export type AppConfigSectionKey = (typeof APP_CONFIG_SECTION_KEYS)[number];

/**
 * Executed individually (`for (const stmt of SCHEMA_STATEMENTS) await db.exec(stmt)`)
 * because Cloudflare D1 handles single-statement DDL execution cleanly.
 */
export const SCHEMA_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  schema_version INTEGER NOT NULL DEFAULT 1,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS page_configs (
  page_id TEXT PRIMARY KEY,
  page_group TEXT NOT NULL,
  schema_version INTEGER NOT NULL DEFAULT 1,
  config_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS chats (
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
)`,
  `CREATE TABLE IF NOT EXISTS chat_messages (
  id INTEGER NOT NULL,
  chat_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  date TEXT,
  time TEXT,
  text TEXT,
  sender TEXT,
  PRIMARY KEY (chat_id, id)
)`,
  `CREATE TABLE IF NOT EXISTS workspace_tasks (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  details TEXT,
  linked_chat_id INTEGER,
  status TEXT NOT NULL,
  priority TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
)`,
  `CREATE TABLE IF NOT EXISTS profile_state (
  id INTEGER PRIMARY KEY,
  mode TEXT NOT NULL,
  scope TEXT NOT NULL,
  source_used TEXT NOT NULL,
  seed INTEGER NOT NULL,
  updated_at TEXT NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS config_history (
  id TEXT PRIMARY KEY,
  saved_at TEXT NOT NULL,
  config_json TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
)`,
] as const;
