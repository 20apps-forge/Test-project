# `001` — Forensic Audit Catalog & Per-Phase Scope Lock (`PRODUCTION-HARDENING-020-UPDATE`)

- **Baseline Anchor:** `Baseline 25` (`notes/BASELINE/25_PRE_AUDIT_020_HARDENING_BASELINE_FREEZE.md`)
- **Authoritative Audit Report:** `notes/020-POST-BASELINE-24-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md`
- **Total Verified Findings Locked:** **`17` (`AUDIT20-01`–`AUDIT20-17`)** — `6` High, `7` Medium, `4` Low (`0` production dependency CVEs)
- **Demo-Only Controls Preserved Honestly:** `6` (`DEMO-01`–`DEMO-06`, untouched in behavior and accurately labeled)

---

## 1. Master Verified Bug & Gap Catalog (Matched 1:1 to Baseline 25)

| ID | Severity | Area | Exact Live Source File(s) & Line(s) | Exact Verified Problem | Phase |
| :--- | :---: | :--- | :--- | :--- | :---: |
| **`AUDIT20-01`** | **HIGH** | Security / Rate Limit | `src/core/apiEngine.ts` L1039–1059 | Auth check returns `401` before `isRateLimited(request)` runs; unauthenticated token brute-force never triggers `429 RATE_LIMITED`. | **Phase 01** |
| **`AUDIT20-02`** | **HIGH** | DB Data Integrity | `src/core/apiEngine.ts` L384–430, L471 | `syncFromPersistence(true)` catches and silently swallows `persistence.load()` failures before mutating writes, risking overwriting live DB rows with stale seeded defaults. | **Phase 01** |
| **`AUDIT20-03`** | **HIGH** | Cloudflare D1 / Scalability | `src/core/db/sqlStateStore.ts` L608–613, L666–671, L714–721, L728–735, L772–779; `src/core/apiEngine.ts` L668–704, L800–815 | `writeSnapshotWithD1Batch()` binds `1 + N` parameters in `NOT IN (?, ...)`, exceeding Cloudflare D1's hard 100-parameter limit at 100 messages/chat or 101 tasks (`503 STORAGE_WRITE_FAILED`); messages/tasks also grow unboundedly. | **Phase 01** |
| **`AUDIT20-04`** | **HIGH** | Node Production Runtime | `package.json` L14, L30–54 | `npm start` executes `NODE_ENV=production tsx server.ts`, while `tsx` is in `devDependencies`, breaking `npm ci --omit=dev` deployments. | **Phase 01** |
| **`AUDIT20-05`** | **HIGH** | Security / CORS | `src/core/apiEngine.ts` L109–115, L297; `server.ts` L83; `functions/api/[[path]].ts` L117–121 | Emits `Access-Control-Allow-Origin: *` alongside `Authorization, X-Api-Key` by default even when `API_AUTH_TOKEN` is configured and `CORS_ALLOWED_ORIGIN` is unset. | **Phase 01** |
| **`AUDIT20-06`** | **HIGH** | Mobile UX / Boot Hydration | `src/App.tsx` L247–255; `src/core/workspaceStore.ts` L197–210 | Boot hydration dispatches `SELECT_CHAT` which unconditionally sets `mobileShowThread: true`, forcing mobile visitors straight into Chat #4 instead of the inbox list. | **Phase 02** |
| **`AUDIT20-07`** | **MEDIUM** | Input Validation | `src/core/apiEngine.ts` L216–230 | Non-empty request bodies with missing `Content-Type` header (`null`) bypass `415 UNSUPPORTED_MEDIA_TYPE`. | **Phase 01** |
| **`AUDIT20-08`** | **MEDIUM** | Referential Integrity | `src/core/apiEngine.ts` L787–798 | `POST /api/workspace/tasks` accepts non-existent `linkedChatId` (e.g. `999999`) without verifying `chats.some(c => c.id === parsed)`. | **Phase 01** |
| **`AUDIT20-09`** | **MEDIUM** | Keyboard / Modal UX | `src/App.tsx` L349–357; `src/components/entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}/entryPopup.tsx`; `src/components/trgpages/{SupportPage,windowsLight}/trgPopup.tsx` | Pressing `Escape` inside page-local popups fires both the popup listener and global `HANDLE_ESCAPE`, kicking users out of Support/Workspace/DemoDesk back to Chats (or clearing `searchQuery`). | **Phase 02** |
| **`AUDIT20-10`** | **MEDIUM** | Frontend Concurrency | `src/App.tsx` L458–501; `src/pages/trg/SupportPage/Page.tsx` L69–99 | `handleSelectChat` lacks request sequence guard (stale `MERGE_CHAT_THREAD` can overwrite newly sent messages); `handleSendMessage` and `SupportPage.handleSubmit` lack double-submit in-flight guards. | **Phase 02** |
| **`AUDIT20-11`** | **MEDIUM** | Frontend Validation & Error UX | `src/pages/trg/SupportPage/Page.tsx` L71–94, L204–222; `src/App.tsx` L515–545 | `SupportPage` lacks subject/details `maxLength` guards (prefixed subject can exceed backend 200-char limit) and hardcodes misleading connectivity error even on `400`/`401`/`429`. | **Phase 02** |
| **`AUDIT20-12`** | **MEDIUM** | Modularity / `/manage/` Uninstall | `src/trgCore/trgRouting.ts` L33–167; `manage/app.js` L578–589 | `TRG_PAGE_REGISTRY` hardcodes all 4 built-in routes without filtering by `INSTALLED_TRG_MANIFESTS`; `/manage/` allows deleting core `workspace-control` even though `App.tsx` statically imports `WorkspacePage`. | **Phase 03** |
| **`AUDIT20-13`** | **MEDIUM** | Accessibility (`aria-label`) | `src/components/entryPages/ChatsPage/layout/TopNav.tsx` L128–132; `src/components/entryPages/ChatsPage/page.config.tsx` L83; `src/pages/entry/ChatsPage/page.manifest.json` L43 | Bell icon announces `"Notifications, 13 unread"` when unread count is `0`. | **Phase 02** |
| **`AUDIT20-14`** | **LOW** | Express / Edge Header Parity | `server.ts` L92–97, L144–161 | Express omits `Permissions-Policy` header (set on Cloudflare via `public/_headers`) and error middleware (`413`/`500`) omits `Cache-Control: no-store` and CORS headers. | **Phase 01** |
| **`AUDIT20-15`** | **LOW** | Cross-Provider UX | `src/App.tsx` L446–450, L851; `src/pages/entry/InstagramEntryPage/Page.tsx` L54–181 | `InstagramEntryPage` inherits `state.activeFilter` from `ChatsPage` with no filter badge or reset control unless the list is completely empty. | **Phase 02** |
| **`AUDIT20-16`** | **LOW** | `/manage/` & Manifest Hardening | `manage/app.js` L530–545, L787–792; `src/core/pageManifest.ts` L173–182 | `applyFlatEdit` skips `hasForbiddenKeyDeep` on edited JSON arrays; `exportCleanZip` revokes Blob URL synchronously; `validateConfigPatchAgainstShape` copies raw arrays without element/forbidden-key validation. | **Phase 03** |
| **`AUDIT20-17`** | **LOW** | Docs / FeatureList Parity | `docs/api/functions.md`, `docs/reference/configuration.md`, `docs/development/{testing,release-process}.md`, `docs/coverage-and-qa-report.md`, `docs/architecture/codebase-structure.md` | 9 verified doc-vs-code mismatches (`filterChats`, `deleteWorkspaceTask`, 30 `WorkspaceAction`, `randomizeOnReload: false`, `PG_SSL='no-verify'`, `FORCE_SYNC_ON_READ` defaults, `90` tests across `16` files, built-in auth & URL history sync, `src/pages/` + `manage/` structure). | **Phase 04** |

