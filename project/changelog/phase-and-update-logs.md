# Phase & Update History Log

Chronological log of all verified phases and architectural updates.

---

## 0. `PRODUCTION-HARDENING-025-UPDATE` — Phase 04: `/manage/` Safety Guardrail, 100% Docs Parity & Final Production Gate (`2026-12-04`)
- **Scope Lock Verified (`manage/app.js`, `scripts/manageApp.test.ts`, `README.md`, `admin/CLOUDFLARE-DEPLOY.md`, `docs/api/{functions,http-and-edge-api}.md`, `docs/architecture/codebase-structure.md`, `docs/reference/configuration.md`, `docs/coverage-and-qa-report.md`, `notes/PRODUCTION-HARDENING-025-UPDATE/{003,004,005}.md`, `notes/MANIFEST.md`, `project/changelog/phase-and-update-logs.md` — Zero `src/**`, `server.ts`, `functions/**`, or `admin/src/**` Runtime Changes):**
  - Enforced `sameGroup.length <= 1` last-remaining `entry`/`trg` page deletion guard inside `window.doDeletePage()` (`manage/app.js`) mirroring `window.confirmDeletePage()`, with dedicated regression tests in `scripts/manageApp.test.ts` (`AUDIT25-19`).
  - Resolved all `8` verified source-to-docs mismatches across `README.md`, `admin/CLOUDFLARE-DEPLOY.md`, and `docs/**` (`7` SQL tables, `/admin/` trailing-slash redirect & dev-only serving, `6` read-only `apiClient.ts` exports, `21` `workspaceReducer` actions, `AppConfigView = 'chats' | 'support'`, `/api/admin/health` `runtimeLabel`, `GET /api/config` `Cache-Control` + `Vary`, production fail-closed `503 ADMIN_AUTH_NOT_CONFIGURED`, multi-origin `CORS_ALLOWED_ORIGIN`, `ADMIN_FRAME_ANCESTORS` CSP, React V2 `admin/` structure, removal of deleted `WorkspacePage` & `17` dead config keys, and exact verified QA metrics) (`AUDIT25-20`).
  - Verified `npm run pages:sync` PASS, `npm run lint` (`0` errors), `npm test` `107/107` PASS (`0` failures), `npm run build` / `build:admin` / `cf:build` PASS, and `node --check manage/{app,zip}.js` PASS (`4/4` phases completed).

## 0. `PRODUCTION-HARDENING-025-UPDATE` — Phase 03: Admin V2 Hardening, `/admin` Redirect, Cross-Origin Preview & Public Runtime / Dead Configs (`2026-12-04`)
- **Scope Lock Verified (`vite.config.ts`, `admin/vite.config.ts`, `server.ts`, `public/_headers`, `.env.example`, `admin/src/{api.ts,App.tsx}`, `admin/src/components/{ConfigSection,LiveDataSection,LivePreviewPane,OverviewSection,JsonInspectorSection}.tsx`, `src/{App.tsx,App.Config.ts}`, `src/core/workspaceStore.ts`, `src/runner/entryPopup.tsx`, `src/components/trgpages/SupportPage/trgPopup.tsx`, 4 `page.config.tsx`, 4 `page.manifest.json`, `src/generated/pages.manifest.gen.ts`, 7 test files — Zero Public Visual Redesign & Zero `manage/**` or `docs/**` Changes):**
  - Redirected bare `/admin` -> `302 /admin/` preserving query strings in `vite.config.ts` (`AUDIT25-05`) and pinned `root: ADMIN_DIR` + `build.outDir` in `admin/vite.config.ts` (`AUDIT25-16`).
  - Added `ADMIN_FRAME_ANCESTORS` CSP `frame-ancestors` support in `server.ts` (keeping `X-Frame-Options: SAMEORIGIN` default) and strict `resolveSafeHttpBaseUrl()` `http:`/`https:` scheme guard in `admin/src/api.ts` & `LivePreviewPane.tsx` (`AUDIT25-06`).
  - Fixed Admin V2 numeric draft buffering (`numDraft`), prototype-key guard (`FORBIDDEN_PATH_KEYS`), scoped Save Changes with `sanitizeConfigPatchForApi()` (stripping read-only `pageId`), profile/chat/task draft sync + `msgBusy`/`taskBusy` locks clearing inputs only on `true`, `'Offline / Unknown'` health state, and safe `'{}'` JSON inspector fallback (`AUDIT25-13`, `AUDIT25-14`, `AUDIT25-15`).
  - Applied DB-hydrated `profiles.randomizeOnReload` on initial boot (`AUDIT25-10`), surfaced clear `401` public read-auth banner, cleared local `isUnread`/`hasBlueDot` on explicit user chat selection (`AUDIT25-11`), removed all `17` dead config fields (`AUDIT25-12`), and cleaned stale `"or log a follow-up task"` / `"or log a follow-up ticket"` copy (`AUDIT25-18`).
  - Verified `npm run pages:sync` PASS, `npm run lint` (`0` errors), `npm test` `106/106` PASS (`0` failures), `npm run build` / `build:admin` / `cf:build` PASS, and live Playwright Chromium verification (`/` + `/admin` -> `/admin/` + Scoped Save + Live Preview, `0` console errors).

