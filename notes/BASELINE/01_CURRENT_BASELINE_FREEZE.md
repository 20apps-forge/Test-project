# 01 — Current Project Baseline Freeze (Forensic Audit & Active Continuation Snapshot)

**Freeze Timestamp:** `2026-12-01T06:57:08-08:00`  
**Baseline Role:** **Active Authoritative Continuation Baseline** (supersedes historical HTML-import snapshot [`00_BASELINE_FREEZE.md`](./00_BASELINE_FREEZE.md))  
**Project Name:** `Messenger Clone` (`/metadata.json`, `/index.html`)  
**Repository Mode:** Local full-stack React 19 + TypeScript + Vite 8 + Express 4 workspace (no Git repository initialized; all documentation tracked in `/notes/`, `/project/`, and `/docs/`)  
**Overall Health at Freeze:** **19/19 tests passing · `tsc --noEmit` 0 errors · `vite build` passing · `NODE_ENV=production` server verified · Playwright E2E 0 console errors**

> **How to Use This Document:** Any developer or AI agent starting a new feature, UI addition, bugfix, or refactor from this point forward MUST treat this file as the exact ground truth of what exists on disk, what contracts must stay unbroken, and how to verify changes cleanly without guesswork.

---

## 1. Verified Runtime Stack, Scripts & Build Configuration

### A. Scripts (`/package.json` lines 6–13)
| Script | Command | Purpose |
| :--- | :--- | :--- |
| `dev` | `tsx server.ts` | Runs Express API + Vite dev middleware (`middlewareMode: true`) on `0.0.0.0:3000`. |
| `start` | `NODE_ENV=production tsx server.ts` | Serves `/api/*` + static production build from `dist/`. |
| `build` | `vite build` | Bundles frontend into `dist/` and copies `src/assets` + `src/globalAsset` via `closeBundle`. |
| `preview` | `vite preview` | Previews static `dist/` bundle via Vite. |
| `clean` | `rm -rf dist server.js` | Removes generated build artifacts. |
| `lint` | `tsc --noEmit` | Strict TypeScript type-checking across workspace (`excludes: ["dist"]`). |

### B. Installed Packages (`/package.json` lines 14–36)
- **Runtime Dependencies:** `react@^19.0.1`, `react-dom@^19.0.1`, `express@^4.21.2`, `vite@^8.3.0`, `@vitejs/plugin-react@^6.1.1`, `@tailwindcss/vite@^4.3.3`, `lucide-react@^0.546.0`, `motion@^12.23.24`, `dotenv@^17.2.3`, `@google/genai@^2.4.0`
- **Dev Dependencies:** `typescript@^7.0.2`, `tsx@^4.21.0`, `tailwindcss@^4.3.3`, `autoprefixer@^10.4.21`, `esbuild@^0.25.0`, `@types/node@^22.14.0`, `@types/react@^19.3.0`, `@types/react-dom@^19.3.0`, `@types/express@^4.17.21`

### C. Build & Environment Contracts
- **`/vite.config.ts`:**
  - `copy-unbundled-src-assets` (`apply: 'build'`, `closeBundle`) copies `src/assets` and `src/globalAsset` recursively into `dist/src/...` when present.
  - `@` alias resolves to repository root `.`.
  - `server.hmr` and `server.watch` are disabled when `DISABLE_HMR === 'true'`.
- **`/tsconfig.json`:** `target: "ES2022"`, `module: "ESNext"`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, `allowImportingTsExtensions: true`, `noEmit: true`.
- **`/.env.example`:** Documents `GEMINI_API_KEY` and `APP_URL`; no secrets stored in repository.
- **`/index.html`:** Title `Messenger Clone`, favicon `/src/globalAsset/entryPages/ChatsPage/photos/logo.webp`, mounts `/src/main.tsx` into `#root`.

---

## 2. Complete Frozen File Inventory (Verified on Disk)

*All newline-terminated line counts below were measured directly via `wc -l` at freeze time (`5,117` total lines across `69` source/config/root markdown files, plus `.gitkeep` markers, `logo.webp`, `/project/*`, `/docs/*`, and `/notes/*`).*

