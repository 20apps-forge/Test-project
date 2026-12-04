# Baseline 28 — Post-`ADMIN-CONTROL-PANEL-UPDATE` Verified Baseline Freeze

> **Status:** **ACTIVE AUTHORITATIVE CONTINUATION BASELINE**
> **Freeze Timestamp:** `2026-12-04T16:23:00+06:00`
> **Supersedes:** [`27_PRE_ADMIN_CONTROL_PANEL_BASELINE_FREEZE.md`](./27_PRE_ADMIN_CONTROL_PANEL_BASELINE_FREEZE.md)
> **Completed Update Track:** [`notes/ADMIN-CONTROL-PANEL-UPDATE/README.md`](../ADMIN-CONTROL-PANEL-UPDATE/README.md) (`4 / 4` Phases Completed — all `ADMIN-01`–`ADMIN-06` resolved)
> **Source Forensic Report:** [`notes/021-ADMIN-CONTROL-PANEL-FORENSIC-AUDIT-REPORT.md`](../021-ADMIN-CONTROL-PANEL-FORENSIC-AUDIT-REPORT.md)

---

## 1. Purpose of Baseline 28
Baseline 28 freezes the repository state immediately following completion of all 4 Scope-Locked phases of **`ADMIN-CONTROL-PANEL-UPDATE`**:
- **Phase 01 (`ADMIN-01`, `ADMIN-02`, `ADMIN-05`):** Added `GET /api/admin/schema`, `POST /api/admin/config/reset`, `PATCH /api/admin/chats/:id`, `DELETE /api/admin/chats/:id/messages/:messageId`, and mandatory `API_AUTH_TOKEN` read protection on `/api/admin/*` inside `src/core/apiEngine.ts`, plus integration tests in `server.test.ts` and `functions/api/cloudflareApi.test.ts`.
- **Phase 02 (`ADMIN-03` Core, `ADMIN-04`):** Created standalone `admin/` (`admin/index.html`, `admin/styles.css`, `admin/app.js`) with zero `src/` imports, Token Login Gate, DB Health pill, Overview metrics, and schema-driven Global + Auto-Synced Per-Page Config editors, plus `/admin` Vite dev middleware and `dist/admin` build exclusion in `vite.config.ts`.
- **Phase 03 (`ADMIN-03` Live Data & Tests):** Added Supabase-style `Live Data` tables (`Chats`, `Messages`, `Workspace Tasks` full CRUD), `JSON Inspector` (export & raw patch apply), Light/Dark theme toggle (`localStorage`), and `scripts/adminApp.test.ts` wired into `package.json` `test`.
- **Phase 04 (`ADMIN-06`):** Synchronized `README.md`, `docs/api/http-and-edge-api.md`, `docs/architecture/codebase-structure.md`, and `notes/**`, and froze `Baseline 28`.

---

## 2. Protected Invariants Frozen at Baseline 28
1. **Zero Source-Code Coupling:** `admin/` has zero runtime imports from `src/`, `server.ts`, or `functions/`, and is excluded from `dist/` and `.wrangler/functions-dist/`.
2. **Dynamic Auto-Synced Pages:** `admin/` discovers installed entry and target pages solely from `GET /api/admin/schema` (`PAGE_MANIFESTS`).
3. **Existing App Unchanged:** `ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, `WindowsLightPage`, and `/manage/` remain untouched.
