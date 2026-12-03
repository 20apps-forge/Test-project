# 005 — Actual Implemented Features Tracker

Tracks **only verified, actually working behavior** from the current source files on disk.

---

## 1. Actually Working Features (Verified Against Live Codebase)

| Feature | Exact Behavior Verified in Code | Live Code Reference |
| :--- | :--- | :--- |
| 3-Column Messenger Layout | Top nav + Left sidebar (`232px`–`360px`) + Center chat + Right info panel (`204px`–`340px`, visible `md:flex+`) with progressive compact desktop scaling & mobile toggle | `/src/components/entryPages/ChatsPage/layout/{MainLayout,TopNav}.tsx`, `/src/components/entryPages/ChatsPage/sections/*` |
| 9 Sample Conversations | Renders all 9 contacts (English, Arabic, emojis, green/blue status dots, missed call red text) | `/src/data/mockChats.ts` lines 35–126 |
| Active Chat Selection | Clicking any chat row updates `activeChatId`, highlight (`#ebf5ff`), header, and info panel | `/src/components/entryPages/ChatsPage/sections/ChatSidebar.tsx` lines 95–103, `/src/App.tsx` lines 85–91 |
| Live Search Inputs | Typing in `"Search Facebook"`, `"Search Messenger"`, or `"Search Direct"` filters chats case-insensitively | `/src/components/entryPages/ChatsPage/sections/ChatSidebar.tsx` lines 58–63, `/src/data/mockChats.ts` lines 225–242 |
| `"All"` & `"Unread"` Filter Chips | `"All"` shows 9 chats; `"Unread"` filters to chats with `isUnread: true` | `/src/components/entryPages/ChatsPage/sections/ChatSidebar.tsx` lines 65–75, `/src/data/mockChats.ts` line 232 |
| Controlled Message Draft Input | Typing in `"Aa"` updates `messageDraft` state in `workspaceReducer` | `/src/components/entryPages/ChatsPage/sections/ChatComposer.tsx` lines 73–80, `/src/App.tsx` lines 224–226 |
| Page-Isolated UI Kits (`src/components/{entryPages,trgpages}/`) | Independent `IconButton`, `SearchInput`, `PillTab`, `Avatar`, `Card`, `Accordion` per page + `@theme` tokens | `/src/components/{entryPages,trgpages}/*`, `/src/index.css` lines 3–7 |
| Avatar Image Error Fallback | Displays clean 2-letter initials badge if an external avatar image fails to load | `/src/components/entryPages/{ChatsPage,InstagramEntryPage}/ui/Avatar.tsx` |
| Modular Architecture | Clean domain separation across `components/shared/`, `components/{entryPages,trgpages}/<Page>/`, `entryPages/`, `trgpages/`, `trgCore/`, `runner/`, and `core/` | `/src/components/*`, `/src/entryPages/*`, `/src/core/*` |
| Task & Workspace Control View | Add/filter/cycle workspace tasks, switch active entry/support views, and jump to linked chat via Grid `Menu` button | `/src/entryPages/WorkspacePage.tsx`, `/src/core/workspaceStore.ts` |
| Node.js Express Full-Stack Server (`server.ts`) | Serves `/api/health`, `/api/chats`, `/api/chats/:id/messages`, `/api/workspace/tasks` + `vite.middlewares` on port `3000` | `/server.ts`, `/package.json`, `/src/core/apiClient.ts` |
| Workspace Task API Persistence | Tasks created/updated in `WorkspacePage` or `SupportPage` persist in Express memory across reloads | `/src/App.tsx` lines 120–135, `/server.ts` lines 205–266 |
| `"Groups"` & `"Communities"` Filter Chips | Filters conversations accurately using `chatCategory` (`group` / `community`) | `/src/data/mockChats.ts` lines 225–242 |
| Per-Chat Message & Call Timelines | Selecting any contact loads its own `ThreadItem[]` timeline (Ahmed keeps 6 missed audio calls) | `/src/data/mockChats.ts` lines 137–214, `/src/components/entryPages/ChatsPage/sections/ChatArea.tsx` |
| Null-Safe Empty Conversation Guard | `getActiveChat` returns `ChatItem \| null` safely on empty lists | `/src/data/mockChats.ts` lines 244–255, `/src/components/entryPages/ChatsPage/sections/ChatArea.tsx` lines 68–80 |
| Send Messages & Quick Like (`👍`) | Pressing `Enter`/Send or clicking `ThumbsUp` persists via `POST /api/chats/:id/messages` and updates sidebar preview | `/src/components/entryPages/ChatsPage/sections/ChatComposer.tsx`, `/server.ts` lines 98–156, `/src/App.tsx` lines 93–110 |
| Read Receipt & Mute Toggle Sync | Opening unread chats calls `PATCH /api/chats/:id/read`; Mute button calls `PATCH /api/chats/:id/mute` | `/src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx`, `/server.ts` lines 158–203, `/src/App.tsx` lines 85–91, 112–118 |
| InfoPanel Accordions & In-Chat Search | Expand/collapse 4 `Accordion` sections (`Chat info`, `Customize chat`, `Media, files and links`, `Privacy & support`) & filter thread via `"Search"` | `/src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx`, `/src/components/entryPages/ChatsPage/sections/ChatArea.tsx` lines 143–161 |
| TopNav Tabs & Global `Search Facebook` | TopNav tab switching (`aria-current="page"`) and global search input bound to `searchQuery` | `/src/components/entryPages/ChatsPage/layout/TopNav.tsx`, `/src/core/workspaceStore.ts` |
| `ErrorBoundary`, Empty Filter UI & Mobile Toggle | `<ErrorBoundary>`, `"No conversations match your filter."` + `"Reset filters"`, and `390x844` list/thread toggle | `/src/components/shared/ErrorBoundary.tsx`, `/src/components/entryPages/ChatsPage/sections/{ChatSidebar,ChatArea}.tsx` |
| Multi-Provider `entryPages/` & `runner/entryRouting` | `ChatsPage` (`facebook-messenger`), `InstagramEntryPage` (`instagram-direct`), and `WorkspacePage` (`workspace-control`), all controlled via `src/App.Config.ts` | `/src/App.Config.ts`, `/src/entryPages/*`, `/src/runner/entryRouting.tsx` |
| `runner/entryPopup` -> `trgCore/TrgPageRenderer` -> `trgpages/SupportPage` | Confirmation dialog `Continue` (or direct route when `popup.enabled === false`) opens configured target page (`support-help`, `support-privacy`, `support-account` via `SUPPORT_TRG_PAGE_ID = 'support-center'`) | `/src/runner/entryPopup.tsx`, `/src/trgCore/{trgRouting.ts,TrgPageRenderer.tsx}`, `/src/trgpages/SupportPage.tsx` |
| Global Database-Ready Config (`src/App.Config.ts` + `/api/config`) | Single JSON-serializable config (`schemaVersion: 1`) driving entry/target routing, popup flags, profile defaults, optional `?entry=...&trg=...&view=...` URL overrides, and `GET/PATCH /api/config` runtime hydration | `/src/App.Config.ts`, `/server.ts`, `/src/core/apiClient.ts`, `/src/App.tsx` |
| Hybrid USA Girls Profile Engine & Reload Auto-Randomize | Instant local USA Girls boot (`10,000` names + `12` unique `globalAsset` portraits) + `POST /api/chats/profiles` (`randomuser.me` + `3000ms` timeout + automatic `builtin-fallback`) + 3-stage `<Avatar>` cascade | `/src/data/profileGenerator.ts`, `/src/globalAsset/index.ts`, `/server.ts`, `/src/entryPages/WorkspacePage.tsx`, `/src/App.tsx` |
| Centralized Media Assets (`src/globalAsset/`) | Dedicated `photos/`, `videos/`, `audio/` directories per `entryPages/*` and `trgpages/*` (including `windowsLight`) + `ChatsPage` `logo.webp` + `girl-{01..12}.jpg` | `/src/globalAsset/index.ts`, `/src/components/entryPages/ChatsPage/layout/TopNav.tsx`, `/src/entryPages/ChatsPage.tsx`, `/src/trgpages/windowsLight.tsx`, `/index.html` |
| Per-Page `entryPopup.tsx` & `trgPopup.tsx` | Isolated `entryPopup.tsx` for `ChatsPage`, `InstagramEntryPage`, `WorkspacePage` (`ChatsEntryPopup` timed via `POPUP_CONFIG.autoShowDelayMs`, backdrop click locked, `Accept` routes to `activeTrgPageId`); multi-popup `trgPopup.tsx` for `SupportPage` & `windowsLight` | `/src/components/entryPages/*/entryPopup.tsx`, `/src/components/trgpages/{SupportPage,windowsLight}/trgPopup.tsx` |
| `windowsLight` Mockup Target Page (`DemoDesk`) | Compact, responsive neutral mockup target page (`windows-light`) with fixed full-viewport background (`globalAsset` `/bg.*` auto-override + remote fallback), 2 compact `trgPopups`, and 2 compact `noticeModels` (`0` overlap across `1440px`/`768px`/`390px`) | `/src/trgpages/windowsLight.tsx`, `/src/components/trgpages/windowsLight/*` |
| Page-Isolated Navigation & Timed `autoTrgRouting` | Facebook `<TopNav />` renders strictly on `ChatsPage`; `App.Config.ts` supports one-shot `routing.autoTrgRouting` (`false` default) + `autoTrgRoutingDelayMs` (`5000` default) | `/src/App.tsx`, `/src/App.Config.ts`, `/src/components/entryPages/ChatsPage/layout/MainLayout.tsx` |
| GitHub Open-Source Docs & MIT License | Root `README.md`, `LICENSE` (MIT), `AGENTS.md`, `docs/`, `project/`, and `notes/` (including `04_FULL_FORENSIC_BASELINE_FREEZE.md` & `006-CLOUDFLARE-PAGES-SETUP.md`) synchronized with live code | `/README.md`, `/LICENSE`, `/AGENTS.md`, `/docs/*`, `/project/*`, `/notes/*` |
| Cloudflare Pages & Functions Deployment Readiness | Shared Web Standard API engine (`src/core/apiEngine.ts`), catch-all `functions/api/[[path]].ts`, `functions/tsconfig.json`, `wrangler.toml`, `public/_routes.json`, `public/_headers`, `.nvmrc`/`.node-version` (`22`), clean `package.json`/`bun.lock` (`0` audit findings), and warning-free Vite `dist/` | `/src/core/apiEngine.ts`, `/functions/*`, `/wrangler.toml`, `/public/{_routes.json,_headers}`, `/package.json`, `/vite.config.ts` |
| Developer Documentation Suite (`docs/`) | Complete source-verified Developer Documentation across `8` governed folders (`getting-started/`, `guides/`, `api/`, `architecture/`, `reference/`, `development/`, `help/`) with exact TypeScript/HTTP APIs, tested examples, and QA coverage matrix | `/docs/*`, `/notes/007-DEVELOPER-DOCS-AUDIT.md` |