### A. Root Configuration, Server & Documentation
| Path | `wc -l` | Verified Responsibility |
| :--- | :---: | :--- |
| `/server.ts` | 330 | `createApiApp()`, `startServer(port)`, Express `/api/*` routes, JSON error handlers, Vite dev middleware or `dist/` static fallback. |
| `/server.test.ts` | 125 | 4 HTTP integration tests (`health`, `chats`, error/404 guards, tasks create/cycle, messages/read/mute persistence). |
| `/package.json` | 37 | ESM package manifest, scripts, runtime & dev dependencies. |
| `/vite.config.ts` | 49 | Vite 8 + React + Tailwind v4 + `src/{assets,globalAsset}` build copy hook + HMR guard. |
| `/tsconfig.json` | 28 | TypeScript bundler config (`@/*` alias, `noEmit: true`). |
| `/index.html` | 23 | Root HTML shell, favicon link, OpenGraph/Twitter meta tags, `#root`. |
| `/metadata.json` | 6 | Applet identity (`name: "Messenger Clone"`). |
| `/.env.example` | 9 | Template documenting `GEMINI_API_KEY` and `APP_URL`. |
| `/README.md` | 95 | Open-source project overview, quick start, architecture table, API endpoints, license link. |
| `/LICENSE` | 21 | MIT License. |
| `/AGENTS.md` | 42 | Mandatory engineering & documentation rules (`notes/`, `project/`, `docs/`, modular rules, verification gate). |
| `/public/assets/aistudio/msg_9769a4b7.html` | 341 | Preserved original HTML/CDN template reference. |
| `/public/assets/aistudio/2023_Facebook_icon.svg_91faf55b.webp` | binary | Uploaded source icon asset copied to `src/globalAsset/entryPages/ChatsPage/photos/logo.webp`. |

### B. Application Entry, Core Store, Data, Runner & Target Routing (`src/`)
| Path | `wc -l` | Verified Exports & Role |
| :--- | :---: | :--- |
| `/src/main.tsx` | 10 | Mounts `<ErrorBoundary><App /></ErrorBoundary>` (`./components/shared`). |
| `/src/App.tsx` | 266 | Root orchestrator: hydrates `/api/chats` & `/api/workspace/tasks`, binds `Escape`, renders `<MainLayout topNav={<TopNav ... />}>` wrapping `WorkspacePage`, `SupportPage`, or `EntryPageRenderer`, plus `<EntryPopup />`. |
| `/src/index.css` | 31 | `@import "tailwindcss";`, `@theme` tokens (`--color-fb-bg: #f0f2f5`, `--color-fb-active: #ebf5ff`, `--color-call-accent: #8b5cf6`), scrollbar styles. |
| `/src/core/config.ts` | 42 | `AppView` (`'chats' \| 'workspace' \| 'support'`), `TopNavTabId`, `WorkspaceTask`, `APP_CONFIG` (`defaultChatId: 4`), `INITIAL_WORKSPACE_TASKS` (`3` tasks). |
| `/src/core/keyboard.ts` | 16 | `EscapeResult`, `resolveEscapeAction` (`clear-search` -> `return-chats` -> `none`). |
| `/src/core/workspaceStore.ts` | 328 | `WorkspaceState`, `WorkspaceAction` (25 actions), `createInitialWorkspaceState`, `workspaceReducer`. |
| `/src/core/workspaceStore.test.ts` | 134 | 5 unit tests covering initial state, tasks, messages/mute/accordions/reset, Escape precedence, and entry/popup/support transitions. |
| `/src/core/apiClient.ts` | 112 | `ApiResult<T>`, `requestJson` (`8000ms` `AbortController`), `fetchChats`, `fetchChatMessages`, `sendChatMessage`, `markChatRead`, `toggleChatMute`, `fetchWorkspaceTasks`, `createWorkspaceTask`, `cycleWorkspaceTask`. |
| `/src/data/mockChats.ts` | 263 | `CHAT_LIST` (`9` chats), `CALL_HISTORY` (`6` calls), `THREAD_ITEMS_BY_CHAT_ID`, `ACCORDION_TITLES` (`4`), `filterChats`, `getActiveChat` (`ChatItem \| null`), `getThreadItems`. |
| `/src/data/mockChats.test.ts` | 50 | 4 unit tests covering 9-chat seed, filters (`All`, `Unread`, `Groups`, `Communities`, search), null-safe `getActiveChat`, and per-chat timelines (Ahmed 6 calls). |
| `/src/runner/entryRouting.tsx` | 139 | `ACTIVE_ENTRY_PAGE_ID` (`'facebook-messenger'`), `ENTRY_PAGE_REGISTRY`, `ENTRY_PAGE_LIST`, `resolveEntryPageId`, `getEntryPageMeta`, `<EntryPageRenderer />`. |
| `/src/runner/entryPopup.tsx` | 187 | `buildEntryPopupConfig`, `<EntryPopup />` (`role="dialog"`, target `<select>`, Workspace shortcut, `Continue` -> opens `SupportPage`). |
| `/src/runner/entryRouting.test.ts` | 32 | 2 unit tests verifying `resolveEntryPageId` and `buildEntryPopupConfig`. |
| `/src/runner/index.ts` | 17 | Barrel exports for `runner/`. |
| `/src/trgCore/trgRouting.ts` | 132 | `ACTIVE_TRG_PAGE_ID` (`'support-help'`), `TRG_PAGE_REGISTRY` (`support-help`, `support-privacy`, `support-account`), `TRG_PAGE_LIST`, `resolveTargetPage`, `resolveTargetByTrigger`. |
| `/src/trgCore/trgRouting.test.ts` | 25 | 2 unit tests verifying `resolveTargetPage` fallback and `resolveTargetByTrigger` mappings. |

