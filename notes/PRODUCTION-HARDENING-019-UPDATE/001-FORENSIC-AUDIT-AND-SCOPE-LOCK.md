# 001 — Forensic Audit Lock & Per-Phase Scope Lock (`PRODUCTION-HARDENING-019-UPDATE`)

- **Locked Baseline:** [`notes/BASELINE/23_PRE_PROD_HARDENING_BASELINE_FREEZE.md`](../BASELINE/23_PRE_PROD_HARDENING_BASELINE_FREEZE.md)
- **Source Forensic Report:** [`notes/019-FULL-PROJECT-PRODUCTION-FORENSIC-AUDIT-REPORT.md`](../019-FULL-PROJECT-PRODUCTION-FORENSIC-AUDIT-REPORT.md)
- **Verification Basis:** 100% live source-code audit (`0` assumptions, `0` unverified claims).

---

## 1. Master Bug & Production Gap Registry (`PROD-01`–`PROD-14` + `DEMO-06`)

| ID | Severity | Exact File(s) & Line(s) | Exact Verified Defect | Assigned Phase |
| :--- | :---: | :--- | :--- | :---: |
| **`PROD-01`** | **High** | `src/App.tsx` L112–162, L218–253, L331–357 | URL sync `useEffect` writes `GLOBAL_APP_CONFIG` defaults into `window.location.search` before `hydrateFromApi()` resolves, making `!urlOverrides.*` false and silently discarding persisted DB `routing` config on clean `/` loads; `defaultChatId` hydration is also omitted. | **Phase 03** |
| **`PROD-02`** | **High** | `src/core/apiEngine.ts` L833–912 | `PATCH /api/workspace/tasks/:id` mutates `task.title`/`status`/`priority`/`details` in-place sequentially before validating remaining fields and never restores `prevSnapshot` on `400` validation failure; unknown keys are also silently accepted and persisted. | **Phase 01** |
| **`PROD-03`** | **High** | `src/core/db/sqlStateStore.ts` L315–345, L532–536, L762–770; `src/core/apiEngine.ts` L383–385 | When all tasks are deleted (`workspace_tasks` has `0` rows), `load()` skips setting `snapshot.tasks` (`undefined`), causing seeded `INITIAL_WORKSPACE_TASKS` to resurrect on restart / cold Worker / `FORCE_SYNC_ON_READ=true`. | **Phase 01** |
| **`PROD-04`** | **Medium** | `src/core/apiEngine.ts` L245–254; `server.ts` L104–106 | `extractClientIpKey()` unconditionally trusts client-spoofable `cf-connecting-ip` and leftmost `x-forwarded-for`; `server.ts` preserves client-supplied headers instead of authoritative `req.ip`, allowing trivial `429 RATE_LIMITED` bypass. | **Phase 02** |
| **`PROD-05`** | **Medium** | `src/core/apiEngine.ts` L977–988; `server.ts` L52–78; `functions/api/[[path]].ts` L135–137 | Non-constant-time `API_AUTH_TOKEN` comparison (`!==`), trailing `...options` spread in `server.ts` overwrites env-derived defaults when keys are `undefined`, and custom `options.persistence` in `functions/api/[[path]].ts` bypasses runtime `context.env` security flags. | **Phase 02** |
| **`PROD-06`** | **Medium** | `functions/api/edgeDbAdapter.ts` L155–156, L212–232; `src/core/db/nodeDbAdapter.ts` L153, L184, L226, L275–276, L317–335; `src/core/db/sqlStateStore.ts` L414–536, L601–770 | Concurrent read requests bypass `withMutationLock` and can interleave with shared singleton `txClient`/`inTransaction` state on Neon/`pg` connectors; `sqlStateStore.ts` builds string-interpolated `NOT IN (...)` clauses instead of bound `?` placeholders. | **Phase 01** |
| **`PROD-07`** | **Medium** | `src/App.tsx` L197–264, L427–443, L583–625, L719–782; `src/pages/entry/WorkspacePage/Page.tsx` L269–279, L580–608, L1006–1014; `src/pages/trg/windowsLight/Page.tsx` L87–94 | Initial hydration failures are silently swallowed; `errorBanner` is invisible on `WorkspacePage` and `TrgPageRenderer`; task create/edit and `WindowsLightPage` decisions don't await API result; `Apply Token` never re-hydrates; `handleSelectChat` lacks failure rollback; `handleApplyProfiles` mislabels `401`/`429` as `"Server unavailable"`. | **Phase 03** |
| **`PROD-08`** | **Medium** | `src/App.Config.ts` L494–698 | `validateAppConfigPatch()` rejects unknown top-level and `pages` keys, but silently drops unknown nested keys inside `site`, `routing`, `popup`, and `profiles` while returning `200 OK`. | **Phase 01** |
| **`PROD-09`** | **Medium** | `server.ts` L183–195, L216–222 | `SIGINT`/`SIGTERM` calls `httpServer.close()` without `closeIdleConnections?.()`, forced timeout, `vite.close()`, or clean exit (keep-alive hang); SPA `app.get('*', ...)` serves `200 text/html` for missing `/assets/*` files instead of `404`. | **Phase 02** |
| **`PROD-10`** | **Medium** | `public/_headers` L1–13; `manage/zip.js` L31–91 | `public/_headers` omits `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`, and `/src/pages/*` static asset cache headers; `manage/zip.js` lacks offset/size bounds checks, decompressed size cap (ZIP-bomb protection), and CRC-32 verification on extracted entries. | **Phase 02** |
| **`PROD-11`** | **Low** | `docs/api/http-and-edge-api.md` L3, L36–37; `docs/reference/configuration.md` L22, L30, L42, L44–53, L59–64; `README.md` L39 | 10+ verified documentation mismatches (route count `11` vs `15`, `DELETE` response `{ deletedId, tasks }`, `apiTimeoutMs` max `60000`, `9` missing env vars, `&chat=` URL sync, `InstagramEntryPage` auto-popup, dynamic manifests, `.nvmrc` `22`). | **Phase 04** |
| **`PROD-12`** | **Low** | `src/components/entryPages/ChatsPage/page.config.tsx` L75–76; `src/pages/entry/ChatsPage/page.manifest.json` L36 | Default timed entry popup on `ChatsPage` displays raw Latin `"Lorem ipsum dolor sit amet..."` copy after `2.5s` (while `WindowsLightPage` remains an explicit `DEMO-04` mockup). | **Phase 04** |
| **`PROD-13`** | **Low** | `package.json` L24, L33 | `@types/pg` is listed in runtime `dependencies` instead of `devDependencies`; `npm test` omits `scripts/manageApp.test.ts` (`7` `/manage/` sandbox tests). | **Phase 04** |
| **`PROD-14`** | **Low** | `src/core/apiClient.ts` L58–66; `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx` L38–40, L73–86 | `apiClient.ts` sends `Content-Type: application/json` on bodyless `GET`/`DELETE` requests; `ChatInfoPanel.tsx` fails to linkify sentences containing embedded `http(s)://` URLs. | **Phase 03** |
| **`DEMO-06`** | **Info** | `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx` L52–66; `README.md` L25–33 | `ChatInfoPanel` -> `Customize chat` accordion is a static label + Workspace shortcut (not a real theme customizer) and is undocumented in `README.md`. | **Phase 04** |

