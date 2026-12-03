# 004 — Error Handling & Resilience Registry

This document tracks **currently implemented error handling and input guards** (verified directly from live source files).

---

## 1. Implemented Error Handling & Resilience Matrix

| Area | Current Implementation | Verified Path & Lines | Status |
| :--- | :--- | :--- | :--- |
| Active Chat Fallback | Null-safe `getActiveChat` returning `ChatItem \| null` + empty fallback UI | `/src/data/mockChats.ts` lines 244–255, `/src/components/entryPages/ChatsPage/sections/ChatArea.tsx` lines 68–80 | **Implemented & Verified** |
| Search Input Normalization | `.trim().toLowerCase()` + `"No conversations match your filter."` + `"Reset filters"` | `/src/data/mockChats.ts` lines 225–242, `/src/components/entryPages/ChatsPage/sections/ChatSidebar.tsx` lines 79–93 | **Implemented & Verified** |
| Root Render Protection | `<ErrorBoundary>` wraps `<App />` with `"Reload view"` recovery button | `/src/components/shared/ErrorBoundary.tsx` lines 12–59, `/src/main.tsx` lines 6–10 | **Implemented & Verified** |
| External Avatar Images | `Avatar` `onError` + 2-letter initials fallback (`getAvatarInitials`) | `/src/components/entryPages/ChatsPage/ui/Avatar.tsx` & `InstagramEntryPage/ui/Avatar.tsx` | **Implemented & Verified** |
| Vite Production Asset Copy | `if (error) return;`, `fs.existsSync(...)`, `.ts`/`.gitkeep` exclusion, and `dist/assets/aistudio` hygiene | `/vite.config.ts` lines 19–76 | **Verified in Production Build** |
| Backend / API Validation (Express + Cloudflare Functions) | Shared Web Standard `createApiEngine` JSON validation (`400`/`404`/`413`/`500`), `100kb` payload guard, `apiClient` `8000ms` `AbortController` timeout, inline dismissible `errorBanner` | `/src/core/apiEngine.ts`, `/server.ts`, `/functions/api/[[path]].ts`, `/src/core/apiClient.ts` | **Implemented & Verified** |
| Support & Workspace Form Guards | Inline `role="alert"` validation on empty task titles and empty support subjects | `/src/entryPages/WorkspacePage.tsx` lines 65–75, `/src/trgpages/SupportPage.tsx` lines 52–59 | **Implemented & Verified** |
| Entry & Target Route Fallbacks | Unknown entry or target IDs safely resolve to `ACTIVE_ENTRY_PAGE_ID` / `ACTIVE_TRG_PAGE_ID` | `/src/runner/entryRouting.tsx`, `/src/trgCore/trgRouting.ts`, `/src/trgCore/TrgPageRenderer.tsx` | **Implemented & Verified** |
| Global `App.Config` & `/api/config` Validation | Strict patch validator rejects invalid types, unregistered Page IDs, invalid `pages` sections/fields, empty strings, out-of-range delays (`0..120000`), and prototype keys (`400 INVALID_APP_CONFIG`); `resolveGlobalAppConfig` safely falls back | `/src/App.Config.ts`, `/src/core/apiEngine.ts`, `/functions/tsconfig.json` | **Implemented & Verified (`Phase 02`)** |
| Hybrid Profile API Degradation & 3-Stage Avatar Fallback | `POST /api/chats/profiles` (`3000ms` `AbortController` timeout) degrades cleanly to `builtin-fallback`; `<Avatar>` cascades primary -> local `fallbackAvatar` -> 2-letter initials | `/src/core/apiEngine.ts`, `/src/data/profileGenerator.ts`, `/src/components/entryPages/ChatsPage/ui/Avatar.tsx` | **Implemented & Verified** |
| `windowsLight` Background & One-Shot Auto-Route Guards | `resolveWindowsLightBackground` safely falls back from `globalAsset` `/bg.*` to remote URL; `hasAutoRoutedRef` prevents `Back` redirect loops | `/src/components/trgpages/windowsLight/backgroundResolver.ts`, `/src/trgpages/windowsLight.tsx`, `/src/App.tsx` | **Implemented & Verified** |
| Cloudflare Pages Edge Routing & Security Headers | `_routes.json` isolates Function invocations strictly to `/api/*`; `_headers` adds `nosniff`, `Referrer-Policy`, immutable `/assets/*`, and `no-store` `/api/*` | `/public/_routes.json`, `/public/_headers`, `/wrangler.toml` | **Implemented & Verified** |
| Dual CI Lockfile Parity & Worker KV Fallback | `package-lock.json` (`lockfileVersion: 3`) + `bun.lock` keep `npm ci` & `bun` installs aligned; `createKvStateStore()` wraps KV `.get`/`.put` in `try/catch` with shape checks | `/package-lock.json`, `/bun.lock`, `/functions/api/kvStateStore.ts` | **Implemented & Verified (`Phase 01–02`)** |
| Workspace Runtime Config & Offline Health Fallback | `WorkspacePage` enforces `0..120000` delay validation (`role="alert"`), renders `PATCH /api/config` errors inline (`configNotice`), and displays `Offline / Local Fallback` if `/api/health` fails | `/src/entryPages/WorkspacePage.tsx`, `/src/App.tsx`, `/src/core/apiClient.ts` | **Implemented & Verified (`Phase 03`)** |

