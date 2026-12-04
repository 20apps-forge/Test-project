# Baseline 30 — Post-`PUBLIC-READONLY-ADMIN-V2-UPDATE` Verified Baseline Freeze

> **Status:** **ACTIVE AUTHORITATIVE CONTINUATION BASELINE (Supersedes Baseline 29)**
> **Freeze Timestamp:** `2026-12-04T16:58:00+06:00`
> **Predecessor:** [`29_PRE_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md`](./29_PRE_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md)
> **Forensic Audit Report:** [`notes/022-PUBLIC-READONLY-AND-ADMIN-V2-FORENSIC-AUDIT-REPORT.md`](../022-PUBLIC-READONLY-AND-ADMIN-V2-FORENSIC-AUDIT-REPORT.md)
> **Update Track:** [`notes/PUBLIC-READONLY-ADMIN-V2-UPDATE/README.md`](../PUBLIC-READONLY-ADMIN-V2-UPDATE/README.md) (`4 / 4` Phases Complete)

---

## 1. Frozen Architecture Summary
- **Backend Strict Isolation (`Phase 01`):**
  - Public `GET /api/health` returns minimal liveness (`{ ok, service, timestamp }`); full storage & runtime telemetry moved to `GET /api/admin/health`.
  - Public `GET /api/config` emits `ETag` (FNV-1a) + `Cache-Control: public, max-age=60, stale-while-revalidate=300` and supports `304 Not Modified`.
  - All mutations (`PATCH /api/admin/config`, `POST /api/admin/chats/profiles`, `/api/admin/chats/:id/*`, `/api/admin/tasks*`) isolated under `/api/admin/*`; public write/task paths return `403 ADMIN_ONLY`.
  - 10-entry config rollback history exposed at `GET /api/admin/config/history` and `POST /api/admin/config/rollback`.
- **Pure Read-Only Public App (`Phase 02`):**
  - `WorkspacePage` (`11` files) and `?view=workspace` removed completely from `src/` and `manage/app.js`.
  - `apiClient.ts` & `workspaceStore.ts` stripped to read-only `GET` hydration.
  - All composers, ticket forms, mute/read mutations, and workspace buttons stripped from `ChatsPage`, `InstagramEntryPage`, `SupportPage`, and `WindowsLightPage`.
- **Standalone Admin Control Center V2 (`Phase 03`):**
  - Zero `src/` coupling; all writes/telemetry routed to `/api/admin/*`.
  - Added **Live Split Preview** (`Desktop 1440px` / `Mobile 390px` with auto-reload on Save/Reset/Rollback), **Sidebar Search** for auto-synced pages, and **1-Click Config Rollback History**.
- **Docs Parity & Freeze (`Phase 04`):**
  - `README.md`, `AGENTS.md`, `docs/api/http-and-edge-api.md`, `project/changelog/phase-and-update-logs.md`, and `notes/**` synced 1:1 with the frozen Baseline 30 state.
