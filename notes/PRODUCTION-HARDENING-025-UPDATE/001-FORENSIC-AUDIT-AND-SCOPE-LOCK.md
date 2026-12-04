# 001 — Forensic Audit Summary & Per-Phase Scope Lock (`PRODUCTION-HARDENING-025-UPDATE`)

- **Locked Baseline:** `Baseline 37` (`notes/BASELINE/37_PRE_PRODUCTION_HARDENING_025_BASELINE_FREEZE.md`)
- **Primary Forensic Source:** [`notes/025-FULL-PROJECT-DEEP-FORENSIC-AUDIT-REPORT.md`](../025-FULL-PROJECT-DEEP-FORENSIC-AUDIT-REPORT.md)
- **Total Verified Findings In Scope:** **`20`** (`2` Critical, `5` High, `10` Medium, `3` Low) + **`6`** documented Demo/Read-Only surfaces + **`8`** Markdown/FeatureList vs source mismatches.

---

## 1. Master Finding-to-Phase Mapping (Zero Gaps, Zero Overlaps)

| ID | Severity | Verified Defect / Gap Summary | Exact Target Files | Assigned Phase |
| :--- | :---: | :--- | :--- | :---: |
| `AUDIT25-01` | **CRITICAL** | `npm run lint:app` fails with 9 TS errors across 5 files (deleted `WorkspacePage` exports/imports + `withApiServer` typo). | `src/components/entryPages/index.ts`, `server.test.ts`, `src/App.Config.test.ts`, `src/components/pageConfig.test.ts`, `src/core/db/sqlStateStore.test.ts` | **Phase 01** |
| `AUDIT25-02` | **CRITICAL** | `npm test` fails `14 / 93` tests (`server.test.ts`, `adminApp.test.ts`, `manageApp.test.ts`, `cloudflareApi.test.ts`, `sqlStateStore.test.ts`, `App.Config.test.ts`, `pageConfig.test.ts`). | `server.test.ts`, `scripts/adminApp.test.ts`, `scripts/manageApp.test.ts`, `functions/api/cloudflareApi.test.ts`, `src/core/db/sqlStateStore.test.ts`, `src/App.Config.test.ts`, `src/components/pageConfig.test.ts` | **Phase 01** |
| `AUDIT25-07` | **HIGH** | Orphaned legacy vanilla admin files (`admin/app.js` 41.6 KB, `admin/styles.css` 13.2 KB) left on disk, breaking `adminApp.test.ts`. | Delete `admin/app.js`, Delete `admin/styles.css` | **Phase 01** |
| `AUDIT25-03` | **HIGH** | `/api/admin/*` completely open with zero auth when `API_AUTH_TOKEN` is unset (no production fail-closed guard or warning). | `src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts`, `.env.example` | **Phase 02** |
| `AUDIT25-04` | **HIGH** | `GET /api/config` sends `Cache-Control: public, max-age=60` even when `REQUIRE_AUTH_FOR_READS=true`, leaking authenticated cache & causing stale config after admin saves. | `src/core/apiEngine.ts` | **Phase 02** |
| `AUDIT25-08` | **MEDIUM** | `DELETE /api/admin/chats/:id/messages/:messageId` overwrites missed-call threads' `lastMsg` with `'No messages'` & doesn't update `isMissedCall`. | `src/core/apiEngine.ts` | **Phase 02** |
| `AUDIT25-09` | **MEDIUM** | `PATCH /api/admin/chats/:id` silently accepts unknown keys; `POST /api/admin/config/rollback` omits `__nonObjectPayload` guard. | `src/core/apiEngine.ts` | **Phase 02** |
| `AUDIT25-16` (CORS part) | **MEDIUM** | `CORS_ALLOWED_ORIGIN` only supports a single exact origin string (no comma-separated allowlist for multi-origin Admin V2 deployments). | `src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts` | **Phase 02** |
| `AUDIT25-17` | **LOW** | `sqlStateStore.ts:260-280` omits `configHistory` instead of `[]` when table has `0` rows, leaving stale in-memory history in isolates. | `src/core/db/sqlStateStore.ts` | **Phase 02** |
| `AUDIT25-05` | **HIGH** | `/admin` (no trailing slash) serves `admin/dist/index.html` without redirecting to `/admin/`, causing `./assets/*.js` to hit root SPA (`text/html`) -> blank screen. | `vite.config.ts` | **Phase 03** |
| `AUDIT25-06` | **HIGH** | `X-Frame-Options: SAMEORIGIN` blocks standalone/cross-origin `LivePreviewPane` iframe; `LivePreviewPane` lacks `http:`/`https:` scheme guard. | `server.ts`, `public/_headers`, `admin/src/components/LivePreviewPane.tsx`, `admin/src/api.ts` | **Phase 03** |
| `AUDIT25-16` (Vite part) | **MEDIUM** | `admin/vite.config.ts` relative `outDir: 'dist'` writes into root `dist/` if invoked from repo root. | `admin/vite.config.ts` | **Phase 03** |
| `AUDIT25-13` | **MEDIUM** | `ConfigSection` empty numeric input coerces `"" -> 0`; `handleUpdatePath` lacks prototype-key guard (`__proto__`/`constructor`/`prototype`). | `admin/src/components/ConfigSection.tsx`, `admin/src/App.tsx` | **Phase 03** |
| `AUDIT25-14` | **MEDIUM** | `LiveDataSection` clears inputs on failed API calls, lacks double-submit busy locks, and retains stale `profileMode`/`profileScope`/`chatNames`/`taskDrafts`. | `admin/src/components/LiveDataSection.tsx`, `admin/src/App.tsx` | **Phase 03** |
| `AUDIT25-15` | **MEDIUM** | `OverviewSection` displays `Degraded (503)` when offline (`health === null`); Save sends full config instead of changed section patch; `JsonInspectorSection` renders `"null"`. | `admin/src/components/OverviewSection.tsx`, `admin/src/App.tsx`, `admin/src/components/JsonInspectorSection.tsx` | **Phase 03** |
| `AUDIT25-10` | **MEDIUM** | `profiles.randomizeOnReload` only reads compile-time default, ignoring DB-hydrated config from Admin V2. | `src/App.tsx` | **Phase 03** |
| `AUDIT25-11` | **MEDIUM** | Clicking unread chats never clears local unread state on public UI; `REQUIRE_AUTH_FOR_READS=true` error message is unclear on public UI. | `src/App.tsx`, `src/core/workspaceStore.ts` | **Phase 03** |
| `AUDIT25-12` | **MEDIUM** | 17 dead config fields (`showWorkspaceShortcut`, `composer`, `muteLabel`, `mutedLabel`, `SupportPage.form`/`trgPopups`/`workspaceTasksLabel`, `windowsLight.actionLabel`/`workspaceLabel`) still editable in Admin V2 with zero UI effect. | `src/App.Config.ts`, `src/runner/entryPopup.tsx`, `src/components/entryPages/{ChatsPage,InstagramEntryPage}/page.config.tsx`, `src/components/trgpages/{SupportPage,windowsLight}/page.config.tsx`, `src/pages/{entry,trg}/*/page.manifest.json`, `admin/src/components/ConfigSection.tsx` | **Phase 03** |
| `AUDIT25-18` | **LOW** | `ChatsPage` entry popup default message still advertises deleted Support Center ticket logging. | `src/components/entryPages/ChatsPage/page.config.tsx`, `src/pages/entry/ChatsPage/page.manifest.json` | **Phase 03** |
| `AUDIT25-19` | **LOW** | `manage/app.js:105` has empty `PROTECTED_CORE_PAGE_IDS` allowing deletion of the last remaining entry/target page. | `manage/app.js`, `scripts/manageApp.test.ts` | **Phase 04** |
| `AUDIT25-20` | **MEDIUM** | 8 verified documentation & FeatureList mismatches across `README.md`, `docs/**`, and `admin/CLOUDFLARE-DEPLOY.md`. | `README.md`, `admin/CLOUDFLARE-DEPLOY.md`, `docs/api/functions.md`, `docs/api/http-and-edge-api.md`, `docs/architecture/codebase-structure.md`, `docs/reference/configuration.md`, `docs/coverage-and-qa-report.md` | **Phase 04** |

