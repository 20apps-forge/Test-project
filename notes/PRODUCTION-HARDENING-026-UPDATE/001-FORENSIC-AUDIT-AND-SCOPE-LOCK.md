# `001` — Forensic Audit Summary & Exact Per-Phase Scope Locks (`PRODUCTION-HARDENING-026-UPDATE`)

- **Locked Baseline:** [`Baseline 38`](../BASELINE/38_PRE_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md) (`2026-12-04`)
- **Source Audit Report:** [`notes/026-POST-HARDENING-025-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md`](../026-POST-HARDENING-025-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md)
- **Verification Gate at Lock:** `107/107` tests PASS, `0` TS lint errors, `build` / `build:admin` / `cf:build` PASS, `npm audit --omit=dev` `0` vulns (root), `admin` `ENOLOCK`.

---

## 1. Complete Verified Defect & Mismatch Registry (Matched 1:1 With Report `026`)

### A. Production Bugs, Security & Safeguard Gaps (`16` Total: `1 Critical`, `3 High`, `9 Medium`, `3 Low`)

| Audit ID | Severity | Exact File(s) & Lines | Verified Defect Summary | Target Phase |
| :--- | :---: | :--- | :--- | :---: |
| **`AUDIT26-01`** | **CRITICAL** | `functions/api/[[path]].ts:106-130` | Cloudflare Pages does not auto-set `NODE_ENV=production`, so `/api/admin/*` fails **OPEN** when `DB`/`DATABASE_URL`/`APP_STATE_KV` is bound and `API_AUTH_TOKEN` is unset. | **Phase 01** |
| **`AUDIT26-02`** | **HIGH** | `src/core/db/sqlStateStore.ts:311-336`, `src/core/apiEngine.ts:562-579` | Deleting all rows in `chat_messages` causes `sqlStateStore.load()` to omit `snapshot.messagesByChatId`, resurrecting seeded `THREAD_ITEMS_BY_CHAT_ID` on reload/sync. | **Phase 01** |
| **`AUDIT26-03`** | **HIGH** | `functions/api/[[path]].ts:193-223` | Swallows Neon `createNeonPersistence()` initialization errors and silently falls back to `APP_STATE_KV` or volatile in-memory `200 OK` instead of failing closed (`503`). | **Phase 01** |
| **`AUDIT26-04`** | **HIGH** | `src/core/apiEngine.ts:141-147, 366`, `.env.example:19`, `wrangler.toml:20` | Explicit `CORS_ALLOWED_ORIGIN=*` (recommended in template comments) is allowed simultaneously with `API_AUTH_TOKEN` on `/api/admin/*` and protected reads. | **Phase 01** |
| **`AUDIT26-10`** | **MEDIUM** | `src/core/apiEngine.ts:654-665` vs `1555` | `GET /api/admin/health` runs `persistence.ping()` outside `withMutationLock`, risking transaction collisions on shared DB connectors. | **Phase 02** |
| **`AUDIT26-11`** | **MEDIUM** | `src/core/apiEngine.ts:943-958` vs `1208` | `DELETE /api/admin/chats/:id/messages/:messageId` updates `lastMsg`/`isMissedCall` but never updates `chat.time` (stays stuck at `'Just now'`). | **Phase 02** |
| **`AUDIT26-12`** | **MEDIUM** | `src/core/apiEngine.ts:985-1015, 1165-1177, 1276-1332` | Three Admin `POST` routes (`chats/profiles`, `chats/:id/messages`, `tasks`) omit `'__nonObjectPayload'` & unknown-key rejection. | **Phase 02** |
| **`AUDIT26-14`** | **LOW** | `src/core/db/sqlStateStore.ts:149-154` | Unconditional `ALTER TABLE workspace_tasks ADD COLUMN details TEXT` emits Postgres `42701` error log noise on every cold start / Edge isolate boot. | **Phase 02** |
| **`AUDIT26-05`** | **MEDIUM** | `src/App.Config.ts:92, 162`, `src/App.tsx:1-572` | `site.appName` is persisted & editable in Admin V2 but never rendered or applied to `document.title` in `src/`. | **Phase 03** |
| **`AUDIT26-06`** | **MEDIUM** | `admin/package.json` (missing `admin/package-lock.json`) | Missing lockfile breaks `npm --prefix admin audit --omit=dev` (`ENOLOCK`) and deterministic `npm ci` builds. | **Phase 03** |
| **`AUDIT26-07`** | **MEDIUM** | `public/_headers:1-8`, `admin/src/components/LivePreviewPane.tsx:20-21, 84-88` | Default `X-Frame-Options: SAMEORIGIN` blocks cross-origin Admin V2 `LivePreviewPane` iframe without in-UI guidance/fallback note. | **Phase 03** |
| **`AUDIT26-08`** | **MEDIUM** | `admin/src/components/ConfigSection.tsx:140-164, 178-189`, `admin/src/App.tsx:372-387, 424-433` | `basePath.length < 2` renders all per-page nested config sections as raw `<textarea>` JSON blobs, and malformed JSON does not block `Save Changes`. | **Phase 03** |
| **`AUDIT26-09`** | **MEDIUM** | `admin/src/api.ts:160-174`, `admin/src/App.tsx:148-160, 201-231`, `admin/src/components/LiveDataSection.tsx:78-80, 388-395, 552-558` | `fetchConfigHistory()` wipes history to `[]` on error; `handleRefresh` discards unsaved `dirty` edits silently; message/task `Delete` lack `ConfirmBar` & busy locks; `taskDrafts` never clears on refresh/delete. | **Phase 03** |
| **`AUDIT26-13`** | **MEDIUM** | `manage/app.js:2-9` | `EXCLUDED_EXPORT_PREFIXES` omits `admin/node_modules/` and `admin/dist/`, leaking them into `/manage/` browser memory and exported `.zip` archives. | **Phase 03** |
| **`AUDIT26-15`** | **LOW** | `src/globalAsset/index.ts:4-7, 58-65`, `src/globalAsset/entryPages/WorkspacePage/`, `src/components/trgpages/SupportPage/trgPopup.tsx`, `admin/src/components/ConfigSection.tsx:15`, `manage/app.js:105` | Orphaned `WorkspacePage` registry/folders, unmounted `SupportTrgPopup`, stale `workspace-control` filter, and empty `PROTECTED_CORE_PAGE_IDS`. | **Phase 04** |
| **`AUDIT26-16`** | **LOW** | `vite.config.ts:57-63`, `src/pages/entry/ChatsPage/Page.tsx:76-86` | Dev `/manage` & `/admin` MIME map misses `.png/.jpg/.webp/.ico/.woff2/.map`; `ChatsPage` mutates `<link rel="icon">` without unmount restore. | **Phase 04** |

