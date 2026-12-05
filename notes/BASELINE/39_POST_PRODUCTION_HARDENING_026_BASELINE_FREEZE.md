# Baseline 39 — Post-`PRODUCTION-HARDENING-026-UPDATE` Verified Production Freeze (`2026-12-04`)

- **Baseline ID:** `Baseline 39`
- **Timestamp:** `2026-12-04T08:51:46-08:00`
- **Status:** **Active Verified Production Baseline Freeze**
- **Supersedes:** `Baseline 38` (`notes/BASELINE/38_PRE_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md`)
- **Completed Track Frozen:** [`notes/PRODUCTION-HARDENING-026-UPDATE/`](../PRODUCTION-HARDENING-026-UPDATE/README.md) (`4 / 4` Phases Completed — all `16` audit findings `AUDIT26-01`–`AUDIT26-16` and all `8` doc/copy mismatches `DOC26-01`–`DOC26-08` resolved and verified)
- **Origin Audit Report:** [`notes/026-POST-HARDENING-025-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md`](../026-POST-HARDENING-025-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md)

---

## 1. Live Command Verification Snapshot at Freeze Time

Every verification gate below was executed live after Phase 04 completion prior to freezing `Baseline 39`:

| Command | Exit Status | Verified Live Result |
| :--- | :---: | :--- |
| `npm run pages:sync` | `0` (PASS) | `Generated registries for 2 entry + 2 trg pages.` (`facebook-messenger`, `instagram-direct`, `support-center`, `windows-light-page`) |
| `npm run lint` (`lint:app` + `lint:functions` + `lint:admin`) | `0` (PASS) | `0` TypeScript errors across root `src/`, `functions/`, and `admin/` |
| `npm test` | `0` (PASS) | **`112 / 112` tests PASS** (`0` fail, `0` skipped, `duration_ms: 6436.64`) |
| `npm run build` | `0` (PASS) | `1720` modules (`739ms`) -> `dist/` |
| `npm run build:admin` | `0` (PASS) | `1671` modules (`524ms`) -> `admin/dist/` |
| `npm run cf:build` | `0` (PASS) | `1720` modules + Wrangler Worker compiled cleanly (`0` `node:`/`react` imports) |
| `node --check manage/app.js manage/zip.js` | `0` (PASS) | Syntax clean (`0` errors) |
| `npm audit --omit=dev` (root) | `0` (PASS) | `found 0 vulnerabilities` |
| `npm --prefix admin audit --omit=dev` | `0` (PASS) | `found 0 vulnerabilities` (`admin/package-lock.json` present & deterministic) |
| Playwright Chromium Browser Check (Phase 03) | `0` (PASS) | `/` (`document.title === "Messenger Clone"`) & `/admin/` (structured per-page form cards, dirty Refresh `ConfirmBar`, invalid JSON Save lock, Live Data message Delete `ConfirmBar`), `0` console errors |

---

## 2. Verified Production State Across All Layers

