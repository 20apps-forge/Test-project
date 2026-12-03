# 008 — Full Application & Cloudflare Pages/Functions Forensic Audit, Scope Lock & Update Plan

**Created:** `2026-12-03T06:29:00-08:00`  
**Mode:** Read-Only Forensic Audit & Update Plan (`0` application code files edited)  
**Active Baseline Referenced:** `notes/BASELINE/04_FULL_FORENSIC_BASELINE_FREEZE.md` + `notes/006-CLOUDFLARE-PAGES-SETUP.md`  
**Execution Status:** Audited & Planned — **Awaiting Implementation Approval**

> **Executive Answer First:**
> 1. **Can we complete & harden Cloudflare Pages & Functions cleanly without breaking, removing, or disturbing any existing feature?** **Yes (`100%` possible).** Because `/src/core/apiEngine.ts` already decouples Web Standard `Request`/`Response` API logic from `/server.ts`, all remaining Cloudflare improvements (optional KV persistence on Workers, CI lockfile parity, `OPTIONS`/health metadata, Workspace runtime/`App.Config` controls, and governance doc sync) are purely additive and leave every existing page, chat thread, popup, USA Girls profile engine, `windowsLight` target, and local Express server (`port 3000`) untouched.
> 2. **Where will any new runtime/Cloudflare controls live?** Strictly inside **Task & Workspace Control (`/src/entryPages/WorkspacePage.tsx`)** and `/src/core/` — **never** inside a Settings modal (enforced by `/AGENTS.md` Rule 2.1).

---

# PART I — ENGLISH FORENSIC REPORT & SCOPE-LOCKED UPDATE PLAN (AI-Agent & Developer Reference)

## 1. Live Verification Snapshot (Executed Before Writing This Plan)

All findings below were verified directly against live files on disk and live CLI executions in this workspace:

| Check | Exact Command | Exact Verified Output |
| :--- | :--- | :--- |
| TypeScript Dual Lint | `npm run lint` | **Passed (`0` errors)** across `tsc --noEmit` (app) and `tsc -p functions/tsconfig.json --noEmit` (Workers) |
| Full Automated Test Suite | `npm test` | **41 / 41 Passed (`0` failed)** across `11` `.test.ts` files (`3,551.53 ms`) |
| Cloudflare Pages + Worker Build | `npm run cf:build` | **Passed (`668 ms` Vite build)** -> `22` files in `dist/` (`vendor-react` `404.37 kB`, `index.js` `133.37 kB`, `vendor-icons` `31.21 kB`, `index.css` `45.79 kB`, `index.html` `1.11 kB`); Worker compiled to `.wrangler/functions-dist/index.js` (`61,623 B`, **`0` `node:` imports**) |
| Lockfile Inspection | `ls -la package-lock.json yarn.lock pnpm-lock.yaml bun.lock` | `bun.lock` exists (`72,096 B`); **`package-lock.json`, `yarn.lock`, `pnpm-lock.yaml` are ALL absent** |
| Folder Manifest Governance | `find` across `notes/`, `project/`, `docs/` | All folders currently have `README.md` + `MANIFEST.md` (`docs/` = `48` files, `notes/` = `30` files pre-008, `project/` = `15` files) |
| Cross-Page Component Isolation | Import scan across `src/components/{entryPages,trgpages}/` | **`0` cross-page component import violations** |

---

## 2. Complete Application Forensic Inventory (Pages, Features, Functions, APIs, Modules & Manifests)

### 2.1 Pages (`src/entryPages/` & `src/trgpages/`)

| Layer | File Path | Exported Page ID / Component | Live Features Verified in Code |
| :--- | :--- | :--- | :--- |
| Root Entry | `src/main.tsx` | `<ErrorBoundary><App /></ErrorBoundary>` | Mounts app root with crash recovery fallback (`src/components/shared/ErrorBoundary.tsx`). |
| Orchestrator | `src/App.tsx` (`630` lines) | `App()` | Manages `workspaceReducer`, URL overrides (`?entry=&trg=&view=`), `/api/chats` + `/api/workspace/tasks` + `/api/config` boot hydration, auto-randomize on reload, one-shot `autoTrgRouting` timer (`lines 274–303`), `Escape` listener, `TopNav` isolation (`ChatsPage` only), `EntryPageRenderer`, `TrgPageRenderer`, `WorkspacePage`, and global `EntryPopup`. |
| Entry Page 1 | `src/entryPages/ChatsPage.tsx` (`179` lines) | `CHATS_ENTRY_PAGE_ID = 'facebook-messenger'`, `ChatsPage` | 3-column Facebook Messenger UI (`ChatSidebar`, `ChatArea`, `ChatInfoPanel`), dynamic favicon sync (`logo.webp`), auto-timed `ChatsEntryPopup` (`POPUP_CONFIG.autoShowDelayMs = 2500ms`), `Accept` direct target routing. |
| Entry Page 2 | `src/entryPages/InstagramEntryPage.tsx` (`310` lines) | `INSTAGRAM_ENTRY_PAGE_ID = 'instagram-direct'`, `InstagramEntryPage` | 2-column Direct inbox + thread UI, search, mobile toggle, Support popup triggers (`onOpenEntryPopup('instagram-support')`). |
| Entry Page 3 | `src/entryPages/WorkspacePage.tsx` (`435` lines) | `WORKSPACE_ENTRY_PAGE_ID = 'workspace-control'`, `WorkspacePage` | Non-modal **Task & Workspace Control**: switches `activeEntryPageId` & `activeTrgPageId`, triggers `EntryPopup` / direct Support view, controls **Mockup Chat Profiles** (`auto`/`builtin`/`default`, `direct`/`all`, `Shuffle Profiles`, `Reset Default`), creates/filters/cycles tasks, and jumps to linked chats. |
| Target Page 1 | `src/trgpages/SupportPage.tsx` (`229` lines) | `SUPPORT_TRG_PAGE_ID = 'support-center'`, `SupportPage` | Serves routes `support-help`, `support-privacy`, `support-account` (plus displays `windows-light` variant tab), help topic cards, and **Submit a Support Request** form saving tickets to `/api/workspace/tasks`. |
| Target Page 2 | `src/trgpages/windowsLight.tsx` (`119` lines) | `WINDOWS_LIGHT_TRG_PAGE_ID = 'windows-light-page'`, `WindowsLightPage` | Neutral `DemoDesk` light mockup target (`windows-light`), local `/bg.<ext>` override + remote fallback background (`object-cover object-top md:object-fill`), 2 compact `trgPopups` (`TopBannerTrgPopup`, `MainDialogTrgPopup`), and 2 `noticeModels` (`FloatingCardNoticeModel`, `BottomBarNoticeModel`). |