### B. Documentation & Public UI Copy Mismatches (`8` Total)

| Doc ID | Exact File(s) & Lines | Mismatch Summary | Target Phase |
| :--- | :--- | :--- | :---: |
| **`DOC26-01`** | `src/trgCore/trgRouting.ts:47, 59, 76, 88, 111, 117`, `src/pages/trg/SupportPage/page.manifest.json:10` | Live public `SupportPage` help cards advertise deleted composer, mute toggle, ticket form, backend read-sync, and Workspace Control. | **Phase 04** |
| **`DOC26-02`** | `docs/api/types.md:15, 35, 64, 291, 311, 315-316` | Outdated `WorkspacePage`/`workspace-control`/`showWorkspaceShortcut` types & wrong `SupportTrgPopupDefinition` fields. | **Phase 04** |
| **`DOC26-03`** | `docs/guides/configuration.md:13, 20, 41, 45-55`, `docs/guides/README.md:9`, `docs/guides/index.md:9` | Documents deleted public `PATCH /api/config`, `?view=workspace`, `showWorkspaceShortcut`, and `WORKSPACE_PAGE_CONFIG`. | **Phase 04** |
| **`DOC26-04`** | `docs/architecture/overview.md:18, 50`, `docs/guides/advanced-usage.md:12` | Lists deleted `WorkspacePage` as an active entry page. | **Phase 04** |
| **`DOC26-05`** | `docs/architecture/internal-systems.md:9-13, 25` | Claims `28` reducer actions (`21` actual), public `PATCH /api/chats/:id/read`, `'workspace'` view, and `WorkspacePage` banner. | **Phase 04** |
| **`DOC26-06`** | `docs/architecture/execution-flow.md:23, 29, 39, 44` | Sequence diagram shows deleted public `GET /api/workspace/tasks`, `POST /api/chats/profiles`, and `WorkspacePage`. | **Phase 04** |
| **`DOC26-07`** | `docs/help/troubleshooting.md:11-21` | Attributes config/profile errors to deleted public routes and omits `401/403/429/503/404` admin/security error codes. | **Phase 04** |
| **`DOC26-08`** | `manage/docs/01-PAGES-ARCHITECTURE.md:12`, `manage/docs/05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md:10` | Directory tree and decision tree still reference deleted `WorkspacePage`. | **Phase 04** |

### C. Intentionally Preserved Read-Only / Demo Public Surfaces (`DEMO26-01`–`DEMO26-06`)
Per `AGENTS.md` Rule #1 (**Pure Read-Only Public App**), `DEMO26-01`–`DEMO26-06` (`TopNav` demo tabs, read-only `ChatsPage`/`InstagramEntryPage`, static `SupportPage`, `WindowsLightPage` mockup, client-local boot randomization) remain intentionally read-only and are **NOT** converted into public write flows in this update track.

---

## 2. Exact Per-Phase Scope Locks

### Phase 01 Scope Lock — Edge Security, Fail-Closed Persistence & CORS Hardening
- **Locked Findings:** `AUDIT26-01`, `AUDIT26-02`, `AUDIT26-03`, `AUDIT26-04`
- **Allowed Source / Config Files:**
  - `functions/api/[[path]].ts`
  - `src/core/db/sqlStateStore.ts`
  - `src/core/apiEngine.ts`
  - `.env.example`
  - `wrangler.toml`
- **Allowed Test Files:**
  - `functions/api/cloudflareApi.test.ts`
  - `src/core/db/sqlStateStore.test.ts`
  - `server.test.ts`
