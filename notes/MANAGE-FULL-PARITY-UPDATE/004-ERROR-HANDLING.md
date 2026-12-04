# `004` — Error Handling Registry (`MANAGE-FULL-PARITY-UPDATE`)

> **Authoritative Baseline:** [`notes/BASELINE/19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md`](../BASELINE/19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md)  
> **Forensic Audit & Scope Lock:** [`001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md`](./001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md)

---

## 1. Currently Implemented Error Handling (Verified at Baseline 19)

| Layer | File & Location | Implemented Error Guard |
| :--- | :--- | :--- |
| **React UI Error Boundaries** | `src/components/shared/AppErrorBoundary.tsx`, `SectionErrorBoundary.tsx` | Isolates render crashes at root and per-section (`ChatSidebar`, `ChatArea`, `ChatInfoPanel`, `WorkspacePage`, `SupportPage`, `windowsLight`) with recovery UI. |
| **API Client & Offline Resilience** | `src/core/apiClient.ts` (`requestJson` L140–245) | `AbortController` timeout (`apiTimeoutMs`), optional Bearer token (`API_AUTH_TOKEN`), structured `ApiError` parsing, and fallback to local state when backend is unreachable. |
| **Express & Edge REST API Engine** | `src/core/apiEngine.ts`, `server.ts` (L80–149), `functions/api/[[path]].ts` | 100kb payload limit (`413 PAYLOAD_TOO_LARGE`), `401 UNAUTHORIZED` Bearer token check, `429 RATE_LIMITED` mutating request guard, CORS origin check (`403 CORS_ORIGIN_FORBIDDEN`), and strict JSON field validation (`400 INVALID_*`). |
| **Multi-DB (`db0`) SQL & KV Persistence** | `src/core/db/sqlStateStore.ts` (L52–95, L132–160, L792–826), `functions/api/kvStateStore.ts` | Serialized write queue (`writeQueue`), SQL transactions (`BEGIN IMMEDIATE` / `BEGIN` + `COMMIT` / `ROLLBACK`) or Cloudflare D1 atomic `d1.batch(statements)`, schema version check (`isSupportedSchemaVersion`), and safe JSON object parsing (`safeJsonParseObject`). |
| **Page Codegen CLI (`pages:sync`)** | `scripts/sync-pages.ts` (L33–97) | Rejects missing `page.manifest.json`, missing `Page.tsx`, invalid JSON, `group` mismatch, `folderName` mismatch, duplicate `pageId`, and duplicate `routeIds`. |
| **`/manage/` Browser Package Manager** | `manage/app.js` (L52–79, L104–138, L553–629), `manage/zip.js` | Non-recursive preview URL guard (`checkRecursivePreviewUrl`), ZIP signature validation, `config.pageId === pageId` check, duplicate `pageId`/`routeId` check, and clean ZIP export (`manage/` exclusion). |

---

## 2. Error-Handling Gaps Scheduled to Add in `MANAGE-FULL-PARITY-UPDATE`

| Finding ID | Target Phase | File & Function | Error Guard Being Added |
| :--- | :--- | :--- | :--- |
| **`MP-01`** | **Phase 01 (`IMPLEMENTED`)** | `src/core/pageManifest.ts` (`validatePageManifest`) | 1. Rejects `pageId` not matching `/^[a-z0-9][a-z0-9-]*$/i`.<br>2. Rejects `folderName` not matching `/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/`.<br>3. Rejects empty `routeIds` (`routeIds.length === 0`).<br>4. Rejects `routeIds[i]` not matching `/^[a-z0-9][a-z0-9-]*$/i` or duplicate `routeIds` inside the same manifest.<br>5. Rejects `config.pageId !== pageId`. |
| **`MP-04`** | **Phase 01 (`IMPLEMENTED`)** | `src/core/db/sqlStateStore.ts` (`resolvePageGroup`) | Prevents misclassification of dynamically installed `entry` pages as `'trg'` in `page_configs` by checking `INSTALLED_ENTRY_PAGE_IDS` and `PAGE_MANIFESTS[pageId]?.group === 'entry'`. |
| **`MP-02`** | **Phase 02 (`IMPLEMENTED`)** | `manage/app.js` (`installPageEntries`, `parseManifestsFromSessionFiles`) | 1. Rejects single-page ZIP/folder import when `Page.tsx` is missing at root (`'Import rejected: Page.tsx not found at root of page package.'`) and catches invalid `JSON.parse()` cleanly.<br>2. Rejects project archive page folder in `parseManifestsFromSessionFiles()` when `src/pages/<group>/<folderName>/Page.tsx` is missing. |
| **`MP-03`** | **Phase 02 (`IMPLEMENTED`)** | `manage/app.js` (`installPageEntries`, `regenerateCodegenFiles`) | 1. Rejects single-page import when `existing.group === manifest.group && existing.folderName === manifest.folderName` (`'Import rejected: Duplicate folder ...'`).<br>2. Rejects codegen regeneration if two manifests share the same `${m.group}/${m.folderName}`. |
