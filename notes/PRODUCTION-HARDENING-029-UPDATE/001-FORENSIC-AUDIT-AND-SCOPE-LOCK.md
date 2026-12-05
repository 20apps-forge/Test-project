# `001` — Forensic Audit Summary & Exact Per-Phase Scope Locks (`PRODUCTION-HARDENING-029-UPDATE`)

- **Locked Baseline:** [`Baseline 42`](../BASELINE/42_PRE_PRODUCTION_HARDENING_029_BASELINE_FREEZE.md) (`2026-12-04`)
- **Matched Source Report:** [`notes/029-FULL-PROJECT-BACKEND-PUBLIC-MANAGE-FORENSIC-AUDIT-REPORT.md`](../029-FULL-PROJECT-BACKEND-PUBLIC-MANAGE-FORENSIC-AUDIT-REPORT.md)
- **Verification Gate at Lock:** `npm run pages:sync` PASS, `npm test` `114/114` PASS, `npm run lint` `0` errors, `npm run build` PASS, `npm run build:admin` PASS (with `510.49 kB` chunk warning).

---

## 1. Verified Bug, Demo & Doc Registry (Matched 1:1 With Report `029`)

### A. Production Bugs & Release Blockers (`14` Total: `6 High`, `6 Medium`, `2 Low`)