### C. Entry Pages, Target Support Pages & Centralized Assets
| Path | `wc -l` | Verified Exports & Role |
| :--- | :---: | :--- |
| `/src/entryPages/ChatsPage.tsx` | 123 | `CHATS_ENTRY_PAGE_ID = 'facebook-messenger'`, `<ChatsPage />` (3-column Messenger UI + document favicon sync from `GLOBAL_ASSET_REGISTRY`). |
| `/src/entryPages/InstagramEntryPage.tsx` | 309 | `INSTAGRAM_ENTRY_PAGE_ID = 'instagram-direct'`, `<InstagramEntryPage />` (Direct inbox + thread + Support popup triggers + mobile drawer). |
| `/src/entryPages/WorkspacePage.tsx` | 284 | `<WorkspacePage />` (Task & Workspace Control: entry/target selectors, trigger popup, open Support, add/filter/cycle tasks, jump to linked chat). |
| `/src/entryPages/index.ts` | 11 | Re-exports `ChatsPage`, `InstagramEntryPage`, `WorkspacePage` & IDs. |
| `/src/trgpages/SupportPage.tsx` | 223 | `<SupportPage />` (3 target support categories, 3 topic cards per category, Support ticket form logging to Workspace API). |
| `/src/trgpages/index.ts` | 1 | Re-exports `SupportPage`, `SupportPageProps`. |
| `/src/globalAsset/index.ts` | 106 | `GLOBAL_ASSET_REGISTRY`, `getPageAssets`, `getPageAssetMediaPath` mapping `entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}` & `trgpages/SupportPage` `{photos,videos,audio}`. |
| `/src/globalAsset/globalAsset.test.ts` | 71 | 2 tests verifying registry integrity, `ChatsPage` logo path, and on-disk asset directories. |
| `/src/globalAsset/entryPages/ChatsPage/photos/logo.webp` | `43424 B` | Official Facebook logo rendered in `TopNav.tsx`, favicon, and `<link rel="icon">` in `index.html`. |
| `/src/globalAsset/{entryPages,trgpages}/<Page>/{photos,videos,audio}/.gitkeep` | `12 dirs` | Empty bucket placeholders ready for per-page media additions. |

