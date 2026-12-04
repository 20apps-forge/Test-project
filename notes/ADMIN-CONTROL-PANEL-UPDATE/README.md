# `ADMIN-CONTROL-PANEL-UPDATE`

> **Active Pre-Update Baseline:** [`notes/BASELINE/27_PRE_ADMIN_CONTROL_PANEL_BASELINE_FREEZE.md`](../BASELINE/27_PRE_ADMIN_CONTROL_PANEL_BASELINE_FREEZE.md)
> **Source Forensic Audit:** [`notes/021-ADMIN-CONTROL-PANEL-FORENSIC-AUDIT-REPORT.md`](../021-ADMIN-CONTROL-PANEL-FORENSIC-AUDIT-REPORT.md)

This update track implements a **compact, standalone, database-driven Admin Control Panel (`admin/`)** with **zero runtime code coupling** to `src/`, `server.ts`, or `functions/`:
- **Design Direction:** Vercel/SaaS-style Light-first shell (with one-click Dark Mode toggle), `1px` hairline borders, `monospace` + `tabular-nums` for IDs/DB telemetry, and Supabase-style live data tables + JSON inspector.
- **Auto-Synced Pages:** Dynamically discovers installed entry/target pages and their `config` shapes from `GET /api/admin/schema` (`PAGE_MANIFESTS`) — adding or removing pages never requires updating `admin/`.
- **Phased Execution (`4` Phases):**
  1. `Phase 01`: Backend Admin Schema, Config Reset & Live Data Endpoints (`src/core/apiEngine.ts` + tests).
  2. `Phase 02`: Standalone `admin/` Shell, Token Auth, Overview/DB Health & Dynamic Schema-Driven Global/Page Config Editor (`admin/*` + `vite.config.ts`).
  3. `Phase 03`: Supabase-Style Live Data Manager (`Chats`, `Messages`, `Tasks`), JSON Inspector, Light/Dark Toggle & `scripts/adminApp.test.ts`.
  4. `Phase 04`: Full Verification Gate, Docs/Governance Parity Sync & Post-Update Baseline Freeze.
