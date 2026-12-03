# 002 — Phased Production-Readiness Roadmap (`Phase 01` – `Phase 06`)

**Anchored Baseline:** [`../BASELINE/09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md`](../BASELINE/09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md)  
**Audit Specification:** [`001-FORENSIC-AUDIT-REPORT.md`](./001-FORENSIC-AUDIT-REPORT.md) (`18` findings `F-01`–`F-18`)  
**Code Patch Blueprint:** [`006-EXACT-CODE-PATCH-SPEC.md`](./006-EXACT-CODE-PATCH-SPEC.md)

---

## Roadmap Execution Overview

| Phase | Title | Findings Fixed | Risk Isolation Strategy |
| :-: | :--- | :---: | :--- |
| **Phase 01** | Database Error Propagation, Transactional Batching, Read-Cache & Live Health Probes | `F-01`, `F-03`, `F-04`, `F-06`, `F-07` | Pure backend/DB storage layer only; zero UI or connector driver changes |
| **Phase 02** | Multi-DB Connector Hardening (`pg.Pool` + Stateless HTTP `neon()`) & Concurrency Serialization | `F-02`, `F-05` | Database adapter & `apiEngine` mutation mutex only; zero UI changes |
| **Phase 03** | Optional API Auth Guard, Express Security/Shutdown/CORS Hardening & Reload Profile Protection | `F-08`, `F-09`, `F-10` | Backward-compatible opt-in API token guard + Express middleware + safe reload profile hydration |
| **Phase 04** | Interactive UI Control Wiring, Instagram Parity, Popup Mounting & Support Ticket `details` / Error Sync | `F-11`, `F-12`, `F-13`, `F-14` | Wires dead buttons, mobile `ChatInfoPanel` toggle, Instagram props/`fallbackSrc`, unused popups, and Support `details` + honest API error handling |
| **Phase 05** | Browser URL History Sync, Unified Boot/Timers, `windowsLight` Telemetry & Complete `WorkspacePage` CRUD | `F-15`, `F-16` | Adds `?view=&entry=&trg=&chat=` `history.replaceState`/`popstate` reload persistence, task edit/delete, full `App.Config` controls, and unified timers |
| **Phase 06** | Root HTML Meta, Express Static Cache-Control & Full Forensic Documentation Parity Sign-Off | `F-17`, `F-18` | `index.html` + `server.ts` static cache headers + 100% doc-to-code sync & dual-runtime E2E verification |

---

## Detailed Step-by-Step Phase Breakdown

---

### Phase 01 — Database Error Propagation, Transactional Batching, Read-Cache & Live Health Probes (`F-01`, `F-03`, `F-04`, `F-06`, `F-07`)

#### Objectives
1. **Fix `F-01` (No Silent Write Data Loss):**
   - Add `ping?: () => Promise<boolean>` to `ApiStatePersistence`.
   - Allow `sqlStateStore.save()` and `kvStateStore.save()` to propagate write errors when storage is configured and fails, so `apiEngine.ts` returns a structured `503 STORAGE_WRITE_FAILED` (`ApiErrorBody`) on failed mutations instead of returning fake HTTP `200`/`201` while losing user data (while keeping `load()` graceful on initial empty/first-boot tables).
2. **Fix `F-03` & `F-06` (Transactional Batching + Stale-Row `DELETE` + `schema_version`):**
   - Wrap SQL snapshot writes inside `BEGIN IMMEDIATE` / `BEGIN` ... `COMMIT` (with `ROLLBACK` on error) on SQLite/Postgres and `d1.batch([...])` on Cloudflare D1.
   - Delete stale rows (`DELETE FROM workspace_tasks WHERE id NOT IN (...)`, `DELETE FROM chat_messages WHERE ...`) when items are removed, and validate `schema_version` during `load()`.
3. **Fix `F-04` (Eliminate Unconditional 6-Table `SELECT` on Every `GET`):**
   - Add revision/TTL-aware read caching in `apiEngine.ts` (`hasHydratedFromPersistence` + write-through invalidation) so read-only `GET` requests do not re-run 6 full-table `SELECT` queries on every call when already hydrated within the current isolate/process window.
4. **Fix `F-07` (Real DB/KV Health Probe on `/api/health`):**
   - Execute `persistence.ping()` (`SELECT 1` on SQL, lightweight key check on KV) in `GET /api/health` and `HEAD /api/health`, returning `{ ok: true/false, storageHealthy: boolean, ... }` (`503` if configured persistence is unreachable).

