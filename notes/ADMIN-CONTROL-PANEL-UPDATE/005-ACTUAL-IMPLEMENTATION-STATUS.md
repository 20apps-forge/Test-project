# 005 — Actual Implementation Status (`ADMIN-CONTROL-PANEL-UPDATE`)

## 1. Currently Working Features (Baseline 28 — All 4 Phases Complete)
- `GET /api/health`, `GET/PATCH /api/config`, `GET /api/chats`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/{read,mute}`, `GET/POST/PATCH/DELETE /api/workspace/tasks`.
- **Phase 01 (`ADMIN-01`, `ADMIN-02`, `ADMIN-05`):** `GET /api/admin/schema`, `POST /api/admin/config/reset`, `PATCH /api/admin/chats/:id`, `DELETE /api/admin/chats/:id/messages/:messageId`, and mandatory `API_AUTH_TOKEN` guard on `/api/admin/*` reads.
- **Phase 02 (`ADMIN-03` Core, `ADMIN-04`):** Standalone `admin/` Control Panel (`admin/index.html`, `admin/styles.css`, `admin/app.js`) with Token Login Gate, DB Health pill, Overview metrics, dynamic schema-driven `Global App Config` & `Pages (Auto-Synced)` editors, and `vite.config.ts` `/admin` dev middleware + `dist/admin` exclusion.
- Dynamic page discovery via `scripts/sync-pages.ts` -> `src/generated/pages.manifest.gen.ts`.
- Multi-DB persistence (`node:sqlite`, `pg`, `@neondatabase/serverless`, Cloudflare `D1`, `KV`, `memory`) via `sqlStateStore.ts`.

- **Phase 03 (`ADMIN-03` Live Data & Tests):** Supabase-style `Live Data` tables (`Chats`, `Messages`, `Workspace Tasks` full CRUD), `JSON Inspector` (export & raw patch apply), Light/Dark theme toggle (`localStorage`), and `scripts/adminApp.test.ts` wired into `npm test`.

- **Phase 04 (`ADMIN-06`):** `README.md`, `docs/api/http-and-edge-api.md`, `docs/architecture/codebase-structure.md`, and `notes/**` synced; `Baseline 28` frozen.

## 2. Features Remaining
- *None (`4 / 4` phases complete; `Baseline 28` frozen).*
