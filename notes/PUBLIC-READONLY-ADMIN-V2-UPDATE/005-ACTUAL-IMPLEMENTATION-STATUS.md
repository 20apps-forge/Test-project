# 005 — Actual Implementation Status (`PUBLIC-READONLY-ADMIN-V2-UPDATE`)

## 1. Currently Working Features (Baseline 29)
- Standalone `admin/` Control Panel (`Phase 01–04` of `ADMIN-CONTROL-PANEL-UPDATE` complete).
- Public app currently still includes `WorkspacePage` (`?view=workspace`), `SupportPage` ticket submission, and `ChatsPage` message/mute/read mutations.

## 2. Features Planned (`Phase 01`–`Phase 04`)
- [ ] Strict `/api/admin/*` write isolation, minimal public `/api/health`, `ETag` on `GET /api/config`, and config rollback history (`Phase 01`).
- [ ] Remove `WorkspacePage` + all public mutations/admin details from `src/` (`Phase 02`).
- [ ] `admin/` V2 Live Split Preview (`1440px`/`390px`), Sidebar Search, and 1-Click Rollback (`Phase 03`).
- [ ] Full docs parity sync & `Baseline 30` freeze (`Phase 04`).
