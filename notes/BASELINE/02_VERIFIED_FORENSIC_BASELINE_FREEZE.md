# 02 — Verified Forensic Baseline Freeze (Authoritative Continuation Snapshot)

**Freeze Timestamp:** `2026-12-01T07:22:00-08:00`  
**Baseline Role:** **Active Authoritative Continuation Baseline** (supersedes [`01_CURRENT_BASELINE_FREEZE.md`](./01_CURRENT_BASELINE_FREEZE.md) and historical HTML-import snapshot [`00_BASELINE_FREEZE.md`](./00_BASELINE_FREEZE.md))  
**Project Name:** `Messenger Clone` (`/metadata.json`, `/index.html`)  
**Runtime Stack:** React `19.3.1` · TypeScript `7.0.2` · Vite `8.4.0` · Tailwind CSS `4.3.5` · Express `4.22.3` · Node `v22.23.5` · npm `10.9.9`  
**Repository VCS Status:** No `.git` repository initialized (`fatal: not a git repository`); all governance and baseline records live in `/notes/`, `/project/`, and `/docs/`.  
**Verified Health Gate:** **`19 / 19` tests passing · `tsc --noEmit` `0` errors · `vite build` passing (`480ms`) · `NODE_ENV=production` HTTP probe `6 / 6` routes verified · `12 / 12` doc directories have `README.md` + `MANIFEST.md` · `0` cross-page component import violations**

> **Zero-Guesswork Contract (Developer & AI Agent Entry Point):**  
> Every file path, line count, byte size, symbol name, API route, test result, and gap documented below was measured directly from disk and live command execution at freeze time. Start every future feature, bugfix, or refactor from this document without re-scanning the repository blindly.

---

## 1. Forensic Corrections vs Previous Snapshot (`01_CURRENT_BASELINE_FREEZE.md`)

To eliminate any confusion between snapshots, the following factual discrepancies in `01_CURRENT_BASELINE_FREEZE.md` were detected and corrected here:

| Item | Claimed in `01_*` | Verified Ground Truth at `02_*` Freeze |
| :--- | :--- | :--- |
| `/.env.example` | Listed as `9` lines on disk | **Does NOT exist on disk** (`ls -la .env*` -> no matches). |
| `/bun.lock` | Omitted from inventory | **Present on disk** (`617` lines, `68,434` bytes). |
| `WorkspaceAction` union size (`src/core/workspaceStore.ts`) | Stated as `25` actions | **Actual count is `27` actions** (`SET_VIEW` through `HANDLE_ESCAPE`). |
| Exact resolved package versions | Listed `package.json` semver ranges only | Measured exact installed versions from `node_modules/` (Section 2B). |
| `vite build` warnings & `dist/` leakage | Not recorded | Recorded `__dirname` warning, `524.35 kB` chunk warning, and `dist/src/globalAsset/{index.ts,globalAsset.test.ts}` copy leakage (Section 7). |
| Subtle code-level gaps | Not recorded | Recorded exact file+line evidence for `SupportPage` unused `details` state, `InstagramEntryPage` missing `errorBanner` / `'👍'` heart mismatch, and `WorkspacePage` empty task filter UI (Section 7). |

---

## 2. Verified Runtime Stack, Scripts & Build Configuration

### A. Package Scripts (`/package.json`, `37` lines)
| Script | Command | Verified Purpose |
| :--- | :--- | :--- |
| `dev` | `tsx server.ts` | Boots Express `/api/*` + Vite dev middleware (`middlewareMode: true`, `appType: 'spa'`) on `0.0.0.0:3000` (or `process.env.PORT`). |
| `start` | `NODE_ENV=production tsx server.ts` | Serves Express `/api/*` + static production bundle from `/dist/` with SPA `*` fallback to `dist/index.html`. |
| `build` | `vite build` | Bundles frontend into `/dist/` and runs custom `copy-unbundled-src-assets` `closeBundle` hook (`src/assets` & `src/globalAsset`). |
| `preview` | `vite preview` | Previews static `/dist/` build via Vite (without Express `/api/*` routes). |
| `clean` | `rm -rf dist server.js` | Removes generated production artifacts. |
| `lint` | `tsc --noEmit` | TypeScript strict check across project (`exclude: ["dist"]`). |

### B. Installed Packages (`package.json` Spec vs Exact `node_modules/` Resolved Version)