---

## 2. Strict Per-Phase Scope Locks

> **Golden Isolation Rule:** Each phase may ONLY modify the files listed in its **Allowed File Scope**. Any unrelated component, layout, theme, CSS rule, database schema table, or non-targeted route is **STRICTLY FORBIDDEN** from modification.

### Phase 01 Scope Lock — Backend Security, Data Integrity, D1 Scalability & Node Prod Runtime
- **Findings Locked:** `AUDIT20-01`, `AUDIT20-02`, `AUDIT20-03`, `AUDIT20-04`, `AUDIT20-05`, `AUDIT20-07`, `AUDIT20-08`, `AUDIT20-14`
- **Allowed Source/Config Files:**
  - `src/core/apiEngine.ts`
  - `src/core/db/sqlStateStore.ts`
  - `server.ts`
  - `package.json` (move `tsx` from `devDependencies` to `dependencies` via `replace_file_content`)
- **Allowed Test Files:**
  - `src/core/apiEngine.test.ts` (or `server.test.ts` / `src/core/db/sqlStateStore.test.ts` / `functions/api/cloudflareApi.test.ts`)
- **Explicitly Forbidden in Phase 01:** All React UI files (`src/App.tsx`, `src/pages/**`, `src/components/**`), `src/trgCore/**`, `manage/**`, `docs/**`, `src/core/db/schema.ts` (zero SQL table schema changes).

