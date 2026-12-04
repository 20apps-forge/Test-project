# 001 — Forensic Audit & Strict Per-Phase Scope Lock

> **Locked Baseline:** [`notes/BASELINE/27_PRE_ADMIN_CONTROL_PANEL_BASELINE_FREEZE.md`](../BASELINE/27_PRE_ADMIN_CONTROL_PANEL_BASELINE_FREEZE.md)
> **Source Report:** [`notes/021-ADMIN-CONTROL-PANEL-FORENSIC-AUDIT-REPORT.md`](../021-ADMIN-CONTROL-PANEL-FORENSIC-AUDIT-REPORT.md)

## 1. Findings Summary (`ADMIN-01`–`ADMIN-06`)
| ID | Severity | Area | Summary | Target Phase |
| :--- | :--- | :--- | :--- | :---: |
| `ADMIN-01` | High | `src/core/apiEngine.ts` | Expose `GET /api/admin/schema` with `PAGE_MANIFESTS`, installed IDs, and default configs | Phase 01 |
| `ADMIN-02` | High | `src/core/apiEngine.ts` | Add `POST /api/admin/config/reset`, `PATCH /api/admin/chats/:id`, `DELETE /api/admin/chats/:id/messages/:messageId` | Phase 01 |
| `ADMIN-03` | High | `admin/*` | Build standalone `admin/` SPA (`index.html`, `styles.css`, `app.js`) with zero `src/` imports | Phase 02 & 03 |
| `ADMIN-04` | Medium | `vite.config.ts` | Serve `/admin` in Vite dev server and exclude `dist/admin` from production build | Phase 02 |
| `ADMIN-05` | Medium | `src/core/apiEngine.ts` | Always enforce `API_AUTH_TOKEN` on `/api/admin/*` (including `GET`) when token is configured | Phase 01 |
| `ADMIN-06` | Low | `docs/`, `project/`, `notes/` | Add tests (`scripts/adminApp.test.ts`), sync docs, and freeze post-update baseline | Phase 03 & 04 |

---

## 2. Strict Per-Phase Scope Locks (Mandatory)

### Phase 01 Scope Lock (`ADMIN-01`, `ADMIN-02`, `ADMIN-05`)
- **Allowed Edits:** `src/core/apiEngine.ts`, `server.test.ts`, `functions/api/cloudflareApi.test.ts`, `notes/ADMIN-CONTROL-PANEL-UPDATE/003-PHASE-COMPLETION-LOG.md`, `notes/ADMIN-CONTROL-PANEL-UPDATE/005-ACTUAL-IMPLEMENTATION-STATUS.md`.
- **Strictly Forbidden (Unchanged):** All React UI (`src/App.tsx`, `src/pages/**`, `src/components/**`), `src/core/db/**`, `server.ts`, `functions/api/[[path]].ts`, `vite.config.ts`, `manage/**`, `package.json`, `docs/**`.

### Phase 02 Scope Lock (`ADMIN-03` Core + `ADMIN-04`)
- **Allowed Edits:** New `admin/index.html`, `admin/styles.css`, `admin/app.js`, plus `vite.config.ts` (`/admin` dev middleware & `dist/admin` exclusion), and governance logs.
- **Strictly Forbidden (Unchanged):** `src/**`, `server.ts`, `functions/**`, `manage/**`, `package.json`, `docs/**`. Zero runtime imports between `admin/` and `src/`.

### Phase 03 Scope Lock (`ADMIN-03` Live Data Grid, Theme & Tests)
- **Allowed Edits:** `admin/index.html`, `admin/styles.css`, `admin/app.js`, new `scripts/adminApp.test.ts`, `package.json` (only adding `scripts/adminApp.test.ts` to `npm test` if needed), and governance logs.
- **Strictly Forbidden (Unchanged):** `src/**`, `server.ts`, `functions/**`, `manage/**`, `docs/**`.

### Phase 04 Scope Lock (`ADMIN-06` — Docs & Baseline Freeze)
- **Allowed Edits:** `README.md`, `AGENTS.md`, `docs/**`, `project/**`, `notes/**`, and new `notes/BASELINE/28_*` freeze file.
- **Strictly Forbidden (Unchanged):** Zero source code edits (`src/**`, `admin/**`, `server.ts`, `functions/**`, `manage/**`, `vite.config.ts`, `package.json`).
