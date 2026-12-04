# `004` — Error Handling Registry (`Baseline 15`)

---

## 1. Existing Error Handling in the Codebase (Verified)
- **API Engine:** Validates JSON payloads (`413`, `415`, `400`), `AppConfig` patches (`400 INVALID_APP_CONFIG`), Bearer token auth (`401 UNAUTHORIZED`), per-minute rate limits (`429 RATE_LIMITED`), and storage write failures (`503 STORAGE_WRITE_FAILED`).
- **API Client:** `AbortController` timeouts (`500..60000` ms) returning `{ ok: false, error, code }` (`TIMEOUT`, `NETWORK_ERROR`, `HTTP_ERROR`, `EMPTY_RESPONSE`).
- **React & `/manage/`:** `ErrorBoundary.tsx`, form error alerts in `WorkspacePage`/`SupportPage`, and `showToast('error', ...)` + `addLog('error', ...)` in `manage/app.js`.

---

## 2. Error Handling Additions Planned in `Phase 01–02`
1. **Phase 01 (`P-01`):** Handle `sessionStorage` access errors gracefully (e.g., private browsing mode) when reading/saving the API Auth Token in `App.tsx` and `WorkspacePage/Page.tsx`, and surface clear feedback when `API_AUTH_TOKEN` is applied or cleared.
2. **Phase 02 (`P-02`):** Surface specific manifest validation errors (`assets.*`, `meta.label`/`meta.description`, `routeIds` regex, `group`/`folderName` mismatch, and duplicate `routeIds`) via `showToast('error', ...)` and `addLog('error', ...)` in `manage/app.js` before codegen or ZIP export.