**Runtime Dependencies (`dependencies`):**
| Package | `package.json` Spec | Installed Version | Imported in Codebase? |
| :--- | :--- | :--- | :--- |
| `react` | `^19.0.1` | `19.3.1` | Yes (`src/`) |
| `react-dom` | `^19.0.1` | `19.3.1` | Yes (`src/main.tsx`) |
| `express` | `^4.21.2` | `4.22.3` | Yes (`server.ts`) |
| `vite` | `^8.3.0` | `8.4.0` | Yes (`vite.config.ts`, `server.ts` dev mode) |
| `@vitejs/plugin-react` | `^6.1.1` | `6.3.0` | Yes (`vite.config.ts`) |
| `@tailwindcss/vite` | `^4.3.3` | `4.3.5` | Yes (`vite.config.ts`) |
| `lucide-react` | `^0.546.0` | `0.546.0` | Yes (`src/components/`, `src/entryPages/`, `src/trgpages/`, `src/runner/`) |
| `dotenv` | `^17.2.3` | `17.4.2` | Yes (`server.ts` line 1 `import 'dotenv/config'`) |
| `@google/genai` | `^2.4.0` | `2.32.0` | **No** (0 imports in `src/` or `server.ts`) |
| `motion` | `^12.23.24` | `12.43.0` | **No** (0 imports in `src/` or `server.ts`) |

**Dev Dependencies (`devDependencies`):**
- `typescript`: `^7.0.2` (`7.0.2`), `tsx`: `^4.21.0` (`4.23.15`), `tailwindcss`: `^4.3.3` (`4.3.5`), `autoprefixer`: `^10.4.21` (`10.7.1`), `esbuild`: `^0.25.0` (`0.25.12`), `@types/node`: `^22.14.0` (`22.20.7`), `@types/react`: `^19.3.0` (`19.3.3`), `@types/react-dom`: `^19.3.0` (`19.3.0`), `@types/express`: `^4.17.21` (`4.17.25`).

### C. Build & Entry Configuration Contracts
- **`/vite.config.ts` (`49` lines):** React plugin, `@tailwindcss/vite`, `@` -> `.` alias, `DISABLE_HMR === 'true'` disables HMR and file watching, and `copy-unbundled-src-assets` copies `src/assets` and `src/globalAsset` into `dist/src/...` on `closeBundle`.
- **`/tsconfig.json` (`28` lines):** `target: "ES2022"`, `module: "ESNext"`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, `allowImportingTsExtensions: true`, `noEmit: true`, `exclude: ["dist"]`.
- **`/index.html` (`23` lines):** `<title>Messenger Clone</title>`, `<link rel="icon" type="image/webp" href="/src/globalAsset/entryPages/ChatsPage/photos/logo.webp" />`, OpenGraph + Twitter meta tags, `<div id="root"></div>`, `<script type="module" src="/src/main.tsx"></script>`.
- **`/metadata.json` (`6` lines):** `name: "Messenger Clone"`, `majorCapabilities: ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]`.

---

## 3. Complete File Inventory (Verified on Disk — Exact `wc -l` & Byte Counts)

**Total Files on Disk (excluding `node_modules/` and `dist/`):** `150` pre-freeze (`151` including this freeze file):
- Root files: `12` · `src/` code/test/css files: `58` · `src/` `.gitkeep` placeholders: `18` · `src/` binary media: `1` · `public/` files: `2` · `notes/` files: `12` (pre-freeze) / `13` (post-freeze) · `project/` files: `15` · `docs/` files: `32`.

### A. Root & Public Reference Files (`14` files)
| Path | `wc -l` | Bytes | Verified Responsibility |
| :--- | :---: | :---: | :--- |
| `/server.ts` | `330` | `9,011` | `createApiApp()`, `startServer(port)`, Express `/api/*` endpoints, JSON error/404 handlers, Vite dev middleware or `dist/` static SPA serving. |
| `/server.test.ts` | `125` | `4,730` | 4 HTTP integration tests (`health`/`chats`, validation/404 guards, task create/cycle, message/read/mute persistence). |
| `/package.json` | `37` | `919` | ESM manifest (`"type": "module"`), scripts, dependencies. |
| `/bun.lock` | `617` | `68,434` | Lockfile present at workspace root. |
| `/vite.config.ts` | `49` | `1,609` | Vite 8 + React + Tailwind v4 + `src/{assets,globalAsset}` build copy hook + HMR guard. |
| `/tsconfig.json` | `28` | `561` | TypeScript bundler config (`@/*` alias, `noEmit: true`). |
| `/index.html` | `23` | `788` | Root HTML shell, favicon, OG/Twitter tags, `#root`. |
| `/metadata.json` | `6` | `201` | Applet metadata (`Messenger Clone`). |
| `/.gitignore` | `—` | `73` | Ignore patterns for local tooling. |
| `/AGENTS.md` | `42` | `3,612` | Mandatory repository rules (`notes/`, `project/`, `docs/`, modular boundaries, verification gate). |
| `/README.md` | `95` | `5,246` | Open-source project overview, quick start, architecture summary, API list. |
| `/LICENSE` | `21` | `1,089` | MIT License. |
| `/public/assets/aistudio/msg_9769a4b7.html` | `340` | `18,313` | Immutable original HTML/CDN baseline reference. |
| `/public/assets/aistudio/2023_Facebook_icon.svg_91faf55b.webp` | binary | `43,424` | Original uploaded Facebook icon (copied into `src/globalAsset/entryPages/ChatsPage/photos/logo.webp`). |

