# `002` — A–Z Phased Implementation Roadmap (`PRODUCTION-HARDENING-029-UPDATE`)

- **Locked Baseline:** [`Baseline 42`](../BASELINE/42_PRE_PRODUCTION_HARDENING_029_BASELINE_FREEZE.md) (`114/114` tests PASS, `0` TS errors)
- **Total Phases:** `4` (`Phase 01` → `Phase 04`)
- **Total Covered Items:** `14` Bugs (`BUG-01`–`BUG-14`) + `8` Doc/Metadata Mismatches (`DOC-01`–`DOC-08`) = `22` actionable deliverables, while preserving all `6` intentional read-only/demo surfaces (`DEMO-01`–`DEMO-06`).

---

## Dependency Graph

```text
Baseline 42 (Frozen, 114/114 tests PASS)
   │
   ▼
Phase 01: Core Config, Profile Hydration & Public/Popup Routing Integrity
   │      [BUG-01, BUG-03, BUG-04, BUG-11, BUG-14]
   ▼
Phase 02: Admin V2 Form Stability, LiveData Concurrency & UI Hardening
   │      [BUG-02, BUG-07, BUG-08, BUG-10(Admin), BUG-13(selectedChatId)]
   ▼
Phase 03: Backend Security, Edge Adapters, DB Query/Cache Optimization & Infra
   │      [BUG-05, BUG-09, BUG-10(CF/Express), BUG-13(ETag/BootErrors)]
   ▼
Phase 04: Modular Page Decoupling, /manage/ Parity & Docs/Metadata Sync
   │      [BUG-06, BUG-12, DOC-01..DOC-08]
   ▼
Baseline 43 Freeze (Post-Production-Hardening-029 Verified Release)
```

---

## Phase 01 — Core Config, Profile Hydration & Public/Popup Routing Integrity
- **Locked Findings:** `BUG-01` (High), `BUG-03` (High), `BUG-04` (High), `BUG-11` (Medium), `BUG-14` (Low)
- **Why First:** Fixes core config merge, profile mode initialization, URL pinning, and public view routing contracts before touching Admin V2 forms or database caching.
- **Step-by-Step Deliverables:**
  1. **`BUG-01` (`src/App.Config.ts`, `src/core/apiEngine.ts`):** Give `resolveGlobalAppConfig()` exact key-replacement semantics for `override.routing.triggerTargetMap` when `PATCH /api/admin/config` sends a valid `triggerTargetMap` object (plus sentinel `{}` / explicit object replacement), so deleting triggers permanently removes them in memory & DB.
  2. **`BUG-03` (`src/App.tsx`):** Stop unconditionally stamping `?view=&entry=&trg=&chat=` onto default loads via `window.history.replaceState` when the user did not supply URL params; only sync URL parameters when explicitly initiated by user navigation/popstate (or preserve clean `/` URL so Admin server route/entry/trg changes propagate seamlessly on visitor reload).
  3. **`BUG-04` (`src/core/apiEngine.ts`, `src/App.tsx`):** Connect `appConfig.profiles` (`defaultMode`, `defaultScope`) to initial backend boot state (when DB snapshot has no saved profile state) and update `randomizeOnReload` in `App.tsx` to support `'auto'` (remote/cached or helper-backed fetch with `builtin-fallback` honoring `apiTimeoutMs`) rather than only `builtin-local`, plus cleanly evaluate `randomizeOnReload` whenever configured.
  4. **`BUG-11` & `BUG-14` (`ChatListItem.tsx`, `App.tsx`, `InstagramEntryPage/Page.tsx`, `entryPopup.tsx`, `WindowsLightPage`):**
     - `ChatListItem.tsx:25`: Change `isOnline={chat.isUnread}` -> `isOnline={chat.isActive}`.
     - `App.tsx:553-560`: Route `onAcceptTimedEntryPopup` through `resolveTargetByTrigger('manual', appConfig.routing)` instead of ignoring `triggerTargetMap`.
     - `InstagramEntryPage/Page.tsx:308-310`: Match `activeChat.isActive ? pageConfig.thread.activeSubtitle : pageConfig.thread.inactiveSubtitle`.
     - `SupportPage` <-> `WindowsLightPage`: Provide a clean return-to-support/target switcher or target navigation continuity without disrupting `WindowsLightPage` mockup geometry.
     - `entryPopup.tsx:50`: Derive neutral/target-aware description text based on target metadata instead of always hardcoding `"Review help topics..."`.
     - `App.tsx:156-229`: Re-validate `?chat=<id>` query parameter against `hydratedChats` after `/api/chats` returns so dynamic DB chat IDs resolve cleanly.