## 0. `PRODUCTION-HARDENING-025-UPDATE` — Phase 02: Backend Security, Caching, Validation, Multi-Origin CORS & SQL Sync (`2026-12-04`)
- **Scope Lock Verified (`src/core/apiEngine.ts`, `src/core/db/sqlStateStore.ts`, `server.ts`, `functions/api/[[path]].ts`, `.env.example`, `server.test.ts`, `functions/api/cloudflareApi.test.ts`, `src/core/db/sqlStateStore.test.ts` — Zero Out-of-Scope Public UI, `admin/**`, `manage/**`, or `docs/**` Changes):**
  - Added production fail-closed `requireAdminAuth` (`503 ADMIN_AUTH_NOT_CONFIGURED` when `API_AUTH_TOKEN` is unset in `NODE_ENV=production` unless `ALLOW_UNAUTHENTICATED_ADMIN=true` or `REQUIRE_ADMIN_AUTH=false`) across Node & Cloudflare Edge (`AUDIT25-03`).
  - Fixed `GET /api/config` (`200` & `304`) to return `Cache-Control: private, no-store` + `Vary: Origin, Authorization, X-Api-Key` when `requireAuthForReads` is active and `public, max-age=0, must-revalidate` + `Vary: Origin` otherwise (`AUDIT25-04`).
  - Made `DELETE /api/admin/chats/:id/messages/:messageId` call-aware so trailing `call` items preserve missed-call `lastMsg` & `isMissedCall` (`AUDIT25-08`).
  - Enforced `ALLOWED_CHAT_PATCH_KEYS` on `PATCH /api/admin/chats/:id` and rejected non-object JSON payloads on `POST /api/admin/config/rollback` (`AUDIT25-09`).
  - Added exported `resolveCorsHeaders()` supporting comma-separated multi-origin `CORS_ALLOWED_ORIGIN` allowlists with `Vary: Origin` across `apiEngine.ts` and `server.ts` error responses (`AUDIT25-16`).
  - Updated `sqlStateStore.ts` `load()` to explicitly return `configHistory: []` when `config_history` has `0` rows so warm isolates clear stale in-memory history (`AUDIT25-17`).
  - Verified `npm run pages:sync` PASS, `npm run lint` (`lint:app` + `lint:functions` + `lint:admin`) `0` errors, `npm test` `105/105` PASS (`0` failures), `npm run build` PASS, `npm run build:admin` PASS, `npm run cf:build` PASS.

