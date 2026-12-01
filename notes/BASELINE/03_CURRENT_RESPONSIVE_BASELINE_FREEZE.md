# 03 — Current Verified Forensic Baseline Freeze (Authoritative Continuation Snapshot)

**Freeze Timestamp:** `2026-12-01T07:59:00-08:00`  
**Baseline Role:** **Active Authoritative Continuation Baseline** (supersedes [`02_VERIFIED_FORENSIC_BASELINE_FREEZE.md`](./02_VERIFIED_FORENSIC_BASELINE_FREEZE.md), [`01_CURRENT_BASELINE_FREEZE.md`](./01_CURRENT_BASELINE_FREEZE.md), and historical HTML-import snapshot [`00_BASELINE_FREEZE.md`](./00_BASELINE_FREEZE.md))  
**Project Name:** `Messenger Clone` (`/metadata.json`, `/index.html`)  
**Runtime Stack:** React `19.3.1` · TypeScript `7.0.2` · Vite `8.4.0` · Tailwind CSS `4.3.5` · Express `4.22.3` · Node `v22.23.5` · npm `10.9.9`  
**Repository VCS Status:** No `.git` repository initialized (`HAS_GIT: false`); all governance, audit, and baseline records live in `/notes/`, `/project/`, and `/docs/`.  
**Verified Health Gate:** **`19 / 19` tests passing (`1405.59ms`) · `tsc --noEmit` `0` errors · `vite build` passing (`478ms`) · `NODE_ENV=production` HTTP probe `6 / 6` routes verified · Playwright visual/geometry verified (`768px`, `900px`, `1024px`, `1440px`, `390px`) · `12 / 12` doc directories have `README.md` + `MANIFEST.md` · `0` cross-page component import violations**

> **Zero-Guesswork Contract (Developer & AI Agent Entry Point):**  
> Every file count, `wc -l` line count, byte size, responsive width contract, symbol name, API route, bundle size, test result, and technical gap in this document was measured directly from disk and live command execution at freeze time—with **zero application source files modified** during this audit. Start every future feature, bugfix, or refactor from this document without re-scanning the repository blindly.

---

## 1. Delta Since Previous Baseline (`02_VERIFIED_FORENSIC_BASELINE_FREEZE.md`)

Two verified, scope-locked UI updates were completed on `ChatsPage` between `02_*` (`2026-12-01T07:22`) and this freeze (`2026-12-01T07:59`):

| Update | Scope-Locked Files Modified | Verified Functional Delta |
| :--- | :--- | :--- |
| **1. `ChatsPage` Responsive Compact Desktop Layout** | `src/components/entryPages/ChatsPage/{layout/TopNav.tsx, sections/{ChatSidebar,ChatListItem,ChatArea,ChatComposer,ChatInfoPanel}.tsx, ui/{Avatar,IconButton,SearchInput,PillTab,Accordion,Card}.tsx}` (`12` files) | Changed `ChatInfoPanel` from `hidden lg:flex` to `hidden md:flex` so **all 3 columns remain visible on compact desktop/split-screen viewports (`>= 768px`)**, with smooth progressive scaling (`md` -> `lg` -> `xl` -> `2xl`) across panel widths, search inputs, filter chips (`All`, `Unread`, `Groups`, `Communities`), avatars, icons, call/message bubbles, and composer. |
| **2. `TopNav` Navigation Icons Responsive Alignment & Spacing Fix** | `src/components/entryPages/ChatsPage/layout/TopNav.tsx` (`1` file only) | Synced `TopNav` left (`md:w-[232px]`–`2xl:w-[360px]`) and right (`md:w-[204px]`–`2xl:w-[340px]`) column widths pixel-for-pixel to `ChatSidebar` and `ChatInfoPanel`; distributed the 5 center navigation tabs evenly (`flex-1 min-w-0 max-w-[128px] h-full` inside `max-w-[660px] w-full`); anchored the `3px` active blue indicator flush to the navbar bottom (`bottom-0`). |
| **3. Workspace Reference Uploads & Bundle Delta** | `/public/assets/aistudio/Screenshot_{1_7793756a,2_aa5e092f,4_82391e17}.png` (`+3` user screenshot uploads) | CSS bundle updated `23.98 kB` -> `30.20 kB` (`6.42 kB` gzip) and JS bundle `524.35 kB` -> `527.03 kB` (`151.67 kB` gzip). All core state, routing, data, server, `InstagramEntryPage`, `WorkspacePage`, and `SupportPage` files remained **100% untouched**. |

