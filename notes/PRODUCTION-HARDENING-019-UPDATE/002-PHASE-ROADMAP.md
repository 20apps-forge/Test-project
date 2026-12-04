# 002 — A–Z 4-Phase Production Hardening Roadmap (`PRODUCTION-HARDENING-019-UPDATE`)

- **Locked Baseline:** Baseline 23 (`notes/BASELINE/23_PRE_PROD_HARDENING_BASELINE_FREEZE.md`)
- **Total Phases:** `4` sequential, independently verifiable, Scope-Locked phases
- **Coverage:** 100% of verified findings (`PROD-01`–`PROD-14` + `DEMO-06`)

---

## Phase Dependency Flow

```
Baseline 23 (Frozen)
   │
   ▼
Phase 01: Backend Data Integrity & Multi-DB Correctness
   │      (PROD-02, PROD-03, PROD-06, PROD-08)
   ▼
Phase 02: Security, Rate-Limiting, Server Lifecycle & Edge/ZIP Hardening
   │      (PROD-04, PROD-05, PROD-09, PROD-10)
   ▼
Phase 03: Frontend Config Hydration, Error Visibility & UX Reliability
   │      (PROD-01, PROD-07, PROD-14)
   ▼
Phase 04: Default Copy, Package/Test Hygiene & Docs Parity
   │      (PROD-11, PROD-12, PROD-13, DEMO-06)
   ▼
Baseline 24 Freeze (100% Production-Hardened Release Candidate)
```

---

## Phase 01 — Backend Data Integrity & Multi-DB Correctness
- **Targets:** `PROD-02` (High), `PROD-03` (High), `PROD-06` (Medium), `PROD-08` (Medium)
- **Exact Files Modified:**
  - `src/core/apiEngine.ts`
  - `src/core/db/sqlStateStore.ts`
  - `src/core/db/nodeDbAdapter.ts`
  - `functions/api/edgeDbAdapter.ts`
  - `src/App.Config.ts`
  - Unit/integration tests: `src/core/apiEngine.test.ts`, `src/core/db/sqlStateStore.test.ts`, `src/App.Config.test.ts`, `functions/api/cloudflareApi.test.ts`
- **Concrete Deliverables:**
  1. Validate **all** fields (`title`, `status`, `priority`, `details`) AND reject unknown patch keys (`INVALID_TASK_PATCH`) in `PATCH /api/workspace/tasks/:id` **before** mutating `task` — eliminating partial in-memory corruption on `400` responses (`PROD-02`).
  2. Persist an explicit `"tasks_hydrated"` / empty-list state signal in `sqlStateStore.ts` (using existing `app_config` metadata or row-state detection when any DB table has been initialized via `save()`) so deleting all tasks (`tasks = []`) persists cleanly across restarts and `FORCE_SYNC_ON_READ=true` without resurrecting `INITIAL_WORKSPACE_TASKS` (`PROD-03`).
  3. Serialize `read`/`health` persistence access with `withMutationLock` when DB persistence is active (or isolate `txClient` / `pendingTxQueries` cleanly on `nodeDbAdapter.ts` & `edgeDbAdapter.ts`), and convert all `NOT IN (...)` deletes in `sqlStateStore.ts` to parameterized `?, ?, ...` bound queries (`PROD-06`).
  4. Enforce strict unknown-key rejection inside `site`, `routing`, `popup`, and `profiles` in `validateAppConfigPatch()` (`src/App.Config.ts`) matching top-level and `pages` strictness (`PROD-08`).
- **Benefits:** Guarantees atomic writes, eliminates ghost-task resurrection, prevents concurrent PostgreSQL/Neon transaction interleaving, enforces 100% parameterized SQL, and catches config typos immediately.
- **Out-of-Scope Impact:** **Zero** UI, visual, routing, server, or `/manage/` changes.
- **Verification Gate:** `npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build` + new regression tests for `PROD-02`, `PROD-03`, `PROD-06`, `PROD-08`.

---

## Phase 02 — Security, Rate-Limiting, Server Lifecycle & Edge/ZIP Hardening
- **Targets:** `PROD-04` (Medium), `PROD-05` (Medium), `PROD-09` (Medium), `PROD-10` (Medium)
- **Exact Files Modified:**
  - `src/core/apiEngine.ts`
  - `server.ts`
  - `functions/api/[[path]].ts`
  - `public/_headers`
  - `manage/zip.js`
  - Tests: `server.test.ts`, `src/core/apiEngine.test.ts`, `functions/api/cloudflareApi.test.ts`, `scripts/manageApp.test.ts`
- **Concrete Deliverables:**
  1. Add `timingSafeStringEqual()` in `src/core/apiEngine.ts` (pure Web Standard constant-time byte XOR comparison, zero `node:crypto` dependency so Cloudflare Workers remain 100% pure) (`PROD-05`).
  2. Fix `extractClientIpKey()` + `server.ts` IP forwarding: introduce explicit `trustProxyHeaders` option (true on Cloudflare Edge, false by default on Express unless configured), strip/override spoofed `cf-connecting-ip` / `x-forwarded-for` on Express with `req.ip` so attackers cannot spoof IP headers to bypass `429 RATE_LIMITED` (`PROD-04`).
  3. Fix `server.ts` option merge so undefined keys in `options` never overwrite env-derived defaults (`API_AUTH_TOKEN`, `CORS_ALLOWED_ORIGIN`, etc.), and fix `functions/api/[[path]].ts` so custom `options.persistence` still honors `context.env` security flags (`PROD-05`).
  4. Harden `server.ts` production static serving (return `404` for missing `/assets/*` files instead of `200 index.html`) and graceful `SIGINT`/`SIGTERM` shutdown (`httpServer.closeIdleConnections?.()`, forced fallback timeout `.unref()`, dev `vite.close()`, clean DB disposal) (`PROD-09`).
  5. Sync `public/_headers` (`X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`, `/src/pages/*` cache header) and harden `manage/zip.js` (`readZip`/`inflateRaw` bounds validation, `50 MB` decompressed cap, and CRC-32 verification on extracted entries) (`PROD-10`).
