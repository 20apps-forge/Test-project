# 04 — Full Verified Forensic Baseline Freeze (Active Authoritative Continuation Snapshot)

**Freeze Timestamp:** `2026-12-01T11:50:00-08:00`  
**Baseline Role:** **Active Authoritative Continuation Baseline** (supersedes [`03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md`](./03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md), [`02_VERIFIED_FORENSIC_BASELINE_FREEZE.md`](./02_VERIFIED_FORENSIC_BASELINE_FREEZE.md), [`01_CURRENT_BASELINE_FREEZE.md`](./01_CURRENT_BASELINE_FREEZE.md), and historical HTML-import snapshot [`00_BASELINE_FREEZE.md`](./00_BASELINE_FREEZE.md))  
**Project Name:** `Messenger Clone` (`/metadata.json`, `/index.html`)  
**Runtime Stack:** React `19.3.1` · TypeScript `7.0.2` · Vite `8.4.0` · Tailwind CSS `4.3.5` · Express `4.22.3` · Node `v22.23.5` · npm `10.9.9`  
**Repository VCS Status:** No `.git` repository initialized (`hasGit: false`); all governance, audit, and baseline records live in `/notes/`, `/project/`, and `/docs/`.  
**Verified Health Gate (Zero Source Edits During Audit):**  
**`38 / 38` tests passing across `10` test files (`3,042ms`) · `tsc --noEmit` `0` errors · `vite build` passing (`586ms`, `1714` modules, `44` files in `dist/`) · `NODE_ENV=production` Express HTTP probe `8 / 8` routes verified · `14 / 14` doc directories have `README.md` + `MANIFEST.md` · `0` cross-page component import violations**

> **Zero-Guesswork Contract (Developer & AI Agent Starting Point):**  
> Every file count, `wc -l` line count, byte size, Page ID, `App.Config.ts` default, API route, state action, responsive breakpoint contract, bundle size, test count, and open technical gap in this document was verified directly against live files and command execution at freeze time. Start every next feature, bugfix, or refactor from this freeze without guessing or blindly rescanning the repository.

---

## 1. Verified Delta Since Previous Baseline (`03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md`)

All work shipped between `03_*` (`2026-12-01T07:59`) and this authoritative freeze (`2026-12-01T11:50`):

| # | Completed Feature / Fix | Key Files Added / Modified | Verified Live Behavior |
| :-: | :--- | :--- | :--- |
| **1** | **Hybrid USA Girls Profile Engine & Auto-Randomize on Reload** | `/src/data/profileGenerator.ts`, `/src/data/profileGenerator.test.ts`, `/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-{01..12}.jpg`, `/server.ts`, `/src/core/{apiClient,workspaceStore}.ts`, `/src/entryPages/WorkspacePage.tsx`, `/src/App.tsx` | Instant USA Girls profile generation (`10,000` unique name combinations + `12` local `globalAsset` JPEGs) on every reload (`defaultMode: 'auto'`, `defaultScope: 'all'`, `randomizeOnReload: true`), backed by `POST /api/chats/profiles` (`randomuser.me` + `3000ms` timeout + automatic `builtin-fallback`) and 3-stage `<Avatar>` cascade (live portrait -> local fallback -> 2-letter initials). |
| **2** | **Database-Ready `src/App.Config.ts` + `/api/config` + `TrgPageRenderer`** | `/src/App.Config.ts`, `/src/App.Config.test.ts`, `/src/trgCore/TrgPageRenderer.tsx`, `/server.ts`, `/src/core/apiClient.ts`, `/src/App.tsx` | Single 100% JSON-serializable global config (`schemaVersion: 1`) owning all unique Entry/Target Page IDs, routing defaults, URL query overrides (`?entry=...&trg=...&view=...`), popup settings, and profile defaults, hydrated/patched via `GET /api/config` & `PATCH /api/config`. |
| **3** | **Per-Entry-Page `entryPopup.tsx` + Timed `ChatsEntryPopup`** | `/src/components/entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}/entryPopup.tsx`, `/src/entryPages/ChatsPage.tsx`, `/src/App.Config.ts` | Dedicated `entryPopup.tsx` inside each entry page's component folder. `ChatsEntryPopup` auto-opens over `ChatsPage` after `POPUP_CONFIG.autoShowDelayMs` (`2500ms`), styled as a clean compact `max-w-[396px]` card (`#1877f2` `facebook.` header, sans-serif copy, `Accept`/`Ignore`/`×`). Outside backdrop click does **not** close the popup; explicit `Accept` routes to `activeTrgPageId` (`windows-light`), while `Ignore`/`×`/`Escape` dismisses cleanly. |
| **4** | **Per-Target-Page `trgPopup.tsx` (`SupportPage` & `windowsLight`)** | `/src/components/trgpages/SupportPage/{trgPopup.tsx,trgPopup.test.ts}`, `/src/components/trgpages/windowsLight/trgPopup.tsx` | Dedicated multi-popup `trgPopup.tsx` per target page: `SUPPORT_TRG_POPUPS` (`support-notice`, `ticket-confirm`) on `SupportPage` and `WINDOWS_LIGHT_TRG_POPUPS` (`top-banner-popup`, `main-dialog-popup`) on `windowsLight`. |
| **5** | **`src/trgpages/windowsLight.tsx` Mockup Target Page (`DemoDesk`)** | `/src/trgpages/windowsLight.tsx`, `/src/components/trgpages/windowsLight/{backgroundResolver.ts,trgPopup.tsx,sections/NoticeModels.tsx,windowsLight.test.ts}`, `/src/globalAsset/trgpages/windowsLight/{photos,videos,audio}/.gitkeep` | Neutral `DemoDesk` + Lorem Ipsum mockup target page (`WINDOWS_LIGHT_TRG_PAGE_ID = 'windows-light-page'`, route ID `'windows-light'`) with auto-discovered built-in background override (`/src/globalAsset/trgpages/windowsLight/{,photos/}bg.{webp,avif,png,jpg,jpeg,gif,svg}`) + remote fallback URL, fixed full-viewport background layer (`object-cover object-top md:object-fill` — zero desktop edge cropping), 2 compact stacked `trgPopups` (`max-w-[460px]`, `gap-2.5`), and 2 compact `noticeModels` (`FloatingCardNoticeModel` in-flow `<lg` / fixed bottom-right `228px` on `lg+`, slim `42px` `BottomBarNoticeModel`). |
| **6** | **Page-Isolated Navigation Chrome (`TopNav` Scoped Strictly to `ChatsPage`)** | `/src/App.tsx`, `/src/components/entryPages/ChatsPage/layout/MainLayout.tsx` | Facebook `<TopNav />` now renders **only** when `state.activeView === 'chats' && state.activeEntryPageId === ENTRY_PAGE_IDS.chats`. All `trgpages` (`windowsLight`, `SupportPage`), `InstagramEntryPage`, and `WorkspacePage` render full-viewport without Facebook navigation chrome. |
| **7** | **Default Target Routing (`windows-light`) & Timed `autoTrgRouting`** | `/src/App.Config.ts`, `/src/App.tsx`, `/src/App.Config.test.ts`, `/src/trgCore/trgRouting.test.ts`, `/server.test.ts` | Default `ROUTING_CONFIG.activeTrgPageId` and `triggerTargetMap.manual` now target `TRG_ROUTE_IDS.windowsLight` (`'windows-light'`). Added `routing.autoTrgRouting` (`false` default) and `routing.autoTrgRoutingDelayMs` (`5000` default, validated `0..120000`) with one-shot timed routing in `App.tsx` (non-looping when clicking `Back`). |

