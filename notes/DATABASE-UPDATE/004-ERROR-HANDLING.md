# 004 — Error Handling & Resilience Registry (`Baseline 07 + Option-01 db0 Database Plan`)

Tracks **(1) all currently verified error guards on disk (`Baseline 07`)** and **(2) planned Phase 01–04 SQL & multi-database resilience guards**.

---

## 1. Currently Implemented & Verified Error Handling (`Baseline 07`)

| Area | Implemented Guard | Verified Path & Lines | Status |
| :--- | :--- | :--- | :--- |
| API Payload Limit & Malformed JSON | Rejects >`100kb` (`413 PAYLOAD_TOO_LARGE`) and invalid JSON (`400 INVALID_JSON`); catches internal errors cleanly (`500 INTERNAL_ERROR`) | `src/core/apiEngine.ts:133-183`, `server.ts:65-89` | **Implemented & Verified** |
| Route & ID Validation | `parsePositiveId`, `400 INVALID_CHAT_ID`/`INVALID_TASK_ID`/`INVALID_MESSAGE`/`INVALID_TASK_TITLE`/`INVALID_APP_CONFIG`, `404` JSON codes | `src/core/apiEngine.ts:101-105, 342-627` | **Implemented & Verified** |
| Profile Upstream Timeout & Fallback | `randomuser.me` `AbortController` (`3000ms` default) degrades cleanly to built-in USA Girls pool (`200 OK`, `sourceUsed: 'builtin-fallback'`) | `src/core/apiEngine.ts:107-127, 433-453` | **Implemented & Verified** |
| Cloudflare KV Corrupt / Outage Guard | `createKvStateStore()` wraps `kv.get`/`kv.put` in `try/catch` and ignores invalid JSON; `syncFromPersistence()`/`persistState()` validate snapshots safely | `functions/api/kvStateStore.ts:31-57`, `src/core/apiEngine.ts:230-288` | **Implemented & Verified** |
| Preflight `OPTIONS` & `HEAD /api/health` Guard | `OPTIONS /api/*` (`204`), `HEAD /api/health` (`200` empty body) | `src/core/apiEngine.ts:297-317`, `server.test.ts` | **Implemented & Verified** |
| Cast-Free Worker Request Contract | Narrow structural `ApiIncomingRequest` replaces `context.request as unknown as Request` | `src/core/apiEngine.ts:64-71`, `functions/api/[[path]].ts:36-39` | **Implemented & Verified** |
| Client Timeout & Offline Fallback | `apiClient` `8000ms` `AbortController` returning typed `ApiResult<T>`; `ErrorBanner` in UI | `src/core/apiClient.ts:14-65`, `src/App.tsx` | **Implemented & Verified** |
| 3-Stage Avatar & `windowsLight` Background Cascade | `<Avatar>` primary -> `fallbackSrc` -> initials; `resolveWindowsLightBackground` local `/bg.*` -> remote URL | `ChatsPage/ui/Avatar.tsx`, `windowsLight/backgroundResolver.ts` | **Implemented & Verified** |
| Root Crash Boundary | `<ErrorBoundary>` wraps `<App />` with `"Reload view"` button | `src/components/shared/ErrorBoundary.tsx`, `src/main.tsx` | **Implemented & Verified** |
| Cloudflare Edge Route & Header Isolation | `public/_routes.json` scopes Workers to `/api/*`; `public/_headers` sets security headers & `no-store` on `/api/*` | `public/_routes.json`, `public/_headers` | **Implemented & Verified** |
| Dual CI Lockfile Guard (`npm ci` + `bun`) | `package-lock.json` (`lockfileVersion: 3`) + `bun.lock` keep npm & Bun CI aligned | `package-lock.json`, `bun.lock`, `wrangler.toml` | **Implemented & Verified** |
| Workspace Runtime Config Validation | Validates `0..120000` delay bounds inline (`role="alert"`) and shows API failures cleanly (`configNotice`) | `src/entryPages/WorkspacePage.tsx`, `src/App.tsx` | **Implemented & Verified** |
| Corrupt Global & Page Config Fallback | `resolveGlobalAppConfig()` ignores invalid DB/API sections & `pages` keys (`__proto__` blocked, whitespace strings ignored) and preserves defaults | `src/App.Config.ts`, `src/components/**/page.config.tsx` | **Implemented & Verified** |
| Pure-JSON `page.config.tsx` & Optional Prop Guards | `pageConfig.test.ts` guards `JSON.stringify`/`parse` parity & zero JSX; components fall back 1:1 when config props omitted | `src/components/pageConfig.test.ts`, UI components | **Implemented & Verified** |
| Corrupt `SupportTrgPopup` / Target ID Fallback | `resolveSupportTrgPopup()` & `resolveTargetPage()` use `hasOwnProperty` + safe fallback (`constructor` prototype keys rejected) | `SupportPage/trgPopup.tsx`, `trgRouting.ts` | **Implemented & Verified** |
| Corrupt Profile Upstream Results Guard | `parseRandomUserResults()` validates HTTPS image URLs and rejects invalid items | `src/data/profileGenerator.ts` | **Implemented & Verified** |