---

## 2. Verified Runtime Stack, Scripts & Build Configuration

### A. Package Scripts (`/package.json`, `37` `wc -l`, `919 B`)
| Script | Command | Verified Purpose |
| :--- | :--- | :--- |
| `dev` | `tsx server.ts` | Boots Express `/api/*` + Vite dev middleware (`middlewareMode: true`, `appType: 'spa'`) on `0.0.0.0:3000` (or `process.env.PORT`). |
| `start` | `NODE_ENV=production tsx server.ts` | Serves Express `/api/*` + static production bundle from `/dist/` with SPA `*` fallback to `dist/index.html`. |
| `build` | `vite build` | Bundles frontend into `/dist/` and runs custom `copy-unbundled-src-assets` `closeBundle` hook (`src/assets` & `src/globalAsset`). |
| `preview` | `vite preview` | Previews static `/dist/` build via Vite (without Express `/api/*` routes). |
| `clean` | `rm -rf dist server.js` | Removes generated production artifacts. |
| `lint` | `tsc --noEmit` | TypeScript strict static check across project (`exclude: ["dist"]`). |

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
| `@google/genai` | `^2.4.0` | `2.32.0` | **No** (`0` imports in `src/`, `server.ts`, or `vite.config.ts`) |
| `motion` | `^12.23.24` | `12.43.0` | **No** (`0` imports in `src/`, `server.ts`, or `vite.config.ts`) |

**Dev Dependencies (`devDependencies`):**
- `typescript`: `^7.0.2` (`7.0.2`), `tsx`: `^4.21.0` (`4.23.15`), `tailwindcss`: `^4.3.3` (`4.3.5`), `autoprefixer`: `^10.4.21` (`10.7.1`), `esbuild`: `^0.25.0` (`0.25.12`), `@types/node`: `^22.14.0` (`22.20.7`), `@types/react`: `^19.3.0` (`19.3.3`), `@types/react-dom`: `^19.3.0` (`19.3.0`), `@types/express`: `^4.17.21` (`4.17.25`).

### C. Build & Entry Configuration Contracts
- **`/vite.config.ts` (`49` `wc -l`, `1,609 B`):** React plugin, `@tailwindcss/vite`, `@` -> `.` alias, `DISABLE_HMR === 'true'` disables HMR and file watching, and `copy-unbundled-src-assets` copies `src/assets` and `src/globalAsset` into `dist/src/...` on `closeBundle`.
- **`/tsconfig.json` (`28` `wc -l`, `561 B`):** `target: "ES2022"`, `module: "ESNext"`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, `allowImportingTsExtensions: true`, `noEmit: true`, `exclude: ["dist"]`.
- **`/index.html` (`23` `wc -l`, `788 B`):** `<title>Messenger Clone</title>`, `<link rel="icon" type="image/webp" href="/src/globalAsset/entryPages/ChatsPage/photos/logo.webp" />`, OpenGraph + Twitter meta tags, `<div id="root"></div>`, `<script type="module" src="/src/main.tsx"></script>`.
- **`/metadata.json` (`6` `wc -l`, `201 B`):** `name: "Messenger Clone"`, `majorCapabilities: ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]`.
- **Environment Files:** `ENV_FILES: []` — neither `.env` nor `.env.example` exists on disk.

---

## 3. Complete File Inventory (Verified on Disk — Exact `wc -l` & Byte Counts)