| Bug ID | Severity | Exact File(s) & Lines | Verified Defect Summary | Target Phase |
| :--- | :---: | :--- | :--- | :---: |
| **`BUG-01`** | **HIGH** | `src/App.Config.ts:312-315, 374-387`; `src/core/apiEngine.ts:728` | `resolveGlobalAppConfig` clones `base.routing.triggerTargetMap` and only inserts/overwrites keys from `override`, silently resurrecting deleted trigger keys on server `PATCH` save. | **Phase 01** |
| **`BUG-03`** | **HIGH** | `src/App.tsx:156-158, 199-229, 313-341`; `src/App.Config.ts:176` | Public app unconditionally stamps `?view=&entry=&trg=&chat=` via `replaceState`, pinning stale routes across reloads and overriding future Admin config changes while `allowUrlOverride === true`. | **Phase 01** |
| **`BUG-04`** | **HIGH** | `src/App.Config.ts:189-194`; `src/core/apiEngine.ts:506-507`; `src/App.tsx:106-143, 232-268` | `GLOBAL_APP_CONFIG.profiles` (`defaultMode: 'auto'`, `defaultScope: 'all'`) is disconnected from backend startup/config `PATCH`, and `randomizeOnReload` only runs local `builtin` identities ignoring `'auto'` mode. | **Phase 01** |
| **`BUG-11`** | **MEDIUM** | `src/components/entryPages/ChatsPage/sections/ChatListItem.tsx:25`; `src/App.tsx:553-560`; `src/pages/trg/SupportPage/Page.tsx:86-94`; `src/pages/trg/windowsLight/Page.tsx:125-129`; `src/pages/entry/InstagramEntryPage/Page.tsx:308-310` | `ChatListItem` binds `isOnline={chat.isUnread}` instead of `chat.isActive`; `onAcceptTimedEntryPopup` bypasses `triggerTargetMap`; `SupportPage -> WindowsLightPage` transition is one-way; Instagram thread intro hero hardcodes `inactiveSubtitle`. | **Phase 01** |
| **`BUG-14`** | **LOW** | `src/runner/entryPopup.tsx:50`; `src/App.tsx:62-65, 156-158` | `buildEntryPopupConfig` hardcodes `"Review help topics in ..."` for non-help targets like `DemoDesk Light`; `initialUrlOverridesRef` validates `?chat=` strictly against compile-time `CHAT_LIST`. | **Phase 01** |
| **`BUG-02`** | **HIGH** | `admin/src/components/ConfigSection.tsx:134-148, 295, 305-309, 363-368` | Editing a newly added `triggerTargetMap` row triggers `useEffect` on `serializedValue`, overwriting row `id` (`1001` -> `i+1`) and remounting `<Input>`, dropping focus after 1 keystroke. | **Phase 02** |
| **`BUG-07`** | **MEDIUM** | `admin/src/components/LiveDataSection.tsx:128-134, 162-178, 320-365, 632-690` | Changing any task status alters `tasksSyncKey` and wipes all other unsaved `taskDrafts`; Chat/Task buttons lack per-row busy locks; empty Message/Task submits silently return with zero validation feedback. | **Phase 02** |
| **`BUG-08`** | **MEDIUM** | `admin/src/components/ConfigSection.tsx:169-174, 227-246, 362-369` | Clearing a number input leaves the last typed digit in `draftConfig`; clicking `+ Add Mapping` triggers immediate empty-key validation error locking sticky **Save Changes** before typing. | **Phase 02** |
| **`BUG-10` (Admin)** | **MEDIUM** | `admin/src/main.tsx:6-10`; `admin/vite.config.ts:16-19`; `admin/package.json:2`; `admin/wrangler.toml:1`; `admin/index.html:6` | Admin V2 lacks React `ErrorBoundary`, builds a `510.49 kB` chunk (`>500 kB` Vite warning), and retains `test-project-admin` / `Test-project` template branding. | **Phase 02** |
| **`BUG-13` (Admin)** | **LOW** | `admin/src/App.tsx:105, 190-192` | Admin initializes `selectedChatId` to `1` instead of `snap.config.site.defaultChatId` (`4`). (Chat create/delete routes intentionally kept read/rename-only unless extended in Admin LiveData). | **Phase 02** |
| **`BUG-05`** | **HIGH** | `functions/api/[[path]].ts:108-136`; `wrangler.toml:6-24`; `src/core/apiEngine.ts:260-293` | Cloudflare Pages memory-mode deploy without bindings leaves `/api/admin/*` unauthenticated (`requireAdminAuth === undefined`) when `NODE_ENV` is unset; `readJsonBody` buffers chunked bodies in RAM before checking `100 KB` limit. | **Phase 03** |
| **`BUG-09`** | **MEDIUM** | `src/core/db/sqlStateStore.ts:477-478, 661-710`; `src/core/apiEngine.ts:1595, 1669`; `src/core/db/nodeDbAdapter.ts:236, 242, 272-276`; `functions/api/edgeDbAdapter.ts:151-153`; `functions/api/kvStateStore.ts:59-61` | D1 deletes & reinserts 5 tables per save; health checks queue behind `withMutationLock()`; `pg` pool `.all()`/`.get()` bypass open `txClient` (`useTxClient = false`); Neon HTTP connectors lack request timeouts; KV writes lack concurrency version checks. | **Phase 03** |
| **`BUG-10` (Infra)** | **MEDIUM** | `public/_headers:5`; `server.ts:253-273`; `package.json:14` | `public/_headers` hardcodes `X-Frame-Options: SAMEORIGIN` blocking cross-origin Admin V2 preview by default; Express prod static server omits optional built `/admin/` mount. | **Phase 03** |
| **`BUG-13` (API/SPA)** | **LOW** | `src/core/apiEngine.ts:954-960, 1126-1129`; `src/App.tsx:175-184` | `/api/chats` and `/api/chats/:id/messages` omit `ETag`/`304`; `App.tsx` masks `chatsRes.error` behind `configRes.error` when both fail. | **Phase 03** |
| **`BUG-06`** | **HIGH** | `src/App.Config.ts:11-35, 196-202, 279-296, 819-870`; `src/runner/entryRouting.tsx:13, 102`; `src/trgCore/TrgPageRenderer.tsx:4, 31`; `src/App.tsx:14` | Hardcoded static imports across core files break builds if built-in pages are removed via `/manage/`. | **Phase 04** |
| **`BUG-12`** | **MEDIUM** | `manage/app.js:355-375, 397-412, 447-584, 812-828`; `manage/zip.js:212` | `/manage/` modal edits only `config` (no `meta`/`routeIds` editing), marks `src/App.Config.ts` & `schema.ts` tracked without editing them, and `loadLiveDevRuntimeStatus()` only runs passive GETs. | **Phase 04** |

