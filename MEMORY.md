# MEMORY.md — Persistent Project Memory & Architecture Reference

> **Purpose:** Authoritative real-time memory file capturing the repository's verified tech stack, modular architecture, persistence topology, active features, workflows, and verification gates so full context is preserved across sessions without re-auditing from scratch.
> **Last Synchronized:** `2026-12-16` (**`Baseline 62`** -> **`ADMIN-PANEL-AND-BACKEND-HARDENING-UPDATE` Phase 04 / 4 (Complete)** Verified, `153/153` tests passing across `16` suites)

---

## 1. Tech Stack & Dependencies

### Core Runtime & Build Tooling (`package.json`)
- **Project:** `messenger-clone` (`"type": "module"`, Node.js `>=22.12.0`)
- **Frontend UI & Styling:** `react` `^19.0.1`, `react-dom` `^19.0.1`, `tailwindcss` `^4.3.3`, `@tailwindcss/vite` `^4.3.3`, `lucide-react` `^0.546.0`
- **Build & Dev Server:** `vite` `^8.3.0`, `@vitejs/plugin-react` `^6.1.1`, `tsx` `^4.21.0`, `typescript` `^7.0.2`
- **Backend HTTP & Multi-DB:** `express` `^4.21.2`, `db0` `^0.4.2`, `pg` `^8.23.1`, `@neondatabase/serverless` `^1.2.2`, `dotenv` `^17.2.3` (plus Node built-in `node:sqlite` in `nodeDbAdapter.ts`)
- **Cloudflare Edge Tooling:** `wrangler` `^4.170.0`, `@cloudflare/workers-types` `^5.20261129.1`

### Standalone Admin Control Center V2 (`admin/package.json`)
- **Project:** `messenger-clone-admin` (`v2.0.0`, zero imports from root `src/`)
- **Stack:** `react` `^19.0.1`, `react-dom` `^19.0.1`, `vite` `^8.3.0`, `@vitejs/plugin-react` `^6.1.1`, `tailwindcss` `^4.3.3`, `@tailwindcss/vite` `^4.3.3`, `lucide-react` `^0.546.0`, `typescript` `^7.0.2`

### Dev-Only Page Manager (`manage/`)
- Vanilla browser ES/HTML tool (`index.html`, `app.js`, `zip.js`, `styles.css`, `schema/`, `docs/`, `wrangler.template.toml`) strictly excluded from `dist/`, `.wrangler/functions-dist/`, and runtime imports (`NODE_ENV !== 'production'` in Vite dev middleware or standalone Pages deploy).

---

## 2. Core Architecture & File Organization

The codebase operates across **3 decoupled deployment surfaces** sharing one JSON-serializable contract (`src/App.Config.ts`):