**Total Project Files on Disk (excluding `node_modules/`, `dist/`, `.playwright-cli/`, `.aistudio/`):** `154` pre-freeze (`1,228,013` bytes) / `155` including this freeze file:
- Root files: `12` · `src/` code/test/css files: `58` · `src/` `.gitkeep` placeholders: `18` · `src/` binary media: `1` · `public/` files: `5` · `notes/` files: `13` (pre-freeze) / `14` (post-freeze) · `project/` files: `15` · `docs/` files: `32`.

### A. Root & Public Files (`17` files)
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
| `/.gitignore` | `8` | `73` | Ignore patterns for local tooling. |
| `/AGENTS.md` | `42` | `3,612` | Mandatory repository rules (`notes/`, `project/`, `docs/`, modular boundaries, verification gate). |
| `/README.md` | `95` | `5,246` | Open-source project overview, quick start, architecture summary, API list. |
| `/LICENSE` | `21` | `1,089` | MIT License. |
| `/public/assets/aistudio/msg_9769a4b7.html` | `340` | `18,313` | Immutable original HTML/CDN baseline reference. |
| `/public/assets/aistudio/2023_Facebook_icon.svg_91faf55b.webp` | binary | `43,424` | Original uploaded Facebook icon (copied into `src/globalAsset/entryPages/ChatsPage/photos/logo.webp`). |
| `/public/assets/aistudio/Screenshot_1_7793756a.png` | binary | `191,022` | User-uploaded TopNav compact desktop reference screenshot (issue). |
| `/public/assets/aistudio/Screenshot_2_aa5e092f.png` | binary | `291,677` | User-uploaded TopNav wide desktop reference screenshot (expected). |
| `/public/assets/aistudio/Screenshot_4_82391e17.png` | binary | `203,982` | User-uploaded ChatsPage responsive desktop reference screenshot. |

### B. Core Application, State, Data, Runner, Target & Asset Registry (`24` code/test/css + `1` media + `12` `.gitkeep`)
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
Verified programmatically across `src/`: **Zero (`0`) cross-page component imports exist.**

| Scope / Directory | Files (`wc -l`, bytes) | Verified Responsibility |
| :--- | :--- | :--- |
| `src/components/shared/` | `ErrorBoundary.tsx` (`59`, `1,685 B`), `index.ts` (`1`, `74 B`) | Root React class `ErrorBoundary` with `"Reload view"` recovery button. |
| `src/components/entryPages/ChatsPage/layout/` | `MainLayout.tsx` (`15`, `392 B`), `TopNav.tsx` (`130`, `4,950 B`), `index.ts` (`2`, `118 B`) | Full-viewport shell (`h-screen flex-col`) + 3-column-aligned Facebook TopNav (`logo.webp` static import, `Search Facebook`, 5 evenly distributed `flex-1` nav tabs with flush `bottom-0` active bar, Grid Workspace toggle, Notifications bell `13`, Account profile popup trigger). |
| `src/components/entryPages/ChatsPage/sections/` | `ChatArea.tsx` (`277`, `9,880 B`), `ChatInfoPanel.tsx` (`185`, `6,708 B`), `ChatComposer.tsx` (`117`, `3,714 B`), `ChatSidebar.tsx` (`107`, `3,553 B`), `ChatListItem.tsx` (`52`, `1,608 B`), `index.ts` (`5`, `343 B`) | Responsive 3-column Messenger panes (`md`–`2xl` compact scaling, right panel visible `hidden md:flex`): sidebar (`All`/`Unread`/`Groups`/`Communities` + empty filter reset), center thread (in-chat search, dismissible `errorBanner`, call/text bubbles, auto-scroll on append, composer send/like), right info panel (`Profile`, `Mute`, `Search`, 4 accordions, `"Open Support Center"`). |
| `src/components/entryPages/ChatsPage/ui/` | `Avatar.tsx` (`68`, `1,976 B`), `IconButton.tsx` (`49`, `1,443 B`), `Accordion.tsx` (`37`, `1,068 B`), `PillTab.tsx` (`29`, `704 B`), `SearchInput.tsx` (`26`, `837 B`), `Card.tsx` (`23`, `677 B`), `index.ts` (`6`, `450 B`), `ChatsPage/index.ts` (`3`, `76 B`) | Messenger-isolated responsive UI primitives. |
| `src/components/entryPages/InstagramEntryPage/` | `ui/{Avatar.tsx (68), IconButton.tsx (49), SearchInput.tsx (26), index.ts (8)}`, `index.ts` (`1`), `layout/.gitkeep`, `sections/.gitkeep` | Isolated neutral-palette Instagram Direct UI primitives. |
| `src/components/entryPages/WorkspacePage/` | `ui/{Card.tsx (22), PillTab.tsx (29), index.ts (2)}`, `index.ts` (`1`), `layout/.gitkeep`, `sections/.gitkeep` | Isolated `Card` and `PillTab` controls for `WorkspacePage`. |
| `src/components/trgpages/SupportPage/` | `ui/{Card.tsx (22), PillTab.tsx (29), index.ts (2)}`, `index.ts` (`1`), `layout/.gitkeep`, `sections/.gitkeep` | Isolated `Card` and `PillTab` controls for `SupportPage`. |
| Namespace barrels | `src/components/entryPages/index.ts` (`3`), `src/components/trgpages/index.ts` (`1`) | Exports `ChatsPageComponents`, `InstagramEntryPageComponents`, `WorkspacePageComponents`, `SupportPageComponents`. |

