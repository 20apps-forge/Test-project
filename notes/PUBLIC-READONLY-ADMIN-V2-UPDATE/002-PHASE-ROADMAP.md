# 002 — Phased A–Z Implementation Roadmap

> **Track:** `PUBLIC-READONLY-ADMIN-V2-UPDATE` (`4` Phases)

### Phase 01 — Backend Strict Read-Only Public API & Admin-Only Write/Rollback Isolation
1. In `src/core/apiEngine.ts`, expose `GET /api/admin/health` (full `storageMode`, `runtime`, `storageHealthy`), while slimming public `GET /api/health` to `{ ok, service, timestamp }`.
2. Add `ETag` + `Cache-Control: public, max-age=60, stale-while-revalidate=300` on public `GET /api/config` (`If-None-Match` -> `304`).
3. Move config/chat/message/task/profile writes under `/api/admin/*` (`PATCH /api/admin/config`, `GET /api/admin/config/history`, `POST /api/admin/config/rollback`, `GET/POST/PATCH/DELETE /api/admin/tasks`, `POST /api/admin/chats/profiles`, `POST /api/admin/chats/:id/messages`) and return `403` / `404` on public write attempts.
4. Update `server.test.ts` & `functions/api/cloudflareApi.test.ts`.

### Phase 02 — Pure Read-Only Static-Like Public App (`WorkspacePage` & Mutation Removal)
1. Delete `src/pages/entry/WorkspacePage/**`, `src/entryPages/WorkspacePage.tsx`, and `src/components/entryPages/WorkspacePage/**`, and regenerate `src/generated/pages.*.gen.ts`.
2. Strip `view=workspace`, `onOpenWorkspace`, `onSubmitTicket`, `onSendMessage`, `onToggleMute`, and all mutating/admin calls from `src/core/apiClient.ts`, `src/App.tsx`, `src/App.Config.ts`, `src/core/workspaceStore.ts`, `ChatsPage`, `InstagramEntryPage`, `SupportPage`, and `WindowsLightPage`.
3. Clear `workspace-control` from `PROTECTED_CORE_PAGE_IDS` in `manage/app.js` and update `src/**/*.test.ts`.

### Phase 03 — Advanced `admin/` V2 (Live Split Preview, Search & Rollback History)
1. Switch `admin/app.js` write endpoints to `/api/admin/*` (`PATCH /api/admin/config`, `/api/admin/tasks`, `/api/admin/chats/profiles`, `GET /api/admin/health`).
2. Add **Live Split Preview** (`<iframe>` with `Desktop 1440px` / `Mobile 390px` toggle & auto-reload on Save).
3. Add **Sidebar Search Filter** for auto-synced pages and **Config Rollback History** (`History` tab with 1-click rollback).
4. Update `scripts/adminApp.test.ts`.

### Phase 04 — Docs Parity Sync & Baseline 30 Freeze
1. Sync `README.md`, `AGENTS.md`, `docs/**`, `project/**`, and `notes/**`.
2. Freeze `notes/BASELINE/30_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md`.