### B. Documentation & Metadata Mismatches (`8` Total — Target: **Phase 04**)
- `DOC-01`: `docs/reference/compatibility.md:20-21` (outdated no-auth & one-way URL claims).
- `DOC-02`: `docs/api/modules.md:12, 28-29, 53, 65, 68` (stale `WorkspacePage`, `28` actions, `6` tables, removed write SDK helpers).
- `DOC-03`: `docs/getting-started/quickstart.md:19, 70` (outdated `runtime` health field & blocked public `POST /api/chats/profiles`).
- `DOC-04`: `docs/development/testing.md:11, 18, 27`; `docs/coverage-and-qa-report.md:52`; `project/modules/data-and-testing.md:30` (`98`/`107`/`58` stale counts vs verified `114` tests / `17` files).
- `DOC-05`: `docs/guides/configuration.md:57` (`500..15000` vs actual `500..60000`).
- `DOC-06`: `manage/docs/{02-CREATE-ENTRY-PAGE-GUIDE,03-CREATE-TRG-PAGE-GUIDE}.md` (deleted `onOpenWorkspace` prop).
- `DOC-07`: `project/architecture/{server-and-api,state-and-routing}.md`, `project/modules/data-and-testing.md` (deleted `WorkspacePage`, legacy public write routes, missing Admin V2 & `config_history`).
- `DOC-08`: `metadata.json:5`, `admin/{package.json,wrangler.toml,index.html,CLOUDFLARE-DEPLOY.md}`, `manage/{AGENTS.md,agent-index.json}` (unused `GEMINI_API` capability, placeholder branding, `NODE_ENV` deploy doc clarification).

### C. Intentionally Preserved Read-Only / Demo Public Surfaces (`DEMO-01`–`DEMO-06`)
- Preserved 100% untouched per `/AGENTS.md` Rule #1 (**Pure Read-Only Public App**): `TopNav` demo tabs (`DEMO-01`), read-only chats (`DEMO-02`), local unread clear (`DEMO-03`), static `"Customize chat"` (`DEMO-04`), `windowsLight` mockup (`DEMO-05`), and seeded `9`-chat baseline roster (`DEMO-06`).

---

## 2. Exact Per-Phase Scope Locks

### Phase 01 Scope Lock — Core Config, Profile Hydration & Public/Popup Routing Integrity
- **Locked Findings:** `BUG-01`, `BUG-03`, `BUG-04`, `BUG-11`, `BUG-14`
- **Allowed Source Files:**
  - `src/App.Config.ts`
  - `src/core/apiEngine.ts` (strictly config `triggerTargetMap` replace semantics & profile default hydration only)
  - `src/App.tsx`
  - `src/runner/entryPopup.tsx`
  - `src/components/entryPages/ChatsPage/sections/ChatListItem.tsx`
  - `src/pages/entry/InstagramEntryPage/Page.tsx`
  - `src/components/trgpages/windowsLight/sections/NoticeModels.tsx` (optional clean target switcher/back prop if routed via `WindowsLightPage`)
  - `src/pages/trg/windowsLight/Page.tsx`
- **Allowed Test Files:**
  - `src/App.Config.test.ts`
  - `src/runner/entryRouting.test.ts`
  - `src/core/workspaceStore.test.ts`
  - `server.test.ts`
- **Allowed Ledger Files:**
  - `notes/PRODUCTION-HARDENING-029-UPDATE/{003,004,005}-*.md`
  - `project/changelog/phase-and-update-logs.md`
- **STRICTLY UNCHANGED:** `admin/**`, `functions/api/**`, `src/core/db/**`, `manage/**`, `server.ts`, `public/_headers`, `docs/**`.