---

## 2. Production Readiness Verification (Completed)

| Feature / Check | Current Verified State | Verification Gate |
| :--- | :--- | :--- |
| Cloudflare Pages & Functions Build (`npm run cf:build`) | **Verified** (`vite build` `685ms`, `0` warnings, `22` clean `dist/` files, `0` leaked artifacts; `wrangler pages functions build` `88,869 B` Worker with `0` `node:`/`react` imports; live Worker + Express checks passed) | Cloudflare & Phase 04 Audit |
| Automated Test Suite (`npm test`) | **50 / 50 Passing** across `12` test files (`App.Config`, `pageConfig`, `mockChats`, `profileGenerator`, `workspaceStore`, `trgRouting`, `entryRouting`, `globalAsset`, `SupportPage/trgPopup`, `windowsLight`, `server`, `functions/api/cloudflareApi`) | Continuous |
| TypeScript Lint (`npm run lint`) | **0 Errors** (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit`) | Continuous |
| Lockfile & Security Audit | **Verified** (`npm ci --dry-run` OK; `bun install --frozen-lockfile --dry-run` OK `12ms`; `bun audit` `0` vulnerabilities across `291` packages) | Continuous |
| Cloudflare KV Persistence, `OPTIONS`/`HEAD /api/health` & `storageMode` | **Implemented & Verified (`Phase 01`)** (`functions/api/kvStateStore.ts`, `functions/api/[[path]].ts`, `src/core/apiEngine.ts`, cross-isolate + outage tests passing) | `CLOUDFLARE-PRODUCTION-UPDATE` Phase 01 |
| Dual CI Lockfile (`package-lock.json` + `bun.lock`) & `wrangler.toml` KV Guide | **Implemented & Verified (`Phase 02`)** (`package-lock.json` `54,888 B`, `npm ci --dry-run` + `bun install --frozen-lockfile --dry-run` passing, optional `APP_STATE_KV` comments in `wrangler.toml`) | `CLOUDFLARE-PRODUCTION-UPDATE` Phase 02 |
| `WorkspacePage` Runtime Health & `App.Config` Control Card (No Modal) | **Implemented & Verified (`Phase 03`)** (`fetchApiHealth`, `updateAppConfig`, Express + Cloudflare Pages Dev verified live, reload persistence + `390x844` `overflowX: 0`) | `CLOUDFLARE-PRODUCTION-UPDATE` Phase 03 |
| Root, Engineering & Governance Docs Parity + Dual E2E Gate | **Completed & Verified (`Phase 04`)** (`README.md`, `AGENTS.md`, `project/**`, `notes/**` synced; `18/18` folders `README.md` + `MANIFEST.md` verified; `44/44` baseline tests; live Express + `wrangler pages dev dist` verified) | `CLOUDFLARE-PRODUCTION-UPDATE` Phase 04 |
| Per-Page Pure-JSON `page.config.tsx` Modules & Exports (`5` Pages) | **Implemented & Verified (`Phase 01`)** (`CHATS_PAGE_CONFIG`, `INSTAGRAM_PAGE_CONFIG`, `WORKSPACE_PAGE_CONFIG`, `SUPPORT_PAGE_CONFIG`, `WINDOWS_LIGHT_PAGE_CONFIG`, `resolve*PageConfig()`, `src/components/pageConfig.test.ts` `3/3`, `npm run cf:build` `522ms`) | `PAGE-CONFIG-UPDATE` Phase 01 |
| Root `App.Config.ts` `pages` Link, Validator & Worker `tsc` Parity | **Implemented & Verified (`Phase 02`)** (`GLOBAL_APP_CONFIG.pages`, nested `validateAppConfigPatch()`, `functions/tsconfig.json` `"jsx": "react-jsx"`, Express + KV `/api/config` `pages` persistence, Worker `0` `node:`/`react`) | `PAGE-CONFIG-UPDATE` Phase 02 |
| Non-Breaking Optional Prop UI Wiring & Live Dual-Runtime Parity | **Implemented & Verified (`Phase 03`)** (`App.tsx` -> renderers -> 5 pages, popups & `NoticeModels` with 1:1 `page.config.tsx` fallbacks; verified live `PATCH /api/config` overrides on Express & Cloudflare Worker) | `PAGE-CONFIG-UPDATE` Phase 03 |
| Governance Docs Sync (`18/18` Dirs) & Final Dual-Runtime Sign-Off | **Completed & Verified (`Phase 04`)** (`README.md`, `AGENTS.md`, `docs/**`, `project/**`, `notes/**` synced with zero source edits; `npm run lint` `0`, `npm test` `50/50`, `npm run cf:build` `685ms`, `bun audit` `0` vuln) | `PAGE-CONFIG-UPDATE` Phase 04 |

### Remaining Pending Items (`CLOUDFLARE-PRODUCTION-UPDATE` `4 / 4` Complete · `PAGE-CONFIG-UPDATE` `4 / 4` Complete)
- **`CLOUDFLARE-PRODUCTION-UPDATE`:** *None (`4 / 4` phases complete).*
- **`PAGE-CONFIG-UPDATE`:** *None (`4 / 4` phases complete).*

---

## 3. Update History Summary

- **Baseline (2026-12-01):** Initial HTML template imported with 6 core layout/filter/selection behaviors.
- **Phase 01 (2026-12-01):** Global UI Component Kit (`src/components/ui/*`), Tailwind v4 `@theme` tokens (`src/index.css`), and `Avatar` initials fallback implemented.
- **Phase 02 (2026-12-01):** Reorganized into `layout/`, `sections/`, `pages/`, and `core/` (`workspaceStore`, `keyboard`, `config`) + live `WorkspacePage` (`5/5` unit tests).
- **Phase 03 (2026-12-01):** Node.js Express `server.ts` + `vite.middlewares` + `/api/*` + `apiClient.ts` implemented (`8/8` tests, reload persistence confirmed).
- **Phase 04 (2026-12-01):** Fixed `Groups`/`Communities` filters, null-safe `getActiveChat`, and per-chat `ThreadItem[]` timelines (`10/10` tests).
- **Phase 05 (2026-12-01):** Interactive composer send/like, read/mute API sync, InfoPanel accordions & in-chat search, TopNav tabs, `ErrorBoundary`, empty filter reset, and `390x844` mobile layout verified (`12/12` tests).
- **Phase 06 (2026-12-01):** Finalized production `vite build`, `NODE_ENV=production` Express static + API check, and desktop/mobile end-to-end verification (`0` errors).
- **Entry/Runner/Target Architecture (2026-12-01):** Migrated `pages/` -> `entryPages/` (`facebook-messenger` + `instagram-direct`), added `trgpages/SupportPage`, `trgCore/trgRouting`, and `runner/{entryRouting,entryPopup}` (`17/17` tests).
- **Open-Source Documentation & Markdown Audit (2026-12-01):** Added root `README.md`, `LICENSE` (MIT), `AGENTS.md`, `project/`, and `docs/`; audited and aligned all markdown files with live source paths and line numbers.
- **Centralized Media Assets (2026-12-01):** Added `/src/globalAsset/` (`entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}/{photos,videos,audio}` + `trgpages/SupportPage/{photos,videos,audio}`), typed registry `index.ts`, and `globalAsset.test.ts` (`19/19` tests passing).
- **ChatsPage Logo & Favicon (2026-12-01):** Copied uploaded icon to `/src/globalAsset/entryPages/ChatsPage/photos/logo.webp`, wired into `TopNav.tsx`, `ChatsPage.tsx`, `index.html`, and `vite.config.ts` (`19/19` tests, `r1-logo-desktop.png` verified).
- **Page-Isolated Component Architecture (2026-12-01):** Separated `src/components/` into `shared/` (`ErrorBoundary`), `entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}/{layout,sections,ui}/`, and `trgpages/SupportPage/{layout,sections,ui}/`; deleted flat legacy folders (`19/19` tests, `tsc --noEmit` `0` errors, Playwright desktop/Instagram/Support verified).
- **ChatsPage Compact Desktop Responsive Scaling & TopNav 3-Column Alignment (2026-12-01):** Made right `ChatInfoPanel` persistent across all desktop widths (`hidden md:flex`), synced `TopNav` left/right widths (`md`–`2xl`) to `ChatSidebar` and `ChatInfoPanel`, evenly distributed the 5 center navigation tabs (`flex-1 max-w-[128px] h-full`) with flush `bottom-0` active indicator, and froze active baseline `notes/BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md` (`19/19` tests, `tsc --noEmit` `0` errors, `vite build` `478ms`, `NODE_ENV=production` `6/6` routes, Playwright verified across `768px`–`1440px` + `390px`).
