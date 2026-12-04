# `001` — Forensic Audit & Phase Scope Lock (`PRODUCTION-HARDENING-024-UPDATE`)

- **Frozen Baseline:** `Baseline 35` (`notes/BASELINE/35_PRE_PRODUCTION_HARDENING_024_BASELINE_FREEZE.md`)
- **Source Audit Report:** [`notes/024-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md`](../024-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md)
- **Status:** Planning Complete — Ready for Phase 01 Approval

---

## 1. Matched Forensic Findings (`AUDIT-01` – `AUDIT-08`)

| ID | Severity | File(s) & Line Proof | Summary | Target Phase |
| :--- | :---: | :--- | :--- | :---: |
| **`AUDIT-01`** | **HIGH** | `src/core/db/schema.ts:22-78`, `src/core/db/sqlStateStore.ts:172-207`, `src/core/apiEngine.ts:431, 490-507` | `configHistory` (10-entry rollback snapshots) is missing from `SCHEMA_STATEMENTS` and `sqlStateStore.ts` (`load`/`save`/D1 batch), causing silent loss of rollback history on SQLite/PG/Neon/D1 restarts. | **Phase 01** |
| **`AUDIT-02`** | **HIGH** | `src/core/apiEngine.ts:885-1007`, `admin/src/api.ts:1-305`, `admin/src/components/LiveDataSection.tsx:1-298` | `admin/` has zero API wrapper or UI controls for `POST /api/admin/chats/profiles` (`default` / `auto` / `builtin`, `direct` / `all`, `seed`). | **Phase 02** |
| **`AUDIT-03`** | **MEDIUM** | `src/core/apiEngine.ts:819, 1191-1231, 1300-1305`, `admin/src/api.ts:217, 261-292`, `admin/src/components/LiveDataSection.tsx:85-120, 228-290` | `admin/` omits `hasBlueDot` on chats and `details`, `linkedChatId`, `title`, `priority` on tasks. | **Phase 02** |
| **`AUDIT-04`** | **MEDIUM** | `admin/src/components/ConfigSection.tsx:49-52, 120-124` | `SettingControl` `jsonDraft` state is not synced to `value` via `useEffect`, leaving stale JSON text after `Reset Defaults` or `Rollback`. | **Phase 02** |
| **`AUDIT-05`** | **LOW** | `src/components/entryPages/ChatsPage/sections/ChatComposer.tsx:1-158`, `sections/index.ts:2`, `src/globalAsset/entryPages/WorkspacePage/**` | Unused `ChatComposer.tsx` (still exported) and orphaned `WorkspacePage` `.gitkeep` asset dirs remain on disk. | **Phase 03** |
| **`AUDIT-06`** | **LOW** | `src/components/entryPages/ChatsPage/layout/TopNav.tsx:83`, `src/pages/trg/windowsLight/Page.tsx:47-53` | Demo-only UI controls (`TopNav` non-home tabs and `windowsLight` `allow`/`deny` local feedback). *Documented as intentional read-only public demo behavior; no backend mutation added.* | **Phase 04** (Docs clarification) |
| **`AUDIT-07`** | **MEDIUM** | `package.json:19-24` | Root `npm run lint` and `npm test` skip `cd admin && npm run typecheck && npm run build`. | **Phase 03** |
| **`AUDIT-08`** | **MEDIUM** | `docs/api/http-and-edge-api.md:3`, `docs/coverage-and-qa-report.md:14,31-32,40`, `notes/003`, `notes/005`, `project/changelog/phase-and-update-logs.md` | Stale route count (`15`), deleted `WorkspacePage` references, outdated `Baseline 26` trackers, and truncated root changelog. | **Phase 04** |

---

## 2. Strict Phase Scope Locks

### Phase 01 Scope Lock — SQL `config_history` Persistence (`AUDIT-01`)
- **Allowed Files:**
  - `src/core/db/schema.ts`
  - `src/core/db/sqlStateStore.ts`
  - `src/core/db/sqlStateStore.test.ts` (add unit test for `configHistory` roundtrip)
  - `notes/PRODUCTION-HARDENING-024-UPDATE/{003,004,005}*.md`
- **Forbidden (MUST NOT Touch):** `src/pages/**`, `src/components/**`, `admin/**`, `functions/api/kvStateStore.ts`, `src/App.Config.ts`.

### Phase 02 Scope Lock — Admin Control Center V2 Parity & State Sync (`AUDIT-02`, `AUDIT-03`, `AUDIT-04`)
- **Allowed Files:**
  - `admin/src/types.ts`
  - `admin/src/api.ts`
  - `admin/src/App.tsx`
  - `admin/src/components/LiveDataSection.tsx`
  - `admin/src/components/ConfigSection.tsx`
  - `scripts/adminApp.test.ts`
  - `notes/PRODUCTION-HARDENING-024-UPDATE/{003,004,005}*.md`
- **Forbidden (MUST NOT Touch):** `src/pages/**`, `src/core/apiEngine.ts`, `src/core/db/**`, `functions/**`, `server.ts`.

### Phase 03 Scope Lock — Dead Code Hygiene & Root Build/Test Pipeline (`AUDIT-05`, `AUDIT-07`)
- **Allowed Files:**
  - Delete `src/components/entryPages/ChatsPage/sections/ChatComposer.tsx`
  - Update `src/components/entryPages/ChatsPage/sections/index.ts`
  - Delete `src/globalAsset/entryPages/WorkspacePage/{audio,photos,videos}/.gitkeep`
  - Update `package.json` (add `lint:admin` / `build:admin` hooks cleanly)
  - `notes/PRODUCTION-HARDENING-024-UPDATE/{003,004,005}*.md`
- **Forbidden (MUST NOT Touch):** Public UI behavior (`ChatsPage/Page.tsx`, `TopNav.tsx`, `windowsLight/Page.tsx`), `src/core/apiEngine.ts`, `admin/src/**`.

### Phase 04 Scope Lock — Documentation, Changelog & Baseline 36 Freeze (`AUDIT-06`, `AUDIT-08`)
- **Allowed Files:**
  - `docs/api/http-and-edge-api.md`
  - `docs/coverage-and-qa-report.md`
  - `notes/003-PHASE-COMPLETION-LOG.md`
  - `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`
  - `project/changelog/phase-and-update-logs.md`
  - `notes/PRODUCTION-HARDENING-024-UPDATE/{003,005}*.md`
  - `notes/BASELINE/36_POST_PRODUCTION_HARDENING_024_BASELINE_FREEZE.md`
  - `notes/BASELINE/MANIFEST.md`, `notes/MANIFEST.md`
- **Forbidden (MUST NOT Touch):** Any runtime `.ts` / `.tsx` / `.sql` / `.json` source code.