### D. Documentation & Governance Trees (`60` pre-freeze / `61` post-freeze markdown files)
Verified every single directory (`12 / 12`) contains both `README.md` and `MANIFEST.md`:
- `notes/` (`13` -> `14` files): `README.md`, `MANIFEST.md`, `001-FORENSIC-AUDIT-REPORT.md`, `002-PHASE-ROADMAP.md`, `003-PHASE-COMPLETION-LOG.md`, `004-ERROR-HANDLING.md`, `005-ACTUAL-IMPLEMENTATION-STATUS.md`, `006-ARCHITECTURE-AND-UI-SPEC.md`, `BASELINE/{README.md, MANIFEST.md, 00_BASELINE_FREEZE.md, 01_CURRENT_BASELINE_FREEZE.md, 02_VERIFIED_FORENSIC_BASELINE_FREEZE.md, 03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md}`.
- `project/` (`15` files): `README.md`, `MANIFEST.md`, `architecture/` (`5`), `changelog/` (`3`), `modules/` (`5`).
- `docs/` (`32` files): `README.md`, `MANIFEST.md`, `index.md`, `getting-started/` (`7`), `guides/` (`6`), `help/` (`6`), `settings/` (`4`), `workflows/` (`5`).

---

## 4. Verified Responsive 3-Column Desktop Contract (`ChatsPage`)

All 3 desktop columns (`ChatSidebar`, `ChatArea`, `ChatInfoPanel`) and the 3 corresponding `TopNav` regions share one exact width contract across standard Tailwind v4 breakpoints (`md`, `lg`, `xl`, `2xl`)—never mix arbitrary `min-[...]` overrides with `xl:` (Tailwind v4 sorts arbitrary `min-[]` earlier in CSS output):

