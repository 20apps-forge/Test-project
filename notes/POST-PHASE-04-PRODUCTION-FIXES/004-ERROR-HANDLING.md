# `004` — Error Handling Registry (`Baseline 13`)

---

## 1. Existing Error Handling in the Codebase (Verified)
- **React UI Resilience:** `src/components/shared/ErrorBoundary.tsx` catches render errors per page/panel with fallback UI and retry trigger.
- **API Client Timeouts & Structured Errors:** `src/core/apiClient.ts` wraps `fetch` with `AbortController` timeout (`setApiClientTimeoutMs` `500..60000` ms) and returns typed `{ ok: false, status, code, error }`.
- **API Engine Validation & Auth:** `src/core/apiEngine.ts` validates JSON bodies, `AppConfig` patches (`400 INVALID_APP_CONFIG`), Bearer token auth (`401 UNAUTHORIZED`), per-minute mutating rate limits (`429 RATE_LIMITED`), and catches persistence failures cleanly (`500 INTERNAL_ERROR`).
- **Database & Edge Adapters:** `nodeDbAdapter.ts`, `edgeDbAdapter.ts`, and `sqlStateStore.ts` wrap transactions with `ROLLBACK` on error, handle `pg.Pool` idle `error` events, and support automatic `memory` fallback if persistence is unconfigured.
- **`/manage/` Editor Validation:** `manage/app.js` validates finite numbers, booleans, non-empty strings, and JSON ZIP manifests with `showToast('error', ...)`.

---

## 2. Error Handling Gaps to Add in `Phase 01–03`
1. **Phase 01 (`F-03`, `F-01`):**
   - Align `App.Config.ts` validation error message & upper bound (`500..60000` ms) so valid Workspace UI saves no longer trigger false `400 INVALID_APP_CONFIG` errors.
   - Normalize boolean env var parsing (`'true'`/`'1'`/`'yes'` vs `'false'`/`'0'`/`'no'`) for `REQUIRE_AUTH_FOR_READS` and `FORCE_SYNC_ON_READ` with safe fallback defaults.
2. **Phase 02 (`F-05`, `F-07`):**
   - Add JSON array parse validation (`JSON.parse` + `Array.isArray` check) and clear `showToast('error', ...)` feedback in `manage/app.js`, plus `Escape`/revert handling on invalid blur.
   - Guard concurrent DB read paths against accidentally reading mid-transaction `txClient`/`pendingTxQueries` state.
3. **Phase 03 (`F-08`):**
   - Validate shared chat link protocols (`http:` / `https:` only via `new URL(...)`) before rendering clickable `<a>` tags in `ChatInfoPanel.tsx` to prevent `javascript:` URL injection.
