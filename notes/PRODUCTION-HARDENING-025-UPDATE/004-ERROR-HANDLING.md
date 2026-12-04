# 004 — Error Handling Registry & Hardening Plan (`PRODUCTION-HARDENING-025-UPDATE`)

- **Locked Baseline:** `Baseline 37`
- **Source Audit:** [`notes/025-FULL-PROJECT-DEEP-FORENSIC-AUDIT-REPORT.md`](../025-FULL-PROJECT-DEEP-FORENSIC-AUDIT-REPORT.md)

---

## 1. Existing Verified Error Guards (Active at `Baseline 37`)

| Layer | Module & Location | Error Guard / Behavior | Status |
| :--- | :--- | :--- | :---: |
| **React Root** | `src/components/shared/ErrorBoundary.tsx`, `src/main.tsx` | Catches uncaught React render errors with clean recovery fallback UI. | Active |
| **Public API Client** | `src/core/apiClient.ts:32-75` | `AbortController` timeout (`TIMEOUT`), network errors (`NETWORK_ERROR`), empty JSON (`EMPTY_RESPONSE`), HTTP errors (`HTTP_ERROR`); never throws unhandled rejections. | Active |
| **HTTP / Edge Payload & Media Type** | `server.ts:109, 167-179`, `src/core/apiEngine.ts:242-274` | `100 KB` payload limit (`413 PAYLOAD_TOO_LARGE`), malformed JSON (`400 INVALID_JSON`), wrong `Content-Type` (`415 UNSUPPORTED_MEDIA_TYPE`). | Active |
| **Auth & Brute-Force Rate Limiting** | `src/core/apiEngine.ts:1470-1520`, `server.ts`, `functions/api/[[path]].ts` | Constant-time `API_AUTH_TOKEN` check (`401 UNAUTHORIZED`), production fail-closed `requireAdminAuth` (`503 ADMIN_AUTH_NOT_CONFIGURED` when token unset), pre-auth per-IP failed-attempt limiter & per-IP mutating limiter (`429 RATE_LIMITED`). | Active (`Phase 02` verified) |
| **Public Write Protection** | `src/core/apiEngine.ts:658-664` + legacy routes | Rejects public writes to `/api/config`, `/api/chats/*`, and `/api/workspace/tasks*` with `403 ADMIN_ONLY`. | Active |
| **Storage Rollback & Outage** | `src/core/apiEngine.ts:682-687, 821-825, 860-865`, `src/core/db/sqlStateStore.ts` | Restores previous in-memory state and returns `503 STORAGE_WRITE_FAILED` if DB/KV persistence throws; explicitly sets `snapshot.configHistory = []` when emptied. | Active (`Phase 02` verified) |
| **Health Liveness** | `src/core/apiEngine.ts:1438-1471` | Returns `503` if `persistence.ping()` fails on `HEAD`/`GET /api/health` or `GET /api/admin/health`. | Active |
| **Profile Upstream Fallback** | `src/data/profileGenerator.ts`, `src/core/apiEngine.ts` | Bounded `AbortController` timeout (`apiTimeoutMs`) on `randomuser.me` with automatic `builtin-fallback` (`200 OK`). | Active |
| **Admin V2 API Client** | `admin/src/api.ts`, `admin/src/App.tsx`, `admin/src/components/*` | Typed `AdminApiError` with status/code, explicit `401` reconnect prompt, inline dismissible alert banner, `ConfirmBar`, `resolveSafeHttpBaseUrl`, `FORBIDDEN_PATH_KEYS` & `sanitizeConfigPatchForApi`, buffered numeric drafts, `msgBusy`/`taskBusy` locks preserving input on failure, `'Offline / Unknown'` health state. | Active (`Phase 03` verified) |
| **`/manage/` ZIP & Path Safety** | `manage/app.js`, `manage/zip.js` | Blocks path traversal & null bytes, enforces CRC-32 & decompressed size bounds, rolls back failed installs, blocks forbidden prototype keys in JSON edits, and refuses deleting the last remaining `entry` or `trg` page in both `confirmDeletePage` and `doDeletePage`. | Active (`Phase 04` verified) |

---

## 2. Planned New Error Guards & Fixes (`Phase 01` – `Phase 04`)