---

## 2. Planned Error & Resilience Guards (`DATABASE-UPDATE` · Option-01 `db0`)

| Planned Guard / Validation | Target Phase | Where It Will Live | Purpose & Failure Prevented |
| :--- | :---: | :--- | :--- |
| **Parameterized SQL Only (`db.sql\`...\``)** | **Phase 01** | `src/core/db/sqlStateStore.ts` | **Implemented & Verified (`Phase 01`):** Uses `db0` tagged template parameter binding (`?` in SQLite/D1, `$1` in PostgreSQL) — blocks SQL injection across all chat/task/config inputs. |
| **Corrupt JSON Row & Missing Table Recovery** | **Phase 01** | `src/core/db/sqlStateStore.ts` | **Implemented & Verified (`Phase 01`):** Wraps `JSON.parse` on `app_config` / `page_configs` rows, serialized write queue, and SQL read/write calls in `try/catch`; invalid/failing DB state degrades cleanly without returning `500`. |
| **Schema-Free Future `page_configs` Fallback** | **Phase 01** | `src/core/db/sqlStateStore.ts` + `App.Config.ts` | **Implemented & Verified (`Phase 01`):** Missing or unregistered `page_configs` rows resolve safely via `GLOBAL_APP_CONFIG`; `PATCH /api/config` upserts rows without `ALTER TABLE`. |
| **Edge vs Node Driver Isolation Guard** | **Phase 01–03** | `src/core/db/{schema,sqlStateStore}.ts`, `nodeDbAdapter.ts`, `edgeDbAdapter.ts` | **Implemented & Verified (`Phase 01–03`):** `npm run cf:build` compiles Worker cleanly with `WORKER_NODE_IMPORTS=0` & `WORKER_REACT_LEAKS=0`; `cloudflareApi.test.ts` & `sqlStateStore.test.ts` enforce zero `node:` imports in shared/edge files. |
| **Node Env / Directory / Connection Failure Fallback** | **Phase 02** | `src/core/db/nodeDbAdapter.ts`, `server.ts` | **Implemented & Verified (`Phase 02`):** Creates parent directory for `SQLITE_PATH` recursively; rejects invalid `DB_DRIVER`, unsupported `DATABASE_URL` schemes, or missing `DATABASE_URL` loudly; catches transient SQL query errors cleanly in `sqlStateStore` without crashing Express; disposes handles on server close. |
| **Edge Precedence & DB Outage Resilience** | **Phase 03** | `functions/api/edgeDbAdapter.ts`, `functions/api/[[path]].ts` | **Implemented & Verified (`Phase 03`):** Safely prioritizes `DB (D1) -> DATABASE_URL (Neon) -> APP_STATE_KV -> memory`; validates `DATABASE_URL` before connecting and falls back cleanly on invalid URLs or SQL outages without `500`/Worker `1101` crashes. |
