# 006 — Exact Code Patch Specification (`PUBLIC-READONLY-ADMIN-V2-UPDATE`)

## 1. `src/core/apiEngine.ts` (`Phase 01`)
- **Public `GET /api/health`:** Return `{ ok: storageHealthy, service: 'messenger-clone-api', timestamp }` (omit `runtime` & `storageMode`).
- **Admin `GET /api/admin/health`:** Return full `{ ok, service, runtime, storageMode, storageHealthy, timestamp }`.
- **Public `GET /api/config` `ETag`:** Compute weak/FNV-1a hash of `JSON.stringify(appConfig)`; check `If-None-Match` and return `304` or `200` with `ETag` + `Cache-Control: public, max-age=60, stale-while-revalidate=300`.
- **Config History & Rollback:** Maintain `configHistory: Array<{ id: string; savedAt: string; config: GlobalAppConfig }>` (max 10 snapshots) on every `PATCH /api/admin/config` or `POST /api/admin/config/reset`, exposed via `GET /api/admin/config/history` and `POST /api/admin/config/rollback`.
- **Admin-Only Mutations:** Move `PATCH /api/config`, `POST /api/chats/profiles`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/{read,mute}`, and `GET/POST/PATCH/DELETE /api/workspace/tasks` under `/api/admin/*` (with `403 ADMIN_ONLY` if called on public paths).

## 2. Public App Cleanup (`Phase 02`)
- Delete `src/pages/entry/WorkspacePage/`, `src/entryPages/WorkspacePage.tsx`, `src/components/entryPages/WorkspacePage/`.
- Remove `WorkspacePage` & mutating handlers from `src/App.tsx`, `src/App.Config.ts`, `src/core/apiClient.ts`, `src/core/workspaceStore.ts`, `ChatsPage`, `InstagramEntryPage`, `SupportPage`, `WindowsLightPage`, and `manage/app.js`.

## 3. Advanced `admin/` V2 (`Phase 03`)
- Update `admin/app.js` to call `/api/admin/config`, `/api/admin/health`, `/api/admin/tasks`, `/api/admin/config/history`, and `/api/admin/config/rollback`.
- Add Live Split Preview (`<iframe>` + `1440px` / `390px` toggle) and Sidebar Page Search input.