1. **Public Read-Only SPA + Full-Stack API (`src/`, `server.ts`, `functions/`)**
   - `src/App.Config.ts` — Single source of truth for `site`, `routing`, `popup`, `profiles`, per-page `pages` configs, strict patch validator (`validateAppConfigPatch`), and merger (`resolveGlobalAppConfig`).
   - `src/App.tsx` & `src/main.tsx` — Root orchestrator handling boot state, `/api/config` & `/api/chats` hydration, URL search param sync (`?view=&entry=&trg=&chat=`), `autoTrgRouting` timer, and keyboard `Escape` handling.
   - `src/pages/{entry,trg}/<Page>/` — Self-contained page packages (`page.manifest.json`, `Page.tsx` default export, optional `assets/`):
     - `entry/`: `ChatsPage` (`facebook-messenger`), `InstagramEntryPage` (`instagram-direct`)
     - `trg/`: `SupportPage` (`support-center` -> routes `support-help`, `support-privacy`, `support-account`), `windowsLight` (`windows-light-page` -> route `windows-light`)
   - `src/generated/` — Auto-generated `pages.manifest.gen.ts` and `pages.ui.gen.ts` built by `scripts/sync-pages.ts` (`npm run pages:sync`). **Never edit manually.**
   - `src/runner/` — `entryRouting.tsx` (`EntryPageRenderer`) and `entryPopup.tsx` (`EntryPopup`).
   - `src/trgCore/` — `trgRouting.ts` (`buildTargetRegistry`, `TRG_PAGE_REGISTRY`, trigger-to-target resolution) and `TrgPageRenderer.tsx`.
   - `src/entryPages/` & `src/trgpages/` — Thin compatibility re-export shims forwarding to `src/pages/{entry,trg}/*/Page.tsx`.
   - `src/components/shared/` — Cross-page `ErrorBoundary.tsx` and `MainLayout.tsx`.
   - `src/components/{entryPages,trgpages}/<Page>/` — Strictly page-isolated UI kits (`ui/`, `sections/`, `layout/`, `page.config.tsx`, `entryPopup.tsx` / `trgPopup.tsx`). `<TopNav />` renders strictly for `ChatsPage`.
   - `src/globalAsset/` — Typed media asset registry (`index.ts`) and per-page `photos/` (`ChatsPage/photos/logo.webp`, `avatars/girl-01..12.jpg`, `windowsLight/photos/bg.png`, SVGs).
   - `src/data/` — `mockChats.ts` (9 baseline chats & per-chat timelines) and `profileGenerator.ts` (deterministic Mulberry32 USA Girls PRNG + `randomuser.me` parser with `3000ms` timeout fallback).
   - `src/core/`:
     - `apiEngine.ts` — Web Standard `Request`/`Response` API engine shared identically by Express (`server.ts`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`).
     - `apiClient.ts` — Browser typed SDK (`fetch` with `8000ms` timeout).
     - `pageManifest.ts` — Manifest & config shape validation (`additionalProperties: false`, prototype pollution guards).
     - `workspaceStore.ts` — Reducer & runtime display formatters (`formatRuntimeDisplay()`).
     - `db/schema.ts` & `db/sqlStateStore.ts` — `db0`-backed SQL state store (pure Web Standard, zero `node:` imports). Note: Cloudflare D1 blocks `pragma_table_info(...)`, so `sqlStateStore.ts` probes `SELECT details FROM workspace_tasks LIMIT 0` and runs `ensureSchema()` as 1 flattened single-line `db.exec(...)` on `cloudflare-d1`.
     - `db/nodeDbAdapter.ts` — Node-only database selector (`node:sqlite`, `pg.Pool`, stateless `@neondatabase/serverless`, or `memory`).
   - `server.ts` — Express 4 server hosting `/api/*`, `vite.middlewares` (dev), and hardened static `dist/` (prod) on port `3000` (binds `0.0.0.0`).
   - `functions/api/` — Cloudflare Pages Functions catch-all (`[[path]].ts`), `edgeDbAdapter.ts` (D1 `exec()` whitespace normalizer + Neon HTTP), `r2StateStore.ts` (`APP_R2` snapshot/backup), and `kvStateStore.ts` (`APP_STATE_KV` optimistic-locking store).

- **2. Admin Control Center V2 (`admin/`):**
  - Separate React 19 + Vite 8 + Tailwind v4 SPA (`admin/src/`).
  - Components: `AuthGate.tsx`, `TopBar.tsx`, `Sidebar.tsx` (compact groupwise collapsible dropdown navigation separating `System` [`Overview & DB Health`, `Global App Config`, `Chat & Profile Defaults`], `Entry Pages` [`ChatsPage`, `InstagramEntryPage`], `Target Pages` [`SupportPage`, `windowsLight`], and `Database` with search auto-expand and active-group highlighting), `OverviewSection.tsx`, `ConfigSection.tsx` (scoped `Global App Config`, `Chat & Profile Defaults`, & per-page form + JSON controls), `LiveDataSection.tsx` (chats, messages, profiles, tasks CRUD), `HistorySection.tsx` (config revision history & rollback), `JsonInspectorSection.tsx`, `LivePreviewPane.tsx` (`1440px` / `390px`), `ConfirmBar.tsx`, `ErrorBoundary.tsx`, and flat `ui/` primitives.
  - Communicates exclusively via `/api/admin/*` with runtime Bearer token input (never bundled into `VITE_*`) and persists active tab sessions across reloads in `window.sessionStorage` (`admin-v2-session`), auto-restoring on mount and clearing cleanly on `Disconnect` or HTTP `401`/`403`.

3. **Build, Provisioning & Governance (`scripts/`, `migrations/`, `notes/`, `project/`, `docs/`)**
   - `scripts/sync-pages.ts` — Scans `src/pages/{entry,trg}/*/page.manifest.json` -> writes `src/generated/pages.*.gen.ts`.
   - `scripts/cf-auto-provision.ts` — Runs automatically in `prebuild`/`precf:build` (`npm run cf:provision`). If `CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` exist, idempotently creates/reuses D1 (`messenger-db`) + applies `migrations/0001_initial.sql`, creates/reuses R2 (`messenger-clone-r2`), targets only the active environment (`production` or `preview` from `CF_PAGES_BRANCH`), preserves masked `secret_text` keys absent from `env` alongside existing Dashboard bindings/vars, and writes gitignored `/wrangler.toml` from `/wrangler.template.toml`.
   - `scripts/cf-d1-init.ts` — Local D1 initializer (`npm run cf:d1:init`) writing `.wrangler/state/v3/d1`.
   - `migrations/0001_initial.sql` — Authoritative SQL schema (`7` tables: `app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`).
   - `notes/`, `project/`, `docs/` — Governed documentation directories (each subfolder maintains `README.md` and `MANIFEST.md` per `AGENTS.md`).

---

## 3. Persistence Topology & API Surface

### Storage Priority & Modes
- **Cloudflare Pages Functions (`functions/api/[[path]].ts`):**
  1. `DB` + `APP_R2` -> **`cloudflare-d1+r2`** (primary D1 SQL with automatic R2 cold-empty-D1 recovery & backup sync; nested `(d1, r2)` `WeakMap` engine cache)
  2. `DB` only -> **`cloudflare-d1`**
  3. `DATABASE_URL` -> **`neon-postgres`** (stateless HTTP via `edgeDbAdapter.ts`)
  4. `APP_R2` only -> **`cloudflare-r2`**
  5. `APP_STATE_KV` only -> **`cloudflare-kv`** (ETag/revision conflict checking)
  6. Fallback -> **`memory`**
- **Node.js Express (`server.ts` + `nodeDbAdapter.ts`):** `DB_DRIVER=auto` selects `SQLITE_PATH` (`node:sqlite`) -> `DATABASE_URL` (`pg` or `neon`) -> `memory`.

### HTTP API Endpoints (`src/core/apiEngine.ts`)
- **Public Read-Only (`/api/*`):**
  - `GET|HEAD /api/health` (`200` when storage `ping()` passes, `503` otherwise)
  - `GET /api/config` (`ETag`/`304`, `public, max-age=0, must-revalidate` or `private, no-store` when `REQUIRE_AUTH_FOR_READS=true`)
  - `GET /api/chats`, `GET /api/chats/:id/messages`
- **Disabled Legacy Public Write / Task Paths (`/api/*`):**
  - `PATCH /api/config`, `POST /api/chats/profiles`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, `PATCH /api/chats/:id/mute`, and `/api/workspace/tasks*` always return `403 ADMIN_ONLY`.
- **Admin Control Center V2 (`/api/admin/*`, fail-closed by default via `API_AUTH_TOKEN` unless `ALLOW_UNAUTHENTICATED_ADMIN="true"`):**
  - `HEAD|GET /api/admin/health` (returns `{ ok, service, runtime, storageMode, storageHealthy, timestamp }`, or `503` with `code: 'STORAGE_UNHEALTHY'`)
  - `GET /api/admin/schema`
  - `GET|PATCH /api/admin/config` (`GET` returns `{ config, chats, threadsByChatId, profileConfig, configRevision }` with `private, no-store` + `ETag`/`304`; `PATCH` returns `{ config, chats, profileConfig, configRevision, unchanged?: true }` and supports optional `If-Match` -> `409 CONFIG_REVISION_CONFLICT`)
  - `GET /api/admin/config/history`, `POST /api/admin/config/rollback`, `POST /api/admin/config/reset` (support optional `If-Match` -> `409 CONFIG_REVISION_CONFLICT` and sync `chats`/`profileConfig` atomically)
  - `POST /api/admin/chats/profiles` (`400 INVALID_SEED` on non-safe-integer `seed`), `GET /api/admin/chats/:id/messages`, `PATCH /api/admin/chats/:id`, `PATCH /api/admin/chats/:id/{read,mute}`, `POST /api/admin/chats/:id/messages`, `DELETE /api/admin/chats/:id/messages/:messageId`
  - `GET|POST /api/admin/tasks`, `PATCH|DELETE /api/admin/tasks/:id`

---

## 4. Current Active Features & Workflow

### Active User & Developer Workflows
1. **Pure Read-Only Public App:** Public pages are 100% config-driven (`src/App.Config.ts` + DB/KV/R2 overrides). Interactive UI flows (Messenger 3-column layout, Instagram Direct entry, popups, Support Center, `windowsLight` DemoDesk) operate smoothly with automatic local fallbacks if persistence or external avatar fetch (`randomuser.me`) is unavailable.
2. **Admin Control Center V2 (`admin/`):** Runs standalone on Cloudflare Pages (e.g., `admin.mxflow.shop`) or locally via `/admin/` (root Vite dev serves `admin/dist/`). Allows authenticating via Bearer token, editing global routing/popup/profile/page settings, managing live chats/messages/tasks, inspecting config JSON, previewing `1440px`/`390px`, and rolling back config snapshots.
3. **Cloudflare Pages Deployment (`wrangler.template.toml`):** Root `/wrangler.toml`, `/admin/wrangler.toml`, and `/manage/wrangler.toml` are intentionally gitignored so Cloudflare Pre-build never wipes Dashboard/Setup-Wizard env vars. Note: User's `CLOUDFLARE_API_TOKEN` for auto-provisioning requires Account-level `D1:Edit`, `Workers R2 Storage:Edit`, and `Cloudflare Pages:Edit`.
4. **Mandatory Verification Gate (`AGENTS.md`):**
   - `npm run pages:sync` — regenerate manifests (`2 entry + 2 trg`)
   - `npm test` — `tsx --test` across `src/`, `server.test.ts`, `functions/`, `scripts/{manageApp,adminApp}.test.ts` (**`153/153` tests passing**, `pretest` auto-builds `admin/dist` if missing)
   - `npm run lint` — `lint:app` (`tsc --noEmit`), `lint:functions`, `lint:admin`
   - `npm run build` / `npm run cf:build` — Vite SPA build + Wrangler Pages Functions Worker build (`0` `node:`/`react` runtime imports, `0` `/manage/` leaks)

---

## 5. Recent Session Change Log

- **2026-12-15 (`CLOUDFLARE-D1-HEALTH-FIX`):**
  - Fixed live Cloudflare Pages D1+R2 `/api/health` & `/api/admin/health` returning HTTP `503` despite active `DB` & `APP_R2` bindings (`SQLITE_AUTH` on `pragma_table_info` and multi-line `d1.exec()` risks).
  - Updated `src/core/db/sqlStateStore.ts` (`SELECT details FROM workspace_tasks LIMIT 0` probe + single-line `db.exec()` schema init on `cloudflare-d1`), `functions/api/edgeDbAdapter.ts` (SQL whitespace normalization in `createD1InstanceConnector.exec`), `src/core/apiEngine.ts` (`503 STORAGE_UNHEALTHY` error payload on `/api/admin/health`), plus regression tests in `src/core/db/sqlStateStore.test.ts` and `functions/api/cloudflareApi.test.ts` (`130/130` tests passing).
- **2026-12-15 (`Baseline 56` Freeze & Persistent Memory Setup):**
  - Created root `MEMORY.md`, added `.cursorrules`, and updated `AGENTS.md` (Section 3) with the permanent real-time `MEMORY.md` synchronization rule.
  - Froze `notes/BASELINE/56_POST_CLOUDFLARE_D1_HEALTH_AND_MEMORY_BASELINE_FREEZE.md` as the active authoritative continuation baseline (`130/130` tests passing across `16` files, `0` TS errors, `cf:build:all` passing cleanly).
- **2026-12-15 (`ADMIN-V2-SIDEBAR-GROUP-DROPDOWN-UPDATE`):**
  - Refactored `admin/src/components/Sidebar.tsx` (under UI Scope Lock) into strictly domain-separated collapsible dropdown groups (`System`, `Entry Pages` [`ChatsPage`, `InstagramEntryPage`], `Target Pages` [`SupportPage`, `windowsLight`], `Database`) with click-to-toggle headers, active-child group highlight, search auto-expand, and zero-pill compact rows (`131/131` tests passing, `admin/dist/` rebuilt).
- **2026-12-15 (`Baseline 57` Freeze & `CONFIG-SEPARATION-UX-UPDATE` Forensic Audit/Roadmap):**
  - Froze `notes/BASELINE/57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md` (`640` pre-freeze files / `6,971,326 B`, `131/131` tests PASS, `0` TS errors, `cf:build:all` clean) and documented `CFG-01` & `CFG-02` across `notes/CONFIG-SEPARATION-UX-UPDATE/{001..006}.md` for 4-phase execution (`Phase 01–04` pending user go-ahead; zero runtime code changed yet).
- **2026-12-15 (`CONFIG-SEPARATION-UX-UPDATE` — Phase `01 / 4`):**
  - Added `enabled: true`, `autoShowOnEntry: true`, and `autoShowDelayMs: 2500` to `ChatsEntryPopupConfig` & `InstagramEntryPopupConfig` (`page.config.tsx` + pure-JSON `mergeEntryPopupSection()`), synced both Entry Page `page.manifest.json` files + `src/generated/pages.manifest.gen.ts`, added mixed-type `validateEntryPopupSectionPatch()` + `__proto__`/`FORBIDDEN_MAP_KEYS` pre-check in `src/App.Config.ts`, and added Phase 01 tests in `src/App.Config.test.ts` & `src/components/pageConfig.test.ts` (`132/132` tests passing, `0` TS errors, `build` + `cf:build` passing).
- **2026-12-15 (`CONFIG-SEPARATION-UX-UPDATE` — Phase `02 / 4`):**
  - Exported `resolveTimedEntryPopupSettings()` in `src/pages/entry/ChatsPage/Page.tsx` and `src/pages/entry/InstagramEntryPage/Page.tsx` so each Entry Page's timed entry popup reads its own `pageConfig.entryPopup.{enabled, autoShowOnEntry, autoShowDelayMs}` with nullish `popupConfig` fallback and non-negative finite clamping (`ERR-CFG-03`), plus regression coverage in `src/runner/entryRouting.test.ts` (`133/133` tests passing, `0` TS errors, `build` + `cf:build` passing).
- **2026-12-15 (`CONFIG-SEPARATION-UX-UPDATE` — Phase `03 / 4`):**
  - Separated Admin Control Center V2 configuration UX cleanly: added `'messaging'` (`Chat & Profile Defaults` -> `site.defaultChatId`, `profiles`) into `admin/src/types.ts`, `Sidebar.tsx` (`System` dropdown -> `3` items), and `admin/src/App.tsx`; cleaned `Global App Config` to only `Site Identity` (`site.appName`), `Entry & Target Routing` (`routing`), and `Entry Redirect Runner Popup` (`popup.{enabled, continueLabel, showTargetSelector}`) with non-overwriting scoped PATCH saves (`ERR-CFG-04`, `ERR-CFG-05`) and rebuilt `admin/dist/*` (`133/133` tests passing, `0` TS errors, `build` + `cf:build` passing).
- **2026-12-15 (`CONFIG-SEPARATION-UX-UPDATE` — Phase `04 / 4` & `Baseline 58` Freeze):**
  - Expanded `scripts/adminApp.test.ts` with Admin V2 config-separation contract & bundle checks (`9` tests), synced `docs/` & `project/` configuration/testing docs (`134/134` tests PASS across `16` files, `0` TS lint errors across `app`/`functions`/`admin`, `npm run cf:build:all` clean with `31` `dist/` files, `7` `admin/dist/` files, & `420,882 B` Worker), and froze `notes/BASELINE/58_POST_CONFIG_SEPARATION_UX_BASELINE_FREEZE.md`.
- **2026-12-15 (`POPUP-SETTINGS-HYBRID-UPDATE` Forensic Audit & 4-Phase Roadmap — Docs Only):**
  - Matched live `Baseline 58` files 1:1 and created `notes/POPUP-SETTINGS-HYBRID-UPDATE/{README,MANIFEST,001..006}.md` locking `POP-01`–`POP-04` (Global Shared Popup UX Defaults + Per-Page `windowsLight` Target Popup Controls) and `ERR-POP-01`–`ERR-POP-06` across `Phase 01–04` (zero runtime code changed yet; awaiting approval for `Phase 01`).
- **2026-12-15 (`POPUP-SETTINGS-HYBRID-UPDATE` — Phase `01 / 4`):**
  - Extended `PopupConfig`/`POPUP_CONFIG` in `src/App.Config.ts` with 5 universal popup UX defaults (`cancelLabel`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showOncePerSession`) + `resolveGlobalAppConfig()`/`validateAppConfigPatch()` (`ERR-POP-01`), added 6 per-popup controls (`enabled`, `autoShowDelayMs`, `confirmActionFeedback`, `showReopenButton`) to `src/components/trgpages/windowsLight/page.config.tsx` (pure-JSON `mergeMixedSection()`) & `src/pages/trg/windowsLight/page.manifest.json`, synced `src/generated/pages.manifest.gen.ts`, wired `validateWindowsLightPagePatch()` (`ERR-POP-02`), and added regression tests (`135/135` tests passing across `16` files, `0` TS lint errors across `app`/`functions`/`admin`, clean `build` & `cf:build`).
- **2026-12-15 (`POPUP-SETTINGS-HYBRID-UPDATE` — Phase `02 / 4`):**
  - Wired global shared popup UX defaults (`cancelLabel`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showOncePerSession`) into `src/runner/entryPopup.tsx`, `src/components/entryPages/{ChatsPage,InstagramEntryPage}/entryPopup.tsx`, and `src/pages/entry/{ChatsPage,InstagramEntryPage}/Page.tsx` (with `try/catch`-guarded `sessionStorage` helpers `ERR-POP-03` and permanently accessible `Escape` + visible dismiss buttons `ERR-POP-04`), added Phase 02 regression tests in `src/runner/entryRouting.test.ts`, and verified live in headless Chromium (`136/136` tests PASS, `0` TS errors, `0` console errors/warnings).
- **2026-12-15 (`POPUP-SETTINGS-HYBRID-UPDATE` — Phase `03 / 4`):**
  - Forwarded `popupConfig={appConfig.popup}` from `src/App.tsx` through `src/trgCore/TrgPageRenderer.tsx`, added `resolveWindowsLightPopupDefaults()` (`0..120000` delay clamp) in `src/pages/trg/windowsLight/Page.tsx`, wired per-popup `enabled`, `autoShowDelayMs`, `confirmActionFeedback`, `showReopenButton`, and shared `showCloseIcon` across `TopBannerTrgPopup`, `MainDialogTrgPopup`, and `FloatingCardNoticeModel` (`ERR-POP-05`), added Phase 03 tests in `windowsLight.test.ts`, and verified live in headless Chromium (`137/137` tests PASS, `0` TS errors, `0` console errors/warnings).
- **2026-12-15 (`POPUP-SETTINGS-HYBRID-UPDATE` — Phase `04 / 4` & `Baseline 59` Freeze):**
  - Updated `admin/src/App.tsx` (`globalTargetObj.popup`, scoped Global PATCH payload, and `sectionLabels.popup = 'Shared Popup & Redirect Runner'`) exposing all 8 shared popup defaults while keeping legacy `autoShowOnEntry` & `autoShowDelayMs` excluded from Global PATCH (`POP-04`, `ERR-POP-06`); rebuilt `admin/dist/*` (`7` files, `551,805` B), expanded `scripts/adminApp.test.ts` (`10` tests), verified `/admin/` live in headless Chromium (`0` console errors/warnings), synchronized `docs/`, `project/`, and `notes/`, verified **`138/138` tests PASS across `16` files**, `0` TS errors, and `npm run cf:build:all` clean (`31` `dist/` files, `7` `admin/dist/` files, `428,117 B` Worker), and froze `notes/BASELINE/59_POST_POPUP_SETTINGS_HYBRID_BASELINE_FREEZE.md`.
- **2026-12-15 (`WINDOWS-LIGHT-BG-AUDIO-UPDATE`):**
  - Downloaded `https://res.cloudinary.com/qunqg4us/video/upload/v1797375296/win.mp3` (`34,992` B) into `src/globalAsset/trgpages/windowsLight/audio/win.mp3`, registered `audio.bgMusic` in `GLOBAL_ASSET_REGISTRY` & `src/pages/trg/windowsLight/page.manifest.json`, added `src/components/trgpages/windowsLight/audioResolver.ts` (local-first + direct Cloudinary fallback), wired continuous full-volume (`volume = 1`, `loop = true`) hidden `<audio>` with user-action unlock, one-shot `onError` fallback, unmount cleanup, and zero mute UI in `src/pages/trg/windowsLight/Page.tsx`, and verified **`139/139` tests PASS**, `0` TS errors, `cf:build` clean, and live headless Chromium audio playback (`HTTP 200`, `readyState=4`, `paused=false`, `0` console errors/warnings).
- **2026-12-15 (`ADMIN-V2-SESSION-PERSISTENCE-UPDATE`):**
  - Added `sessionStorage`-backed Admin V2 session persistence (`admin-v2-session`) in `admin/src/api.ts`, clean auto-restore UI in `admin/src/components/AuthGate.tsx`, and race-safe mount restore + `Disconnect`/`401`/`403` cleanup in `admin/src/App.tsx`; rebuilt `admin/dist/*`, added session tests in `scripts/adminApp.test.ts`, and verified **`140/140` tests PASS**, `0` TS errors, `cf:build:all` clean, and live headless Chromium reload + `Disconnect` persistence (`0` console errors/warnings).
- **2026-12-15 (`GLOBAL-POPUP-DISMISS-LOCK-UPDATE`):**
  - Added `lockPopup` (1-click master lock), `showIgnoreButton`, and `allowEscapeClose` to `PopupConfig` + `resolvePopupDismissPolicy()` in `src/App.Config.ts`; wired across `EntryPopup`, Entry Pages (`ChatsPage`, `InstagramEntryPage`), `windowsLight`, and Admin V2 (`Global App Config -> Shared Popup & Redirect Runner`); rebuilt `admin/dist/*`, verified **`142/142` tests PASS**, `0` TS errors, `cf:build:all` clean, and live headless Chromium locked-popup verification (`0` console errors/warnings).
- **2026-12-15 (`AUTO-TRG-ROUTING-ENTRY-POPUP-FIX`):**
  - Added `shouldSuppressEntryAutoPopup()` and `shouldScheduleAutoTargetRouting()` in `src/runner/entryRouting.tsx` (re-exported via `src/runner/index.ts`), removed `disableAutoPopup={appConfig.routing.autoTrgRouting}` in `src/App.tsx`, and gated both timers on `hasHydratedConfig` so enabling `Auto Target Routing` never hides or breaks Entry Page popups while still unconditionally routing to `activeTrgPageId` after `autoTrgRoutingDelayMs`; added unit tests in `src/runner/entryRouting.test.ts` (**`143/143` tests PASS**, `0` TS errors, `cf:build` clean, and live headless Chromium verification of Admin V2 per-page `Auto Show Delay (ms)` + Global `Auto Target Routing` with `0` console errors/warnings).
- **2026-12-15 (`Baseline 60` Freeze — Active Authoritative Continuation Baseline):**
  - Completed full live forensic audit (`676` pre-freeze workspace files / `7,620,045` bytes, `14` core-file SHA-256 drift anchors, **`143/143` tests PASS across `16` files**, `0` TS lint errors across `app`/`functions`/`admin`, `npm run cf:build:all` clean with `33` `dist/` files, `429,615 B` Worker, `7` `admin/dist/` files, `0` `/manage/` leaks, and `0` generated `wrangler.toml` on disk) and froze `notes/BASELINE/60_CURRENT_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`.
- **2026-12-16 (`034` Audit, `Baseline 61` Freeze & `MANAGE-AND-PLATFORM-HARDENING-UPDATE` — Phase `01 / 5`):**
  - Completed source-verified forensic audit (`notes/034-MANAGE-AND-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md`), froze `notes/BASELINE/61_CURRENT_FORENSIC_CONTINUATION_BASELINE_FREEZE.md` (`689` files / `8,742,447` B), and initialized `notes/MANAGE-AND-PLATFORM-HARDENING-UPDATE/{README,MANIFEST,001..006}.md` (`21` findings across 5 Scope-Locked phases).
  - Executed **Phase 01** (`MNG-01`, `MNG-02`, `MNG-03`) inside `manage/app.js`, `manage/styles.css`, and `scripts/manageApp.test.ts`: stopped fabricating `'memory'` when `/api/health` omits `storageMode` (`'api-online'`/`'api-degraded'`), cleaned `session.modifiedFiles`, `added -> removed`, and compat barrels in `doDeletePage()`, and added explicit `type: 'null'` (`.badge-null`) + in-place `#detail-val-${idx}` cell restoration on `blur` in Flat Config Editor (**`144/144` tests PASS**, `0` TS errors, headless Chromium `/manage/` verified).
- **2026-12-16 (`MANAGE-AND-PLATFORM-HARDENING-UPDATE` — Phase `02 / 5`):**
  - Executed **Phase 02** (`MNG-04`–`MNG-09`) inside `manage/{app.js,zip.js,index.html,styles.css}` and `scripts/manageApp.test.ts`: hardened `installPageEntries()` (`shouldExcludePath` filtering, `Page.tsx` `export default` + zero `node:*` validation, stale `targetPrefix` cleanup + rollback restoration), expanded ZIP export exclusions (`{manage,admin}/.wrangler/`, nested `*/node_modules/`, `.aistudio/`, `public/assets/aistudio/`, `*.sqlite`/`*.db*`), aligned `regenerateCodegenFiles()` banner & `PAGE_MANIFESTS`-first ordering with `scripts/sync-pages.ts`, added `not loaded` pre-import config badges, enforced ZIP32 bounds checks in `writeZip()`, and converted sidebar `.nav-item` items to `<button type="button">` with `:focus-visible` & `aria-current="page"` (**`145/145` tests PASS**, `0` TS errors, `cf:build:manage` PASS, headless Chromium `/manage/` verified).
- **2026-12-16 (`MANAGE-AND-PLATFORM-HARDENING-UPDATE` — Phase `03 / 5`):**
  - Executed **Phase 03** (`MDOC-01`–`MDOC-04`) strictly inside `manage/schema/*`, `manage/MANIFEST.md`, `manage/docs/{02-CREATE-ENTRY-PAGE-GUIDE.md,03-CREATE-TRG-PAGE-GUIDE.md}`, and `scripts/manageApp.test.ts` (zero runtime/UI code edits): aligned `trg-page.props.schema.md` & `03-CREATE-TRG-PAGE-GUIDE.md` with `src/trgCore/TrgPageRenderer.tsx` (`popupConfig`, removed deleted `secondaryTargetLabel`/`onSelectSecondaryTarget`/`onDecision`), separated `EntryPageComponentProps` vs wrapper `EntryPageRendererProps` in `entry-page.props.schema.md` & `02-CREATE-ENTRY-PAGE-GUIDE.md`, updated `manage/MANIFEST.md` to `wrangler.template.toml`, replaced stale `dev.vib.tools` JSON `$id` URLs with `https://messenger-clone.local/manage/schema/...`, and added Phase 03 parity tests (**`146/146` tests PASS**, `0` TS errors, `cf:build:manage` PASS).
- **2026-12-16 (`MANAGE-AND-PLATFORM-HARDENING-UPDATE` — Phase `04 / 5`):**
  - Executed **Phase 04** (`PUB-01`–`PUB-03`) inside `InstagramEntryPage`, `SupportPage`, `windowsLight`, `src/generated/pages.manifest.gen.ts`, and test suites (zero `manage/`, `admin/`, `server.ts`, or `apiEngine.ts` edits): added `showCloseIcon` (`X` button) & `closeAriaLabel` (`'Close notice'`) parity to `InstagramEntryPopup`/`InstagramEntryPage`, removed dead `SupportPage.header.backToEntryLabel` and `windowsLight.bottomBarNotice.backLabel` keys, ran `npm run pages:sync`, updated & expanded test suites (**`146/146` tests PASS**, `0` TS errors), and verified `InstagramEntryPopup` `X` dismissal + `SupportPage`/`windowsLight` rendering live in headless Chromium (`0` console errors/warnings).
- **2026-12-16 (`MANAGE-AND-PLATFORM-HARDENING-UPDATE` — Phase `05 / 5` — Complete):**
  - Executed **Phase 05** (`INFRA-01`–`INFRA-05`) under strict Scope Lock: updated `package.json` `"pretest"` to auto-build `admin/dist` when missing (`INFRA-01`), added `resolvePagesTargetEnvironments()` branch-scoped Cloudflare Pages PATCH isolation + masked `secret_text` preservation in `scripts/cf-auto-provision.ts` (`INFRA-02`), fixed `hasAppliedInitialConfiguredProfiles` cold-start reachability in `src/core/apiEngine.ts` (`INFRA-03`), synced `admin/CLOUDFLARE-DEPLOY.md` (`sessionStorage`), `CLOUDFLARE-DEPLOY.md` (`messenger-clone-r2`, `CF_AUTO_PROVISION_STRICT=false`, `148` tests), `docs/`, and simplified `admin/index.html:10` to `<body class="antialiased">` + rebuilt `admin/dist/` (`INFRA-04`, `INFRA-05`). Verified `npm run clean && npm test` (**`148/148` PASS across `16` files**), `0` TS errors (`compile_applet` + `lint_applet`), `npm run cf:build:all` clean, and headless Chromium `/admin/` (`0` console errors). All **`5 / 5`** phases (`21 / 21` findings) are now complete!
- **2026-12-16 (`035` Audit, `Baseline 62` Freeze & `ADMIN-PANEL-AND-BACKEND-HARDENING-UPDATE` — Phase `01 / 4`):**
  - Completed source-verified forensic audit (`notes/035-ADMIN-PANEL-AND-BACKEND-FORENSIC-AUDIT-REPORT.md`), froze `notes/BASELINE/62_CURRENT_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`, and initialized `notes/ADMIN-PANEL-AND-BACKEND-HARDENING-UPDATE/{README,MANIFEST,001..006}.md` (`19` findings across `4` Scope-Locked phases).
  - Executed **Phase 01** (`ADMIN-BE-01`–`ADMIN-BE-06`) strictly inside `src/core/apiEngine.ts`, `src/App.Config.ts`, `src/App.Config.test.ts`, and `server.test.ts` (zero `admin/`, `manage/`, `src/pages/`, `src/components/`, `server.ts`, or `vite.config.ts` edits): added authenticated `GET /api/admin/config` (`private, no-store`, `ETag`/`304`), synced `chats`/`profileConfig` on `POST /api/admin/config/rollback` & `/reset` with atomic error rollback, short-circuited no-op `PATCH /api/admin/config` (`unchanged: true`, zero history/DB churn), enforced safe-integer `seed` (`400 INVALID_SEED`) + missed-call `chat.lastMsg` sync on rename, moved external `fetchRandomUsers` prefetch outside `withMutationLock()`, and added `200`/`2000` string caps in `validateAppConfigPatch()`. Verified `npm test` (**`150/150` PASS across `16` files**), `npm run lint` (`0` errors), and `npm run cf:build` clean.
- **2026-12-16 (`ADMIN-PANEL-AND-BACKEND-HARDENING-UPDATE` — Phase `02 / 4`):**
  - Executed **Phase 02** (`ADMIN-BE-07`, `ADMIN-UI-06`, `ADMIN-UI-07`) strictly inside `src/core/apiEngine.ts`, `admin/src/{types.ts,api.ts,App.tsx}`, `admin/dist/*`, `server.ts`, `vite.config.ts`, `server.test.ts`, and `scripts/adminApp.test.ts`: added `If-Match` CORS allowance + `configRevision` optimistic concurrency (`409 CONFIG_REVISION_CONFLICT`) on `PATCH /api/admin/config`, `/rollback`, and `/reset`, switched Admin V2 `connectAndSync()` to `GET /api/admin/config` with `If-Match` forwarding, made `fetchConfigHistory()` propagate errors, centralized `401`/`403` `handleActionError()` session clearing across all Admin actions, added `404 Admin UI is disabled` in prod Express when `ENABLE_ADMIN_STATIC=false`, and added `404 Asset not found` in Vite dev for missing `/admin/assets/*`. Verified `npm test` (**`152/152` PASS across `16` files**), `npm run lint` (`0` errors), `npm run cf:build:all`, `GET /admin/assets/missing.js` -> `404`, and headless Chromium `/admin/` (`GET /api/admin/config => 200`, `0` console errors).
- **2026-12-16 (`ADMIN-PANEL-AND-BACKEND-HARDENING-UPDATE` — Phase `03 / 4`):**
  - Executed **Phase 03** (`ADMIN-UI-01`–`05` + `ADMIN-BE-02` client sync) strictly inside `admin/src/App.tsx`, `admin/src/components/{ConfigSection,JsonInspectorSection,LiveDataSection,LivePreviewPane}.tsx`, `admin/dist/*`, and `scripts/adminApp.test.ts` (zero `src/`, `server.ts`, `functions/`, `manage/`, or `vite.config.ts` edits): added cross-section `computeConfigDiffPatch`/`mergeConfigPatches` save, unified `hasUnsavedChanges` + `beforeunload` guard, `chats`/`profileConfig` sync on `PATCH`/`Reset`/`Rollback`, live JSON syntax validation + `Discard Edits` + no-op Save guard, field-aware numeric range & draft-mapping validation + `enumOpts` fallback, scaled `1440px` 3-column `LivePreviewPane` (`ResizeObserver`), and `LiveDataSection` safe-integer seed check + empty-`chats` send guard + modified-row cues. Verified `npm test` (**`153/153` PASS across `16` files**), `npm run lint` (`0` errors), `npm run cf:build:all`, and live headless Chromium Playwright checks (`1440x900` + `390x844` `0px` overflow, `0` console errors).
- **2026-12-16 (`ADMIN-PANEL-AND-BACKEND-HARDENING-UPDATE` — Phase `04 / 4` — Complete):**
  - Executed **Phase 04** (`ADOC-01`–`ADOC-05` + `docs/development/testing.md` + completion ledgers) strictly under documentation Scope Lock (zero runtime code changes in `src/`, `admin/src/`, `server.ts`, `functions/`, `manage/`, or `vite.config.ts`): aligned `MEMORY.md` (`7` SQL tables, `403 ADMIN_ONLY` legacy public writes, `/api/admin/health` response fields), `project/architecture/server-and-api.md` (`/api/admin/health` fields), `docs/api/http-and-edge-api.md` (`GET /api/admin/config`, `chats`/`profileConfig`/`configRevision`/`unchanged`, optional `If-Match` `409 CONFIG_REVISION_CONFLICT`, `400 INVALID_SEED`), `docs/reference/configuration.md` (all `11` shared popup controls + `200`/`2000` string caps), `docs/guides/cloudflare-deployment.md` (`window.sessionStorage` `'admin-v2-session'` active-tab persistence), and `docs/development/testing.md` (`153` tests across `16` files). Verified `npm run pages:sync`, `npm test` (**`153/153` PASS across `16` files**), `npm run lint` (`0` errors), `npm run cf:build:all` clean, and `compile_applet` + `lint_applet` PASS. All **`4 / 4`** phases (`19 / 19` findings) are now complete!
