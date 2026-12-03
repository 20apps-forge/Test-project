# 004 — Error Handling & Resilience Registry (`Baseline 06 + Page Config Plan`)

Tracks **(1) all currently verified error guards on disk (`Baseline 06`)** and **(2) planned Phase 01–03 `page.config.tsx` safety & validation guards**.

---

## 1. Currently Implemented & Verified Error Handling (`Baseline 06`)

| Area | Implemented Guard | Verified Path & Lines | Status |
| :--- | :--- | :--- | :--- |
| API Payload Limit & Malformed JSON | Rejects >`100kb` (`413 PAYLOAD_TOO_LARGE`) and invalid JSON (`400 INVALID_JSON`); catches internal errors cleanly (`500 INTERNAL_ERROR`) | `src/core/apiEngine.ts`, `server.ts:65-89` | **Implemented & Verified** |
| Route & ID Validation | `parsePositiveId`, `400 INVALID_CHAT_ID`/`INVALID_TASK_ID`/`INVALID_MESSAGE`/`INVALID_TASK_TITLE`/`INVALID_APP_CONFIG`, `404` JSON codes | `src/core/apiEngine.ts` | **Implemented & Verified** |
| Profile Upstream Timeout & Fallback | `randomuser.me` `AbortController` (`3000ms` default) degrades cleanly to built-in USA Girls pool (`200 OK`, `sourceUsed: 'builtin-fallback'`) | `src/core/apiEngine.ts` | **Implemented & Verified** |
| Cloudflare KV Corrupt / Outage Guard | `createKvStateStore()` wraps `kv.get`/`kv.put` in `try/catch` and ignores invalid JSON; `syncFromPersistence()`/`persistState()` validate snapshots safely | `functions/api/kvStateStore.ts`, `src/core/apiEngine.ts` | **Implemented & Verified** |
| Preflight `OPTIONS` & `HEAD /api/health` Guard | `OPTIONS /api/*` (`204`), `HEAD /api/health` (`200` empty body) | `src/core/apiEngine.ts`, `server.test.ts` | **Implemented & Verified** |
| Cast-Free Worker Request Contract | Narrow structural `ApiIncomingRequest` replaces `context.request as unknown as Request` | `src/core/apiEngine.ts`, `functions/api/[[path]].ts` | **Implemented & Verified** |
| Client Timeout & Offline Fallback | `apiClient` `8000ms` `AbortController` returning typed `ApiResult<T>`; `ErrorBanner` in UI | `src/core/apiClient.ts`, `src/App.tsx` | **Implemented & Verified** |
| 3-Stage Avatar & `windowsLight` Background Cascade | `<Avatar>` primary -> `fallbackSrc` -> initials; `resolveWindowsLightBackground` local `/bg.*` -> remote URL | `ChatsPage/ui/Avatar.tsx`, `windowsLight/backgroundResolver.ts` | **Implemented & Verified** |
| Root Crash Boundary | `<ErrorBoundary>` wraps `<App />` with `"Reload view"` button | `src/components/shared/ErrorBoundary.tsx`, `src/main.tsx` | **Implemented & Verified** |
| Cloudflare Edge Route & Header Isolation | `public/_routes.json` scopes Workers to `/api/*`; `public/_headers` sets security headers & `no-store` on `/api/*` | `public/_routes.json`, `public/_headers` | **Implemented & Verified** |
| Dual CI Lockfile Guard (`npm ci` + `bun`) | `package-lock.json` (`lockfileVersion: 3`) + `bun.lock` keep npm & Bun CI aligned | `package-lock.json`, `bun.lock`, `wrangler.toml` | **Implemented & Verified** |
| Workspace Runtime Config Validation | Validates `0..120000` delay bounds inline (`role="alert"`) and shows API failures cleanly (`configNotice`) | `src/entryPages/WorkspacePage.tsx`, `src/App.tsx` | **Implemented & Verified** |
| Corrupt Global Config Fallback | `resolveGlobalAppConfig()` ignores invalid DB/API sections (`__proto__` blocked, whitespace strings ignored) and preserves defaults | `src/App.Config.ts:177-319` | **Implemented & Verified** |
| Corrupt `SupportTrgPopup` / Target ID Fallback | `resolveSupportTrgPopup()` & `resolveTargetPage()` use `hasOwnProperty` + safe fallback (`constructor` prototype keys rejected) | `SupportPage/trgPopup.tsx:40-50`, `trgRouting.ts:141-158` | **Implemented & Verified** |
| Corrupt Profile Upstream Results Guard | `parseRandomUserResults()` validates HTTPS image URLs and rejects invalid items | `src/data/profileGenerator.ts` | **Implemented & Verified** |

---

## 2. Error & Resilience Guards (`PAGE-CONFIG-UPDATE`)

| Guard / Validation | Phase | Where It Lives / Will Live | Purpose & Current Status |
| :--- | :---: | :--- | :--- |
| **Pure-JSON & Zero-JSX Automated Guard** | **Phase 01** | `/src/components/pageConfig.test.ts` covering all 5 `page.config.tsx` files | **Implemented & Verified:** Guarantees `JSON.parse(JSON.stringify(cfg))` exact roundtrip, 1:1 default parity, and blocks accidental JSX/DOM/React imports that would break `apiEngine.ts` or Cloudflare Workers. |
| **Per-Page Config Partial Merge Fallback** | **Phase 01–02** | `resolve*PageConfig()` helpers + `resolveGlobalAppConfig()` (`src/App.Config.ts`) | **Implemented & Verified (`Phase 02`):** Missing, null, non-object, prototype-polluted, or whitespace-only per-page strings safely fall back to `page.config.tsx` defaults without crashing UI renderers. |
| **Strict `PATCH /api/config` `pages` Schema Validator** | **Phase 02** | `validateAppConfigPatch()` (`src/App.Config.ts`) | **Implemented & Verified (`Phase 02`):** Rejects unknown page IDs (`__proto__`, `constructor`, unregistered page names), malformed section shapes, or empty strings with `400 INVALID_APP_CONFIG` across Express & Cloudflare Workers. |
| **Cloudflare Worker `.tsx` `lint:functions` Compilation Guard** | **Phase 02** | `functions/tsconfig.json` + `npm run cf:build` | **Implemented & Verified (`Phase 02`):** `tsc -p functions/tsconfig.json --noEmit` and `wrangler pages functions build` compile `App.Config.ts -> page.config.tsx` with `0` errors, `0` `node:` imports, and `0` React/JSX leaks (`88,870 B` Worker). |
| **Optional Prop Fallback Guard in Components** | **Phase 03** | All 5 page popups, notices & section components | **Implemented & Verified (`Phase 03`):** Every component accepts optional `config` / `pageConfig` / `pagesConfig` / `trgPopupsConfig` props and automatically falls back 1:1 to `page.config.tsx` defaults — preventing `undefined` property crashes when rendered standalone. |
