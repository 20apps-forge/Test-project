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
| Vite Production Asset Copy | `if (error) return;` + `fs.existsSync(...)` guard | `/vite.config.ts` lines 18–28 | **Verified in Production Build** |
| Backend / API Validation | Express JSON validation (`400`/`404`/`500`), global error handler, `apiClient` `8000ms` `AbortController` timeout, inline dismissible `errorBanner` | `/server.ts` lines 31–287, `/src/core/apiClient.ts` lines 10–59, `/src/components/entryPages/ChatsPage/sections/ChatArea.tsx` lines 163–179 | **Implemented & Verified** |
| Support & Workspace Form Guards | Inline `role="alert"` validation on empty task titles and empty support subjects | `/src/entryPages/WorkspacePage.tsx` lines 65–75, `/src/trgpages/SupportPage.tsx` lines 52–59 | **Implemented & Verified** |
| Entry & Target Route Fallbacks | Unknown entry or target IDs safely resolve to `ACTIVE_ENTRY_PAGE_ID` / `ACTIVE_TRG_PAGE_ID` | `/src/runner/entryRouting.tsx`, `/src/trgCore/trgRouting.ts`, `/src/trgCore/TrgPageRenderer.tsx` | **Implemented & Verified** |
| Global `App.Config` & `/api/config` Validation | Strict patch validator rejects invalid types, unregistered Page IDs, out-of-range delays (`0..120000`), and prototype keys (`400 INVALID_APP_CONFIG`); `resolveGlobalAppConfig` safely falls back | `/src/App.Config.ts`, `/server.ts` lines 123–138 | **Implemented & Verified** |
| Hybrid Profile API Degradation & 3-Stage Avatar Fallback | `POST /api/chats/profiles` (`3000ms` timeout) degrades cleanly to `builtin-fallback`; `<Avatar>` cascades primary -> local `fallbackAvatar` -> 2-letter initials | `/server.ts` lines 280–381, `/src/data/profileGenerator.ts`, `/src/components/entryPages/ChatsPage/ui/Avatar.tsx` | **Implemented & Verified** |
| `windowsLight` Background & One-Shot Auto-Route Guards | `resolveWindowsLightBackground` safely falls back from `globalAsset` `/bg.*` to remote URL; `hasAutoRoutedRef` prevents `Back` redirect loops | `/src/components/trgpages/windowsLight/backgroundResolver.ts`, `/src/trgpages/windowsLight.tsx`, `/src/App.tsx` | **Implemented & Verified** |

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