#### Exact Scope Lock (`Phase 01`)
- **Allowed Files:** `src/core/db/schema.ts`, `src/core/db/sqlStateStore.ts`, `src/core/db/sqlStateStore.test.ts`, `functions/api/edgeDbAdapter.ts`, `functions/api/kvStateStore.ts`, `src/core/apiEngine.ts`, `server.test.ts`, `functions/api/cloudflareApi.test.ts` + `notes/` & `project/` logs.
- **Forbidden Files:** Any file in `src/entryPages/`, `src/trgpages/`, `src/components/`, `src/App.tsx`, `server.ts`, or `package.json`.

---

### Phase 02 — Multi-DB Connector Hardening (`pg.Pool` + Stateless HTTP `neon()`) & Concurrency Serialization (`F-02`, `F-05`)

#### Objectives
1. **Fix `F-02` (Pooled PostgreSQL & Stateless Per-Request HTTP Neon Connector + Dialect Tests):**
   - Replace `db0/connectors/postgresql` (which uses a single non-pooled `pg.Client`) inside `src/core/db/nodeDbAdapter.ts` with a pooled `pg.Pool` `db0` connector (`createPgPoolConnector`) that automatically reconnects and recycles idle connections, and properly drains via `pool.end()` on `dispose()`.
   - Replace `db0/connectors/neon` (which opens a WebSocket `new Client()`) inside `functions/api/edgeDbAdapter.ts` and `src/core/db/nodeDbAdapter.ts` with a stateless HTTP `neon(databaseUrl)` fetch-based `db0` connector (`createNeonHttpConnector`), eliminating cross-request WebSocket sharing across Cloudflare Worker requests in `functions/api/[[path]].ts`.
   - Use `dialect` explicitly in `sqlStateStore.ts` (`$1..$n` vs `?` transaction handling) and add dedicated unit/integration tests verifying both the `pg.Pool` connector and `neon()` HTTP connector SQL execution paths.
2. **Fix `F-05` (Request Mutation Serialization Mutex):**
   - Add an async mutation queue (`withMutationLock`) inside `createApiEngine()` so concurrent mutating requests (`POST` / `PATCH` / `DELETE`) serialize their `syncFromPersistence() -> mutate -> persistState()` critical section instead of overwriting each other's state snapshots.

#### Exact Scope Lock (`Phase 02`)
- **Allowed Files:** `src/core/db/nodeDbAdapter.ts`, `src/core/db/sqlStateStore.ts`, `functions/api/edgeDbAdapter.ts`, `functions/api/[[path]].ts`, `src/core/apiEngine.ts`, `src/core/db/sqlStateStore.test.ts`, `server.test.ts`, `functions/api/cloudflareApi.test.ts` + `notes/` & `project/` logs.
- **Forbidden Files:** All React UI/pages (`src/App.tsx`, `src/entryPages/*`, `src/trgpages/*`, `src/components/*`), `server.ts`, `package.json`.

---

### Phase 03 — Optional API Auth Guard, Express Security/Shutdown/CORS Hardening & Reload Profile Protection (`F-08`, `F-09`, `F-10`)

#### Objectives
1. **Fix `F-08` (Backward-Compatible API Key / Bearer Token Guard for Mutating Endpoints):**
   - Support optional `API_AUTH_TOKEN` (`options.apiAuthToken` / `process.env.API_AUTH_TOKEN` / Cloudflare `context.env.API_AUTH_TOKEN`). When configured, all mutating `/api/*` requests (`POST`, `PATCH`, `DELETE`) require `Authorization: Bearer <token>` or `X-Api-Key: <token>`, returning `401 UNAUTHORIZED` otherwise (while leaving zero-config local/test runs working seamlessly when `API_AUTH_TOKEN` is unset).