### D. Page-Isolated Component Tree (`src/components/`)
Legacy flat folders (`components/layout/`, `components/sections/`, `components/ui/`) were removed and replaced by strict per-page isolation:

| Scope / Folder | Files (`wc -l`) | Isolated Purpose |
| :--- | :--- | :--- |
| `src/components/shared/` | `ErrorBoundary.tsx` (`59`), `index.ts` (`1`) | Root error boundary wrapping `<App />` in `src/main.tsx`. |
| `src/components/entryPages/ChatsPage/layout/` | `MainLayout.tsx` (`15`), `TopNav.tsx` (`124`), `index.ts` (`2`) | Messenger shell (`h-screen`) + TopNav (`logo.webp`, `Search Facebook`, 5 tabs, Grid Workspace toggle, Notifications badge `13`, Account profile popup trigger). |
| `src/components/entryPages/ChatsPage/sections/` | `ChatArea.tsx` (`275`), `ChatInfoPanel.tsx` (`179`), `ChatComposer.tsx` (`119`), `ChatSidebar.tsx` (`107`), `ChatListItem.tsx` (`52`), `index.ts` (`5`) | 3-column Messenger panes: sidebar search/filters/empty reset, thread timeline + in-chat search + dismissible `errorBanner` + composer, right info panel + mute + 4 accordions + Support Center trigger. |
| `src/components/entryPages/ChatsPage/ui/` | `Avatar.tsx` (`68`), `IconButton.tsx` (`49`), `Accordion.tsx` (`35`), `PillTab.tsx` (`29`), `SearchInput.tsx` (`26`), `Card.tsx` (`22`), `index.ts` (`6`) | Messenger-scoped UI primitives; exported with `layout/` & `sections/` via `ChatsPage/index.ts` (`3`). |
| `src/components/entryPages/InstagramEntryPage/` | `ui/{Avatar.tsx (68), IconButton.tsx (49), SearchInput.tsx (26), index.ts (8)}`, `index.ts` (`1`), plus `layout/.gitkeep`, `sections/.gitkeep` | Neutral-palette Instagram Direct UI primitives isolated from Messenger styling. |
| `src/components/entryPages/WorkspacePage/` | `ui/{Card.tsx (22), PillTab.tsx (29), index.ts (2)}`, `index.ts` (`1`), plus `layout/.gitkeep`, `sections/.gitkeep` | Isolated `Card` and `PillTab` controls used by `src/entryPages/WorkspacePage.tsx`. |
| `src/components/trgpages/SupportPage/` | `ui/{Card.tsx (22), PillTab.tsx (29), index.ts (2)}`, `index.ts` (`1`), plus `layout/.gitkeep`, `sections/.gitkeep` | Isolated `Card` and `PillTab` controls used by `src/trgpages/SupportPage.tsx`. |
| Top-level namespace barrels | `src/components/entryPages/index.ts` (`3`), `src/components/trgpages/index.ts` (`1`) | Exports `ChatsPageComponents`, `InstagramEntryPageComponents`, `WorkspacePageComponents`, and `SupportPageComponents` without naming conflicts. |

---

## 3. Verified Backend API Contract (`/server.ts`)

State is held **in process memory** (`chats`, `tasks`, `messagesByChatId`) seeded from `CHAT_LIST`, `THREAD_ITEMS_BY_CHAT_ID`, and `INITIAL_WORKSPACE_TASKS` on server startup. JSON body limit is `100kb`.

