# 002 — A–Z Step-by-Step Phase Roadmap (`PRODUCTION-HARDENING-025-UPDATE`)

- **Starting Baseline:** `Baseline 37` (`notes/BASELINE/37_PRE_PRODUCTION_HARDENING_025_BASELINE_FREEZE.md`)
- **Total Phases:** `4` sequential Scope-Locked phases (`Phase 01` -> `Phase 04`)
- **Rule:** Never start Phase `N+1` until Phase `N` passes all verification commands, passes its post-implementation scope audit, updates `003`–`005` + `project/` logs, and receives explicit user approval.

---

## Phase 01 — Build, Lint, Legacy Cleanup & Test Suite Recovery
- **Resolves:** `AUDIT25-01`, `AUDIT25-02`, `AUDIT25-07`
- **Why First:** Currently `npm run lint` (9 TS errors) and `npm test` (14 failures) are red. Restoring a 100% green type-check and test gate BEFORE touching runtime logic guarantees every subsequent phase catches regressions immediately.
- **Step-by-Step Tasks:**
  1. Remove deleted `WorkspacePageComponents` export from `src/components/entryPages/index.ts`.
  2. Delete orphaned legacy files `admin/app.js` and `admin/styles.css`.
  3. Fix `withApiServer` -> `withServer` typo in `server.test.ts:1173`.
  4. Update `src/App.Config.test.ts` and `src/components/pageConfig.test.ts` to match the 4 installed pages (removing deleted `WorkspacePage` references).
  5. Update `src/core/db/sqlStateStore.test.ts` and `functions/api/cloudflareApi.test.ts` to execute write/task persistence assertions through `/api/admin/*` while explicitly preserving `403 ADMIN_ONLY` assertions on disabled public write routes.
  6. Update `scripts/manageApp.test.ts` manifest count assertion (`>= 4`) and align protected-page assertion until Phase 04 restores last-page protection.
- **Exit Criteria:** `npm run pages:sync`, `npm run lint` (`lint:app` + `lint:functions` + `lint:admin`), `npm test`, `npm run build`, `npm run build:admin`, `npm run cf:build` ALL exit `0` with `0` failures.
- **Out-of-Scope Safety:** Zero public UI, backend runtime, or Admin V2 behavioral changes.

---

## Phase 02 — Backend Security, Caching, Validation, Multi-Origin CORS & SQL Sync
- **Resolves:** `AUDIT25-03`, `AUDIT25-04`, `AUDIT25-08`, `AUDIT25-09`, `AUDIT25-16` (CORS), `AUDIT25-17`
- **Step-by-Step Tasks:**
  1. **Production Fail-Closed Admin Auth (`AUDIT25-03`):** Add `requireAdminAuth?: boolean` option to `CreateApiEngineOptions` (enabled automatically in `server.ts` when `NODE_ENV === 'production'` unless `ALLOW_UNAUTHENTICATED_ADMIN=true` is explicitly opted in, and documented in `.env.example`), returning `503 ADMIN_AUTH_NOT_CONFIGURED` on `/api/admin/*` if `API_AUTH_TOKEN` is missing in production; preserve local dev & test ergonomics by defaulting `requireAdminAuth` to `false` in dev/unit engines.
  2. **Safe `GET /api/config` Caching (`AUDIT25-04`):** When `options.requireAuthForReads` is enabled, force `Cache-Control: private, no-store` (never `public`) and `Vary: Authorization, X-Api-Key, Origin`. On public deployments, use `Cache-Control: public, max-age=0, must-revalidate` with `ETag` (`304 Not Modified`) so CDN/browsers revalidate cleanly and reflect Admin V2 edits immediately.
  3. **Call-Aware Message Delete (`AUDIT25-08`):** In `DELETE /api/admin/chats/:id/messages/:messageId`, compute `chat.lastMsg` and `chat.isMissedCall` accurately across both `text` and `call` thread items (e.g., `'You missed a call from <name>'` when latest item is a `call`).
  4. **Strict Payload Validation (`AUDIT25-09`):** Add `ALLOWED_CHAT_PATCH_KEYS` check to `PATCH /api/admin/chats/:id` (rejecting unknown keys with `400 INVALID_CHAT_PATCH`) and add `'__nonObjectPayload' in bodyRes.value` guard to `POST /api/admin/config/rollback`.
  5. **Multi-Origin CORS Allowlist (`AUDIT25-16`):** Support comma-separated origins in `CORS_ALLOWED_ORIGIN` (matching incoming `Origin` header dynamically and setting `Vary: Origin`) across `src/core/apiEngine.ts`, `server.ts`, and `functions/api/[[path]].ts`.
  6. **Empty History Snapshot Consistency (`AUDIT25-17`):** Return `snapshot.configHistory = []` in `sqlStateStore.ts` when `historyRows.length === 0` (whenever any persisted row exists) so isolates clear stale in-memory history.
  7. Add dedicated unit/HTTP/Edge regression tests for every fix above.
- **Exit Criteria:** All verification commands pass (`0` errors/failures) + new regression tests prove every security & validation fix.
- **Out-of-Scope Safety:** Zero public frontend UI or Admin V2 UI changes.

---