### Phase 02 Scope Lock — Admin V2 Form Stability, LiveData Concurrency & UI Hardening
- **Locked Findings:** `BUG-02`, `BUG-07`, `BUG-08`, `BUG-10` (Admin V2 items), `BUG-13` (Admin `selectedChatId`)
- **Allowed Source Files:**
  - `admin/src/components/ErrorBoundary.tsx` (new lightweight Admin error boundary using shared Admin tokens)
  - `admin/src/main.tsx`
  - `admin/src/App.tsx`
  - `admin/src/components/ConfigSection.tsx`
  - `admin/src/components/LiveDataSection.tsx`
  - `admin/vite.config.ts`
  - `admin/package.json` & `admin/package-lock.json`
  - `admin/wrangler.toml`
  - `admin/index.html`
- **Allowed Test Files:**
  - `scripts/adminApp.test.ts`
- **Allowed Ledger Files:**
  - `notes/PRODUCTION-HARDENING-029-UPDATE/{003,004,005}-*.md`
  - `project/changelog/phase-and-update-logs.md`
- **STRICTLY UNCHANGED:** `src/**`, `functions/**`, `server.ts`, `manage/**`, `docs/**`, `metadata.json`.

### Phase 03 Scope Lock — Backend Security, Edge Adapters, DB Query/Cache Optimization & Infra
- **Locked Findings:** `BUG-05`, `BUG-09`, `BUG-10` (Cloudflare `_headers` / Express prod options), `BUG-13` (`ETag`/`304` on chat reads & combined boot errors)
- **Allowed Source Files:**
  - `functions/api/[[path]].ts`
  - `functions/api/edgeDbAdapter.ts`
  - `functions/api/kvStateStore.ts`
  - `src/core/apiEngine.ts`
  - `src/core/db/sqlStateStore.ts`
  - `src/core/db/nodeDbAdapter.ts`
  - `src/App.tsx` (strictly `firstHydrationError` dual-error surfacing only)
  - `public/_headers`
  - `wrangler.toml`
  - `server.ts`
  - `package.json`
- **Allowed Test Files:**
  - `functions/api/cloudflareApi.test.ts`
  - `src/core/db/sqlStateStore.test.ts`
  - `server.test.ts`
- **Allowed Ledger Files:**
  - `notes/PRODUCTION-HARDENING-029-UPDATE/{003,004,005}-*.md`
  - `project/changelog/phase-and-update-logs.md`
- **STRICTLY UNCHANGED:** `admin/**`, `manage/**`, `src/pages/**`, `src/components/**`, `src/runner/**`, `src/trgCore/**`, `docs/**`.

### Phase 04 Scope Lock — Modular Page Decoupling, `/manage/` Parity & Full Docs/Metadata Sync
- **Locked Findings:** `BUG-06`, `BUG-12`, `DOC-01`..`DOC-08`
- **Allowed Source Files:**
  - `src/components/shared/MainLayout.tsx` (or `src/components/shared/index.ts` shared layout export)
  - `src/App.tsx`
  - `src/App.Config.ts`
  - `src/runner/entryRouting.tsx`
  - `src/trgCore/TrgPageRenderer.tsx`
  - `scripts/sync-pages.ts` & generated `src/generated/pages.{manifest,ui}.gen.ts`
  - `manage/app.js`, `manage/index.html`, `manage/AGENTS.md`, `manage/agent-index.json`, `manage/docs/{02,03}-*.md`
  - `docs/**`, `project/**`, `admin/CLOUDFLARE-DEPLOY.md`, `metadata.json`
- **Allowed Test Files:**
  - `src/runner/entryRouting.test.ts`
  - `src/trgCore/trgRouting.test.ts`
  - `scripts/manageApp.test.ts`
  - `scripts/adminApp.test.ts`
- **Allowed Ledger & Final Baseline Files:**
  - `notes/PRODUCTION-HARDENING-029-UPDATE/{003,004,005}-*.md`
  - `notes/BASELINE/43_POST_PRODUCTION_HARDENING_029_BASELINE_FREEZE.md` (at completion)
  - `notes/BASELINE/MANIFEST.md`
- **STRICTLY UNCHANGED:** All runtime business logic settled in Phases 01–03 (`apiEngine.ts`, `sqlStateStore.ts`, `edgeDbAdapter.ts`, `nodeDbAdapter.ts`, `functions/api/[[path]].ts`, `admin/src/components/{Config,LiveData}Section.tsx`).
