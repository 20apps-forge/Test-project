# `002` — A–Z Phased Implementation Roadmap (`PRODUCTION-HARDENING-026-UPDATE`)

- **Locked Baseline:** [`Baseline 38`](../BASELINE/38_PRE_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md)
- **Total Phases:** `4` (`Phase 01` → `Phase 04`)
- **Total Covered Items:** `16` Bugs/Safeguard Gaps (`AUDIT26-01`–`AUDIT26-16`) + `8` Doc/UI-Copy Mismatches (`DOC26-01`–`DOC26-08`) = `24` actionable fixes (while preserving all `6` intentional read-only/demo public surfaces `DEMO26-01`–`DEMO26-06`).

---

## Phase Dependency Overview

```text
Baseline 38 (Frozen, 107/107 tests PASS)
   │
   ▼
Phase 01: Edge Security, Fail-Closed Persistence & CORS Hardening
   │      [AUDIT26-01, AUDIT26-02, AUDIT26-03, AUDIT26-04]
   ▼
Phase 02: Backend Lock Safety, Chat Time Integrity, Strict POST Validation & Clean SQL DDL
   │      [AUDIT26-10, AUDIT26-11, AUDIT26-12, AUDIT26-14]
   ▼
Phase 03: Admin V2 Structured Page Forms, Safety Guards, site.appName, Lockfile & /manage/ Hygiene
   │      [AUDIT26-05, AUDIT26-06, AUDIT26-07, AUDIT26-08, AUDIT26-09, AUDIT26-13]
   ▼
Phase 04: Dead Code/Asset Cleanup, Dev MIME Parity, Public SupportPage Copy & Full Docs Sync
   │      [AUDIT26-15, AUDIT26-16, DOC26-01..DOC26-08]
   ▼
Baseline 39 Freeze (Post-Hardening-026 Verified Production Baseline)
```

---

## Phase 01 — Edge Security, Fail-Closed Persistence & CORS Hardening
- **Audit IDs:** `AUDIT26-01` (Critical), `AUDIT26-02` (High), `AUDIT26-03` (High), `AUDIT26-04` (High)
- **Why First:** Eliminates the 4 highest-severity security and data-integrity defects before touching higher-level API/UI layers.
- **Planned Deliverables:**
  1. **`AUDIT26-01` (`functions/api/[[path]].ts`):** Treat any Cloudflare Pages deployment with a persistent binding (`DB`, `DATABASE_URL`, or `APP_STATE_KV`) — OR `NODE_ENV=production` — as production for `requireAdminAuth`, failing closed (`503 ADMIN_AUTH_NOT_CONFIGURED`) unless `API_AUTH_TOKEN` is set or `ALLOW_UNAUTHENTICATED_ADMIN=true` is explicitly provided. Keep local ephemeral memory mode (`no bindings`) ergonomic for unit tests and zero-config local preview.
  2. **`AUDIT26-02` (`src/core/db/sqlStateStore.ts`):** Emit `snapshot.messagesByChatId = byChat` whenever `messageRows.length > 0 || hasSavedSnapshot` (matching `tasks` and `configHistory`), so deleting all messages across all chats persists `{}` across restarts and warm isolate syncs without resurrecting seeded `THREAD_ITEMS_BY_CHAT_ID`.
  3. **`AUDIT26-03` (`functions/api/[[path]].ts`):** When `DATABASE_URL` is a valid Postgres URL and `createNeonPersistence()` throws, return an explicit fail-closed `503 STORAGE_INIT_FAILED` JSON response instead of silently falling through to KV or volatile memory.
  4. **`AUDIT26-04` (`src/core/apiEngine.ts`, `.env.example`, `wrangler.toml`):** When `API_AUTH_TOKEN` is configured, ignore/disallow wildcard `*` entries inside `CORS_ALLOWED_ORIGIN` (only allow explicit `http(s)` origins, omitting wildcard `*` headers), and replace `# CORS_ALLOWED_ORIGIN=*` template comments with explicit origin allowlist examples.
- **Verification Gate & New Tests:**
  - `cloudflareApi.test.ts`: Test D1/KV/Neon deployment without `NODE_ENV` fails closed `503` on `/api/admin/*` when `API_AUTH_TOKEN` is unset (and opens only with `ALLOW_UNAUTHENTICATED_ADMIN=true` or valid `API_AUTH_TOKEN`); test Neon init throw returns `503 STORAGE_INIT_FAILED` instead of falling back to KV/memory.
  - `sqlStateStore.test.ts`: Test deleting all messages across all chats persists empty threads across SQLite reload & warm sync.
  - `server.test.ts`: Test `API_AUTH_TOKEN` + `CORS_ALLOWED_ORIGIN=*` refuses wildcard `Access-Control-Allow-Origin: *` while honoring explicit allowlist origins.
  - Run `npm run pages:sync && npm run lint && npm test && npm run build && npm run build:admin && npm run cf:build`.

