# 08 — Multi-Database & Dual-Runtime Verified Forensic Baseline Freeze (Active Authoritative Continuation Snapshot)

**Freeze Timestamp:** `2026-12-03T10:52:00-08:00`  
**Baseline Role:** **Active Authoritative Continuation Baseline** (supersedes `07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md` and prior `00_*`–`06_*` freezes, which remain immutable for audit history)  
**Project Name:** `Messenger Clone` (`/package.json` `messenger-clone`, `/metadata.json`, `/index.html`)  
**VCS Status:** `.git/` is not initialized in this workspace; canonical project governance, baselines, and phase ledgers live in `/AGENTS.md`, `/notes/`, `/project/`, and `/docs/`.

---

## 1. Verified Pre-Freeze Health Gate (All Executed Live From Current Disk State)

| Verification Gate | Exact Live Command / Check | Verified Result |
| :--- | :--- | :--- |
| **Dual TypeScript Lint** | `npm run lint` (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit`) | **Passed (`0` errors)** |
| **Automated Test Suite** | `npm test` (`tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts'`) | **Passed (`58 / 58` across `13` test files, `3,962.28 ms`)** |
| **Production Client + Worker Build** | `npm run cf:build` (`vite build && wrangler pages functions build --outdir=.wrangler/functions-dist`) | **Passed (`vite build` `654 ms` -> `22` clean `dist/` files; Worker `357,740 B`)** |
| **Worker Purity & Leak Check** | `.wrangler/functions-dist/index.js`, `src/core/db/{schema,sqlStateStore}.ts`, `functions/api/*`, `dist/` scan | **`0` `node:` imports, `0` React/JSX runtime leaks, `0` `.ts`/`.tsx`/`.gitkeep`/`aistudio` leaks** |
| **Lockfile Parity (`npm` + `Bun`)** | `npm ci --dry-run` & `bun install --frozen-lockfile --dry-run` | **Passed (`npm` up to date in `1s`; `bun` `10.00 ms`)** |
| **Dependency Security Audit** | `bun audit` | **Passed (`0` vulnerabilities across `308` packages)** |
| **Governance Folder Rule** | `README.md` + `MANIFEST.md` in every directory under `notes/`, `project/`, `docs/` | **Passed (`19 / 19` directories verified, `0` missing)** |
| **Markdown Link Integrity** | Relative link check across all `.md` files (`README.md`, `AGENTS.md`, `docs/`, `project/`, `notes/`) | **Passed (`123` pre-freeze `.md` files verified, `0` broken relative links)** |
| **Page Component Isolation** | Import scan across `src/components/{entryPages,trgpages}/<Page>/*` | **Passed (`0` cross-page component import violations)** |
| **Page Config Pure-JSON Parity** | `src/components/**/page.config.tsx` import/JSX/DOM scan + `pageConfig.test.ts` | **Passed (`5 / 5` files pure JSON: `0` imports, `0` JSX/React/DOM refs)** |
| **Live Express Dev Probe (`memory`)** | `http://127.0.0.1:3000` (`GET /`, `HEAD /api/health`, `OPTIONS /api/config`, `GET /api/{health,config,chats}`) | **Passed (`200`, `200`, `204`, `express-node`/`memory`, `6` config keys / `5` `pages` keys, `9` chats)** |
| **Live Express Production Probe (`sqlite`)** | `NODE_ENV=production DB_DRIVER=sqlite SQLITE_PATH=/tmp/b08.sqlite tsx server.ts` | **Passed (`200`, `200`, `204`, `express-node`/`sqlite`) + prior Playwright cross-restart config & task persistence verified** |
| **Live Cloudflare Pages Dev Probe (`cloudflare-d1`)** | `wrangler pages dev dist --d1 DB=messenger-db` (`GET /`, `HEAD /api/health`, `OPTIONS /api/config`, `GET /api/{health,config,chats}`) | **Passed (`200`, `200`, `204`, `cloudflare-pages-functions`/`cloudflare-d1`, `6` config keys / `5` `pages` keys, `9` chats)** |

---

## 2. Verified Delta Since Baseline `07` (`2026-12-03T08:10` -> `2026-12-03T10:52`)

All `4 / 4` phases of [`../DATABASE-UPDATE/002-PHASE-ROADMAP.md`](../DATABASE-UPDATE/002-PHASE-ROADMAP.md) (**Option-01 `db0` Multi-Database Integration**) completed cleanly under strict Scope Locks with zero regressions:

| Phase | Scope Focus | Files Created / Updated | Verified Runtime Outcome |
| :-: | :--- | :--- | :--- |
| **Phase 01** | `db0` Dependencies, Normalized SQL Schema & Telemetry Types | Added `db0@^0.4.2`, `pg@^8.23.1`, `@neondatabase/serverless@^1.2.2`, `@types/pg@^8.23.1` (`package-lock.json` & `bun.lock` synced); created `src/core/db/{schema,sqlStateStore,sqlStateStore.test}.ts`; extended `ApiStorageMode` (`apiEngine.ts`) & `formatRuntimeDisplay()` (`apiClient.ts`) | Edge/Node-safe parameterized `db0` repository across 6 normalized tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`), serialized write queue, schema-free future `page_configs` rows, and corrupt JSON recovery (`3/3` tests, `0` `node:` imports) |
| **Phase 02** | Node.js / VPS / cPanel Multi-DB Auto-Connector | Created `src/core/db/nodeDbAdapter.ts`; wired `resolveNodePersistence()` + `httpServer.on('close')` cleanup into `server.ts`; updated `.env.example`; added cold-restart SQLite & env validation tests in `server.test.ts` (`+2`) | Auto-selects built-in zero-C++ `node:sqlite`, `pg` (`+PG_SSL`), `neon`, or `memory` while preserving test/zero-config defaults (`11/11` tests in `server.test.ts`) |
| **Phase 03** | Cloudflare Pages Functions Edge Connector (`D1` + `Neon/Postgres` + `KV`) | Created edge-safe `functions/api/edgeDbAdapter.ts`; updated `functions/api/[[path]].ts` & `wrangler.toml`; added D1/Neon/Precedence/Outage tests in `cloudflareApi.test.ts` (`+3`) | Resolves edge persistence safely in order `DB (D1) -> DATABASE_URL (Neon) -> APP_STATE_KV -> memory` with `WeakMap`/`Map` caching and graceful fallback (`7/7` tests, `0` `node:` imports) |
| **Phase 04** | Telemetry Verification, Dual-Runtime E2E & Full Docs Sync | Updated `src/core/workspaceStore.test.ts`; synced `/README.md`, `/AGENTS.md`, `/docs/**`, `/project/**`, `/notes/**` | Verified `formatRuntimeDisplay()` across all 6 storage labels (`8/8`), Playwright E2E Express SQLite restart persistence & Wrangler D1 telemetry (`overflowX: 0`, `0` console errors), and `0` broken links across docs |

---

## 3. Exact Runtime Stack & Dependency Versions

| Layer | Declared (`package.json`) | Verified Installed / Runtime | Notes |
| :--- | :--- | :--- | :--- |
| Node / npm / Bun | `engines.node >=22.12.0` | Node `v22.23.5` · npm `10.9.9` · Bun `1.4.5` | Both `package-lock.json` and `bun.lock` are frozen & valid (`bun audit`: `0` vuln / `308` pkgs) |
| UI Framework | `react` / `react-dom` `^19.0.1` | React `19.3.1` (`lucide-react` `0.546.0`) | React 19 SPA with `<ErrorBoundary>` |
| Multi-DB & Drivers | `db0` `^0.4.2`, `pg` `^8.23.1`, `@neondatabase/serverless` `^1.2.2` | `db0` `0.4.2`, `pg` `8.23.1`, `@neondatabase/serverless` `1.2.2` | Built-in Node `node:sqlite` + Cloudflare `D1Database` need zero extra drivers; `pg` & Neon cover Postgres; `0` native C++ build deps |
| Build & Styling | `vite` `^8.3.0`, `tailwindcss` `^4.3.3` | Vite `8.4.0`, Tailwind CSS `4.3.5` | `@tailwindcss/vite` + `@vitejs/plugin-react` |
| TypeScript & Runner | `typescript` `^7.0.2`, `tsx` `^4.21.0` | TypeScript `7.0.2`, `tsx` `4.23.15` | Separate `tsconfig.json` (app) + `functions/tsconfig.json` (Workers) |
| Node Backend | `express` `^4.21.2`, `dotenv` `^17.2.3` | Express `4.22.3` | Port `3000` default; delegates `/api/*` to shared `apiEngine.ts` + `nodeDbAdapter.ts` |
| Edge Runtime | `wrangler` `^4.170.0`, `@cloudflare/workers-types` `^5.20261129.1` | Wrangler `4.170.0` | `wrangler.toml` (`compatibility_date = "2026-11-29"`, commented `[[d1_databases]]` & `[[kv_namespaces]]`) |

---

## 4. Exact Pre-Freeze Repository File Inventory

Disk scan taken immediately prior to creating `08_DATABASE_VERIFIED_BASELINE_FREEZE.md` (excluding `node_modules/`, `dist/`, `.wrangler/`, `.aistudio/`, `.playwright-cli/`, `.git/`):

- **Total Tracked Source/Doc/Asset Files:** **`277` files (`2,857,260` bytes)** *(+1 file after creating `08_DATABASE_VERIFIED_BASELINE_FREEZE.md` = `278` workspace files)*:
  - `(root)`: `17` files (`188,196 B`) — `AGENTS.md`, `README.md`, `LICENSE`, `package.json` (`52L`), `package-lock.json`, `bun.lock`, `server.ts` (`164L`), `server.test.ts` (`677L`), `vite.config.ts` (`116L`), `tsconfig.json`, `wrangler.toml` (`16L`), `index.html`, `metadata.json`, `.nvmrc`, `.node-version`, `.env.example` (`11L`), `.gitignore`
  - `src/`: `122` files (`472,277 B`):
    - `(src-root)`: `5` files (`App.tsx` `694L`, `App.Config.ts` `894L`, `App.Config.test.ts` `314L`, `index.css` `45L`, `main.tsx` `11L`)
    - `components/`: `59` files (`shared/ErrorBoundary.tsx`, `pageConfig.test.ts` `142L`, `entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}/*`, `trgpages/{SupportPage,windowsLight}/*`)
    - `core/`: `10` files (`apiEngine.ts` `640L`, `apiClient.ts` `202L`, `workspaceStore.ts` `341L`, `workspaceStore.test.ts` `233L`, `keyboard.ts`, `config.ts`, plus `db/{schema.ts (78L), sqlStateStore.ts (450L), nodeDbAdapter.ts (201L), sqlStateStore.test.ts (230L)}`)
    - `data/`: `4` files (`mockChats.ts` `265L`, `mockChats.test.ts`, `profileGenerator.ts` `327L`, `profileGenerator.test.ts`)
    - `entryPages/`: `4` files (`ChatsPage.tsx` `190L`, `InstagramEntryPage.tsx` `318L`, `WorkspacePage.tsx` `692L`, `index.ts`)
    - `globalAsset/`: `30` files (`index.ts` `146L`, `globalAsset.test.ts`, plus `entryPages/*` & `trgpages/*` media folders + `logo.webp` + `girl-{01..12}.jpg`)
    - `runner/`: `4` files (`entryRouting.tsx` `168L`, `entryPopup.tsx` `209L`, `entryRouting.test.ts`, `index.ts`)
    - `trgCore/`: `3` files (`TrgPageRenderer.tsx` `61L`, `trgRouting.ts` `176L`, `trgRouting.test.ts`)
    - `trgpages/`: `3` files (`SupportPage.tsx` `238L`, `windowsLight.tsx` `129L`, `index.ts`)
  - `functions/`: `5` files (`28,830 B`) — `tsconfig.json` (`17L`), `api/[[path]].ts` (`114L`), `api/edgeDbAdapter.ts` (`93L`), `api/kvStateStore.ts` (`59L`), `api/cloudflareApi.test.ts` (`605L`)
  - `public/`: `12` files (`1,428,271 B`) — `_headers`, `_routes.json`, `assets/aistudio/*` (excluded from `dist/` during build by `vite.config.ts`)
  - `docs/`: `48` files (`127,235 B`) — `8` governed folders (`docs/` + `api/`, `architecture/`, `development/`, `getting-started/`, `guides/`, `help/`, `reference/`)
  - `project/`: `15` files (`94,920 B`) — `4` governed folders (`project/` + `architecture/`, `changelog/`, `modules/`)
  - `notes/`: `58` files pre-freeze-08 (`517,531 B`) — `7` governed folders (`notes/` + `BASELINE/`, `DATABASE-UPDATE/`, `PAGE-CONFIG-UPDATE/`, `CLOUDFLARE-PRODUCTION-UPDATE/`, `USA-GIRLS-PROFILE-UPDATE/`, `GLOBAL-APP-CONFIG-UPDATE/`)

---

## 5. Automated Test Suite Breakdown (`58 / 58` Passing Across `13` Suites)

| Test Suite File | Passed / Total | Verified Scope |
| :--- | :---: | :--- |
| `src/App.Config.test.ts` | `6 / 6` | `GLOBAL_APP_CONFIG.pages`, `resolveGlobalAppConfig()`, URL overrides, `validateAppConfigPatch()` guards |
| `src/components/pageConfig.test.ts` | `3 / 3` | JSON roundtrip, zero JSX/React/DOM imports, 1:1 default string parity & fallback resolvers (`5` pages) |
| `src/components/trgpages/SupportPage/trgPopup.test.ts` | `1 / 1` | `SUPPORT_TRG_POPUPS` prototype-safe lookup & fallback (`constructor` guard) |
| `src/components/trgpages/windowsLight/windowsLight.test.ts` | `3 / 3` | `windowsLight` background priority (`globalAsset` `/bg.*` -> remote URL) & metadata |
| `src/core/db/sqlStateStore.test.ts` | `3 / 3` | Zero `node:` imports in `schema.ts`/`sqlStateStore.ts`, cold-restart SQLite persistence (`pages`, chats, messages, tasks), schema-free future `page_configs` rows, corrupt JSON & broken-DB resilience |
| `src/core/workspaceStore.test.ts` | `8 / 8` | Filter/tab/composer/task/mute/read/provider switching, `clampRuntimeDelayMs()`, and `formatRuntimeDisplay()` across `cloudflare-kv`, `cloudflare-d1`, `sqlite`, `postgresql`, `memory`, and offline |
| `src/data/mockChats.test.ts` | `4 / 4` | Chat search, `All`/`Unread`/`Groups`/`Communities` filters, null-safe `getActiveChat`, timelines |
| `src/data/profileGenerator.test.ts` | `5 / 5` | `10,000` unique USA girl names, deterministic seeding, `direct`/`all` scope & `randomuser.me` parser |
| `src/globalAsset/globalAsset.test.ts` | `3 / 3` | Asset registry completeness, path resolution on disk, `12` valid JPEG girl avatars |
| `src/runner/entryRouting.test.ts` | `2 / 2` | `resolveEntryPageId` & `buildEntryPopupConfig` with `App.Config` popup overrides |
| `src/trgCore/trgRouting.test.ts` | `2 / 2` | `resolveTargetPage` & `resolveTargetByTrigger` mappings and safe fallbacks |
| `server.test.ts` | `11 / 11` | Express HTTP API routes, `/api/config` (`pages` persistence + `400` validation), profiles, messages, tasks, `OPTIONS`/`HEAD`, `resolveNodePersistence()`, and cold-restart SQLite persistence |
| `functions/api/cloudflareApi.test.ts` | `7 / 7` | Cloudflare Pages `onRequest`, `DB -> DATABASE_URL -> APP_STATE_KV -> memory` precedence, mocked D1 SQL & `APP_STATE_KV` cross-isolate persistence, zero `node:` guard, and outage resilience |

---

## 6. Authoritative Architecture, Multi-DB & Continuation Contracts

### A. 5-Page Entry / Target Registry & `page.config.tsx` Links
Every page is isolated to its own component directory (`0` cross-page imports) and owns a pure-JSON `page.config.tsx` linked 1:1 into `GLOBAL_APP_CONFIG.pages` inside `src/App.Config.ts`:

| Page Group | Unique Page ID (`App.Config.ts`) | Route / Role | Orchestrator File | Component Root & `page.config.tsx` | Exported Constant & Resolver |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Entry | `facebook-messenger` | Default provider landing (`defaultView: 'chats'`) | `src/entryPages/ChatsPage.tsx` | `src/components/entryPages/ChatsPage/page.config.tsx` | `CHATS_PAGE_CONFIG` / `resolveChatsPageConfig()` |
| Entry | `instagram-direct` | Alternate provider landing | `src/entryPages/InstagramEntryPage.tsx` | `src/components/entryPages/InstagramEntryPage/page.config.tsx` | `INSTAGRAM_PAGE_CONFIG` / `resolveInstagramPageConfig()` |
| Entry | `workspace-control` | Task + Runtime & `App.Config` control (`?view=workspace`) | `src/entryPages/WorkspacePage.tsx` | `src/components/entryPages/WorkspacePage/page.config.tsx` | `WORKSPACE_PAGE_CONFIG` / `resolveWorkspacePageConfig()` |
| Target | `support-center` | Support routes (`support-help`, `support-privacy`, `support-account`) | `src/trgpages/SupportPage.tsx` | `src/components/trgpages/SupportPage/page.config.tsx` | `SUPPORT_PAGE_CONFIG` / `resolveSupportPageConfig()` |
| Target | `windows-light-page` | `DemoDesk` (`windows-light` — active default `Accept` target) | `src/trgpages/windowsLight.tsx` | `src/components/trgpages/windowsLight/page.config.tsx` | `WINDOWS_LIGHT_PAGE_CONFIG` / `resolveWindowsLightPageConfig()` |

### B. Root Config & Schema-Free Future Page Contract (`src/App.Config.ts` + `src/core/db/`)
- **Config Schema:** `APP_CONFIG_SCHEMA_VERSION = 1` with allowed top-level keys `['site', 'routing', 'popup', 'profiles', 'pages']` and registered `pages` IDs `['facebook-messenger', 'instagram-direct', 'workspace-control', 'support-center', 'windows-light-page']`.
- **SQL Multi-DB Tables (`src/core/db/schema.ts` & `sqlStateStore.ts`):**
  1. `app_config` (`section TEXT PRIMARY KEY`, `value_json TEXT NOT NULL`, `updated_at`) — stores `site`, `routing`, `popup`, `profiles`
  2. `page_configs` (`page_id TEXT PRIMARY KEY`, `config_json TEXT NOT NULL`, `updated_at`) — stores per-page JSON per `pageId` row so future pages require **zero `ALTER TABLE` SQL migrations**
  3. `chats` (`id INTEGER PRIMARY KEY`, metadata + preview columns)
  4. `chat_messages` (`id INTEGER`, `chat_id INTEGER`, `sort_order`, `kind`, `date_label`, `time_label`, `text`, `sender`)
  5. `workspace_tasks` (`id INTEGER PRIMARY KEY`, `title`, `linked_chat_id`, `status`, `priority`)
  6. `profile_state` (`id INTEGER PRIMARY KEY`, `mode`, `scope`, `source_used`, `seed`, `updated_at`)
- **Hard Guardrails For Future Changes:**
  - Keep `src/App.Config.ts`, all `page.config.tsx`, `src/core/apiEngine.ts`, and `src/core/db/{schema,sqlStateStore}.ts` **100% Web Standard** (zero `node:` built-ins, zero JSX/DOM APIs) because they bundle directly into Cloudflare Pages Workers.
  - Keep Node-only DB imports (`node:sqlite`, `pg`, `node:fs`, `node:path`) strictly inside `src/core/db/nodeDbAdapter.ts` (consumed only by `server.ts`).
  - Keep `pageConfig` / `config` props optional across UI components with 1:1 `resolve*PageConfig()` defaults so isolated components never crash when rendered without overrides.

### C. Shared API Engine & Dual-Runtime Multi-DB Resolution
Both Node Express (`server.ts`, runtime `'express-node'`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`, runtime `'cloudflare-pages-functions'`) delegate `/api/*` to `createApiEngine(options)`:
- **Node.js / VPS / cPanel Resolution (`resolveNodePersistence()`):**
  - `DB_DRIVER=neon` + `DATABASE_URL` (`postgres://` / `postgresql://`) -> `@neondatabase/serverless` (`storageMode: 'postgresql'`)
  - `DB_DRIVER=postgresql` or `DATABASE_URL` -> `pg` Pool (`+PG_SSL`, `storageMode: 'postgresql'`)
  - `DB_DRIVER=sqlite` or `SQLITE_PATH` -> native Node `22+` `node:sqlite` (`storageMode: 'sqlite'`, recursive parent dir creation)
  - Unconfigured or `DB_DRIVER=memory` -> `'memory'` (HTTP `startServer` also cleans up DB handles on `httpServer.on('close')`)
- **Cloudflare Pages Functions Resolution (`createPagesApiHandler()`):**
  - Strictly prioritized: `DB` (`D1Database` -> `'cloudflare-d1'`) -> `DATABASE_URL` (`@neondatabase/serverless` -> `'postgresql'`) -> `APP_STATE_KV` (`KVNamespace` -> `'cloudflare-kv'`) -> `'memory'`, with per-binding `WeakMap`/`Map` engine caching and safe non-crashing fallbacks on outage or invalid config.
- **Verified Endpoints & Telemetry:**
  - `OPTIONS /api/*` (`204`), `HEAD /api/health` (`200`), `GET /api/health` (`{ ok, service, runtime, storageMode, timestamp }`)
  - `GET /api/config`, `PATCH /api/config` (`400 INVALID_APP_CONFIG`), `GET /api/chats`, `POST /api/chats/profiles`, `GET|POST /api/chats/:id/messages`, `PATCH /api/chats/:id/{read,mute}`, `GET|POST /api/workspace/tasks`, `PATCH /api/workspace/tasks/:id`.
  - Workspace runtime card (`src/entryPages/WorkspacePage.tsx`) displays `formatRuntimeDisplay()` badges cleanly (`Express Node.js` / `Cloudflare Pages Functions` + `Storage: SQLite (Node)` / `PostgreSQL` / `Cloudflare D1` / `Cloudflare KV` / `In-Memory`).

### D. Cloudflare Pages Static & Routing Hygiene (`vite.config.ts` & `public/`)
- `vite.config.ts` copies deployable media from `src/assets` & `src/globalAsset` into `dist/`, excludes `.ts`/`.tsx`/`.mts`/`.cts`/`.d.ts`/`.map`/`.md`/`.gitkeep`, prunes empty folders, and removes `dist/assets/aistudio`.
- `public/_routes.json` scopes Workers strictly to `/api/*`; `public/_headers` enforces security and `Cache-Control` headers.

---

## 7. Non-Blocking Environment Facts & Resume Protocol

### Non-Blocking Environment Facts (Do Not Misread As Bugs)
1. **No `.git/` directory:** Expected in this sandboxed workspace; change tracking relies on `notes/`, `project/`, and `docs/`.
2. **Commented Bindings in `wrangler.toml` & `.env.example`:** Intentional so zero-config `npm run dev` and `wrangler pages dev dist` boot in `memory` mode cleanly without needing external database credentials; enable `DB_DRIVER`/`SQLITE_PATH`/`DATABASE_URL` in `.env` or uncomment `[[d1_databases]]` / `[[kv_namespaces]]` in `wrangler.toml` when deploying persistent storage.
3. **Why `functions/api/edgeDbAdapter.ts` wraps `D1Database` directly instead of `db0/connectors/cloudflare-d1`:** `db0`'s built-in D1 connector dynamically imports `"cloudflare:workers"` (`getCloudflareBinding`), which bypasses `context.env.DB` and fails in Node tests. Wrapping `context.env.DB` in `createD1InstanceConnector` solves both unit tests and live `wrangler pages dev`.
4. **`vite.config.ts` `DISABLE_HMR` comment & Workspace No-Modal Rule:** Preserved untouched per runtime and `/AGENTS.md` Rule 2; all runtime & `App.Config` controls stay inline inside `src/entryPages/WorkspacePage.tsx`.

### How To Continue Safely From Baseline `08`
1. **Read First:** Read this file (`notes/BASELINE/08_DATABASE_VERIFIED_BASELINE_FREEZE.md`), `/AGENTS.md`, and `/docs/index.md` before planning any change.
2. **Pre-Change Scope Lock:** Document the next update's audit, exact file Scope Lock, and phased roadmap inside a dedicated subfolder under `/notes/<UPDATE-NAME>/` before touching code.
3. **Mandatory Verification Gate After Changes:**
   - `npm run lint` (`0` errors across `tsconfig.json` and `functions/tsconfig.json`)
   - `npm test` (`58+ / 58+` passing across `13+` suites)
   - `npm run cf:build` (verify clean `dist/` and `0` `node:` / React leaks in `.wrangler/functions-dist/index.js`)
   - `npm ci --dry-run` + `bun install --frozen-lockfile --dry-run` + `bun audit` (`0` vulnerabilities)
   - Sync `/README.md`, `/AGENTS.md`, `/docs/**`, `/project/**`, and `/notes/**` (keeping `README.md` + `MANIFEST.md` in every governance directory with `0` broken relative links).