| Breakpoint | Left (`TopNav` Left & `ChatSidebar`) | Center (`TopNav` Tabs Track & `ChatArea`) | Right (`TopNav` Right & `ChatInfoPanel`) | Verified Playwright Geometry (`overflowX: 0`) |
| :--- | :--- | :--- | :--- | :--- |
| Mobile (`< 768px`) | Full-width list (`100%`) or hidden in thread mode | Full-width thread or hidden in list mode | `hidden` (`md:flex`) | `390x844`: `overflowX: 0`, 5 tabs cleanly spaced, flush bottom bar |
| `md` (`768px`–`1023px`) | `md:w-[232px]` | `flex-1 min-w-0` (`max-w-[660px]` inner tabs, `flex-1 max-w-[128px]`) | `hidden md:flex md:w-[204px]` | `768px` (`232/332/204`), `900px` (`232/464/204`, `mainLeft===tabsLeft===232`, `mainRight===tabsRight===696`, `tabW: 86`, `navBottom===tabBottom===48`) |
| `lg` (`1024px`–`1279px`) | `lg:w-[276px]` | `flex-1 min-w-0` | `lg:w-[244px]` | `1024px` (`276/504/244`, `mainLeft===tabsLeft===276`, `mainRight===tabsRight===780`, `tabW: 94`, `navBottom===tabBottom===48`) |
| `xl` (`1280px`–`1535px`) | `xl:w-[340px]` | `flex-1 min-w-0` | `xl:w-[310px]` | `1440px` (`340/790/310`, `mainLeft===tabsLeft===340`, `mainRight===tabsRight===1130`, `tabW: 128`, `navBottom===tabBottom===56`) |
| `2xl` (`>= 1536px`) | `2xl:w-[360px]` | `flex-1 min-w-0` | `2xl:w-[340px]` | Standard full-width Messenger desktop proportions |

---

## 5. State Machine, Routing & Express Backend API Contracts

### A. State Machine (`src/core/workspaceStore.ts`)
- **Initial State (`createInitialWorkspaceState()`):** `activeView: 'chats'`, `activeTopTab: 'home'`, `activeChatId: 4` (`Ahmed Mahmoud HAmmad`, `6` missed audio calls), `activeEntryPageId: 'facebook-messenger'`, `activeTrgPageId: 'support-help'`, `chats: CHAT_LIST` (`9`), `tasks: INITIAL_WORKSPACE_TASKS` (`3`), `entryPopup: { isOpen: false, sourceTrigger: null, targetPageId: 'support-help' }`.
- **Complete `WorkspaceAction` Union (`27` Verified Actions):** `SET_VIEW`, `SET_TOP_TAB`, `SET_ENTRY_PAGE`, `SET_TRG_PAGE`, `OPEN_ENTRY_POPUP`, `CLOSE_ENTRY_POPUP`, `CONTINUE_FROM_POPUP`, `SELECT_CHAT`, `SET_MOBILE_THREAD`, `SET_SEARCH_QUERY`, `SET_FILTER`, `RESET_FILTERS`, `SET_MESSAGE_DRAFT`, `SET_CHATS`, `UPDATE_CHAT`, `SET_THREADS`, `APPEND_THREAD_ITEM`, `TOGGLE_MUTE_CHAT`, `TOGGLE_ACCORDION`, `TOGGLE_IN_CHAT_SEARCH`, `SET_IN_CHAT_SEARCH_QUERY`, `SET_ERROR_BANNER`, `SET_TASKS`, `UPDATE_TASK`, `ADD_TASK`, `CYCLE_TASK_STATUS`, `HANDLE_ESCAPE`.
- **`Escape` Precedence (`HANDLE_ESCAPE`):** Close `entryPopup` -> close in-chat search & clear query -> clear global `searchQuery` -> return `activeView` to `'chats'`.
- **Popup Trigger -> Target Map (`src/trgCore/trgRouting.ts`):** `'privacy-support'` -> `'support-privacy'`, `'account-help'` -> `'support-account'`, `'instagram-support'` / `'manual'` / unknown -> `'support-help'`.