---

## Phase 02 — Backend Lock Safety, Message Timestamp Integrity, POST Validation & Clean SQL DDL
- **Audit IDs:** `AUDIT26-10` (Medium), `AUDIT26-11` (Medium), `AUDIT26-12` (Medium), `AUDIT26-14` (Low)
- **Why Second:** Completes all remaining backend engine & SQL hardening cleanly on top of Phase 01 before modifying frontend/Admin V2.
- **Planned Deliverables:**
  1. **`AUDIT26-10` (`src/core/apiEngine.ts`):** Route `GET`/`HEAD /api/admin/health` `persistence.ping()` through `withMutationLock(...)` (matching public `/api/health`) so admin health probes never collide with active SQL transactions.
  2. **`AUDIT26-11` (`src/core/apiEngine.ts`):** On `DELETE /api/admin/chats/:id/messages/:messageId`, update `chat.time = latestItem?.time ?? ''` alongside `chat.lastMsg` and `chat.isMissedCall`.
  3. **`AUDIT26-12` (`src/core/apiEngine.ts`):** Add strict `'__nonObjectPayload'` rejection (`400 INVALID_JSON`) and explicit allowed-key checks (`400 INVALID_PAYLOAD`) to `POST /api/admin/chats/profiles`, `POST /api/admin/chats/:id/messages`, and `POST /api/admin/tasks`.
  4. **`AUDIT26-14` (`src/core/db/sqlStateStore.ts`):** Make `ensureSchema()` column migration noise-free: use `ALTER TABLE workspace_tasks ADD COLUMN IF NOT EXISTS details TEXT` on PostgreSQL, and query `PRAGMA table_info(workspace_tasks)` on SQLite before issuing `ALTER TABLE`.
- **Verification Gate & New Tests:**
  - `server.test.ts`: Verify `DELETE` latest message updates `chat.time` to previous message's time (or `''` when empty); verify unknown keys and non-object JSON arrays/primitives return `400` on all 3 Admin `POST` routes; verify `/api/admin/health` works cleanly under concurrent writes.
  - `sqlStateStore.test.ts`: Verify repeated `ensureSchema()` / cold reload on SQLite does not throw duplicate-column DDL errors and PostgreSQL DDL path uses `ADD COLUMN IF NOT EXISTS`.
  - Run full verification gate.

---

## Phase 03 — Admin V2 Structured Page Forms, Safety Guards, `site.appName`, Lockfile & `/manage/` Hygiene
- **Audit IDs:** `AUDIT26-05` (Medium), `AUDIT26-06` (Medium), `AUDIT26-07` (Medium), `AUDIT26-08` (Medium), `AUDIT26-09` (Medium), `AUDIT26-13` (Medium)
- **Why Third:** Delivers all Admin V2 UX/safety improvements, public `site.appName` wiring, lockfile reproducibility, and `/manage/` export hygiene with backend contracts already stabilized.
- **Planned Deliverables:**
  1. **`AUDIT26-05` (`src/App.tsx`):** Add a `useEffect` that applies `appConfig.site.appName` to `document.title` (when non-empty).
  2. **`AUDIT26-06` (`admin/package-lock.json`):** Generate `admin/package-lock.json` via `npm --prefix admin install --package-lock-only` and verify `npm --prefix admin audit --omit=dev` exits `0`.
  3. **`AUDIT26-07` (`admin/src/components/LivePreviewPane.tsx`):** Detect cross-origin preview targets (`window.location.origin !== base`) and show a clean, compact inline banner noting that standalone cross-origin preview requires `ADMIN_FRAME_ANCESTORS` (Express) or updating `public/_headers` `frame-ancestors` (Cloudflare Pages), alongside the working **Open** button.
  4. **`AUDIT26-08` (`admin/src/components/ConfigSection.tsx`, `admin/src/App.tsx`):** Update nesting check (`basePath.length < 3`) so per-page nested sections (`entryPopup`, `topNav`, `sidebar`, `chatArea`, `infoPanel`, `topBannerPopup`, `mainDialogPopup`, `floatingCardNotice`, `bottomBarNotice`, `emptyState`, `inbox`, `thread`, `header`, `overview`) render as structured typed form cards instead of raw JSON textareas; report invalid JSON keys up to `App.tsx` and disable/block **Save Changes** while any JSON field has a syntax error.
  5. **`AUDIT26-09` (`admin/src/api.ts`, `admin/src/App.tsx`, `admin/src/components/LiveDataSection.tsx`):**
     - Return `ConfigHistoryEntry[] | null` (or throw/handle cleanly) from `fetchConfigHistory` so transient fetch errors after Save/Reset keep the existing `configHistory` intact instead of wiping to `[]`.
     - Add inline `ConfirmBar` guard when clicking **Refresh** while `dirty === true`.
     - Add `ConfirmBar` confirmation + busy/disabled lock on `LiveDataSection` message `Delete` and task `Delete`, and sync/prune `taskDrafts` when `tasks` change.
  6. **`AUDIT26-13` (`manage/app.js`):** Add `'admin/node_modules/'` and `'admin/dist/'` to `EXCLUDED_EXPORT_PREFIXES`.