| Layer / Area | Frozen Verified State at `Baseline 39` | Resolved IDs |
| :--- | :--- | :--- |
| **Edge Security & Fail-Closed Persistence** | `functions/api/[[path]].ts` enforces `shouldFailClosedAdmin = isProductionEnv || hasPersistentBinding` (`503 ADMIN_AUTH_NOT_CONFIGURED` on `/api/admin/*` whenever `DB`/`DATABASE_URL`/`APP_STATE_KV` is bound without `API_AUTH_TOKEN`, unless `ALLOW_UNAUTHENTICATED_ADMIN=true` is explicitly set); Neon init failures return fail-closed `503 STORAGE_INIT_FAILED` (`Cache-Control: no-store` + safe CORS); `resolveEffectiveCorsOrigin()` strips wildcard `*` whenever `API_AUTH_TOKEN` is active; `.env.example` & `wrangler.toml` document explicit origin allowlists. | `AUDIT26-01`, `AUDIT26-03`, `AUDIT26-04` |
| **SQL Persistence (`db0`, 7 Tables)** | `sqlStateStore.ts` `load()` hoists `hasSavedSnapshot = profileRows.length > 0 || chatRows.length > 0` and always emits `snapshot.messagesByChatId = {}` when `chat_messages` is empty (preventing seeded `THREAD_ITEMS_BY_CHAT_ID` resurrection); `ensureWorkspaceTasksDetailsColumn()` runs dialect-safe `ADD COLUMN IF NOT EXISTS` (Postgres) / `SELECT name FROM pragma_table_info('workspace_tasks')` (SQLite/D1) with zero cold-start error noise. | `AUDIT26-02`, `AUDIT26-14` |
| **Backend API Locking & Validation** | `GET`/`HEAD /api/admin/health` runs post-auth in `handleRequest()` and serializes `persistence.ping()` via `withMutationLock()`; `DELETE /api/admin/chats/:id/messages/:messageId` recalculates `chat.time` from the latest remaining text/call item (or `''` when empty); `POST /api/admin/{chats/profiles, chats/:id/messages, tasks}` reject non-object JSON (`400 INVALID_JSON`) and unknown keys (`400 INVALID_PAYLOAD`). | `AUDIT26-10`, `AUDIT26-11`, `AUDIT26-12` |
| **Pure Read-Only Public App** | `src/App.tsx` syncs `appConfig.site.appName` -> `document.title`; `ChatsPage` restores `<link rel="icon">` cleanly on unmount; `SupportPage` (`src/trgCore/trgRouting.ts` & `page.manifest.json`) displays accurate read-only + Admin Control Center copy; orphaned `WorkspacePage` asset registry/folders and unused `SupportTrgPopup` deleted. | `AUDIT26-05`, `AUDIT26-15`, `AUDIT26-16`, `DOC26-01` |
| **Standalone React 19 Admin V2 (`admin/`)** | Deterministic `admin/package-lock.json` (`0` prod audit vulns); `ConfigSection.tsx` renders structured per-page form cards (`basePath.length < 3`) without stale `'workspace-control'` filter and blocks **Save Changes** on invalid JSON; `fetchConfigHistory()` preserves prior history on error (`null` sentinel); `ConfirmBar` + busy locks guard Reset, Rollback, dirty Refresh, and Live Data message/task Delete; `taskDrafts` sync/prune cleanly; `LivePreviewPane` shows inline cross-origin framing guidance (`ADMIN_FRAME_ANCESTORS` / `public/_headers` + **Open**). | `AUDIT26-06`, `AUDIT26-07`, `AUDIT26-08`, `AUDIT26-09`, `AUDIT26-15` |
| **`/manage/`, Vite Dev Middleware & Docs** | `manage/app.js` excludes `manage/`, `admin/node_modules/`, and `admin/dist/` from `.zip` export and removes dead `PROTECTED_CORE_PAGE_IDS` (preserving `sameGroup.length <= 1` last-page guard); `vite.config.ts` dev `/manage` & `/admin` middleware serves full image/font/sourcemap MIME types; all 11 locked developer & `/manage/` docs (`DOC26-02`–`DOC26-08`) synced to current source truth. | `AUDIT26-13`, `AUDIT26-15`, `AUDIT26-16`, `DOC26-02`–`DOC26-08` |

---

## 3. Permanent Intentionally Read-Only / Demo Public Surfaces (`DEMO26-01`–`DEMO26-06`)

Documented permanently per `AGENTS.md` Rule #1 (not defects):
- `DEMO26-01`: `TopNav` center tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) are visual-only toggles.
- `DEMO26-02`: Public `ChatsPage` & `InstagramEntryPage` have no public message composer, mute toggle, or read-receipt write API.
- `DEMO26-03`: `ChatInfoPanel` `"Customize chat"` shows static theme info; `"Profile"` toggles `'Chat info'`.
- `DEMO26-04`: `SupportPage` is a read-only help browser without a public ticket form.
- `DEMO26-05`: `WindowsLightPage` (`DemoDesk`) shows mockup copy with local-only button feedback.
- `DEMO26-06`: Public `randomizeOnReload` shuffles chat identities locally (`builtin-local`) without writing to DB.

---

## 4. Freeze Contract

`Baseline 39` is the active authoritative production baseline. Any future feature, bugfix, or hardening track must:
1. Lock its scope explicitly against `Baseline 39` inside `notes/` before modifying source code.
2. Preserve all verified security, persistence, Admin V2, `/manage/`, and read-only public app guarantees captured above.
3. Pass the full verification gate (`npm run pages:sync && npm run lint && npm test && npm run build && npm run build:admin && npm run cf:build && npm audit --omit=dev && npm --prefix admin audit --omit=dev`).
