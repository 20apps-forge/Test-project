# 004 — Error Handling & Security Guard Registry (`ADMIN-V2-REACT-CLOUDFLARE-UPDATE`)

## 1. Existing Guards (Preserved from Baseline 32)
- **Backend Auth & Rate Limiting (`src/core/apiEngine.ts`):** Constant-time `API_AUTH_TOKEN` check on `/api/admin/*` (`401 UNAUTHORIZED`) + per-IP auth-failure brute-force limiter (`429 RATE_LIMITED`) + mutating rate limit (`429 RATE_LIMITED`).
- **Storage Fail-Closed (`src/core/apiEngine.ts`):** Mutating `/api/admin/*` routes roll back in-memory config/history/chats/tasks and return `503 STORAGE_WRITE_FAILED` if DB/KV save fails.
- **Admin Client (`admin/app.js`):** Structured `[CODE] message` parsing from `ApiErrorBody`, inline `401` reconnect prompt, and raw JSON syntax validation before `PATCH /api/admin/config`.

## 2. New Guards Planned in `ADMIN-V2-REACT-CLOUDFLARE-UPDATE`
- **Zero Client-Side Secret Leakage (`Phase 01–02`):** `admin/vite.config.ts` and `admin/src/api.ts` MUST NOT read or bundle `VITE_API_AUTH_TOKEN` or `API_AUTH_TOKEN`. The token stays strictly in React state (memory only) and is cleared on Disconnect.
- **Typed Fetch Timeout & Abort Guard (`Phase 01`):** `admin/src/api.ts` wraps `fetch()` with `AbortController` (`10000ms` timeout) so unreachable cross-origin Cloudflare API URLs fail cleanly with `[TIMEOUT]` instead of hanging.
- **Inline Destructive Action Confirmation (`Phase 02`):** Replace blocking `window.confirm()` on **Reset Defaults** and **Rollback** with inline `ConfirmBar` state to prevent accidental clicks without browser dialog issues.
- **Cross-Origin URL Normalization (`Phase 02`):** Validate `apiBaseUrl` (`http://` or `https://`, strip trailing slashes) before saving to `localStorage` or building `LivePreviewPane` `<iframe>` URLs.
- **Dev `/admin` Fallback (`Phase 03`):** If `admin/dist/` has not been built yet when visiting `/admin` in root Vite dev mode, return a clean `503` HTML hint (`cd admin && npm install && npm run build`, or run `admin` dev server) instead of a broken raw-TSX page.
