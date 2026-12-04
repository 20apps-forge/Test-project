# `004` — Error Handling Registry & Hardening Plan (`PRODUCTION-HARDENING-020-UPDATE`)

- **Baseline Anchor:** `Baseline 25` (`notes/BASELINE/25_PRE_AUDIT_020_HARDENING_BASELINE_FREEZE.md`)
- **Purpose:** Ground-truth inventory of **all existing error handling active at Baseline 25** plus **all new error guards to be added across Phases 01–03**.

---

## 1. Active Error Handling Verified at Baseline 25

| Layer | File(s) | Existing Guard / Error Code | Verified Behavior |
| :--- | :--- | :--- | :--- |
| **API Auth & Rate Limit** | `src/core/apiEngine.ts` | `401 UNAUTHORIZED`, `429 RATE_LIMITED` | Constant-time token comparison (`timingSafeStringEqual`); per-IP sliding window (`120/min` default) with bounded Map eviction. *(Gap: `AUDIT20-01` runs auth before rate limit.)* |
| **Request Payload & JSON** | `src/core/apiEngine.ts`, `server.ts` | `413 PAYLOAD_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`, `400 INVALID_JSON` | 100 KB cap enforced both in Express raw middleware and Web Standard `readJsonBody()`. *(Gap: `AUDIT20-07` allows missing `Content-Type` header on non-empty bodies.)* |
| **Config Validation** | `src/App.Config.ts`, `src/core/pageManifest.ts` | `400 INVALID_APP_CONFIG` | Rejects unknown keys, `__proto__`/`constructor`/`prototype`, invalid enums, non-HTTPS/unsafe URLs, out-of-range timeouts, and blank strings. *(Gap: `AUDIT20-16` raw array copy in `pageManifest.ts`.)* |
| **Chat & Task Endpoints** | `src/core/apiEngine.ts` | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND`, `400 INVALID_MESSAGE`, `400 INVALID_TASK_TITLE`, `400 INVALID_TASK_DETAILS`, `400 INVALID_TASK_ID`, `404 TASK_NOT_FOUND`, `400 INVALID_TASK_PATCH`, `400 INVALID_TASK_STATUS`, `400 INVALID_TASK_PRIORITY`, `400 INVALID_LINKED_CHAT_ID` | Atomic staged validation on `PATCH /api/workspace/tasks/:id`; full rollback on storage write failure. *(Gap: `AUDIT20-08` does not check if `linkedChatId` exists in `chats`.)* |
| **Storage Write & Health** | `src/core/apiEngine.ts`, `src/core/db/*`, `functions/api/*` | `503 STORAGE_WRITE_FAILED`, `503` on `/api/health` when `ping()` fails | Rolls back in-memory mutations when `persistence.save()` rejects; `/api/health` runs live DB `ping()`. *(Gaps: `AUDIT20-02` swallows `persistence.load()` error before write; `AUDIT20-03` D1 100-param crash.)* |
| **External Profile API** | `src/core/apiEngine.ts`, `src/data/profileGenerator.ts` | Timeout (`AbortController`) + local fallback (`builtin-fallback`) | If `randomuser.me` fails/times out or returns malformed/non-HTTPS URLs, falls back deterministically to local USA Girls identities without failing the request. |
| **Frontend API Client** | `src/core/apiClient.ts` | `8000ms` timeout (`AbortController`), typed `ApiResult<T>`, exact server error parsing | Converts network timeouts, non-JSON responses, and HTTP `4xx`/`5xx` into `{ ok: false, error, code, status }`. |
| **React Error Boundaries & Rollbacks** | `src/components/shared/ErrorBoundary.tsx`, `src/App.tsx`, `src/pages/entry/WorkspacePage/Page.tsx` | Component crash fallback + retry button; optimistic rollback on chat read/mute/task failures + dismissible `errorBanner` | Isolates runtime React exceptions per view; rolls back failed UI actions cleanly. *(Gaps: `AUDIT20-10` race/double-submit; `AUDIT20-11` `SupportPage` masks exact error.)* |
| **Dev `/manage/` Tool** | `manage/app.js`, `manage/zip.js`, `scripts/sync-pages.ts` | Path-traversal sanitizer, ZIP CRC32/bounds check, duplicate `pageId`/`folderName`/`routeId` guard, JSON parse try/catch, toast + log output | Rejects unsafe ZIP paths, malformed manifests, duplicate IDs, and last-page deletion. *(Gaps: `AUDIT20-12` `workspace-control` deletion; `AUDIT20-16` array forbidden-key check.)* |

---

## 2. Planned New Error Guards (Phases 01–03)

| Phase | Finding ID | New Error Guard / Behavior to Add | Expected Error Code / User Feedback | Status |
| :---: | :---: | :--- | :--- | :---: |
| **Phase 01** | `AUDIT20-01` | Dedicated per-IP auth-failure brute-force limiter (`authFailureTimestampsByIp`) checked before `timingSafeStringEqual` | `429 RATE_LIMITED` after per-IP threshold exceeded | **Implemented & Verified** |
| **Phase 01** | `AUDIT20-02` | Fail-closed `syncFromPersistence(true, true)` on mutating requests if `persistence.load()` throws | `503 STORAGE_WRITE_FAILED` (blocks stale-baseline DB overwrite, zero `save()` calls) | **Implemented & Verified** |
| **Phase 01** | `AUDIT20-03` | Atomic parameter-free leading `DELETE` + `INSERT` inside `d1.batch()` + `MAX_MESSAGES_PER_CHAT = 500`, `MAX_WORKSPACE_TASKS = 500` caps | Eliminates D1 `100`-param `503 STORAGE_WRITE_FAILED` crash permanently (verified with `105+` msgs & tasks) | **Implemented & Verified** |
| **Phase 01** | `AUDIT20-07` | Reject non-empty request bodies with missing `Content-Type` header (`express.raw({ type: () => true })` + `readJsonBody`) | `415 UNSUPPORTED_MEDIA_TYPE` (`Content-Type must be application/json`) | **Implemented & Verified** |
| **Phase 01** | `AUDIT20-08` | Verify `linkedChatId` exists in `chats` during `POST /api/workspace/tasks` | `400 INVALID_LINKED_CHAT_ID` (`Referenced linkedChatId does not exist`) | **Implemented & Verified** |
| **Phase 01** | `AUDIT20-14` | Add `Permissions-Policy` + `Cache-Control: no-store` + resolved CORS headers to Express `413`/`500` error middleware | Consistent security & error headers across Express & Cloudflare Edge | **Implemented & Verified** |
| **Phase 02** | `AUDIT20-10` | Sequence counter (`chatThreadSeqRef`) in `handleSelectChat` + in-flight submit locks (`sendingMessageRef` & `submittingRef`/`isSubmitting`) in `handleSendMessage` & `SupportPage.handleSubmit` | Prevents stale response overwrite & duplicate submissions | **Implemented & Verified** |
| **Phase 02** | `AUDIT20-11` | Exact server error propagation via `setLastTaskSubmitError`/`getLastTaskSubmitError` + dynamic prefix-aware subject `maxLength` & `2000`-char details cap | Displays exact validation/auth/rate-limit/network error in `SupportPage` `role="alert"` | **Implemented & Verified** |
| **Phase 03** | `AUDIT20-12` | Guard against deleting required core `workspace-control` page in both `confirmDeletePage` & `doDeletePage` in `manage/app.js`, and build `TRG_PAGE_REGISTRY` dynamically from `INSTALLED_TRG_MANIFESTS` | Error toast: `Cannot delete required core page "workspace-control".`; uninstalled target routes excluded | **Implemented & Verified** |
| **Phase 03** | `AUDIT20-16` | Run `hasForbiddenKeyDeep` on edited JSON arrays in `manage/app.js`, defer `URL.revokeObjectURL` in `exportCleanZip`, and deep-validate array elements/keys in `src/core/pageManifest.ts` | Rejects `__proto__`/`constructor`/`prototype` & element type mismatches in array config patches (`400 INVALID_APP_CONFIG`) | **Implemented & Verified** |
