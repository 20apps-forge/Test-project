# 005 — Actual Implementation Status (`PUBLIC-READONLY-ADMIN-V2-UPDATE`)

## 1. Currently Working Features (Baseline 30 Frozen — All 4/4 Phases Complete)
- Standalone `admin/` Control Center V2 (`admin/{index.html,styles.css,app.js}`): zero `src/` coupling, `/api/admin/*` route isolation, Live Split Preview (`1440px` Desktop / `390px` Mobile with auto-reload on Save/Reset/Rollback), Sidebar Search filter for auto-synced pages, and 1-Click Config Rollback History (`Phase 03`).
- Backend strict `/api/admin/*` write isolation, minimal public `/api/health`, `ETag`/`304` on `GET /api/config`, and 10-entry config rollback history (`Phase 01`).
- Pure Read-Only Static-Like Public App (`src/`): `WorkspacePage` (`?view=workspace`) removed, `SupportPage` ticket submission form removed, `ChatsPage` & `InstagramEntryPage` composer/mute/read mutations removed, and `windowsLight` workspace controls removed (`Phase 02`).
- Full documentation parity synced across `README.md`, `AGENTS.md`, `docs/`, `project/`, and `notes/`, with `Baseline 30` frozen (`Phase 04`).

## 2. Features Planned & Implemented (`Phase 01`–`Phase 04`)
- [x] Strict `/api/admin/*` write isolation (`PATCH /api/admin/config`, `POST /api/admin/chats/profiles`, `/api/admin/chats/:id/*`, `/api/admin/tasks*`, `403 ADMIN_ONLY` on public writes), minimal public `/api/health` + full `/api/admin/health`, `ETag` + `304` on `GET /api/config`, and config rollback history (`GET /api/admin/config/history`, `POST /api/admin/config/rollback`) (`Phase 01`).
- [x] Remove `WorkspacePage` + all public mutations/admin details from `src/` (`Phase 02`).
- [x] `admin/` V2 Live Split Preview (`1440px`/`390px`), Sidebar Search, and 1-Click Rollback (`Phase 03`).
- [x] Full docs parity sync & `Baseline 30` freeze (`Phase 04`).