---

## 2. Error Handling Summary by Phase (All Completed)

### Phase 01 — UI Resilience (`src/components/ui/`) — **COMPLETED**
- **`Avatar.tsx` Image Load Fallback:** Implemented `hasError` state + `useEffect` reset on `src` change + `getAvatarInitials(alt)` initials badge in `/src/components/ui/Avatar.tsx`.

### Phase 03 — Node.js / Express Server (`server.ts` & `src/core/apiClient.ts`) — **COMPLETED**
- **Express Global Error Middleware:** Implemented malformed JSON (`400 INVALID_JSON`) and unhandled (`500 INTERNAL_ERROR`) JSON handlers plus `/api` 404 JSON fallback in `/server.ts`.
- **Input Validation on API Routes:** Implemented `parsePositiveId`, message text length validation (`1–2000`), and task title validation (`1–200`) in `/server.ts`.
- **`apiClient.ts` Request Timeout & Graceful Fallback:** Implemented `8000ms` `AbortController` timeout and structured `{ ok: false, error, code }` return in `/src/core/apiClient.ts`.

### Phase 04 — Selector & Data Safety (`src/data/mockChats.ts`) — **COMPLETED**
- **Empty-Safe `getActiveChat`:** Updated return type to `ChatItem | null` and added safe fallback rendering in `ChatArea.tsx` & `ChatInfoPanel.tsx`.
- **Safe `filterChats` Handling:** Added explicit `chatCategory` (`'direct' | 'group' | 'community'`) filtering in `src/data/mockChats.ts` with unit tests in `src/data/mockChats.test.ts`.

### Phase 05 — React Error Boundary & Empty/Offline States — **COMPLETED**
- **`ErrorBoundary.tsx`:** Wrapped `<App />` in `/src/main.tsx` with a fallback recovery card and `"Reload view"` button.
- **Empty Search / Filter State:** Added `"No conversations match your filter."` and `"Reset filters"` button in `ChatSidebar.tsx` when `filteredChats.length === 0`.
- **Inline Non-Blocking Error Banner:** Wired dismissible `role="alert"` banner inside `ChatArea.tsx` for recoverable API/send errors.

---

## 3. Cloudflare Production Update Guards (`CLOUDFLARE-PRODUCTION-UPDATE/004-ERROR-HANDLING.md`)

- **Cloudflare KV Corrupt/Unavailable Snapshot Fallback (`Phase 01` — Implemented & Verified):** `functions/api/kvStateStore.ts` + `src/core/apiEngine.ts` validate loaded snapshots and ignore transient KV outages so `/api/*` never crashes with `500`.
- **Preflight `OPTIONS` & `HEAD /api/health` Guard (`Phase 01` — Implemented & Verified):** `OPTIONS /api/*` returns `204` (`Allow` + CORS method headers) and `HEAD /api/health` returns `200`.
- **Worker Request Bridge Type Safety (`Phase 01` — Implemented & Verified):** Narrow structural `ApiIncomingRequest` removes `as unknown as Request` in `functions/api/[[path]].ts`.
- **Workspace Runtime Config Save & Bounds Guard (`Phase 03` — Planned):** Validate `autoTrgRoutingDelayMs` / `autoShowDelayMs` and surface inline status/error notice on `PATCH /api/config` failures inside `src/entryPages/WorkspacePage.tsx`.
