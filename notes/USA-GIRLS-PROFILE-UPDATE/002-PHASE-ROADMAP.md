# 002 — A–Z Phased Roadmap & Per-Phase Scope Locks (USA Girls Hybrid Profile Update)

**Anchored Baseline:** [`../BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md`](../BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md)  
**Pre-Implementation Audit:** [`./001-FORENSIC-AUDIT-REPORT.md`](./001-FORENSIC-AUDIT-REPORT.md)  
**Current Status:** `0 / 5 Phases Completed` · **Next Phase:** `Phase 01`

Every phase below enforces a strict **Scope Lock** so existing Messenger/Instagram/Support/Workspace features, responsive 3-column desktop widths, TopNav alignment, and all `19/19` baseline tests remain 100% intact.

---

## Phase Overview

| Phase | Title | Primary Deliverable | Risk |
| :--- | :--- | :--- | :---: |
| **Phase 01** | Local `globalAsset` Girl Avatar Pool & Registry | Add local offline-safe girl avatars in `src/globalAsset/entryPages/ChatsPage/photos/avatars/` + typed registry helper & tests | Low |
| **Phase 02** | Pure USA Girls Profile Generator Engine (`src/data/`) | Build 10,000+ combinatorial USA girls name generator, seedable shuffler, `randomuser.me` parser/validator, and unit tests | Low |
| **Phase 03** | Express Hybrid API (`randomuser.me` + Built-in Fallback) | Add `POST /api/chats/profiles`, 3s timeout + silent built-in fallback, `GET /api/chats` additive `profileConfig`, `apiClient` method, and `server.test.ts` tests | Medium |
| **Phase 04** | `<Avatar>` Cascade Fallback & `WorkspacePage` Control Card | Add `fallbackSrc` to `ChatsPage/ui/Avatar`, pass through 5 call sites, extend `workspaceStore` + `App.tsx`, add compact `Mockup Chat Profiles` card in `WorkspacePage.tsx` (No Settings Modal) | Low |
| **Phase 05** | Production Verification, Browser E2E & Docs Sync | Run full test suite, `tsc --noEmit`, `vite build`, `NODE_ENV=production` probe, Playwright verification (Live API / Offline Local / Shuffle / Reload / Reset), and sync `notes/`, `project/`, `docs/` | Low |

---

## Phase 01 — Local `globalAsset` Girl Avatar Pool & Typed Registry
- **Goal:** Provide a fast, compact, 100% offline-safe pool of local USA girl profile avatars under `src/globalAsset/` that automatically ships in both dev and production (`dist/src/globalAsset/...`) without breaking `tsx --test`.
- **Scope Lock — Allowed Files:**
  - Create: `/src/globalAsset/entryPages/ChatsPage/photos/avatars/` (`12` compact local girl portrait avatar files, e.g., `girl-01.webp` … `girl-12.webp` or optimized portrait assets)
  - Modify: `/src/globalAsset/index.ts` (keep `photos.logo` untouched; register avatar entries + export `CHATS_LOCAL_AVATAR_POOL` / `getChatsAvatarPool()`)
  - Modify: `/src/globalAsset/globalAsset.test.ts` (add assertions verifying every registered local avatar path resolves and exists on disk)
- **Scope Lock — Out of Scope (Untouched):**
  - `src/data/*`, `src/core/*`, `src/components/*`, `src/entryPages/*`, `src/trgpages/*`, `server.ts`, `vite.config.ts`, `package.json`, `index.html`.
- **Acceptance Criteria:**
  - `GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.logo` remains `/src/globalAsset/entryPages/ChatsPage/photos/logo.webp`.
  - `getChatsAvatarPool()` returns `>= 12` valid local string URLs and every file exists on disk.
  - `globalAsset.test.ts` + all existing `19/19` tests, `npm run lint`, and `npm run build` pass cleanly.

---

## Phase 02 — Pure Built-in USA Girls Profile Generator Engine
- **Goal:** Create a zero-dependency, deterministic/seedable USA girls profile generator (`100+` first names × `100+` last names = `10,000+` unique full names) plus safe `randomuser.me` payload normalization—without altering baseline `CHAT_LIST`.
- **Scope Lock — Allowed Files:**
  - Modify: `/src/data/mockChats.ts` (ONLY add optional `fallbackAvatar?: string;` to `ChatItem` interface at line 15; do NOT modify `CHAT_LIST`, `CALL_HISTORY`, `THREAD_ITEMS_BY_CHAT_ID`, or any existing function)
  - Create: `/src/data/profileGenerator.ts` (types `ProfileMode`, `ProfileScope`, `ProfileSourceUsed`, `ProfileConfig`, `GeneratedProfileIdentity`; `USA_GIRL_FIRST_NAMES`, `USA_LAST_NAMES`, `generateUsaGirlIdentities`, `parseRandomUserResults`, `applyProfilesToChats`)
  - Create: `/src/data/profileGenerator.test.ts` (unit tests for unique name generation, seed reproducibility, scope `'direct'` vs `'all'` preserving group/community rows, missed-call preview name sync, `fallbackAvatar` assignment, and malformed `randomuser.me` payload rejection)
- **Scope Lock — Out of Scope (Untouched):**
  - `server.ts`, `src/core/*`, `src/components/*`, `src/entryPages/*`, `src/trgpages/*`, `src/runner/*`, `src/trgCore/*`, `package.json`.
- **Acceptance Criteria:**
  - `CHAT_LIST` in `mockChats.ts` remains 100% identical; `mockChats.test.ts` passes unchanged.
  - `applyProfilesToChats` preserves `id`, `chatCategory`, `isUnread`, `hasBlueDot`, `isMissedCall`, `isMuted`, `isActive`, and updates `"You missed a call from <OldName>."` -> `"You missed a call from <NewFirstName>."`.
  - All unit tests + `tsc --noEmit` pass.