### 2.2 Core Engine, Config, Routing, Data, Popups & Assets

| Domain | Key Files & Symbols | Verified Responsibility |
| :--- | :--- | :--- |
| Global Config | `src/App.Config.ts` (`550` lines) | Single JSON-serializable config (`APP_CONFIG_SCHEMA_VERSION = 1`): `ENTRY_PAGE_IDS`, `PROVIDER_ENTRY_PAGE_IDS`, `TRG_PAGE_IDS`, `TRG_ROUTE_IDS`, `SITE_CONFIG`, `ROUTING_CONFIG` (`activeTrgPageId: 'windows-light'`, `autoTrgRouting: false`, `autoTrgRoutingDelayMs: 5000`), `POPUP_CONFIG`, `PROFILE_CONFIG_DEFAULTS`, `resolveGlobalAppConfig()`, `validateAppConfigPatch()`. |
| State & Keyboard | `src/core/workspaceStore.ts` (`341` lines), `config.ts`, `keyboard.ts` | `createInitialWorkspaceState()`, `workspaceReducer` (`28` actions), `resolveEscapeAction()` priority (`entryPopup` -> `inChatSearch` -> `searchQuery` -> return to `'chats'`). |
| Shared Web API Engine | `src/core/apiEngine.ts` (`502` lines) | Runtime-agnostic Web Standard (`Request`/`Response`) engine powering **11 endpoints/methods**: `GET /api/health`, `GET/PATCH /api/config`, `GET /api/chats`, `POST /api/chats/profiles`, `GET/POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, `PATCH /api/chats/:id/mute`, `GET/POST /api/workspace/tasks`, `PATCH /api/workspace/tasks/:id`, plus `100kb` payload limit & JSON `400`/`404`/`413`/`500` error envelopes. |
| Typed Client SDK | `src/core/apiClient.ts` (`145` lines) | `8000ms` `AbortController` wrapper `requestJson<T>()` + **11 exported functions**: `fetchAppConfig`, `updateAppConfig` *(unused)*, `fetchChats`, `applyChatProfiles`, `fetchChatMessages` *(unused)*, `sendChatMessage`, `markChatRead`, `toggleChatMute`, `fetchWorkspaceTasks`, `createWorkspaceTask`, `cycleWorkspaceTask`. |
| Local Server Adapter | `server.ts` (`133` lines) | `createApiApp()` (Express adapter forwarding `/api/*` to `createApiEngine({ runtimeLabel: 'express-node' })`) + `startServer()` (`vite.middlewares` in dev, `dist/` static SPA in prod on `0.0.0.0:3000`). |
| Cloudflare Worker Adapter | `functions/api/[[path]].ts` (`29` lines) | Catch-all `onRequest` Pages Function + testable `createPagesApiHandler()` delegating to `createApiEngine({ runtimeLabel: 'cloudflare-pages-functions' })`. |
| Data & Profiles | `src/data/mockChats.ts`, `src/data/profileGenerator.ts` | `9` baseline chats, `6` call records, `9` timelines, `filterChats`, `getActiveChat`, `getThreadItems`; `10,000` US female names, `generateUsaGirlIdentities`, `parseRandomUserResults` (HTTPS validated), `mergeIdentitiesWithBuiltinFallback`, `applyProfilesToChats`, `restoreDefaultChatProfiles`. |
| Runners & Popups | `src/runner/{entryRouting,entryPopup}.tsx`, `src/trgCore/{trgRouting,TrgPageRenderer}.tsx`, `src/components/{entryPages,trgpages}/*/entryPopup.tsx|trgPopup.tsx` | Entry switcher (`facebook-messenger` / `instagram-direct`), Target switcher (`support-center` / `windows-light-page`), `EntryPopup`, `ChatsEntryPopup`, `TopBannerTrgPopup`, `MainDialogTrgPopup`, plus standalone exported `InstagramEntryPopup`, `WorkspaceEntryPopup`, and `SupportTrgPopup`. |
| Media & Scaffolds | `src/globalAsset/index.ts`, `public/assets/aistudio/` | `GLOBAL_ASSET_REGISTRY` (`logo.webp`, `girl-01..12.jpg`), `getChatsAvatarPool`, `getPageAssets`, `getPageAssetMediaPath`; `23` `.gitkeep` empty scaffold folders cleanly pruned by `vite.config.ts` on build. |
| Test Suites (`41` tests) | `server.test.ts` (`8`), `App.Config.test.ts` (`4`), `profileGenerator.test.ts` (`5`), `mockChats.test.ts` (`4`), `workspaceStore.test.ts` (`6`), `cloudflareApi.test.ts` (`3`), `windowsLight.test.ts` (`3`), `globalAsset.test.ts` (`3`), `trgRouting.test.ts` (`2`), `entryRouting.test.ts` (`2`), `SupportPage/trgPopup.test.ts` (`1`) | **All `41 / 41` tests passing** under `npm test`. |

### 2.3 Governance Directories & Manifests (`notes/`, `project/`, `docs/`)

- `docs/` (`48` files, `8` directories): **Synchronized** Developer Documentation Suite (`41/41` tests, `cf:build`, `apiEngine.ts`, `functions/` documented; `coverage-and-qa-report.md` lists real limitations).
- `notes/` (`30` files before `008`): Tracks baseline freezes (`04_FULL_FORENSIC_BASELINE_FREEZE.md`), Cloudflare setup summary (`006-CLOUDFLARE-PAGES-SETUP.md`), and developer docs audit (`007-DEVELOPER-DOCS-AUDIT.md`). Minor drift noted in §3 below.
- `project/` (`15` files, `3` subfolders) + root `README.md` + `AGENTS.md`: **Severely out of sync** with live Cloudflare Pages & Functions, `App.Config.ts`, `windowsLight`, and current `41`-test suite (exact proof in §3).

---

## 3. Forensic Audit of Existing Cloudflare Setup & Verified Bugs / Missing Pieces / Mismatches

### 3.1 What Is Already Built & Verified Working for Cloudflare Pages & Functions
1. `src/core/apiEngine.ts`: Zero Node.js imports (`fs`, `path`, `express` absent); uses 100% Web Standard `Request`, `Response`, `URL`, `Headers`, `TextEncoder`, `AbortController`, `fetch`.
2. `functions/api/[[path]].ts` + `functions/tsconfig.json` + `functions/api/cloudflareApi.test.ts`: Catch-all `onRequest` compiles cleanly with `wrangler pages functions build` into `.wrangler/functions-dist/index.js` (`61,623 B`, `0` `node:` imports) and passes `3/3` Worker unit tests.
3. `public/_routes.json`: `{"version": 1, "include": ["/api/*"], "exclude": []}` restricts Worker invocations strictly to `/api/*`, serving static `dist/` assets directly from Cloudflare CDN edge.
4. `public/_headers`: Sets `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `immutable` cache on `/assets/*`, `86400s` cache on `/src/globalAsset/*`, and `no-store` on `/api/*` (while keeping iframe embedding intact without restrictive `X-Frame-Options`).
5. `vite.config.ts` (`lines 52–83`, `88–100`): `copy-unbundled-src-assets` copies `src/globalAsset/` media into `dist/src/globalAsset/` (excluding `.ts`, `.tsx`, `.md`, `.gitkeep`) and excludes internal `public/assets/aistudio/` reference uploads from `dist/`; vendor chunk splitting keeps all JS bundles `< 500 kB`.
6. `.nvmrc` & `.node-version` (`22`), `wrangler.toml` (`name = "messenger-clone"`, `compatibility_date = "2026-11-29"`, `pages_build_output_dir = "dist"`), `.gitignore` (`.wrangler/`, `.dev.vars`, `dist/`), `.env.example` (`PORT=3000`).

### 3.2 Exact Verified Bugs, Missing Pieces & Mismatches (With File & Line Proof)

#### Issue 1 — Edge Isolate Memory Volatility & Ignored Cloudflare `context.env` Bindings *(Architectural Gap)*
- **Exact Proof:**
  - `functions/api/[[path]].ts:6-20`:
    ```ts
    export interface CloudflarePagesEnv {
      [key: string]: unknown;
    }
    export function createPagesApiHandler(options: CreateApiEngineOptions = {}): PagesFunction<CloudflarePagesEnv> {
      const engine = createApiEngine({ runtimeLabel: 'cloudflare-pages-functions', ...options });
      return async (context) => {
        return engine.handleRequest(context.request as unknown as Request);
      };
    }
    ```
  - `wrangler.toml:1-4` contains zero `[[kv_namespaces]]` or `[[d1_databases]]` bindings.
  - `src/core/apiEngine.ts:163-190` stores `appConfig`, `chats`, `profileConfig`, `tasks`, and `messagesByChatId` exclusively in closure variables inside a single isolate.
- **Real Impact:** On Cloudflare Pages edge, requests can hit different V8 isolates or recycled isolates across PoPs. Any `PATCH /api/config`, `POST /api/chats/:id/messages`, `POST /api/chats/profiles`, or `POST /api/workspace/tasks` mutation works within one warm isolate, **but silently resets** on isolate eviction or horizontal scaling unless backed by an optional Cloudflare KV/D1 persistence layer.

#### Issue 2 — Package Lockfile & Cloudflare CI Build Script Mismatch *(CI / Build Risk)*
- **Exact Proof:**
  - Workspace root contains `bun.lock` (`72,096 B`) and **NO** `package-lock.json`, `yarn.lock`, or `pnpm-lock.yaml` (`ls -la` verified exit code `2` on those 3 lockfiles).
  - `package.json:17,21` invokes `"lint": "npm run lint:app && npm run lint:functions"` and `"cf:deploy": "npm run build && wrangler pages deploy dist"`, while `notes/006-CLOUDFLARE-PAGES-SETUP.md:39` specifies Cloudflare dashboard build command `npm run build`.
- **Real Impact:** Cloudflare Pages v2/v3 build system detects `bun.lock` and automatically runs `bun install`, **OR** if a user overrides CI install with `npm ci` (expecting `npm run build`), `npm ci` fails because `package-lock.json` is absent. Either committing a synced `package-lock.json` OR standardizing scripts/docs explicitly for Cloudflare Bun/npm avoids build failures.

#### Issue 3 — Unused Client SDK Helpers & Missing Runtime / `App.Config` Controls in `WorkspacePage.tsx` *(Functional Gap)*
- **Exact Proof:**
  - `src/core/apiClient.ts:71`: `export function updateAppConfig(patch: PartialGlobalAppConfig)` — verified via `grep` across `src/`, `functions/`, `server.ts` to have **`0` callers anywhere in the app**.
  - `src/core/apiClient.ts:100`: `export function fetchChatMessages(chatId: number)` — **`0` callers in live app**.
  - `src/App.tsx:158-162`: Hydrates `fetchChats()`, `fetchWorkspaceTasks()`, `fetchAppConfig()`, **never** calls `GET /api/health`.
  - `src/App.tsx:500-505` passes `onSelectEntryPage` & `onSelectTrgPage` to `WorkspacePage`, dispatching only `SET_ENTRY_PAGE` / `SET_TRG_PAGE` in client memory (`workspaceStore.ts:144-153`) — **not** persisting via `updateAppConfig` (`PATCH /api/config`).
  - `src/entryPages/WorkspacePage.tsx:130-202` has **no** UI inside Workspace Control to view active runtime (`cloudflare-pages-functions` vs `express-node` from `/api/health`) or toggle & save `autoTrgRouting`, `autoTrgRoutingDelayMs`, `popup.enabled`, `popup.autoShowOnEntry`, and `popup.autoShowDelayMs` (even though `apiEngine.ts:208-226` already supports `GET/PATCH /api/config`).
- **Rule Alignment (`/AGENTS.md` Rule 2.1):** These controls must live inside `WorkspacePage.tsx` (Task & Workspace Control), never in a modal dialog.

#### Issue 4 — Missing `OPTIONS` Preflight / Method Guard & Worker `Request` Type Bridge *(API Edge Gap)*
- **Exact Proof:**
  - `src/core/apiEngine.ts:192-498`: Only matches explicit `GET`, `POST`, `PATCH`; sending `OPTIONS /api/config` returns `404 API route not found` (`line 494`), and no `Allow` / `Access-Control-Allow-*` or `HEAD /api/health` handling exists.
  - `src/core/apiEngine.ts:199-205`: `GET /api/health` returns `{ ok, service, runtime, timestamp }` without reporting storage persistence mode (`'memory'` vs `'cloudflare-kv'`).
  - `functions/api/[[path]].ts:19`: Forces `context.request as unknown as Request` type assertion between `@cloudflare/workers-types` `Request` and DOM `Request`.

#### Issue 5 — Unwired / Divergent Page Popups & `AGENTS.md` Cleanup Candidates *(UI Consistency Finding)*
- **Exact Proof:**
  - `InstagramEntryPopup` (`src/components/entryPages/InstagramEntryPage/entryPopup.tsx`), `WorkspaceEntryPopup` (`src/components/entryPages/WorkspacePage/entryPopup.tsx`), and `SupportTrgPopup` (`src/components/trgpages/SupportPage/trgPopup.tsx`) are exported but **never imported by any page** (`grep` verified `0` page usages). `InstagramEntryPopup` & `WorkspaceEntryPopup` also retain older unrefined styling (`rounded-[16px] shadow-[0_8px_30px_rgba(0,0,0,0.3)] bg-[#7da5ff] font-serif`).
  - Keeping these isolated components intact preserves backward exports, OR optionally wiring/leaving them untouched poses zero Cloudflare blocker.

#### Issue 6 — Severe Stale Documentation & Governance Drift Across `README.md`, `AGENTS.md`, `notes/README.md`, and `project/*` *(Audit Mismatch)*
- **Exact Proof (Verified Line-by-Line):**
  - `README.md:6,20,49,58,87`: Claims Express-only stack, **`19` tests** (actual: **`41` tests across `11` files**), hardcoded 6-file test command, omits `functions/`, `src/core/apiEngine.ts`, `src/App.Config.ts`, `windowsLight.tsx`, USA Girls Profile Engine, and labels `docs/` as `"User & Operator Manual"`.
  - `AGENTS.md:25-30,41-42`: Still labels `docs/` `"Permanent End-User & Operator Guidelines"`, lists `"backend routes in server.ts"` (omitting `apiEngine.ts` & `functions/`), and gives test command omitting `functions/**/*.test.ts`.
  - `project/architecture/server-and-api.md:1-38`: Zero mention of `apiEngine.ts`, `/api/config`, `functions/api/[[path]].ts`, `wrangler.toml`, or `updateAppConfig`/`fetchAppConfig`.
  - `project/architecture/folder-structure-and-setup.md:8-47`: Claims `.env.example` contains `GEMINI_API_KEY, APP_URL` (actual `.env.example:1-3` only has `PORT=3000`), calls `docs/` `getting-started/, guides/, workflows/, settings/, help/` (deleted folders `workflows/` & `settings/`!), and omits `functions/`, `wrangler.toml`, `public/_routes.json`, `public/_headers`, `App.Config.ts`, `windowsLight.tsx`.
  - `project/architecture/state-and-routing.md:16,52-57` & `project/modules/entry-runner-and-target.md:25-30`: Claim `ACTIVE_TRG_PAGE_ID = 'support-help'` (actual `App.Config.ts:119` is `'windows-light'`) and omit `windowsLight`, `ChatsEntryPopup`, `SupportTrgPopup`, and `autoTrgRouting`.
  - `project/modules/data-and-testing.md:30-45`: Claims **`29` Passing Tests** across `7` files (actual: **`41` tests across `11` files**).
  - `project/modules/ui-layout-and-sections.md:39-44`: Omits `entryPopup.tsx`, `trgPopup.tsx`, and all `windowsLight/*` components.
  - `notes/README.md:7`: Points to old `BASELINE/03_*` instead of `BASELINE/04_FULL_FORENSIC_BASELINE_FREEZE.md`.

---

## 4. `[SCOPE LOCK]` — Zero-Regression Cloudflare Pages & Functions Update Plan

### 4.1 Scope Lock Contract

- **IN SCOPE (Allowed & Planned Across Phases 1–4):**
  1. Optional Cloudflare Workers KV persistence adapter for `/api/*` state (`appConfig`, `tasks`, `chats`, `messages`, `profileConfig`) with **automatic graceful fallback to existing in-memory state** when KV binding is absent (local Express `server.ts`, unit tests, and unbound previews work identically).
  2. Cloudflare Worker polish in `src/core/apiEngine.ts` & `functions/api/[[path]].ts`: `OPTIONS` preflight support, `HEAD /api/health`, storage mode reporting in `GET /api/health`, clean request normalization removing brittle `as unknown as` cast, and updated unit tests in `functions/api/cloudflareApi.test.ts` + `server.test.ts`.
  3. Build & CI predictability: generate/verify `package-lock.json` alongside `bun.lock` (or explicit dual npm/bun verification), clean optional `[vars]`/commented `[[kv_namespaces]]` template in `wrangler.toml`, verify `public/_routes.json` & `public/_headers`.
  4. **Workspace Runtime & `App.Config` Control Card** inside `src/entryPages/WorkspacePage.tsx` (wired via `src/App.tsx` + existing `updateAppConfig` in `src/core/apiClient.ts` + `/api/health`): inspect Edge vs Express runtime + storage mode, toggle/save `autoTrgRouting`, `autoTrgRoutingDelayMs`, `popup.enabled`, `popup.autoShowOnEntry`, `popup.autoShowDelayMs`, and persist `activeEntryPageId` / `activeTrgPageId` cleanly **inside Workspace (NO Settings modal)**.
  5. Full documentation & governance alignment (`README.md`, `AGENTS.md`, `project/**`, `notes/{003,004,005,README}.md`).
- **STRICTLY OUT OF SCOPE / UNTOUCHED FEATURES:**
  - Zero visual or behavioral changes to `ChatsPage` 3-column layout, `InstagramEntryPage`, `SupportPage`, `windowsLight` (background, `trgPopups`, `noticeModels`), `ChatsEntryPopup`, `USA Girls Profile Engine` (`profileGenerator.ts`), `mockChats.ts`, `globalAsset` photos, `server.ts` port `3000` contract, and `docs/` existing API guides (only minor addenda if new health field added).
  - Never add `public/404.html` (preserves Cloudflare Pages SPA index rewrite).
  - Never introduce a Settings modal dialog (`AGENTS.md` Rule 2.1).

---

## 5. Compact 4-Phase Risk-Free Implementation Plan (Exact Files & Proof Mapping)

### Phase 1 — Core API Engine & Cloudflare Edge Adapter Hardening
- **Goal:** Make `createApiEngine` + `functions/api/[[path]].ts` resilient for both stateless Edge Workers and persistent KV-bound Cloudflare Pages deployments, with `OPTIONS`/`HEAD` support and clean types.
- **Files to Add / Edit (Exact Scope):**
  - `[EDIT]` `src/core/apiEngine.ts` — Add optional `ApiStatePersistence` interface (`load` / `save` snapshot hooks), `storageLabel` (`'memory' | 'cloudflare-kv'`) in `GET /api/health`, `HEAD /api/health`, and `OPTIONS /api/*` CORS-friendly `204` response. Default (`no adapter`) behaves **100% identically** to today.
  - `[ADD]` `functions/api/kvStateStore.ts` — Lightweight optional Cloudflare `KVNamespace` adapter activated **only** when `context.env.APP_STATE_KV` exists (`waitUntil` async write-back, zero crash if unbound).
  - `[EDIT]` `functions/api/[[path]].ts` — Extend `CloudflarePagesEnv` (`APP_STATE_KV?: KVNamespace`), wire `kvStateStore` per request/env cleanly, remove `as unknown as Request` hack via explicit Web Standard adapter helper.
  - `[EDIT]` `functions/api/cloudflareApi.test.ts` & `server.test.ts` — Add tests for KV persistence simulation, unbound in-memory fallback, `OPTIONS`/`HEAD /api/health`, and `storageMode` response field.

### Phase 2 — Cloudflare CI, Lockfile & Config Readiness
- **Goal:** Guarantee zero-ambiguity automated builds on Cloudflare Pages dashboard (`npm run build` OR `bun run cf:build`).
- **Files to Add / Edit (Exact Scope):**
  - `[ADD]` `package-lock.json` *(generated cleanly via `npm install --package-lock-only`)* OR verify lockfile sync alongside `bun.lock` so both `npm ci` and `bun install --frozen-lockfile` succeed in Cloudflare Pages build containers.
  - `[EDIT]` `wrangler.toml` — Keep minimal valid Pages config (`name`, `compatibility_date`, `pages_build_output_dir = "dist"`) and add commented optional `[[kv_namespaces]]` binding template for production persistence.
  - `[VERIFY ONLY — NO EDIT EXPECTED]` `public/_routes.json`, `public/_headers`, `.nvmrc`, `.node-version`, `vite.config.ts`.

### Phase 3 — Workspace Runtime & `App.Config` Control Card (Inside `WorkspacePage.tsx`, No Settings Modal)
- **Goal:** Connect unused `updateAppConfig` (`src/core/apiClient.ts:71`) and `GET /api/health` to `WorkspacePage.tsx` so runtime environment (`Cloudflare Pages Functions` vs `Express Node.js`) and `App.Config` flags (`autoTrgRouting`, `autoTrgRoutingDelayMs`, `popup.*`, persisted `activeEntryPageId`/`activeTrgPageId`) can be toggled and saved directly inside **Task & Workspace Control**.
- **Files to Add / Edit (Exact Scope):**
  - `[EDIT]` `src/core/apiClient.ts` — Add `fetchApiHealth()` calling `GET /api/health` (`{ ok, service, runtime, storageMode?, timestamp }`).
  - `[EDIT]` `src/App.tsx` — Fetch `fetchApiHealth()` alongside boot hydration; pass `appConfig`, `runtimeHealth`, and `onUpdateAppConfig` (calling `updateAppConfig()` + refreshing `appConfig` state with rollback-safe feedback) into `WorkspacePage`.
  - `[EDIT]` `src/entryPages/WorkspacePage.tsx` — Add compact **Runtime & Config Control** section inside the existing `Card`-based page layout (showing Worker/Node runtime pill + storage status + `Auto trgpages Routing` toggle, `Arrival Delay (ms)` input, `Entry Popup` toggle, and `Save Config to API` action). **No Settings modal created.**
  - `[EDIT]` `src/core/workspaceStore.test.ts` or new unit check verifying config hydration & persistence behavior.

### Phase 4 — Governance, Engineering Docs Sync & Full Cloudflare Verification Gate
- **Goal:** Eliminate all stale mismatches found in §3.2 Issue 6 and pass every Node, Worker, TypeScript, Vite, and `wrangler pages dev` check.
- **Files to Edit (Exact Scope):**
  - `[EDIT]` `README.md`, `AGENTS.md` — Sync test counts (`41+`), `functions/`, `src/core/apiEngine.ts`, `src/App.Config.ts`, `windowsLight`, Cloudflare quickstart, and Developer `docs/` link.
  - `[EDIT]` `project/architecture/{folder-structure-and-setup,server-and-api,state-and-routing}.md`, `project/modules/{data-and-testing,entry-runner-and-target,ui-layout-and-sections}.md`, `project/changelog/phase-and-update-logs.md`.
  - `[EDIT]` `notes/{README,003-PHASE-COMPLETION-LOG,004-ERROR-HANDLING,005-ACTUAL-IMPLEMENTATION-STATUS}.md`, `notes/MANIFEST.md`.
- **Mandatory Final Gate:**
  - `npm run lint` (`0` errors in app + `functions/tsconfig.json`)
  - `npm test` (100% passing across all suites)
  - `npm run cf:build` (clean `dist/` + `0` `node:` imports in Worker)
  - `npx wrangler pages dev dist` live HTTP smoke check (`/`, `/api/health`, `/api/config`, `/api/chats`, `/src/globalAsset/entryPages/ChatsPage/photos/logo.webp`) + `NODE_ENV=production npm start` Express parity check.

---

# PART II — বাংলায় সম্পূর্ণ ফরেনসিক অডিট ও আপডেট প্ল্যান (বাংলা রিভিউ গাইড)

## ১. সরাসরি উত্তর (কোনো ফিচার না ভেঙে ও Settings Modal ছাড়া সম্ভব কি না?)

1. **কোনো ফিচার রিমুভ, ব্রেক বা পরিবর্তন না করেই কি Cloudflare Pages & Functions-এর জন্য কমপ্যাক্ট ও প্রফেশনাল সেটআপ করা সম্ভব?**  
   **হ্যাঁ, ১০০% সম্ভব।** প্রজেক্টে ইতিমধ্যেই `/src/core/apiEngine.ts`-এ Web Standard (`Request`/`Response`) ভিত্তিক শেয়ার্ড API ইঞ্জিন তৈরি আছে এবং `/functions/api/[[path]].ts` সেখান থেকে সব `/api/*` রুট চালায়। ফলে বাকি ঘাটতিগুলো (Cloudflare Edge-এ অপশনাল KV স্টোরেজ সাপোর্ট, CI লকফাইল সমতা, Workspace-এ Runtime/Config কন্ট্রোল কার্ড এবং পুরোনো ডকুমেন্টেশন সিঙ্ক) বিদ্যমান কোনো পেজ, পপআপ, চ্যাট ডেটা, USA Girls প্রোফাইল ইঞ্জিন, `windowsLight` বা লোকাল `Express (port 3000)` সার্ভারে হাত না দিয়েই আলাদাভাবে যোগ করা যাবে।
2. **এই কন্ট্রোলগুলো কোথায় থাকবে?**  
   `AGENTS.md` (Rule 2.1) অনুযায়ী কোনো Settings modal-এ নয় — সব Runtime স্ট্যাটাস ও `App.Config` (`Auto trgpages routing`, `Arrival time`, `Popup toggle` ইত্যাদি) থাকবে **Task & Workspace Control (`/src/entryPages/WorkspacePage.tsx`)**-এর ভেতরেই।

---

## ২. পুরো প্রজেক্টের ফরেনসিক অডিট (বর্তমান বাস্তব অবস্থা — প্রমাণসহ)

- **টেস্ট ও বিল্ড বর্তমান অবস্থা (লাইভ রান করে প্রমাণিত):**
  - `npm run lint` -> **`0` এরর** (`tsconfig.json` + `functions/tsconfig.json` উভয়ই পাস)।
  - `npm test` -> **`41 / 41` টেস্ট পাস** (`11` টি টেস্ট ফাইলে, `0` ফেইল)।
  - `npm run cf:build` -> `vite build` (`668ms`, `22` ফাইল `dist/`-এ, বড় চাঙ্ক `404.37 kB` < `500 kB`) এবং `wrangler pages functions build` (`.wrangler/functions-dist/index.js` = `61,623 B`, ভেতরে **`0` টি `node:` ইমপোর্ট**)।
- **সকল পেজ, ফিচার ও API যেগুলো ঠিকভাবে কাজ করছে:**
  - `src/entryPages/`: `ChatsPage.tsx` (`facebook-messenger`), `InstagramEntryPage.tsx` (`instagram-direct`), `WorkspacePage.tsx` (`workspace-control`).
  - `src/trgpages/`: `SupportPage.tsx` (`support-center`), `windowsLight.tsx` (`windows-light-page`, কভার/রেসপন্সিভ ব্যাকগ্রাউন্ড ও ২টি কমপ্যাক্ট `trgPopup` + ২টি `noticeModel`).
  - `src/App.Config.ts`: সম্পূর্ণ JSON-serializable কনফিগ (`routing.autoTrgRouting`, `autoTrgRoutingDelayMs`, `activeTrgPageId: 'windows-light'`, `popup.*`, `profiles.*`).
  - `src/core/apiEngine.ts`: ১১টি `/api/*` রুট-মেথড (`/api/health`, `/api/config`, `/api/chats`, `/api/chats/profiles`, `/api/chats/:id/messages|read|mute`, `/api/workspace/tasks`), যা `server.ts` (Express) এবং `functions/api/[[path]].ts` (Cloudflare) দুই জায়গা থেকেই চলে।
  - `public/_routes.json`, `public/_headers`, `.nvmrc` (`22`), `.node-version` (`22`), `wrangler.toml`: সব কনফিগার করা আছে।

---

## ৩. যে বাগ, ঘাটতি ও মিসম্যাচগুলো প্রমাণসহ ধরা পড়েছে

1. **Cloudflare Worker-এ মেমোরি ভোলাটিলিটি ও `context.env` অব্যবহৃত থাকা (বড় আর্কিটেকচার গ্যাপ):**
   - *প্রমাণ:* `functions/api/[[path]].ts:6-20`-এ `CloudflarePagesEnv` খালি রাখা হয়েছে এবং `createApiEngine` শুধু Worker Isolate-এর RAM-এ ডেটা রাখে (`src/core/apiEngine.ts:163-190`), `wrangler.toml`-এ কোনো KV বা D1 বাইন্ডিং নেই।
   - *সমস্যা:* Cloudflare Edge-এ Isolate রিস্টার্ট হলে বা অন্য লোকেশন থেকে রিকোয়েস্ট এলে `PATCH /api/config`, নতুন মেসেজ বা টাস্ক রিসেট হয়ে যায়। অপশনাল KV অ্যাডাপ্টার (`APP_STATE_KV` থাকলে KV, না থাকলে আগের মতো মেমোরি ফলব্যাক) দিলে এই ঝুঁকি দূর হবে।
2. **লকফাইল ও CI বিল্ড কমান্ড মিসম্যাচ (`bun.lock` আছে, `package-lock.json` নেই):**
   - *প্রমাণ:* রুটে `bun.lock` (`72,096 B`) আছে কিন্তু `package-lock.json` নেই। অথচ `package.json:17,21` এবং `notes/006-CLOUDFLARE-PAGES-SETUP.md:39` `npm run ...` কমান্ড ব্যবহার করে।
   - *সমস্যা:* Cloudflare Pages-এ কোনো কারণে `npm ci` চললে `package-lock.json` না থাকায় বিল্ড আটকে যেতে পারে। `package-lock.json` যুক্ত করলে বা Bun/npm উভয়ই সাপোর্ট নিশ্চিত করলে কোনো রিস্ক থাকবে না।
3. **`apiClient`-এর ফাংশন অব্যবহৃত + `WorkspacePage.tsx`-এ Runtime/Config কন্ট্রোল না থাকা:**
   - *প্রমাণ:* `src/core/apiClient.ts:71`-এর `updateAppConfig()` এবং `:100`-এর `fetchChatMessages()` পুরো অ্যাপের কোথাও ইমপোর্ট করা হয়নি। `WorkspacePage.tsx:130-202`-এ `Entry`/`Target` সুইচ করলে সেটা শুধু React state-এ থাকে (`App.tsx:500-505`), `/api/config`-এ সেভ হয় না, `/api/health` থেকে Cloudflare বনাম Node runtime দেখা যায় না এবং `autoTrgRouting` / `autoTrgRoutingDelayMs` UI থেকে চালানোর অপশন নেই।
4. **Worker `OPTIONS` প্রিফ্লাইট ও Type Cast ঘাটতি:**
   - *প্রমাণ:* `src/core/apiEngine.ts:192-498`-এ `OPTIONS` বা `HEAD /api/health` হ্যান্ডলার নেই (ফলে `404` দেয়) এবং `functions/api/[[path]].ts:19`-এ `as unknown as Request` টাইপ কাস্ট রয়েছে।
5. **কিছু পপআপ কম্পোনেন্ট তৈরি আছে কিন্তু পেজে যুক্ত নয়:**
   - *প্রমাণ:* `InstagramEntryPopup`, `WorkspaceEntryPopup` এবং `SupportTrgPopup` এক্সপোর্ট করা থাকলেও কোনো পেজে রেন্ডার হয় না; আর প্রথম দুটি পুরোনো হার্ডকোডেড শ্যাডো/ফন্ট ব্যবহার করে। (এগুলো না ছুঁয়েই রাখা নিরাপদ, অথবা আলাদা টাস্কে ব্যবহার করা যায়)।
6. **`README.md`, `AGENTS.md`, `notes/README.md` ও `project/` ফোল্ডারের ডকুমেন্টেশন পুরোনো ও মিসম্যাচ:**
   - *প্রমাণ:* `README.md:20` বলছে **`19` টেস্ট** (বাস্তব `41`), `project/modules/data-and-testing.md:30` বলছে **`29` টেস্ট**, `project/architecture/state-and-routing.md:16,52` বলছে ডিফল্ট টার্গেট `support-help` (বাস্তব `App.Config.ts:119` হলো `'windows-light'`), `project/architecture/folder-structure-and-setup.md:15-17` ভুল `.env.example` ভেরিয়েবল (`GEMINI_API_KEY`) এবং মুছে ফেলা `docs/workflows/`, `docs/settings/` দেখাচ্ছে, আর `functions/`, `apiEngine.ts`, `wrangler.toml`-এর উল্লেখ নেই। (`docs/` ফোল্ডার ইতিমধ্যে আপডেটেড আছে)।

---

## ৪. কম্প্যাক্ট ৪-ধাপের রিস্ক-ফ্রি আপডেট প্ল্যান (`[Scope Lock]`)

1. **Phase 1 — API Engine ও Cloudflare KV-রেডি Edge Adapter (`src/core/apiEngine.ts`, `functions/api/kvStateStore.ts`, `functions/api/[[path]].ts`, টেস্ট):**
   - `OPTIONS`/`HEAD /api/health`, `storageMode` রিপোর্টিং এবং অপশনাল Cloudflare KV স্টেট বাইন্ডিং (`APP_STATE_KV` থাকলে KV-তে সেভ, না থাকলে আগের মতো মেমোরিতে নিরাপদ ফলব্যাক)। লোকাল Express ও বিদ্যমান সব টেস্ট ১০০% অক্ষত থাকবে।
2. **Phase 2 — লকফাইল ও Wrangler কনফিগ হার্ডেনিং (`package-lock.json`, `wrangler.toml`):**
   - Cloudflare Pages CI বিল্ডে `npm` ও `bun` দুই ক্ষেত্রেই যেন নিখুঁত বিল্ড হয় সেজন্য `package-lock.json` সিঙ্ক ও `wrangler.toml`-এ অপশনাল KV বাইন্ডিং কমেন্ট।
3. **Phase 3 — `WorkspacePage.tsx`-এ Runtime & `App.Config` কন্ট্রোল কার্ড (`apiClient.ts`, `App.tsx`, `WorkspacePage.tsx`):**
   - **কোনো Settings modal নয়**, সরাসরি `WorkspacePage.tsx`-এর ভেতরেই `GET /api/health` (Cloudflare vs Express + Storage স্ট্যাটাস) এবং `updateAppConfig()` দিয়ে `autoTrgRouting`, `autoTrgRoutingDelayMs`, `popup.enabled`, `Entry`/`Target` পেজ পার্সিস্ট করার কমপ্যাক্ট কন্ট্রোল যোগ করা।
4. **Phase 4 — Governance Docs সিঙ্ক ও ফাইনাল Cloudflare ভেরিফিকেশন:**
   - `README.md`, `AGENTS.md`, `project/*`, `notes/*` রিয়েল কোডের সাথে ১০০% সিঙ্ক করে `npm run lint`, `npm test`, `npm run cf:build`, `wrangler pages dev dist` ও `NODE_ENV=production npm start` লাইভ ভেরিফাই করা।