- **Allowed Ledger / Docs Files:**
  - `notes/PRODUCTION-HARDENING-026-UPDATE/{003,004,005}-*.md`
  - `project/changelog/phase-and-update-logs.md`
- **STRICTLY UNCHANGED:** All React UI files (`src/App.tsx`, `src/pages/**`, `src/components/**`, `admin/**`), `manage/**`, `vite.config.ts`, `server.ts`, `src/App.Config.ts`.

### Phase 02 Scope Lock — Backend Lock Safety, Message Timestamp Integrity, POST Validation & Clean SQL DDL
- **Locked Findings:** `AUDIT26-10`, `AUDIT26-11`, `AUDIT26-12`, `AUDIT26-14`
- **Allowed Source Files:**
  - `src/core/apiEngine.ts`
  - `src/core/db/sqlStateStore.ts`
- **Allowed Test Files:**
  - `server.test.ts`
  - `src/core/db/sqlStateStore.test.ts`
- **Allowed Ledger / Docs Files:**
  - `notes/PRODUCTION-HARDENING-026-UPDATE/{003,004,005}-*.md`
  - `project/changelog/phase-and-update-logs.md`
- **STRICTLY UNCHANGED:** `functions/api/**`, `server.ts`, all React UI (`src/App.tsx`, `src/pages/**`, `src/components/**`, `admin/**`), `manage/**`, `vite.config.ts`, `docs/**`.

### Phase 03 Scope Lock — Admin V2 Structured Forms, State/Delete Safety, `site.appName`, Lockfile & `/manage/` Hygiene
- **Locked Findings:** `AUDIT26-05`, `AUDIT26-06`, `AUDIT26-07`, `AUDIT26-08`, `AUDIT26-09`, `AUDIT26-13`
- **Allowed Source / Config Files:**
  - `src/App.tsx`
  - `admin/src/api.ts`
  - `admin/src/App.tsx`
  - `admin/src/components/ConfigSection.tsx`
  - `admin/src/components/LiveDataSection.tsx`
  - `admin/src/components/LivePreviewPane.tsx`
  - `admin/package-lock.json` (generated via `npm --prefix admin install --package-lock-only`)
  - `manage/app.js`
- **Allowed Test Files:**
  - `scripts/adminApp.test.ts`
  - `scripts/manageApp.test.ts`
- **Allowed Ledger / Docs Files:**
  - `notes/PRODUCTION-HARDENING-026-UPDATE/{003,004,005}-*.md`
  - `project/changelog/phase-and-update-logs.md`
- **STRICTLY UNCHANGED:** `src/core/apiEngine.ts`, `src/core/db/**`, `functions/api/**`, `server.ts`, `src/pages/**`, `src/components/**`, `src/App.Config.ts`, `docs/**`.

### Phase 04 Scope Lock — Dead Code/Asset Cleanup, Dev MIME Parity, `SupportPage` Copy & Docs Sync
- **Locked Findings:** `AUDIT26-15`, `AUDIT26-16`, `DOC26-01`–`DOC26-08`
- **Allowed Source / Config Files:**
  - `src/globalAsset/index.ts`
  - `src/globalAsset/globalAsset.test.ts`
  - Remove empty `src/globalAsset/entryPages/WorkspacePage/` directories
  - Remove unused `src/components/trgpages/SupportPage/trgPopup.tsx` & `src/components/trgpages/SupportPage/trgPopup.test.ts` (and barrel export if any)
  - `admin/src/components/ConfigSection.tsx` (line 15 stale `'workspace-control'` filter removal)
  - `manage/app.js` (line 105 dead `PROTECTED_CORE_PAGE_IDS` cleanup)
  - `vite.config.ts`
  - `src/pages/entry/ChatsPage/Page.tsx`
  - `src/trgCore/trgRouting.ts`
  - `src/pages/trg/SupportPage/page.manifest.json` (+ `npm run pages:sync` regenerated `src/generated/pages.manifest.gen.ts`)
- **Allowed Docs & Ledger Files:**
  - `docs/api/types.md`
  - `docs/guides/configuration.md`, `docs/guides/README.md`, `docs/guides/index.md`, `docs/guides/advanced-usage.md`
  - `docs/architecture/overview.md`, `docs/architecture/internal-systems.md`, `docs/architecture/execution-flow.md`
  - `docs/help/troubleshooting.md`
  - `manage/docs/01-PAGES-ARCHITECTURE.md`, `manage/docs/05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md`
  - `notes/PRODUCTION-HARDENING-026-UPDATE/{003,004,005}-*.md`
  - `project/changelog/phase-and-update-logs.md`
- **STRICTLY UNCHANGED:** `src/core/apiEngine.ts`, `src/core/db/**`, `functions/api/**`, `server.ts`, `src/App.Config.ts`, `admin/src/App.tsx`, `admin/src/api.ts`, `admin/src/components/{AuthGate,ConfirmBar,HistorySection,JsonInspectorSection,LiveDataSection,LivePreviewPane,OverviewSection,Sidebar,TopBar}.tsx`.
