# 09 — Pre-Production Forensic Audit Verified Baseline Freeze (Active Authoritative Continuation Snapshot)

**Freeze Timestamp:** `2026-12-03T12:48:00-08:00`  
**Baseline Role:** **Active Authoritative Continuation Baseline** (supersedes `08_DATABASE_VERIFIED_BASELINE_FREEZE.md` and prior `00_*`–`07_*` freezes, which remain immutable for audit history)  
**Project Name:** `Messenger Clone` (`/package.json` `messenger-clone`, `/metadata.json`, `/index.html`)  
**Paired Forensic Audit & Track:** [`../009-PRODUCTION-FORENSIC-AUDIT-REPORT.md`](../009-PRODUCTION-FORENSIC-AUDIT-REPORT.md) (`18` verified findings `F-01`–`F-18`) and [`../PRODUCTION-READY-UPDATE/`](../PRODUCTION-READY-UPDATE/README.md) (`6` Scope-Locked phases `Phase 01`–`Phase 06`, `0 / 6` executed at freeze time)

---

## 1. Verified Pre-Freeze Health Gate & Codebase Snapshot

| Verification Gate | Exact Live Command / Check | Verified Result |
| :--- | :--- | :--- |
| **Dual TypeScript Lint** | `npm run lint` (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit`) | **Passed (`0` errors)** |
| **Automated Test Suite** | `npm test` (`tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts'`) | **Passed (`58 / 58` across `13` test files)** |
| **Production Client + Worker Build** | `npm run cf:build` (`vite build && wrangler pages functions build --outdir=.wrangler/functions-dist`) | **Passed (`22` clean `dist/` files; Worker `357,740 B`, `0` `node:` imports, `0` React/JSX leaks)** |
| **Lockfile Parity & Security** | `npm ci --dry-run` + `bun install --frozen-lockfile --dry-run` + `bun audit` | **Passed (`0` vulnerabilities across `308` packages)** |
| **Page Component Isolation & Pure JSON** | `src/components/{entryPages,trgpages}/<Page>/*` + `page.config.tsx` | **Passed (`0` cross-page imports; `5 / 5` `page.config.tsx` pure JSON)** |
| **Application Code Untouched Since `08_*`** | All files under `src/`, `server.ts`, `functions/`, `public/`, `package.json`, `wrangler.toml` | **100% identical to `08_DATABASE_VERIFIED_BASELINE_FREEZE.md` (`0` source edits during audit)** |

---

## 2. Exact Baseline-to-Forensic-Audit Reconciliation (`Baseline 08` -> `Baseline 09`)

This freeze locks the **exact correlation** between the live repository state on disk and all **18 source-verified production findings (`F-01`–`F-18`)** audited in [`../009-PRODUCTION-FORENSIC-AUDIT-REPORT.md`](../009-PRODUCTION-FORENSIC-AUDIT-REPORT.md), so there is zero ambiguity before `Phase 01` begins:

### A. Confirmed Working Capabilities (Preserved Untouched Across All Phases)
1. **5-Page Modular Architecture (`src/entryPages/*`, `src/trgpages/*`, `src/runner/*`, `src/trgCore/*`):**
   - Entry pages: `ChatsPage` (`facebook-messenger`), `InstagramEntryPage` (`instagram-direct`), `WorkspacePage` (`workspace-control`).
   - Target pages: `SupportPage` (`support-center`: `support-help`, `support-privacy`, `support-account`), `WindowsLightPage` (`windows-light-page`: `windows-light`).
2. **Central & Per-Page JSON Configs (`src/App.Config.ts` + `5` `page.config.tsx`):**
   - `GLOBAL_APP_CONFIG` (`schemaVersion: 1`) links all 5 pure-JSON `page.config.tsx` modules under `pages`, validated by `validateAppConfigPatch()` and hydrated via `GET/PATCH /api/config`.
3. **Multi-DB & Dual-Runtime Engine Foundation (`src/core/apiEngine.ts`, `src/core/db/*`, `server.ts`, `functions/api/*`):**
   - 6-table SQL schema (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`), Node adapter (`node:sqlite`, `pg`, `neon`, `memory`), and Cloudflare Edge adapter (`D1`, `Neon`, `APP_STATE_KV`, `memory`).
4. **Seeded Mock Datasets & USA Girls Profile Generator (`src/data/mockChats.ts`, `profileGenerator.ts`, `src/globalAsset/index.ts`):**
   - 9 sample conversations, call/message timelines, `10,000` USA girl names, and `12` local portraits (`girl-01..12.jpg`) + `logo.webp` (intentionally excluded from bug scope).

### B. 18 Verified Findings Locked For `PRODUCTION-READY-UPDATE` (`Phase 01`–`Phase 06`)

| Finding ID | Category | Exact File & Line Reference | Current Baseline Behavior | Target Phase |
| :---: | :--- | :--- | :--- | :---: |
| **`F-01`** | DB / Persistence | `src/core/db/sqlStateStore.ts:315-317, 436-446`, `src/core/apiEngine.ts:276-278, 291-293`, `functions/api/kvStateStore.ts:45-56` | Silent `catch {}` swallows DB/KV write errors while mutating routes still return HTTP `200`/`201` | **Phase 01** |
| **`F-02`** | DB / Multi-Driver | `node_modules/db0/dist/connectors/{postgresql,neon}.mjs`, `src/core/db/nodeDbAdapter.ts:105-130`, `functions/api/edgeDbAdapter.ts:78-92`, `functions/api/[[path]].ts:36, 59-87`, `src/core/db/sqlStateStore.ts:103-105` | Single non-pooled `pg.Client` on Node; Worker isolate caches WebSocket `neon.Client` across requests; `_dialect` unused; `0` live SQL tests on Postgres/Neon connectors | **Phase 02** |
| **`F-03`** | DB / Performance | `src/core/db/sqlStateStore.ts:320-434`, `functions/api/edgeDbAdapter.ts:39` | `writeSnapshot()` runs 35–45+ sequential row-by-row queries on every mutation with zero `BEGIN`/`COMMIT` transaction or D1 `batch()` | **Phase 01** |
| **`F-04`** | DB / Read Sync | `src/core/apiEngine.ts:335`, `src/core/db/sqlStateStore.ts:110-143` | `syncFromPersistence()` runs 6 full-table `SELECT`s on every single `GET`/`POST`/`PATCH` request | **Phase 01** |
| **`F-05`** | Concurrency | `src/core/apiEngine.ts:198-294, 335-630`, `functions/api/kvStateStore.ts:50-56` | Concurrent requests overwrite shared closure state & full-snapshot storage (lost-update race) | **Phase 02** |
| **`F-06`** | DB / Schema | `src/core/db/schema.ts:23-35`, `src/core/db/sqlStateStore.ts:136-199, 325-421` | `writeSnapshot()` never `DELETE`s removed rows; `schema_version` column is selected and ignored | **Phase 01** |
| **`F-07`** | Telemetry | `src/core/apiEngine.ts:315-335` | `GET`/`HEAD /api/health` returns `ok: true` without probing active DB/KV connectivity | **Phase 01** |
| **`F-08`** | API Security | `src/core/apiEngine.ts:337-630` | Zero authentication/authorization on mutating admin/task/chat endpoints (`PATCH /api/config`, etc.) | **Phase 03** |
| **`F-09`** | Server / CORS | `server.ts:20-53, 89-113, 130-149`, `src/core/apiEngine.ts:139-189, 303-313` | Missing Express security headers, rate limiting, `trust proxy`, `SIGINT`/`SIGTERM` awaited DB shutdown, `Access-Control-Allow-Origin` on CORS, and JSON `Content-Type` validation; dead `SyntaxError` branch | **Phase 03** |
| **`F-10`** | Reload / Client | `src/App.Config.ts:194-195`, `src/App.tsx:234-263`, `src/core/apiClient.ts:14, 21` | `randomizeOnReload: true` fires `POST /api/chats/profiles` on every visitor reload, mutating shared global DB chats; `apiClient.ts` hardcodes `8000ms` timeout | **Phase 03** |
| **`F-11`** | UI Controls | `TopNav.tsx:48-52, 112-119`, `ChatSidebar.tsx:57-59`, `ChatArea.tsx:117-166, 284-290`, `ChatInfoPanel.tsx:107-109`, `ChatComposer.tsx:36-90, 101-114`, `InstagramEntryPage.tsx:219-224, 277` | 11 interactive buttons have no `onClick`; `(i)` button toggles in-chat search instead of info panel; `ChatInfoPanel` is inaccessible on mobile (`hidden md:flex`) | **Phase 04** |
| **`F-12`** | Instagram Parity | `src/entryPages/InstagramEntryPage.tsx:25-61`, `src/components/entryPages/InstagramEntryPage/ui/Avatar.tsx:5-12, 29-68`, `src/App.tsx:358` | `InstagramEntryPage` omits `errorBanner`, `onDismissError`, `onToggleMute`, `isInChatSearchOpen`, and `Avatar.fallbackSrc` | **Phase 04** |
| **`F-13`** | Unused Modules | `InstagramEntryPage/entryPopup.tsx`, `WorkspacePage/entryPopup.tsx`, `SupportPage/trgPopup.tsx`, `src/core/apiClient.ts:157` | `InstagramEntryPopup`, `WorkspaceEntryPopup`, `SupportTrgPopup`, and `fetchChatMessages` have `0` runtime callers | **Phase 04** |
| **`F-14`** | Support & Tasks | `src/trgpages/SupportPage.tsx:58-76, 192-213`, `src/App.tsx:361-384` | Support ticket `details` textarea is discarded; failed `handleAddTask` / `handleToggleMute` / `handleCycleTaskStatus` calls show fake green success or stay silently out of sync | **Phase 04** |
| **`F-15`** | Target & Admin | `src/trgpages/windowsLight.tsx:85-90`, `src/entryPages/WorkspacePage.tsx:259-458, 635-687` | `windowsLight` `Confirm`/`Decline` are local-only demo strings; `WorkspacePage` splits ephemeral Runner dropdowns from persistent config, omits full `App.Config` controls, and lacks task delete/edit | **Phase 05** |
| **`F-16`** | Routing & Timers | `src/App.tsx:73-149, 186-221, 291-320, 665-672`, `src/entryPages/ChatsPage.tsx:96-120` | No `window.history.pushState`/`popstate` sync on view/chat change; boot config flash & unsynced `entryPopup.targetPageId`; uncoordinated dual timers (`ChatsEntryPopup` vs `autoTrgRouting`) | **Phase 05** |
| **`F-17`** | HTML & Static | `index.html:12, 14`, `server.ts:132-137` | Placeholder meta description in `index.html`; missing `Cache-Control` policy on Express `dist/` static serving | **Phase 06** |
| **`F-18`** | Doc Parity | `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md:22, 26-27`, `README.md:17-21, 79`, `docs/coverage-and-qa-report.md:32, 41` | Stale `server.ts` line numbers in `notes/005-*`; overstated Postgres/Neon/CORS/unused-popup claims in `README.md` and `docs/` | **Phase 06** |

---

## 3. Exact Line-Count & File Reference Anchor (Pre-Phase 01)

| File Path | Exact Lines | Role in Upcoming `PRODUCTION-READY-UPDATE` |
| :--- | :---: | :--- |
| `/server.ts` | `164` | Phase 03 & Phase 06 (security headers, `trust proxy`, rate limit, graceful shutdown, static cache headers) |
| `/src/core/apiEngine.ts` | `640` | Phase 01, Phase 02, Phase 03 & Phase 05 (error propagation, health probe, concurrency lock, auth, CORS, task CRUD/details) |
| `/src/core/db/schema.ts` | `78` | Phase 01 & Phase 04 (`schema_version` & optional task `details` column support) |
| `/src/core/db/sqlStateStore.ts` | `450` | Phase 01 & Phase 02 (error throwing/logging, transactional batch writes, stale-row cleanup, read caching, `ping()`) |
| `/src/core/db/nodeDbAdapter.ts` | `201` | Phase 02 (pooled `pg.Pool` connector + HTTP/stateless Neon connector) |
| `/functions/api/edgeDbAdapter.ts` | `93` | Phase 01 & Phase 02 (D1 `batch()` transaction support + stateless HTTP `neon()` fetch connector) |
| `/functions/api/[[path]].ts` | `114` | Phase 02 (safe per-request/stateless Neon persistence handling) |
| `/functions/api/kvStateStore.ts` | `59` | Phase 01 (error propagation + `ping()` health check) |
| `/src/core/apiClient.ts` | `202` | Phase 03, Phase 04 & Phase 05 (configurable timeout, auth header support, task `details`/delete/update, `fetchChatMessages` wiring) |
| `/src/core/workspaceStore.ts` | `341` | Phase 04 & Phase 05 (rollback/error actions, task edit/delete, mobile info panel toggle, popup state sync) |
| `/src/App.Config.ts` | `894` | Phase 03 (`randomizeOnReload` safe default / session guard) |
| `/src/App.tsx` | `694` | Phase 03, Phase 04 & Phase 05 (reload profile guard, error rollback, Instagram props, URL `history` sync, unified timers) |
| `/src/entryPages/ChatsPage.tsx` | `190` | Phase 04 & Phase 05 (dead UI actions, mobile info drawer, unified timer) |
| `/src/entryPages/InstagramEntryPage.tsx` | `318` | Phase 04 (error banner, mute, in-chat search, call/camera feedback, `InstagramEntryPopup`, `fallbackSrc`) |
| `/src/entryPages/WorkspacePage.tsx` | `692` | Phase 04 & Phase 05 (`WorkspaceEntryPopup`, unified runtime config editor, task edit/delete) |
| `/src/trgpages/SupportPage.tsx` | `238` | Phase 04 (`details` persistence, honest API error reporting, `SupportTrgPopup` confirmation) |
| `/src/trgpages/windowsLight.tsx` | `129` | Phase 05 (real callback/telemetry action wiring for `Confirm`/`Decline`) |
| `/index.html` | `24` | Phase 06 (aligned meta description tags) |

---

## 4. Continuation Protocol From Baseline `09`

1. **Mandatory Pre-Code Reference:** Follow [`../PRODUCTION-READY-UPDATE/002-PHASE-ROADMAP.md`](../PRODUCTION-READY-UPDATE/002-PHASE-ROADMAP.md) and [`../PRODUCTION-READY-UPDATE/006-EXACT-CODE-PATCH-SPEC.md`](../PRODUCTION-READY-UPDATE/006-EXACT-CODE-PATCH-SPEC.md) strictly one phase at a time (`Phase 01` -> `Phase 06`), waiting for explicit user approval before each phase.
2. **Strict Scope Lock:** Only touch the files listed in the active phase's Scope Lock table. Do not alter layout geometry, Tailwind `@theme` tokens, or unrelated components.
3. **Post-Phase Verification & Logging:** Run `npm run lint`, `npm test`, `npm run cf:build`, and update `notes/PRODUCTION-READY-UPDATE/{003,004,005}*.md`, `notes/{003,004,005}*.md`, `project/**`, and `docs/**` at the end of every phase.