- **Verification Gate:** Unit tests in `src/App.Config.test.ts`, `src/runner/entryRouting.test.ts`, `src/core/workspaceStore.test.ts`, `server.test.ts` + full suite/lint/build.

---

## Phase 02 — Admin V2 Form Stability, LiveData Concurrency & UI Hardening
- **Locked Findings:** `BUG-02` (High), `BUG-07` (Medium), `BUG-08` (Medium), `BUG-10` (Admin items, Medium), `BUG-13` (Admin `selectedChatId`, Low)
- **Why Second:** Stabilizes every Admin V2 form control, draft lifecycle, concurrency lock, chunk split, and ErrorBoundary right after Phase 01 finalizes `triggerTargetMap` & profile semantics.
- **Step-by-Step Deliverables:**
  1. **`BUG-02` & `BUG-08` (`admin/src/components/ConfigSection.tsx`):**
     - Preserve stable row `id`s when syncing `mapRows` from `value` so `<Input>` never unmounts mid-keystroke.
     - Defer empty-key validation lockout when clicking `+ Add Mapping` until edit/commit, or validate cleanly without locking out focus.
     - On numeric inputs, signal empty/invalid numeric draft state up to `onJsonErrorChange` (instead of silently leaving stale digits in `draftConfig` while visually blank).
  2. **`BUG-07` (`admin/src/components/LiveDataSection.tsx`):**
     - Scope `taskDrafts` invalidation cleanly (remove only IDs no longer in `tasks` or on explicit `syncNonce` refresh, never clearing unrelated task drafts when another task's status changes).
     - Add per-row busy sets (`patchingChatIds`, `patchingTaskIds`) preventing overlapping PATCH races on `Unread`/`Blue Dot`/`Muted`/`Save`/`Status`.
     - Trigger visible `onError` / validation feedback on empty message/task/rename/task-save submissions.
  3. **`BUG-10` (Admin) & `BUG-13` (Admin `selectedChatId`):**
     - Add `admin/src/components/ErrorBoundary.tsx` wrapping `<App />` in `admin/src/main.tsx`.
     - Add Vite `manualChunks` (`vendor-react`, `vendor-icons`) in `admin/vite.config.ts` eliminating the `>500 kB` chunk warning.
     - Update placeholder names (`test-project-admin` / `Test-project`) across `admin/{package.json,wrangler.toml,index.html}` cleanly without breaking Cloudflare CLI scripts.
     - Initialize `selectedChatId` in `admin/src/App.tsx` from `snap.config.site.defaultChatId` on initial connect.
- **Verification Gate:** `scripts/adminApp.test.ts` + `npm run build:admin` (zero `>500 kB` warning) + Playwright browser verification of `/admin/` + full suite/lint/build.

---

## Phase 03 — Backend Security, Edge Adapters, DB Query/Cache Optimization & Infra
- **Locked Findings:** `BUG-05` (High), `BUG-09` (Medium), `BUG-10` (Cloudflare `_headers`/Express prod, Medium), `BUG-13` (`ETag`/boot error masking, Low)
- **Why Third:** Hardens Edge fail-closed auth, body streaming size caps, DB batch amplification, health probes, timeouts, and read caching without altering Admin/Public UI features.
- **Step-by-Step Deliverables:**
  1. **`BUG-05` (`functions/api/[[path]].ts`, `src/core/apiEngine.ts`, `wrangler.toml`):**
     - Make Cloudflare Pages Functions `/api/admin/*` fail closed by default (unless `ALLOW_UNAUTHENTICATED_ADMIN === 'true'` or explicitly opted in via `engineOptions.requireAdminAuth === false` in local tests), closing the memory-mode unauthenticated edge deploy gap.
     - Stream-limit request bodies in `readJsonBody` (via `request.body?.getReader()` byte counting when present, before string allocation) so chunked >`100 KB` requests abort immediately with `413 PAYLOAD_TOO_LARGE`.
  2. **`BUG-09` (`src/core/db/sqlStateStore.ts`, `nodeDbAdapter.ts`, `functions/api/{edgeDbAdapter,kvStateStore}.ts`, `src/core/apiEngine.ts`):**
     - Remove `persistence.ping()` from inside `withMutationLock()` on `/api/health` and `/api/admin/health` (add non-blocking lightweight timeout / direct ping so health checks stay responsive during slow writes).
     - Fix `createPgPoolConnector` `.all()`/`.get()` in `nodeDbAdapter.ts` to use the pinned `txClient` whenever inside an active transaction.
     - Replace full-table unconditional `DELETE FROM` on D1 batch saves (`page_configs`, `config_history`, `chats`, `chat_messages`, `workspace_tasks`) and non-D1 `config_history` with targeted `NOT IN` / differential pruning matching SQLite/Pg semantics, respecting D1's parameter ceiling cleanly.
     - Add `AbortController` timeouts (`10000ms` default / configurable) on Neon HTTP `fetch` calls in both `nodeDbAdapter.ts` and `edgeDbAdapter.ts`.
     - Add monotonic revision/metadata version check or documented CAS wrapper on `kvStateStore.ts` saves.
  3. **`BUG-10` (Infra) & `BUG-13` (API/SPA):**
     - Emit `ETag` (`"chats-<hash>"` / `"msg-<chatId>-<hash>"`) and `304 Not Modified` on `GET /api/chats` and `GET /api/chats/:id/messages`.
     - Combine non-ok errors (`configRes` + `chatsRes`) cleanly in `src/App.tsx` `firstHydrationError`.
     - Document / wire optional `ENABLE_ADMIN_STATIC=true` in `server.ts` production mode & configure compiled JS `"start"` script / clean Cloudflare `_headers` guidance.
- **Verification Gate:** `functions/api/cloudflareApi.test.ts`, `src/core/db/sqlStateStore.test.ts`, `server.test.ts` + `npm run cf:build` + full test/lint/build.

---

## Phase 04 — Modular Page Decoupling, `/manage/` Parity & Docs/Metadata Sync
- **Locked Findings:** `BUG-06` (High), `BUG-12` (Medium), `DOC-01`..`DOC-08`
- **Why Last:** Decouples remaining static page package imports, aligns `/manage/` tooling, and synchronizes 100% of repository documentation/metadata once all code behavior is finalized.
- **Step-by-Step Deliverables:**
  1. **`BUG-06` (`src/App.Config.ts`, `src/runner/entryRouting.tsx`, `src/trgCore/TrgPageRenderer.tsx`, `src/App.tsx`, `src/components/shared/`):**
     - Move generic layout shell (`MainLayout` or wrapper) out of `ChatsPage`-specific coupling so `App.tsx` degrades gracefully if `ChatsPage` is absent or swapped.
     - Drive page resolution, default ID fallbacks, and validation strictly from `PAGE_MANIFESTS` + `INSTALLED_ENTRY_MANIFESTS` + `INSTALLED_TRG_MANIFESTS` without crashing if a built-in page folder is removed via `/manage/`.
  2. **`BUG-12` (`manage/app.js`, `manage/index.html`):**
     - Support editing page `meta` fields (`title`, `label`, `category`, `providerName`, `description`) in `/manage/` modal, update `configTableBody` to show `sync-pages.ts` generated files accurately (without falsely claiming `schema.ts`/`App.Config.ts` are modified by browser `/manage/`), and surface rich live-runtime telemetry in `loadLiveDevRuntimeStatus()`.
  3. **`DOC-01`..`DOC-08`:**
     - Sync `docs/reference/compatibility.md`, `docs/api/modules.md`, `docs/getting-started/quickstart.md`, `docs/development/testing.md`, `docs/coverage-and-qa-report.md`, `docs/guides/configuration.md`, `project/architecture/{server-and-api,state-and-routing}.md`, `project/modules/data-and-testing.md`, `manage/docs/{02,03}-*.md`, `manage/{AGENTS.md,agent-index.json}`, `admin/CLOUDFLARE-DEPLOY.md`, and `metadata.json` (`majorCapabilities`) 1:1 with verified live source code and exact post-fix test counts.
- **Verification Gate:** Full verification suite (`npm run pages:sync && npm test && npm run lint && npm run build && npm run build:admin && npm run cf:build && node --check manage/app.js manage/zip.js`) + freeze **`Baseline 43`**.
