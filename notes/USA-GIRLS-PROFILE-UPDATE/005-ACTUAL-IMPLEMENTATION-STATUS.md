# 005 — Actual Implementation Status Tracker (USA Girls Hybrid Profile Update)

**Matched Active Baseline:** [`../BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md`](../BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md)  
**Rule:** Mark a feature **Working** ONLY after it is implemented in source code AND verified via tests, `tsc --noEmit`, `vite build`, and live browser check.

---

## 1. Currently Working Features (Verified at Baseline 03 — Zero Regressions Allowed)

| Feature | Current Verified State | Source Reference |
| :--- | :--- | :--- |
| 3-Column Responsive `ChatsPage` (`>= 768px` desktop + `390px` mobile) | **Working** (`hidden md:flex` right `ChatInfoPanel`, progressive `md`–`2xl` scaling, `overflowX: 0`) | `/src/components/entryPages/ChatsPage/sections/*` |
| 3-Column Aligned `TopNav` (5 Center Icons + Flush Active Bar) | **Working** (`mainLeft === tabsLeft`, `mainRight === tabsRight`, `navBottom === tabBottom`) | `/src/components/entryPages/ChatsPage/layout/TopNav.tsx` |
| Baseline 9 Conversations + Per-Chat Timelines + Filters (`All`/`Unread`/`Groups`/`Communities`) | **Working** (`19/19` tests passing, Ahmed `id: 4` 6 missed calls intact) | `/src/data/mockChats.ts`, `/src/data/mockChats.test.ts` |
| Express API Persistence (`/api/health`, `/api/chats`, messages, read, mute, workspace tasks) | **Working** (verified in `server.test.ts` & `NODE_ENV=production` probe) | `/server.ts`, `/src/core/apiClient.ts` |
| Multi-Provider Entry (`ChatsPage`, `InstagramEntryPage`), `EntryPopup`, `SupportPage`, `WorkspacePage` | **Working** (strict page-isolated component architecture, no Settings modal) | `/src/entryPages/*`, `/src/runner/*`, `/src/trgCore/*`, `/src/trgpages/*` |
| Centralized `src/globalAsset/` Media Registry + `ChatsPage` `logo.webp` | **Working** (`globalAsset.test.ts` passing, production copy verified) | `/src/globalAsset/index.ts`, `/vite.config.ts` |

---

## 2. Planned New Features for This Update Track (`Phase 01`–`Phase 05`)

| Feature | Planned Behavior | Target Phase | Actual Status |
| :--- | :--- | :---: | :--- |
| Local `globalAsset` Girl Avatar Pool (`12` unique offline JPEG avatars) | Stored in `/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-{01..12}.jpg` (`65,273 B`), registered in `/src/globalAsset/index.ts` (`CHATS_LOCAL_AVATAR_POOL`, `getChatsAvatarPool()`), verified on disk & `dist/` with SHA-256 uniqueness in `globalAsset.test.ts` | **Phase 01** | **Working (Verified)** |
| Built-in USA Girls Name & Profile Generator (`10,000` unique names) | Pure Mulberry32 seedable generator (`100`×`100`), `parseRandomUserResults` (HTTPS validation), `mergeIdentitiesWithBuiltinFallback`, `applyProfilesToChats` (preserves `id`, categories, unread/mute, restores group/community on `all->direct` downgrade, syncs missed-call first names), and `restoreDefaultChatProfiles` (`5/5` unit tests) | **Phase 02** | **Working (Verified)** |
| Express Hybrid `POST /api/chats/profiles` (`randomuser.me` + 3s Timeout + Auto Fallback) | Live USA female fetch (`365ms` live probe verified) with automatic `builtin-fallback` on any API failure + reload persistence via `GET /api/chats` + `applyChatProfiles()` in `apiClient.ts` (`3` new `server.test.ts` integration tests) | **Phase 03** | **Working (Verified)** |
| Browser 3-Stage `<Avatar>` Fallback (`primary -> fallbackSrc -> initials`) | Synchronous key-scoped 3-stage cascade in `ChatsPage/ui/Avatar.tsx` wired across `ChatListItem`, `ChatArea` (`3` sites), and `ChatInfoPanel` — live Playwright abort test verified `16/16` avatars falling back to local `globalAsset` (`naturalWidth: 128`, `brokenCount: 0`) | **Phase 04** | **Working (Verified)** |
| `WorkspacePage` Compact `Mockup Chat Profiles` Control Card | Mode selector (`Auto` / `Built-in Local` / `Baseline Default`), Scope (`Direct Only` / `All`), `Shuffle Profiles`, `Reset Default`, active source status & offline fallback notice in `WorkspacePage.tsx` + `App.tsx` + `workspaceStore.ts` (No Settings Modal) — verified end-to-end in Playwright | **Phase 04** | **Working (Verified)** |
| End-to-End Browser & Production Verification + Docs Sync | Playwright live E2E verified across `1440x900`, `900x760`, `390x844` (`overflowX: 0`, `0` console errors), `29/29` tests, `tsc --noEmit` `0` errors, `vite build` (`463ms`), `NODE_ENV=production` `7/7` probe, and `notes/`/`project/`/`docs/` synced | **Phase 05** | **Working (Verified)** |