### Phase 02 Scope Lock — Frontend Mobile UX, Escape Isolation, Concurrency & Accessibility
- **Findings Locked:** `AUDIT20-06`, `AUDIT20-09`, `AUDIT20-10`, `AUDIT20-11`, `AUDIT20-13`, `AUDIT20-15`
- **Allowed Source/Manifest Files:**
  - `src/core/workspaceStore.ts`
  - `src/App.tsx`
  - `src/pages/trg/SupportPage/Page.tsx`
  - `src/pages/entry/InstagramEntryPage/Page.tsx`
  - `src/components/entryPages/ChatsPage/layout/TopNav.tsx`
  - `src/components/entryPages/ChatsPage/page.config.tsx`
  - `src/pages/entry/ChatsPage/page.manifest.json` (plus regenerated `src/generated/pages.manifest.gen.ts` via `npm run pages:sync`)
  - `src/components/entryPages/ChatsPage/entryPopup.tsx`
  - `src/components/entryPages/InstagramEntryPage/entryPopup.tsx`
  - `src/components/entryPages/WorkspacePage/entryPopup.tsx`
  - `src/components/trgpages/SupportPage/trgPopup.tsx`
  - `src/components/trgpages/windowsLight/trgPopup.tsx`
- **Allowed Test Files:**
  - `src/core/workspaceStore.test.ts`, `src/core/pageConfig.test.ts` (update label expectation if asserting `notificationsLabel`)
- **Explicitly Forbidden in Phase 02:** `src/core/apiEngine.ts`, `src/core/db/**`, `server.ts`, `functions/**`, `src/trgCore/**`, `manage/**`, `docs/**`.

### Phase 03 Scope Lock — Modularity, Target Registry Filtering & `/manage/` Hardening
- **Findings Locked:** `AUDIT20-12`, `AUDIT20-16`
- **Allowed Source/Tooling Files:**
  - `src/trgCore/trgRouting.ts`
  - `src/core/pageManifest.ts`
  - `manage/app.js`
- **Allowed Test Files:**
  - `src/trgCore/trgRouting.test.ts`
  - `src/core/pageManifest.test.ts`
  - `scripts/manageApp.test.ts`
- **Explicitly Forbidden in Phase 03:** `src/App.tsx`, `src/core/apiEngine.ts`, `src/core/db/**`, `server.ts`, `functions/**`, `src/pages/**`, `src/components/**`, `docs/**`.

### Phase 04 Scope Lock — Developer Documentation Parity Sync & Final Release Verification
- **Findings Locked:** `AUDIT20-17` (all 9 verified doc-vs-code items)
- **Allowed Documentation Files:**
  - `docs/api/functions.md`
  - `docs/reference/configuration.md`
  - `docs/development/testing.md`
  - `docs/development/release-process.md`
  - `docs/coverage-and-qa-report.md`
  - `docs/architecture/codebase-structure.md`
  - `project/changelog/phase-and-update-logs.md` (and touched `README.md`/`MANIFEST.md` indexes per `AGENTS.md`)
- **Explicitly Forbidden in Phase 04:** **ZERO** runtime source code edits (`src/**`, `server.ts`, `functions/**`, `manage/**`, `package.json`).
