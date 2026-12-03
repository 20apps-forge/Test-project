# 002 — A–Z Scope-Locked Phase Roadmap (`DATABASE-UPDATE` · Option-01 `db0`)

**Anchored Baseline:** [`../BASELINE/07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md`](../BASELINE/07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md)  
**Total Phases:** `4` sequential, independently verifiable phases (`Phase 01` -> `Phase 04`).

---

## Strict Untouched-Feature Contract (Applies to Every Phase)
Across **all 4 phases**:
- **Zero visual or behavioral regressions:** UI styling, CSS tokens, layout breakpoints, all 5 `page.config.tsx` files, `App.Config.ts` validation/cascade, popup flows (`ChatsEntryPopup` timing & backdrop lock), `WorkspacePage` non-modal design (`AGENTS.md` Rule 2.1), and existing `/api/*` JSON contracts remain **100% unchanged**.
- **Edge & Lockfile Integrity:** Cloudflare Pages Functions bundle (`npm run cf:build`) MUST always contain **`0` `node:` imports** and **`0` React/JSX leaks**, and `npm ci --dry-run` + `bun install --frozen-lockfile --dry-run` MUST pass cleanly.

---

## Phase Breakdown & Exact Per-Phase Scope Locks

### Phase 01 — `db0` Dependency Setup, Normalized Multi-DB SQL Engine (`src/core/db/`) & Telemetry Types
- **Fixes Audit Findings:** `DB-01`, `DB-02`, `DB-03`, `DB-05`, partial `DB-07`.
- **Exact Scope Lock (Allow-Listed Files ONLY):**
  - **Install Packages (`install_applet_package` + lockfile sync):**
    - Add runtime packages: `db0`, `pg`, `@neondatabase/serverless` (plus `@types/pg` dev type support in same batched call). Zero native C++ addons (`better-sqlite3` excluded!).
  - **Create:**
    - `/src/core/db/schema.ts` — Pure TypeScript DDL & dialect types (`SqlDialect = 'sqlite' | 'postgresql'`) defining the 6 normalized tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`).
    - `/src/core/db/sqlStateStore.ts` — Runtime-agnostic `createSqlStateStore(db, dialect)` implementing `ApiStatePersistence` (`load()`, `save()`, idempotent schema bootstrap, safe JSON parsing, `db.sql\`...\`` parameterized queries, zero `node:` imports).
    - `/src/core/db/sqlStateStore.test.ts` — Unit/integration suite testing `node:sqlite` persistence, `app_config` + `page_configs` row roundtrips, future unknown/new `page_id` fallback & save, operational chat/message/task persistence, and corrupt/failing DB resilience.
  - **Modify:**
    - `/src/core/apiEngine.ts` — Extend `ApiStorageMode` (`'memory' | 'cloudflare-kv' | 'sqlite' | 'postgresql' | 'cloudflare-d1' | 'custom'`) without changing any API route contracts.
    - `/src/core/apiClient.ts` — Update `formatRuntimeDisplay()` to map `'sqlite' -> 'SQLite (Node)'`, `'postgresql' -> 'PostgreSQL'`, `'cloudflare-d1' -> 'Cloudflare D1'`.
- **Explicitly Untouched:** `/server.ts`, `/functions/*`, `/src/entryPages/*`, `/src/trgpages/*`, `/src/components/*`, `/src/App.tsx`, `/src/App.Config.ts`, `/wrangler.toml`.
- **Exit Gate:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`50` baseline + new `sqlStateStore` tests passing), `npm run cf:build` (`0` `node:`/`react` in Worker), `npm ci --dry-run` + `bun install --frozen-lockfile --dry-run` + `bun audit` (`0` vuln), `compile_applet`, `lint_applet`.

### Phase 02 — Node.js / VPS / cPanel Multi-DB Auto-Connector (`server.ts` & `.env.example`)
- **Fixes Audit Findings:** `DB-04` (Node side), `DB-06` (Node env), partial `DB-07`.
- **Exact Scope Lock (Allow-Listed Files ONLY):**
  - **Create:**
    - `/src/core/db/nodeDbAdapter.ts` — Node-only connector factory imported strictly by `/server.ts` (NEVER by `apiEngine.ts` or `functions/*`). Inspects `DB_DRIVER`, `DATABASE_URL`, `SQLITE_PATH`:
      - If explicit `persistence` passed in tests (`createApiApp({ persistence })`), uses it directly.
      - If `DATABASE_URL` set -> `postgresql` (`pg` on TCP Postgres) or `neon` (when `DB_DRIVER=neon` / Neon HTTP mode).
      - If `SQLITE_PATH` set (or Node production persistent default when configured) -> `node-sqlite` (Node 22 built-in `node:sqlite`, creating parent dir cleanly, **zero C++ compile on cPanel/VPS**).
      - If `DB_DRIVER=memory` or disabled -> `'memory'` fallback.
  - **Modify:**
    - `/server.ts` — Wire `resolveNodePersistence()` cleanly into `createApiApp()` / `startServer()` (preserving clean test isolation when `createApiApp()` is called in tests without env/options!).
    - `/.env.example` — Document `DB_DRIVER`, `SQLITE_PATH`, `DATABASE_URL` safely (no secrets).
    - `/server.test.ts` — Add tests proving SQLite file persistence across two independent `createApiApp` restarts (`PATCH /api/config` `pages` override + messages + tasks persist on disk & reload cleanly, `/api/health` reports `storageMode: 'sqlite'`, invalid config still returns `400`).
