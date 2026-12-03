# 006 — Exact Code Patch & Schema Reference (`DATABASE-UPDATE` · Option-01 `db0`)

**Anchored Baseline:** [`../BASELINE/07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md`](../BASELINE/07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md)  
**Purpose:** Concrete technical specification showing exact SQL schema, TypeScript contracts, connector separation, and patch locations for `Phase 01–04`.

---

## 1. Normalized Multi-DB SQL Schema (`/src/core/db/schema.ts`)

Supports **both `sqlite` (`node:sqlite` + Cloudflare D1) and `postgresql` (`pg` + Neon)** without per-page columns or schema migrations when adding future pages:

```sql
-- 1. Global config sections ('site', 'routing', 'popup', 'profiles')
CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  schema_version INTEGER NOT NULL DEFAULT 1,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 2. Per-page configs linked by unique page_id ('facebook-messenger', 'instagram-direct', ..., future pages)
CREATE TABLE IF NOT EXISTS page_configs (
  page_id TEXT PRIMARY KEY,
  page_group TEXT NOT NULL,
  schema_version INTEGER NOT NULL DEFAULT 1,
  config_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 3. Active conversations & profile overrides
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

-- 4. Per-chat timeline items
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

-- 5. Workspace & Support tasks
CREATE TABLE IF NOT EXISTS workspace_tasks (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  linked_chat_id INTEGER,
  status TEXT NOT NULL,
  priority TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 6. Active profile generator metadata (singleton row id = 1)
CREATE TABLE IF NOT EXISTS profile_state (
  id INTEGER PRIMARY KEY,
  mode TEXT NOT NULL,
  scope TEXT NOT NULL,
  source_used TEXT NOT NULL,
  seed INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);
```

### Why This Schema Guarantees Future-Proof `page.config.tsx` Freedom
1. **Adding new pages later:** Registering `PromoPage/page.config.tsx` (`pageId: 'promo-page'`) in `src/App.Config.ts` automatically resolves defaults if `'promo-page'` is not yet in `page_configs`, and auto-inserts via `ON CONFLICT(page_id) DO UPDATE` on first `PATCH /api/config` — **`0` `ALTER TABLE` needed**.
2. **Adding new fields inside an existing `page.config.tsx`:** Older rows saved in `page_configs.config_json` merge cleanly through `resolveGlobalAppConfig()` + `resolve*PageConfig()`, filling any missing new keys with defaults safely.

---

## 2. Phase 01 Patch Spec — Shared Pure SQL Repository & Telemetry Types

1. **Dependencies (`package.json` via `install_applet_package`):**
   - Runtime: `db0`, `pg`, `@neondatabase/serverless`
   - Dev types: `@types/pg`
2. **`/src/core/db/sqlStateStore.ts` (Zero `node:` Imports — Edge + Node Safe):**
   ```ts
   import type { Database } from 'db0';
   import type { ApiEngineStateSnapshot, ApiStatePersistence } from '../apiEngine';

   export type SqlDialect = 'sqlite' | 'postgresql';

   export function createSqlStateStore(
     db: Database,
     options: { dialect?: SqlDialect } = {}
   ): ApiStatePersistence {
     // Idempotent schema bootstrap + serialized write queue / safe error fallbacks
     // Uses parameterized db.sql`...` queries + ON CONFLICT(...) DO UPDATE
     // Loads app_config + page_configs into Partial<GlobalAppConfig> for resolveGlobalAppConfig()
     // Loads chats, chat_messages, workspace_tasks, profile_state safely
   }
   ```
3. **`/src/core/apiEngine.ts` line `40` & `/src/core/apiClient.ts` lines `100–106`:**
   ```ts
   // src/core/apiEngine.ts
   export type ApiStorageMode =
     | 'memory'
     | 'cloudflare-kv'
     | 'sqlite'
     | 'postgresql'
     | 'cloudflare-d1'
     | 'custom';

   // src/core/apiClient.ts formatRuntimeDisplay()
   const storageLabel =
     health.storageMode === 'cloudflare-kv'
       ? 'Cloudflare KV'
       : health.storageMode === 'cloudflare-d1'
         ? 'Cloudflare D1'
         : health.storageMode === 'postgresql'
           ? 'PostgreSQL'
           : health.storageMode === 'sqlite'
             ? 'SQLite (Node)'
             : health.storageMode === 'memory'
               ? 'In-Memory'
               : health.storageMode || 'In-Memory';
   ```

---