## 0. `PRODUCTION-HARDENING-025-UPDATE` — Phase 01: Build, Lint, Legacy Cleanup & Test Suite Recovery (`2026-12-04`)
- **Scope Lock Verified (`src/components/entryPages/index.ts`, deleted `admin/{app.js,styles.css}`, `server.test.ts`, `src/App.Config.test.ts`, `src/components/pageConfig.test.ts`, `src/core/db/sqlStateStore.test.ts`, `functions/api/cloudflareApi.test.ts`, `scripts/manageApp.test.ts` — Zero Out-of-Scope Runtime/UI Changes):**
  - Removed deleted `WorkspacePageComponents` export (`AUDIT25-01`), deleted orphaned legacy vanilla `admin/app.js` & `admin/styles.css` (`AUDIT25-07`), fixed `withApiServer` -> `withServer` typo in `server.test.ts:1173`, and updated all stale test suites to the 4 installed pages and `/api/admin/*` contract (`AUDIT25-02`).
  - Verified `npm run pages:sync` PASS, `npm run lint` (`lint:app` + `lint:functions` + `lint:admin`) `0` errors, `npm test` `102/102` PASS (`0` failures), `npm run build` PASS, `npm run build:admin` PASS, `npm run cf:build` PASS.

## 0. `PRODUCTION-HARDENING-024-UPDATE` — Phase 04: Docs Parity Sync & `Baseline 36` Freeze (`2026-12-04`)
- **Scope Lock Verified (`docs/**`, `notes/{MANIFEST,BASELINE/MANIFEST,BASELINE/36_*,PRODUCTION-HARDENING-024-UPDATE/*}.md`, `project/changelog/phase-and-update-logs.md` — Zero Runtime Code Changes):**
  - Synced `docs/api/http-and-edge-api.md` & `docs/coverage-and-qa-report.md` (`7`-table SQL `config_history`, `admin/` Control Center V2, `lint:admin`/`build:admin`, and `AUDIT-06` intentional read-only demo controls).
  - Updated manifests and froze `notes/BASELINE/36_POST_PRODUCTION_HARDENING_024_BASELINE_FREEZE.md` (`4/4` phases completed).

## 0. `PRODUCTION-HARDENING-024-UPDATE` — Phase 03: Dead Code Hygiene & Root Build/Test Sync (`2026-12-04`)
- **Scope Lock Verified (`src/components/entryPages/ChatsPage/sections/{ChatComposer.tsx,index.ts}`, `src/globalAsset/entryPages/WorkspacePage/**`, `package.json` — Zero Active Public UI or `admin/src/**` Changes):**
  - Deleted unused `ChatComposer.tsx` and removed its export from `sections/index.ts`; deleted orphaned `WorkspacePage/{audio,photos,videos}/.gitkeep` directories (`AUDIT-05`).
  - Added `lint:admin` (`npm --prefix admin run typecheck`) and `build:admin` (`npm --prefix admin run build`) to `package.json`, wiring `lint:admin` into `npm run lint` (`AUDIT-07`).

## 0. `PRODUCTION-HARDENING-024-UPDATE` — Phase 02: Admin Control Center V2 UI Parity & `jsonDraft` Sync (`2026-12-04`)
- **Scope Lock Verified (`admin/src/{types.ts,api.ts,App.tsx}`, `admin/src/components/{LiveDataSection.tsx,ConfigSection.tsx}`, `scripts/adminApp.test.ts` — Zero `src/**`, `server.ts`, or `functions/**` Changes):**
  - Added `ProfileConfig` type (`admin/src/types.ts`) and `applyAdminChatProfiles` (`POST /api/admin/chats/profiles`) + `hasBlueDot`, `details`, `linkedChatId`, `title`, `priority` support (`admin/src/api.ts`).
  - Added **USA Girls Profile Generator** bar, `hasBlueDot` chat toggle, and full Task editing/creation controls (`admin/src/components/LiveDataSection.tsx`, `admin/src/App.tsx`).
  - Synced `jsonDraft` + `jsonErr` with `value` via `useEffect` (`admin/src/components/ConfigSection.tsx`) and added assertions in `scripts/adminApp.test.ts`.