---

## 2. Strict Per-Phase Scope Locks

### Phase 01 Scope Lock — Backend Data Integrity & Multi-DB Correctness (`PROD-02`, `PROD-03`, `PROD-06`, `PROD-08`)
- **ALLOWED Source Files:**
  - `src/core/apiEngine.ts` (ONLY `PATCH /api/workspace/tasks/:id` atomic validation + read/health serialization with `withMutationLock` / `ensureHydrated` lock coordination)
  - `src/core/db/sqlStateStore.ts` (ONLY empty `workspace_tasks` hydration marker/detection + parameterized `NOT IN (?, ...)` placeholders)
  - `src/core/db/nodeDbAdapter.ts` (ONLY transaction isolation guard so non-tx reads don't accidentally run on `txClient` / `pendingTxQueries`)
  - `functions/api/edgeDbAdapter.ts` (ONLY Neon HTTP transaction isolation guard)
  - `src/App.Config.ts` (ONLY strict unknown-key rejection inside `site`, `routing`, `popup`, `profiles` in `validateAppConfigPatch`)
  - Matching tests: `src/core/apiEngine.test.ts`, `src/core/db/sqlStateStore.test.ts`, `src/App.Config.test.ts`, `functions/api/cloudflareApi.test.ts`
- **STRICTLY FORBIDDEN in Phase 01:** Zero edits to React UI components, `src/App.tsx`, `server.ts`, `manage/`, `public/`, `package.json`, or visual styles.

### Phase 02 Scope Lock — Security, Rate-Limiting, Server Lifecycle & Edge/ZIP Hardening (`PROD-04`, `PROD-05`, `PROD-09`, `PROD-10`)
- **ALLOWED Source Files:**
  - `src/core/apiEngine.ts` (ONLY constant-time token comparison `timingSafeStringEqual()` + trusted client IP extraction policy `trustProxyHeaders` / authoritative header handling)
  - `server.ts` (ONLY env-preserving option merge without `undefined` shadowing, authoritative `req.ip` forwarding / stripping spoofed proxy headers unless trusted, `/assets/*` 404 guard before SPA fallback, and clean graceful shutdown with `closeIdleConnections()` + timeout + `vite.close()`)
  - `functions/api/[[path]].ts` (ONLY merging runtime `context.env` security config even when custom `options.persistence` is supplied)
  - `public/_headers` (ONLY adding `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`, and `/src/pages/*` static asset cache rule)
  - `manage/zip.js` (ONLY `readZip()`/`inflateRaw()` bounds checks, max decompressed byte cap, and CRC-32 verification)
  - Matching tests: `server.test.ts`, `src/core/apiEngine.test.ts`, `functions/api/cloudflareApi.test.ts`, `scripts/manageApp.test.ts`
- **STRICTLY FORBIDDEN in Phase 02:** Zero edits to React UI pages/components, `src/App.tsx`, `src/core/db/`, `src/App.Config.ts`, or `package.json`.

### Phase 03 Scope Lock — Frontend Config Hydration, Error Visibility & UX Reliability (`PROD-01`, `PROD-07`, `PROD-14`)
- **ALLOWED Source Files:**
  - `src/App.tsx` (ONLY capture initial boot URL overrides once before `replaceState` sync, defer URL overwrite until hydration completes, hydrate `defaultChatId`, surface hydration errors, pass `errorBanner` + `onDismissError` to `WorkspacePage` & `TrgPageRenderer`, expose `onRefreshAfterAuth` callback on `Apply Token`, rollback `handleSelectChat` read status on error, preserve exact `401`/`429` error notice in `handleApplyProfiles`, and return `Promise<boolean>` from `onWindowsLightDecision`)
  - `src/pages/entry/WorkspacePage/Page.tsx` (ONLY render dismissible `errorBanner`, `await` `onAddTask`/`onUpdateTask` before clearing/closing inputs, trigger `onAuthTokenApplied?.()` on `Apply Token` / `Clear`, and render a clean empty-tasks message when `visibleTasks.length === 0`)
  - `src/trgCore/TrgPageRenderer.tsx` & `src/pages/trg/windowsLight/Page.tsx` (ONLY pass `errorBanner`/`onDismissError` and `await` `onDecision` before displaying confirmation feedback)
  - `src/core/apiClient.ts` (ONLY attach `Content-Type: application/json` when a request body is present)
  - `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx` (ONLY extract embedded `http://`/`https://` URLs cleanly from message text in `Media, files and links`)
  - Matching tests: `src/core/apiClient.test.ts` (or unit tests for URL extraction & boot hydration logic)
- **STRICTLY FORBIDDEN in Phase 03:** Zero visual redesign, zero Settings modal, zero edits to backend `server.ts`, `functions/`, `src/core/db/`, `manage/`, or `package.json`.

### Phase 04 Scope Lock — Default Copy, Package Hygiene & Docs Parity (`PROD-11`, `PROD-12`, `PROD-13`, `DEMO-06`)
- **ALLOWED Source Files:**
  - `src/components/entryPages/ChatsPage/page.config.tsx` & `src/pages/entry/ChatsPage/page.manifest.json` (ONLY replace default `"Lorem ipsum..."` timed popup text with clear English copy — keeping `WindowsLightPage` `DEMO-04` mockup intact unless user requests changing it — and sync `src/generated/pages.manifest.gen.ts` via `npm run pages:sync`)
  - `package.json` (ONLY move `@types/pg` to `devDependencies` and add `'scripts/manageApp.test.ts'` to `"test"` script)
  - `docs/api/http-and-edge-api.md`, `docs/reference/configuration.md`, `README.md`, and `project/` synced references (ONLY fix all 12 verified documentation parity items + document `DEMO-06`)
  - Matching tests: `src/components/pageConfig.test.ts` (update only if asserting the replaced `ChatsPage` popup copy)
- **STRICTLY FORBIDDEN in Phase 04:** Zero runtime logic changes to `src/App.tsx`, `src/core/apiEngine.ts`, `src/core/db/`, `server.ts`, `functions/`, or `manage/`.

---

## 3. Global Non-Negotiable Out-of-Scope Boundaries (All 4 Phases)
1. **No Settings Modal** — all controls remain inline in `WorkspacePage.tsx`.
2. **No Visual / CSS Theme Redesign** — preserve exact existing layouts, colors, spacing, and typography.
3. **No Fake Implementation of `DEMO-01`–`DEMO-06`** — simulated calls/media/tabs/mockups remain transparently labeled.
4. **Strict `/manage/` Isolation** — `src/`, `server.ts`, and `functions/` MUST NEVER import from `manage/`.
5. **100% Backwards-Compatible API** — no breaking route renames or breaking JSON field removals.