---

## 2. Strict Per-Phase Scope Locks (Non-Negotiable Boundaries)

### Phase 01 — Build, Lint, Legacy Cleanup & Test Suite Recovery
- **Finding IDs Locked:** `AUDIT25-01`, `AUDIT25-02`, `AUDIT25-07`
- **Allowed Files ONLY:**
  - `src/components/entryPages/index.ts`
  - Delete `admin/app.js` and `admin/styles.css`
  - `server.test.ts`
  - `src/App.Config.test.ts`
  - `src/components/pageConfig.test.ts`
  - `src/core/db/sqlStateStore.test.ts`
  - `functions/api/cloudflareApi.test.ts`
  - `scripts/manageApp.test.ts`
- **Explicitly Forbidden in Phase 01:** Zero edits to `src/core/apiEngine.ts`, `src/App.tsx`, `src/App.Config.ts`, `admin/src/**`, `vite.config.ts`, `server.ts`, `manage/app.js`, or `docs/**`. Zero UI/CSS/runtime behavior changes.

### Phase 02 — Backend Security, Caching, Validation, Multi-Origin CORS & SQL Sync
- **Finding IDs Locked:** `AUDIT25-03`, `AUDIT25-04`, `AUDIT25-08`, `AUDIT25-09`, `AUDIT25-16` (CORS), `AUDIT25-17`
- **Allowed Files ONLY:**
  - `src/core/apiEngine.ts`
  - `src/core/db/sqlStateStore.ts`
  - `server.ts`
  - `functions/api/[[path]].ts`
  - `.env.example`
  - Unit/HTTP/Edge tests: `server.test.ts`, `functions/api/cloudflareApi.test.ts`, `src/core/db/sqlStateStore.test.ts`
