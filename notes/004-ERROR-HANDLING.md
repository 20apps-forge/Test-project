# 004 — Error Handling & Resilience Registry

This document tracks **currently implemented error handling** (verified from source code) and **required error handling** to be added across Phases `01–06`.

---

## 1. Currently Implemented Error Handling (Baseline Proof)

| Area | Current Implementation | Proof Path & Lines | Gap / Risk |
| :--- | :--- | :--- | :--- |
| Active Chat Fallback | Null-safe `getActiveChat` returning `ChatItem \| null` + fallback UI | `/src/data/mockChats.ts` lines 234–245, `/src/components/sections/ChatArea.tsx` lines 25–31 | **Implemented in Phase 04** |
| Search Input Normalization | `.trim().toLowerCase()` + `"No conversations match your filter."` + `"Reset filters"` | `/src/data/mockChats.ts`, `/src/components/sections/ChatSidebar.tsx` | **Implemented in Phase 05** |
| Empty DOM Root Mount | `<ErrorBoundary>` wraps `<App />` with `"Reload view"` recovery button | `/src/components/ui/ErrorBoundary.tsx`, `/src/main.tsx` | **Implemented in Phase 05** |
| External Avatar Images | `Avatar` `onError` + initials fallback (`getAvatarInitials`) | `/src/components/ui/Avatar.tsx` lines 23–59 | **Implemented in Phase 01** |
| Vite Production Asset Copy | `if (error) return;` + `fs.existsSync(...)` guard | `/vite.config.ts` lines 18–28 | Build-time only; production verify in Phase 06 |
| Backend / API Errors | Express JSON validation (`400`/`404`/`500`), global error handler, `apiClient` `AbortController` timeout, inline dismissible `errorBanner` | `/server.ts`, `/src/core/apiClient.ts`, `/src/components/sections/ChatArea.tsx` | **Implemented in Phase 03 & 05** |

---

## 2. Planned Error Handling Additions (By Phase)

### Phase 01 — UI Resilience (`src/components/ui/`) — **COMPLETED**
1. **`Avatar.tsx` Image Load Fallback:** Implemented `hasError` state + `useEffect` reset on `src` change + `getAvatarInitials(alt)` initials badge in `/src/components/ui/Avatar.tsx`.

### Phase 03 — Node.js / Express Server (`server.ts` & `src/core/apiClient.ts`) — **COMPLETED**
1. **Express Global Error Middleware:** Implemented malformed JSON (`400 INVALID_JSON`) and unhandled (`500 INTERNAL_ERROR`) JSON handlers plus `/api` 404 JSON fallback in `/server.ts`.
2. **Input Validation on API Routes:** Implemented `parsePositiveId`, message text length validation (`1–2000`), and task title validation (`1–200`) in `/server.ts`.
3. **`apiClient.ts` Request Timeout & Graceful Fallback:** Implemented `8000ms` `AbortController` timeout and structured `{ ok: false, error, code }` return in `/src/core/apiClient.ts`.

### Phase 04 — Selector & Data Safety (`src/data/mockChats.ts`) — **COMPLETED**
1. **Empty-Safe `getActiveChat`:** Updated return type to `ChatItem | null` and added safe fallback rendering in `ChatArea.tsx` & `ChatInfoPanel.tsx`.
2. **Safe `filterChats` Handling:** Added explicit `chatCategory` (`'direct' | 'group' | 'community'`) filtering in `src/data/mockChats.ts` with unit tests in `src/data/mockChats.test.ts`.

### Phase 05 — React Error Boundary & Empty/Offline States — **COMPLETED**
1. **`ErrorBoundary.tsx`:** Wrapped `<App />` in `/src/main.tsx` with a fallback recovery card and `"Reload view"` button.
2. **Empty Search / Filter State:** Added `"No conversations match your filter."` and `"Reset filters"` button in `ChatSidebar.tsx` when `filteredChats.length === 0`.
3. **Inline Non-Blocking Error Banner:** Wired dismissible `role="alert"` banner inside `ChatArea.tsx` for recoverable API/send errors (no `window.alert`).