---

## Phase 03 — Express Hybrid API (`randomuser.me` + Automatic Built-in Fallback)
- **Goal:** Persist generated profiles on the Express backend across reloads, fetch live USA female profiles from `randomuser.me` with a hard `3000ms` timeout when in `'auto'` mode, and automatically fall back to Phase 02's built-in generator + Phase 01's `globalAsset` avatars on ANY API failure.
- **Scope Lock — Allowed Files:**
  - Modify: `/server.ts` (add optional `CreateApiAppOptions` with injectable `fetchRandomUsers` for deterministic testing; track `profileConfig` alongside `chats`; include additive `profileConfig` in `GET /api/chats`; add `POST /api/chats/profiles` with strict payload validation & 3-second `AbortSignal.timeout(3000)` live fetch + guaranteed built-in fallback)
  - Modify: `/src/core/apiClient.ts` (extend `fetchChats()` return type with optional `profileConfig`, add `applyChatProfiles(input)`)
  - Modify: `/server.test.ts` (add tests covering `POST /api/chats/profiles`: built-in mode, auto mode live success via mock fetcher, auto mode timeout/error automatic fallback returning `200` + `sourceUsed: 'builtin-fallback'`, default reset restoring `Ahmed Mahmoud HAmmad`, and `400` validation on invalid mode/scope)
- **Scope Lock — Out of Scope (Untouched):**
  - `src/components/*`, `src/entryPages/*`, `src/trgpages/*`, `src/runner/*`, `src/trgCore/*`, `src/App.tsx`, `package.json`.
- **Acceptance Criteria:**
  - Existing `GET /api/chats` consumers remain 100% backwards-compatible.
  - `POST /api/chats/profiles` NEVER fails due to external `randomuser.me` downtime—always degrades cleanly to `builtin-fallback`.
  - `server.test.ts` + full test suite + `tsc --noEmit` + `vite build` pass.

---

## Phase 04 — Browser `<Avatar>` Fallback Cascade & `WorkspacePage` Control Card
- **Goal:** Complete Layer-3 browser image fallback (`online -> local globalAsset -> initials`) and expose compact profile controls strictly inside `WorkspacePage.tsx` (NO Settings modal, NO `ChatsPage` layout/CSS disruption).
- **Scope Lock — Allowed Files:**
  - Modify: `/src/components/entryPages/ChatsPage/ui/Avatar.tsx` (add optional `fallbackSrc?: string` prop with cascading `onError`: `src -> fallbackSrc -> initials`)
  - Modify: `/src/components/entryPages/ChatsPage/sections/{ChatListItem,ChatArea,ChatInfoPanel}.tsx` (pass `fallbackSrc={chat.fallbackAvatar}` / `fallbackSrc={activeChat.fallbackAvatar}` ONLY — zero styling/layout changes)
  - Modify: `/src/core/workspaceStore.ts` & `/src/core/workspaceStore.test.ts` (add `profileConfig` state + `SET_PROFILE_CONFIG` action with unit test)
  - Modify: `/src/App.tsx` (hydrate `profileConfig` from `fetchChats()`, add `handleApplyProfiles`, pass props to `WorkspacePage`)
  - Modify: `/src/entryPages/WorkspacePage.tsx` (add one compact `<Card variant="surface">` section **"Mockup Chat Profiles"** using existing `WorkspacePage/ui` `Card` & `PillTab` — Mode selector: `Auto (API + Fallback)` / `Built-in Local` / `Baseline Default`, Scope selector: `Direct Only` / `All Chats`, Buttons: `Shuffle Profiles` & `Reset Default`, plus compact active source indicator)
- **Scope Lock — Out of Scope (Untouched):**
  - `TopNav.tsx`, `ChatSidebar.tsx`, `ChatComposer.tsx`, `MainLayout.tsx`, `InstagramEntryPage`, `SupportPage`, `runner/*`, `trgCore/*`, `src/index.css`, `package.json`.
- **Acceptance Criteria:**
  - Zero Settings modal added.
  - Switching modes / clicking `Shuffle Profiles` / `Reset Default` in `WorkspacePage` immediately updates `ChatsPage` profiles and persists across browser reload.
  - `ChatsPage` 3-column desktop widths and TopNav alignment remain pixel-identical to `Baseline 03`.

---

## Phase 05 — Production Verification, Fail-Safe Browser E2E & Documentation Sync
- **Goal:** Verify every normal and failure path end-to-end in a real browser and synchronize all governance documentation per `/AGENTS.md`.
- **Scope Lock — Allowed Files:**
  - Test files (if any edge-case assertions are added)
  - Governance docs: `/notes/USA-GIRLS-PROFILE-UPDATE/{003,004,005}*.md`, `/notes/{003,004,005}*.md`, `/project/architecture/*`, `/project/modules/*`, `/project/changelog/phase-and-update-logs.md`, `/docs/workflows/*`
- **Verification Gate:**
  - All unit & integration tests passing (`npx --yes tsx --test ...`)
  - `npm run lint` (`tsc --noEmit` -> `0` errors)
  - `npm run build` (`vite build` -> succeeds, local avatars verified inside `dist/src/globalAsset/entryPages/ChatsPage/photos/avatars/`)
  - `NODE_ENV=production` live HTTP probe (`GET /api/chats`, `POST /api/chats/profiles`, local avatar URLs `200 OK`)
  - Playwright live browser verification (`900x760`, `1440x900`, `390x844`): Auto mode, Built-in Local mode, Shuffle, page reload persistence, Reset Default, `overflowX: 0`, `0` console/page errors.