- **Explicitly Forbidden in Phase 02:** Zero edits to public React UI (`src/App.tsx`, `src/components/**`, `src/pages/**`), `admin/**`, `manage/**`, or `docs/**`.

### Phase 03 — Admin V2 Hardening, `/admin` Routing, Cross-Origin Preview & Public Runtime / Dead-Config Cleanup
- **Finding IDs Locked:** `AUDIT25-05`, `AUDIT25-06`, `AUDIT25-10`, `AUDIT25-11`, `AUDIT25-12`, `AUDIT25-13`, `AUDIT25-14`, `AUDIT25-15`, `AUDIT25-16` (Admin Vite), `AUDIT25-18`
- **Allowed Files ONLY:**
  - `vite.config.ts`, `server.ts` (CSP `frame-ancestors` / `X-Frame-Options` coordination), `public/_headers`
  - `admin/vite.config.ts`, `admin/src/api.ts`, `admin/src/App.tsx`, `admin/src/components/{ConfigSection,LiveDataSection,LivePreviewPane,OverviewSection,JsonInspectorSection}.tsx`
  - `src/App.tsx`, `src/core/workspaceStore.ts`, `src/App.Config.ts`, `src/runner/entryPopup.tsx`
  - `src/components/entryPages/{ChatsPage,InstagramEntryPage}/page.config.tsx`, `src/components/trgpages/{SupportPage,windowsLight}/page.config.tsx`
  - `src/pages/{entry,trg}/*/page.manifest.json` (plus auto-generated `src/generated/pages.manifest.gen.ts` via `npm run pages:sync`)
  - Matching tests: `src/App.Config.test.ts`, `src/components/pageConfig.test.ts`, `src/core/workspaceStore.test.ts`, `scripts/adminApp.test.ts`
- **Explicitly Forbidden in Phase 03:** Zero visual redesign of Messenger/Instagram/Support/WindowsLight layouts, zero changes to `manage/**` or `docs/**`.

### Phase 04 — `/manage/` Safety Guardrail, 100% Docs Parity & Final Production Gate
- **Finding IDs Locked:** `AUDIT25-19`, `AUDIT25-20`
- **Allowed Files ONLY:**
  - `manage/app.js`, `scripts/manageApp.test.ts`
  - `README.md`, `admin/CLOUDFLARE-DEPLOY.md`
  - `docs/api/functions.md`, `docs/api/http-and-edge-api.md`, `docs/architecture/codebase-structure.md`, `docs/reference/configuration.md`, `docs/coverage-and-qa-report.md`
  - `project/changelog/phase-and-update-logs.md` & affected `MANIFEST.md` files
- **Explicitly Forbidden in Phase 04:** Zero new runtime feature changes to `src/**`, `server.ts`, `functions/**`, or `admin/src/**`.