| Endpoint | Request / Validation | Success Response | Error Codes |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | None | `200` `{ ok: true, service: "messenger-clone-api", timestamp }` | — |
| `GET /api/chats` | None | `200` `{ chats, threadsByChatId }` | — |
| `GET /api/chats/:id/messages` | Positive integer `:id` | `200` `{ chatId, items }` | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` |
| `POST /api/chats/:id/messages` | Positive `:id`, JSON `{ text }` trimmed length `1..2000` | `201` `{ item, chat }` (clears `isUnread`/`hasBlueDot`/`isMissedCall`, sets `lastMsg` & `time: "Just now"`) | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND`, `400 INVALID_MESSAGE` |
| `PATCH /api/chats/:id/read` | Positive `:id` | `200` `{ chat }` (`isUnread: false`, `hasBlueDot: false`) | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` |
| `PATCH /api/chats/:id/mute` | Positive `:id` | `200` `{ chat }` (`isMuted` toggled) | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` |
| `GET /api/workspace/tasks` | None | `200` `{ tasks }` | — |
| `POST /api/workspace/tasks` | JSON `{ title (1..200), linkedChatId? (>0 int) }` | `201` `{ task }` (prepended to `tasks`) | `400 INVALID_TASK_TITLE`, `400 INVALID_LINKED_CHAT_ID` |
| `PATCH /api/workspace/tasks/:id` | Positive `:id` | `200` `{ task }` (`pending -> in_progress -> done -> pending`) | `400 INVALID_TASK_ID`, `404 TASK_NOT_FOUND` |
| `ALL /api/*` fallback & global middleware | Malformed JSON or unknown `/api/*` | — | `404 NOT_FOUND`, `400 INVALID_JSON`, `500 INTERNAL_ERROR` |

---

## 4. Non-Negotiable Architecture Invariants (Do Not Break)

1. **Page-Isolated Component Boundary:** Never import UI primitives or sections across pages (`ChatsPage` <-> `InstagramEntryPage` <-> `WorkspacePage` <-> `SupportPage`). Only `src/components/shared/` may hold root-shared components (`ErrorBoundary`).
2. **No Settings Modal Dialog:** Workspace tasks, entry provider switching (`entryRouting`), and target support switching (`trgRouting`) belong exclusively in `src/entryPages/WorkspacePage.tsx` and `src/core/`.
3. **Node `tsx --test` Compatibility (No Static `.webp` Imports in Test Graph):** `entryRouting.test.ts` imports `src/runner/entryRouting.tsx`, which imports `src/entryPages/ChatsPage.tsx` and `InstagramEntryPage.tsx`. Keep static `.webp` imports strictly inside `src/components/entryPages/ChatsPage/layout/TopNav.tsx` (imported only by `App.tsx`); `ChatsPage.tsx` and `src/globalAsset/index.ts` use string URLs from `GLOBAL_ASSET_REGISTRY`.
4. **No Barrel Re-Import Cycles:** `src/runner/entryRouting.tsx` imports `../entryPages/ChatsPage` and `../entryPages/InstagramEntryPage` directly (never `../entryPages`) to prevent circular resolution.
5. **Null-Safe Active Chat & Thread Lookups:** `getActiveChat(chats, activeChatId)` returns `ChatItem | null`; UI panels must guard `if (!activeChat)`.
6. **Escape Key Precedence (`HANDLE_ESCAPE` in `workspaceStore.ts`):**
   1. Close open `entryPopup`
   2. Close open `isInChatSearchOpen` (and clear `inChatSearchQuery`)
   3. Clear non-empty sidebar `searchQuery`
   4. Return `activeView` from `'workspace'` or `'support'` back to `'chats'`
7. **Ahmed Baseline Thread Parity:** Chat `id: 4` (`Ahmed Mahmoud HAmmad`, `isActive: true`) retains all `6` `Missed audio call` entries and remains default active thread on startup.

---

## 5. Known Intentional Boundaries (Not Bugs)

