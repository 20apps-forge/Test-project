# `004` — Error Handling Registry & Resilience Plan (`PRODUCTION-HARDENING-024-UPDATE`)

**Baseline:** `Baseline 35` (`7949e78`)

---

## 1. Currently Implemented Error Handling (Source-Verified)

| Layer | File | Implemented Handling |
| :--- | :--- | :--- |
| **API Engine** | `src/core/apiEngine.ts` | Payload cap `100 KB` (`413 PAYLOAD_TOO_LARGE`), malformed JSON (`400 INVALID_JSON`), media-type guard (`415 UNSUPPORTED_MEDIA_TYPE`), constant-time Bearer/`X-Api-Key` auth (`401 UNAUTHORIZED`), per-IP sliding-window rate limit (`429 RATE_LIMITED`), public write block (`403 ADMIN_ONLY`), transactional in-memory rollback if `persistState()` fails (`503 STORAGE_WRITE_FAILED`). |
| **SQL Store** | `src/core/db/sqlStateStore.ts` | Idempotent `ensureSchema()` with `ALTER TABLE workspace_tasks ADD COLUMN details TEXT` migration catch, `schemaReadyPromise = null` reset on DDL failure, `ping()` health check returning `false` on error, safe JSON `safeJsonParseObject` fallback on corrupt `app_config` / `page_configs` / `config_history` rows, atomic `db.batch(...)` on Cloudflare D1, and `10`-entry cap on `config_history`. |
| **Admin API Client** | `admin/src/api.ts` | `10000ms` `AbortController` timeout (`408 TIMEOUT`), network error wrapping (`0 NETWORK_ERROR`), structured `AdminApiError(message, status, code)` parsing `[CODE] error`, safe `localStorage` try/catch. |
| **Admin UI** | `admin/src/components/ConfigSection.tsx` | Inline `jsonErr` red border + `onInvalidJson` banner feedback when `JSON.parse` fails on `onBlur`. |
| **Public App** | `src/components/ErrorBoundary.tsx` | React Error Boundary catching render exceptions in entry/target pages cleanly. |

---

## 2. Error Handling Status Across Track (`Phase 01` – `Phase 03`)

| Phase | Target File | Error Handling Improvement | Status |
| :--- | :--- | :--- | :---: |
| **Phase 01** | `src/core/db/sqlStateStore.ts` | Safe `safeJsonParseObject` + `id`/`savedAt` validation per row when loading `config_history` so a single corrupt history row never crashes hydration; enforce `10`-row cap during SQL write & D1 batching. | `Implemented` |
| **Phase 02** | `admin/src/App.tsx`, `admin/src/components/LiveDataSection.tsx` | Surface profile generator errors (`INVALID_PROFILE_MODE`, `INVALID_PROFILE_SCOPE`, `RATE_LIMITED`, `UNAUTHORIZED`) in the Admin status banner; validate `seed` input (`Number.isSafeInteger`) before sending; validate `linkedChatId` selection against `chats`. | `Pending` |
| **Phase 02** | `admin/src/components/ConfigSection.tsx` | Reset `jsonErr` to `false` and sync `jsonDraft` whenever external `value` changes (e.g., `Reset Defaults` or `Rollback`), preventing false-positive red error borders after state restoration. | `Pending` |