### B. Express Backend API (`/server.ts` — In-Memory Process Storage, `express.json({ limit: '100kb' })`)
| Method & Endpoint | Validation Rules | Success Response | Error Codes |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | None | `200` `{ ok: true, service: "messenger-clone-api", timestamp }` | — |
| `GET /api/chats` | None | `200` `{ chats, threadsByChatId }` | — |
| `GET /api/chats/:id/messages` | Positive safe int `:id` | `200` `{ chatId, items }` | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` |
| `POST /api/chats/:id/messages` | Positive `:id`, `text.trim()` `1..2000` | `201` `{ item, chat }` | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND`, `400 INVALID_MESSAGE` |
| `PATCH /api/chats/:id/read` | Positive `:id` | `200` `{ chat }` | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` |
| `PATCH /api/chats/:id/mute` | Positive `:id` | `200` `{ chat }` | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` |
| `GET /api/workspace/tasks` | None | `200` `{ tasks }` | — |
| `POST /api/workspace/tasks` | `title.trim()` `1..200`, opt int `linkedChatId` | `201` `{ task }` | `400 INVALID_TASK_TITLE`, `400 INVALID_LINKED_CHAT_ID` |
| `PATCH /api/workspace/tasks/:id` | Positive `:id` | `200` `{ task }` (`pending -> in_progress -> done -> pending`) | `400 INVALID_TASK_ID`, `404 TASK_NOT_FOUND` |
| `USE /api` fallback & global `err` | Unknown `/api/*` or malformed JSON | — | `404 NOT_FOUND`, `400 INVALID_JSON`, `500 INTERNAL_ERROR` |

---

## 6. Non-Negotiable Architecture Invariants (Must Preserve Unless Explicitly Changed)

1. **Strict Component Page Isolation:** Never import components across pages (`ChatsPage` <-> `InstagramEntryPage` <-> `WorkspacePage` <-> `SupportPage`). Only `src/components/shared/` holds root-shared primitives (`ErrorBoundary`).
2. **Synchronized 3-Column Width Contract:** Keep `TopNav` left/right widths (`md`–`2xl`) synchronized with `ChatSidebar` and `ChatInfoPanel` whenever desktop widths are adjusted.
3. **No Settings Modal Dialog (`/AGENTS.md` Rule 2.1):** Operational controls (Tasks, Entry Provider switcher, Target Page selector) live inside `src/entryPages/WorkspacePage.tsx` and `src/core/`.
4. **Node `tsx --test` Compatibility (No Static Binary Asset Imports in Test Graph):** Keep static `.webp` imports confined to `TopNav.tsx` (imported only by `App.tsx`); keep `ChatsPage.tsx` and `src/globalAsset/index.ts` string-URL based.
5. **No Circular Barrel Imports:** `src/runner/entryRouting.tsx` imports `../entryPages/ChatsPage` and `../entryPages/InstagramEntryPage` directly (never `../entryPages`).
6. **Null-Safe Active Chat Handling:** `getActiveChat` returns `ChatItem | null`; all thread/info components must guard `!activeChat`.
7. **Ahmed Baseline Parity:** Seeded chat `id: 4` (`Ahmed Mahmoud HAmmad`, `isActive: true`) retains all `6` `Missed audio call` entries and defaults active on startup.
8. **Documentation Directory Contract (`/AGENTS.md` Rule 1D):** Every folder and subfolder in `notes/`, `project/`, and `docs/` must contain both `README.md` and `MANIFEST.md`.

---

## 7. Forensic Audit Findings — Verified Gaps, Build Hygiene & Intentional Boundaries

### A. Verified Code-Level Gaps & Technical Debt (Candidate Future Fixes)
1. **No URL / Deep-Link Persistence (`src/App.tsx`, `src/core/workspaceStore.ts`):** Views (`chats`, `workspace`, `support`), active entry provider, active target page, and active chat live strictly in React `useReducer` memory. Reloading resets navigation back to Messenger `chats` view (`Ahmed`, `id: 4`).
2. **`SupportPage` `details` Textarea Dropped on Submit (`src/trgpages/SupportPage.tsx:48-65`):** User input in `"Support request details"` is cleared on submit without being passed to `onSubmitTicket(ticketTitle, activeChat?.id)` or persisted to `/api/workspace/tasks`.
3. **`InstagramEntryPage` Parity Gaps (`src/runner/entryRouting.tsx`, `src/entryPages/InstagramEntryPage.tsx`, `src/App.tsx`):**
   - `errorBanner` and `onDismissError` are not passed to `InstagramEntryPage`, so API send failures are invisible in Instagram mode.
   - The quick-react `<Heart />` button (`aria-label="Send heart"`) invokes `onSendLike`, sending `'👍'` instead of `'❤️'`.
   - Switching to `InstagramEntryPage` while a `ChatsPage` filter (`Unread`/`Groups`/`Communities`) is active silently keeps that filter applied without visible filter chips in Instagram mode.