- **Process-Memory Persistence:** Restarting `tsx server.ts` resets chats, messages, and tasks back to `CHAT_LIST`, `THREAD_ITEMS_BY_CHAT_ID`, and `INITIAL_WORKSPACE_TASKS` (no external DB is attached by design).
- **Non-Functional Mock Toolbar Buttons:** In `ChatsPage`, `New message`, `Voice call`, `Video call`, composer attachment icons (`Plus`, `Image`, `Sticker`, `GIF`, `Emoji`), and `TopNav` `Notifications` bell are static presentational controls matching the baseline HTML UI.
- **Persistent Top Shell in `MainLayout`:** `App.tsx` wraps `'chats'`, `'workspace'`, and `'support'` views inside `ChatsPage`'s `<MainLayout topNav={<TopNav ... />}>` so navigation tabs, global search, Grid Workspace toggle, and Account Profile popup remain reachable from every view.
- **Documentation Directory Contract (`/AGENTS.md`):** Every directory and subdirectory inside `notes/`, `project/`, and `docs/` contains both `README.md` and `MANIFEST.md` (verified at freeze time).

---

## 6. Live Verification Proof (Executed at Baseline Freeze)

All checks below ran directly against the frozen files on `2026-12-01`:

1. **Automated Test Suite (`19 / 19 Passing, 0 Failed`):**
   - `npx --yes tsx --test src/data/mockChats.test.ts src/core/workspaceStore.test.ts src/trgCore/trgRouting.test.ts src/runner/entryRouting.test.ts src/globalAsset/globalAsset.test.ts server.test.ts`
     - `server.test.ts`: `4/4`
     - `src/core/workspaceStore.test.ts`: `5/5`
     - `src/data/mockChats.test.ts`: `4/4`
     - `src/globalAsset/globalAsset.test.ts`: `2/2`
     - `src/runner/entryRouting.test.ts`: `2/2`
     - `src/trgCore/trgRouting.test.ts`: `2/2`
2. **TypeScript Lint (`npm run lint` -> `tsc --noEmit`):** **0 errors**.
3. **Production Build (`npm run build` -> `vite build`):** **Succeeded**; verified `/dist/src/globalAsset/entryPages/ChatsPage/photos/logo.webp` (`43,424` bytes) copied into `dist/`.
4. **Live `NODE_ENV=production` Server Probe (`startServer(0)`):**
   - `GET /api/health` -> `200` `{ ok: true, service: "messenger-clone-api" }`
   - `GET /api/chats` -> `200`, `9` conversations
   - `GET /api/workspace/tasks` -> `200`, `3` tasks
   - `GET /api/missing` -> `404` `{ error: "API route not found", code: "NOT_FOUND" }`
   - `GET /` -> `200`, HTML containing `id="root"`
   - `GET /src/globalAsset/entryPages/ChatsPage/photos/logo.webp` -> `200`, `43,424` bytes
5. **Browser Render & Flow Verification (`playwright-cli` at `1440x900`):**
   - Verified `ChatsPage` (`h1: "Chats"`, `logoLoaded: true`, `overflowX: 0`), `WorkspacePage` (`"Task & Workspace Control"`), `InstagramEntryPage` (`"Direct Messages"`), and `SupportPage` (`"Messenger Help Center"`, `overflowX: 0`) with **0 console errors**.

---

## 7. Continuation Playbook (Next Update / Fix Workflow)

When starting any future update or bugfix from this Baseline Freeze:

1. **Before Editing Code (`/AGENTS.md` Rule 1A):** Add a **Scope Lock** entry in `/notes/003-PHASE-COMPLETION-LOG.md` listing allowed files and untouched out-of-scope modules.
2. **Implement Strictly Within Scope:** Follow Section 4 invariants above (keep `components/` page-isolated, avoid Settings modals, preserve test graph safety).
3. **Run Mandatory Verification Gate:**
   - All 6 test suites (`npx --yes tsx --test ...`)
   - `npm run lint` (`tsc --noEmit`)
   - `npm run build` (`vite build`)
   - Live browser verification (`playwright-cli`) for any UI/layout/interactive changes
4. **Sync Documentation Before Closing:** Update `/notes/003-PHASE-COMPLETION-LOG.md`, `/notes/004-ERROR-HANDLING.md`, `/notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`, affected `/project/*` docs + `/project/changelog/phase-and-update-logs.md`, and `/docs/*` if user-facing UI changed, ensuring every folder under `notes/`, `project/`, and `docs/` retains `README.md` + `MANIFEST.md`.
