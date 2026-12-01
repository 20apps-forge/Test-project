# 002 — A–Z Phased Update & Migration Roadmap

> **Status:** All 6 phases (`Phase 01`–`Phase 06`) are **completed** (and `/src/pages/` was subsequently migrated to `/src/entryPages/` during the Entry/Runner/Target refactor).

Each phase was executed under a strict **Scope Lock** so existing UI and features stayed stable while migrating to a compact Node.js full-stack structure with global UI components and Task/Workspace controls.

---

## Phase Overview

| Phase | Title | Primary Goal | Risk Level |
| :--- | :--- | :--- | :--- |
| **Phase 01** | Global CSS Tokens & `src/components/ui/` Kit | Consolidate all shared styles into reusable global UI components | Low |
| **Phase 02** | Modular Layout & `src/core/` Workspace Control | Organize `layout/`, `sections/`, `pages/`, and Task/Workspace state (no Settings modal) | Low |
| **Phase 03** | Node.js Full-Stack Server (`server.ts` + Express API) | Add Express API (`/api/health`, `/api/chats`, `/api/workspace`) + `vite.middlewares` | Medium |
| **Phase 04** | Data & Logic BugFixes + Thread Timeline | Fix `Groups`/`Communities` filters, null-safe `getActiveChat`, per-chat messages/calls | Low |
| **Phase 05** | Interactive Features & Error Resilience | Wire composer send/like, TopNav tabs, InfoPanel accordions, ErrorBoundary, empty states | Medium |
| **Phase 06** | Production Hardening & End-to-End Verification | Final unit + API + Playwright desktop/mobile verification & build check | Low |

---

## Phase 01 — Global CSS Tokens & `src/components/ui/` Design System
- **Scope Lock — Allowed Files:**
  - Create: `/src/components/ui/IconButton.tsx`, `/src/components/ui/SearchInput.tsx`, `/src/components/ui/PillTab.tsx`, `/src/components/ui/Avatar.tsx`, `/src/components/ui/Card.tsx`, `/src/components/ui/Accordion.tsx`, `/src/components/ui/index.ts`
  - Modify: `/src/index.css` (add `@theme` tokens for `--color-fb-bg: #f0f2f5`, `--color-fb-active: #ebf5ff`, `--color-call-accent: #8b5cf6` while keeping scrollbar intact)
  - Modify: `/src/components/TopNav.tsx`, `/src/components/ChatSidebar.tsx`, `/src/components/ChatArea.tsx`, `/src/components/ChatInfoPanel.tsx` (swap repeated class strings to `ui/` primitives with identical rendered classes)
- **Scope Lock — Out of Scope (Unchanged):** Do NOT modify `/src/data/mockChats.ts`, `/package.json`, or add `server.ts` yet.
- **Exact Patch Targets:**
  - Replace `/src/components/TopNav.tsx` lines 26–36 & 66–82 with `<SearchInput />` and `<IconButton />`.
  - Replace `/src/components/ChatSidebar.tsx` lines 34–47, 51–63, 69–83, 100–109 with `<IconButton />`, `<SearchInput />`, `<PillTab />`, `<Avatar />`.
  - Replace `/src/components/ChatArea.tsx` lines 35–39, 47–67, 96–108 with `<Avatar />`, `<IconButton />`, `<Card />`.
  - Replace `/src/components/ChatInfoPanel.tsx` lines 15–19, 24–50, 54–65 with `<Avatar />`, `<IconButton />`, `<Accordion />`.
- **Acceptance Criteria:** Pixel-identical screenshot to Baseline at `1440x900`, `tsc --noEmit` & `vite build` pass.

---

## Phase 02 — Compact Project Structure (`layout/`, `sections/`, `pages/`, `core/`)
- **Scope Lock — Allowed Files:**
  - Create: `/src/core/config.ts`, `/src/core/keyboard.ts`, `/src/core/workspaceStore.ts`, `/src/core/workspaceStore.test.ts`
  - Create: `/src/components/layout/MainLayout.tsx`, `/src/components/layout/index.ts` (move `TopNav.tsx` -> `/src/components/layout/TopNav.tsx`)
  - Create: `/src/components/sections/` (move `ChatSidebar.tsx`, `ChatArea.tsx`, `ChatInfoPanel.tsx` + split `ChatListItem.tsx`, `ChatComposer.tsx`)
  - Create: `/src/pages/ChatsPage.tsx`, `/src/pages/WorkspacePage.tsx`
  - Modify: `/src/App.tsx` (render `<ChatsPage />` or `<WorkspacePage />` via `core/workspaceStore.ts` — no Settings modal)