- **Explicitly Untouched:** `/functions/*`, `/wrangler.toml`, `/src/App.tsx`, `/src/App.Config.ts`, all React UI files, `/package.json`.
- **Exit Gate:** `npm run lint` (`0` errors across BOTH app & `functions/`), `npm test`, `npm run cf:build` (verify adding Node adapter didn't touch Worker bundle!), `compile_applet`, `lint_applet`.

### Phase 03 — Cloudflare Pages Functions Multi-DB Connector (`D1` + `Neon/Postgres` + `KV` Fallback)
- **Fixes Audit Findings:** `DB-04` (Edge side), `DB-06` (Cloudflare bindings), `DB-07`.
- **Exact Scope Lock (Allow-Listed Files ONLY):**
  - **Create:**
    - `/functions/api/edgeDbAdapter.ts` — Strictly edge-safe DB factory using ONLY `db0/connectors/cloudflare-d1` (`DB` D1Database binding) and `db0/connectors/neon` (`DATABASE_URL` HTTP/WebSocket Postgres) — zero `node:*` imports, zero TCP `pg` imports.
  - **Modify:**
    - `/functions/api/[[path]].ts` — Extend `CloudflarePagesEnv` (`DB?: D1Database`, `DATABASE_URL?: string`, `APP_STATE_KV?: KVNamespace`), implement safe precedence (`D1 -> DATABASE_URL -> APP_STATE_KV -> memory`) with per-binding `WeakMap` caching and graceful fallback on DB errors.
    - `/wrangler.toml` — Append optional commented `[[d1_databases]]` (`binding = "DB"`) template below commented `APP_STATE_KV` so zero-config `wrangler pages dev dist` continues booting cleanly in `memory` mode.
    - `/functions/api/cloudflareApi.test.ts` — Add mocked D1 persistence test, Neon/URL precedence test, KV fallback test, and SQL outage degradation test.
- **Explicitly Untouched:** `/server.ts`, `/src/core/db/nodeDbAdapter.ts`, frontend UI components, `/src/App.tsx`, `/src/App.Config.ts`, `/package.json`.
- **Exit Gate:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test`, `npm run cf:build` (verify `.wrangler/functions-dist/index.js` has **`0` `node:` imports** and **`0` React/JSX leaks**), live `wrangler pages dev dist` HTTP probe, `compile_applet`, `lint_applet`.

### Phase 04 — Telemetry Verification, Live Dual-Runtime E2E, Docs Sync & Final Sign-Off
- **Fixes Audit Findings:** Remainder of `DB-02`, `DB-07`, and full governance parity.
- **Exact Scope Lock (Allow-Listed Files ONLY):**
  - **Modify (Telemetry unit check + Docs Only):**
    - `/src/core/workspaceStore.test.ts` — Ensure `formatRuntimeDisplay()` tests cover `'sqlite'`, `'postgresql'`, and `'cloudflare-d1'`.
    - `/README.md`, `/AGENTS.md`, `/docs/**` (`reference/configuration.md`, `guides/configuration.md`, `architecture/*.md`, `api/http-and-edge-api.md`, `development/local-setup.md`, `index.md`, `MANIFEST.md`), `/project/**`, `/notes/**`.
- **Explicitly Untouched:** All React UI views/popups/styles, `src/core/apiEngine.ts`, `server.ts`, `functions/*`, `package.json`, `wrangler.toml`.
- **Exit Gate:** Live Playwright browser checks on BOTH Express (`NODE_ENV=production` + SQLite DB persistence across process restart!) and `wrangler pages dev dist`, `18/18` governance dirs (`README.md` + `MANIFEST.md`), `0` broken Markdown links, `npm run lint`, `npm test`, `npm run cf:build`, `npm ci --dry-run`, `bun install --frozen-lockfile --dry-run`, `bun audit`, `compile_applet`, `lint_applet`.

---

## বাংলা / Banglish সংক্ষিপ্ত রোডম্যাপ
- **Phase 01:** `db0` (+ `pg`, `@neondatabase/serverless`) ইনস্টল করে shared `src/core/db/` SQL repository ও ৬টি টেবিল (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`) তৈরি + `storageMode` টাইপ আপডেট।
- **Phase 02:** `server.ts` (VPS / cPanel / Local)-এ `node:sqlite` (zero C++ build) ও PostgreSQL অটো-সিলেকশন + restart persistence টেস্ট।
- **Phase 03:** Cloudflare Pages Functions (`functions/api/[[path]].ts`)-এ `Cloudflare D1` ও `Neon/Postgres` edge-safe কানেক্টর (`0` `node:` imports) + KV/memory ফলব্যাক।
- **Phase 04:** Runtime telemetry টেস্ট, Express (SQLite) + Wrangler live Playwright যাচাই, এবং সব ডকুমেন্ট (`README`, `docs/`, `project/`, `notes/`) সিঙ্ক।