| Target Phase | Audit ID | Missing / Broken Guard at `Baseline 37` | Exact Guard to Add |
| :---: | :---: | :--- | :--- |
| **Phase 02** | `AUDIT25-03` | Production deployments with unset `API_AUTH_TOKEN` leave `/api/admin/*` unauthenticated. | **IMPLEMENTED & VERIFIED (`2026-12-04`):** Enforces `requireAdminAuth` in production (`NODE_ENV === 'production'` unless `ALLOW_UNAUTHENTICATED_ADMIN=true` or `REQUIRE_ADMIN_AUTH=false`), returning `503` `{ code: 'ADMIN_AUTH_NOT_CONFIGURED' }` on `/api/admin/*`. |
| **Phase 02** | `AUDIT25-04` | `GET /api/config` emits `Cache-Control: public` even when `REQUIRE_AUTH_FOR_READS=true`. | **IMPLEMENTED & VERIFIED (`2026-12-04`):** Emits `Cache-Control: private, no-store` + `Vary: Origin, Authorization, X-Api-Key` when `requireAuthForReads` is active; `public, max-age=0, must-revalidate` + `Vary: Origin` otherwise. |
| **Phase 02** | `AUDIT25-08` | Deleting a text message from a missed-call thread sets `lastMsg = 'No messages'`. | **IMPLEMENTED & VERIFIED (`2026-12-04`):** Inspects latest remaining item (`text` OR `call`) to compute accurate `lastMsg` & `isMissedCall`. |
| **Phase 02** | `AUDIT25-09` | `PATCH /api/admin/chats/:id` ignores unknown keys; `POST /api/admin/config/rollback` skips non-object check. | **IMPLEMENTED & VERIFIED (`2026-12-04`):** Enforces `ALLOWED_CHAT_PATCH_KEYS` (`400 INVALID_CHAT_PATCH`) and rejects non-object rollback payloads (`400 INVALID_ROLLBACK_ID`). |
| **Phase 02** | `AUDIT25-17` | Empty `config_history` SQL table omits `configHistory` from snapshot, leaving stale isolate cache. | **IMPLEMENTED & VERIFIED (`2026-12-04`):** Explicitly sets `snapshot.configHistory = []` when persisted rows exist and history table is empty. |
| **Phase 03** | `AUDIT25-05` | Visiting `/admin` without trailing slash triggers ES module MIME error (`text/html`). | **IMPLEMENTED & VERIFIED (`2026-12-04`):** Redirects exact `/admin` -> `302 /admin/` preserving query string in `vite.config.ts` (verified via curl & live Chromium). |
| **Phase 03** | `AUDIT25-06` | `LivePreviewPane` lacks `http:`/`https:` scheme guard & cross-origin preview fails under `X-Frame-Options: SAMEORIGIN`. | **IMPLEMENTED & VERIFIED (`2026-12-04`):** Added `resolveSafeHttpBaseUrl()` in `admin/src/api.ts` + `LivePreviewPane.tsx` and `ADMIN_FRAME_ANCESTORS` CSP `frame-ancestors` support in `server.ts`. |
| **Phase 03** | `AUDIT25-11` | Enabling `REQUIRE_AUTH_FOR_READS=true` causes opaque `401` error on `/` boot. | **IMPLEMENTED & VERIFIED (`2026-12-04`):** Surfaces clear `'Public read access requires API authorization token.'` banner in `src/App.tsx` on `401`. |
| **Phase 03** | `AUDIT25-13` | Clearing a number input coerces `"" -> 0`; `handleUpdatePath` does not reject prototype keys. | **IMPLEMENTED & VERIFIED (`2026-12-04`):** Buffered `numDraft` in `ConfigSection.tsx` and blocked `FORBIDDEN_PATH_KEYS` in `admin/src/App.tsx`. |
| **Phase 03** | `AUDIT25-14` | Failed message/task submit erases typed input and allows double-click duplicate POSTs. | **IMPLEMENTED & VERIFIED (`2026-12-04`):** Mutation callbacks return `Promise<boolean>`, `msgBusy`/`taskBusy` prevent double submit, inputs clear only on `true`, stale drafts sync cleanly. |
| **Phase 03** | `AUDIT25-15` | Offline Admin V2 falsely shows `'Degraded (503)'` and `JsonInspectorSection` renders `"null"`. | **IMPLEMENTED & VERIFIED (`2026-12-04`):** `OverviewSection` renders `'Offline / Unknown'`, `JsonInspectorSection` renders `'{}'`, Save Changes submits scoped & `pageId`-sanitized patches. |
| **Phase 04** | `AUDIT25-19` | `/manage/` permits deleting every entry or target page package via direct `doDeletePage()`. | **IMPLEMENTED & VERIFIED (`2026-12-04`):** Guarded both `confirmDeletePage` and `doDeletePage` against deleting the last remaining `entry` or `trg` page package, verified via `scripts/manageApp.test.ts` (`107/107` PASS). |
