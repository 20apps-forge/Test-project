# 004 — Error Handling & 3-Layer Resilience Registry (USA Girls Hybrid Profile Update)

**Matched Active Baseline:** [`../BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md`](../BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md)

This document records:
1. All **currently active error handling guards** verified in the live codebase today.
2. Every **new failure mode & 3-layer fail-safe guard** planned across `Phase 01`–`Phase 05` so the UI NEVER breaks even when `randomuser.me` is slow, rate-limited, malformed, or completely offline.

---

## 1. Currently Implemented Error Handling (Verified in Live Source — Baseline 03)

| Area | Implemented Behavior | Verified File & Lines | Status |
| :--- | :--- | :--- | :--- |
| Active Chat Null Safety | `getActiveChat` returns `ChatItem \| null`; empty fallback UI rendered | `/src/data/mockChats.ts:244-255`, `/src/components/entryPages/ChatsPage/sections/ChatArea.tsx:68-80` | **Working** |
| Search & Filter Empty State | `.trim().toLowerCase()` + `"No conversations match your filter."` + `"Reset filters"` | `/src/data/mockChats.ts:225-242`, `/src/components/entryPages/ChatsPage/sections/ChatSidebar.tsx:79-93` | **Working** |
| Root Render Protection | `<ErrorBoundary>` wraps `<App />` with `"Reload view"` button | `/src/components/shared/ErrorBoundary.tsx:12-59`, `/src/main.tsx:6-10` | **Working** |
| Avatar Initials Fallback | `Avatar` `onError` switches to 2-letter initials (`getAvatarInitials`) | `/src/components/entryPages/ChatsPage/ui/Avatar.tsx:22-62` | **Working** |
| Express API Validation & Error Middleware | `parsePositiveId`, `1–2000` msg length, `1–200` task length, `400 INVALID_JSON`, `404 NOT_FOUND`, `500 INTERNAL_ERROR` | `/server.ts:31-36, 117-125, 210-231, 268-287` | **Working** |
| Client API Timeout & Structured Errors | `requestJson<T>` enforces `8000ms` `AbortController` timeout and returns `{ ok: false, error, code }` | `/src/core/apiClient.ts:8-59` | **Working** |
| Form Validation Guards | Inline `role="alert"` validation on empty Workspace tasks & Support subjects | `/src/entryPages/WorkspacePage.tsx:65-75`, `/src/trgpages/SupportPage.tsx:52-59` | **Working** |
| Entry/Target Route Fallbacks | Invalid `entryPageId` / `trgPageId` safely resolves to default registry IDs | `/src/runner/entryRouting.tsx:43-48`, `/src/trgCore/trgRouting.ts:114-131` | **Working** |

---

## 2. Planned New 3-Layer Fail-Safe Error Guards (Phases 01–04)

| Layer & Failure Scenario | Exact Guard To Implement | Target File(s) & Phase | Status |
| :--- | :--- | :--- | :--- |
| **Layer 1A — `randomuser.me` Timeout (> 3s)** | Server-side `fetch(..., { signal: AbortSignal.timeout(3000) })`; catches `TimeoutError`/`AbortError` and automatically generates built-in USA Girls + local `globalAsset` avatars, returning `200 OK` with `sourceUsed: 'builtin-fallback'` | `/server.ts` (**Phase 03**) | **Implemented & Verified** |
| **Layer 1B — `randomuser.me` Network / DNS / Offline / HTTP 429 / 5xx** | Checks `response.ok`; any non-2xx status or thrown `fetch` error is caught safely without `500`, degrading seamlessly to `builtin-fallback` (verified in `server.test.ts`) | `/server.ts` (**Phase 03**) | **Implemented & Verified** |
| **Layer 1C — Malformed / Partial `randomuser.me` JSON Payload** | `parseRandomUserResults(raw)` validates `results[]`, non-empty `name.first`/`name.last`, and `https://` `picture.medium`/`large` URL (rejects `javascript:`/`http:`); `mergeIdentitiesWithBuiltinFallback()` pads partial lists cleanly in `/server.ts` | `/src/data/profileGenerator.ts` (**Phase 02**) + `/server.ts` (**Phase 03**) | **Implemented & Verified** |
| **Layer 2A — Invalid `POST /api/chats/profiles` Request Body** | Strict server validation of `mode` (`'default' \| 'auto' \| 'builtin'`) and `scope` (`'direct' \| 'all'`); returns `400 INVALID_PROFILE_MODE` / `400 INVALID_PROFILE_SCOPE` (verified in `server.test.ts`) | `/server.ts` (**Phase 03**) | **Implemented & Verified** |
| **Layer 2B — Local Express Backend Unreachable from Browser** | If `applyChatProfiles()` in `App.tsx` returns `{ ok: false }`, client still applies built-in local USA Girls profiles (or baseline default restore) via `profileGenerator.ts` so UI stays interactive, and surfaces a concise inline status notice in `WorkspacePage` | `/src/App.tsx` & `/src/entryPages/WorkspacePage.tsx` (**Phase 04**) | **Implemented & Verified** |
| **Layer 3 — Online Portrait Image Fails to Load in Browser** | Added `fallbackSrc?: string` prop to `ChatsPage/ui/Avatar.tsx` with synchronous key-scoped 3-stage state (`'primary' -> 'fallback' -> 'initials'`): tries online portrait first -> if `onError`, automatically switches to local `/src/globalAsset/...` girl avatar -> if that also errors, renders `getAvatarInitials(alt)` without 1-frame stale flash | `/src/components/entryPages/ChatsPage/ui/Avatar.tsx` & `sections/{ChatListItem,ChatArea,ChatInfoPanel}.tsx` (**Phase 04**) | **Implemented & Verified** |
| **Build & Asset Guard — Missing/Duplicate Local Avatar File on Disk** | `globalAsset.test.ts` asserts `fs.existsSync(...)`, size `> 1000 B`, JPEG SOI magic bytes (`0xff 0xd8`), and `12/12` unique SHA-256 content hashes for `CHATS_LOCAL_AVATAR_POOL` (caught & replaced duplicate `girl-08.jpg`) | `/src/globalAsset/globalAsset.test.ts` (**Phase 01**) | **Implemented & Verified** |