### B. Core Application, State, Data, Runner, Target & Asset Registry (`25` code/test/css + `1` media + `12` `.gitkeep`)
| Path | `wc -l` | Bytes | Verified Exports & Role |
| :--- | :---: | :---: | :--- |
| `/src/main.tsx` | `10` | `257` | Mounts `<ErrorBoundary><App /></ErrorBoundary>` into `#root`. |
| `/src/App.tsx` | `266` | `8,436` | Root orchestrator: `useReducer(workspaceReducer)`, API hydration (`fetchChats`, `fetchWorkspaceTasks`), `Escape` listener, `<MainLayout topNav={<TopNav />}>` switching `WorkspacePage` / `SupportPage` / `EntryPageRenderer`, plus `<EntryPopup />`. |
| `/src/index.css` | `31` | `464` | `@import "tailwindcss";`, `@theme` tokens (`--color-fb-bg: #f0f2f5`, `--color-fb-active: #ebf5ff`, `--color-call-accent: #8b5cf6`), custom 6px scrollbar. |
| `/src/core/config.ts` | `42` | `984` | `AppView`, `TopNavTabId`, `WorkspaceTaskStatus`, `WorkspaceTask`, `APP_CONFIG` (`defaultChatId: 4`, `defaultView: 'chats'`), `INITIAL_WORKSPACE_TASKS` (`3` tasks). |
| `/src/core/keyboard.ts` | `16` | `423` | `EscapeResult`, `resolveEscapeAction` (`clear-search` -> `return-chats` -> `none`). |
| `/src/core/workspaceStore.ts` | `328` | `9,515` | `WorkspaceState`, `WorkspaceAction` (**27** actions), `createInitialWorkspaceState`, `workspaceReducer`. |
| `/src/core/workspaceStore.test.ts` | `134` | `4,496` | 5 unit tests covering initial state, task CRUD/cycling, message/mute/accordions/filter reset, Escape precedence, and entry/popup/support transitions. |
| `/src/core/apiClient.ts` | `112` | `2,890` | `ApiResult<T>`, `requestJson` (`8000ms` `AbortController`), `fetchChats`, `fetchChatMessages`, `sendChatMessage`, `markChatRead`, `toggleChatMute`, `fetchWorkspaceTasks`, `createWorkspaceTask`, `cycleWorkspaceTask`. |
| `/src/data/mockChats.ts` | `263` | `5,691` | `ChatCategory`, `ChatItem`, `CallHistoryItem`, `ThreadItem`, `CHAT_LIST` (`9` chats), `CALL_HISTORY` (`6` calls), `THREAD_ITEMS_BY_CHAT_ID`, `ACCORDION_TITLES` (`4`), `filterChats`, `getActiveChat`, `getThreadItems`. |
| `/src/data/mockChats.test.ts` | `50` | `1,677` | 4 unit tests covering 9-chat seed, filter chips & search, null-safe `getActiveChat`, and per-chat timelines (Ahmed 6 calls). |
| `/src/runner/entryRouting.tsx` | `139` | `4,707` | `EntryPageId`, `ACTIVE_ENTRY_PAGE_ID` (`'facebook-messenger'`), `ENTRY_PAGE_REGISTRY`, `ENTRY_PAGE_LIST`, `resolveEntryPageId`, `getEntryPageMeta`, `<EntryPageRenderer />`. |
| `/src/runner/entryPopup.tsx` | `187` | `6,161` | `EntryPopupFeatureConfig`, `buildEntryPopupConfig`, `<EntryPopup />` (`role="dialog"`, target `<select>`, Workspace shortcut, `Cancel`, `Continue`). |
| `/src/runner/entryRouting.test.ts` | `32` | `1,305` | 2 unit tests verifying `resolveEntryPageId` and `buildEntryPopupConfig`. |
| `/src/runner/index.ts` | `17` | `363` | Barrel exports for `src/runner/`. |
| `/src/trgCore/trgRouting.ts` | `132` | `4,114` | `TrgPageId` (`support-help`, `support-privacy`, `support-account`), `ACTIVE_TRG_PAGE_ID` (`'support-help'`), `TRG_PAGE_REGISTRY`, `TRG_PAGE_LIST`, `resolveTargetPage`, `resolveTargetByTrigger`. |
| `/src/trgCore/trgRouting.test.ts` | `25` | `983` | 2 unit tests verifying `resolveTargetPage` fallback and `resolveTargetByTrigger`. |
| `/src/entryPages/ChatsPage.tsx` | `123` | `3,577` | `CHATS_ENTRY_PAGE_ID = 'facebook-messenger'`, `<ChatsPage />` (3-column Messenger view + dynamic `<link rel="icon">` sync from `GLOBAL_ASSET_REGISTRY`). |
| `/src/entryPages/InstagramEntryPage.tsx` | `309` | `11,441` | `INSTAGRAM_ENTRY_PAGE_ID = 'instagram-direct'`, `<InstagramEntryPage />` (Direct inbox + thread + composer + Support popup triggers + mobile toggle). |
| `/src/entryPages/WorkspacePage.tsx` | `284` | `10,615` | `<WorkspacePage />` (Entry/Target selectors, Trigger Popup / Open Support buttons, task creation form, status filter tabs, status cycling, jump to linked chat). |
| `/src/entryPages/index.ts` | `11` | `285` | Barrel re-exports for `ChatsPage`, `InstagramEntryPage`, `WorkspacePage`. |
| `/src/trgpages/SupportPage.tsx` | `223` | `8,170` | `<SupportPage />` (3 target categories via `PillTab`, 3 topic cards per category, Support ticket form submitting to Workspace API). |
| `/src/trgpages/index.ts` | `1` | `68` | Barrel re-export for `SupportPage`. |
| `/src/globalAsset/index.ts` | `106` | `2,882` | `GLOBAL_ASSET_REGISTRY`, `getPageAssets`, `getPageAssetMediaPath` for `entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}` & `trgpages/SupportPage` `{photos,videos,audio}`. |
| `/src/globalAsset/globalAsset.test.ts` | `71` | `2,186` | 2 unit/filesystem tests verifying registry structure, `ChatsPage` logo path, and on-disk directories. |
| `/src/globalAsset/entryPages/ChatsPage/photos/logo.webp` | binary | `43,424` | Official Facebook logo rendered in `TopNav.tsx` and synced to document favicon. |
| `/src/globalAsset/{entryPages,trgpages}/<Page>/{photos,videos,audio}/.gitkeep` | `0` | `0` | `12` bucket directory placeholders (`ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage` × `photos`, `videos`, `audio`). |

