# Phase & Update History Log

Chronological log of all verified phases and architectural updates.

---

## 0. Baseline 30 — Post-`PUBLIC-READONLY-ADMIN-V2-UPDATE` Full Completion & Freeze (`2026-12-04`)
- **Track Completed (`4 / 4` Phases):**
  - **Phase 01 (`Backend Strict Read-Only Public API & Admin-Only Isolation`):** Slimmed public `GET /api/health`, added full `GET /api/admin/health`, added `ETag` + `Cache-Control: public, max-age=60, stale-while-revalidate=300` + `304` on `GET /api/config`, isolated all writes/tasks under `/api/admin/*` (`403 ADMIN_ONLY` on public writes), and added 10-entry config history + `POST /api/admin/config/rollback`.
  - **Phase 02 (`Pure Read-Only Static-Like Public App`):** Deleted `WorkspacePage` (`11` files), cleared `PROTECTED_CORE_PAGE_IDS` in `manage/app.js`, converted `apiClient.ts` & `workspaceStore.ts` to read-only, and stripped all composers, ticket forms, mute/read mutations, and workspace controls from `src/`.
  - **Phase 03 (`Advanced admin/ Control Center V2`):** Switched all `admin/app.js` mutations and telemetry to `/api/admin/*`, added **Live Split Preview** (`1440px` Desktop / `390px` Mobile with auto-reload), **Sidebar Search**, **1-Click Config Rollback History**, and updated `scripts/adminApp.test.ts`.
  - **Phase 04 (`Docs Parity Sync & Baseline 30 Freeze`):** Synced `README.md`, `AGENTS.md`, `docs/api/http-and-edge-api.md`, `project/changelog/phase-and-update-logs.md`, `notes/BASELINE/MANIFEST.md`, `notes/PUBLIC-READONLY-ADMIN-V2-UPDATE/{003,005}*.md`, and froze `notes/BASELINE/30_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md`.