---

## 2. Verified Runtime Stack, Scripts & Build Configuration

### A. Package Scripts (`/package.json` — `37` lines, `919 B`)
| Script | Command | Verified Behavior |
| :--- | :--- | :--- |
| `dev` | `tsx server.ts` | Boots Express `/api/*` + Vite dev middleware (`middlewareMode: true`, `appType: 'spa'`) on `0.0.0.0:3000` (or `process.env.PORT`). |
| `start` | `NODE_ENV=production tsx server.ts` | Serves Express `/api/*` + static production bundle from `/dist/` with SPA `*` fallback to `dist/index.html`. |
| `build` | `vite build` | Bundles frontend into `/dist/` and runs `copy-unbundled-src-assets` `closeBundle` hook (`src/assets` & `src/globalAsset`). |
| `preview` | `vite preview` | Previews static `/dist/` build via Vite (without Express `/api/*`). |
| `clean` | `rm -rf dist server.js` | Removes generated build artifacts. |
| `lint` | `tsc --noEmit` | Full TypeScript static check (`exclude: ["dist"]`). |

### B. Resolved Dependency Versions (`package.json` vs `node_modules/`)
**Runtime Dependencies (`dependencies`):**
| Package | Spec | Installed Version | Imported in Live Code? |
| :--- | :--- | :--- | :--- |
| `react` | `^19.0.1` | `19.3.1` | Yes (`src/`) |
| `react-dom` | `^19.0.1` | `19.3.1` | Yes (`src/main.tsx`) |
| `express` | `^4.21.2` | `4.22.3` | Yes (`server.ts`) |
| `vite` | `^8.3.0` | `8.4.0` | Yes (`vite.config.ts`, `server.ts` dev mode) |
| `@vitejs/plugin-react` | `^6.1.1` | `6.3.0` | Yes (`vite.config.ts`) |
| `@tailwindcss/vite` | `^4.3.3` | `4.3.5` | Yes (`vite.config.ts`) |
| `lucide-react` | `^0.546.0` | `0.546.0` | Yes (`src/components/`, `src/entryPages/`, `src/trgpages/`, `src/runner/`) |
| `dotenv` | `^17.2.3` | `17.4.2` | Yes (`server.ts` line 1) |
| `@google/genai` | `^2.4.0` | `2.32.0` | **No** (`0` imports) |
| `motion` | `^12.23.24` | `12.43.0` | **No** (`0` imports) |

**Dev Dependencies (`devDependencies`):**
- `typescript`: `7.0.2`, `tsx`: `4.23.15`, `tailwindcss`: `4.3.5`, `autoprefixer`: `10.7.1`, `esbuild`: `0.25.12`, `@types/node`: `22.20.7`, `@types/react`: `19.3.3`, `@types/react-dom`: `19.3.0`, `@types/express`: `4.17.25`.