### C. Page-Isolated Component Tree (`src/components/` — `34` code files + `6` `.gitkeep`)
Verified via `grep -rn "import " src/components/`: **Zero cross-page imports exist.**

| Scope / Directory | Files (`wc -l`) | Verified Responsibility |
| :--- | :--- | :--- |
| `src/components/shared/` | `ErrorBoundary.tsx` (`59`), `index.ts` (`1`) | Root React class `ErrorBoundary` with `"Reload view"` recovery button. |
| `src/components/entryPages/ChatsPage/layout/` | `MainLayout.tsx` (`15`), `TopNav.tsx` (`124`), `index.ts` (`2`) | Full-viewport shell (`h-screen flex-col`) + Facebook TopNav (`logo.webp` static import, `Search Facebook`, 5 nav tabs, Grid Workspace toggle, Notifications bell `13`, Account profile popup trigger). |
| `src/components/entryPages/ChatsPage/sections/` | `ChatArea.tsx` (`275`), `ChatInfoPanel.tsx` (`179`), `ChatComposer.tsx` (`119`), `ChatSidebar.tsx` (`107`), `ChatListItem.tsx` (`52`), `index.ts` (`5`) | 3-column Messenger panes: sidebar (`All`/`Unread`/`Groups`/`Communities` + empty filter reset), center thread (in-chat search, dismissible `errorBanner`, call/text bubbles, auto-scroll on append, composer send/like), right info panel (`Profile`, `Mute`, `Search`, 4 accordions, `"Open Support Center"`). |
| `src/components/entryPages/ChatsPage/ui/` | `Avatar.tsx` (`68`), `IconButton.tsx` (`49`), `Accordion.tsx` (`35`), `PillTab.tsx` (`29`), `SearchInput.tsx` (`26`), `Card.tsx` (`22`), `index.ts` (`6`) | Messenger-isolated UI primitives (`ChatsPage/index.ts` (`3`) re-exports `layout`, `sections`, `ui`). |
| `src/components/entryPages/InstagramEntryPage/` | `ui/{Avatar.tsx (68), IconButton.tsx (49), SearchInput.tsx (26), index.ts (8)}`, `index.ts` (`1`), `layout/.gitkeep`, `sections/.gitkeep` | Isolated neutral-palette Instagram Direct UI primitives. |
| `src/components/entryPages/WorkspacePage/` | `ui/{Card.tsx (22), PillTab.tsx (29), index.ts (2)}`, `index.ts` (`1`), `layout/.gitkeep`, `sections/.gitkeep` | Isolated `Card` and `PillTab` controls for `WorkspacePage`. |
| `src/components/trgpages/SupportPage/` | `ui/{Card.tsx (22), PillTab.tsx (29), index.ts (2)}`, `index.ts` (`1`), `layout/.gitkeep`, `sections/.gitkeep` | Isolated `Card` and `PillTab` controls for `SupportPage`. |
| Namespace barrels | `src/components/entryPages/index.ts` (`3`), `src/components/trgpages/index.ts` (`1`) | Exports `ChatsPageComponents`, `InstagramEntryPageComponents`, `WorkspacePageComponents`, `SupportPageComponents`. |