## Phase 03 — Admin V2 Hardening, `/admin` Routing, Cross-Origin Preview & Public Runtime / Dead-Config Cleanup
- **Resolves:** `AUDIT25-05`, `AUDIT25-06`, `AUDIT25-10`, `AUDIT25-11`, `AUDIT25-12`, `AUDIT25-13`, `AUDIT25-14`, `AUDIT25-15`, `AUDIT25-16` (Admin Vite), `AUDIT25-18`
- **Step-by-Step Tasks:**
  1. **Fix `/admin` Redirect & Admin Build Isolation (`AUDIT25-05`, `AUDIT25-16`):**
     - In `vite.config.ts:99`, redirect exact `/admin` (no trailing slash) -> `302 /admin/` so `./assets/*` resolves to `/admin/assets/*`.
     - In `admin/vite.config.ts`, pin `root: __dirname` and `build.outDir: path.resolve(__dirname, 'dist')` so running Vite from repo root can never overwrite root `dist/`.
  2. **Fix Cross-Origin `LivePreviewPane` & URL Scheme Safety (`AUDIT25-06`):**
     - In `admin/src/api.ts` & `LivePreviewPane.tsx`, validate `apiBaseUrl` strictly as `http:` or `https:` (fallback to `window.location.origin`).
     - In `server.ts` & `public/_headers`, allow configured Admin origins (`CORS_ALLOWED_ORIGIN` / `ADMIN_FRAME_ANCESTORS`) via `Content-Security-Policy: frame-ancestors 'self' <origins>` instead of hard-blocking cross-origin preview with `X-Frame-Options: SAMEORIGIN` when an Admin origin is configured.
  3. **Fix Admin V2 Forms, State & Data-Loss Bugs (`AUDIT25-13`, `AUDIT25-14`, `AUDIT25-15`):**
     - `ConfigSection.tsx`: Keep local string draft for numeric inputs so clearing the field doesn't force `0` into `draftConfig`; commit valid finite numbers cleanly.
     - `admin/src/App.tsx`: Block `__proto__`/`constructor`/`prototype` in `handleUpdatePath`; send scoped section/page patches on Save instead of full-config overwrite; return `Promise<boolean>` from `onSendMessage`/`onCreateTask` so `LiveDataSection` only clears inputs on success.
     - `LiveDataSection.tsx`: Add `sendingMsg`/`addingTask` busy locks, sync `profileMode`/`profileScope` with `profileConfig` via `useEffect`, and clear stale `chatNames`/`taskDrafts` after successful Refresh / Apply Profiles / Save.
     - `OverviewSection.tsx`: Show `'Offline / Unknown'` when `health === null` instead of `'Degraded (503)'`.
     - `JsonInspectorSection.tsx`: Guard null `draftConfig` (`draftConfig ? JSON.stringify(...) : '{}'`).
  4. **Public Runtime & Dead-Config Cleanup (`AUDIT25-10`, `AUDIT25-11`, `AUDIT25-12`, `AUDIT25-18`):**
     - `src/App.tsx`: Honor DB-hydrated `hydratedConfig.profiles.randomizeOnReload` on boot when server profile is still `default`; mark selected unread chat visually read locally in `workspaceReducer` (`SELECT_CHAT`); surface a clear message if `/api/config` returns `401`.
     - Clean up the 17 unused dead config fields (`showWorkspaceShortcut`, `ChatsPage.composer`, `ChatsPage.infoPanel.{muteLabel,mutedLabel}`, `Instagram.thread.{composerPlaceholder,sendLabel}`, `SupportPage.{trgPopups,form,header.workspaceTasksLabel}`, `WindowsLight.{floatingCardNotice.actionLabel,bottomBarNotice.workspaceLabel}`) cleanly across `page.config.tsx`, `page.manifest.json`, `App.Config.ts`, and `entryPopup.tsx` (preserving backward-compatible ignore or strict schema parity across `pages:sync` and Admin V2).
     - Update stale `ChatsPage.entryPopup.message` copy (`AUDIT25-18`).
- **Exit Criteria:** Full lint, test, build, admin build, cf:build, plus live `curl /admin` -> `302 /admin/` & browser verification.

---

## Phase 04 — `/manage/` Safety Guardrail, 100% Docs Parity & Final Production Gate
- **Resolves:** `AUDIT25-19`, `AUDIT25-20`
- **Step-by-Step Tasks:**
  1. **Restore `/manage/` Last-Page Protection (`AUDIT25-19`):** In `manage/app.js`, prevent deleting the last remaining `entry` page or last remaining `trg` page (and protect active default page IDs cleanly) in both `confirmDeletePage` and `doDeletePage`, with full regression coverage in `scripts/manageApp.test.ts`.
  2. **100% Source-to-Docs Sync (`AUDIT25-20`):** Correct all 8 verified doc mismatches across:
     - `README.md` (`7` SQL tables, accurate `/admin/` URL & production deployment notes)
     - `admin/CLOUDFLARE-DEPLOY.md` (accurate `/admin/` dev URL, CORS allowlist & `frame-ancestors` notes)
     - `docs/api/functions.md` (exact `apiClient.ts` exports, exact `22` `workspaceReducer` actions, exact `AppConfigView` & `/api/health` contract)
     - `docs/api/http-and-edge-api.md` (accurate `Cache-Control` behavior, multi-origin CORS, production admin auth guard)
     - `docs/architecture/codebase-structure.md` (remove deleted `WorkspacePage.tsx`, update `admin/` React V2 layout)
     - `docs/reference/configuration.md` (remove deleted `'workspace'` view, `'workspace-control'`, dead config keys, add `ALLOW_UNAUTHENTICATED_ADMIN` / `ADMIN_FRAME_ANCESTORS`)
     - `docs/coverage-and-qa-report.md` (exact verified exports, pass counts, and current test/lint snapshot)
  3. Update `project/changelog/phase-and-update-logs.md` and all touched `MANIFEST.md` files.
- **Exit Criteria:** `100%` pass across all verification commands + zero mismatches between docs and source code -> Ready for **Baseline 38** freeze!
