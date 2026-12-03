# 004 — Error Handling & Resilience Registry (`JSON-PAGE-MANAGER-UPDATE`)

**Baseline Anchor:** `Baseline 10` (`notes/PRODUCTION-READY-UPDATE/004-ERROR-HANDLING.md`)

---

## 1. Existing Verified `Baseline 10` Error Guards (Preserved Unchanged)
- **Storage Write Rollback (`503 STORAGE_WRITE_FAILED`):** All mutating routes in `src/core/apiEngine.ts` roll back in-memory state if `persistence.save()` fails.
- **Strict API Input & Security Guards:** `413 PAYLOAD_TOO_LARGE` (`100kb`), `415 UNSUPPORTED_MEDIA_TYPE`, `401 UNAUTHORIZED` (`API_AUTH_TOKEN`), `429 RATE_LIMITED`, `400 INVALID_APP_CONFIG`, and prototype-key rejection (`__proto__`, `constructor`, `prototype`).
- **UI Resilience:** React `<ErrorBoundary>`, 3-stage `Avatar` fallback, `AbortController` API timeouts, and `errorBanner` notifications.

---

## 2. New Error Guards Planned for `Phase 01` – `Phase 05`

| Guard ID | Phase | Target Module | Failure Scenario | Required Error Handling |
| :--- | :---: | :--- | :--- | :--- |
| **`ERR-JPM-01`** | Phase 01 | `src/core/pageManifest.ts` | Malformed JSON patch, wrong primitive type (`number`/`boolean`/`string`), or unknown config key | Reject with `{ ok: false, error }` (`400 INVALID_APP_CONFIG` in API); fall back safely to `manifest.config` in `resolveConfigFromShape()`. |
| **`ERR-JPM-02`** | Phase 02 | `scripts/sync-pages.ts` | Missing `page.manifest.json`, invalid JSON, duplicate `pageId`, duplicate `routeIds`, or missing `Page.tsx` | Fail fast at `pages:sync` with clear non-zero exit message naming the offending folder/manifest before Vite/Wrangler runs. |
| **`ERR-JPM-03`** | Phase 03 | `src/App.Config.ts` & `sqlStateStore.ts` | Currently active `activeEntryPageId` or `activeTrgPageId` was uninstalled/deleted while DB still holds old `routing` row | `resolveGlobalAppConfig()` automatically falls back to the first installed page in that group; `sqlStateStore.load()` ignores orphaned `page_configs` rows without crashing. |
| **`ERR-JPM-04`** | Phase 04 | `server.ts` & `vite.config.ts` | Path traversal attempt via `/manage/../../etc/passwd` or accessing `/manage/` in `NODE_ENV=production` | Normalize & confine dev static path strictly inside `<root>/manage/`; in production, return normal SPA fallback (never serve `manage/`). |
| **`ERR-JPM-05`** | Phase 05 | `manage/app.js` | Installing a page `.zip` without `page.manifest.json`, duplicate `pageId`, or attempting to delete the last remaining `EntryPage`/`trgPage` | Block install with clear UI toast/log error; warn or block deleting the final page in a group if `0` pages would remain; validate JSON types inline before saving. |