### D. Documentation & Governance Trees (`59` pre-freeze / `60` post-freeze markdown files)
Verified every single directory (`12 / 12`) contains both `README.md` and `MANIFEST.md`:
- `notes/` (`12` -> `13` files): `README.md`, `MANIFEST.md`, `001-FORENSIC-AUDIT-REPORT.md`, `002-PHASE-ROADMAP.md`, `003-PHASE-COMPLETION-LOG.md`, `004-ERROR-HANDLING.md`, `005-ACTUAL-IMPLEMENTATION-STATUS.md`, `006-ARCHITECTURE-AND-UI-SPEC.md`, `BASELINE/{README.md, MANIFEST.md, 00_BASELINE_FREEZE.md, 01_CURRENT_BASELINE_FREEZE.md, 02_VERIFIED_FORENSIC_BASELINE_FREEZE.md}`.
- `project/` (`15` files): `README.md`, `MANIFEST.md`, `architecture/` (`5`), `changelog/` (`3`), `modules/` (`5`).
- `docs/` (`32` files): `README.md`, `MANIFEST.md`, `index.md`, `getting-started/` (`7`), `guides/` (`6`), `help/` (`6`), `settings/` (`4`), `workflows/` (`5`).

---

## 4. State Machine & Routing Architecture (`src/core/workspaceStore.ts`)

### A. Initial State (`createInitialWorkspaceState()`)
- `activeView`: `'chats'` (`'chats' | 'workspace' | 'support'`)
- `activeTopTab`: `'home'` (`'home' | 'tv' | 'users' | 'store' | 'gaming'`)
- `activeChatId`: `4` (`Ahmed Mahmoud HAmmad`, `6` missed audio calls)
- `activeEntryPageId`: `'facebook-messenger'` (`'facebook-messenger' | 'instagram-direct'`)
- `activeTrgPageId`: `'support-help'` (`'support-help' | 'support-privacy' | 'support-account'`)
- `chats`: `CHAT_LIST` (`9` items; hydrated from `GET /api/chats` on mount)
- `threadsByChatId`: `THREAD_ITEMS_BY_CHAT_ID` (hydrated from `GET /api/chats` on mount)
- `tasks`: `INITIAL_WORKSPACE_TASKS` (`3` items; hydrated from `GET /api/workspace/tasks` on mount)
- `entryPopup`: `{ isOpen: false, sourceTrigger: null, targetPageId: 'support-help' }`

### B. Complete `WorkspaceAction` Union (`27` Verified Actions)
1. `SET_VIEW` · 2. `SET_TOP_TAB` · 3. `SET_ENTRY_PAGE` · 4. `SET_TRG_PAGE` · 5. `OPEN_ENTRY_POPUP` · 6. `CLOSE_ENTRY_POPUP` · 7. `CONTINUE_FROM_POPUP` · 8. `SELECT_CHAT` · 9. `SET_MOBILE_THREAD` · 10. `SET_SEARCH_QUERY` · 11. `SET_FILTER` · 12. `RESET_FILTERS` · 13. `SET_MESSAGE_DRAFT` · 14. `SET_CHATS` · 15. `UPDATE_CHAT` · 16. `SET_THREADS` · 17. `APPEND_THREAD_ITEM` · 18. `TOGGLE_MUTE_CHAT` · 19. `TOGGLE_ACCORDION` · 20. `TOGGLE_IN_CHAT_SEARCH` · 21. `SET_IN_CHAT_SEARCH_QUERY` · 22. `SET_ERROR_BANNER` · 23. `SET_TASKS` · 24. `UPDATE_TASK` · 25. `ADD_TASK` · 26. `CYCLE_TASK_STATUS` · 27. `HANDLE_ESCAPE`.