### C. Core Configuration Files
- **`/vite.config.ts` (`49` lines, `1,609 B`):** React + Tailwind v4 plugins, `@` -> `.` alias, `DISABLE_HMR === 'true'` disables HMR/watching, `copy-unbundled-src-assets` copies `src/assets` and `src/globalAsset` into `dist/src/...`.
- **`/tsconfig.json` (`28` lines, `561 B`):** `target: "ES2022"`, `module: "ESNext"`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, `noEmit: true`, `exclude: ["dist"]`.
- **`/index.html` (`23` lines, `788 B`):** `<title>Messenger Clone</title>`, `<link rel="icon" type="image/webp" href="/src/globalAsset/entryPages/ChatsPage/photos/logo.webp" />`, OG/Twitter meta tags, `<div id="root"></div>`, `/src/main.tsx`.
- **`/metadata.json` (`6` lines, `201 B`):** `name: "Messenger Clone"`, `majorCapabilities: ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]`.
- **Environment Files:** `envFiles: []` (neither `.env` nor `.env.example` exists on disk).

---

## 3. Single Source of Truth — `src/App.Config.ts` Contract

### A. Globally Unique Page & Route IDs (Verified Collision-Free in `App.Config.test.ts`)
| Registry | Key | Exact String ID | Target File |
| :--- | :--- | :--- | :--- |
| `ENTRY_PAGE_IDS` | `chats` | `'facebook-messenger'` | `/src/entryPages/ChatsPage.tsx` (`CHATS_ENTRY_PAGE_ID`) |
| `ENTRY_PAGE_IDS` | `instagram` | `'instagram-direct'` | `/src/entryPages/InstagramEntryPage.tsx` (`INSTAGRAM_ENTRY_PAGE_ID`) |
| `ENTRY_PAGE_IDS` | `workspace` | `'workspace-control'` | `/src/entryPages/WorkspacePage.tsx` (`WORKSPACE_ENTRY_PAGE_ID`) |
| `TRG_PAGE_IDS` | `support` | `'support-center'` | `/src/trgpages/SupportPage.tsx` (`SUPPORT_TRG_PAGE_ID`) |
| `TRG_PAGE_IDS` | `windowsLight` | `'windows-light-page'` | `/src/trgpages/windowsLight.tsx` (`WINDOWS_LIGHT_TRG_PAGE_ID`) |
| `TRG_ROUTE_IDS` | `supportHelp` | `'support-help'` | `SupportPage` (`General Support`) |
| `TRG_ROUTE_IDS` | `supportPrivacy` | `'support-privacy'` | `SupportPage` (`Privacy & Safety`) |
| `TRG_ROUTE_IDS` | `supportAccount` | `'support-account'` | `SupportPage` (`Account Diagnostics`) |
| `TRG_ROUTE_IDS` | `windowsLight` | `'windows-light'` | `WindowsLightPage` (`DemoDesk Light`) |

### B. Frozen Default `GLOBAL_APP_CONFIG` Values (`schemaVersion: 1`)
| Section | Field | Default Value | Validation Rules (`validateAppConfigPatch`) |
| :--- | :--- | :--- | :--- |
| `site` | `appName` | `'Messenger Clone'` | Non-empty trimmed string |
| `site` | `defaultChatId` | `4` | Positive safe integer |
| `routing` | `defaultView` | `'chats'` | `'chats' \| 'workspace' \| 'support'` |
| `routing` | `activeEntryPageId` | `'facebook-messenger'` | One of `PROVIDER_ENTRY_PAGE_IDS` |
| `routing` | `activeTrgPageId` | `'windows-light'` | One of `TRG_ROUTE_IDS` |
| `routing` | `triggerTargetMap` | `{ 'privacy-support': 'support-privacy', 'account-help': 'support-account', 'instagram-support': 'support-help', manual: 'windows-light' }` | Plain object, forbids `__proto__`/`constructor`/`prototype`, valid `TrgRouteId` values |
| `routing` | `allowUrlOverride` | `true` | Boolean (`?entry=...&trg=...&view=...`) |
| `routing` | `autoTrgRouting` | `false` | Boolean (one-shot timed auto-routing when `true`) |
| `routing` | `autoTrgRoutingDelayMs` | `5000` | Finite number `0..120000` (truncated ms) |
| `popup` | `enabled` | `true` | Boolean |
| `popup` | `autoShowOnEntry` | `true` | Boolean (shows `ChatsEntryPopup` over `ChatsPage`) |
| `popup` | `autoShowDelayMs` | `2500` | Finite number `0..120000` (truncated ms) |
| `popup` | `continueLabel` | `'Continue'` | Non-empty trimmed string |
| `popup` | `showTargetSelector` | `true` | Boolean |
| `popup` | `showWorkspaceShortcut` | `true` | Boolean |
| `profiles` | `defaultMode` | `'auto'` | `'default' \| 'auto' \| 'builtin'` |
| `profiles` | `defaultScope` | `'all'` | `'direct' \| 'all'` |
| `profiles` | `randomizeOnReload` | `true` | Boolean |
| `profiles` | `apiTimeoutMs` | `3000` | Finite number `500..15000` (truncated ms) |

---

## 4. Complete Verified File Inventory on Disk

