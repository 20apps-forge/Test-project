# 07 — Page-Config & Dual-Runtime Verified Forensic Baseline Freeze (Active Authoritative Continuation Snapshot)

**Freeze Timestamp:** `2026-12-03T08:10:00-08:00`  
**Baseline Role:** **Active Authoritative Continuation Baseline** (supersedes `06_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md` and prior `00_*`–`05_*` freezes, which remain immutable for audit history)  
**Project Name:** `Messenger Clone` (`/package.json` `messenger-clone`, `/metadata.json`, `/index.html`)  
**VCS Status:** `.git/` is not initialized in this workspace; canonical project governance, baselines, and phase ledgers live in `/AGENTS.md`, `/notes/`, `/project/`, and `/docs/`.

---

## 1. Verified Pre-Freeze Health Gate (All Executed Live From Current Disk State)

| Verification Gate | Exact Live Command / Check | Verified Result |
| :--- | :--- | :--- |
| **Dual TypeScript Lint** | `npm run lint` (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit`) | **Passed (`0` errors)** |
| **Automated Test Suite** | `npm test` (`tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts'`) | **Passed (`50 / 50` across `12` test files, `4,106.18 ms`)** |
| **Production Client + Worker Build** | `npm run cf:build` (`vite build && wrangler pages functions build --outdir=.wrangler/functions-dist`) | **Passed (`vite build` `685 ms` -> `22` clean `dist/` files; Worker `88,869 B`)** |
| **Worker Purity & Leak Check** | `.wrangler/functions-dist/index.js` + `dist/` artifact scan | **`0` `node:` imports, `0` React/JSX runtime leaks, `0` `.ts`/`.tsx`/`.gitkeep` leaks** |
| **Lockfile Parity (`npm` + `Bun`)** | `npm ci --dry-run` & `bun install --frozen-lockfile --dry-run` | **Passed (`npm` up to date; `bun` `12.00 ms`)** |
| **Dependency Security Audit** | `bun audit` | **Passed (`0` vulnerabilities across `291` packages)** |
| **Governance Folder Rule** | `README.md` + `MANIFEST.md` in every directory under `notes/`, `project/`, `docs/` | **Passed (`18 / 18` directories verified, `0` missing)** |
| **Markdown Link Integrity** | Relative link check across all `114` `.md` files (`README.md`, `AGENTS.md`, `docs/`, `project/`, `notes/`) | **Passed (`0` broken relative links)** |
| **Page Component Isolation** | Import scan across `src/components/{entryPages,trgpages}/<Page>/*` | **Passed (`0` cross-page component import violations)** |
| **Page Config Pure-JSON Parity** | `src/components/**/page.config.tsx` import & JSX scan | **Passed (`5 / 5` files have `0` imports, `0` JSX/React/DOM refs)** |
| **Live Express Production Probe** | `NODE_ENV=production tsx server.ts` (`GET /`, `HEAD /api/health`, `OPTIONS /api/config`, `GET /api/{health,config,chats}`) | **Passed (`200`, `200`, `204`, `express-node`/`memory`, `6` config keys / `5` `pages` keys, `9` chats)** |
| **Live Cloudflare Pages Dev Probe** | `wrangler pages dev dist` (`GET /`, `HEAD /api/health`, `OPTIONS /api/config`, `GET /api/{health,config,chats}`) | **Passed (`200`, `200`, `204`, `cloudflare-pages-functions`/`memory`, `6` config keys / `5` `pages` keys, `9` chats)** |

---

## 2. Verified Delta Since Baseline `06` (`2026-12-03T07:36` -> `2026-12-03T08:10`)

All `4 / 4` phases of [`../PAGE-CONFIG-UPDATE/002-PHASE-ROADMAP.md`](../PAGE-CONFIG-UPDATE/002-PHASE-ROADMAP.md) (`Phase 01–04`) were completed cleanly under strict Scope Locks with zero regressions:

| Phase | Scope Focus | Files Created / Updated | Verified Runtime Outcome |
| :-: | :--- | :--- | :--- |
| **Phase 01** | Per-Page `page.config.tsx` Modules & Exports | Created 5 pure-JSON `page.config.tsx` files (`ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, `windowsLight`) + `src/components/pageConfig.test.ts` (`3/3`); updated 5 barrel `index.ts` files | Typed configs + safe `resolve*PageConfig()` helpers isolated per page with `0` imports/JSX/DOM |
| **Phase 02** | Root `App.Config.ts` `pages` Link, Validator & Worker `tsc` | Updated `src/App.Config.ts`, `functions/tsconfig.json` (`"jsx": "react-jsx"`), `src/App.Config.test.ts` (`+2`), `server.test.ts`, `functions/api/cloudflareApi.test.ts` | `GLOBAL_APP_CONFIG.pages` linked, `resolveGlobalAppConfig()` + `validateAppConfigPatch()` handle per-page partial overrides with Express + KV persistence |
| **Phase 03** | Optional-Prop UI Wiring & Visual Parity | Updated `19` `.tsx` UI/orchestrator files (`App.tsx`, `entryRouting.tsx`, `TrgPageRenderer.tsx`, 5 page orchestrators, popups, sections & `NoticeModels`) | Live `PATCH /api/config` `pages` overrides render dynamically with `1:1` fallback parity when omitted; verified via Playwright on Express (`:3000`) & Wrangler (`127.0.0.1:8788`) |
| **Phase 04** | Governance Docs Sync & Dual-Runtime Sign-Off | Updated `README.md`, `AGENTS.md`, `docs/**`, `project/**`, `notes/**` (zero source/build edits) | `18/18` governed dirs synced, `0` broken links, `50/50` tests, `cf:build` & security audits green |

---

## 3. Exact Runtime Stack & Dependency Versions

| Layer | Declared (`package.json`) | Verified Installed / Runtime | Notes |
| :--- | :--- | :--- | :--- |
| Node / npm / Bun | `engines.node >=22.12.0` | Node `v22.23.5` · npm `10.9.9` · Bun `1.4.5` | Both `package-lock.json` and `bun.lock` are frozen & valid |
| UI Framework | `react` / `react-dom` `^19.0.1` | `19.3.1` (`lucide-react` `0.546.0`) | React 19 SPA with `<ErrorBoundary>` |
| Build & Styling | `vite` `^8.3.0`, `tailwindcss` `^4.3.3` | Vite `8.4.0`, Tailwind CSS `4.3.5` | `@tailwindcss/vite` + `@vitejs/plugin-react` |
| TypeScript & Runner | `typescript` `^7.0.2`, `tsx` `^4.21.0` | TypeScript `7.0.2`, `tsx` `4.23.15` | Separate `tsconfig.json` (app) + `functions/tsconfig.json` (Workers) |
| Node Backend | `express` `^4.21.2`, `dotenv` `^17.2.3` | Express `4.22.3` | Port `3000` default; delegates `/api/*` to shared `apiEngine.ts` |
| Edge Runtime | `wrangler` `^4.170.0`, `@cloudflare/workers-types` `^5.20261129.1` | Wrangler `4.170.0` | `wrangler.toml` (`compatibility_date = "2026-11-29"`, optional `APP_STATE_KV`) |

---

## 4. Exact Pre-Freeze Repository File Inventory

Disk scan taken immediately prior to creating `07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md` (excluding `node_modules/`, `dist/`, `.wrangler/`, `.aistudio/`, `.playwright-cli/`):

- **Total Tracked Source/Doc/Asset Files:** **`263` files (`2,694,742` bytes)** *(+1 file after adding `07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md` = `264` workspace files)*:
  - `(root)`: `17` files (`166,934 B`) — includes `AGENTS.md`, `README.md`, `LICENSE`, `package.json`, `package-lock.json`, `bun.lock`, `server.ts`, `server.test.ts`, `vite.config.ts`, `tsconfig.json`, `wrangler.toml`, `index.html`, `metadata.json`, `.nvmrc`, `.node-version`, `.env.example`, `.gitignore`
  - `src/`: `118` files (`439,794 B`):
    - `(src-root)`: `5` files (`App.tsx` `693L`, `App.Config.ts` `893L`, `App.Config.test.ts` `313L`, `index.css`, `main.tsx`)
    - `components/`: `59` files (including `shared/ErrorBoundary.tsx`, `pageConfig.test.ts` `141L`, `entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}/*`, `trgpages/{SupportPage,windowsLight}/*`)
    - `core/`: `6` files (`apiEngine.ts` `633L`, `apiClient.ts` `195L`, `workspaceStore.ts` `340L`, `workspaceStore.test.ts`, `keyboard.ts`, `config.ts`)
    - `data/`: `4` files (`mockChats.ts` `264L`, `mockChats.test.ts`, `profileGenerator.ts` `326L`, `profileGenerator.test.ts`)
    - `entryPages/`: `4` files (`ChatsPage.tsx` `189L`, `InstagramEntryPage.tsx` `317L`, `WorkspacePage.tsx` `691L`, `index.ts` `15L`)
    - `globalAsset/`: `30` files (`index.ts` `145L`, `globalAsset.test.ts`, plus `entryPages/*` & `trgpages/*` media folders + `logo.webp` + `girl-{01..12}.jpg`)
    - `runner/`: `4` files (`entryRouting.tsx` `167L`, `entryPopup.tsx` `208L`, `entryRouting.test.ts`, `index.ts`)
    - `trgCore/`: `3` files (`TrgPageRenderer.tsx` `60L`, `trgRouting.ts` `175L`, `trgRouting.test.ts`)
    - `trgpages/`: `3` files (`SupportPage.tsx` `237L`, `windowsLight.tsx` `128L`, `index.ts` `10L`)
  - `functions/`: `4` files (`14,360 B`) — `tsconfig.json` (`16L`), `api/[[path]].ts` (`48L`), `api/kvStateStore.ts` (`58L`), `api/cloudflareApi.test.ts` (`313L`)
  - `public/`: `12` files (`1,428,271 B`) — `_headers`, `_routes.json`, `assets/aistudio/*` (excluded from `dist/` during build by `vite.config.ts`)
  - `docs/`: `48` files (`121,575 B`) — `8` governed folders (`docs/` + `api/`, `architecture/`, `development/`, `getting-started/`, `guides/`, `help/`, `reference/`)
  - `project/`: `15` files (`84,769 B`) — `4` governed folders (`project/` + `architecture/`, `changelog/`, `modules/`)
  - `notes/`: `49` files pre-freeze-07 (`439,039 B`) — `6` governed folders (`notes/` + `BASELINE/`, `PAGE-CONFIG-UPDATE/`, `CLOUDFLARE-PRODUCTION-UPDATE/`, `USA-GIRLS-PROFILE-UPDATE/`, `GLOBAL-APP-CONFIG-UPDATE/`)

---

## 5. Automated Test Suite Breakdown (`50 / 50` Passing Across `12` Suites)

| Test Suite File | Passed / Total | Verified Scope |
| :--- | :---: | :--- |
| `src/App.Config.test.ts` | `6 / 6` | `GLOBAL_APP_CONFIG.pages`, `resolveGlobalAppConfig()`, URL overrides, `validateAppConfigPatch()` guards |
| `src/components/pageConfig.test.ts` | `3 / 3` | JSON roundtrip, zero JSX/React/DOM imports, 1:1 default string parity & fallback resolvers (`5` pages) |
| `src/components/trgpages/SupportPage/trgPopup.test.ts` | `1 / 1` | `SUPPORT_TRG_POPUPS` prototype-safe lookup & fallback (`constructor` guard) |
| `src/components/trgpages/windowsLight/windowsLight.test.ts` | `3 / 3` | `windowsLight` background priority (`globalAsset` `/bg.*` -> remote URL) & metadata |
| `src/core/workspaceStore.test.ts` | `8 / 8` | Filter/tab/composer/task/mute/read/provider switching + runtime delay clamp/formatting |
| `src/data/mockChats.test.ts` | `4 / 4` | Chat search, `All`/`Unread`/`Groups`/`Communities` filters, null-safe `getActiveChat`, timelines |
| `src/data/profileGenerator.test.ts` | `5 / 5` | `10,000` unique USA girl names, deterministic seeding, `direct`/`all` scope & `randomuser.me` parser |
| `src/globalAsset/globalAsset.test.ts` | `3 / 3` | Asset registry completeness, path resolution on disk, `12` valid JPEG girl avatars |
| `src/runner/entryRouting.test.ts` | `2 / 2` | `resolveEntryPageId` & `buildEntryPopupConfig` with `App.Config` popup overrides |
| `src/trgCore/trgRouting.test.ts` | `2 / 2` | `resolveTargetPage` & `resolveTargetByTrigger` mappings and safe fallbacks |
| `server.test.ts` | `9 / 9` | Express HTTP API routes, `/api/config` (`pages` persistence + `400` validation), profiles, messages, tasks, `OPTIONS`/`HEAD` |
| `functions/api/cloudflareApi.test.ts` | `4 / 4` | Cloudflare Pages `onRequest`, `APP_STATE_KV` cross-isolate persistence (`pages` included), KV failure resilience, `OPTIONS`/`HEAD` |

---

## 6. Authoritative Architecture & Continuation Contracts

### A. 5-Page Entry / Target Registry & `page.config.tsx` Links
Every page is isolated to its own component directory (`0` cross-page imports) and owns a pure-JSON `page.config.tsx` linked 1:1 into `GLOBAL_APP_CONFIG.pages` inside `src/App.Config.ts`:

| Page Group | Unique Page ID (`App.Config.ts`) | Route / Role | Orchestrator File | Component Root & `page.config.tsx` | Exported Constant & Resolver |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Entry | `facebook-messenger` | Default provider landing (`defaultView: 'chats'`) | `src/entryPages/ChatsPage.tsx` | `src/components/entryPages/ChatsPage/page.config.tsx` | `CHATS_PAGE_CONFIG` / `resolveChatsPageConfig()` |
| Entry | `instagram-direct` | Alternate provider landing | `src/entryPages/InstagramEntryPage.tsx` | `src/components/entryPages/InstagramEntryPage/page.config.tsx` | `INSTAGRAM_PAGE_CONFIG` / `resolveInstagramPageConfig()` |
| Entry | `workspace-control` | Task + Runtime & `App.Config` control (`?view=workspace`) | `src/entryPages/WorkspacePage.tsx` | `src/components/entryPages/WorkspacePage/page.config.tsx` | `WORKSPACE_PAGE_CONFIG` / `resolveWorkspacePageConfig()` |
| Target | `support-center` | Support routes (`support-help`, `support-privacy`, `support-account`) | `src/trgpages/SupportPage.tsx` | `src/components/trgpages/SupportPage/page.config.tsx` | `SUPPORT_PAGE_CONFIG` / `resolveSupportPageConfig()` |
| Target | `windows-light-page` | `DemoDesk` (`windows-light` — active default `Accept` target) | `src/trgpages/windowsLight.tsx` | `src/components/trgpages/windowsLight/page.config.tsx` | `WINDOWS_LIGHT_PAGE_CONFIG` / `resolveWindowsLightPageConfig()` |

### B. Root Config & Database-Ready Hydration Contract (`src/App.Config.ts`)
- **Schema & Top-Level Keys:** `APP_CONFIG_SCHEMA_VERSION = 1` with allowed top-level keys `['site', 'routing', 'popup', 'profiles', 'pages']` and allowed `pages` IDs `['facebook-messenger', 'instagram-direct', 'workspace-control', 'support-center', 'windows-light-page']`.
- **Defaults Currently Active:**
  - `site`: `appName: 'Messenger Clone'`, `defaultChatId: 4`
  - `routing`: `defaultView: 'chats'`, `activeEntryPageId: 'facebook-messenger'`, `activeTrgPageId: 'windows-light'`, `allowUrlOverride: true`, `autoTrgRouting: false`, `autoTrgRoutingDelayMs: 5000`
  - `popup`: `enabled: true`, `autoShowOnEntry: true`, `autoShowDelayMs: 2500`, `continueLabel: 'Continue'`, `showTargetSelector: true`, `showWorkspaceShortcut: true`
  - `profiles`: `defaultMode: 'auto'`, `defaultScope: 'all'`, `randomizeOnReload: true`, `apiTimeoutMs: 3000`
- **Hard Guardrails For Future Changes:**
  - Keep all `page.config.tsx` files **100% pure data** (no JSX, no `import React`, no DOM APIs, no functions) because `apiEngine.ts` -> `App.Config.ts` -> `page.config.tsx` is bundled into the Cloudflare Pages Worker (`functions/api/[[path]].ts`).
  - Keep `optional` `pageConfig` / `config` props on UI components with `?? DEFAULT_*` / `resolve*PageConfig()` fallbacks so isolated component renders never crash when props are omitted.

### C. Shared API Engine & Dual-Runtime Persistence (`src/core/apiEngine.ts`)
Both Node Express (`server.ts`, runtime `'express-node'`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`, runtime `'cloudflare-pages-functions'`) delegate `/api/*` to `createApiEngine(options)`:
- **Persistence Seam (`ApiStatePersistence`):** Express defaults to `storageMode: 'memory'`. Cloudflare Pages uses `APP_STATE_KV` (`createKvStateStore`, `storageMode: 'cloudflare-kv'`) when bound in Cloudflare / `wrangler.toml`, or cleanly degrades to `'memory'` without crashing on KV read/write errors. Future SQL/PostgreSQL/D1 database integration only needs an adapter implementing `ApiStatePersistence` (`load()` / `save(snapshot)`).
- **Verified Endpoints:**
  - `OPTIONS /api/*` (`204`), `HEAD /api/health` (`200`), `GET /api/health` (`{ ok, service, runtime, storageMode, timestamp }`)
  - `GET /api/config` -> `{ config }` · `PATCH /api/config` -> strict `validateAppConfigPatch()` (`400 INVALID_APP_CONFIG` on invalid key/type/bounds/blank string/`__proto__`)
  - `GET /api/chats` -> `{ chats, threadsByChatId, profileConfig }`
  - `POST /api/chats/profiles` (`mode`: `'default' | 'auto' | 'builtin'`, `scope`: `'direct' | 'all'`, `3000ms` `randomuser.me` timeout + automatic `'builtin-fallback'`)
  - `GET|POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, `PATCH /api/chats/:id/mute`
  - `GET|POST /api/workspace/tasks`, `PATCH /api/workspace/tasks/:id`
- **Payload & CORS Guards:** `100kb` payload limit (`413 PAYLOAD_TOO_LARGE`), malformed JSON (`400 INVALID_JSON`), positive integer ID checks (`400 INVALID_CHAT_ID` / `INVALID_TASK_ID`), plus `Cache-Control: no-store`.

### D. Cloudflare Pages Static & Routing Hygiene (`vite.config.ts` & `public/`)
- `vite.config.ts` copies deployable media from `src/assets` & `src/globalAsset` into `dist/`, excludes `.ts`/`.tsx`/`.mts`/`.cts`/`.d.ts`/`.map`/`.md`/`.gitkeep`, prunes empty folders, and removes `dist/assets/aistudio` so reference screenshots never ship.
- `public/_routes.json` scopes Workers strictly to `/api/*`; `public/_headers` enforces `X-Content-Type-Options: nosniff`, `Referrer-Policy`, immutable `/assets/*`, and `no-store` `/api/*`.

---

## 7. Non-Blocking Environment Facts & Resume Protocol

### Non-Blocking Environment Facts (Do Not Misread As Bugs)
1. **No `.git/` directory:** Expected in this sandboxed workspace; change tracking relies on `notes/`, `project/`, and `docs/`.
2. **`APP_STATE_KV` commented in `wrangler.toml`:** Intentional so `wrangler pages dev dist` works out of the box in `memory` mode without a real Cloudflare account KV ID; uncomment with a valid namespace ID when deploying persistent edge state.
3. **`vite.config.ts` `DISABLE_HMR` comment:** Preserved untouched per runtime environment constraints; ignore preview HMR WebSocket errors on port `3000`.
4. **Workspace Settings Rule (`AGENTS.md` Rule 2):** Configuration controls live inline inside `src/entryPages/WorkspacePage.tsx` (**Runtime & App.Config Control** card), never in a Settings modal dialog.

### How To Continue Safely From Baseline `07`
1. **Read First:** Read this file (`notes/BASELINE/07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md`), `/AGENTS.md`, and `/docs/index.md` before planning any change.
2. **Pre-Change Scope Lock:** Document the next update's audit, exact file Scope Lock, and phased roadmap inside a dedicated subfolder under `/notes/<UPDATE-NAME>/` before touching code.
3. **Mandatory Verification Gate After Changes:**
   - `npm run lint` (`0` errors across `tsconfig.json` and `functions/tsconfig.json`)
   - `npm test` (`50+ / 50+` passing)
   - `npm run cf:build` (verify clean `dist/` and `0` `node:` / React leaks in `.wrangler/functions-dist/index.js`)
   - Sync `/README.md`, `/AGENTS.md`, `/docs/**`, `/project/**`, and `/notes/**` (keeping `README.md` + `MANIFEST.md` in every governance directory).