### C. `Escape` Key Precedence (`HANDLE_ESCAPE`, lines 303–324)
1. If `entryPopup.isOpen` -> close popup.
2. Else if `isInChatSearchOpen` -> close in-chat search and clear `inChatSearchQuery`.
3. Else if `searchQuery.trim().length > 0` -> clear `searchQuery`.
4. Else if `activeView !== 'chats'` (`'workspace'` or `'support'`) -> return `activeView` to `'chats'`.

### D. Entry Popup Trigger -> Target Page Map (`src/trgCore/trgRouting.ts:121-132`)
- `'privacy-support'` (`ChatInfoPanel` Privacy & support accordion button) -> `'support-privacy'`
- `'account-help'` (`TopNav` Account profile avatar button) -> `'support-account'`
- `'instagram-support'` (`InstagramEntryPage` Support / Support Center buttons), `'manual'` (`WorkspacePage` Trigger Entry Popup button), or unknown -> `'support-help'` (`ACTIVE_TRG_PAGE_ID`)

---

## 5. Verified Express Backend API Contract (`/server.ts`)

- **Storage Engine:** Process-local in-memory JS arrays & `Map` (`chats`, `tasks`, `messagesByChatId`), deterministically re-seeded on every server start.
- **Body Parsing:** `express.json({ limit: '100kb' })`.
- **Client Wrapper (`/src/core/apiClient.ts`):** `requestJson<T>` enforces `8000ms` `AbortController` timeout and returns discriminated `ApiResult<T>` (`{ ok: true, data }` or `{ ok: false, error, code }`).

| Method & Endpoint | Validation Rules | Success Response | Error Codes |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | None | `200` `{ ok: true, service: "messenger-clone-api", timestamp }` | — |
| `GET /api/chats` | None | `200` `{ chats, threadsByChatId }` | — |
| `GET /api/chats/:id/messages` | Positive safe int `:id` | `200` `{ chatId, items }` | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` |
| `POST /api/chats/:id/messages` | Positive `:id`, `text.trim()` length `1..2000` | `201` `{ item, chat }` (updates `lastMsg`, `time: "Just now"`, clears `isUnread`/`hasBlueDot`/`isMissedCall`) | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND`, `400 INVALID_MESSAGE` |
| `PATCH /api/chats/:id/read` | Positive `:id` | `200` `{ chat }` (`isUnread: false`, `hasBlueDot: false`) | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` |
| `PATCH /api/chats/:id/mute` | Positive `:id` | `200` `{ chat }` (flips `isMuted`) | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` |
| `GET /api/workspace/tasks` | None | `200` `{ tasks }` | — |
| `POST /api/workspace/tasks` | `title.trim()` length `1..200`, optional positive int `linkedChatId` | `201` `{ task }` (prepended to `tasks`, `status: 'pending'`, `priority: 'normal'`) | `400 INVALID_TASK_TITLE`, `400 INVALID_LINKED_CHAT_ID` |
| `PATCH /api/workspace/tasks/:id` | Positive `:id` | `200` `{ task }` (`pending -> in_progress -> done -> pending`) | `400 INVALID_TASK_ID`, `404 TASK_NOT_FOUND` |
| `USE /api` fallback & global `err` handler | Unknown `/api/*` or malformed JSON | — | `404 NOT_FOUND`, `400 INVALID_JSON`, `500 INTERNAL_ERROR` |

---

## 6. Non-Negotiable Architecture Invariants (Must Preserve Unless Explicitly Changed)

1. **Strict Component Page Isolation:** Never import components across pages (`ChatsPage` <-> `InstagramEntryPage` <-> `WorkspacePage` <-> `SupportPage`). Only `src/components/shared/` holds root-shared primitives (`ErrorBoundary`).
2. **No Settings Modal Dialog (`/AGENTS.md` Rule 2.1):** Operational controls (Tasks, Entry Provider switcher, Target Page selector) live inside `src/entryPages/WorkspacePage.tsx` and `src/core/`.
3. **Node `tsx --test` Compatibility (No Static Binary Asset Imports in Test Graph):** `entryRouting.test.ts` imports `entryRouting.tsx` -> `ChatsPage.tsx` & `InstagramEntryPage.tsx`. Keep static `.webp` imports confined to `TopNav.tsx` (imported only by `App.tsx`); keep `ChatsPage.tsx` and `src/globalAsset/index.ts` string-URL based.
4. **No Circular Barrel Imports:** `src/runner/entryRouting.tsx` imports `../entryPages/ChatsPage` and `../entryPages/InstagramEntryPage` directly (never `../entryPages`).
5. **Null-Safe Active Chat Handling:** `getActiveChat` returns `ChatItem | null`; all thread/info components must guard `!activeChat`.
6. **Ahmed Baseline Parity:** Seeded chat `id: 4` (`Ahmed Mahmoud HAmmad`, `isActive: true`) retains all `6` `Missed audio call` entries and defaults active on startup.
7. **Documentation Directory Contract (`/AGENTS.md` Rule 1D):** Every folder and subfolder in `notes/`, `project/`, and `docs/` must contain both `README.md` and `MANIFEST.md`.