- **Scope Lock — Out of Scope (Unchanged):** Do NOT modify `/src/components/ui/*` behavior or `/package.json`.
- **Acceptance Criteria:** All imports clean, `workspaceStore.test.ts` passes, `ChatsPage` renders identically to Baseline.

---

## Phase 03 — Node.js Full-Stack Server (`server.ts` + Express API)
- **Scope Lock — Allowed Files:**
  - Create: `/server.ts` (Express app with `express.json()`, `/api/health`, `/api/chats`, `/api/chats/:id/messages`, `/api/workspace/tasks`, error middleware, `vite.middlewares` in dev, `dist/` static fallback in prod on `PORT=3000`)
  - Create: `/src/core/apiClient.ts` (typed fetch wrapper with AbortController + structured error return)
  - Modify: `/package.json` (update `"dev": "tsx server.ts"` and add `"start": "tsx server.ts"`, without removing `"build"` or `"lint"`)
  - Modify: `/src/core/workspaceStore.ts` (hydrate initial state from `/api/chats` with deterministic fallback)
- **Scope Lock — Out of Scope (Unchanged):** Do NOT alter UI component styling in `/src/components/ui/*`.
- **Acceptance Criteria:** Server starts on port `3000`, `GET /api/health` returns `{ ok: true }`, `GET /api/chats` returns all 9 chats, frontend loads cleanly via `server.ts`.

---

## Phase 04 — Data & Filter BugFixes (`Groups`/`Communities`, Safe Selectors, Per-Chat History)
- **Scope Lock — Allowed Files:**
  - Modify: `/src/data/mockChats.ts` & `/src/data/mockChats.test.ts`
  - Modify: `/server.ts` (serve per-chat thread entries)
- **Exact Patch Targets:**
  - Add `chatCategory: 'direct' | 'group' | 'community'` to `ChatItem` (`id: 5` `عيلة 7 نجوم 🥰🥰😂` -> `'group'`).
  - Fix `filterChats` (`/src/data/mockChats.ts` lines 124–137) to filter `'Groups'` and `'Communities'`.
  - Fix `getActiveChat` (`/src/data/mockChats.ts` lines 139–145) to return `ChatItem | null` safely when `chats` is empty.
  - Replace shared `CALL_HISTORY` with `THREAD_ITEMS_BY_CHAT_ID` keeping Ahmed (`id: 4`) 100% identical to Baseline.
- **Acceptance Criteria:** Expanded `mockChats.test.ts` passes all filter, empty-array, and per-chat lookup assertions.

---

## Phase 05 — Interactive Controls, Workspace Tasks & Error Resilience
- **Scope Lock — Allowed Files:**
  - Modify: `/src/components/sections/ChatComposer.tsx` (submit message on Enter / Send + ThumbsUp quick send via `/api/chats/:id/messages`)
  - Modify: `/src/components/sections/ChatSidebar.tsx` (empty search/filter state UI + unread dot clearing on open)
  - Modify: `/src/components/sections/ChatInfoPanel.tsx` (interactive accordion toggle + mute toggle + in-chat search)
  - Modify: `/src/components/layout/TopNav.tsx` & `/src/pages/WorkspacePage.tsx` (tab switching + Workspace/Task management panel — no Settings modal)
  - Create: `/src/components/ui/ErrorBoundary.tsx`
- **Scope Lock — Out of Scope (Unchanged):** Do NOT alter default Messenger initial view when Home/Chats is active.
- **Acceptance Criteria:** Sending a message persists across reload via Express backend; accordions expand/collapse; empty filter shows clear UI; `ErrorBoundary` catches render errors.

---

## Phase 06 — Production Verification & Final Lock
- **Scope Lock — Allowed Files:** Test files + `/notes/003-PHASE-COMPLETION-LOG.md`, `/notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`
- **Checks:**
  - `npx --yes tsx --test src/**/*.test.ts`
  - `npm run lint` + `npm run build`
  - `playwright-cli` desktop (`1440x900`) & mobile (`390x844`) visual + interactive verification with 0 console/network errors.
