# 004 — Error Handling Registry (`POST-AUDIT-018-HARDENING-UPDATE`)

**Locked Baseline:** [`Baseline 21`](../BASELINE/21_PRE_AUDIT_018_HARDENING_BASELINE_FREEZE.md)

---

## 1. Existing Implemented Error Handling (Verified at Baseline 21)

| Layer | File(s) | Implemented Guard |
| :--- | :--- | :--- |
| **React UI Resilience** | `src/components/shared/ErrorBoundary.tsx` | Top-level & view-level React error boundary preventing full-page crashes with retry recovery. |
| **Avatar & Media Fallback** | `src/components/entryPages/ChatsPage/`, `src/data/profileGenerator.ts` | 3-stage avatar fallback (`remote HTTPS` → `local portrait` → `initial badge`) + `builtin-fallback` on `randomuser.me` API timeout/failure. |
| **Frontend API Client** | `src/core/apiClient.ts` | `AbortController` request timeouts, structured `ApiError` handling, and graceful offline/fallback telemetry formatting (`formatRuntimeDisplay`). |
| **API Engine Validation & Security** | `src/core/apiEngine.ts` | Strict JSON parsing, payload size limits, field/range validation (`1–2000` char messages, task status/priority), sliding-window mutating rate limiter with memory pruning, optional `API_AUTH_TOKEN` (`Bearer`/`X-Api-Key`), `requireAuthForReads`, and `/api/health` `storageHealthy` reporting (`503` on degraded storage). |
| **Multi-DB (`db0`) Layer** | `src/core/db/sqlStateStore.ts`, `src/core/db/nodeDbAdapter.ts`, `functions/api/edgeDbAdapter.ts` | Parameterized SQL statements, safe JSON parsing (`safeJsonParseObject`), schema version guard (`isSupportedSchemaVersion`), D1 batch writes, and automatic fallback to `memory` when bindings are absent. |
| **Codegen & Manifest Sync** | `scripts/sync-pages.ts`, `src/core/pageManifest.ts` | Validates `schemaVersion`, `pageId`, `group`, `folderName`, `routeIds` uniqueness, directory/manifest parity, `Page.tsx` presence, and `config.pageId === pageId`. |
| **`/manage/` Browser Page Manager** | `manage/app.js` | Rejects missing `page.manifest.json` or `Page.tsx`, catches `JSON.parse` errors on page package import, prevents deleting the last remaining `entry`/`trg` page, blocks duplicate `pageId`/`folderName`/`routeId` on install. |

---

## 2. Verified Error-Handling Gaps & Planned Guards (`POST-AUDIT-018-HARDENING-UPDATE`)

| Gap ID | Source Finding | Exact Current Failure Mode | Planned Guard & Target Phase | Status |
| :--- | :--- | :--- | :--- | :--- |
| **EH-01** | `AUDIT-01` (core) | `validatePageManifest()` silently accepts unknown root/`meta`/`assets` keys, non-string optional `meta.*` values, and `__proto__`/`constructor`/`prototype` keys nested inside `config`. | Enforce strict allowed-key sets, optional `meta.*` non-empty string validation, and recursive forbidden-key check (`hasForbiddenKeyDeep`) in `src/core/pageManifest.ts` (**Phase 01**). | **Implemented & Verified (`Phase 01`)** |
| **EH-02** | `AUDIT-04` | `sqlStateStore.load()` & `kvStateStore.load()` catch I/O read errors and return `null`, causing `apiEngine.ts` to mark `hasHydratedFromPersistence = true` permanently after a transient outage. | Re-throw persistence I/O errors from `load()` (returning `null` only for genuinely empty/unreadable JSON state) so `apiEngine.ts` leaves `hasHydratedFromPersistence = false` on catch and retries on the next request (**Phase 01**). | **Implemented & Verified (`Phase 01`)** |
| **EH-03** | `AUDIT-04` | `validateAppConfigPatch()` error messages display static ID lists even when dynamic manifest IDs are accepted. | Build error message lists from `VALID_PROVIDER_ENTRY_IDS` & `VALID_TRG_ROUTE_IDS` in `src/App.Config.ts` (**Phase 01**). | **Implemented & Verified (`Phase 01`)** |
| **EH-04** | `AUDIT-01` (`/manage/`) | `manage/app.js` allows path-traversal `folderName` (`../../evil`), whitespace-padded slugs, duplicate intra-manifest `routeIds`, unknown properties, and prototype-pollution keys in `config`. | Enforce full `page.manifest.schema.json` validation + recursive forbidden-key check (`hasForbiddenKeyDeep`) in `validateManifestObject()` (**Phase 02**). | **Implemented & Verified (`Phase 02`)** |
| **EH-05** | `AUDIT-03` | `regenerateCodegenFiles()` aborts silently (`undefined`), causing false green success toasts and broken ZIP downloads; failed installs leave partial files in `session.files`. | Return `boolean` from `regenerateCodegenFiles()`, check return value at all call sites (`manage/app.js`, `manage/index.html` via `handleManualRegenerate()`), and roll back failed installs cleanly (**Phase 02**). | **Implemented & Verified (`Phase 02`)** |
| **EH-06** | `AUDIT-03` | Corrupt/malformed ZIP uploads cause unhandled Promise rejections with zero toast/log feedback; file input value is never reset so re-uploading the same filename fails silently; ZIP `..` paths are not sanitized. | Add `normalizeSafeRelativePath()` rejecting `..`/`.`/`//`/`\0` & normalizing `\`, wrap all 4 file-input listeners in `try/catch/finally` with toast+log reporting and `e.target.value = ''` (**Phase 02**). | **Implemented & Verified (`Phase 02`)** |
| **EH-07** | `AUDIT-03` | `loadPreviewFrame()` assigns arbitrary strings (including `javascript:` / `data:`) directly to `iframe.src`. | Restrict `loadPreviewFrame()` strictly to relative paths starting with `/` (not `//`) or valid `http:`/`https:` URLs (**Phase 02**). | **Implemented & Verified (`Phase 02`)** |