**Total Project Files (excluding `node_modules/`, `dist/`, `.playwright-cli/`, `.aistudio/`):**  
`207` pre-freeze (`2,246,162` bytes) / `208` including this freeze file:
- Root files: `12` · `src/` code/test/css: `75` · `src/` `.gitkeep` placeholders: `23` · `src/` binary media: `13` · `public/` files: `10` · `notes/` files: `27` (pre-freeze) / `28` (post-freeze) · `project/` files: `15` · `docs/` files: `32`.

### A. Root & Public Files (`22` files)
| Path | Lines | Bytes | Verified Role |
| :--- | :---: | :---: | :--- |
| `/server.ts` | `508` | `14,387` | `createApiApp()`, `startServer(port)`, `12` Express `/api/*` routes, `/api/config` & `/api/chats/profiles`, JSON 400/404/500 middleware, Vite dev middleware / `dist/` static SPA. |
| `/server.test.ts` | `348` | `13,889` | `8` live HTTP integration tests (`health`, `chats`, validation/404, tasks, messages/read/mute, builtin/auto/fallback profiles, `GET`/`PATCH /api/config`). |
| `/package.json` | `37` | `919` | ESM package manifest, scripts, dependencies. |
| `/bun.lock` | — | `68,434` | Lockfile. |
| `/vite.config.ts` | `49` | `1,609` | Vite 8 + React + Tailwind v4 + `copy-unbundled-src-assets` + HMR guard. |
| `/tsconfig.json` | `28` | `561` | TypeScript bundler config (`noEmit: true`). |
| `/index.html` | `23` | `788` | Root HTML shell, favicon, OG/Twitter tags, `#root`. |
| `/metadata.json` | `6` | `201` | Applet metadata (`Messenger Clone`). |
| `/.gitignore` | `8` | `73` | Local tooling ignore patterns. |
| `/AGENTS.md` | `42` | `3,612` | Mandatory repository governance & modular rules. |
| `/README.md` | `95` | `5,246` | Root open-source documentation. |
| `/LICENSE` | `21` | `1,089` | MIT License. |
| `/public/assets/aistudio/*` (`10` files) | — | `1,417,965` | Reference HTML uploads (`msg_9769a4b7.html`, `window-support-light-01_347fe10d.html`), source Facebook icon (`2023_Facebook_icon.svg_91faf55b.webp`), and `7` reference screenshots (`Screenshot_{1,2,4,7,8}`, `WhatsApp_Image_*`, `wl-desktop-1440_*`). |

