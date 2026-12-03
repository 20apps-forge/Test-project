# 001 — Option-01 (`db0`) Multi-Database Forensic Audit Report (Baseline 07 Matched)

**Audit Timestamp:** `2026-12-03T10:15:00-08:00`  
**Anchored Baseline:** [`../BASELINE/07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md`](../BASELINE/07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md)  
**Selected Architecture:** **Option-01 (`db0` Universal SQL Connector Layer)** supporting **SQLite (`node:sqlite`)**, **PostgreSQL (`pg` / Neon)**, and **Cloudflare D1 (`cloudflare-d1`)** alongside existing **Cloudflare KV (`APP_STATE_KV`)** and **`Memory`** fallback.  
**Source Code Edits During Audit:** `0` (`npm run lint` `0` errors, `npm test` `50/50`, `npm run cf:build` `685ms` clean Worker `88,869 B` with `0` `node:` imports).

---

## 1. Audited Findings & Exact Code Proofs (`DB-01` through `DB-07`)

### Finding DB-01 — No SQL Database Client or Unified Repository Package Is Installed
- **Severity:** Structural Feature Gap
- **Exact File & Line Proof (`/package.json` lines `23–43`):**
  ```json
  "dependencies": {
    "@tailwindcss/vite": "^4.3.3",
    "@vitejs/plugin-react": "^6.1.1",
    "dotenv": "^17.2.3",
    "express": "^4.21.2",
    "lucide-react": "^0.546.0",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "tailwindcss": "^4.3.3",
    "vite": "^8.3.0"
  }
  ```
- **Impact:** Both `server.ts` (Express on VPS/cPanel/local) and default `functions/api/[[path]].ts` store state in volatile process memory (`memory`) or optional single-blob Cloudflare KV (`kvStateStore.ts`). Zero relational SQL persistence (`db0` + `pg` + `@neondatabase/serverless`) exists yet.
- **Scope-Locked Target Phase:** `Phase 01`.

### Finding DB-02 — `ApiStorageMode` & Client Telemetry Lack SQL Runtime Labels (`sqlite`, `postgresql`, `cloudflare-d1`)
- **Severity:** Observability & Telemetry Mismatch
- **Exact File & Line Proofs:**
  1. `/src/core/apiEngine.ts` line `40`:
     ```ts
     export type ApiStorageMode = 'memory' | 'cloudflare-kv' | 'custom';
     ```
  2. `/src/core/apiClient.ts` lines `100–106`:
     ```ts
     const storageLabel =
       health.storageMode === 'cloudflare-kv'
         ? 'Cloudflare KV'
         : health.storageMode === 'memory'
           ? 'In-Memory'
           : health.storageMode || 'In-Memory';
     ```
- **Impact:** Any SQL persistence adapter passed into `createApiEngine()` falls through to generic `'custom'` instead of accurate telemetry (`SQLite (Node)`, `PostgreSQL`, or `Cloudflare D1`) inside `GET /api/health` and `WorkspacePage`'s Runtime card.
- **Scope-Locked Target Phase:** `Phase 01` (types & `formatRuntimeDisplay`) + `Phase 04` (telemetry & E2E verification).

### Finding DB-03 — Single-Blob Snapshot Storage Is Not Normalized for `App.Config` + Future `page.config.tsx` Scaling
- **Severity:** High (Database Scalability & Concurrency Risk)
- **Exact File & Line Proofs:**
  1. `/functions/api/kvStateStore.ts` lines `6, 50–56`: serializes `{ appConfig, chats, profileConfig, tasks, messagesByChatId }` into one single key (`messenger-clone:api-state:v1`).
  2. `/src/core/apiEngine.ts` lines `275–288`: every chat message send, read receipt, mute toggle, task toggle, or config update rewrites the entire state blob.
- **Impact:** Storing everything as one JSON blob causes unnecessary config/chat coupling and cannot scale cleanly in SQL across Cloudflare D1, PostgreSQL, or SQLite. Splitting persistence into **`app_config`**, **`page_configs`** (row-per-page keyed by `page_id` so new future `page.config.tsx` pages require **zero `ALTER TABLE`**), **`chats`**, **`chat_messages`**, **`workspace_tasks`**, and **`profile_state`** keeps config and operational data clean, future-proof, and atomic.
- **Scope-Locked Target Phase:** `Phase 01`.

### Finding DB-04 — Strict Cloudflare Worker Boundary (`0 node:` Imports) Must Isolate `node-sqlite` / `pg` From Edge Code
- **Severity:** Critical (Production Build Breakage If Violated)
- **Exact File & Line Proofs:**
  1. `/functions/api/[[path]].ts` lines `1–6` imports `../../src/core/apiEngine` directly; `npm run cf:build` compiles `functions/` with `wrangler pages functions build` (`0` `node:` imports verified in Baseline `07`).
  2. `/server.ts` lines `16–21` runs inside Node.js (`>=22.12.0`), where `node:sqlite` (`db0/connectors/node-sqlite`) and TCP `pg` (`db0/connectors/postgresql`) work natively without C++ compilation, whereas Cloudflare V8 Workers forbid `node:sqlite` and raw `pg` TCP sockets.