---

## 7. Forensic Audit Findings — Verified Gaps, Warnings & Intentional Boundaries

This section separates **real verified gaps/technical debt** from **intentional baseline boundaries** so future updates can target fixes cleanly without guesswork.

### A. Verified Code-Level Gaps & Technical Debt (Candidate Future Fixes)
1. **No URL / Deep-Link Persistence (`src/App.tsx`, `src/core/workspaceStore.ts`):** Views (`chats`, `workspace`, `support`), active entry provider, active target page, and active chat live strictly in React `useReducer` memory. Reloading the browser resets navigation back to Messenger `chats` view (`Ahmed`, `id: 4`).
2. **`SupportPage` `details` Textarea Dropped on Submit (`src/trgpages/SupportPage.tsx:48-65`):** User input typed into `"Support request details"` is stored in local `details` state and cleared on submit, but never included in `onSubmitTicket(ticketTitle, activeChat?.id)` or persisted to `/api/workspace/tasks`.
3. **`InstagramEntryPage` Parity Gaps (`src/runner/entryRouting.tsx:87-107`, `src/entryPages/InstagramEntryPage.tsx:288-296`, `src/App.tsx:228`):**
   - `errorBanner` and `onDismissError` are omitted when `EntryPageRenderer` renders `InstagramEntryPage`, so API send failures are invisible in Instagram mode.
   - The quick-react `<Heart />` button (`aria-label="Send heart"`) triggers `onSendLike`, which sends `'👍'` instead of `'❤️'`.
   - Switching to `InstagramEntryPage` while a `ChatsPage` filter (`Unread`/`Groups`/`Communities`) is active silently keeps that filter applied without visible filter chips in Instagram mode.
4. **`WorkspacePage` Missing Empty Filter State & Silent API Fallback (`src/entryPages/WorkspacePage.tsx:228-280`, `src/App.tsx:120-127`):**
   - Selecting a status tab with `0` matching tasks (e.g., `In Progress` initially) renders an empty list container with no empty-state feedback.
   - `handleAddTask` falls back silently to local `ADD_TASK` if `POST /api/workspace/tasks` fails, without surfacing an error banner/toast.
5. **`dist/` Asset Copy Leakage & Bundle Warnings (`vite.config.ts:20-32`, `vite build`):**
   - `copy-unbundled-src-assets` uses `fs.cpSync` recursively on `src/globalAsset/`, copying raw TypeScript files (`dist/src/globalAsset/index.ts`, `dist/src/globalAsset/globalAsset.test.ts`) and `12` `.gitkeep` files into `dist/`.
   - `logo.webp` (`43,424 B`) is emitted 3 times in `dist/` (`assets/aistudio/...`, `assets/logo-82WWdaNX.webp`, `src/globalAsset/entryPages/ChatsPage/photos/logo.webp`).
   - `vite.config.ts:22` references `__dirname`, emitting Vite 8's `configLoader: 'native'` deprecation warning (`Use import.meta.dirname instead`).
   - Main bundle `dist/assets/index-CdckEvqS.js` is `524.35 kB` (`151.06 kB` gzip), exceeding Vite's `500 kB` chunk warning threshold.
6. **Unused Dependencies & Missing `.env.example` (`package.json`):**
   - `@google/genai` (`2.32.0`) and `motion` (`12.43.0`) are installed in `dependencies` with `0` imports anywhere in `src/` or `server.ts`.
   - `/.env.example` does not exist on disk even though `server.ts` imports `dotenv/config`.
7. **UI/Theme/PWA Baseline State:**
   - Currently light theme only (`#f0f2f5` / `#ffffff`), Tailwind default sans font stack (no dark theme or custom font tokens), no toast notification system, and no PWA manifest/service worker.