- **Verification Gate & New Tests:**
  - `scripts/adminApp.test.ts`: Verify structured per-page form rendering (`basePath.length < 3`), invalid-JSON save guard, `ConfirmBar` on Refresh/Delete, non-wiping `fetchConfigHistory`, cross-origin preview hint, and `admin/package-lock.json` presence.
  - `scripts/manageApp.test.ts`: Verify `shouldExcludePath('admin/node_modules/x.js') === true` and `shouldExcludePath('admin/dist/index.html') === true`.
  - Run `npm --prefix admin audit --omit=dev` + full verification gate.

---

## Phase 04 — Dead Code/Asset Cleanup, Dev MIME Parity, `SupportPage` Copy & Full Docs Sync
- **Audit IDs:** `AUDIT26-15` (Low), `AUDIT26-16` (Low), `DOC26-01`–`DOC26-08`
- **Why Last:** Cleans up dead symbols/assets and updates all user-facing copy and developer documentation once all code behavior is 100% finalized.
- **Planned Deliverables:**
  1. **`AUDIT26-15`:** Remove deleted `WorkspacePage` from `src/globalAsset/index.ts` & `src/globalAsset/globalAsset.test.ts` and remove empty `src/globalAsset/entryPages/WorkspacePage/` folders; remove orphaned `src/components/trgpages/SupportPage/trgPopup.tsx` & `trgPopup.test.ts` (and verify no barrel imports remain); remove stale `id !== 'workspace-control'` filter in `admin/src/components/ConfigSection.tsx:15` and empty `PROTECTED_CORE_PAGE_IDS` dead check in `manage/app.js`.
  2. **`AUDIT26-16`:** Expand `vite.config.ts:57-63` dev static middleware `mimeTypes` map (`.png`, `.jpg`, `.jpeg`, `.webp`, `.ico`, `.woff`, `.woff2`, `.map`, `.txt`); restore original `<link rel="icon">` href/type on `ChatsPage` unmount (`src/pages/entry/ChatsPage/Page.tsx:76-86`).
  3. **`DOC26-01`:** Update `src/trgCore/trgRouting.ts` (`BUILTIN_TRG_ROUTE_METADATA` topic summaries) and `src/pages/trg/SupportPage/page.manifest.json` (`meta.description`) so public `SupportPage` copy accurately reflects the read-only public surface and Admin V2 control center (`npm run pages:sync` to sync `pages.manifest.gen.ts`).
  4. **`DOC26-02`–`DOC26-08`:** Sync all 7 outdated documentation files (`docs/api/types.md`, `docs/guides/{configuration,README,index,advanced-usage}.md`, `docs/architecture/{overview,internal-systems,execution-flow}.md`, `docs/help/troubleshooting.md`, `manage/docs/{01-PAGES-ARCHITECTURE,05-AI-AGENT-WORKFLOW-AND-CHECKLIST}.md`) against live source code with zero stale `WorkspacePage` or public-write route references.
- **Verification Gate:**
  - Live `grep` confirms `0` stale `WorkspacePage` / `workspace-control` / `showWorkspaceShortcut` / public `PATCH /api/config` references across `src/`, `admin/src/`, `docs/`, and `manage/docs/`.
  - Run full verification gate (`pages:sync`, `lint`, `test`, `build`, `build:admin`, `cf:build`, `npm audit`, `npm --prefix admin audit --omit=dev`).
