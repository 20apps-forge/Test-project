# 004 — Error Handling & Resilience Registry (Baseline 05 + Cloudflare Phases 01–04)

Tracks **(1) all verified implemented error guards on disk (`Baseline 05 + Phase 01–04`)** and **(2) confirmation of zero remaining planned guards**.

---

## 1. Currently Implemented & Verified Error Handling

| Area | Implemented Guard | Verified Path & Lines | Status |
| :--- | :--- | :--- | :--- |
| API Payload Limit & Malformed JSON | Rejects >`100kb` (`413 PAYLOAD_TOO_LARGE`) and invalid JSON (`400 INVALID_JSON`); catches internal errors cleanly (`500 INTERNAL_ERROR`) | `src/core/apiEngine.ts`, `server.ts:65-89` | **Implemented & Verified** |
| Route & ID Validation | `parsePositiveId`, `400 INVALID_CHAT_ID`/`INVALID_TASK_ID`/`INVALID_MESSAGE`/`INVALID_TASK_TITLE`/`INVALID_APP_CONFIG`, `404` JSON codes | `src/core/apiEngine.ts` | **Implemented & Verified** |
| Profile Upstream Timeout & Fallback | `randomuser.me` `AbortController` (`3000ms` default) degrades cleanly to built-in USA Girls pool (`200 OK`, `sourceUsed: 'builtin-fallback'`) | `src/core/apiEngine.ts` | **Implemented & Verified** |
| **Cloudflare KV Corrupt / Outage Guard** *(Phase 01)* | `createKvStateStore()` wraps `kv.get`/`kv.put` in `try/catch` and ignores non-object/array JSON; `syncFromPersistence()`/`persistState()` validate snapshots safely without crashing `/api/*` | `functions/api/kvStateStore.ts`, `src/core/apiEngine.ts`, `functions/api/cloudflareApi.test.ts` | **Implemented & Verified (Phase 01)** |
| **Preflight `OPTIONS` & `HEAD /api/health` Guard** *(Phase 01)* | `OPTIONS /api/*` returns `204` (`Allow` + `Access-Control-Allow-*`), `HEAD /api/health` returns `200` empty body instead of `404 NOT_FOUND` | `src/core/apiEngine.ts`, `functions/api/cloudflareApi.test.ts`, `server.test.ts` | **Implemented & Verified (Phase 01)** |
| **Cast-Free Worker Request Contract** *(Phase 01)* | Narrow structural `ApiIncomingRequest` replaces `context.request as unknown as Request` across DOM & `@cloudflare/workers-types` | `src/core/apiEngine.ts`, `functions/api/[[path]].ts` | **Implemented & Verified (Phase 01)** |
| Client Timeout & Offline Fallback | `apiClient` `8000ms` `AbortController` returning typed `ApiResult<T>`; `ErrorBanner` in UI | `src/core/apiClient.ts`, `src/App.tsx` | **Implemented & Verified** |
| 3-Stage Avatar & `windowsLight` Background Cascade | `<Avatar>` primary -> `fallbackSrc` -> initials; `resolveWindowsLightBackground` local `/bg.*` -> remote URL | `ChatsPage/ui/Avatar.tsx`, `windowsLight/backgroundResolver.ts` | **Implemented & Verified** |
| Root Crash Boundary | `<ErrorBoundary>` wraps `<App />` with `"Reload view"` button | `src/components/shared/ErrorBoundary.tsx`, `src/main.tsx` | **Implemented & Verified** |
| Cloudflare Edge Route & Header Isolation | `public/_routes.json` restricts Workers to `/api/*`; `public/_headers` adds `nosniff`, `Referrer-Policy`, `no-store` on `/api/*` | `public/_routes.json`, `public/_headers` | **Implemented & Verified** |
| **Dual CI Lockfile Guard (`npm ci` + `bun`)** *(Phase 02)* | `package-lock.json` (`lockfileVersion: 3`) + `bun.lock` keep npm and Bun CI installs aligned (`npm ci --dry-run` & `bun install --frozen-lockfile --dry-run` both pass) | `package-lock.json`, `bun.lock`, `wrangler.toml` | **Implemented & Verified (Phase 02)** |
| **Workspace Runtime Config Validation & API Error Guard** *(Phase 03)* | `WorkspacePage` validates `0..120000` delay inputs with inline `role="alert"` errors before sending `PATCH /api/config`, surfaces API failures cleanly (`configNotice`), and shows `"Offline / Local Fallback"` when `/api/health` is unreachable | `src/entryPages/WorkspacePage.tsx`, `src/App.tsx`, `src/core/apiClient.ts` | **Implemented & Verified (Phase 03)** |

---

## 2. Remaining Planned Error & Resilience Guards

*None — all planned runtime, build, KV, and validation error guards (`Phase 01–03`) plus governance sign-off (`Phase 04`) are implemented and verified.*
