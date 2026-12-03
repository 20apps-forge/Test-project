# 10 — Production-Ready Verified Forensic Baseline Freeze (Active Authoritative Continuation Snapshot)

**Freeze Timestamp:** `2026-12-03T14:10:00-08:00`  
**Baseline Role:** **Active Authoritative Continuation Baseline (`Baseline 10`)** — supersedes `09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md` and prior `00_*`–`08_*` freezes (all preserved unmodified for audit history)  
**Project Name:** `Messenger Clone` (`/package.json` `messenger-clone`, `/metadata.json`, `/index.html`)  
**Completed Tracks:** `Baseline 01–09` + `Entry/Runner/Target` + `GLOBAL-APP-CONFIG-UPDATE (4/4)` + `USA-GIRLS-PROFILE-UPDATE (5/5)` + `CLOUDFLARE-PRODUCTION-UPDATE (4/4)` + `Developer Docs Engine` + `PAGE-CONFIG-UPDATE (4/4)` + `DATABASE-UPDATE Option-01 db0 (4/4)` + **`PRODUCTION-READY-UPDATE (6/6, 18/18 findings F-01–F-18 resolved)`**  
**VCS Status:** `.git/` is not initialized in this sandboxed workspace; canonical engineering governance, baseline snapshots, and phase ledgers live in `/AGENTS.md`, `/notes/`, `/project/`, and `/docs/`.

---

## 1. Verified Live Health Gate at Freeze (All Executed Directly From Disk)

