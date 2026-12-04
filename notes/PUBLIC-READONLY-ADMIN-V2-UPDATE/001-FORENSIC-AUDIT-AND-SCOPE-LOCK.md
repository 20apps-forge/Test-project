# 001 — Forensic Audit & Strict Per-Phase Scope Lock

> **Locked Baseline:** [`notes/BASELINE/29_PRE_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md`](../BASELINE/29_PRE_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md)
> **Source Report:** [`notes/022-PUBLIC-READONLY-AND-ADMIN-V2-FORENSIC-AUDIT-REPORT.md`](../022-PUBLIC-READONLY-AND-ADMIN-V2-FORENSIC-AUDIT-REPORT.md)

## 1. Findings Summary (`PUB-01`–`PUB-06`)
| ID | Severity | Area | Summary | Target Phase |
| :--- | :--- | :--- | :--- | :---: |
| `PUB-01` | High | `src/pages/entry/WorkspacePage/`, `src/App.tsx` | Remove `WorkspacePage` & `view=workspace` from public app | Phase 02 |
| `PUB-02` | High | `src/core/apiClient.ts` | Strip mutating/admin/token functions from public `apiClient.ts` | Phase 02 |
| `PUB-03` | High | `src/App.tsx`, `src/pages/*` | Make public `entryPages` & `trgPages` pure read-only static-like views | Phase 02 |
| `PUB-04` | High | `src/core/apiEngine.ts` | Move all mutations & detailed health under `/api/admin/*`; public API is Read-Only | Phase 01 |
| `PUB-05` | Medium | `admin/*` | Add Live Split Preview (`1440px`/`390px`), Sidebar Search & Rollback History | Phase 03 |
| `PUB-06` | Medium | `src/core/apiEngine.ts`, `manage/app.js` | Add `ETag` caching on public `GET /api/config` & clear `PROTECTED_CORE_PAGE_IDS` | Phase 01 & 02 |

---

## 2. Strict Per-Phase Scope Locks (Mandatory)

### Phase 01 Scope Lock (`PUB-04`, `PUB-06` API)
- **Allowed Edits:** `src/core/apiEngine.ts`, `server.test.ts`, `functions/api/cloudflareApi.test.ts`, `notes/PUBLIC-READONLY-ADMIN-V2-UPDATE/{003,005}*.md`.
- **Strictly Forbidden (Unchanged):** All React UI (`src/App.tsx`, `src/pages/**`, `src/components/**`), `admin/**`, `manage/**`, `vite.config.ts`, `package.json`, `docs/**`.

### Phase 02 Scope Lock (`PUB-01`, `PUB-02`, `PUB-03`, `PUB-06` manage)
- **Allowed Edits:** Remove `src/pages/entry/WorkspacePage/**`, `src/entryPages/WorkspacePage.tsx`, `src/components/entryPages/WorkspacePage/**`; update `src/App.tsx`, `src/App.Config.ts`, `src/core/{apiClient,workspaceStore}.ts`, `src/runner/entryRouting.tsx`, `src/trgCore/TrgPageRenderer.tsx`, `src/pages/{entry,trg}/**`, `src/generated/*` (via `pages:sync`), `manage/app.js`, and affected unit tests.
- **Strictly Forbidden (Unchanged):** `src/core/apiEngine.ts`, `src/core/db/**`, `server.ts`, `functions/**`, `admin/**`, `docs/**`.

### Phase 03 Scope Lock (`PUB-05`)
- **Allowed Edits:** `admin/index.html`, `admin/styles.css`, `admin/app.js`, `scripts/adminApp.test.ts`, `notes/PUBLIC-READONLY-ADMIN-V2-UPDATE/{003,005}*.md`.
- **Strictly Forbidden (Unchanged):** `src/**`, `server.ts`, `functions/**`, `manage/**`, `package.json`, `docs/**`.

### Phase 04 Scope Lock (Docs & Baseline Freeze)
- **Allowed Edits:** `README.md`, `AGENTS.md`, `docs/**`, `project/**`, `notes/**`, new `notes/BASELINE/30_*`.
- **Strictly Forbidden (Unchanged):** Zero source code edits (`src/**`, `admin/**`, `server.ts`, `functions/**`, `manage/**`, `vite.config.ts`, `package.json`).
