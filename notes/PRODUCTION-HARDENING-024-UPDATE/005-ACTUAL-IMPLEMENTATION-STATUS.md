# `005` — Actual Implementation Status Tracker (`PRODUCTION-HARDENING-024-UPDATE`)

**Baseline:** `Baseline 35` (`7949e78`)

---

## 1. Actually Working in Production Right Now (`Baseline 35`)

- **Public Read-Only SPA (`src/`):** `ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`, `GET /api/config` (`ETag`/`304`), `GET /api/chats`, `GET /api/chats/:id/messages`, URL query overrides + `popstate` sync.
- **Admin Control Center V2 (`admin/`):** React 19 + Vite 8 + Tailwind CSS v4 SPA with Auth Gate, Overview cards, Schema-driven Config editors, Live Split Preview (`1440px`/`390px`), Config History & 1-click Rollback UI, Chats/Messages/Tasks basic CRUD, JSON Inspector, and Cloudflare Pages config (`wrangler.toml`, `public/_headers`).
- **Dual Backend & Multi-DB (`server.ts`, `functions/api/[[path]].ts`, `src/core/db/`):** Node Express + Cloudflare Pages Functions sharing `apiEngine.ts`, with `node:sqlite`, `pg`, `@neondatabase/serverless`, Cloudflare `D1`, `APP_STATE_KV`, and `memory` fallback.
- **Public Write Isolation:** All `/api/config` `PATCH`, `/api/chats/*` mutations, `/api/chats/profiles`, and `/api/workspace/tasks*` return `403 ADMIN_ONLY`.

---

## 2. Features Added / Fixed Per Phase (Pending Execution)

| Phase | Feature / Fix | Status |
| :--- | :--- | :---: |
| **Phase 01** | Persistent `config_history` table & load/save/D1-batch support in `schema.ts` + `sqlStateStore.ts` | `Pending` |
| **Phase 02** | USA Girls Profile Manager UI (`POST /api/admin/chats/profiles`) in `admin/` | `Pending` |
| **Phase 02** | Full Task (`title`, `priority`, `details`, `linkedChatId`) & Chat (`hasBlueDot`) controls in `admin/` | `Pending` |
| **Phase 02** | `ConfigSection` `jsonDraft` + `jsonErr` sync on `Reset Defaults` / `Rollback` | `Pending` |
| **Phase 03** | Removal of unused `ChatComposer.tsx` & orphaned `WorkspacePage` asset dirs; root `lint`/`build` includes `admin/` | `Pending` |
| **Phase 04** | Full `docs/`, `notes/003`, `notes/005`, `project/changelog/` sync & `Baseline 36` freeze | `Pending` |

---

## 3. Intentionally Non-Persisted / Demo-Only Controls (`AUDIT-06`)

- `TopNav.tsx` (`Video`, `Friends`, `Marketplace`, `Gaming` tabs): Local React tab highlight only (intentional Messenger UI mock).
- `windowsLight/Page.tsx` (`allow` / `deny` dialog buttons): Local `actionFeedback` banner only (intentional read-only public target page).