### B. Core App, Config, Data, State, Runner, Target & Media Registry (`31` code/test/css + `13` media + `15` `.gitkeep`)
| Path | Lines | Bytes | Verified Exports & Role |
| :--- | :---: | :---: | :--- |
| `/src/main.tsx` | `10` | `257` | Mounts `<ErrorBoundary><App /></ErrorBoundary>`. |
| `/src/App.tsx` | `629` | `19,464` | Root orchestrator: boot config + URL overrides, parallel `/api/{chats,workspace/tasks,config}` hydration, reload profile auto-randomization, `Escape` listener, one-shot `autoTrgRouting` timer, `ChatsPage`-scoped `<TopNav />`, `WorkspacePage`/`TrgPageRenderer`/`EntryPageRenderer`, `<EntryPopup />`. |
| `/src/App.Config.ts` | `549` | `19,584` | Single source of truth: Page/Route IDs, `GLOBAL_APP_CONFIG`, `resolveGlobalAppConfig`, `validateAppConfigPatch`, type guards. |
| `/src/App.Config.test.ts` | `183` | `6,139` | `4` tests covering unique Page IDs, JSON serializability, merge/fallback, and strict patch validation (including `autoTrgRouting` & `autoShowDelayMs`). |
| `/src/index.css` | `44` | `912` | `@import "tailwindcss";`, `@theme` tokens (`--color-fb-bg`, `--color-fb-active`, `--color-call-accent`), smooth scrollbar. |
| `/src/core/config.ts` | `44` | `1,098` | `AppView`, `TopNavTabId`, `WorkspaceTask`, `APP_CONFIG`, `INITIAL_WORKSPACE_TASKS` (`3`). |
| `/src/core/keyboard.ts` | `16` | `423` | `resolveEscapeAction`. |
| `/src/core/workspaceStore.ts` | `340` | `9,870` | `WorkspaceState`, `WorkspaceAction` (**28** actions), `createInitialWorkspaceState`, `workspaceReducer`. |
| `/src/core/workspaceStore.test.ts` | `158` | `5,408` | `6` reducer & keyboard unit tests. |
| `/src/core/apiClient.ts` | `144` | `3,670` | `requestJson` (`8000ms` timeout), `fetchAppConfig`, `updateAppConfig`, `fetchChats`, `fetchChatMessages`, `sendChatMessage`, `markChatRead`, `toggleChatMute`, `applyChatProfiles`, `fetchWorkspaceTasks`, `createWorkspaceTask`, `cycleWorkspaceTask`. |
| `/src/data/mockChats.ts` | `264` | `5,718` | `CHAT_LIST` (`9`), `CALL_HISTORY` (`6`), `THREAD_ITEMS_BY_CHAT_ID`, `filterChats`, `getActiveChat`, `getThreadItems`. |
| `/src/data/mockChats.test.ts` | `50` | `1,677` | `4` tests for chat seeds, filters, null-safe active chat, per-chat timelines. |
| `/src/data/profileGenerator.ts` | `326` | `10,651` | Deterministic PRNG USA Girls name engine (`10,000` unique names), `parseRandomUserResults`, `applyProfilesToChats`, `restoreDefaultChatProfiles`, `mergeIdentitiesWithBuiltinFallback`. |
| `/src/data/profileGenerator.test.ts` | `170` | `6,918` | `5` tests covering uniqueness, determinism, scope preservation, reset, and API payload parsing. |
| `/src/runner/entryRouting.tsx` | `160` | `5,204` | `ENTRY_PAGE_REGISTRY`, `resolveEntryPageId`, `getEntryPageMeta`, `<EntryPageRenderer />`. |
| `/src/runner/entryPopup.tsx` | `208` | `6,888` | `buildEntryPopupConfig`, `<EntryPopup />` (manual trigger confirmation modal). |
| `/src/runner/entryRouting.test.ts` | `62` | `2,437` | `2` tests for entry provider resolution and popup config overrides. |
| `/src/runner/index.ts` | `18` | `385` | Runner barrel exports. |
| `/src/trgCore/trgRouting.ts` | `175` | `5,468` | `TRG_PAGE_REGISTRY` (`4` routes: `support-help`, `support-privacy`, `support-account`, `windows-light`), `resolveTargetPage`, `resolveTargetByTrigger`. |
| `/src/trgCore/TrgPageRenderer.tsx` | `53` | `1,540` | Dispatches target routes by `componentPageId` (`SupportPage` vs `WindowsLightPage`). |
| `/src/trgCore/trgRouting.test.ts` | `55` | `2,050` | `2` tests for target page resolution, `windows-light`, and trigger mapping. |
| `/src/entryPages/ChatsPage.tsx` | `178` | `5,226` | `CHATS_ENTRY_PAGE_ID = 'facebook-messenger'`, 3-column Messenger view, dynamic favicon sync, timed `<ChatsEntryPopup />`. |
| `/src/entryPages/InstagramEntryPage.tsx` | `309` | `11,441` | `INSTAGRAM_ENTRY_PAGE_ID = 'instagram-direct'`, full-screen Direct messaging entry view. |
| `/src/entryPages/WorkspacePage.tsx` | `434` | `16,275` | `WORKSPACE_ENTRY_PAGE_ID = 'workspace-control'`, Entry/Target selectors, Profile Generator controls, Task board. |
| `/src/entryPages/index.ts` | `15` | `317` | Barrel exports for entry pages and IDs. |
| `/src/trgpages/SupportPage.tsx` | `228` | `8,313` | `SUPPORT_TRG_PAGE_ID = 'support-center'`, 3 support categories, ticket form -> Workspace tasks. |
| `/src/trgpages/windowsLight.tsx` | `118` | `4,282` | `WINDOWS_LIGHT_TRG_PAGE_ID = 'windows-light-page'`, fixed full-viewport background (`import.meta.glob` `/bg.*` + remote fallback), compact `max-w-[460px]` stack (`TopBannerTrgPopup` + `MainDialogTrgPopup`), `FloatingCardNoticeModel`, `BottomBarNoticeModel`. |
| `/src/trgpages/index.ts` | `10` | `209` | Barrel exports for `SupportPage`, `WindowsLightPage`, and IDs. |
| `/src/globalAsset/index.ts` | `145` | `4,989` | `GLOBAL_ASSET_REGISTRY`, `CHATS_LOCAL_AVATAR_POOL` (`12` portraits), `getPageAssets`, `getPageAssetMediaPath`. |
| `/src/globalAsset/globalAsset.test.ts` | `101` | `3,490` | `3` filesystem/registry tests (`entryPages`, `trgpages` including `windowsLight`, `12` JPEG avatars). |
| `/src/globalAsset/**` media & `.gitkeep` | — | `13` media + `15` `.gitkeep` | `logo.webp` (`43,424 B`), `girl-{01..12}.jpg`, plus `{photos,videos,audio}` buckets for all `5` pages (`ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, `windowsLight`). |

### C. Page-Isolated Component Tree (`src/components/` — `44` code/test files + `8` `.gitkeep`)
Verified programmatically across `src/components/`: **`0` cross-page component import violations.**

| Scope / Folder | Files (Lines) | Verified Responsibility |
| :--- | :--- | :--- |
| `src/components/shared/` | `ErrorBoundary.tsx` (`59`), `index.ts` (`1`) | Root React class `ErrorBoundary`. |
| `src/components/entryPages/ChatsPage/` | `entryPopup.tsx` (`88`), `layout/{MainLayout (15), TopNav (133), index (2)}`, `sections/{ChatArea (303), ChatComposer (134), ChatInfoPanel (185), ChatListItem (53), ChatSidebar (109), index (5)}`, `ui/{Accordion (37), Avatar (103), Card (23), IconButton (49), PillTab (29), SearchInput (26), index (6)}`, `index.ts` (`4`) | Full Messenger UI kit + compact non-backdrop-dismissible `ChatsEntryPopup` + 3-stage `Avatar` fallback. |
| `src/components/entryPages/InstagramEntryPage/` | `entryPopup.tsx` (`68`), `ui/{Avatar (68), IconButton (49), SearchInput (26), index (8)}`, `index.ts` (`2`), `{layout,sections}/.gitkeep` | Isolated Instagram Direct UI primitives + page-scoped `InstagramEntryPopup`. |
| `src/components/entryPages/WorkspacePage/` | `entryPopup.tsx` (`68`), `ui/{Card (22), PillTab (29), index (2)}`, `index.ts` (`2`), `{layout,sections}/.gitkeep` | Isolated Workspace UI primitives + page-scoped `WorkspaceEntryPopup`. |
| `src/components/trgpages/SupportPage/` | `trgPopup.tsx` (`156`), `trgPopup.test.ts` (`12`), `ui/{Card (22), PillTab (29), index (2)}`, `index.ts` (`2`), `{layout,sections}/.gitkeep` | Multi-popup `SUPPORT_TRG_POPUPS` registry (`support-notice`, `ticket-confirm`) + `SupportPage` UI primitives. |
| `src/components/trgpages/windowsLight/` | `backgroundResolver.ts` (`61`), `trgPopup.tsx` (`209`), `sections/{NoticeModels (122), index (1)}`, `windowsLight.test.ts` (`40`), `index.ts` (`3`), `{layout,ui}/.gitkeep` | Auto-discovering `bg.<ext>` background resolver, 2 compact `trgPopups` (`TopBannerTrgPopup`, `MainDialogTrgPopup`), 2 compact `noticeModels` (`FloatingCardNoticeModel`, `BottomBarNoticeModel`), and `3` unit tests. |
| Namespace barrels | `src/components/entryPages/index.ts` (`3`), `src/components/trgpages/index.ts` (`2`) | Exports isolated component namespaces for all 5 pages. |

### D. Documentation & Governance Trees (`74` pre-freeze / `75` post-freeze markdown files)
Verified **`14 / 14`** directories across `notes/`, `project/`, and `docs/` contain both `README.md` and `MANIFEST.md`:
- `notes/` (`27` -> `28` files): root docs (`8`) + `BASELINE/` (`6` -> `7`) + `USA-GIRLS-PROFILE-UPDATE/` (`8`) + `GLOBAL-APP-CONFIG-UPDATE/` (`5`).
- `project/` (`15` files): root (`2`) + `architecture/` (`5`) + `changelog/` (`3`) + `modules/` (`5`).
- `docs/` (`32` files): root (`3`) + `getting-started/` (`7`) + `guides/` (`6`) + `help/` (`6`) + `settings/` (`4`) + `workflows/` (`5`).

---

## 5. Express Backend API & State Machine Contracts

### A. Express Backend API (`/server.ts` — In-Memory Process State, `express.json({ limit: '100kb' })`)
| Method & Route | Validation Rules | Success Response | Error Codes |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | None | `200` `{ ok: true, service, timestamp }` | — |
| `GET /api/config` | None | `200` `{ config }` | — |
| `PATCH /api/config` | `validateAppConfigPatch(req.body)` | `200` `{ config }` | `400 INVALID_APP_CONFIG` |
| `GET /api/chats` | None | `200` `{ chats, threadsByChatId, profileConfig }` | — |
| `GET /api/chats/:id/messages` | Positive safe int `:id` | `200` `{ chatId, items }` | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` |
| `POST /api/chats/:id/messages` | Positive `:id`, `text.trim()` `1..2000` | `201` `{ item, chat }` | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND`, `400 INVALID_MESSAGE` |
| `PATCH /api/chats/:id/read` | Positive `:id` | `200` `{ chat }` | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` |
| `PATCH /api/chats/:id/mute` | Positive `:id` | `200` `{ chat }` | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` |
| `POST /api/chats/profiles` | `mode` (`default\|auto\|builtin`), `scope` (`direct\|all`), opt finite `seed` | `200` `{ chats, profileConfig }` (auto mode degrades cleanly to `builtin-fallback` on network timeout) | `400 INVALID_PROFILE_MODE`, `400 INVALID_PROFILE_SCOPE` |
| `GET /api/workspace/tasks` | None | `200` `{ tasks }` | — |
| `POST /api/workspace/tasks` | `title.trim()` `1..200`, opt positive int `linkedChatId` | `201` `{ task }` | `400 INVALID_TASK_TITLE`, `400 INVALID_LINKED_CHAT_ID` |
| `PATCH /api/workspace/tasks/:id` | Positive `:id` | `200` `{ task }` (`pending -> in_progress -> done -> pending`) | `400 INVALID_TASK_ID`, `404 TASK_NOT_FOUND` |
| `USE /api` + global `err` | Unknown `/api/*` or invalid JSON | — | `404 NOT_FOUND`, `400 INVALID_JSON`, `500 INTERNAL_ERROR` |

### B. State Machine (`src/core/workspaceStore.ts`)
- **28 Actions:** `SET_VIEW`, `SET_TOP_TAB`, `SET_ENTRY_PAGE`, `SET_TRG_PAGE`, `OPEN_ENTRY_POPUP`, `CLOSE_ENTRY_POPUP`, `CONTINUE_FROM_POPUP`, `SELECT_CHAT`, `SET_MOBILE_THREAD`, `SET_SEARCH_QUERY`, `SET_FILTER`, `RESET_FILTERS`, `SET_MESSAGE_DRAFT`, `SET_CHATS`, `UPDATE_CHAT`, `SET_THREADS`, `APPEND_THREAD_ITEM`, `TOGGLE_MUTE_CHAT`, `TOGGLE_ACCORDION`, `TOGGLE_IN_CHAT_SEARCH`, `SET_IN_CHAT_SEARCH_QUERY`, `SET_ERROR_BANNER`, `SET_TASKS`, `UPDATE_TASK`, `ADD_TASK`, `CYCLE_TASK_STATUS`, `SET_PROFILE_CONFIG`, `HANDLE_ESCAPE`.
- **`Escape` Precedence:** Close `entryPopup` -> close in-chat search -> clear global `searchQuery` -> return `activeView` to `'chats'`.

---

## 6. Non-Negotiable Architecture & UI Invariants

1. **Strict Component Page Isolation (`0` violations):** Never import components across `ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, or `windowsLight`. Root-shared error UI lives strictly in `src/components/shared/`.
2. **Page-Isolated Navigation Chrome:** Facebook `<TopNav />` renders strictly when `activeView === 'chats' && activeEntryPageId === ENTRY_PAGE_IDS.chats`. Target pages (`trgpages/*`) and non-Facebook views render full-viewport without Facebook chrome.
3. **Synchronized `ChatsPage` 3-Column Width Contract:** Keep `TopNav` left/right widths (`md:232/204`, `lg:276/244`, `xl:340/310`, `2xl:360/340`) matched pixel-for-pixel with `ChatSidebar` and `ChatInfoPanel`.
4. **Compact Non-Overlapping `windowsLight` Contract:** Keep both `trgPopups` in the `max-w-[460px]` vertical stack (`gap-2.5`, zero negative-margin overlap), keep `FloatingCardNoticeModel` in-flow below `<lg` and `228px` fixed bottom-right on `lg+` (guaranteed zero collision at `>= 1024px`), and keep `src/globalAsset/trgpages/windowsLight/{,photos/}bg.<ext>` auto-override intact.
5. **Honest Popup Controls & No Infinite Redirect Loops:** `ChatsEntryPopup` ignores outside backdrop clicks, but explicit `Ignore`/`×`/`Escape` must remain honest dismiss controls (never hijack them into forced redirects). Timed `autoTrgRouting` runs once per session (`hasAutoRoutedRef`) so `Back` never traps the user.
6. **No Settings Modal (`/AGENTS.md` Rule 2.1):** All operational controls live in `WorkspacePage.tsx`, `src/App.Config.ts`, and `src/core/`.
7. **Node `tsx --test` Safety:** Never import static `.webp`/`.jpg` assets inside modules imported by `*.test.ts` or `server.ts`. Keep `import.meta.glob` guarded (`typeof import.meta.glob === 'function'`).
8. **Governance Folder Contract (`/AGENTS.md` Rule 1D):** Every folder under `notes/`, `project/`, and `docs/` must maintain `README.md` and `MANIFEST.md`. Never overwrite `notes/BASELINE/00_*`..`04_*`.

---

## 7. Verified Forensic Gaps & Build Hygiene (Exact Reality — Zero Guesswork)

### A. Verified Open Code / Build Hygiene Items (Candidate Future Tasks)
1. **No Full History/Path Router (`src/App.tsx`):** Query overrides (`?entry=...&trg=...&view=...`) work on initial load when `allowUrlOverride: true`, but in-app navigation does not push URL state to `window.history`—reloading returns to `App.Config.ts` defaults (or the existing query string).
2. **In-Memory Backend Persistence (`/server.ts`):** Chats, messages, tasks, runtime `/api/config` patches, and profile states reside in Node process memory and reset on server restart until wired to a persistent database (schema in `App.Config.ts` is already 100% JSON-serializable for DB storage).
3. **`SupportPage` `details` Textarea Not Persisted (`src/trgpages/SupportPage.tsx`):** Ticket details input clears on submit without being forwarded into `POST /api/workspace/tasks`.
4. **`InstagramEntryPage` Parity Gaps (`src/entryPages/InstagramEntryPage.tsx`):** `errorBanner`/`onDismissError` are not rendered in Instagram mode, and the heart button sends `'👍'` via `onSendLike`.
5. **Vite Build Output Hygiene & Warnings (`vite.config.ts`, `dist/` = `44` files):**
   - `vite.config.ts:22` uses `__dirname`, emitting Vite 8's `configLoader: 'native'` deprecation warning (`Use import.meta.dirname instead`).
   - `copy-unbundled-src-assets` copies `index.ts`, `globalAsset.test.ts`, and `.gitkeep` files alongside media into `dist/src/globalAsset/`.
   - Main JS chunk `dist/assets/index-DTXHVcmV.js` is `568.79 kB` (`162.38 kB` gzip), above Vite's `500 kB` chunk warning threshold (candidate for lazy route splitting via `React.lazy`).
   - `public/assets/aistudio/` (`10` reference uploads, `1.42 MB`) is copied into `dist/assets/aistudio/` on build.
6. **Unused Dependencies & Missing `.env.example`:** `@google/genai` and `motion` remain installed in `package.json` with `0` imports; `/.env.example` is not yet created.
7. **`windowsLight` Portrait Tablet Background Framing:** `md:object-fill` activates at `768px`, slightly stretching widescreen backgrounds vertically on portrait tablets (`768x900`); changing to `lg:object-fill` would keep `768px` top-covered while keeping `>= 1024px` desktop edge-to-edge.
8. **Optional Theme / Toast / PWA Layer:** App currently ships Light theme only, inline banners instead of a global toast queue, and no PWA manifest/service worker.

---

## 8. Live Verification Proof (Measured Directly at Freeze Time)

1. **Automated Unit & API Integration Suite (`38 / 38 Passing, 0 Failed`, `3,042ms`):**
   - Command: `npx --yes tsx --test src/App.Config.test.ts src/data/mockChats.test.ts src/data/profileGenerator.test.ts src/core/workspaceStore.test.ts src/trgCore/trgRouting.test.ts src/runner/entryRouting.test.ts src/globalAsset/globalAsset.test.ts src/components/trgpages/SupportPage/trgPopup.test.ts src/components/trgpages/windowsLight/windowsLight.test.ts server.test.ts`
   - Breakdown: `server.test.ts` (`8/8`) · `App.Config.test.ts` (`4/4`) · `SupportPage/trgPopup.test.ts` (`1/1`) · `windowsLight/windowsLight.test.ts` (`3/3`) · `workspaceStore.test.ts` (`6/6`) · `mockChats.test.ts` (`4/4`) · `profileGenerator.test.ts` (`5/5`) · `globalAsset.test.ts` (`3/3`) · `entryRouting.test.ts` (`2/2`) · `trgRouting.test.ts` (`2/2`).
2. **TypeScript Lint (`npm run lint` -> `tsc --noEmit`):** Exit code `0`, **`0` errors**.
3. **Production Build (`npm run build` -> `vite build`, Vite `v8.4.0`):** Succeeded in **`586ms`** (`1714` modules, `44` files in `dist/`):
   - `dist/index.html` (`0.85 kB` / `0.41 kB` gzip)
   - `dist/assets/logo-82WWdaNX.webp` (`43.42 kB`)
   - `dist/assets/index-EYkYVdht.css` (`44.76 kB` / `8.98 kB` gzip)
   - `dist/assets/index-DTXHVcmV.js` (`568.79 kB` / `162.38 kB` gzip)
4. **Live `NODE_ENV=production` Express Server Probe (`startServer(0)`):**
   - `GET /api/health` -> `200` (`application/json`, `82 B`)
   - `GET /api/config` -> `200` (`application/json`, `673 B`)
   - `GET /api/chats` -> `200` (`application/json`, `3,847 B`)
   - `GET /api/workspace/tasks` -> `200` (`application/json`, `372 B`)
   - `GET /api/missing-route` -> `404` (`application/json`, `50 B`)
   - `GET /` -> `200` (`text/html`, `845 B`)
   - `GET /src/globalAsset/entryPages/ChatsPage/photos/logo.webp` -> `200` (`image/webp`, `43,424 B`)
   - `GET /src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-01.jpg` -> `200` (`image/jpeg`, `3,935 B`)
5. **Live Browser Verification Proof (Latest Verified Runs):**
   - `ChatsPage` -> timed `ChatsEntryPopup` -> outside backdrop click stays open -> `Accept` opens `windowsLight` full-screen (`fbNavCount: 0`) -> `Back` returns cleanly to `ChatsPage` (`fbNavCount: 1`).
   - `windowsLight` compact UI verified across `1440x900`, `768x900`, and `390x844`: `overlaps: 0` across all 4 cards, `overflowX: 0`, full edge-to-edge desktop background with `0` cropped edges, `0` console errors.
   - Timed `autoTrgRouting` verified via `PATCH /api/config` (`1200ms`) -> auto-routes to `windowsLight` -> `Back` stays on `ChatsPage` without looping (`0` console errors).

---

## 9. Safe Continuation Playbook (How to Start the Next Update / Fix)

1. **Read This Freeze First:** Use `04_FULL_FORENSIC_BASELINE_FREEZE.md` as your single ground-truth reference; do **not** edit `00_*`..`04_*` historical snapshots.
2. **Lock Scope Before Coding (`/AGENTS.md` Rule 1A):** Record exact in-scope & out-of-scope files in `/notes/003-PHASE-COMPLETION-LOG.md` before modifying source code.
3. **Preserve Section 6 Invariants:** Maintain strict page-isolated component folders, `ChatsPage`-only `TopNav`, `App.Config.ts` JSON serializability, `tsx --test` compatibility, and honest UI controls.
4. **Run the Full Verification Gate After Edits:**
   ```bash
   npx --yes tsx --test src/App.Config.test.ts src/data/mockChats.test.ts src/data/profileGenerator.test.ts src/core/workspaceStore.test.ts src/trgCore/trgRouting.test.ts src/runner/entryRouting.test.ts src/globalAsset/globalAsset.test.ts src/components/trgpages/SupportPage/trgPopup.test.ts src/components/trgpages/windowsLight/windowsLight.test.ts server.test.ts
   npm run lint
   npm run build
   ```
   Restart dev server (`DISABLE_HMR=true`) and run `playwright-cli` verification for any UI or routing change.
5. **Sync Governance Docs Before Finishing:** Update `/notes/003-PHASE-COMPLETION-LOG.md`, `/notes/004-ERROR-HANDLING.md`, `/notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`, `/project/changelog/phase-and-update-logs.md`, and affected `/project/` or `/docs/` guides.