- **Impact:** Putting `db0/connectors/node-sqlite` or `pg` inside `src/core/apiEngine.ts` or any shared module imported by `functions/` will immediately fail `tsc -p functions/tsconfig.json --noEmit` or `wrangler pages functions build`.
- **Mandatory Separation:**
  - **Shared Pure SQL Layer (`/src/core/db/`):** Imports only `db0` (`Database` type + `sql` template helper) and project types — **0** `node:*` imports, **0** Node-only drivers.
  - **Node Entrypoint Layer (`/src/core/db/nodeDbAdapter.ts` -> imported ONLY by `/server.ts`):** Handles `db0/connectors/node-sqlite`, `db0/connectors/postgresql`, and `db0/connectors/neon` for VPS / cPanel / local Node.
  - **Edge Entrypoint Layer (`/functions/api/edgeDbAdapter.ts` -> imported ONLY by `/functions/api/[[path]].ts`):** Handles `db0/connectors/cloudflare-d1` (`D1Database`) and `db0/connectors/neon` (`DATABASE_URL` HTTP/WebSocket Postgres).
- **Scope-Locked Target Phase:** `Phase 01` (pure SQL layer) -> `Phase 02` (Node adapter) -> `Phase 03` (Edge adapter).

### Finding DB-05 — No Dialect-Portable SQL Schema Initializer / Row Hydration Engine Exists Yet
- **Severity:** Functional Blocker for SQL Backends
- **Exact File & Line Proofs:**
  1. `/src/core/apiEngine.ts` lines `230–288`: `syncFromPersistence()` expects `Partial<ApiEngineStateSnapshot>` and `persistState()` passes `ApiEngineStateSnapshot`, currently only wired to `kvStateStore.ts` (`Promise<...>`).
  2. SQLite / Cloudflare D1 (`TEXT` JSON, `0`/`1` booleans) vs PostgreSQL (`JSONB` or `TEXT`, `BOOLEAN`, `$1` vs `?` placeholders) require a clean `SqlDialect = 'sqlite' | 'postgresql'` helper and idempotent `CREATE TABLE IF NOT EXISTS` + parameterized `db.sql\`...\`` upsert repository with full `resolveGlobalAppConfig()` hydration.
- **Scope-Locked Target Phase:** `Phase 01`.

### Finding DB-06 — Missing Database Environment Variables & Cloudflare Bindings Templates
- **Severity:** Deployment / Operator Gap
- **Exact File & Line Proofs:**
  1. `/.env.example` lines `1–3`: contains only `PORT=3000` (no `DB_DRIVER`, `DATABASE_URL`, or `SQLITE_PATH`).
  2. `/wrangler.toml` lines `1–9`: documents optional `[[kv_namespaces]]` (`APP_STATE_KV`), with no optional `[[d1_databases]]` (`DB`) guide.
  3. `/functions/api/[[path]].ts` lines `8–11`: `CloudflarePagesEnv` only declares `APP_STATE_KV?: KVNamespace` (missing `DB?: D1Database` and `DATABASE_URL?: string`).
- **Scope-Locked Target Phase:** `Phase 02` (`/.env.example`) -> `Phase 03` (`/wrangler.toml` & `CloudflarePagesEnv`).

### Finding DB-07 — Zero Automated SQL / Multi-DB Persistence & `page_configs` Reload Tests Exist
- **Severity:** Verification Gap
- **Exact Baseline Proof (`Baseline 07` Section 5):** All `50/50` existing tests validate in-memory and mocked KV state only. Zero automated tests verify:
  - SQL DDL bootstrap & idempotent re-runs (`node:sqlite` + PostgreSQL syntax paths)
  - `page_configs` row persistence + new future `pageId` compatibility without schema changes
  - `server.ts` Express multi-request & fresh-instance reload persistence with SQLite file
  - `functions/api/[[path]].ts` D1 vs Neon vs KV precedence + DB failure fallback + Worker `0` `node:` check
- **Scope-Locked Target Phase:** `Phase 01` (`sqlStateStore.test.ts`), `Phase 02` (`server.test.ts`), `Phase 03` (`cloudflareApi.test.ts`), `Phase 04` (live E2E).

---

## 2. Per-Phase Scope Lock Summary

| Phase | Target Findings | Exclusive Allowed Files | Explicitly Forbidden Files |
| :-: | :--- | :--- | :--- |
| **Phase 01** | `DB-01`, `DB-02`, `DB-03`, `DB-05`, `DB-07` | `package.json`, `package-lock.json`, `bun.lock`, `src/core/db/{schema,sqlStateStore,sqlStateStore.test}.ts`, `src/core/{apiEngine,apiClient}.ts` | `server.ts`, `functions/*`, `src/entryPages/*`, `src/trgpages/*`, `src/components/*`, `src/App.tsx`, `src/App.Config.ts`, `wrangler.toml` |
| **Phase 02** | `DB-04`, `DB-06`, `DB-07` | `src/core/db/nodeDbAdapter.ts`, `server.ts`, `.env.example`, `server.test.ts` | `functions/*`, `src/App.tsx`, `src/App.Config.ts`, `src/entryPages/*`, `src/trgpages/*`, `src/components/*`, `wrangler.toml` |
| **Phase 03** | `DB-04`, `DB-06`, `DB-07` | `functions/api/edgeDbAdapter.ts`, `functions/api/[[path]].ts`, `functions/api/cloudflareApi.test.ts`, `wrangler.toml` | `server.ts`, `src/core/db/nodeDbAdapter.ts`, `src/App.tsx`, `src/entryPages/*`, `src/trgpages/*`, `src/components/*`, `package.json` |
| **Phase 04** | `DB-02`, `DB-07` + Docs Sync | `src/core/workspaceStore.test.ts` (if telemetry tests expanded), `README.md`, `AGENTS.md`, `docs/**`, `project/**`, `notes/**` | Functional changes to `ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`, UI CSS/layout, `App.Config.ts`, `package.json` |