## 0. Baseline 26 — Post-`PRODUCTION-HARDENING-020-UPDATE` Full Verification & Freeze (`2026-12-04`)
- **Scope Lock (Verification & Governance Docs Only — Zero Source/Config/`docs/` Edits):**
  - **Frozen Snapshot:** `notes/BASELINE/26_PRODUCTION_HARDENING_020_VERIFIED_BASELINE_FREEZE.md` (active authoritative continuation baseline, superseding `Baseline 25`).
  - **Updated Governance Logs:** `notes/BASELINE/{README,MANIFEST}.md`, `notes/{MANIFEST,003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md`, and `project/changelog/phase-and-update-logs.md`.
  - **Live Verification Gate:** `431` pre-freeze tracked files (`4,179,184 B`), `251` post-freeze Markdown files (`0` broken relative links), `node --check manage/{app,zip}.js` (OK), `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`98/98` unified across `16` test files), `npm run lint` (`0` errors), `npm run build` (`986ms`, `22` `dist/` files), `npm run cf:build` (`784ms`, `389,129 B` Worker with `0` `node:`/`react` imports), `npm audit --omit=dev` (`0` vulnerabilities), strict `/manage/` isolation (`0` runtime imports, excluded from `dist/` & `.wrangler/functions-dist/`), and live Playwright desktop (`1440x900`) & mobile (`390x844`) verification (`overflowX: 0`, `0` console errors/warnings).

## 0. Production-Hardening-020 Update — Phase 04: Developer Docs & FeatureList 100% Parity Sync (`2026-12-04`)
- **Scope Lock (Docs-Only — `docs/api/functions.md`, `docs/reference/configuration.md`, `docs/development/{testing,release-process}.md`, `docs/coverage-and-qa-report.md`, `docs/architecture/codebase-structure.md` & Governance Logs Only — Zero `src/**`, `server.ts`, `functions/**`, `manage/**`, or `package.json` Changes):**
  - **Findings Resolved (`4 / 4` phases complete — all `17 / 17` findings resolved):** `AUDIT20-17` (Low — all `9` verified doc-vs-code items).
  - **Updated:**
    - `docs/api/functions.md`: Synced `deleteWorkspaceTask` return type (`{ deletedId: number; tasks: WorkspaceTask[] }`), `workspaceReducer` `30` actions (`MERGE_CHAT_THREAD`), `filterChats` (`chat.name` substring matching), `buildTargetRegistry`/`mergeInstalledTargetManifests`, and `express.raw({ type: () => true, limit: '100kb' })`.
    - `docs/reference/configuration.md`: Corrected `profiles.randomizeOnReload` default (`false`), added `PG_SSL='no-verify'`, documented dynamic `FORCE_SYNC_ON_READ` defaults and `CORS_ALLOWED_ORIGIN` same-origin behavior when `API_AUTH_TOKEN` is set.
    - `docs/development/testing.md` & `docs/development/release-process.md`: Synced `npm test` command (`scripts/manageApp.test.ts`), full `16`-file / `98`-test inventory, `npm run pages:sync`, `npm audit --omit=dev`, and runtime `tsx` production deployment notes.
    - `docs/coverage-and-qa-report.md`: Synced `14` HTTP SDK functions, `30` `WorkspaceAction` variants, `98 / 98` tests across `16` files, built-in optional `API_AUTH_TOKEN` auth + brute-force limiter, and live `replaceState`/`popstate` URL history sync.
    - `docs/architecture/codebase-structure.md`: Added `src/pages/{entry,trg}/`, `src/generated/`, `scripts/`, dev-only `manage/`, `src/core/pageManifest.ts`, and documented `src/entryPages/` & `src/trgpages/` as compatibility shims.
  - **Verified:** `docs/` relative link check (`0` broken links), `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`98/98` passing across `16` test files), `npm run lint` (`0` errors), `npm run build` (`1.12s`), `npm run cf:build` (`1.16s`, Worker compiled), `npm audit --omit=dev` (`0` vulnerabilities).

## 0. Production-Hardening-020 Update — Phase 03: Target Registry Filtering & `/manage/` Tooling Hardening (`2026-12-04`)
- **Scope Lock (`src/trgCore/trgRouting.ts`, `src/core/pageManifest.ts`, `manage/app.js`, `src/trgCore/trgRouting.test.ts`, `src/core/pageManifest.test.ts`, `scripts/manageApp.test.ts` & Governance Docs Only — Zero `src/App.tsx`, React UI, Backend API, DB, Express, Edge Worker, or `docs/` Changes):**
  - **Findings Resolved (`3 / 4` phases complete — `16 / 17` findings resolved):** `AUDIT20-12` (Medium), `AUDIT20-16` (Low).
  - **Updated / Added:**
    - `src/trgCore/trgRouting.ts`: Extracted `BUILTIN_TRG_ROUTE_METADATA` and introduced `buildTargetRegistry(INSTALLED_TRG_MANIFESTS)` so `TRG_PAGE_REGISTRY` and `TRG_PAGE_LIST` contain only routes belonging to currently installed target manifests, preventing stale built-in routes from remaining registered when uninstalled (preserving `mergeInstalledTargetManifests` export) (`AUDIT20-12`).
    - `src/core/pageManifest.ts`: Hardened `Array.isArray(baseVal)` branches inside `validateConfigPatchAgainstShape()` and `resolveConfigFromShape()` with recursive `hasForbiddenKeyDeep()` prototype-key checks and element-type consistency validation (`string[]`, `number[]`, `boolean[]`, `object[]`) (`AUDIT20-16`).
    - `manage/app.js`: Added `PROTECTED_CORE_PAGE_IDS = new Set(['workspace-control'])` enforced in both `confirmDeletePage()` and `doDeletePage()` (`AUDIT20-12`); added `hasForbiddenKeyDeep(parsed)` validation in `applyFlatEdit()` for edited JSON arrays and deferred `URL.revokeObjectURL(url)` via `setTimeout(() => URL.revokeObjectURL(url), 1000)` in `exportCleanZip()` (`AUDIT20-16`).
    - `src/trgCore/trgRouting.test.ts`, `src/core/pageManifest.test.ts`, `scripts/manageApp.test.ts`: Added `5` new unit tests (`98 / 98` passing).
  - **Verified:** `node --check manage/{app,zip}.js` OK, `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`98/98` passing across `16` test files), `npm run lint` (`0` errors), `npm run build` (`779ms`), `npm run cf:build` (`672ms`, Worker compiled), and strict `/manage/` isolation verified (`0` runtime imports, absent from `dist/` & `.wrangler/functions-dist/`).

## 0. Production-Hardening-020 Update — Phase 02: Frontend Mobile Hydration, Popup Escape Isolation, Concurrency & Accessibility (`2026-12-03`)
- **Scope Lock (`src/core/workspaceStore.ts`, `src/App.tsx`, `src/pages/trg/SupportPage/Page.tsx`, `src/pages/entry/InstagramEntryPage/Page.tsx`, `src/components/entryPages/ChatsPage/{layout/TopNav.tsx,page.config.tsx}`, `src/pages/entry/ChatsPage/page.manifest.json`, `src/generated/pages.manifest.gen.ts`, 5 page-local popup files, `src/core/workspaceStore.test.ts`, `src/components/pageConfig.test.ts` & Governance Docs Only — Zero Backend API, DB, Express, Edge Worker, `src/trgCore/`, `/manage/`, or `docs/` Changes):**
  - **Findings Resolved (`2 / 4` phases complete — `14 / 17` findings resolved):** `AUDIT20-06` (High), `AUDIT20-09` (Medium), `AUDIT20-10` (Medium), `AUDIT20-11` (Medium), `AUDIT20-13` (Medium), `AUDIT20-15` (Low).
  - **Updated / Added:**
    - `src/core/workspaceStore.ts` & `src/App.tsx`: Added `preserveMobileView?: boolean` on `SELECT_CHAT` and passed `preserveMobileView: true` during initial boot hydration and `popstate` sync so mobile users land on the inbox list (`mobileShowThread: false`) and unread indicators are preserved (`AUDIT20-06`); added `setLastTaskSubmitError()`/`getLastTaskSubmitError()` helpers (`AUDIT20-11`).
    - `src/App.tsx` & all 5 page-local popups (`ChatsPage/entryPopup.tsx`, `InstagramEntryPage/entryPopup.tsx`, `WorkspacePage/entryPopup.tsx`, `SupportPage/trgPopup.tsx`, `windowsLight/trgPopup.tsx`): Attached popup `Escape` listeners in capture phase (`true`) with `event.preventDefault()` and `event.stopImmediatePropagation()` plus global `if (event.defaultPrevented) return;` so closing a popup never fires global `HANDLE_ESCAPE` (`AUDIT20-09`).
    - `src/App.tsx` & `src/pages/trg/SupportPage/Page.tsx`: Added per-chat `chatThreadSeqRef` sequence guard in `handleSelectChat`, `sendingMessageRef` in-flight lock + sequence bump in `handleSendMessage`, and `submittingRef`/`isSubmitting` double-submit guard + prefix-aware `maxLength` (`173` on Help & Troubleshooting) + `2000`-char details cap + exact server error display in `SupportPage` (`AUDIT20-10`, `AUDIT20-11`).
    - `src/components/entryPages/ChatsPage/{layout/TopNav.tsx,page.config.tsx}`, `src/pages/entry/ChatsPage/page.manifest.json`, `src/generated/pages.manifest.gen.ts`: Defaulted `notificationsCount = 0` and changed `notificationsLabel` to `'Notifications'` (`AUDIT20-13`).
    - `src/pages/entry/InstagramEntryPage/Page.tsx`: Added `activeFilter` prop and compact `Filtered: <filter>` + `Show all` reset bar when `activeFilter !== 'All'` (`AUDIT20-15`).
    - `src/core/workspaceStore.test.ts` & `src/components/pageConfig.test.ts`: Added Phase 02 assertions (`93 / 93` passing).
  - **Verified:** `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`93/93` passing across `16` test files), `npm run lint` (`0` errors), `npm run build` (`597ms`), `npm run cf:build` (`591ms`, Worker compiled), and Playwright headless Chromium verification across mobile (`390x844`) and desktop (`1440x900`) journeys (`0` console errors/warnings).

## 0. Production-Hardening-020 Update — Phase 01: Backend Security, Fail-Closed Persistence, D1 Scalability & Prod Runtime Hardening (`2026-12-03`)
- **Scope Lock (`src/core/apiEngine.ts`, `src/core/db/sqlStateStore.ts`, `server.ts`, `package.json`, `server.test.ts`, `functions/api/cloudflareApi.test.ts` & Governance Docs Only — Zero React UI, Components, Pages, Routing, `/manage/`, SQL Schema Tables, or `docs/` Changes):**
  - **Findings Resolved (`1 / 4` phases complete — `8 / 17` findings resolved):** `AUDIT20-01` (High), `AUDIT20-02` (High), `AUDIT20-03` (High), `AUDIT20-04` (High), `AUDIT20-05` (High), `AUDIT20-07` (Medium), `AUDIT20-08` (Medium), `AUDIT20-14` (Low).
  - **Updated / Added:**
    - `src/core/apiEngine.ts`:
      - Added bounded per-IP `authFailureTimestampsByIp` brute-force limiter (`maxAuthFailuresPerMinute = Math.min(Math.max(maxMutatingPerMinute, 5), 30)`) checked before `timingSafeStringEqual` (`429 RATE_LIMITED`) (`AUDIT20-01`).
      - Updated `syncFromPersistence(force, failClosed)` so mutating routes pass `failClosed = true` and return `503 STORAGE_WRITE_FAILED` without mutating state or calling `persistence.save()` if `persistence.load()` throws (`AUDIT20-02`).
      - Added `MAX_MESSAGES_PER_CHAT = 500` and `MAX_WORKSPACE_TASKS = 500` caps with full rollback snapshots (`prevItems`, `prevTasks`) on persistence failure (`AUDIT20-03`).
      - Updated `corsOrigin` / `buildCorsHeaders()` so when `API_AUTH_TOKEN` is configured without an explicit `CORS_ALLOWED_ORIGIN`, wildcard `Access-Control-Allow-Origin: *` is omitted (same-origin default) (`AUDIT20-05`).
      - Tightened `readJsonBody()` so non-empty request bodies missing `Content-Type` return `415 UNSUPPORTED_MEDIA_TYPE` (`AUDIT20-07`).
      - Added `linkedChatId` existence check against `chats` on `POST /api/workspace/tasks` (`400 INVALID_LINKED_CHAT_ID`) (`AUDIT20-08`).
    - `src/core/db/sqlStateStore.ts`: Replaced unbounded trailing `DELETE ... WHERE ... NOT IN (?, ...)` statements in `writeSnapshotWithD1Batch()` with parameter-free leading `DELETE FROM <table>` statements inside the atomic `d1.batch()` transaction (max `13` params/query, permanently avoiding D1's 100-param limit) (`AUDIT20-03`).
    - `server.ts`: Updated raw body middleware to `express.raw({ type: () => true, limit: '100kb' })` so requests without `Content-Type` still deliver raw bytes to `apiEngine` for `415` enforcement (`AUDIT20-07`); added `Permissions-Policy: camera=(), microphone=(), geolocation=()` security header and `Cache-Control: no-store` + resolved CORS headers on Express `413`/`500` error responses (`AUDIT20-14`).
    - `package.json`: Moved `"tsx": "^4.21.0"` from `devDependencies` into `dependencies` so `npm ci --omit=dev && npm start` runs cleanly in production (`AUDIT20-04`).
    - `server.test.ts` & `functions/api/cloudflareApi.test.ts`: Added dedicated Phase 01 tests verifying all 8 fixes (including strict mock D1 `<= 100`-param ceiling with `105+` messages & `105+` tasks, fail-closed `load()` outage `503` + `0` `save()` calls, brute-force `429`, missing `Content-Type` `415`, same-origin CORS, `linkedChatId` `400`, `Permissions-Policy`, `413` `no-store`, and `tsx` in `dependencies`).
  - **Verified:** `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`92/92` passing across `16` test files), `npm run lint` (`0` errors), `npm run build` (`663ms`), `npm run cf:build` (Worker compiled cleanly with `0` `node:`/`react` imports), `npm audit --omit=dev` (`0` vulnerabilities across `122` prod packages).

## 0. Baseline 24 — Post-`PRODUCTION-HARDENING-019-UPDATE` Full Verification & Freeze (`2026-12-03`)
- **Scope Lock (Verification & Governance Docs Only — Zero Source/Config Edits):**
  - **Frozen Snapshot:** `notes/BASELINE/24_PRODUCTION_HARDENING_019_VERIFIED_BASELINE_FREEZE.md` (active authoritative continuation baseline, superseding `Baseline 23`).
  - **Updated Governance Logs:** `notes/BASELINE/{README,MANIFEST}.md`, `notes/{MANIFEST,003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md`, and `project/changelog/phase-and-update-logs.md`.
  - **Live Verification Gate:** `420` pre-freeze tracked files (`3,987,010 B`), `239` Markdown files (`0` broken relative links), `node --check manage/{app,zip}.js` (OK), `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`90/90` unified across `16` test files), `npm run lint` (`0` errors), `npm run build` (`649ms`, `22` `dist/` files), `npm run cf:build` (`616ms`, `384,008 B` Worker with `0` `node:`/`react` imports), strict `/manage/` isolation (`0` runtime imports, excluded from `dist/` & `.wrangler/functions-dist/`), and live Playwright verification (`0` console errors/warnings).

## 0. Production-Hardening-019 Update — Phase 04: Default Copy, Package/Test Hygiene & Docs Parity (`2026-12-03`)
- **Scope Lock (`src/components/entryPages/ChatsPage/page.config.tsx`, `src/pages/entry/ChatsPage/page.manifest.json`, `src/generated/pages.manifest.gen.ts`, `src/components/pageConfig.test.ts`, `package.json`, `docs/api/http-and-edge-api.md`, `docs/reference/configuration.md`, `README.md` & Governance Docs Only — Zero Runtime Logic, Backend, DB, `/manage/`, or Visual Redesign Changes):**
  - **Findings Resolved (`4 / 4` phases complete — all `14 / 14` findings + `DEMO-06` resolved):** `PROD-11` (Low), `PROD-12` (Low), `PROD-13` (Low), `DEMO-06` (Info).
  - **Updated:**
    - `src/components/entryPages/ChatsPage/page.config.tsx`, `src/pages/entry/ChatsPage/page.manifest.json`, `src/generated/pages.manifest.gen.ts`, `src/components/pageConfig.test.ts`: Replaced default `"Lorem ipsum..."` timed popup text with clear English copy (`"Welcome to Messenger Workspace. Continue to the Support Center to browse help topics or log a follow-up task, or ignore to keep chatting."`), synced generated manifest registry via `npm run pages:sync`, and added parity assertions (`PROD-12`).
    - `package.json`: Moved `@types/pg` to `devDependencies` and added `'scripts/manageApp.test.ts'` to `"test"` (`PROD-13`).
    - `docs/api/http-and-edge-api.md`, `docs/reference/configuration.md`, `README.md`: Fixed all verified parity mismatches (`15` routes, `DELETE` `{ deletedId, tasks }`, `PATCH` `details?: string | null` + `400 INVALID_TASK_PATCH`/`401`/`415`/`429`, `apiTimeoutMs` `500..60000`, all `13` env vars including `TRUST_PROXY`, `&chat=` URL sync, `InstagramEntryPage` auto-popup, dynamic `PAGE_MANIFESTS`, `public/_headers`, `.nvmrc` `22`, unified `90`-test count across `16` files) and documented `DEMO-06` (`PROD-11`, `DEMO-06`).
  - **Verified:** `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`90/90` unified across `16` test files), `npm run lint` (`0` errors), `npm run build` (`593ms`, `dist/manage` absent), `npm run cf:build` (`502ms`, Worker compiled with `0` `node:`/`react` imports), `0` broken relative links, and Playwright live browser check (`0` console errors/warnings).

## 0. Production-Hardening-019 Update — Phase 03: Frontend Config Hydration, Error Visibility & UX Reliability (`2026-12-03`)
- **Scope Lock (`src/App.tsx`, `src/pages/entry/WorkspacePage/Page.tsx`, `src/trgCore/TrgPageRenderer.tsx`, `src/pages/trg/windowsLight/Page.tsx`, `src/core/apiClient.ts`, `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx`, `src/core/apiClient.test.ts` & Governance Docs Only — Zero Visual Redesign, Settings Modal, `server.ts`, `functions/`, `src/core/db/`, `manage/`, `package.json`, or `docs/` Changes):**
  - **Findings Resolved (`3 / 4` phases complete — `11 / 14` findings resolved):** `PROD-01` (High), `PROD-07` (Medium), `PROD-14` (Low).
  - **Updated / Added:**
    - `src/App.tsx`: Captured initial URL params once in `initialUrlOverridesRef`, delayed `window.history.replaceState` until `hasHydratedConfig`, extracted reusable `refreshFromApi(isInitialBoot)`, and ordered `SELECT_CHAT` before `SET_VIEW` during initial hydration so persisted server `routing` & `defaultChatId` hydrate cleanly on `/` without clobbering `?view=` URL overrides (`PROD-01`); surfaced boot hydration errors to `errorBanner`, passed `errorBanner`/`onDismissError` to `WorkspacePage` & `TrgPageRenderer`, wired `onAuthTokenApplied` auto-rehydration, added `handleSelectChat` `markChatRead` failure rollback + banner, preserved exact `400`/`401`/`403`/`429` error messages in `handleApplyProfiles`, and returned `handleAddTask(...)` (`Promise<boolean>`) from `onWindowsLightDecision` (`PROD-07`).
    - `src/pages/entry/WorkspacePage/Page.tsx`: Rendered inline dismissible `role="alert"` `errorBanner`, wired `onAuthTokenApplied?.()` to `Apply Token`/`Clear`, awaited task create (`handleSubmit`) & edit (`Save Task`) with pending guards, and added empty-tasks state `<Card>` (`PROD-07`).
    - `src/trgCore/TrgPageRenderer.tsx` & `src/pages/trg/windowsLight/Page.tsx`: Rendered inline dismissible `role="alert"` `errorBanner` inside a `flex-1 min-h-0 flex flex-col overflow-hidden` container and awaited `onDecision` before displaying `actionFeedback` (`PROD-07`).
    - `src/core/apiClient.ts`: Propagated HTTP `status` on non-OK `ApiResult` responses (`PROD-07`) and attached `Content-Type: application/json` only when `options.body !== undefined` (`PROD-14`).
    - `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx`: Exported `extractSafeHttpUrl()` to extract embedded `http://`/`https://` URLs cleanly in `Media, files and links` (`PROD-14`).
    - `src/core/apiClient.test.ts`: Added `3` unit tests covering `PROD-07` & `PROD-14`.
  - **Verified:** `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`82/82`), `npx tsx --test scripts/manageApp.test.ts` (`8/8`), `npm run lint` (`0` errors), `npm run build` (`614ms`, `dist/manage` absent), `npm run cf:build` (`592ms`, Worker compiled with `0` `node:`/`react` imports), and Playwright live browser verification (`0` console errors/warnings).

## 0. Production-Hardening-019 Update — Phase 02: Security, Rate-Limiting, Server Lifecycle & Edge/ZIP Hardening (`2026-12-03`)
- **Scope Lock (`src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts`, `public/_headers`, `manage/zip.js`, test suites & Governance Docs Only — Zero React UI, `src/App.tsx`, `src/core/db/*`, `src/App.Config.ts`, `package.json`, or `docs/` Changes):**
  - **Findings Resolved (`2 / 4` phases complete — `8 / 14` findings resolved):** `PROD-04` (Medium), `PROD-05` (Medium), `PROD-09` (Medium), `PROD-10` (Medium).
  - **Updated:**
    - `src/core/apiEngine.ts`: Added pure Web Standard constant-time `timingSafeStringEqual()` for API auth token checks (`PROD-05`) and added `trustProxyHeaders?: boolean` gating `extractClientIpKey()` (`x-messenger-client-ip` on Express, `cf-connecting-ip`/`x-forwarded-for` on Cloudflare Edge) (`PROD-04`).
    - `server.ts`: Defaulted Express `trust proxy` to `false` (configurable via `TRUST_PROXY`), stripped forged `x-messenger-client-ip` and stamped authoritative `req.ip || req.socket?.remoteAddress || 'local'` (`PROD-04`), replaced trailing `...options` spread with explicit `??` env-preserving merges (`PROD-05`), added `/assets` `404` handler before SPA `app.get('*')`, and upgraded `SIGINT`/`SIGTERM` shutdown with `closeIdleConnections?.()`, `viteServer?.close()`, `disposeOnce()`, and `5000ms` `.unref()` forced-exit fallback (`PROD-09`).
    - `functions/api/[[path]].ts`: Defaulted `trustProxyHeaders: true` on Edge and keyed custom `options.persistence` engines by resolved `context.env` security flags (`PROD-04`, `PROD-05`).
    - `public/_headers`: Added `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and `/src/pages/*` cache headers (`PROD-10`).
    - `manage/zip.js`: Added overflow-safe header/data bounds validation, `MAX_ZIP_ENTRIES` (`5000`), `20 MB` per-entry & `50 MB` total decompressed caps (with streaming DEFLATE abort), and CRC-32 verification (`PROD-10`).
    - `server.test.ts`, `functions/api/cloudflareApi.test.ts`, `scripts/manageApp.test.ts`: Added `4` regression tests covering `PROD-04`, `PROD-05`, `PROD-09`, and `PROD-10`.
  - **Verified:** `node --check manage/{zip,app}.js` OK, `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`79/79`), `npx tsx --test scripts/manageApp.test.ts` (`8/8`), `npm run lint` (`0` errors), `npm run build` (`561ms`, `dist/manage` absent), `npm run cf:build` (`532ms`, Worker compiled with `0` `node:`/`react` imports).

## 0. Production-Hardening-019 Update — Phase 01: Backend Data Integrity & Multi-DB Correctness (`2026-12-03`)
- **Scope Lock (`src/core/apiEngine.ts`, `src/core/db/sqlStateStore.ts`, `src/core/db/nodeDbAdapter.ts`, `functions/api/edgeDbAdapter.ts`, `src/App.Config.ts`, test suites & Governance Docs Only — Zero React UI, `src/App.tsx`, `server.ts`, `functions/api/[[path]].ts`, `manage/`, `public/`, `package.json`, or `docs/` Changes):**
  - **Findings Resolved (`1 / 4` phases complete — `4 / 14` findings resolved):** `PROD-02` (High), `PROD-03` (High), `PROD-06` (Medium), `PROD-08` (Medium).
  - **Updated:**
    - `src/core/apiEngine.ts`: Added `ALLOWED_TASK_PATCH_KEYS` unknown-key guard (`400 INVALID_TASK_PATCH`) and atomic staged validation in `PATCH /api/workspace/tasks/:id` so invalid fields never leave partial in-memory task mutations (`PROD-02`); serialized `persistence.ping()` and persistence-reading `GET` requests inside `handleRequest()` via `withMutationLock(...)` (`PROD-06`).
    - `src/core/db/sqlStateStore.ts`: Added `hasSavedSnapshot = profileRows.length > 0 || chatRows.length > 0` in `load()` so deleting all workspace tasks persists `tasks: []` without resurrecting `INITIAL_WORKSPACE_TASKS` (`PROD-03`); converted all `10` `NOT IN (...)` statements in `executeSnapshotStatements()` and `writeSnapshotWithD1Batch()` to parameterized `?, ?, ...` bound statements (`PROD-06`).
    - `src/core/db/nodeDbAdapter.ts` & `functions/api/edgeDbAdapter.ts`: Rejected nested `BEGIN` calls explicitly in `createPgPoolConnector()`, `createNodeNeonHttpConnector()`, and `createNeonHttpConnector()` (`PROD-06`).
    - `src/App.Config.ts`: Added `ALLOWED_SITE_KEYS`, `ALLOWED_ROUTING_KEYS`, `ALLOWED_POPUP_KEYS`, `ALLOWED_PROFILES_KEYS` and `findUnknownKey()` inside `validateAppConfigPatch()` to reject unknown and prototype-pollution nested keys (`PROD-08`).
    - `src/core/db/sqlStateStore.test.ts` & `src/App.Config.test.ts`: Added `3` regression tests verifying `PROD-02`, `PROD-03`, `PROD-06`, and `PROD-08`.
  - **Verified:** `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`76/76`), `npx tsx --test scripts/manageApp.test.ts` (`7/7`), `npm run lint` (`0` errors), `npm run build` (`590ms`, `dist/manage` absent), `npm run cf:build` (`566ms`, Worker compiled with `0` `node:`/`react` imports).

## 0. Baseline 22 — Post-`POST-AUDIT-018-HARDENING-UPDATE` Full Verification & Freeze (`2026-12-03`)
- **Scope Lock (Verification & Governance Docs Only — Zero Source/Config Edits):**
  - **Frozen Snapshot:** `notes/BASELINE/22_POST_AUDIT_018_HARDENING_VERIFIED_BASELINE_FREEZE.md` (active authoritative continuation baseline, superseding `Baseline 21`).
  - **Updated Governance Logs:** `notes/BASELINE/{README,MANIFEST}.md`, `notes/{MANIFEST,003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md`, and `project/changelog/phase-and-update-logs.md`.
  - **Live Verification Gate:** `404` pre-freeze tracked files (`3,787,950 B`), `228` Markdown files (`0` broken relative links), `node --check manage/{app,zip}.js` (OK), `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`73/73` across `14` test files), `scripts/manageApp.test.ts` (`7/7`), `npm run lint` (`0` errors), `npm run build` (`626ms`, `22` `dist/` files), `npm run cf:build` (`530ms`, `378,804 B` Worker with `0` `node:`/`react` imports), and strict `/manage/` isolation (`0` runtime imports, excluded from `dist/` & `.wrangler/functions-dist/`).

## 0. Post-Audit-018 Hardening Update — Phase 03: `/manage/` Frozen Schema Docs, Guides & Root `README.md` 100% Parity Sync (`2026-12-03`)
- **Scope Lock (Documentation-Only — `manage/schema/*.md`, `manage/docs/{02,03,05}-*.md`, `README.md` & Governance Docs Only — Zero `src/**`, `functions/**`, `server.ts`, `manage/*.{html,js,css}`, `scripts/**`, or `package.json` Changes):**
  - **Findings Resolved (`3 / 3` phases complete — all `AUDIT-01`–`AUDIT-06` resolved):** `AUDIT-05`, `AUDIT-06`.
  - **Updated:**
    - `manage/schema/entry-page.props.schema.md`: Synced `pagesConfig?: Partial<AppPagesConfig>` and required `onOpenEntryPopup: (sourceTrigger?: string) => void` with `src/runner/entryRouting.tsx`.
    - `manage/schema/trg-page.props.schema.md`: Corrected `TrgPageRenderer.tsx` `onDecision` line reference (`L55` → `L49`).
    - `manage/schema/db-page-configs.schema.md` & `manage/schema/MANIFEST.md`: Updated `sqlStateStore.ts` line references (`L22–35, L100–105`) and dynamic `ENTRY_PAGE_IDS` / `INSTALLED_ENTRY_PAGE_IDS` / `PAGE_MANIFESTS` group parity description.
    - `manage/docs/{02-CREATE-ENTRY-PAGE-GUIDE,03-CREATE-TRG-PAGE-GUIDE,05-AI-AGENT-WORKFLOW-AND-CHECKLIST}.md`: Documented automatic dynamic component/route/DB discovery via `npm run pages:sync` and clarified optional `src/App.Config.ts` default/trigger updates.
    - `README.md`: Added standalone `/manage/` Cloudflare Pages deploy reference (`manage/CLOUDFLARE-DEPLOY.md`), updated exact verified test counts (`73` app tests across `14` files + `7` standalone `/manage/` tests), corrected `page.manifest.json`, and added `storageHealthy` to `/api/health`.
  - **Verified:** `8/8` modified markdown files checked (`0` broken relative links), `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`73/73`), `scripts/manageApp.test.ts` (`7/7`), `npm run lint` (`0` errors), `npm run build` (`787ms`), `npm run cf:build` (`577ms`, Worker compiled cleanly).

## 0. Post-Audit-018 Hardening Update — Phase 02: `/manage/` Standalone Security, Validation & Error-Handling Hardening (`2026-12-03`)
- **Scope Lock (`manage/app.js`, `manage/index.html`, standalone `scripts/manageApp.test.ts` & Governance Docs Only — Zero `src/**`, `functions/**`, `server.ts`, `package.json`, `manage/schema/**`, `manage/docs/**`, or `README.md` Changes):**
  - **Findings Resolved (`2 / 3` phases complete):** `AUDIT-01` (`/manage/`), `AUDIT-03`.
  - **Updated / Added:**
    - `manage/app.js`: Added `normalizeSafeRelativePath()` blocking `..`, `.`, `//`, and `\0` across project/ZIP/page imports; aligned `validateManifestObject()` 100% with `manage/schema/page.manifest.schema.json` (`additionalProperties: false`, untrimmed slug/folderName regexes, intra-manifest unique `routeIds`, optional `meta.*`, recursive `hasForbiddenKeyDeep()` prototype guard); made `regenerateCodegenFiles()` return `boolean` gating `handleManualRegenerate()`, `commitPageDetail()`, `doDeletePage()`, `installPageEntries()` (with rollback), and `exportCleanZip()`; wrapped all 4 file-input `change` listeners in `try/catch/finally` with toast/log + `.value = ''`; hardened `loadPreviewFrame()` to permit only relative `/` (non-`//`) or `http:`/`https:` URLs.
    - `manage/index.html`: Wired the manual regenerate button to `onclick="handleManualRegenerate()"`.
    - `scripts/manageApp.test.ts`: Added standalone `node:vm` sandbox verification suite (`7/7` passing) without violating `/manage/` isolation.
  - **Verified:** `node --check manage/{app,zip}.js` OK, `npx --yes tsx --test scripts/manageApp.test.ts` (`7/7`), `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`73/73`), `npm run lint` (`0` errors), `npm run build` (`487ms`), `npm run cf:build` (`537ms`, Worker compiled cleanly, `0` `/manage/` leaks).

## 0. Post-Audit-018 Hardening Update — Phase 01: Core Manifest Validator, Dynamic `TRG_PAGE_LIST` & Backend/Edge Resilience (`2026-12-03`)
- **Scope Lock (`src/core/pageManifest.ts`, `src/trgCore/trgRouting.ts`, `src/core/db/sqlStateStore.ts`, `functions/api/{kvStateStore,[[path]]}.ts`, `src/App.Config.ts`, test suites & Governance Docs Only — Zero UI, `server.ts`, `manage/*`, or `README.md` Changes):**
  - **Findings Resolved (`1 / 3` phases complete):** `AUDIT-01` (core), `AUDIT-02`, `AUDIT-04`.
  - **Updated:**
    - `src/core/pageManifest.ts`: Added `ALLOWED_MANIFEST_ROOT_KEYS`, `ALLOWED_MANIFEST_META_KEYS`, `OPTIONAL_MANIFEST_META_STRINGS`, `ALLOWED_MANIFEST_ASSETS_KEYS`, `findUnknownKey()`, and recursive `hasForbiddenKeyDeep()` enforcing `additionalProperties: false`, optional `meta.*` validation, and prototype-pollution rejection inside `validatePageManifest()`.
    - `src/trgCore/trgRouting.ts`: Exported `mergeInstalledTargetManifests()` and moved dynamic `INSTALLED_TRG_MANIFESTS` merging *before* `TRG_PAGE_LIST` evaluation so newly installed target pages appear immediately in all target selectors.
    - `src/core/db/sqlStateStore.ts` & `functions/api/kvStateStore.ts`: Propagated real DB/KV I/O read failures out of `load()` (while keeping malformed JSON handling safe) so `apiEngine.ts` retries hydration automatically after transient outages.
    - `functions/api/[[path]].ts`: Keyed `d1EnginesByBinding` and `kvEnginesByBinding` by both binding object and resolved env security options (`buildSecurityCacheKey` / `getOrCreateBindingEngine`, bounded to `8` entries per binding).
    - `src/App.Config.ts`: Updated `validateAppConfigPatch()` error strings to print dynamic `VALID_PROVIDER_ENTRY_IDS` and `VALID_TRG_ROUTE_IDS`.
    - `src/core/pageManifest.test.ts`, `src/trgCore/trgRouting.test.ts`, `src/core/db/sqlStateStore.test.ts`, `functions/api/cloudflareApi.test.ts`: Added unit & integration coverage (`73/73` tests passing across `14` files).
  - **Verified:** `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`73/73`), `npm run lint` (`0` errors), `npm run build` (`529ms`), `npm run cf:build` (`515ms`, Worker compiled with `0` `node:`/`react` imports).

## 0. Baseline 20 — Post-`MANAGE-FULL-PARITY-UPDATE` Full Verification & Freeze (`2026-12-03`)
- **Scope Lock (Verification & Governance Docs Only — Zero Source/Config Edits):**
  - **Frozen Snapshot:** `notes/BASELINE/20_MANAGE_FULL_PARITY_VERIFIED_BASELINE_FREEZE.md` (active authoritative continuation baseline, superseding `Baseline 19`).
  - **Updated Governance Logs:** `notes/BASELINE/{README,MANIFEST}.md`, `notes/{MANIFEST,003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md`, and `project/changelog/phase-and-update-logs.md`.
  - **Live Verification Gate:** `npm run pages:sync` (`3 entry + 2 trg`), `npm test` (`70/70` across `14` test files), `npm run lint` (`0` errors), `npm run build` (`523ms`, `22` `dist/` files), `npm run cf:build` (`525ms`, Worker compiled with `0` `node:`/`react` imports), `node --check manage/{app,zip}.js` (OK), and strict `/manage/` isolation (`0` runtime imports, excluded from `dist/` & `.wrangler/functions-dist/`).

## 1. Manage Full Parity Update — Phase 02: `/manage/` Package Installer Guards & Docs/Schema Sync (`2026-12-03`)
- **Scope Lock (`manage/app.js`, `manage/schema/db-page-configs.schema.md`, `manage/docs/{01,04,06}*.md`, & Governance Docs Only — Zero `src/*`, `scripts/*`, `server.ts`, or `functions/*` Changes):**
  - **Findings Resolved (`2` runtime + `2` doc parity):** `MP-02`, `MP-03`, `MP-04` (doc), `MP-05` (docs) (`2 / 2` phases complete; all `5 / 5` findings `MP-01`–`MP-05` resolved).
  - **Updated:**
    - `manage/app.js`: Enforced required `Page.tsx` existence in `parseManifestsFromSessionFiles()` and `installPageEntries()`, added safe `JSON.parse()` `try/catch` handling on page import, and added duplicate `(group, folderName)` collision rejection in `installPageEntries()` and `regenerateCodegenFiles()` (`seenFolders`).
    - `manage/schema/db-page-configs.schema.md`: Synced `resolvePageGroup(pageId)` contract with `INSTALLED_ENTRY_PAGE_IDS` & `PAGE_MANIFESTS[pageId]?.group === 'entry'`.
    - `manage/docs/{01-PAGES-ARCHITECTURE,04-ASSETS-CONFIG-AND-VALIDATION,06-TROUBLESHOOTING-AND-FAQ}.md`: Standardized CLI command references to `npm run pages:sync` (noting `npm run sync:pages` as alias) and updated directory/collision checklist items.
  - **Verified:** `node --check manage/app.js` OK, `npm run pages:sync` OK, `npm test` (`70/70` passing), `npm run lint` (`0` errors), and `npm run cf:build` (`532ms` + Cloudflare Worker compiled cleanly).

## 1. Manage Full Parity Update — Phase 01: Core Manifest Schema Validator, Dynamic DB `page_group` & Renderer Prop Parity (`2026-12-03`)
- **Scope Lock (`src/core/pageManifest.ts`, `src/core/db/sqlStateStore.ts`, `src/runner/entryRouting.tsx`, `src/trgCore/TrgPageRenderer.tsx`, `src/core/pageManifest.test.ts`, `src/components/pageConfig.test.ts`, `src/core/db/sqlStateStore.test.ts`, & Governance Docs Only — Zero `/manage/*`, `src/pages/*`, `server.ts`, or `functions/*` Changes):**
  - **Findings Resolved (`3` code-side):** `MP-01`, `MP-04` (code), `MP-05` (code) (`1 / 2` phases complete).
  - **Updated:**
    - `src/core/pageManifest.ts`: Added `VALID_FOLDER_NAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/`, untrimmed `VALID_PAGE_ID_RE` check on `pageId` and `routeIds`, non-empty `routeIds.length > 0` check, duplicate `routeId` rejection inside `validatePageManifest()`, and `raw.config.pageId === raw.pageId` parity enforcement.
    - `src/core/db/sqlStateStore.ts`: Imported `INSTALLED_ENTRY_PAGE_IDS` and `PAGE_MANIFESTS` from `src/generated/pages.manifest.gen.ts` and updated `VALID_ENTRY_PAGE_ID_SET` / `resolvePageGroup(pageId)` so dynamically installed `entry` pages persist in `page_configs` with `page_group = 'entry'`.
    - `src/runner/entryRouting.tsx` & `src/trgCore/TrgPageRenderer.tsx`: Widened `pagesConfig` prop types from narrow `Pick<AppPagesConfig, ...>` to `Partial<AppPagesConfig>`.
    - `src/core/pageManifest.test.ts`, `src/components/pageConfig.test.ts`, & `src/core/db/sqlStateStore.test.ts`: Added unit & SQL persistence tests for `MP-01` and `MP-04` (`70/70` tests passing).

## 1. Production Bugfix Update — Phase 04: Demo-Only Feature Labeling, Docs Sync & `Baseline 12` Freeze (`2026-12-04`)
- **Scope Lock (`src/components/entryPages/ChatsPage/**`, `src/pages/entry/InstagramEntryPage/Page.tsx`, `README.md`, `notes/**`, `project/changelog/phase-and-update-logs.md` — Zero Backend, DB, or Routing Logic Changes):**
  - **Findings Resolved:** `DEMO-01`–`DEMO-05`, `BUG-10` (`4 / 4` phases complete).
  - **Updated / Added:**
    - `src/components/entryPages/ChatsPage/{sections/{ChatArea,ChatComposer},layout/TopNav}.tsx` & `src/pages/entry/InstagramEntryPage/Page.tsx`: Added clear `(Demo)` `title` hover tooltips on simulated call buttons, composer media/sticker/GIF/emoji buttons, and `TopNav` center tabs while preserving existing `aria-label` selectors.
    - `README.md`: Documented `requireAuthForReads`, `forceSyncOnRead`, and explicit `Demo / Simulated Controls (DEMO-01–DEMO-05)` section.
    - `notes/BASELINE/12_PRODUCTION_BUGFIX_VERIFIED_BASELINE_FREEZE.md` & `notes/{MANIFEST,BASELINE/MANIFEST,PRODUCTION-BUGFIX-UPDATE/{003,005}*.md}`: Froze `Baseline 12` and marked `PRODUCTION-BUGFIX-UPDATE` `4 / 4` completed.

## 2. Production Bugfix Update — Phase 03: True Standalone Page Package Decoupling (`2026-12-04`)
- **Scope Lock (`src/pages/{entry,trg}/**`, `src/entryPages/**`, `src/trgpages/**`, & Governance Docs Only — Zero `App.tsx`, `apiEngine.ts`, `sqlStateStore.ts`, `server.ts`, `functions/`, or `manage/` Changes):**
  - **Bugs Resolved (`1`):** `BUG-09`.
  - **Updated:**
    - `src/pages/entry/{ChatsPage,InstagramEntryPage,WorkspacePage}/Page.tsx` & `src/pages/trg/{SupportPage,windowsLight}/Page.tsx`: Moved canonical page implementations into `src/pages/{entry,trg}/<Page>/Page.tsx` with `../../../` relative imports and `export default` for `pages.ui.gen.ts`.
    - `src/entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}.tsx` & `src/trgpages/{SupportPage,windowsLight}.tsx`: Converted into thin compatibility barrels re-exporting from `../pages/{entry,trg}/<Page>/Page`.
  - **Docs Updated:** `notes/PRODUCTION-BUGFIX-UPDATE/{003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md` (`3 / 4` completed) and `project/changelog/phase-and-update-logs.md`.

## 2. Production Bugfix Update — Phase 02: D1 Batch, Edge Concurrency & Security Hardening (`2026-12-04`)
- **Scope Lock (`src/core/db/sqlStateStore.ts`, `src/core/apiEngine.ts`, & Governance Docs Only — Zero React UI, `App.tsx`, `server.ts`, `functions/`, or `manage/` Changes):**
  - **Bugs Resolved (`4`):** `BUG-03`, `BUG-06`, `BUG-07`, `BUG-08`.
  - **Updated:**
    - `/src/core/db/sqlStateStore.ts`: Added stale `page_configs` `DELETE` reconciliation inside `writeSnapshotWithD1Batch()` for 1:1 parity with `executeSnapshotStatements()`.
    - `/src/core/apiEngine.ts`: Added `requireAuthForReads?: boolean` and `forceSyncOnRead?: boolean` to `CreateApiEngineOptions`, enforced `apiAuthToken` on `GET`/`HEAD` business routes when `requireAuthForReads` is enabled, forced fresh persistence sync when `forceSyncOnRead` is enabled, and added periodic expired-entry pruning for `mutatingTimestampsByIp` inside `isRateLimited()`.
  - **Docs Updated:** `notes/PRODUCTION-BUGFIX-UPDATE/{003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md` (`2 / 4` completed) and `project/changelog/phase-and-update-logs.md`.

## 2. Production Bugfix Update — Phase 01: Critical UI, Routing & Client Telemetry Fixes (`2026-12-04`)
- **Scope Lock (`src/entryPages/InstagramEntryPage.tsx`, `src/trgpages/SupportPage.tsx`, `src/App.tsx`, `src/core/apiClient.ts`, & Governance Docs Only — Zero `apiEngine.ts`, `sqlStateStore.ts`, `server.ts`, `functions/`, or `manage/` Changes):**
  - **Bugs Resolved (`4`):** `BUG-01`, `BUG-02`, `BUG-04`, `BUG-05`.
  - **Updated:**
    - `/src/entryPages/InstagramEntryPage.tsx`: Added `disableAutoPopup?: boolean` prop and guarded timed popup `useEffect` against colliding with `autoTrgRouting`.
    - `/src/trgpages/SupportPage.tsx`: Relaxed `PAGE_ICON` key type and added `?? LifeBuoy` fallback for newly installed target routes.
    - `/src/App.tsx`: Added optional chaining `appConfig.pages?.[ENTRY_PAGE_IDS.chats]?.topNav` and validated `?chat=` popstate overrides against live `chatsRef.current`.
    - `/src/core/apiClient.ts`: Added `storageHealthy?: boolean` to `ApiHealthInfo` and surfaced degraded storage status in `formatRuntimeDisplay()`.
  - **Docs Updated:** `notes/PRODUCTION-BUGFIX-UPDATE/{003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md` (`1 / 4` completed) and `project/changelog/phase-and-update-logs.md`.

## 6. JSON Page Manager Update — Phase 06: Docs Sync & `Baseline 11` Freeze (`2026-12-04`)
- **Scope Lock (`README.md`, `AGENTS.md`, `notes/**`, `project/changelog/phase-and-update-logs.md` — Zero Runtime Code Changes):**
  - **Updated / Added:**
    - `/README.md` & `/AGENTS.md`: Documented `src/pages/{entry,trg}/`, `page.manifest.json`, `npm run pages:sync`, and strict `/manage/` isolation rules.
    - `/notes/BASELINE/11_JSON_PAGE_MANAGER_VERIFIED_BASELINE_FREEZE.md` & `/notes/BASELINE/MANIFEST.md`: Froze `Baseline 11` as the active authoritative continuation baseline (`6/6` phases complete).
    - `/notes/MANIFEST.md` & `/notes/JSON-PAGE-MANAGER-UPDATE/{003,005}*.md`: Marked `JSON-PAGE-MANAGER-UPDATE` `6 / 6` completed.

## 5. JSON Page Manager Update — Phase 05: `/manage/` Browser-Based Page Manager & JSON Session Editor (`2026-12-04`)
- **Scope Lock (`manage/{index.html,styles.css,zip.js,app.js}` & Governance Docs Only — Zero `src/**`, `server.ts`, `functions/`, or `package.json` Changes):**
  - **Added:**
    - `/manage/zip.js`: Zero-dependency pure-JS browser ZIP reader (STORE + `DecompressionStream('deflate-raw')`) and CRC-32 ZIP writer.
    - `/manage/{index.html,styles.css,app.js}`: Offline-safe, zero-CDN Page Manager supporting folder/`.zip` import, grouped `EntryPages`/`trgPages` tables, schema-protected JSON config editor, page install/remove (with last-page protection), live `/` iframe preview, in-browser `pages.{manifest,ui}.gen.ts` regeneration, and clean `.zip` export strictly excluding `manage/`, `node_modules/`, `dist/`, `.wrangler/`, `.git/`, and `data/`.
  - **Docs Updated:** `notes/JSON-PAGE-MANAGER-UPDATE/{003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md` (`5 / 6` completed) and `project/changelog/phase-and-update-logs.md`.

## 4. JSON Page Manager Update — Phase 04: Dev-Only `/manage/` Route Isolation & Production Exclusion (`2026-12-04`)
- **Scope Lock (`server.ts`, `vite.config.ts`, `server.test.ts`, & Governance Docs Only — Zero `src/pages/**`, `manage/`, or `functions/` Changes):**
  - **Findings Resolved (`JPM-08`):**
  - **Updated:**
    - `/server.ts`: Mounted `<root>/manage/` at `/manage` strictly inside `if (!isProd)` with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`, guarded by `fs.existsSync(manageDir)`.
    - `/vite.config.ts`: Added `serve-dev-manage-tool` (`apply: 'serve'`) with path-traversal protection and added `dist/manage` cleanup inside `copy-unbundled-src-assets`.
    - `/server.test.ts`: Added isolation verification test confirming `/manage` is non-production-only and excluded from `dist/`.
  - **Docs Updated:** `notes/JSON-PAGE-MANAGER-UPDATE/{003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md` (`4 / 6` completed) and `project/changelog/phase-and-update-logs.md`.

## 3. JSON Page Manager Update — Phase 03: Dynamic Registry, Routing, Safe Removal Fallback & Contract Tests (`2026-12-04`)
- **Scope Lock (`src/App.Config.ts`, `src/runner/entryRouting.tsx`, `src/trgCore/{trgRouting.ts,TrgPageRenderer.tsx}`, `src/core/db/sqlStateStore.ts`, `src/components/pageConfig.test.ts`, & Governance Docs Only — Zero `manage/` or `functions/` Changes):**
  - **Findings Resolved (`JPM-04`, `JPM-06`, `JPM-07`):**
  - **Updated:**
    - `/src/App.Config.ts`: Wired `PAGES_CONFIG`, `VALID_PROVIDER_ENTRY_IDS`, `VALID_TRG_ROUTE_IDS`, `ALLOWED_PAGE_CONFIG_IDS`, `resolveGlobalAppConfig()`, and `validateAppPagesPatch()` to consume `src/generated/pages.manifest.gen.ts` + generic `pageManifest.ts` helpers, with active-page removal fallback (`JPM-06`).
    - `/src/runner/entryRouting.tsx`, `/src/trgCore/trgRouting.ts`, & `/src/trgCore/TrgPageRenderer.tsx`: Replaced hardcoded page switches with dynamic `ENTRY_PAGE_COMPONENTS` / `TRG_PAGE_COMPONENTS` lookup and safe fallback.
    - `/src/core/db/sqlStateStore.ts`: Ignored orphaned `page_configs` rows on `load()` and reconciled stale `page_configs` rows on `save()`.
    - `/src/components/pageConfig.test.ts`: Added dynamic contract test across all installed manifests.
  - **Docs Updated:** `notes/JSON-PAGE-MANAGER-UPDATE/{003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md` (`3 / 6` completed) and `project/changelog/phase-and-update-logs.md`.

## 2. JSON Page Manager Update — Phase 02: Self-Contained Page Packages & Zero-Edit Codegen (`2026-12-04`)
- **Scope Lock (`src/pages/{entry,trg}/**`, `scripts/sync-pages.ts`, `src/generated/*`, `package.json`, `vite.config.ts`, & Governance Docs Only — Zero `server.ts`, `functions/`, `sqlStateStore.ts`, or `manage/` Changes):**
  - **Findings Resolved (`JPM-01`, `JPM-05`):**
  - **Added / Updated:**
    - `src/pages/entry/{ChatsPage,InstagramEntryPage,WorkspacePage}/{page.manifest.json,Page.tsx}` and `src/pages/trg/{SupportPage,windowsLight}/{page.manifest.json,Page.tsx}` with 1:1 default config parity.
    - `/scripts/sync-pages.ts` + `package.json` (`pages:sync`, `predev`, `prebuild`, `precf:build`, `pretest`) generating Web-Standard `/src/generated/pages.manifest.gen.ts` and React `/src/generated/pages.ui.gen.ts`.
    - `/vite.config.ts`: Extended `copy-unbundled-src-assets` to copy `src/pages/{entry,trg}/*/assets/**` into `dist/`.
  - **Docs Updated:** `notes/JSON-PAGE-MANAGER-UPDATE/{003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md` (`2 / 6` completed) and `project/changelog/phase-and-update-logs.md`.

## 1. JSON Page Manager Update — Phase 01: Unified `page.manifest.json` Schema & Generic Validator (`2026-12-04`)
- **Scope Lock (`src/core/pageManifest.ts`, `src/core/pageManifest.test.ts`, & Governance Docs Only — Zero UI, `server.ts`, `functions/`, or `sqlStateStore.ts` Changes):**
  - **Findings Resolved (`JPM-02`, `JPM-03` foundation):**
  - **Added:**
    - `/src/core/pageManifest.ts`: Defined `PageManifestJson`, `PageGroup`, `PageManifestMeta`, `PageManifestAssets`, and implemented Web-Standard `resolveConfigFromShape()`, `validateConfigPatchAgainstShape()`, and `validatePageManifest()` with prototype-pollution (`__proto__`, `constructor`, `prototype`) and `pageId`/`id` preservation guards.
    - `/src/core/pageManifest.test.ts`: Added unit tests covering recursive shape resolution, strict type/unknown-key/prototype-pollution validation, and manifest validation.
  - **Docs Updated:** `notes/JSON-PAGE-MANAGER-UPDATE/{003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md` (`1 / 6` completed) and `project/changelog/phase-and-update-logs.md`.

## 1. Forensic Audit & Baseline Freeze `10` (`notes/BASELINE/10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md`) (2026-12-03)
- **Scope Lock (Docs-Only Freeze):** Zero modifications to `src/`, `functions/`, `server.ts`, `public/`, `package.json`, `wrangler.toml`, `.env.example`, or `vite.config.ts`. Completed full-repository forensic audit and froze `/notes/BASELINE/10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md` as the active authoritative continuation baseline.
- **Verified Snapshot:** `289` tracked workspace files (`~3.17 MB`), `0` cross-page component import violations, `5/5` pure-JSON `page.config.tsx` modules, `20/20` governed dirs (`135` `.md` files, `0` broken relative links), `npm run lint` (`0` errors), `npm test` (`65/65` across `13` suites), `npm run cf:build` (`532ms`, `22` `dist/` files, `347,541 B` Worker with `0` `node:`/`react`), `bun audit` (`0` vuln / `308` pkgs), and live Express (`NODE_ENV=production` SQLite, `GET /` `no-store`, `/assets/*` `max-age=31536000, immutable`) & Cloudflare Pages (`createPagesApiHandler`) HTTP probes passed.

## 1. Production-Ready Update — Phase 06: Root HTML Meta, Express Static Cache-Control & Full Forensic Documentation Parity Sign-Off (2026-12-03)
- **Scope Lock (`index.html`, `metadata.json`, `server.ts`, `server.test.ts`, & Governance/Developer Docs Only — Zero `src/**`, `functions/**`, `package.json`, or `wrangler.toml` Changes):**
  - **Findings Resolved (`2`):** `F-17`, `F-18` (completing all `18 / 18` findings `F-01`–`F-18`).
  - **Modified:**
    - `/index.html` & `/metadata.json`: Updated `<meta name="description">`, `<meta property="og:description">`, and `metadata.json` `description` to `"Multi-channel team messaging workspace, configurable entry/target routing, and customer support desk."`.
    - `/server.ts` & `/server.test.ts`: Configured production `/assets` static serving with `{ maxAge: '365d', immutable: true }`, `dist/` static serving with `{ index: false, maxAge: '1h' }`, and `res.setHeader('Cache-Control', 'no-store')` on the SPA `index.html` fallback route; added automated verification test in `server.test.ts`.
    - `/README.md`, `/docs/api/{http-and-edge-api,functions}.md`, `/project/architecture/{server-and-api,state-and-routing}.md`, `/notes/**`: Fixed stale `server.ts` line references in `/notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`, synced all docs with `Phase 01–06` implementations, and froze `/notes/BASELINE/10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md`.
- **Verified:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`65/65` across `13` suites), `npm run cf:build` (`vite build` + Worker `0` `node:`/`react` leaks), and `bun audit` (`0` vulnerabilities across `308` packages).

## 1. Production-Ready Update — Phase 05: Browser URL History Sync, Unified Boot/Timers, `windowsLight` Telemetry & Complete `WorkspacePage` CRUD (2026-12-03)
- **Scope Lock (Core API/Store, `App.tsx`, `ChatsPage.tsx`, `WorkspacePage.tsx`, `windowsLight.tsx`, Renderers & Tests Only — Zero `server.ts`, `functions/api/*`, `InstagramEntryPage.tsx`, `SupportPage.tsx`, `package.json`, or `wrangler.toml` Changes):**
  - **Findings Resolved (`2`):** `F-15`, `F-16`.
  - **Modified (`11` code/test files):**
    - `/src/core/apiEngine.ts` & `/src/core/apiClient.ts`: Extended `PATCH /api/workspace/tasks/:id` to accept optional `{ title, status, priority, details }` (or cycle status when body is empty), added `DELETE /api/workspace/tasks/:id`, included `DELETE` in `Allow` & `Access-Control-Allow-Methods`, and added `updateWorkspaceTask()` & `deleteWorkspaceTask()`.
    - `/src/core/workspaceStore.ts`: Added `DELETE_TASK` action and synced `entryPopup.targetPageId` inside `SET_TRG_PAGE`.
    - `/src/entryPages/WorkspacePage.tsx`: Added task priority toggle badge (`Normal` / `High`), inline task title/details editor (`Save Task` / `Cancel`), and task delete button (`Trash2`); extended `"Save Runtime Config"` form with `defaultView`, `allowUrlOverride`, `randomizeOnReload`, and `apiTimeoutMs` (`500..60000` ms) along with `activeEntryPageId` and `activeTrgPageId`.
    - `/src/trgpages/windowsLight.tsx` & `/src/trgCore/TrgPageRenderer.tsx`: Added optional `onDecision?: (decision: 'allow' | 'deny') => void` prop so `Confirm` / `Decline` on `WindowsLightPage` logs the decision in addition to showing visual feedback.
    - `/src/entryPages/ChatsPage.tsx`, `/src/runner/entryRouting.tsx`, & `/src/App.tsx`: Added `disableAutoPopup={appConfig.routing.autoTrgRouting}` to prevent `ChatsEntryPopup` and `autoTrgRouting` timers from colliding; synced `?view=...&entry=...&trg=...&chat=...` with `window.history.replaceState` and a `popstate` listener; wired `handleUpdateTask`, `handleDeleteTask`, and `onWindowsLightDecision`.
    - `/src/core/workspaceStore.test.ts` & `/server.test.ts`: Added unit and integration tests for `DELETE_TASK`, `SET_TRG_PAGE` popup `targetPageId` sync, rich `PATCH /api/workspace/tasks/:id`, and `DELETE /api/workspace/tasks/:id`.
- **Verified:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`64/64` across `13` suites), and `npm run cf:build` (`vite build` `559ms` + Worker `0` `node:`/`react` leaks).

## 1. Production-Ready Update — Phase 04: Interactive UI Control Wiring, Instagram Parity, Popup Mounting & Support Ticket `details` / Error Sync (2026-12-03)
- **Scope Lock (Targeted Core Models/SQL/API, Page Orchestrators, UI Components & Tests Only — Zero `server.ts`, `functions/api/*`, `windowsLight.tsx`, `App.Config.ts`, `package.json`, or `wrangler.toml` Changes):**
  - **Findings Resolved (`4`):** `F-11`, `F-12`, `F-13`, `F-14`.
  - **Modified (`22` code/test files):**
    - `/src/core/{config,workspaceStore,apiEngine,apiClient}.ts` & `/src/core/db/{schema,sqlStateStore}.ts`: Added optional `details?: string` to `WorkspaceTask` (`workspace_tasks.details TEXT` + safe `ALTER TABLE` migration in `ensureSchema()`, max `2000` chars with `400 INVALID_TASK_DETAILS` validation on `POST /api/workspace/tasks`, and `createWorkspaceTask(title, linkedChatId, details)`).
    - `/src/components/entryPages/ChatsPage/layout/TopNav.tsx`, `/src/components/entryPages/ChatsPage/sections/{ChatSidebar,ChatArea,ChatInfoPanel,ChatComposer}.tsx`, `/src/entryPages/ChatsPage.tsx`: Wired `TopNav` logo click (`onSelectTopTab('home')`) & `Bell` notifications button; wired `ChatSidebar` `"New message"` button; wired `ChatArea` header contact & `(i)` `"Conversation information"` button to toggle `ChatInfoPanel` on desktop and open a full-screen slide-over drawer on mobile (`<768px`); wired `Phone` (`"📞 Started a voice call"`), `Video` (`"📹 Started a video call"`), and message `"More options"` quote action; wired `ChatComposer` Voice clip, Photo/Video, Sticker, GIF, and Emoji buttons.
    - `/src/components/entryPages/InstagramEntryPage/ui/Avatar.tsx`, `/src/entryPages/InstagramEntryPage.tsx`, `/src/runner/entryRouting.tsx`: Added 3-stage `primary -> fallbackSrc -> initials` cascade to Instagram `Avatar.tsx`; wired `fallbackSrc={chat.fallbackAvatar}`, dismissible `errorBanner` (`role="alert"`), header mute toggle (`Bell`/`BellOff`), interactive `Phone`/`Video`/`Camera` buttons, and mounted `<InstagramEntryPopup />`.
    - `/src/entryPages/WorkspacePage.tsx`, `/src/trgpages/SupportPage.tsx`, `/src/trgCore/TrgPageRenderer.tsx`, `/src/App.tsx`: Rendered `task.details` on `WorkspacePage` task cards and mounted `<WorkspaceEntryPopup />`; updated `SupportPage` `onSubmitTicket` to pass `details` and await `Promise<boolean>` from `handleAddTask` (surfacing inline `role="alert"` error if `false`, or opening `<SupportTrgPopup popupId="ticket-confirm" />` on success); wired `fetchChatMessages(chatId)` in `handleSelectChat`; added optimistic state rollback + `SET_ERROR_BANNER` in `handleToggleMute` and `handleCycleTaskStatus`.
    - `/src/core/workspaceStore.test.ts`, `/src/core/db/sqlStateStore.test.ts`, `/server.test.ts`: Added unit and integration tests for `WorkspaceTask.details` reducer state, SQLite persistence, and `400 INVALID_TASK_DETAILS` validation.
- **Verified:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`64/64` across `13` suites), and `npm run cf:build` (`vite build` `491ms` + Worker `0` `node:`/`react` leaks).

## 1. Production-Ready Update — Phase 03: Optional API Auth Guard, Express Security/Shutdown/CORS Hardening & Reload Profile Protection (2026-12-03)
- **Scope Lock (Core API Engine, Express, Edge Handler, Client API, `App.Config.ts`, `App.tsx`, Env Configs & Tests Only — Zero Page UI Components, DB Schema, or `package.json` Changes):**
  - **Findings Resolved (`3`):** `F-08`, `F-09`, `F-10`.
  - **Modified (`11` code/config/test files):**
    - `/src/core/apiEngine.ts`: Added optional `apiAuthToken`, `corsOrigin`, and `rateLimitMaxMutatingPerMinute` to `CreateApiEngineOptions`; added `buildCorsHeaders(corsOrigin)` on all JSON, `HEAD`, and `OPTIONS /api/*` responses; enforced `Content-Type: application/json` (`415 UNSUPPORTED_MEDIA_TYPE`) on non-empty bodies; added `extractProvidedAuthToken()` (`Authorization: Bearer <token>` or `X-Api-Key: <token>`, returning `401 UNAUTHORIZED` when configured); and added sliding-window per-IP (`CF-Connecting-IP` / `X-Forwarded-For` / `'local'`) mutating rate limiting (`429 RATE_LIMITED`).
    - `/server.ts`: Added `app.set('trust proxy', 1)` and `app.disable('x-powered-by')`; wired `API_AUTH_TOKEN`, `CORS_ALLOWED_ORIGIN`, and `RATE_LIMIT_MAX_MUTATING_PER_MIN` from `env`; added `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `Referrer-Policy: strict-origin-when-cross-origin` headers; forwarded `req.ip`; removed dead `SyntaxError` branch; and added `SIGINT`/`SIGTERM` handlers in `startServer()` that close `httpServer` and await `disposeOnce()`.
    - `/functions/api/[[path]].ts`: Added `API_AUTH_TOKEN`, `CORS_ALLOWED_ORIGIN`, and `RATE_LIMIT_MAX_MUTATING_PER_MIN` to `CloudflarePagesEnv` and wired `resolveEnvEngineOptions(context.env)`.
    - `/src/core/apiClient.ts`, `/src/App.Config.ts`, `/src/App.tsx`: Added `setApiClientTimeoutMs`, `getApiClientTimeoutMs`, `setApiAuthToken`, and `getApiAuthToken`; set `PROFILE_CONFIG_DEFAULTS.randomizeOnReload = false`; updated `hydrateFromApi()` in `src/App.tsx` to preserve persisted server profile batches without overwriting shared database chat identities on every reload and sync `setApiClientTimeoutMs(hydratedConfig.profiles.apiTimeoutMs)`.
    - `/.env.example`, `/wrangler.toml`, `/src/App.Config.test.ts`, `/server.test.ts`, `/functions/api/cloudflareApi.test.ts`: Documented security/rate-limit env vars and added unit/integration tests.
- **Verified:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`64/64` across `13` suites), and `npm run cf:build` (`vite build` `591ms` + Worker `0` `node:`/`react` leaks).

## 1. Production-Ready Update — Phase 02: Multi-DB Connector Hardening (`pg.Pool` + Stateless HTTP `neon()`) & Mutation Concurrency Lock (2026-12-03)
- **Scope Lock (Multi-DB Adapters & `apiEngine.ts` Concurrency Lock Only — Zero React UI, `server.ts`, or `package.json` Changes):**
  - **Findings Resolved (`2`):** `F-02`, `F-05`.
  - **Modified (`7` code/test files):**
    - `/src/core/db/nodeDbAdapter.ts`: Replaced `db0/connectors/postgresql` (single `pg.Client`) with `createPgPoolConnector` (`pg.Pool`, idle error handler, `normalizeNodePgParams`, pinned transaction client across `BEGIN`..`COMMIT`/`ROLLBACK`, and `pool.end()` drain); replaced `db0/connectors/neon` (WebSocket `Client`) with stateless HTTP `createNodeNeonHttpConnector` (`neon(url, { fullResults: true })` + atomic `sqlFn.transaction()`); added scheme validation for explicit `DB_DRIVER=postgresql` and `DB_DRIVER=neon`.
    - `/functions/api/edgeDbAdapter.ts` & `/functions/api/[[path]].ts`: Replaced `db0/connectors/neon` with stateless HTTP `createNeonHttpConnector` (`neon(trimmedUrl, { fullResults: true })`, `normalizePgParams`, and non-interactive `sqlFn.transaction()` batching).
    - `/src/core/apiEngine.ts`: Added `withMutationLock()` async mutex around `executeBusinessRoute` for all mutating endpoints (`POST`, `PATCH`, `DELETE`).
    - `/src/core/db/sqlStateStore.test.ts`, `/functions/api/cloudflareApi.test.ts`, `/server.test.ts`: Added end-to-end tests for `createPgPoolConnector`, `createNodeNeonHttpConnector`, Edge `createNeonPersistence`, and concurrent mutation serialization.
- **Verified:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`62/62` across `13` suites), and `npm run cf:build` (`vite build` `618ms` + Worker `0` `node:`/`react` leaks).

## 1. Production-Ready Update — Phase 01: DB Error Propagation (`503`), Transactional Batching, Read-Cache & Live `/api/health` Probes (2026-12-03)
- **Scope Lock (Core SQL/KV Persistence & `apiEngine.ts` Only — Zero React UI, `server.ts`, or `package.json` Changes):**
  - **Findings Resolved (`5`):** `F-01`, `F-03`, `F-04`, `F-06`, `F-07`.
  - **Modified (`6` code/test files):**
    - `/functions/api/edgeDbAdapter.ts`: Added `D1BoundStatementLike` and optional `batch?: (statements: D1BoundStatementLike[]) => Promise<unknown[]>` to `D1DatabaseLike`; updated `capabilityOverrides: { transactions: typeof d1.batch === 'function' }`.
    - `/src/core/db/sqlStateStore.ts`: Added `ping()` (`SELECT 1 AS ok`), `isSupportedSchemaVersion()` (`<= APP_CONFIG_SCHEMA_VERSION`), stale-row `DELETE` reconciliation for `chats`, `chat_messages`, and `workspace_tasks`, transactional `BEGIN IMMEDIATE` (SQLite) / `BEGIN` (PostgreSQL) ... `COMMIT` with `ROLLBACK` on error, D1 `d1.batch(statements)` atomic execution, and error propagation from `save()`.
    - `/functions/api/kvStateStore.ts`: Added `ping()` (`kv.get(key, 'text')`) and rethrew write errors in `save()`.
    - `/src/core/apiEngine.ts`: Added `ping?: () => Promise<boolean>` to `ApiStatePersistence`, read-only hydration cache (`hasHydratedFromPersistence`), HTTP `503 STORAGE_WRITE_FAILED` with full in-memory rollback across all 7 mutating routes on write failure, and live `persistence.ping()` check in `GET /api/health` & `HEAD /api/health` (`storageHealthy`, `200`/`503`).
    - `/src/core/db/sqlStateStore.test.ts` & `/functions/api/cloudflareApi.test.ts`: Added unit & integration tests covering `ping()`, `schema_version` validation, stale-row deletion, D1 `batch()` execution, read caching, and `503` storage outage responses.
- **Verified:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`59/59` across `13` suites), and `npm run cf:build` (`vite build` `578ms` + Worker `0` `node:`/`react` leaks).

## 1. Forensic Audit, Baseline Freeze `09` & `PRODUCTION-READY-UPDATE` Plan Setup (2026-12-03)
- **Scope Lock (Docs-Only Audit, Freeze & Planning):** Created `/notes/009-PRODUCTION-FORENSIC-AUDIT-REPORT.md`, froze `/notes/BASELINE/09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md`, and created `/notes/PRODUCTION-READY-UPDATE/{README,MANIFEST,001-FORENSIC-AUDIT-REPORT,002-PHASE-ROADMAP,003-PHASE-COMPLETION-LOG,004-ERROR-HANDLING,005-ACTUAL-IMPLEMENTATION-STATUS,006-EXACT-CODE-PATCH-SPEC}.md`.

## 1. Forensic Audit & Baseline Freeze `08` (`notes/BASELINE/08_DATABASE_VERIFIED_BASELINE_FREEZE.md`) (2026-12-03)
- **Scope Lock (Docs-Only Freeze):** Zero modifications to `src/`, `functions/`, `server.ts`, `public/`, `package.json`, `wrangler.toml`, `.env.example`, or `vite.config.ts`. Created `/notes/BASELINE/08_DATABASE_VERIFIED_BASELINE_FREEZE.md` as the active authoritative continuation baseline and synced `/notes/BASELINE/{MANIFEST,README}.md`, `/notes/{MANIFEST,README,003-PHASE-COMPLETION-LOG}.md`, and this changelog.
- **Verified Snapshot:** `277` pre-freeze files (`2,857,260 B`), `0` cross-page component import violations, `5/5` pure-JSON `page.config.tsx` modules, `19/19` governed dirs (`0` broken Markdown links), `npm run lint` (`0` errors), `npm test` (`58/58` across `13` suites), `npm run cf:build` (`654ms`, `22` `dist/` files, `357,740 B` Worker with `0` `node:`/`react`), `bun audit` (`0` vuln / `308` pkgs), and live Express (`memory` + `sqlite`) & Wrangler (`cloudflare-d1`) HTTP probes passed.

## 1. Database Update (`Option-01 db0`) — Phase 04: Telemetry Verification, Dual-Runtime E2E & Governance Docs Sync (2026-12-03)
- **Scope Lock (Phase 04 Telemetry Tests & Documentation Only — Zero App Source, `server.ts`, `functions/*`, `package.json`, `wrangler.toml`, or UI Changes):**
  - **Updated Tests (`1` code-test file):** `/src/core/workspaceStore.test.ts` (`formatRuntimeDisplay()` verified across `'cloudflare-kv'`, `'cloudflare-d1'`, `'sqlite'`, `'postgresql'`, `'memory'`, and `null` offline fallback; `8/8` passing).
  - **Synced Governance & Developer Docs:** `/README.md`, `/AGENTS.md`, `/docs/{index,MANIFEST,coverage-and-qa-report,getting-started/installation,guides/integration,api/{types,modules,http-and-edge-api},architecture/{overview,codebase-structure},reference/{compatibility,dependencies},development/{local-setup,testing,contributing,release-process,MANIFEST}}.md`, `/project/{architecture/{folder-structure-and-setup,MANIFEST},modules/{data-and-testing,MANIFEST},changelog/phase-and-update-logs}.md`, and `/notes/{003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS,DATABASE-UPDATE/{003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}}.md`.
- **Verified:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`58/58` across `13` suites), `npm run cf:build` (`WORKER_NODE_IMPORTS=0`, `WORKER_REACT_LEAKS=0`), `npm ci --dry-run`, `bun install --frozen-lockfile --dry-run`, `bun audit` (`0` vulnerabilities), and live Chromium Playwright checks on both `NODE_ENV=production` Express (`DB_DRIVER=sqlite` cross-restart `PATCH /api/config` & workspace task persistence, `overflowX: 0`, `0` console errors) and `wrangler pages dev dist --d1 DB=messenger-db` (`Cloudflare Pages Functions`, `Storage: Cloudflare D1`, `overflowX: 0`, `0` console errors).

## 1. Database Update (`Option-01 db0`) — Phase 03: Cloudflare Pages Functions Multi-DB Connector (`D1` + `Neon/Postgres` + `KV`) (2026-12-03)
- **Scope Lock (Edge DB Adapter, `functions/api/[[path]].ts`, `wrangler.toml`, & `cloudflareApi.test.ts` Only — Zero `server.ts`, `src/core/db/*`, `apiEngine.ts`, `App.Config.ts`, `package.json`, or UI Changes):**
  - **Created:** `/functions/api/edgeDbAdapter.ts` (`D1DatabaseLike`, `isD1DatabaseLike()`, `createD1Persistence()`, `isValidPostgresConnectionUrl()`, `createNeonPersistence()` using `db0`, `db0/connectors/neon`, `@neondatabase/serverless`, and zero `node:` imports).
  - **Updated:** `/functions/api/[[path]].ts` (added `DB?: D1Database` and `DATABASE_URL?: string` to `CloudflarePagesEnv`; implemented safe `DB -> DATABASE_URL -> APP_STATE_KV -> memory` precedence with per-binding `WeakMap`/`Map` caching and fallback), `/wrangler.toml` (commented `[[d1_databases]]` template), and `/functions/api/cloudflareApi.test.ts` (`+3` tests for edge purity, cross-isolate D1 SQL persistence, Neon/KV precedence, and D1 outage resilience).
- **Verified:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`58/58` across `13` suites), `npm run cf:build` (`vite build` `481ms` + Worker `357,740 B` with `WORKER_NODE_IMPORTS=0` & `WORKER_REACT_LEAKS=0`), plus live `wrangler pages dev dist` (`memory` + live `--d1 DB=messenger-db` cross-restart config persistence).

## 1. Database Update (`Option-01 db0`) — Phase 02: Node.js / VPS / cPanel Multi-DB Auto-Connector (2026-12-03)
- **Scope Lock (Node DB Adapter, `server.ts`, `.env.example`, & `server.test.ts` Only — Zero `functions/*`, `wrangler.toml`, `apiEngine.ts`, `App.Config.ts`, or UI Component Changes):**
  - **Created:** `/src/core/db/nodeDbAdapter.ts` (`NodeDbDriver`, `NodeDbAdapterOptions`, `ResolvedNodePersistence`, `resolveNodePersistence()` — Node-only `db0` factory supporting built-in zero-compile `node:sqlite`, `pg` + `PG_SSL`, `neon`, and `memory` with explicit `DB_DRIVER`/`DATABASE_URL` validation).
  - **Updated:** `/server.ts` (`createApiApp` resolves `resolveNodePersistence()` cleanly while respecting explicit `options.persistence` and isolated memory tests; `startServer` disposes `app.locals.disposePersistence` on HTTP server close), `/.env.example` (documented optional `DB_DRIVER`, `SQLITE_PATH`, `DATABASE_URL`, `PG_SSL`), and `/server.test.ts` (added SQLite cold-restart persistence across `createApiApp` restarts + `resolveNodePersistence` unit tests).
- **Verified:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`55/55` across `13` suites), `npm run cf:build` (`vite build` `544ms` + Worker `WORKER_NODE_IMPORTS=0`, `WORKER_REACT_LEAKS=0`).

## 1. Database Update (`Option-01 db0`) — Phase 01: Shared Normalized SQL Schema, `createSqlStateStore` & Telemetry Types (2026-12-03)
- **Scope Lock (Phase 01 Dependencies, Pure `src/core/db/*`, & Core Telemetry Types Only — Zero `server.ts`, `functions/*`, `wrangler.toml`, `App.Config.ts`, or UI Component Changes):**
  - **Dependencies Installed:** `db0` (`^0.4.2`), `pg` (`^8.23.1`), `@neondatabase/serverless` (`^1.2.2`), `@types/pg` (`^8.23.1`) with synced `package-lock.json` & `bun.lock`.
  - **Created:** `/src/core/db/schema.ts` (`6` ANSI-compatible tables: `app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`), `/src/core/db/sqlStateStore.ts` (`createSqlStateStore` implementing `ApiStatePersistence` via parameterized `db.sql\`...\``, `ON CONFLICT` upserts, serialized write queue, corrupt JSON guard, and `0` `node:` imports), and `/src/core/db/sqlStateStore.test.ts` (`3` tests verifying cold-restart `node:sqlite` persistence, future `page_configs` compatibility, corrupt-row recovery, and broken-DB safety).
  - **Updated:** `/src/core/apiEngine.ts` (`ApiStorageMode` expanded with `'sqlite' | 'postgresql' | 'cloudflare-d1'`) and `/src/core/apiClient.ts` (`formatRuntimeDisplay()` labels).
- **Verified:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`53/53` across `13` suites), `npm run cf:build` (`vite build` `720ms` + Worker `0` `node:`/`react` leaks), `npm ci --dry-run` OK, `bun install --frozen-lockfile --dry-run` (`13ms`), `bun audit` (`0` vulnerabilities across `308` packages).

## 1. Option-01 (`db0`) Multi-Database Audit & Plan Setup (`notes/DATABASE-UPDATE/`) (2026-12-03)
- **Scope Lock (Docs-Only Planning — Zero Code, Package, Config, or UI Changes):** Anchored to `Baseline 07`, created `/notes/DATABASE-UPDATE/{README,MANIFEST,001-FORENSIC-AUDIT-REPORT,002-PHASE-ROADMAP,003-PHASE-COMPLETION-LOG,004-ERROR-HANDLING,005-ACTUAL-IMPLEMENTATION-STATUS,006-EXACT-CODE-PATCH-SPEC}.md` defining normalized SQL persistence (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`) across Node `node:sqlite`, PostgreSQL (`pg` / Neon), Cloudflare D1, Cloudflare KV, and `memory` across `4` Scope-Locked phases (`Phase 01` awaiting approval). Synced `/notes/{MANIFEST,README,003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md`.

## 1. Forensic Audit & Baseline Freeze `07` (`notes/BASELINE/07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md`) (2026-12-03)
- **Scope Lock (Docs-Only Freeze):** Zero application source, server, Edge Function, or package config modifications. Created `/notes/BASELINE/07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md` as the active authoritative continuation baseline and synced `/notes/BASELINE/{MANIFEST,README}.md`, `/notes/{MANIFEST,README,003-PHASE-COMPLETION-LOG}.md`, and this changelog.
- **Verified Snapshot:** `263` pre-freeze workspace files (`2,694,742 B`), `0` cross-page component import violations, `5/5` pure-JSON `page.config.tsx` modules, `18/18` governance dirs compliant, `114` Markdown files (`0` broken links), `npm run lint` (`0` errors), `npm test` (`50/50` across `12` suites), `npm run cf:build` (`685ms`, `22` `dist/` files, `88,869 B` Worker with `0` `node:`/`react`), `bun audit` (`0` vulnerabilities), and live dual-runtime Express + Wrangler HTTP probes passed.

## 1. Page Config Update — Phase 04: Docs Sync, Governance Manifests & Final Dual-Runtime Sign-Off (2026-12-03)
- **Scope Lock (Phase 04 Documentation & Verification Only — Zero edits to `src/`, `functions/`, `server.ts`, `public/`, `package.json`, `wrangler.toml`, or `vite.config.ts`):**
  - **Synced:** `/README.md`, `/AGENTS.md`, `/docs/{index,MANIFEST,architecture/codebase-structure,guides/configuration,reference/configuration}.md`, `/project/{architecture/{folder-structure-and-setup,server-and-api,state-and-routing},modules/entry-runner-and-target,changelog/phase-and-update-logs}.md`, and `/notes/{MANIFEST,003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS,PAGE-CONFIG-UPDATE/{MANIFEST,003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}}.md`.
- **Final Sign-Off Proof:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`50/50` passing across `12` suites, `4106.18ms`), `npm run cf:build` (`vite build` `685ms`, `22` clean `dist/` files with `0` `.ts`/`.tsx`/`.gitkeep` leaks; `.wrangler/functions-dist/index.js` `88,869 B` with `0` `node:` imports and `0` React/JSX leaks), `npm ci --dry-run` OK, `bun install --frozen-lockfile --dry-run` OK (`12.00ms`), `bun audit` (`0` vulnerabilities across `291` packages), and `18/18` governance directories (`notes/`, `project/`, `docs/`) verified with `README.md` + `MANIFEST.md`.

## 1. Page Config Update — Phase 03: Non-Breaking UI Consumption & Optional Props Wiring (2026-12-03)
- **Scope Lock (Phase 03 UI Optional Props & Renderer Wiring Only — Zero Backend `apiEngine.ts`/`server.ts`/`functions/*`, `package.json`, `wrangler.toml`, or CSS/Layout Changes):**
  - **Modified (`19` files):** Wired optional `config` / `pageConfig` / `pagesConfig` / `trgPopupsConfig` props with 1:1 `page.config.tsx` defaults across `/src/components/entryPages/ChatsPage/{entryPopup,layout/TopNav,sections/{ChatSidebar,ChatArea,ChatComposer,ChatInfoPanel}}.tsx`, `/src/components/entryPages/{InstagramEntryPage,WorkspacePage}/entryPopup.tsx`, `/src/components/trgpages/{SupportPage/trgPopup,windowsLight/trgPopup,windowsLight/sections/NoticeModels}.tsx`, `/src/entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}.tsx`, `/src/trgpages/{SupportPage,windowsLight}.tsx`, `/src/runner/entryRouting.tsx`, `/src/trgCore/TrgPageRenderer.tsx`, and `/src/App.tsx` (passing `appConfig.pages` slices at runtime).
- **Verified:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`50/50` passing across `12` suites), `npm run cf:build` (`vite build` `762ms` + Worker compiled cleanly), plus Playwright live desktop (`1440x900`) & mobile (`390x844`) parity and `PATCH /api/config` per-page override checks on Express (`:3000`) and `wrangler pages dev dist` (`127.0.0.1:8788`) (`overflowX: 0`, `0` console errors).

## 1. Page Config Update — Phase 02: Root `src/App.Config.ts` `pages` Link, Validator & Edge Build Parity (2026-12-03)
- **Scope Lock (Phase 02 Root Config, Worker `tsconfig`, & Config/API Tests Only — Zero UI Components, `src/App.tsx`, `server.ts`, `package.json`, or `wrangler.toml` Edits):**
  - **Modified:** `/src/App.Config.ts` (imported all 5 pure-data `page.config.tsx` modules, added `AppPagesConfig`, `PartialAppPagesConfig`, `PAGES_CONFIG`, `GLOBAL_APP_CONFIG.pages`, `'pages'` in `ALLOWED_TOP_LEVEL_KEYS`, `resolveGlobalAppConfig()` per-page cascade, and `validateAppConfigPatch()` strict per-page schema + `__proto__` + blank-string rejection), `/functions/tsconfig.json` (added `"jsx": "react-jsx"` so Worker `tsc` cleanly parses pure-JSON `.tsx` imports without emitting React/JSX), `/src/App.Config.test.ts` (`+2` tests), `/server.test.ts` (`+1` `/api/config` `pages` persistence/validation test), and `/functions/api/cloudflareApi.test.ts` (`APP_STATE_KV` cross-isolate `pages` persistence & `400` guard).
- **Verified:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`50/50` passing across `12` suites), and `npm run cf:build` (`vite build` `694ms`; Worker `88,870 B` with `0` `node:` imports and `0` React/JSX leaks).

## 1. Page Config Update — Phase 01: Per-Page `page.config.tsx` Modules & Barrel Exports (2026-12-03)
- **Scope Lock (Phase 01 Pure-JSON Config Modules & Tests Only — Zero `.tsx` UI Views, `src/App.Config.ts`, `src/App.tsx`, `src/core/*`, `functions/*`, `server.ts`, or `package.json` Edits):**
  - **Created:** `/src/components/entryPages/ChatsPage/page.config.tsx` (`CHATS_PAGE_CONFIG`, `resolveChatsPageConfig`), `/src/components/entryPages/InstagramEntryPage/page.config.tsx` (`INSTAGRAM_PAGE_CONFIG`, `resolveInstagramPageConfig`), `/src/components/entryPages/WorkspacePage/page.config.tsx` (`WORKSPACE_PAGE_CONFIG`, `resolveWorkspacePageConfig`), `/src/components/trgpages/SupportPage/page.config.tsx` (`SUPPORT_PAGE_CONFIG`, `resolveSupportPageConfig`), `/src/components/trgpages/windowsLight/page.config.tsx` (`WINDOWS_LIGHT_PAGE_CONFIG`, `resolveWindowsLightPageConfig`), and `/src/components/pageConfig.test.ts` (`3` parity & zero-JSX tests).
  - **Updated Exports:** Added `export * from './page.config';` across `/src/components/entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}/index.ts` and `/src/components/trgpages/{SupportPage,windowsLight}/index.ts`.
- **Verified:** `npm run lint` (`0` errors across `tsconfig.json` & `functions/tsconfig.json`), `npm test` (`47/47` passing across `12` suites), and `npm run cf:build` (`vite build` `522ms`, `wrangler pages functions build` compiled Worker cleanly).

## 1. Cloudflare Production Update — Phase 04: Governance Sync & Live Dual-Runtime Sign-Off (2026-12-03)
- **Scope Lock (Phase 04 Documentation & Sign-Off Only — Zero Application Source, UI, `server.ts`, `functions/*`, or `package.json` Edits):**
  - **Synced:** `/README.md`, `/AGENTS.md`, `/project/architecture/{state-and-routing.md,MANIFEST.md}`, `/project/modules/{entry-runner-and-target.md,ui-layout-and-sections.md,MANIFEST.md}`, `/project/changelog/{phase-and-update-logs.md,MANIFEST.md}`, `/notes/{README.md,MANIFEST.md,003-PHASE-COMPLETION-LOG.md,005-ACTUAL-IMPLEMENTATION-STATUS.md}`, and `/notes/CLOUDFLARE-PRODUCTION-UPDATE/{MANIFEST.md,003-PHASE-COMPLETION-LOG.md,005-ACTUAL-IMPLEMENTATION-STATUS.md}`.
- **Final Production Sign-Off Proof:** `npm run lint` (`0` errors), `npm test` (`44/44` passing across `11` suites), `npm run cf:build` (`vite build` `698ms`, `22` clean `dist/` files with `0` `.ts`/`.gitkeep`/`aistudio` leaks; compiled Worker `66,412 B` with `0` `node:` imports), `npm ci --dry-run` OK, `bun install --frozen-lockfile --dry-run` OK (`11ms`), `bun audit` (`0` vulnerabilities across `291` packages), `README.md` + `MANIFEST.md` parity verified across all `17/17` governed directories (`notes/`, `project/`, `docs/`), and live HTTP probes passed on both `NODE_ENV=production` Express (`GET /` `200`, `HEAD /api/health` `200`, `OPTIONS /api/config` `204`, `GET /api/health` `express-node`/`memory`, `/api/config`, `/api/chats`) and `wrangler pages dev dist` (`GET /` `200`, `HEAD /api/health` `200`, `OPTIONS /api/config` `204`, `GET /api/health` `cloudflare-pages-functions`/`memory`, `/api/config`, `/api/chats`).

## 1. Cloudflare Production Update — Phase 03: Workspace Runtime Health & `App.Config` Control Card (2026-12-03)
- **Scope Lock (Phase 03 Workspace Runtime & Config Wiring Only — Zero Settings Modal, Zero Entry/Target UI Changes):**
  - **Modified:** `/src/core/apiClient.ts` (`ApiHealthInfo`, `fetchApiHealth`, `clampRuntimeDelayMs`, `formatRuntimeDisplay`), `/src/App.tsx` (boot `/api/health` probe, `handleUpdateAppConfig` via `PATCH /api/config`), `/src/entryPages/WorkspacePage.tsx` (compact **Runtime & App.Config Control** `<Card variant="surface">` with backend/storage telemetry, `autoTrgRouting` & popup controls, delay validation, and save action), and `/src/core/workspaceStore.test.ts` (`+2` tests).
- **Verified:** `npm run lint` (`0` errors), `npm test` (`44/44` passing across `11` suites), `npm run cf:build` (`616ms`), `compile_applet`, `lint_applet`, and live Chromium checks on both Express (`0.0.0.0:3000`) and `wrangler pages dev dist` (`127.0.0.1:8788`) confirming reload persistence, `390x844` `overflowX: 0`, and `0` console errors.

## 1. Cloudflare Production Update — Phase 02: CI Lockfile Parity & `wrangler.toml` Finalization (2026-12-03)
- **Scope Lock (Phase 02 Build/CI Config Only — Zero App Source, UI, or `package.json` Touched):**
  - **Created:** `/package-lock.json` (`lockfileVersion: 3`, `192` packages, `54,888 B`, generated via `npm install --package-lock-only` without altering `package.json` or `bun.lock`).
  - **Modified:** `/wrangler.toml` (preserved `name`, `compatibility_date = "2026-11-29"`, `pages_build_output_dir = "dist"` and appended commented optional `[[kv_namespaces]]` `APP_STATE_KV` binding instructions).
- **Verified:** `npm ci --dry-run` OK, `bun install --frozen-lockfile --dry-run` OK (`12.00ms`), `npm run lint` (`0` errors), `npm test` (`42/42` passing), `npm run cf:build` (`vite build` `708ms`, Worker `66,411 B`, `0` `node:` imports), `compile_applet`, and `lint_applet` passed.

## 1. Cloudflare Production Update — Phase 01: Core API Engine & Cloudflare Edge Adapter Hardening (2026-12-03)
- **Scope Lock (Phase 01 Backend/Edge Only — Zero UI or Frontend Files Touched):**
  - **Modified:** `/src/core/apiEngine.ts` (added `ApiIncomingRequest`, `ApiStorageMode`, `ApiEngineStateSnapshot`, `ApiStatePersistence`, `syncFromPersistence`/`persistState` lifecycle, `OPTIONS /api/*` `204`, `HEAD /api/health` `200`, `storageMode` in `/api/health`, graceful KV read/write fallbacks), `/functions/api/[[path]].ts` (typed `CloudflarePagesEnv` with `APP_STATE_KV?: KVNamespace`, per-binding `WeakMap` KV engine cache with stateless memory fallback, cast-free `handleRequest(context.request)`), `/functions/api/cloudflareApi.test.ts`, and `/server.test.ts`.
  - **Created:** `/functions/api/kvStateStore.ts` (`CLOUDFLARE_KV_STATE_KEY`, `isKvNamespaceLike`, `createKvStateStore` with `try/catch` and JSON object shape validation).
- **Verified:** `npm run lint` (`0` errors across app + `functions/`), `npm test` (`42/42` passing across `11` suites), and `npm run cf:build` (`vite build` `568ms`, `22` files in `dist/`; `.wrangler/functions-dist/index.js` `66,412 B` with `0` `node:` imports).

## 1. Universal Developer Documentation Engine (`docs/`) (2026-12-01)
- **Scope Lock (Docs-Only):** Zero source code, config, test, or `package.json` modifications. Audited all TypeScript exports, `apiEngine` routes, `App.Config` schemas, and runtime builds; retired obsolete end-user pages; generated full Developer Documentation across `docs/` (`getting-started/`, `guides/`, `api/`, `architecture/`, `reference/`, `development/`, `help/`, `coverage-and-qa-report.md`) with `README.md` + `MANIFEST.md` in every folder; and logged `/notes/007-DEVELOPER-DOCS-AUDIT.md`.
- **Verified:** All relative Markdown links resolved on disk, `AGENTS.md` manifest parity verified across all `8` `docs/` folders, live `tsx` SDK/engine/config examples passed, `npm run lint` (`0` errors), `npm test` (`41/41`), and `npm run build` succeeded.

## 1. Cloudflare Pages & Functions Build-Ready Setup + Forensic Audit (2026-12-01)
- **Created:** `/src/core/apiEngine.ts` (shared zero-Node Web Standard API engine), `/functions/api/[[path]].ts` (catch-all Cloudflare Pages Function), `/functions/tsconfig.json`, `/functions/api/cloudflareApi.test.ts`, `/wrangler.toml`, `/public/_routes.json`, `/public/_headers`, `/.nvmrc`, `/.node-version`, `/.env.example`, and `/notes/006-CLOUDFLARE-PAGES-SETUP.md`.
- **Updated:** `/server.ts` (delegating `/api/*` to shared `createApiEngine`), `/vite.config.ts` (ESM `fileURLToPath`, deployable-asset filter, `dist/assets/aistudio` cleanup, vendor chunking), `/tsconfig.json`, `/.gitignore`, and `/package.json` + `/bun.lock` (`engines.node: >=22.12.0`, `@cloudflare/workers-types`, `wrangler`, `ws >=8.23.0` override, Cloudflare scripts, unused packages removed).
- **Verified:** `npm run lint` (`0` errors across app + `functions/`), `npm test` (`41/41` passing across `11` test files), `bun install --frozen-lockfile --dry-run` OK, `bun audit` (`0` vulnerabilities), `npm run cf:build` (`vite build` `0` warnings / `22` clean `dist/` files; `wrangler pages functions build` `61.6 kB` Worker with `0` `node:` imports), and live compiled Worker + Express probes passed.

## 2. Full Forensic Audit & Baseline Freeze `04` (`notes/BASELINE/04_FULL_FORENSIC_BASELINE_FREEZE.md`) (2026-12-01)
- **Scope Lock (Docs-Only Freeze):** Zero application source files modified. Created `/notes/BASELINE/04_FULL_FORENSIC_BASELINE_FREEZE.md` as the new active authoritative continuation baseline and synced `/notes/BASELINE/{MANIFEST,README}.md`, `/notes/{MANIFEST,003-PHASE-COMPLETION-LOG,004-ERROR-HANDLING,005-ACTUAL-IMPLEMENTATION-STATUS}.md`, and this changelog.
- **Verified Snapshot:** `207` pre-freeze project files (`2,246,162 B`), `0` cross-page component violations, `14/14` doc dirs compliant, `38/38` tests passing, `tsc --noEmit` `0` errors, `vite build` `586ms` (`44` dist files), `NODE_ENV=production` `8/8` HTTP routes verified.

## 2. `App.Config.ts` Timed Auto Target Routing (`autoTrgRouting` & `autoTrgRoutingDelayMs`) (2026-12-01)
- **Modified:** `/src/App.Config.ts` (added `routing.autoTrgRouting: false` and `routing.autoTrgRoutingDelayMs: 5000` with full `resolveGlobalAppConfig()` / `validateAppConfigPatch()` validation), `/src/App.tsx` (one-shot auto-route timer when enabled), `/src/App.Config.test.ts`, and `/server.test.ts`.
- **Verified:** `38/38` unit/API tests, `tsc --noEmit`, `vite build`, and live Playwright timed auto-routing + non-looping `Back` check (`0` console errors).

## 2. `ChatsEntryPopup` Backdrop-Click Dismiss Fix (2026-12-01)
- **Modified (1-File Scope Lock):** `/src/components/entryPages/ChatsPage/entryPopup.tsx` — removed backdrop `onClick` dismiss so clicking empty space outside the modal never closes the popup; only explicit controls (`Accept`, `Ignore`, `×`) act on it.
- **Verified:** `38/38` tests, `tsc --noEmit`, `vite build`, and live Playwright backdrop-click test (`0` console errors).

## 2. `windowsLight` Compact & Responsive Popup UI/UX Fix (2026-12-01)
- **Modified (3-File Scope Lock):** `/src/components/trgpages/windowsLight/trgPopup.tsx`, `/src/components/trgpages/windowsLight/sections/NoticeModels.tsx`, and `/src/trgpages/windowsLight.tsx`.
- **Changes:** Eliminated negative-margin popup collisions (`-mt-[50px]`), unified `TopBannerTrgPopup` & `MainDialogTrgPopup` into a compact `max-w-[460px]` crisp vertical stack (`gap-2.5`, light `1px` borders, smooth weights), switched `FloatingCardNoticeModel` to inline horizontal below `<1024px` and compact `228px` bottom-right on `lg+` (zero overlap on desktop/tablet/mobile), and slimmed `BottomBarNoticeModel`.
- **Verified:** `38/38` tests, `tsc --noEmit`, `vite build`, and live Playwright captures at `1440x900`, `768x900`, and `390x844` (`0` overlap, `overflowX: 0`, `0` console errors).

## 2. `App.Config.ts` Routing Update — `ChatsPage` Popup -> `windowsLight` (2026-12-01)
- **Modified:** `/src/App.Config.ts` (`ROUTING_CONFIG.activeTrgPageId` and `triggerTargetMap.manual` set to `TRG_ROUTE_IDS.windowsLight`), `/src/trgCore/trgRouting.test.ts`, and `/server.test.ts`.
- **Behavior:** Clicking `Accept` on the `ChatsPage` `ChatsEntryPopup` (or continuing from a `manual` popup) opens `src/trgpages/windowsLight.tsx` (`windows-light`, using `src/globalAsset/trgpages/windowsLight/`).
- **Verified:** Unit/API tests, `tsc --noEmit`, `vite build`, and live Playwright E2E verified with `0` console errors.

## 2. `windowsLight` Background Layer Framing Fix (2026-12-01)
- **Modified (1-File Scope Lock):** `/src/trgpages/windowsLight.tsx` — switched from scrolling CSS `bg-cover bg-center` (which cropped the left/right edges of widescreen `1906x946` backgrounds on `1440x900`) to a fixed full-viewport `<img>` layer (`object-cover object-top md:object-fill`) so desktop renders full edge-to-edge without cropping and mobile stays cleanly top-covered.
- **Verified:** `38/38` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded, and live Playwright check (`1440x900` & `390x844`) verified zero edge cropping, `0` broken images, `overflowX: 0`, and `0` console errors.

## 2. Page-Isolated Navigation Chrome (`TopNav` Scoped to `ChatsPage` Only) (2026-12-01)
- **Modified (2-File Scope Lock):** `/src/components/entryPages/ChatsPage/layout/MainLayout.tsx` (`topNav?: ReactNode`) and `/src/App.tsx` (`showChatsTopNav` guard rendering Facebook `<TopNav />` strictly when `activeView === 'chats' && activeEntryPageId === ENTRY_PAGE_IDS.chats`).
- **Verified:** `38/38` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded, Playwright verified `trgpages` (`windowsLight`, `SupportPage`) and `InstagramEntryPage` render full-screen without Facebook `TopNav`, while `ChatsPage` preserves its `TopNav` cleanly.

## 2. `src/trgpages/windowsLight.tsx` Mockup Target Page (2026-12-01)
- **Created:**
  - `/src/trgpages/windowsLight.tsx` (`WINDOWS_LIGHT_TRG_PAGE_ID`, `WindowsLightPage` with neutral `DemoDesk` branding & Lorem Ipsum mockup copy).
  - `/src/components/trgpages/windowsLight/{backgroundResolver.ts,trgPopup.tsx,sections/NoticeModels.tsx,sections/index.ts,index.ts,windowsLight.test.ts}` (auto-discovers `/src/globalAsset/trgpages/windowsLight/{,photos/}bg.<ext>` with fallback URL, 2 `trgPopup` components, and 2 `noticeModel` components).
  - `/src/globalAsset/trgpages/windowsLight/{photos,videos,audio}/.gitkeep`.
- **Modified:** `/src/App.Config.ts`, `/src/globalAsset/index.ts`, `/src/components/trgpages/index.ts`, `/src/trgpages/{index.ts,SupportPage.tsx}`, `/src/trgCore/{trgRouting.ts,TrgPageRenderer.tsx}`, and unit test suites.
- **Verified:** `38/38` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded, and live Playwright check (`1440x900` & `390x844`) verified layout, interactions, zero mobile overlap, `overflowX: 0`, and `0` console errors.

## 2. Per-Target-Page `trgPopup.tsx` (`src/components/trgpages/SupportPage/trgPopup.tsx`) (2026-12-01)
- **Created:** `/src/components/trgpages/SupportPage/trgPopup.tsx` (multi-popup page-scoped `SUPPORT_TRG_POPUPS` registry, `resolveSupportTrgPopup()`, and responsive `SupportTrgPopup` modal) and `/src/components/trgpages/SupportPage/trgPopup.test.ts`.
- **Modified:** `/src/components/trgpages/SupportPage/index.ts` (re-exported `./trgPopup`).
- **Verified:** `35/35` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded.

## 2. `ChatsEntryPopup` Clean & Responsive UI/UX Refinement (2026-12-01)
- **Modified (1 File Scope Lock):** `/src/components/entryPages/ChatsPage/entryPopup.tsx` — refined to a compact `max-w-[396px]` clean card over a subtle `bg-black/40 backdrop-blur-[2px]` overlay, clean `#1877f2` `facebook.` header, smooth native sans-serif copy, accessible `Close popup` (`X`) button + backdrop dismiss, balanced equal-width `Accept` (`#1877f2`) & `Ignore` (`#e4e6eb`) buttons (`h-[40px]`), and container focus management.
- **Verified:** `34/34` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded, Playwright `1440x900` & `390x844` verified with `overflowX: 0` and `0` console errors.

## 2. Per-Entry-Page `entryPopup.tsx` & Timed `ChatsEntryPopup` (2026-12-01)
- **Created:**
  - `/src/components/entryPages/ChatsPage/entryPopup.tsx` (`ChatsEntryPopup` matching the `facebook.` white `520px` rounded card, serif body text, `#7da5ff` `Accept` and `#f2f2f2` `Ignore` buttons, and `Escape` dismiss).
  - `/src/components/entryPages/InstagramEntryPage/entryPopup.tsx` (`InstagramEntryPopup`).
  - `/src/components/entryPages/WorkspacePage/entryPopup.tsx` (`WorkspaceEntryPopup`).
- **Modified:**
  - `/src/components/entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}/index.ts`: Exported `./entryPopup`.
  - `/src/App.Config.ts` & `/src/App.Config.test.ts`: Added `autoShowOnEntry` (`true`) and `autoShowDelayMs` (`2500`, validated `0..120000`) to `PopupConfig` / `POPUP_CONFIG`, `resolveGlobalAppConfig()`, and `validateAppConfigPatch()`.
  - `/src/entryPages/ChatsPage.tsx`, `/src/runner/entryRouting.tsx`, `/src/runner/entryRouting.test.ts`, and `/src/App.tsx`: Wired timed `<ChatsEntryPopup />` over unchanged `ChatsPage` (`Accept` routes to `appConfig.routing.activeTrgPageId` via `<TrgPageRenderer />`; `Ignore`/`Escape` dismisses for the session).
- **Verified:** `34/34` unit/integration tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded, and live Playwright checks (`1440x900` & `390x844`) verified delay timing, visual match, `Ignore` dismiss, `Accept` routing, `overflowX: 0`, `0` broken images, and `0` console errors.

## 2. Global App Config Update — Phase 04: Live E2E Verification & Docs Sync (2026-12-01)
- **Scope Lock Verified:** `0` application code edits needed; updated `/notes/**`, `/project/changelog/phase-and-update-logs.md`, and `/docs/guides/dashboard.md`.
- **Verified:** `34/34` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded, and live Playwright E2E across `1440x900`, `900x760`, and `390x844` verified `GET/PATCH /api/config`, default `App.Config.ts` boot, `/?entry=instagram-direct&trg=support-privacy` override, `EntryPopup` -> `<TrgPageRenderer />`, reload persistence, `20/20` images loaded (`brokenCount: 0`), `overflowX: 0`, and `0` runtime console errors.

## 2. Global App Config Update — Phase 03: Database-Ready `/api/config` & `App.tsx` Hydration (2026-12-01)
- **Modified (Strict 4-File Phase-03 Scope Lock):**
  - `/server.ts`: Added Database-ready `GET /api/config` & `PATCH /api/config` (`validateAppConfigPatch` + `400 INVALID_APP_CONFIG`), `initialAppConfig` boot hook, and dynamic `appConfig.profiles.apiTimeoutMs`.
  - `/src/core/apiClient.ts`: Exported `fetchAppConfig()` and `updateAppConfig()`.
  - `/src/App.tsx`: Swapped hardcoded `<SupportPage />` to `<TrgPageRenderer />`, added `readUrlRoutingOverrides()` (`?entry=...&trg=...&view=...`), wired `/api/config` mount hydration with early-click race guard, and respected `popup.enabled` & `profiles` config defaults.
  - `/server.test.ts`: Added integration test covering `GET /api/config`, `PATCH /api/config` persistence, and `400` validation.
- **Verified:** `34/34` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded.

## 2. Global App Config Update — Phase 02: Single-Source Routing Wiring & `TrgPageRenderer` (2026-12-01)
- **Created:** `/src/trgCore/TrgPageRenderer.tsx` (dynamic target renderer switching on `TrgPageConfig.componentPageId`).
- **Modified (Strict Phase-02 Scope Lock):** Wired `/src/core/config.ts`, `/src/runner/{entryRouting.tsx,entryPopup.tsx,index.ts,entryRouting.test.ts}`, and `/src/trgCore/{trgRouting.ts,trgRouting.test.ts}` directly to `GLOBAL_APP_CONFIG` with `hasOwnProperty` ID guards and optional runtime DB config overrides.
- **Verified:** `33/33` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded.

## 2. Global App Config Update — Phase 01: Unique Page IDs & `src/App.Config.ts` (2026-12-01)
- **Created:** `/src/App.Config.ts` (zero-dependency, 100% JSON-serializable Single Source of Truth with `ENTRY_PAGE_IDS`, `PROVIDER_ENTRY_PAGE_IDS`, `TRG_PAGE_IDS`, `TRG_ROUTE_IDS`, `SITE_CONFIG`, `ROUTING_CONFIG`, `POPUP_CONFIG`, `PROFILE_CONFIG_DEFAULTS`, `GLOBAL_APP_CONFIG`, `resolveGlobalAppConfig`, `validateAppConfigPatch` + unknown-section & prototype-key guards) and `/src/App.Config.test.ts` (`4` tests).
- **Modified (Strict Phase-01 Scope Lock):** Exported `WORKSPACE_ENTRY_PAGE_ID` from `/src/entryPages/WorkspacePage.tsx`, `SUPPORT_TRG_PAGE_ID` from `/src/trgpages/SupportPage.tsx`, and re-exported both from `/src/entryPages/index.ts` and `/src/trgpages/index.ts`.
- **Verified:** `33/33` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded.

## 2. Follow-Up Update — `ChatsPage` Visual Audit & Messenger UI Polish (2026-12-01)
- **Modified (Strict `ChatsPage` UI/CSS Scope Lock):**
  - `/src/index.css`: Native `Segoe UI` fallback font stack with antialiasing, refined `--color-call-accent: #9333ea`, and inset pill Messenger scrollbars (`::-webkit-scrollbar` with `@supports (-moz-appearance: none)` Firefox fallback).
  - `/src/components/entryPages/ChatsPage/sections/ChatComposer.tsx`: Replaced broken clock SVG inside `Aa` textbox with solid Messenger blue smiley SVG, unified `Mic`/`Image`/`Sticker`/`GIF` left glyphs to solid `#0084ff` with circular hover, fixed `Mic` `aria-label`, and polished `Aa` pill input & `ThumbsUp`/`Send` hover states.
  - `/src/components/entryPages/ChatsPage/sections/{ChatArea,ChatInfoPanel,ChatSidebar,ChatListItem}.tsx`, `layout/TopNav.tsx`, `ui/{IconButton,SearchInput,Accordion}.tsx`: Added desktop floating rounded white card framing over `#f0f2f5`, crisp borders instead of muddy shadows, solid purple `Phone`/`Video`/`Info` header icons, accurate `Profile`/`Mute`/`Search` circular icon states (`Bell` when unmuted, `BellOff` when muted), and clean soft font weights.
- **Verified:** Playwright visual & layout checks at `1440x900`, `900x760`, and `390x844` (`overflowX: 0`, `20/20` images loaded, `0` console errors/warnings), `29/29` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded.

## 2. Follow-Up Update — Auto-Randomize All Chat Profiles on Every Page Reload (2026-12-01)
- **Modified (Strict 1-File Scope Lock):** `/src/App.tsx` (added `createRandomSeed`, `createBootWorkspaceState` for instant zero-flash randomized USA Girls at `t=0ms`, and mount-time `applyChatProfiles({ mode: reloadMode, scope: reloadScope, seed })` defaulting to `'auto'` + `'all'` so every page reload randomizes all 9 chat profiles across sidebar, header, center intro, call bubbles, and info panel while preserving server threads and tasks).
- **Verified:** Playwright multi-reload E2E (`reload-1.png` `Valerie Fields` -> `reload-2.png` `Annette Porter`, `0` broken images, `0` console errors, `overflowX: 0`), `29/29` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded.

## 2. USA Girls Profile Update — Phase 05: Production Verification, Browser E2E & Docs Sync (2026-12-01)
- **Scope Lock Verified:** `0` application code edits needed; updated `/docs/guides/dashboard.md`, `/notes/**`, and `/project/**`.
- **Verified:** `29/29` automated tests passing (`1977ms`), `tsc --noEmit` `0` errors, `vite build` (`463ms`), `NODE_ENV=production` `7/7` HTTP/asset probe (`girl-01.jpg` `200`, `logo.webp` `200`, `POST /api/chats/profiles` `200`), and live Playwright E2E across `1440x900`, `900x760`, and `390x844` confirming Auto live `randomuser.me`, reload persistence, 3-stage `<Avatar>` abort fallback (`16/16` local assets, `brokenCount: 0`), Built-in Local, Shuffle, Reset Default, `overflowX: 0`, and `0` runtime console errors.

## 2. USA Girls Profile Update — Phase 04: `<Avatar>` Cascade Fallback & `WorkspacePage` Control Card (2026-12-01)
- **Modified (Strict 8-File Scope Lock):**
  - `/src/components/entryPages/ChatsPage/ui/Avatar.tsx`: Added optional `fallbackSrc?: string` prop and synchronous key-scoped 3-stage fallback (`'primary' -> 'fallback' -> 'initials'`, preventing 1-frame stale flashes on chat switch/shuffle).
  - `/src/components/entryPages/ChatsPage/sections/{ChatListItem,ChatArea,ChatInfoPanel}.tsx`: Wired `fallbackSrc={chat.fallbackAvatar}` / `fallbackSrc={activeChat.fallbackAvatar}` across all 5 `<Avatar>` call sites (zero CSS/layout edits).
  - `/src/core/workspaceStore.ts` & `/src/core/workspaceStore.test.ts`: Added `profileConfig: ProfileConfig` state + `SET_PROFILE_CONFIG` action (28th action) + unit test.
  - `/src/App.tsx`: Hydrated `profileConfig` from `fetchChats()`, added `handleApplyProfiles()` calling `applyChatProfiles()` with request ordering guard, normalized seed collision guard, and client-side offline built-in fallback.
  - `/src/entryPages/WorkspacePage.tsx`: Added compact non-modal `<Card variant="surface">` `"Mockup Chat Profiles"` (Mode/Scope selects, `Shuffle Profiles`, `Reset Default`, and live `Active Source` status bar).
- **Verified:** `29/29` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded.

## 2. USA Girls Profile Update — Phase 03: Express Hybrid API & `apiClient` (2026-12-01)
- **Modified (Strict 3-File Scope Lock):**
  - `/server.ts`: Added `CreateApiAppOptions` (`fetchRandomUsers?`, `randomUserTimeoutMs? = 3000`), `fetchRandomUserApi()` calling `https://randomuser.me/api/?results=${count}&gender=female&nat=us&inc=name,picture` with `AbortSignal.timeout(3000)`, additive `profileConfig` on `GET /api/chats`, and `POST /api/chats/profiles` (`mode: 'default' | 'auto' | 'builtin'`, `scope: 'direct' | 'all'`, `400 INVALID_PROFILE_MODE` / `400 INVALID_PROFILE_SCOPE`, and clean `200 OK` `builtin-fallback` on any upstream failure).
  - `/src/core/apiClient.ts`: Extended `fetchChats()` return type with optional `profileConfig?: ProfileConfig` and exported `applyChatProfiles(input)`.
  - `/server.test.ts`: Extended `withServer(run, options?)` and added `3` integration tests (`builtin` + reload persistence + `default` reset, `auto` live API success + failure `builtin-fallback`, and `400` validation).
- **Verified:** `28/28` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded, and live `POST /api/chats/profiles` (`mode: 'auto'`) probe against real `randomuser.me` returned `200 OK` in `365ms` (`sourceUsed: 'randomuser-api'`).

## 2. USA Girls Profile Update — Phase 02: Pure Built-in USA Girls Profile Generator Engine (2026-12-01)
- **Modified (1-line interface extension):** `/src/data/mockChats.ts` (added optional `fallbackAvatar?: string` to `ChatItem`; `CHAT_LIST` baseline untouched).
- **Created (Strict `src/data/` Scope Lock):** `/src/data/profileGenerator.ts` (`100×100` USA girl names, Mulberry32 deterministic PRNG, `generateUsaGirlIdentities`, HTTPS-validated `parseRandomUserResults`, `mergeIdentitiesWithBuiltinFallback`, `applyProfilesToChats` with `all->direct` Group/Community baseline restoration & missed-call preview sync, `restoreDefaultChatProfiles`) and `/src/data/profileGenerator.test.ts` (`5` tests).
- **Verified:** `25/25` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded.

## 2. USA Girls Profile Update — Phase 01: Local `globalAsset` Girl Avatar Pool & Registry (2026-12-01)
- **Created:** `/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-{01..12}.jpg` (`12` unique female portrait JPEGs, `65,273 B` total, `12/12` unique SHA-256 hashes).
- **Modified (Strict `src/globalAsset/` Scope Lock):** `/src/globalAsset/index.ts` (registered `girl01`..`girl12` under `ChatsPage.photos` preserving `logo.webp`, exported `CHATS_LOCAL_AVATAR_POOL` and `getChatsAvatarPool()`) and `/src/globalAsset/globalAsset.test.ts` (added disk existence, JPEG header, and SHA-256 uniqueness test).
- **Verified:** `20/20` tests passing, `tsc --noEmit` `0` errors, `vite build` succeeded (`12/12` avatars present in `dist/src/globalAsset/entryPages/ChatsPage/photos/avatars/`).

## 2. Current Verified Responsive Baseline Freeze (`03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md`) (2026-12-01)
- **Created:** `notes/BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md` after a full read-only forensic audit (`154` pre-freeze project files with exact `wc -l` and byte counts, verified 3-column desktop width & TopNav alignment contract, resolved `node_modules/` versions, `27`-action `workspaceStore` & 9-endpoint Express API contracts, verified code/build gaps, and live `19/19` test + `tsc` + `vite build` + `NODE_ENV=production` `6/6` route probe proof).
- **Updated:** `notes/BASELINE/{README.md,MANIFEST.md}`, `notes/{README.md,MANIFEST.md}`, `notes/003-PHASE-COMPLETION-LOG.md`, `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`, and `project/changelog/phase-and-update-logs.md` to establish `03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md` as the active authoritative continuation baseline while preserving `00_*`, `01_*`, and `02_*`.

## 2. TopNav Navigation Icons Responsive Alignment & Spacing Fix (2026-12-01)
- **Modified (Strict 1-File Scope Lock):** `src/components/entryPages/ChatsPage/layout/TopNav.tsx`.
- **Behavior:** Aligned `TopNav` left (`md:w-[232px] lg:w-[276px] xl:w-[340px] 2xl:w-[360px]`) and right (`md:w-[204px] lg:w-[244px] xl:w-[310px] 2xl:w-[340px]`) column widths to match `ChatSidebar` and `ChatInfoPanel` below, distributed the 5 center navigation tabs evenly across the center column (`flex-1 min-w-0 max-w-[128px] h-full` inside `max-w-[660px] w-full`), and anchored the `3px` active blue indicator flush to the bottom edge of the navbar (`bottom-0`).
- **Verified:** Playwright geometry & visual checks at `900x760`, `1024x760`, `1440x900`, and `390x844` (`mainLeft === tabsLeft`, `mainRight === tabsRight`, `navBottom === tabBottom`, `overflowX: 0`, `0` console errors), plus `19/19` tests, `tsc --noEmit`, and `vite build`.

## 2. ChatsPage Responsive Compact Desktop Layout Fix (2026-12-01)
- **Modified (`src/components/entryPages/ChatsPage/`):** `layout/TopNav.tsx`, `sections/{ChatSidebar,ChatListItem,ChatArea,ChatComposer,ChatInfoPanel}.tsx`, and `ui/{Avatar,IconButton,SearchInput,PillTab,Accordion,Card}.tsx`.
- **Behavior:** Changed `ChatInfoPanel` from `hidden lg:flex` to `hidden md:flex` so all 3 columns remain visible on compact desktop/split-screen viewports (`>= 768px`) with smooth progressive scaling (`md` -> `lg` -> `xl` -> `2xl`) across panel widths, TopNav search/tabs, filter chips, avatars, icons, bubbles, and composer.
- **Verified:** `19/19` tests passing, `tsc --noEmit` 0 errors, `vite build` ok, Playwright verified `768x760`, `900x760`, `1440x900`, and `390x844` with `overflowX: 0` and `0` console errors.

## 2. Verified Forensic Baseline Freeze (`02_VERIFIED_FORENSIC_BASELINE_FREEZE.md`) (2026-12-01)
- **Created:** `notes/BASELINE/02_VERIFIED_FORENSIC_BASELINE_FREEZE.md` after a full read-only forensic audit (`150` pre-freeze files with exact `wc -l` and byte counts, resolved `node_modules/` versions, discrepancies reconciled vs `01_*`, `27`-action `workspaceStore` & 9-endpoint Express API contract, verified code/build gaps, and live `19/19` test + `tsc` + `vite build` + `NODE_ENV=production` probe proof).
- **Updated:** `notes/BASELINE/{README.md,MANIFEST.md}`, `notes/{README.md,MANIFEST.md}`, `notes/003-PHASE-COMPLETION-LOG.md`, and `project/changelog/phase-and-update-logs.md` to establish `02_VERIFIED_FORENSIC_BASELINE_FREEZE.md` as the active authoritative continuation baseline while preserving `00_*` and `01_*`.

## 2. Current Project Baseline Freeze (`01_CURRENT_BASELINE_FREEZE.md`) (2026-12-01)
- **Created:** `notes/BASELINE/01_CURRENT_BASELINE_FREEZE.md` after a full read-only forensic audit (`69` source/config/test/root files, `5,117` lines, Express API contract, 7 architecture invariants, and continuation playbook).
- **Updated:** `notes/BASELINE/{README.md,MANIFEST.md}` and `notes/{README.md,MANIFEST.md}` to establish `01_CURRENT_BASELINE_FREEZE.md` as the active continuation baseline while preserving `00_BASELINE_FREEZE.md`.

## 2. Page-Isolated Component Architecture Refactoring (2026-12-01)
- **Added / Reorganized:**
  - `src/components/shared/{ErrorBoundary.tsx,index.ts}`
  - `src/components/entryPages/ChatsPage/{layout,sections,ui}/` + `ChatsPage/index.ts`
  - `src/components/entryPages/InstagramEntryPage/{layout,sections,ui}/` (`Avatar`, `IconButton`, `SearchInput`) + `InstagramEntryPage/index.ts`
  - `src/components/entryPages/WorkspacePage/{layout,sections,ui}/` (`Card`, `PillTab`) + `WorkspacePage/index.ts`
  - `src/components/trgpages/SupportPage/{layout,sections,ui}/` (`Card`, `PillTab`) + `SupportPage/index.ts`
  - Namespace barrels `src/components/entryPages/index.ts` (`ChatsPageComponents`, `InstagramEntryPageComponents`, `WorkspacePageComponents`) and `src/components/trgpages/index.ts` (`SupportPageComponents`).
- **Updated & Cleaned Up:** Updated imports in `src/main.tsx`, `src/App.tsx`, `src/entryPages/*.tsx`, and `src/trgpages/SupportPage.tsx`; deleted legacy flat `src/components/{layout,sections,ui}/`; synced `AGENTS.md`, `README.md`, `notes/`, `project/`, and `docs/`.

## 2. `ChatsPage` Exact Logo & Favicon Integration (2026-12-01)
- **Copied:** `/public/assets/aistudio/2023_Facebook_icon.svg_91faf55b.webp` -> `/src/globalAsset/entryPages/ChatsPage/photos/logo.webp`.
- **Updated:** Registered `logo.webp` in `/src/globalAsset/index.ts` + `globalAsset.test.ts`, rendered it in `TopNav.tsx`, synced favicon in `ChatsPage.tsx` and `/index.html`, and included `src/globalAsset` in `vite.config.ts` production asset copying.

## 2. Centralized Media Asset Directory — `src/globalAsset/` (2026-12-01)
- **Added:** `/src/globalAsset/entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}/{photos,videos,audio}/.gitkeep` and `/src/globalAsset/trgpages/SupportPage/{photos,videos,audio}/.gitkeep`.
- **Added:** `/src/globalAsset/index.ts` (`GLOBAL_ASSET_REGISTRY`, `getPageAssets`, `getPageAssetMediaPath`) and `/src/globalAsset/globalAsset.test.ts`.
- **Updated:** `/AGENTS.md`, `/README.md`, `/notes/`, and `/project/` docs (`19/19` tests passing).

## 2. Open-Source Documentation, MIT License & Markdown Audit (2026-12-01)
- **Added:** Root `/README.md` (GitHub & SEO-friendly project overview), `/LICENSE` (MIT License), `/AGENTS.md`, `/project/*`, and `/docs/*` user manual tree.
- **Fixed:** Reconciled stale line numbers and historical pre-refactor paths in `notes/004-ERROR-HANDLING.md`, `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`, and `project/architecture/folder-structure-and-setup.md`; standardized clean open-source terminology across all markdown files.

## 2. Entry/Runner/Target Architecture Update (2026-12-01)
- **Changed:** Renamed `/src/pages/` -> `/src/entryPages/` (`ChatsPage.tsx`, `InstagramEntryPage.tsx`, `WorkspacePage.tsx`, `index.ts`) and removed `/src/pages/`.
- **Added:**
  - `src/trgpages/SupportPage.tsx` (`support-help`, `support-privacy`, `support-account` Support views + ticket submission to Workspace API).
  - `src/trgCore/trgRouting.ts` + `trgRouting.test.ts` (`ACTIVE_TRG_PAGE_ID`, `resolveTargetPage`, `resolveTargetByTrigger`).
  - `src/runner/entryRouting.tsx` + `entryPopup.tsx` + `entryRouting.test.ts` (`ACTIVE_ENTRY_PAGE_ID`, `EntryPageRenderer`, `buildEntryPopupConfig`, `EntryPopup`).
- **Updated:** `src/core/{config.ts,keyboard.ts,workspaceStore.ts,workspaceStore.test.ts}`, `src/components/layout/TopNav.tsx`, `src/components/sections/ChatInfoPanel.tsx`, `src/App.tsx`.
- **Verified:** `17/17` tests passing, `tsc --noEmit` 0 errors, `vite build` ok, desktop/popup/Support/Instagram flows verified in Playwright.

## 2. Phase 06 — Production Hardening & End-to-End Verification (2026-12-01)
- Verified `npm run build` -> `dist/` bundle and `NODE_ENV=production` `startServer` serving `dist/index.html` + `/api/health` + JSON 404.
- Executed full Desktop (`1440x900`) and Mobile (`390x844`) Playwright sweep with 0 errors.

## 3. Phase 05 — Interactive Controls, Workspace & Error Resilience (2026-12-01)
- Added `src/components/ui/ErrorBoundary.tsx` and wrapped `<App />` in `src/main.tsx`.
- Added `PATCH /api/chats/:id/read` and `PATCH /api/chats/:id/mute` in `server.ts` and `apiClient.ts`.
- Wired `ChatComposer` message send/quick-like (`POST /api/chats/:id/messages`), `ChatInfoPanel` accordions/mute/in-chat search, `TopNav` tabs (`aria-current="page"`), `ChatSidebar` empty filter reset, inline `errorBanner`, and mobile thread/list toggle.

## 4. Phase 04 — Data & Filter BugFixes + Per-Chat Timelines (2026-12-01)
- Added `chatCategory` (`'direct' | 'group' | 'community'`) to `ChatItem`, fixed `Groups` (`id: 5`) and `Communities` (`id: 8`) in `filterChats`.
- Changed `getActiveChat` to return `ChatItem | null` safely.
- Added `THREAD_ITEMS_BY_CHAT_ID` & `getThreadItems` preserving Ahmed's (`id: 4`) 6 missed audio calls.

## 5. Phase 03 — Node.js Full-Stack Server (`server.ts` + Express API) (2026-12-01)
- Created `server.ts` (`createApiApp`, `startServer`), `server.test.ts`, and `src/core/apiClient.ts` (`8000ms` timeout).
- Updated `package.json` scripts (`"dev": "tsx server.ts"`, `"start": "NODE_ENV=production tsx server.ts"`).

## 6. Phase 02 — Modular Layout & Workspace Control (`src/core/`) (2026-12-01)
- Organized `components/layout/`, `components/sections/`, `pages/`, and `core/` (`config.ts`, `keyboard.ts`, `workspaceStore.ts`) without any Settings modal.

## 7. Phase 01 — Global CSS Tokens & `src/components/ui/` Kit (2026-12-01)
- Added `@theme` tokens (`--color-fb-bg`, `--color-fb-active`, `--color-call-accent`) in `src/index.css` and built reusable UI primitives (`IconButton`, `SearchInput`, `PillTab`, `Avatar`, `Card`, `Accordion`).

## 8. Baseline — Initial HTML Import (2026-12-01)
- Imported `/public/assets/aistudio/msg_9769a4b7.html` into React + Vite with 9 chats and synced `index.html` + `metadata.json` (`Messenger Clone`).