2. **Fix `F-09` (Express Security Headers, Rate Limiting, `trust proxy`, Graceful Shutdown, CORS & `Content-Type` Validation):**
   - In `server.ts`: enable `app.set('trust proxy', 1)`, attach baseline security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`), remove dead `SyntaxError` middleware, and register `SIGINT`/`SIGTERM` handlers that await `disposePersistence()` before exit.
   - In `src/core/apiEngine.ts`: include `Access-Control-Allow-Origin` on `OPTIONS /api/*` and API responses, enforce a sliding-window per-IP rate limiter on mutating routes (`429 RATE_LIMITED` when exceeded), and validate `Content-Type: application/json` on non-empty JSON bodies (`415 UNSUPPORTED_MEDIA_TYPE`).
3. **Fix `F-10` (Stop Every Visitor Reload From Mutating Global DB Profiles + Honor `apiTimeoutMs`):**
   - Change `PROFILE_CONFIG_DEFAULTS.randomizeOnReload` in `src/App.Config.ts` so initial/reload profile hydration reads existing persisted DB profiles when the server already has an active profile state (`serverConfig.mode !== 'default'`), or randomizes client-side without overwriting shared global database state on every anonymous page refresh unless explicitly applied in `WorkspacePage`.
   - Allow `src/core/apiClient.ts` to configure request timeout dynamically from `appConfig.profiles.apiTimeoutMs` (with `8000ms` default fallback).

#### Exact Scope Lock (`Phase 03`)
- **Allowed Files:** `src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts`, `src/core/apiClient.ts`, `src/App.Config.ts`, `src/App.tsx`, `.env.example`, `wrangler.toml`, `src/App.Config.test.ts`, `server.test.ts`, `functions/api/cloudflareApi.test.ts` + `notes/` & `project/` logs.
- **Forbidden Files:** Page UI components (`src/components/**`), `src/entryPages/*`, `src/trgpages/*`, `src/core/db/*`, `package.json`.

---

### Phase 04 — Interactive UI Control Wiring, Instagram Parity, Popup Mounting & Support Ticket `details` / Error Sync (`F-11`, `F-12`, `F-13`, `F-14`)

#### Objectives
1. **Fix `F-11` (Wire All 11 Dead Buttons, Fix `(i)` Button & Mobile `ChatInfoPanel` Access):**
   - `TopNav.tsx`: Make logo click navigate back to active entry home (`onSelectTopTab('home')`), and wire the Notifications `Bell` button to toggle a clean inline notification/unread filter or clear badge count.
   - `ChatSidebar.tsx`: Wire `"New message"` (`Edit`) button to focus the message composer input (and open thread view on mobile).
   - `ChatArea.tsx` & `ChatInfoPanel.tsx`: Wire chat header contact button and `(i)` `"Conversation information"` button to toggle `isInfoPanelOpen` (accessible on both desktop and mobile `<768px` drawer/panel!), while keeping in-chat search accessible via `ChatInfoPanel`'s `"Search"` button. Wire `Phone` (`"Start a voice call"`), `Video` (`"Start a video call"`), and message `"More options"` to real interactive actions (logging/triggering call item or opening support/copy action).
   - `ChatComposer.tsx`: Wire Voice clip, Photo/Video, Sticker, GIF, and Emoji buttons to insert quick attachments/tokens (`🎤 Voice clip`, `📷 Photo`, `😊`, `[Sticker]`, `[GIF]`) into `messageDraft` and focus the input.
   - `InstagramEntryPage.tsx`: Wire `Phone`, `Video`, and `Camera` buttons to insert/send call or photo tokens.
2. **Fix `F-12` (`InstagramEntryPage` Parity: Error Banner, Mute, Search & 3-Stage `Avatar.fallbackSrc`):**
   - Add `fallbackSrc?: string` support to `src/components/entryPages/InstagramEntryPage/ui/Avatar.tsx` matching `ChatsPage/ui/Avatar.tsx`'s 3-stage cascade (`src -> fallbackSrc -> initials`).
   - Pass `errorBanner`, `onDismissError`, `onToggleMute`, and `fallbackSrc={chat.fallbackAvatar}` into `InstagramEntryPage.tsx` and render the dismissible alert banner and mute toggle button.
3. **Fix `F-13` (Mount `InstagramEntryPopup`, `WorkspaceEntryPopup`, `SupportTrgPopup` & Wire `fetchChatMessages`):**
   - Align `InstagramEntryPopup` and `WorkspaceEntryPopup` styling with the compact sans-serif design contract and mount them on `InstagramEntryPage` and `WorkspacePage` when triggered/configured via `pageConfig.entryPopup`.
   - Mount `SupportTrgPopup` inside `SupportPage.tsx` (`ticket-confirm` / `support-notice`) when a ticket is submitted or notice is opened.
   - Wire `fetchChatMessages(chatId)` in `handleSelectChat` as an on-demand thread refresh fallback when local thread state is empty or stale.
4. **Fix `F-14` (Persist Support Ticket `details` & Eliminate Fake Offline Success / Silent Desync):**
   - Add optional `details?: string` to `WorkspaceTask`, `workspace_tasks` SQL table (`schema.ts` + `sqlStateStore.ts`), `POST /api/workspace/tasks`, `createWorkspaceTask(title, linkedChatId, details)`, and `SupportPage.tsx` (`onSubmitTicket(ticketTitle, activeChat?.id, details.trim())`).
   - Update `handleAddTask`, `handleToggleMute`, and `handleCycleTaskStatus` in `src/App.tsx` to return `Promise<boolean>` and rollback optimistic state + set `errorBanner` when the backend returns `!res.ok`, so `SupportPage` shows the real error instead of a fake green `"Ticket logged"` message when offline.

#### Exact Scope Lock (`Phase 04`)
- **Allowed Files:** `src/core/config.ts`, `src/core/workspaceStore.ts`, `src/core/apiEngine.ts`, `src/core/apiClient.ts`, `src/core/db/{schema,sqlStateStore}.ts`, `src/App.tsx`, `src/entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}.tsx`, `src/trgpages/SupportPage.tsx`, `src/components/entryPages/ChatsPage/{layout/TopNav,sections/{ChatSidebar,ChatArea,ChatInfoPanel,ChatComposer}}.tsx`, `src/components/entryPages/InstagramEntryPage/{entryPopup,ui/Avatar}.tsx`, `src/components/entryPages/WorkspacePage/entryPopup.tsx`, `src/components/trgpages/SupportPage/trgPopup.tsx`, `src/core/workspaceStore.test.ts`, `server.test.ts` + `notes/` & `project/` logs.
- **Forbidden Files:** `server.ts`, `functions/api/*`, `src/trgpages/windowsLight.tsx`, `src/App.Config.ts`, `package.json`.

---

### Phase 05 — Browser URL History Sync, Unified Boot/Timers, `windowsLight` Telemetry & Complete `WorkspacePage` CRUD (`F-15`, `F-16`)

#### Objectives
1. **Fix `F-15` (`windowsLight` Action Callback + `WorkspacePage` Task Delete/Edit & Unified Runtime Config):**
   - Wire `WindowsLightPage` `onAllow` / `onDeny` to optional `onRecordDecision` / workspace navigation or task logging in addition to visual feedback.
   - Add `DELETE /api/workspace/tasks/:id` and `PATCH /api/workspace/tasks/:id` (accepting `{ title?, status?, priority?, details? }`) in `apiEngine.ts` + `deleteWorkspaceTask` / `updateWorkspaceTask` in `apiClient.ts`, and render task Delete & Priority/Edit controls in `WorkspacePage.tsx`.
   - Unify `WorkspacePage.tsx` Runner entry/target selectors with persistent `PATCH /api/config` (`routing.activeEntryPageId`, `routing.activeTrgPageId`, `routing.defaultView`, `routing.allowUrlOverride`, `site.appName`, `site.defaultChatId`, `profiles.randomizeOnReload`, `profiles.apiTimeoutMs`) so changes can be saved directly to the active database.
2. **Fix `F-16` (URL History Sync on Navigation/Reload, Popup Target Sync & Unified Auto-Routing Timers):**
   - Synchronize `state.activeView`, `state.activeEntryPageId`, `state.activeTrgPageId`, and `state.activeChatId` with browser URL query params (`?view=...&entry=...&trg=...&chat=...`) via `window.history.replaceState` / `pushState` and a `popstate` listener so refreshing any page or back/forward navigation stays on the exact current page and chat.
   - Sync `state.entryPopup.targetPageId` when `/api/config` hydrates `activeTrgPageId`, and coordinate the `ChatsEntryPopup` timer with `autoTrgRouting` so both timers never fire conflictually.

#### Exact Scope Lock (`Phase 05`)
- **Allowed Files:** `src/core/apiEngine.ts`, `src/core/apiClient.ts`, `src/core/workspaceStore.ts`, `src/App.tsx`, `src/entryPages/{ChatsPage,WorkspacePage}.tsx`, `src/trgpages/windowsLight.tsx`, `src/core/workspaceStore.test.ts`, `server.test.ts` + `notes/` & `project/` logs.
- **Forbidden Files:** `server.ts`, `functions/api/*`, `src/entryPages/InstagramEntryPage.tsx`, `src/trgpages/SupportPage.tsx`, `package.json`.

---

### Phase 06 — Root HTML Meta, Express Static Cache-Control & Full Forensic Documentation Parity Sign-Off (`F-17`, `F-18`)

#### Objectives
1. **Fix `F-17` (`index.html` Metadata & Express Production Static Cache Policy):**
   - Update `index.html` `<meta name="description">` and `og:description` to match the application's actual multi-channel messaging workspace and support desk description.
   - Configure `express.static(distDir)` in `server.ts` with immutable caching for hashed `/assets/*` files and `Cache-Control: no-store` on the SPA `index.html` fallback route.
2. **Fix `F-18` (100% Documentation-vs-Code Parity Across `README.md`, `docs/`, `project/`, `notes/`):**
   - Correct stale `server.ts` line references in `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`.
   - Synchronize `README.md`, `AGENTS.md`, `docs/**`, `project/**`, and `notes/**` with all verified `Phase 01–06` implementations, run full dual-runtime verification (`npm run lint`, `npm test`, `npm run cf:build`, `bun audit`, live Express + Wrangler E2E), and freeze the final production baseline.

#### Exact Scope Lock (`Phase 06`)
- **Allowed Files:** `index.html`, `server.ts`, `server.test.ts`, `README.md`, `AGENTS.md`, `docs/**`, `project/**`, `notes/**`.
- **Forbidden Files:** All `src/**` files, `functions/**`, `package.json`, `wrangler.toml`.