### B. Intentional Baseline Boundaries (Not Bugs)
- **Process-Memory API Storage:** Restarting `tsx server.ts` resets in-memory chats/messages/tasks to initial seeds by design (no external database attached).
- **Static Presentational Toolbar Controls:** `TopNav` Notifications bell (`13`), `ChatSidebar` New message (`Edit`), `ChatArea`/`InstagramEntryPage` Voice call / Video call / Message `More options`, and `ChatComposer` `PlusCircle`, `Image`, `Sticker`, `GIF`, `Emoji` icons are non-functional visual parity elements.
- **Shared Persistent Shell:** `App.tsx` renders `TopNav` via `ChatsPage`'s `MainLayout` across `chats`, `workspace`, and `support` views so global navigation stays accessible.

---

## 8. Live Verification Proof (Executed Directly at Freeze Time)

All commands below were executed against the exact frozen workspace on `2026-12-01`:

1. **Full Unit & Integration Test Suite (`19 / 19 Passing, 0 Failed`, `1997ms`):**
   - Command: `npx --yes tsx --test src/data/mockChats.test.ts src/core/workspaceStore.test.ts src/trgCore/trgRouting.test.ts src/runner/entryRouting.test.ts src/globalAsset/globalAsset.test.ts server.test.ts`
   - Results: `server.test.ts` (`4/4`) · `workspaceStore.test.ts` (`5/5`) · `mockChats.test.ts` (`4/4`) · `globalAsset.test.ts` (`2/2`) · `entryRouting.test.ts` (`2/2`) · `trgRouting.test.ts` (`2/2`).
2. **TypeScript Static Check (`npm run lint` -> `tsc --noEmit`):**
   - Result: **Exit code `0`, `0` errors**.
3. **Production Build (`npm run build` -> `vite build`, Vite `v8.4.0`):**
   - Result: **Succeeded in `480ms` (`1704` modules transformed)**:
     - `dist/index.html` (`0.85 kB` / `0.41 kB` gzip)
     - `dist/assets/logo-82WWdaNX.webp` (`43.42 kB`)
     - `dist/assets/index-G88LVwJz.css` (`23.98 kB` / `5.64 kB` gzip)
     - `dist/assets/index-CdckEvqS.js` (`524.35 kB` / `151.06 kB` gzip)
     - `dist/src/globalAsset/entryPages/ChatsPage/photos/logo.webp` (`43,424` bytes)
4. **Live `NODE_ENV=production` Express Server Probe (`startServer(0)` on ephemeral port):**
   - `GET /api/health` -> `200` `{"ok":true,"service":"messenger-clone-api",...}`
   - `GET /api/chats` -> `200` (`9` conversations JSON)
   - `GET /api/workspace/tasks` -> `200` (`3` tasks JSON)
   - `GET /api/missing` -> `404` `{"error":"API route not found","code":"NOT_FOUND"}`
   - `GET /` -> `200` (`<!doctype html> ...`)
   - `GET /src/globalAsset/entryPages/ChatsPage/photos/logo.webp` -> `200` (`43,424 bytes`)
5. **Structural & Governance Integrity Checks:**
   - Cross-page component imports in `src/components/`: **`0` violations**.
   - `README.md` + `MANIFEST.md` coverage across `notes/`, `project/`, `docs/`: **`12 / 12` directories `OK`**.

---

## 9. Safe Continuation Playbook (Next Update / Bugfix Protocol)

Follow these exact 4 steps whenever continuing work from this freeze:

1. **Lock Scope First (`/AGENTS.md` Rule 1A):** Before editing any source file, record the exact **Scope Lock** (allowed files + out-of-scope untouched files) in `/notes/003-PHASE-COMPLETION-LOG.md`.
2. **Respect Section 6 Invariants:** Preserve component page isolation, no Settings modal, `tsx --test` import safety, null-safe active chat checks, and Ahmed baseline parity unless explicitly instructed otherwise.
3. **Pass the Full Verification Gate After Edits:**
   - `npx --yes tsx --test src/data/mockChats.test.ts src/core/workspaceStore.test.ts src/trgCore/trgRouting.test.ts src/runner/entryRouting.test.ts src/globalAsset/globalAsset.test.ts server.test.ts` (plus any newly added `*.test.ts`)
   - `npm run lint` (`tsc --noEmit`)
   - `npm run build` (`vite build`)
   - Live browser verification (`playwright-cli`) for any UI/layout/interaction change
4. **Synchronize Governance Docs Before Stopping:** Update `/notes/003-PHASE-COMPLETION-LOG.md`, `/notes/004-ERROR-HANDLING.md`, `/notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`, affected `/project/*` docs + `/project/changelog/phase-and-update-logs.md`, and `/docs/*` if user-facing behavior changes. Do not overwrite existing `notes/BASELINE/00_*`, `01_*`, or `02_*` snapshots.