4. **`WorkspacePage` Missing Empty Filter State & Silent API Fallback (`src/entryPages/WorkspacePage.tsx`, `src/App.tsx`):**
   - Selecting a status tab with `0` matching tasks (e.g., `In Progress` initially) renders an empty container with no empty-state message.
   - `handleAddTask` silently falls back to local `ADD_TASK` if `POST /api/workspace/tasks` fails, without showing an error banner/toast.
5. **`dist/` Build Output Hygiene & Warnings (`vite.config.ts:20-32`, `dist/` = `24` files):**
   - `copy-unbundled-src-assets` copies `dist/src/globalAsset/index.ts`, `dist/src/globalAsset/globalAsset.test.ts`, and `12` `.gitkeep` files into `dist/`.
   - `public/assets/aistudio/` contains 3 user reference screenshots (`Screenshot_1/2/4`, `686,681 B` total) plus `msg_9769a4b7.html` and the source logo, all copied into `dist/assets/aistudio/` on build (`logo.webp` is emitted 3 times across `dist/`).
   - `vite.config.ts:22` uses `__dirname`, emitting Vite 8's `configLoader: 'native'` deprecation warning (`Use import.meta.dirname instead`).
   - Main JS chunk `dist/assets/index-BzD5FSGW.js` is `527.03 kB` (`151.67 kB` gzip), above Vite's `500 kB` chunk warning threshold.
6. **Unused Dependencies & Missing `.env.example` (`package.json`):**
   - `@google/genai` (`2.32.0`) and `motion` (`12.43.0`) remain in `dependencies` with `0` codebase imports.
   - `/.env.example` does not exist on disk even though `server.ts` imports `dotenv/config`.
7. **Theme / Toast / PWA Baseline State:**
   - Currently light theme only (`#f0f2f5` / `#ffffff`), default Tailwind sans font stack (no dark theme or custom font tokens), no toast notification system, and no PWA manifest/service worker.

### B. Intentional Baseline Boundaries (Not Bugs)
- **Process-Memory API Storage:** Restarting `tsx server.ts` resets in-memory chats/messages/tasks to initial seeds by design.
- **Static Presentational Toolbar Controls:** `TopNav` Notifications bell (`13`), `ChatSidebar` New message (`Edit`), `ChatArea`/`InstagramEntryPage` Voice call / Video call / Message `More options`, and `ChatComposer` `PlusCircle`, `Image`, `Sticker`, `GIF`, `Emoji` icons are non-functional visual parity elements.
- **Shared Persistent Shell:** `App.tsx` renders `TopNav` via `ChatsPage`'s `MainLayout` across `chats`, `workspace`, and `support` views.

---

## 8. Live Verification Proof (Executed Directly at Freeze Time)

All checks below ran live against the exact frozen workspace on `2026-12-01` (with zero source modifications):

1. **Full Unit & Integration Test Suite (`19 / 19 Passing, 0 Failed`, `1405.59ms`):**
   - Command: `npx --yes tsx --test src/data/mockChats.test.ts src/core/workspaceStore.test.ts src/trgCore/trgRouting.test.ts src/runner/entryRouting.test.ts src/globalAsset/globalAsset.test.ts server.test.ts`
   - Breakdown: `server.test.ts` (`4/4`) · `workspaceStore.test.ts` (`5/5`) · `mockChats.test.ts` (`4/4`) · `globalAsset.test.ts` (`2/2`) · `entryRouting.test.ts` (`2/2`) · `trgRouting.test.ts` (`2/2`).