| Verification Gate | Exact Live Command / Probe | Verified Result |
| :--- | :--- | :--- |
| **Dual TypeScript Lint** | `npm run lint` (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit`) | **Passed (`0` errors)** |
| **Automated Test Suite** | `npm test` (`tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts'`) | **Passed (`65 / 65` across `13` test suites, `0` failures)** |
| **Production Client + Worker Build** | `npm run cf:build` (`vite build && wrangler pages functions build --outdir=.wrangler/functions-dist`) | **Passed (`vite build` `532 ms` -> `22` clean `dist/` files; Worker `347,541 B`)** |
| **Worker Purity & Leak Check** | `.wrangler/functions-dist/index.js`, `src/core/db/{schema,sqlStateStore}.ts`, `functions/api/*`, `dist/` scan | **`0` `node:` imports, `0` React/JSX runtime leaks, `0` `.ts`/`.tsx`/`.gitkeep`/`aistudio` leaks** |
| **Lockfile Parity (`npm` + `Bun`)** | `npm ci --dry-run` & `bun install --frozen-lockfile --dry-run` | **Passed (`npm` up to date in `1s`; `bun` `11.00 ms`)** |
| **Dependency Security Audit** | `bun audit` | **Passed (`0` vulnerabilities across `308` packages)** |
| **Governance Folder Rule** | `README.md` + `MANIFEST.md` in every directory under `notes/`, `project/`, `docs/` | **Passed (`20 / 20` directories verified, `0` missing)** |
| **Markdown Link Integrity** | Relative link check across all `.md` files (`README.md`, `AGENTS.md`, `docs/`, `project/`, `notes/`) | **Passed (`135` `.md` files verified, `0` broken relative links)** |
| **Page Component Isolation** | Import scan across `src/components/{entryPages,trgpages}/<Page>/*` | **Passed (`0` cross-page component import violations)** |
| **Page Config Pure-JSON Parity** | `src/components/**/page.config.tsx` import/JSX/DOM scan + `pageConfig.test.ts` | **Passed (`5 / 5` files pure JSON: `0` imports, `0` JSX/React/DOM refs)** |
| **Live Express Production Probe (`sqlite`)** | `NODE_ENV=production DB_DRIVER=sqlite` (`GET /`, `GET /assets/*`, `HEAD /api/health`, `OPTIONS /api/config`, `GET /api/health`) | **Passed (`GET /` `200` `Cache-Control: no-store`; `/assets/*` `200` `public, max-age=31536000, immutable`; `HEAD` `200`; `OPTIONS` `204` `Allow: GET, POST, PATCH, DELETE, HEAD, OPTIONS`; `express-node`/`sqlite`/`storageHealthy: true`)** |
| **Live Cloudflare Pages Handler Probe** | `createPagesApiHandler()` (`GET /api/health`, `D1`/`Neon`/`KV`/`memory` suites) | **Passed (`200`, `cloudflare-pages-functions`/`storageHealthy: true`, `9 / 9` Worker tests)** |

---

## 2. Verified Delta Since Baseline `09` (`PRODUCTION-READY-UPDATE` `Phase 01` – `Phase 06`, `18 / 18` Findings Fixed)

All `6 / 6` phases of [`../PRODUCTION-READY-UPDATE/002-PHASE-ROADMAP.md`](../PRODUCTION-READY-UPDATE/002-PHASE-ROADMAP.md) completed under strict Scope Locks, resolving every finding (`F-01`–`F-18`) from [`../009-PRODUCTION-FORENSIC-AUDIT-REPORT.md`](../009-PRODUCTION-FORENSIC-AUDIT-REPORT.md):

| Phase | Findings Fixed | Exact Files Modified | Verified Runtime & Architectural Outcome |
| :-: | :---: | :--- | :--- |
| **Phase 01** | `F-01`, `F-03`, `F-04`, `F-06`, `F-07` | `src/core/db/{sqlStateStore,sqlStateStore.test}.ts`, `functions/api/{edgeDbAdapter,kvStateStore,cloudflareApi.test}.ts`, `src/core/apiEngine.ts` | Propagates SQL/KV write errors (`503 STORAGE_WRITE_FAILED`) with full in-memory rollback across all mutating routes; wraps SQL writes in `BEGIN IMMEDIATE` (SQLite) / `BEGIN` (Postgres) ... `COMMIT` with `ROLLBACK` on error, or `d1.batch(statements)` on Cloudflare D1; reconciles deleted rows (`DELETE FROM ... WHERE id NOT IN (...)`) and checks `schema_version <= APP_CONFIG_SCHEMA_VERSION`; caches read-only `GET` hydration (`hasHydratedFromPersistence`); probes live DB/KV connectivity via `persistence.ping()` on `GET`/`HEAD /api/health` (`storageHealthy`, `200`/`503`). |
| **Phase 02** | `F-02`, `F-05` | `src/core/db/{nodeDbAdapter,sqlStateStore.test}.ts`, `functions/api/{edgeDbAdapter,[[path]],cloudflareApi.test}.ts`, `src/core/apiEngine.ts`, `server.test.ts` | Replaces single non-pooled `pg.Client` with pooled `createPgPoolConnector` (`pg.Pool`, idle error guard, pinned `BEGIN`..`COMMIT`/`ROLLBACK` client, `pool.end()` disposal); replaces WebSocket `neon.Client` with stateless HTTP `createNeonHttpConnector` / `createNodeNeonHttpConnector` (`neon(url, { fullResults: true })` + atomic `sqlFn.transaction()`); serializes concurrent mutating requests via `withMutationLock` in `apiEngine.ts`. |
| **Phase 03** | `F-08`, `F-09`, `F-10` | `src/core/{apiEngine,apiClient}.ts`, `server.ts`, `functions/api/[[path]].ts`, `src/App.Config.ts`, `src/App.tsx`, `.env.example`, `wrangler.toml`, `src/App.Config.test.ts`, `server.test.ts`, `functions/api/cloudflareApi.test.ts` | Adds optional `API_AUTH_TOKEN` bearer/`X-Api-Key` guard (`401 UNAUTHORIZED`), per-IP sliding-window mutating rate limiter (`429 RATE_LIMITED`), strict JSON `Content-Type` validation (`415 UNSUPPORTED_MEDIA_TYPE`), and `Access-Control-Allow-Origin` (`CORS_ALLOWED_ORIGIN`); adds Express `trust proxy`, `nosniff`/`SAMEORIGIN`/`Referrer-Policy` headers, dead branch cleanup, and `SIGINT`/`SIGTERM` awaited DB pool disposal; sets `randomizeOnReload: false` default & protects persisted DB profile batches on reload; adds dynamic `setApiClientTimeoutMs` & `setApiAuthToken`. |
| **Phase 04** | `F-11`, `F-12`, `F-13`, `F-14` | `src/core/{config,workspaceStore,apiEngine,apiClient}.ts`, `src/core/db/{schema,sqlStateStore,sqlStateStore.test}.ts`, `src/App.tsx`, `src/entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}.tsx`, `src/trgpages/SupportPage.tsx`, `src/runner/entryRouting.tsx`, `src/trgCore/TrgPageRenderer.tsx`, `src/components/entryPages/ChatsPage/{layout/TopNav,sections/{ChatSidebar,ChatArea,ChatInfoPanel,ChatComposer}}.tsx`, `src/components/entryPages/InstagramEntryPage/ui/Avatar.tsx`, `src/core/workspaceStore.test.ts`, `server.test.ts` | Wires all 11 interactive controls across `TopNav`, `ChatSidebar`, `ChatArea`, `ChatInfoPanel`, `ChatComposer`, and `InstagramEntryPage`; wires header contact & `(i)` button to toggle desktop `ChatInfoPanel` and open mobile `<768px` drawer; adds Instagram `errorBanner`, mute toggle, and 3-stage `Avatar.fallbackSrc`; mounts `InstagramEntryPopup`, `WorkspaceEntryPopup`, and `SupportTrgPopup`; wires `fetchChatMessages`; persists `WorkspaceTask.details` (`workspace_tasks.details TEXT` + `400 INVALID_TASK_DETAILS`) and rolls back failed mute/task API calls. |
| **Phase 05** | `F-15`, `F-16` | `src/core/{apiEngine,apiClient,workspaceStore,workspaceStore.test}.ts`, `src/App.tsx`, `src/entryPages/{ChatsPage,WorkspacePage}.tsx`, `src/trgpages/windowsLight.tsx`, `src/trgCore/TrgPageRenderer.tsx`, `src/runner/entryRouting.tsx`, `server.test.ts` | Syncs `?view=&entry=&trg=&chat=` with `window.history.replaceState` & `popstate`; syncs `entryPopup.targetPageId` on `SET_TRG_PAGE`; unifies `ChatsEntryPopup` & `autoTrgRouting` timers (`disableAutoPopup`); adds `DELETE /api/workspace/tasks/:id` & rich `PATCH /api/workspace/tasks/:id` (`{ title?, status?, priority?, details? }`); adds inline task edit, priority toggle, delete & full runtime `App.Config` controls in `WorkspacePage`; wires `WindowsLightPage` `onDecision` action callback. |
| **Phase 06** | `F-17`, `F-18` | `index.html`, `metadata.json`, `server.ts`, `server.test.ts`, `README.md`, `docs/api/{http-and-edge-api,functions}.md`, `project/architecture/{server-and-api,state-and-routing}.md`, `project/changelog/phase-and-update-logs.md`, `notes/**` | Updates `index.html` & `metadata.json` description metadata; configures Express production `/assets` (`maxAge: '365d', immutable: true`), `dist/` (`maxAge: '1h'`), and SPA `index.html` fallback (`Cache-Control: no-store`); fixes stale `server.ts` line references in `notes/005-*`; synchronizes all docs with live source code and freezes `Baseline 10`. |

---

## 3. Exact Runtime Stack & Dependency Versions

| Layer | Declared (`package.json`) | Verified Installed / Runtime | Notes |
| :--- | :--- | :--- | :--- |
| Node / npm / Bun | `engines.node >=22.12.0` | Node `v22.23.5` · npm `10.9.9` · Bun `1.4.5` | Both `package-lock.json` and `bun.lock` are frozen & valid (`bun audit`: `0` vuln / `308` pkgs) |
| UI Framework | `react` / `react-dom` `^19.0.1` | React `19.3.1` (`lucide-react` `0.546.0`) | React 19 SPA with `<ErrorBoundary>` |
| Multi-DB & Drivers | `db0` `^0.4.2`, `pg` `^8.23.1`, `@neondatabase/serverless` `^1.2.2` | `db0` `0.4.2`, `pg` `8.23.1`, `@neondatabase/serverless` `1.2.2` | Built-in Node `node:sqlite`, pooled `pg.Pool`, stateless HTTP `neon()`, and Cloudflare `D1Database` (`d1.batch()`) |
| Build & Styling | `vite` `^8.3.0`, `tailwindcss` `^4.3.3` | Vite `8.4.0`, Tailwind CSS `4.3.5` | `@tailwindcss/vite` + `@vitejs/plugin-react` |
| TypeScript & Runner | `typescript` `^7.0.2`, `tsx` `^4.21.0` | TypeScript `7.0.2`, `tsx` `4.23.15` | Separate `tsconfig.json` (app) + `functions/tsconfig.json` (Workers) |
| Node Backend | `express` `^4.21.2`, `dotenv` `^17.2.3` | Express `4.22.3` | Port `3000` default; delegates `/api/*` to shared `apiEngine.ts` + `nodeDbAdapter.ts` |
| Edge Runtime | `wrangler` `^4.170.0`, `@cloudflare/workers-types` `^5.20261129.1` | Wrangler `4.170.0` | `wrangler.toml` (`compatibility_date = "2026-11-29"`, commented `[[d1_databases]]`, `[[kv_namespaces]]`, `[vars]`) |

---

## 4. Exact Repository File & Line-Count Inventory (`289` Tracked Workspace Files)

Disk scan taken directly from the workspace (excluding `node_modules/`, `dist/`, `.wrangler/`, `.aistudio/`, `.playwright-cli/`, `.git/`):

- **Total Tracked Source/Doc/Asset Files:** **`289` files (`~3.17 MB`)**:
  - `(root)`: `17` files (`199,316 B`) — `AGENTS.md`, `README.md`, `LICENSE`, `package.json`, `package-lock.json`, `bun.lock`, `server.ts` (`204L`), `server.test.ts` (`935L`), `vite.config.ts` (`116L`), `tsconfig.json`, `wrangler.toml` (`20L`), `index.html` (`30L`), `metadata.json` (`7L`), `.nvmrc`, `.node-version`, `.env.example` (`15L`), `.gitignore`
  - `src/`: `122` files (`544,753 B`):
    - `(src-root)`: `5` files (`App.tsx` `863L`, `App.Config.ts` `894L`, `App.Config.test.ts` `315L`, `index.css` `45L`, `main.tsx` `11L`)
    - `components/`: `59` files (`shared/ErrorBoundary.tsx`, `pageConfig.test.ts` `142L`, `entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}/*`, `trgpages/{SupportPage,windowsLight}/*`)
    - `core/`: `10` files (`apiEngine.ts` `996L`, `apiClient.ts` `268L`, `workspaceStore.ts` `358L`, `workspaceStore.test.ts` `251L`, `keyboard.ts`, `config.ts` `46L`, plus `db/{schema.ts (79L), sqlStateStore.ts (805L), nodeDbAdapter.ts (493L), sqlStateStore.test.ts (576L)}`)
    - `data/`: `4` files (`mockChats.ts` `265L`, `mockChats.test.ts`, `profileGenerator.ts` `327L`, `profileGenerator.test.ts`)
    - `entryPages/`: `4` files (`ChatsPage.tsx` `229L`, `InstagramEntryPage.tsx` `456L`, `WorkspacePage.tsx` `957L`, `index.ts`)
    - `globalAsset/`: `30` files (`index.ts` `146L`, `globalAsset.test.ts`, plus `entryPages/*` & `trgpages/*` media folders + `logo.webp` + `girl-{01..12}.jpg`)
    - `runner/`: `4` files (`entryRouting.tsx`, `entryPopup.tsx`, `entryRouting.test.ts`, `index.ts`)
    - `trgCore/`: `3` files (`TrgPageRenderer.tsx`, `trgRouting.ts`, `trgRouting.test.ts`)
    - `trgpages/`: `3` files (`SupportPage.tsx` `271L`, `windowsLight.tsx` `133L`, `index.ts`)
  - `functions/`: `5` files (`43,974 B`) — `tsconfig.json` (`17L`), `api/[[path]].ts` (`171L`), `api/edgeDbAdapter.ts` (`257L`), `api/kvStateStore.ts` (`64L`), `api/cloudflareApi.test.ts` (`879L`)
  - `public/`: `12` files (`1,428,271 B`) — `_headers`, `_routes.json`, `assets/aistudio/*` (excluded from `dist/` during build by `vite.config.ts`)
  - `docs/`: `48` files (`128,660 B`) — `8` governed folders (`docs/` + `api/`, `architecture/`, `development/`, `getting-started/`, `guides/`, `help/`, `reference/`)
  - `project/`: `15` files (`114,544 B`) — `4` governed folders (`project/` + `architecture/`, `changelog/`, `modules/`)
  - `notes/`: `70` files — `8` governed folders (`notes/` + `BASELINE/`, `PRODUCTION-READY-UPDATE/`, `DATABASE-UPDATE/`, `PAGE-CONFIG-UPDATE/`, `CLOUDFLARE-PRODUCTION-UPDATE/`, `USA-GIRLS-PROFILE-UPDATE/`, `GLOBAL-APP-CONFIG-UPDATE/`)

---

## 5. Automated Test Suite Breakdown (`65 / 65` Passing Across `13` Suites)

| Test Suite File | Passed / Total | Verified Scope |
| :--- | :---: | :--- |
| `src/App.Config.test.ts` | `6 / 6` | `GLOBAL_APP_CONFIG.pages`, `randomizeOnReload: false`, `resolveGlobalAppConfig()`, URL overrides, `validateAppConfigPatch()` guards |
| `src/components/pageConfig.test.ts` | `3 / 3` | JSON roundtrip, zero JSX/React/DOM imports, 1:1 default string parity & fallback resolvers (`5` pages) |
| `src/components/trgpages/SupportPage/trgPopup.test.ts` | `1 / 1` | `SUPPORT_TRG_POPUPS` prototype-safe lookup & fallback (`constructor` guard) |
| `src/components/trgpages/windowsLight/windowsLight.test.ts` | `3 / 3` | `windowsLight` background priority (`globalAsset` `/bg.*` -> remote URL) & metadata |
| `src/core/db/sqlStateStore.test.ts` | `5 / 5` | Zero `node:` imports, cold-restart SQLite persistence (`pages`, chats, messages, tasks + `details`), `ping()`, `schema_version` validation, stale-row `DELETE`s, `503` write error propagation, read-caching, `createPgPoolConnector` (`pg.Pool`) & `createNodeNeonHttpConnector` (`neon()` HTTP) `$1..$n` transactions |
| `src/core/workspaceStore.test.ts` | `8 / 8` | Filter/tab/composer/task (`details`, `UPDATE_TASK`, `DELETE_TASK`)/mute/read/provider switching, `SET_TRG_PAGE` popup `targetPageId` sync, `clampRuntimeDelayMs()`, and `formatRuntimeDisplay()` across all 6 storage modes |
| `src/data/mockChats.test.ts` | `4 / 4` | Chat search, `All`/`Unread`/`Groups`/`Communities` filters, null-safe `getActiveChat`, timelines |
| `src/data/profileGenerator.test.ts` | `5 / 5` | `10,000` unique USA girl names, deterministic seeding, `direct`/`all` scope & `randomuser.me` parser |
| `src/globalAsset/globalAsset.test.ts` | `3 / 3` | Asset registry completeness, path resolution on disk, `12` valid JPEG girl avatars |
| `src/runner/entryRouting.test.ts` | `2 / 2` | `resolveEntryPageId` & `buildEntryPopupConfig` with `App.Config` popup overrides |
| `src/trgCore/trgRouting.test.ts` | `2 / 2` | `resolveTargetPage` & `resolveTargetByTrigger` mappings and safe fallbacks |
| `server.test.ts` | `14 / 14` | Express HTTP API routes, `/api/config`, profiles, messages, tasks (`details`, `PATCH` fields/status cycle, `DELETE`), `OPTIONS`/`HEAD`, `resolveNodePersistence()`, cold-restart SQLite persistence, concurrent mutation serialization stress test, security/CORS/`415`/`401`/`429` guards, and `index.html`/Express static `Cache-Control` policy |
| `functions/api/cloudflareApi.test.ts` | `9 / 9` | Cloudflare Pages `onRequest`, `DB -> DATABASE_URL -> APP_STATE_KV -> memory` precedence, D1 `batch()` SQL & `APP_STATE_KV` persistence, stateless HTTP `createNeonPersistence`, `503` outage handling, and `API_AUTH_TOKEN`/`CORS_ALLOWED_ORIGIN`/`429` rate-limiting |

---

## 6. Authoritative Architecture, Multi-DB, API & UI Continuation Contracts

### A. 5-Page Entry / Target Registry & `page.config.tsx` Links
Every page is isolated to its own component directory (`0` cross-page imports) and owns a pure-JSON `page.config.tsx` linked 1:1 into `GLOBAL_APP_CONFIG.pages` inside `src/App.Config.ts`:

| Page Group | Unique Page ID (`App.Config.ts`) | Route / Role | Orchestrator File | Component Root & `page.config.tsx` | Exported Constant & Resolver |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Entry | `facebook-messenger` | Default provider landing (`defaultView: 'chats'`) | `src/entryPages/ChatsPage.tsx` | `src/components/entryPages/ChatsPage/page.config.tsx` | `CHATS_PAGE_CONFIG` / `resolveChatsPageConfig()` |
| Entry | `instagram-direct` | Alternate provider landing | `src/entryPages/InstagramEntryPage.tsx` | `src/components/entryPages/InstagramEntryPage/page.config.tsx` | `INSTAGRAM_PAGE_CONFIG` / `resolveInstagramPageConfig()` |
| Entry | `workspace-control` | Task CRUD + Runtime & `App.Config` control (`?view=workspace`) | `src/entryPages/WorkspacePage.tsx` | `src/components/entryPages/WorkspacePage/page.config.tsx` | `WORKSPACE_PAGE_CONFIG` / `resolveWorkspacePageConfig()` |
| Target | `support-center` | Support routes (`support-help`, `support-privacy`, `support-account`) | `src/trgpages/SupportPage.tsx` | `src/components/trgpages/SupportPage/page.config.tsx` | `SUPPORT_PAGE_CONFIG` / `resolveSupportPageConfig()` |
| Target | `windows-light-page` | `DemoDesk` (`windows-light` — active default `Accept` target) | `src/trgpages/windowsLight.tsx` | `src/components/trgpages/windowsLight/page.config.tsx` | `WINDOWS_LIGHT_PAGE_CONFIG` / `resolveWindowsLightPageConfig()` |

### B. Normalized 6-Table SQL Schema (`src/core/db/schema.ts` & `src/core/db/sqlStateStore.ts`)
1. `app_config` (`section TEXT PRIMARY KEY`, `schema_version INTEGER NOT NULL DEFAULT 1`, `value_json TEXT NOT NULL`, `updated_at TEXT NOT NULL`) — stores `site`, `routing`, `popup`, `profiles`
2. `page_configs` (`page_id TEXT PRIMARY KEY`, `schema_version INTEGER NOT NULL DEFAULT 1`, `config_json TEXT NOT NULL`, `updated_at TEXT NOT NULL`) — row-per-page JSON storage (zero `ALTER TABLE` needed for future pages)
3. `chats` (`id INTEGER PRIMARY KEY`, metadata + preview columns; deleted rows reconciled on save)
4. `chat_messages` (`id INTEGER NOT NULL`, `chat_id INTEGER NOT NULL`, `sort_order INTEGER NOT NULL`, `kind TEXT NOT NULL`, `date_label TEXT`, `time_label TEXT`, `text TEXT`, `sender TEXT`, `PRIMARY KEY (chat_id, id)`; deleted rows reconciled on save)
5. `workspace_tasks` (`id INTEGER PRIMARY KEY`, `title TEXT NOT NULL`, `linked_chat_id INTEGER`, `status TEXT NOT NULL`, `priority TEXT NOT NULL`, `details TEXT`, `updated_at TEXT NOT NULL`; includes safe `ALTER TABLE workspace_tasks ADD COLUMN details TEXT` migration in `ensureSchema()` and stale-row `DELETE` reconciliation)
6. `profile_state` (`id INTEGER PRIMARY KEY CHECK (id = 1)`, `mode TEXT NOT NULL`, `scope TEXT NOT NULL`, `source_used TEXT NOT NULL`, `seed INTEGER NOT NULL`, `updated_at TEXT NOT NULL`)

### C. Complete REST & Edge API Surface (`src/core/apiEngine.ts`)
All 12 endpoint handlers share `withMutationLock()` concurrency serialization, `hasHydratedFromPersistence` read-caching, `100kb` payload limit (`413 PAYLOAD_TOO_LARGE`), `Content-Type: application/json` enforcement (`415 UNSUPPORTED_MEDIA_TYPE`), optional `API_AUTH_TOKEN` verification (`401 UNAUTHORIZED`), per-IP mutating rate limiting (`429 RATE_LIMITED`), and `503 STORAGE_WRITE_FAILED` rollback on persistence write failure:
- `OPTIONS /api/*` -> `204 No Content` (`Allow: GET, POST, PATCH, DELETE, HEAD, OPTIONS`, `Access-Control-Allow-*`)
- `HEAD /api/health` & `GET /api/health` -> executes `persistence.ping()` (`SELECT 1 AS ok` / `kv.get`), returns `{ ok: storageHealthy, service, runtime, storageMode, storageHealthy, timestamp }` (`200` or `503`)
- `GET /api/config` & `PATCH /api/config` -> reads or validates/persists `GlobalAppConfig` (`site`, `routing`, `popup`, `profiles`, `pages`)
- `GET /api/chats` & `POST /api/chats/profiles` -> reads conversations/timelines or applies `default` / `auto` (`randomuser.me` + local fallback) / `builtin` USA Girls profiles
- `GET /api/chats/:id/messages` & `POST /api/chats/:id/messages` -> reads or appends thread message (`1..2000` chars)
- `PATCH /api/chats/:id/read` & `PATCH /api/chats/:id/mute` -> marks conversation read or toggles mute
- `GET /api/workspace/tasks`, `POST /api/workspace/tasks` (`{ title, linkedChatId?, details? }`), `PATCH /api/workspace/tasks/:id` (`{ title?, status?, priority?, details? }` or status cycle when body is empty), & `DELETE /api/workspace/tasks/:id` (`{ deletedId }`)

### D. Browser URL History Sync & Timer Coordination (`src/App.tsx`)
- When `appConfig.routing.allowUrlOverride` is `true`, `src/App.tsx` keeps `?view=&entry=&trg=&chat=` synchronized via `window.history.replaceState` and a `popstate` listener so browser refresh and Back/Forward buttons preserve the exact view, entry provider, target route, and active conversation.
- When `appConfig.routing.autoTrgRouting` is `true`, `ChatsPage` receives `disableAutoPopup={true}` so `ChatsEntryPopup` and `autoTrgRouting` timers never conflict.
- All configuration and operational controls reside inline inside `src/entryPages/WorkspacePage.tsx` (zero Settings modal dialogs, per `/AGENTS.md` Rule 2.1).

---

## 7. How To Continue Safely From Baseline `10`

1. **Read First:** Read this file (`notes/BASELINE/10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md`), `/AGENTS.md`, and `/docs/index.md` before planning any new feature or fix.
2. **Pre-Change Scope Lock:** Document any new update's audit, exact file Scope Lock, and phased roadmap inside `/notes/` before modifying source files.
3. **Hard Guardrails to Preserve:**
   - Keep `src/App.Config.ts`, all `page.config.tsx`, `src/core/apiEngine.ts`, and `src/core/db/{schema,sqlStateStore}.ts` **100% Web Standard** (`0` `node:` imports, `0` JSX/DOM APIs).
   - Keep Node-only DB drivers (`node:sqlite`, `pg`, `node:fs`, `node:path`) strictly inside `src/core/db/nodeDbAdapter.ts`.
   - Maintain strict page component isolation (`0` cross-page imports across `src/components/{entryPages,trgpages}/<Page>/`).
4. **Mandatory Verification Gate After Any Code Change:**
   - `npm run lint` (`0` errors across `tsconfig.json` and `functions/tsconfig.json`)
   - `npm test` (`65+ / 65+` passing across `13+` suites)
   - `npm run cf:build` (verify clean `dist/` and `0` `node:` / React leaks in `.wrangler/functions-dist/index.js`)
   - `npm ci --dry-run` + `bun install --frozen-lockfile --dry-run` + `bun audit` (`0` vulnerabilities)
   - Sync `/README.md`, `/AGENTS.md`, `/docs/**`, `/project/**`, and `/notes/**` (`20/20` governance directories with `README.md` + `MANIFEST.md` and `0` broken links).