- **Benefits:** Closes rate-limit bypass, timing side-channel, auth shadowing, production shutdown hangs, stale-chunk HTML MIME errors, Cloudflare header drift, and browser ZIP-bomb risk.
- **Out-of-Scope Impact:** **Zero** UI or visual changes; all existing API endpoints remain 100% compatible.
- **Verification Gate:** Full verification gate + new security/shutdown/ZIP tests in `server.test.ts`, `apiEngine.test.ts`, `cloudflareApi.test.ts`, and `scripts/manageApp.test.ts`.

---

## Phase 03 — Frontend Config Hydration, Error Visibility & UX Reliability
- **Targets:** `PROD-01` (High), `PROD-07` (Medium), `PROD-14` (Low)
- **Exact Files Modified:**
  - `src/App.tsx`
  - `src/pages/entry/WorkspacePage/Page.tsx`
  - `src/trgCore/TrgPageRenderer.tsx`
  - `src/pages/trg/windowsLight/Page.tsx`
  - `src/core/apiClient.ts`
  - `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx`
  - Tests: `src/core/apiClient.test.ts` + targeted pure helper unit tests
- **Concrete Deliverables:**
  1. Capture initial URL overrides once at boot (`initialUrlOverridesRef`) and gate `window.history.replaceState` behind `hasHydratedConfig` so persisted `routing.activeEntryPageId`, `routing.activeTrgPageId`, `routing.defaultView`, and `site.defaultChatId` from `GET /api/config` always apply on clean `/` reloads (`PROD-01`).
  2. Surface initial hydration errors (`401`/`503`/offline) via `errorBanner`; pass `errorBanner` + `onDismissError` to `WorkspacePage` and `TrgPageRenderer`; `await` `onAddTask` / `onUpdateTask` / `onWindowsLightDecision` before clearing forms or showing success feedback; trigger live re-hydration after clicking `Apply Token` / `Clear` in `WorkspacePage`; rollback `handleSelectChat` unread state on failure; and show accurate `401`/`429` notices in `handleApplyProfiles` (`PROD-07`).
  3. Only send `Content-Type: application/json` in `apiClient.ts` when a body is sent, and extract embedded `http(s)://` URLs cleanly in `ChatInfoPanel.tsx` (`PROD-14`).
- **Benefits:** Persisted server config finally works on clean reload, zero silent failures across all 3 views (`Chats`, `Workspace`, `Target`), smooth protected-server authentication without manual page refresh, and cleaner HTTP/link handling.
- **Out-of-Scope Impact:** **Minimal, strictly scoped UI additions** — only a compact inline `errorBanner` bar inside `WorkspacePage` / `WindowsLightPage` (matching `ChatArea` & `InstagramEntryPage` style) and a subtle empty-tasks message when `0` tasks match. Zero layout/theme redesign.
- **Verification Gate:** Full verification gate + live browser verification on `http://localhost:3000` confirming clean `/` hydration, Workspace error banner, and Apply Token re-hydration.

---

## Phase 04 — Default Copy, Package/Test Hygiene & Docs Parity
- **Targets:** `PROD-11` (Low), `PROD-12` (Low), `PROD-13` (Low), `DEMO-06` (Info)
- **Exact Files Modified:**
  - `src/components/entryPages/ChatsPage/page.config.tsx`
  - `src/pages/entry/ChatsPage/page.manifest.json`
  - `src/generated/pages.manifest.gen.ts` (via `npm run pages:sync`)
  - `package.json`
  - `docs/api/http-and-edge-api.md`
  - `docs/reference/configuration.md`
  - `README.md`
  - `project/` synced references & changelog
- **Concrete Deliverables:**
  1. Replace raw `"Lorem ipsum..."` default copy in `ChatsPage`'s timed entry popup (`page.config.tsx` + `page.manifest.json`) with clean, neutral English welcome/support prompt copy (keeping `WindowsLightPage` as the explicit `DEMO-04` mockup) and regenerate `pages.manifest.gen.ts` (`PROD-12`).
  2. Move `@types/pg` from `dependencies` to `devDependencies` and add `'scripts/manageApp.test.ts'` to `npm test` in `package.json` (`PROD-13`).
  3. Fix all verified doc parity gaps in `docs/api/http-and-edge-api.md`, `docs/reference/configuration.md`, and `README.md`, including documenting `DEMO-06` (`PROD-11`, `DEMO-06`).
- **Benefits:** First-time visitors no longer see Latin placeholder text after 2.5s, `npm test` runs all 80+ tests automatically, clean runtime dependency tree, and 100% docs-to-code truth.
- **Out-of-Scope Impact:** **Zero** backend, DB, routing, or structural UI changes.
- **Verification Gate:** Full verification gate + automated markdown link audit across all `.md` files -> Ready for **Baseline 24 Freeze**.