2. **TypeScript Static Check (`npm run lint` -> `tsc --noEmit`):**
   - Result: **Exit code `0`, `0` errors**.
3. **Production Build (`npm run build` -> `vite build`, Vite `v8.4.0`):**
   - Result: **Succeeded in `478ms` (`1704` modules transformed, `24` files in `dist/`)**:
     - `dist/index.html` (`0.85 kB` / `0.41 kB` gzip)
     - `dist/assets/logo-82WWdaNX.webp` (`43.42 kB`)
     - `dist/assets/index-Cp-hho5n.css` (`30.20 kB` / `6.42 kB` gzip)
     - `dist/assets/index-BzD5FSGW.js` (`527.03 kB` / `151.67 kB` gzip)
     - `dist/src/globalAsset/entryPages/ChatsPage/photos/logo.webp` (`43,424` bytes)
4. **Live `NODE_ENV=production` Express Server Probe (`startServer(0)` on ephemeral port):**
   - `GET /api/health` -> `200` (`application/json`, `82 B`)
   - `GET /api/chats` -> `200` (`application/json`, `2,826 B`)
   - `GET /api/workspace/tasks` -> `200` (`application/json`, `372 B`)
   - `GET /api/missing-route` -> `404` (`application/json`, `50 B`)
   - `GET /` -> `200` (`text/html`, `858 B`)
   - `GET /src/globalAsset/entryPages/ChatsPage/photos/logo.webp` -> `200` (`image/webp`, `43,424 B`)
5. **Structural, Governance & Responsive Browser Integrity:**
   - Cross-page component imports in `src/components/`: **`0` violations**.
   - `README.md` + `MANIFEST.md` coverage across `notes/`, `project/`, `docs/`: **`12 / 12` directories `OK`**.
   - Live Playwright responsive geometry & visual verification (`768x760`, `900x760`, `1024x760`, `1440x900`, `390x844`): all 3 desktop columns visible (`>= 768px`), TopNav tabs aligned pixel-for-pixel above `ChatArea` with flush bottom active bar, `overflowX: 0`, and `0` console errors.

---

## 9. Safe Continuation Playbook (Next Update / Bugfix Protocol)

Follow these exact 4 steps whenever continuing work from this freeze:

1. **Lock Scope First (`/AGENTS.md` Rule 1A):** Before modifying any source file, write the exact **Scope Lock** (allowed files + untouched out-of-scope files) in `/notes/003-PHASE-COMPLETION-LOG.md`.
2. **Respect Section 4 & Section 6 Contracts:** Preserve the 3-column desktop width alignment contract (`TopNav` <-> `ChatSidebar` <-> `ChatInfoPanel`), page-isolated component boundaries, no Settings modal, `tsx --test` import safety, null-safe active chat checks, and Ahmed baseline parity unless explicitly instructed otherwise.
3. **Pass the Full Verification Gate After Edits:**
   - `npx --yes tsx --test src/data/mockChats.test.ts src/core/workspaceStore.test.ts src/trgCore/trgRouting.test.ts src/runner/entryRouting.test.ts src/globalAsset/globalAsset.test.ts server.test.ts` (plus any new `*.test.ts`)
   - `npm run lint` (`tsc --noEmit`)
   - `npm run build` (`vite build`)
   - Live browser verification (`playwright-cli`) for any UI, layout, or interaction change
4. **Synchronize Governance Docs Before Stopping:** Update `/notes/003-PHASE-COMPLETION-LOG.md`, `/notes/004-ERROR-HANDLING.md`, `/notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`, affected `/project/*` docs + `/project/changelog/phase-and-update-logs.md`, and `/docs/*` if user-facing behavior changes. Never overwrite immutable `notes/BASELINE/00_*`, `01_*`, `02_*`, or `03_*` snapshots.