## 3. Phase 02 Patch Spec — Node.js / VPS / cPanel Adapter (`/server.ts`)

1. **`/src/core/db/nodeDbAdapter.ts` (Imported strictly by `/server.ts`, NEVER by Edge/shared UI):**
   - Selection priority based on options/env:
     - `DATABASE_URL` (`postgres://` / `postgresql://`) + `DB_DRIVER=neon` -> `db0/connectors/neon` (`storageLabel: 'postgresql'`)
     - `DATABASE_URL` set -> `db0/connectors/postgresql` (`pg` Pool, `storageLabel: 'postgresql'`)
     - `SQLITE_PATH` set OR `DB_DRIVER=sqlite` -> `db0/connectors/node-sqlite` (Node `22+` native `node:sqlite`, `fs.mkdirSync(path.dirname(filePath), { recursive: true })`, `storageLabel: 'sqlite'`)
     - Default / `DB_DRIVER=memory` -> `undefined` (`'memory'` — preserves clean isolated `createApiApp()` test runs when no env/path passed, while production VPS/cPanel can enable SQLite via `.env` `SQLITE_PATH=./data/messenger.sqlite` or `DB_DRIVER=sqlite`).
2. **`/server.ts` lines `16–22`:**
   ```ts
   const resolvedDb = options.persistence
     ? null
     : resolveNodePersistence(options);
   const engine = createApiEngine({
     runtimeLabel: 'express-node',
     ...(resolvedDb ?? {}),
     ...options,
   });
   ```
3. **`/.env.example`:**
   ```env
   # Local Express server port (not required on Cloudflare Pages)
   PORT=3000

   # Optional Node Database Config (VPS / cPanel / Local)
   # DB_DRIVER: auto | memory | sqlite | postgresql | neon
   # DB_DRIVER=sqlite
   # SQLITE_PATH=./data/messenger.sqlite
   # DATABASE_URL=postgresql://user:password@localhost:5432/messenger_clone
   ```

---

## 4. Phase 03 Patch Spec — Cloudflare Pages Edge Adapter (`/functions/api/[[path]].ts`)

1. **`/functions/api/edgeDbAdapter.ts` (Strictly Edge-Safe — `0` `node:` Imports):**
   - Imports ONLY `createDatabase` (`db0`), `cloudflareD1` (`db0/connectors/cloudflare-d1`), `neon` (`db0/connectors/neon`), and `createSqlStateStore` (`../../src/core/db/sqlStateStore`).
   - Provides `createD1Persistence(d1)` -> `'cloudflare-d1'` and `createNeonPersistence(databaseUrl)` -> `'postgresql'`.
2. **`/functions/api/[[path]].ts` Precedence:**
   ```ts
   export interface CloudflarePagesEnv {
     DB?: D1Database;
     DATABASE_URL?: string;
     APP_STATE_KV?: KVNamespace;
     [key: string]: unknown;
   }
   // Request persistence resolution order:
   // 1. options.persistence (tests)
   // 2. context.env.DB (Cloudflare D1 -> 'cloudflare-d1', cached via WeakMap)
   // 3. context.env.DATABASE_URL (Neon Serverless Postgres -> 'postgresql', cached by URL)
   // 4. context.env.APP_STATE_KV (Cloudflare KV -> 'cloudflare-kv', cached via WeakMap)
   // 5. Fallback memoryEngine ('memory')
   ```
3. **`/wrangler.toml` (Commented Optional `DB` Binding Template):**
   ```toml
   # Optional Cloudflare D1 SQL database (create via: npx wrangler d1 create messenger-db)
   # [[d1_databases]]
   # binding = "DB"
   # database_name = "messenger-db"
   # database_id = "<your-d1-database-id>"
   ```

---

## 5. Phase 04 Verification & Sync Spec

1. Verify `src/core/workspaceStore.test.ts` covers `formatRuntimeDisplay()` for `'sqlite'`, `'postgresql'`, and `'cloudflare-d1'`.
2. Verify Playwright E2E live browser checks on:
   - `NODE_ENV=production` Express with `DB_DRIVER=sqlite` + `SQLITE_PATH` confirming `WorkspacePage` displays `SQLite (Node)` and `PATCH /api/config` `pages` overrides + tasks survive full server process restart!
   - `wrangler pages dev dist` confirming clean Edge boot (`0` console errors, `overflowX: 0`).
3. Sync `/README.md`, `/AGENTS.md`, `/docs/**`, `/project/**`, and `/notes/**` (verified `18+/18+` governed directories & `0` broken Markdown links).
