# 005 — Actual Implementation Status (`ADMIN-CONTROL-PANEL-UPDATE`)

## 1. Currently Working Features (Baseline 27 / `95a7148e`)
- `GET /api/health` (`storageMode`, `storageHealthy`, `runtime`), `GET/PATCH /api/config`, `GET /api/chats`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/{read,mute}`, `GET/POST/PATCH/DELETE /api/workspace/tasks`.
- Dynamic page discovery via `scripts/sync-pages.ts` -> `src/generated/pages.manifest.gen.ts` (`PAGE_MANIFESTS`, `INSTALLED_ENTRY_MANIFESTS`, `INSTALLED_TRG_MANIFESTS`).
- Multi-DB persistence (`node:sqlite`, `pg`, `@neondatabase/serverless`, Cloudflare `D1`, `KV`, `memory`) via `sqlStateStore.ts`.
- Dev-only `/manage/` Page Manager (`manage/`) isolated from production `dist/`.

## 2. Features Planned in `ADMIN-CONTROL-PANEL-UPDATE` (Pending)
- [ ] `GET /api/admin/schema` (manifest & default config discovery for decoupled admin clients).
- [ ] `POST /api/admin/config/reset`, `PATCH /api/admin/chats/:id`, `DELETE /api/admin/chats/:id/messages/:messageId`.
- [ ] Standalone `admin/` Control Panel SPA (`index.html`, `styles.css`, `app.js`) with zero `src/` coupling.
- [ ] Token login + Overview/DB Health + Schema-driven `Global App Config` & `Pages (Auto-Synced)` editors.
- [ ] Supabase-style `Live Data` tables (`Chats`, `Messages`, `Tasks`), JSON Inspector, and Light/Dark toggle.
- [ ] `vite.config.ts` `/admin` dev server + `dist/admin` exclusion + `scripts/adminApp.test.ts` + docs parity.