## 0. `PRODUCTION-HARDENING-024-UPDATE` — Phase 01: SQL `config_history` Persistence (`2026-12-04`)
- **Scope Lock Verified (`src/core/db/{schema.ts,sqlStateStore.ts,sqlStateStore.test.ts}` — Zero `src/pages/**`, `src/components/**`, `admin/**`, or `kvStateStore.ts` Changes):**
  - Added `config_history` (`id`, `saved_at`, `config_json`, `sort_order`) as the 7th table in `SCHEMA_STATEMENTS` (`src/core/db/schema.ts`).
  - Added `config_history` hydration (with safe per-row JSON parsing and 10-entry cap) in `load()` and persistence in `executeSnapshotStatements()` + `writeSnapshotWithD1Batch()` (`src/core/db/sqlStateStore.ts`).
  - Updated `SCHEMA_STATEMENTS.length` check (`7`) and added `AUDIT-01` roundtrip + corrupt-row resilience test (`src/core/db/sqlStateStore.test.ts`).

## 0. `ADMIN-V2-REACT-CLOUDFLARE-UPDATE` — Phase 01: Standalone `admin/` React + Vite + Tailwind CSS v4 Scaffold & Typed API Client (`2026-12-04`)
- **Scope Lock Verified (`admin/package.json`, `admin/tsconfig.json`, `admin/vite.config.ts`, `admin/index.html`, `admin/src/{index.css,types.ts,api.ts,main.tsx}` — Zero `src/**`, `server.ts`, `functions/**`, `manage/**`, or root `package.json` Changes):**
  - Added standalone `admin/package.json` (`react@^19.0.1`, `vite@^8.3.0`, `@tailwindcss/vite@^4.3.3`, `lucide-react@^0.546.0`, `typescript@^7.0.2`), `admin/tsconfig.json` (`strict: true`), and `admin/vite.config.ts` (`base: './'`, `outDir: 'dist'`).
  - Added `admin/src/types.ts` and `admin/src/api.ts` with typed `/api/admin/*`, `/api/config`, and `/api/chats` wrappers, `10000ms` `AbortController` timeouts, `AdminApiError`, `localStorage` `apiBaseUrl` persistence, and zero `VITE_*` token exposure.
  - Updated `admin/index.html`, `admin/src/index.css` (Tailwind v4 + `[data-theme="dark"]` variant), and `admin/src/main.tsx` (`9da48e3`).

## 0. Baseline 30 — Post-`PUBLIC-READONLY-ADMIN-V2-UPDATE` Full Completion & Freeze (`2026-12-04`)
- **Track Completed (`4 / 4` Phases):**
  - **Phase 01 (`Backend Strict Read-Only Public API & Admin-Only Isolation`):** Slimmed public `GET /api/health`, added full `GET /api/admin/health`, added `ETag` + `Cache-Control: public, max-age=60, stale-while-revalidate=300` + `304` on `GET /api/config`, isolated all writes/tasks under `/api/admin/*` (`403 ADMIN_ONLY` on public writes), and added 10-entry config history + `POST /api/admin/config/rollback`.
  - **Phase 02 (`Pure Read-Only Static-Like Public App`):** Deleted `WorkspacePage` (`11` files), cleared `PROTECTED_CORE_PAGE_IDS` in `manage/app.js`, converted `apiClient.ts` & `workspaceStore.ts` to read-only, and stripped all composers, ticket forms, mute/read mutations, and workspace controls from `src/`.
  - **Phase 03 (`Advanced admin/ Control Center V2`):** Switched all `admin/app.js` mutations and telemetry to `/api/admin/*`, added **Live Split Preview** (`1440px` Desktop / `390px` Mobile with auto-reload), **Sidebar Search**, **1-Click Config Rollback History**, and updated `scripts/adminApp.test.ts`.
  - **Phase 04 (`Docs Parity Sync & Baseline 30 Freeze`):** Synced `README.md`, `AGENTS.md`, `docs/api/http-and-edge-api.md`, `project/changelog/phase-and-update-logs.md`, `notes/BASELINE/MANIFEST.md`, `notes/PUBLIC-READONLY-ADMIN-V2-UPDATE/{003,005}*.md`, and froze `notes/BASELINE/30_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md`.
