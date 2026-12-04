# `005` — Actual Implementation Status Tracker (`PRODUCTION-HARDENING-024-UPDATE`)

**Baseline:** `Baseline 35` (`7949e78`) → **Completed at `Baseline 36`**

---

## 1. Actually Working in Production Right Now (`Baseline 36`)

- **Public Read-Only SPA (`src/`):** `ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`, `GET /api/config` (`ETag`/`304`), `GET /api/chats`, `GET /api/chats/:id/messages`, URL query overrides + `popstate` sync (dead `ChatComposer.tsx` & empty `WorkspacePage` asset dirs removed).
- **Admin Control Center V2 (`admin/`):** React 19 + Vite 8 + Tailwind CSS v4 SPA with Auth Gate, Overview cards, Schema-driven Config editors (with `jsonDraft` reset/rollback sync), Live Split Preview (`1440px`/`390px`), Config History & 1-click Rollback UI, **USA Girls Profile Generator (`default`/`auto`/`builtin`)**, **Full Chats (`hasBlueDot`) & Tasks (`title`/`priority`/`details`/`linkedChatId`) CRUD**, JSON Inspector, Cloudflare Pages config (`wrangler.toml`, `public/_headers`), and root `npm run lint` typecheck coverage (`lint:admin`).
- **Dual Backend & Multi-DB (`server.ts`, `functions/api/[[path]].ts`, `src/core/db/`):** Node Express + Cloudflare Pages Functions sharing `apiEngine.ts`, with `node:sqlite`, `pg`, `@neondatabase/serverless`, Cloudflare `D1`, `APP_STATE_KV`, and `memory` fallback — including persistent `config_history` (up to 10 snapshots) in SQL/D1 (`Phase 01`).
- **Public Write Isolation:** All `/api/config` `PATCH`, `/api/chats/*` mutations, `/api/chats/profiles`, and `/api/workspace/tasks*` return `403 ADMIN_ONLY`.

---

## 2. Features Added / Fixed Per Phase (`4 / 4` Completed)

| Phase | Feature / Fix | Status |
| :--- | :--- | :---: |
| **Phase 01** | Persistent `config_history` table & load/save/D1-batch support in `schema.ts` + `sqlStateStore.ts` (`AUDIT-01`) | `Completed` |
| **Phase 02** | USA Girls Profile Manager UI (`POST /api/admin/chats/profiles`) in `admin/` (`AUDIT-02`) | `Completed` |
| **Phase 02** | Full Task (`title`, `priority`, `details`, `linkedChatId`) & Chat (`hasBlueDot`) controls in `admin/` (`AUDIT-03`) | `Completed` |
| **Phase 02** | `ConfigSection` `jsonDraft` + `jsonErr` sync on `Reset Defaults` / `Rollback` (`AUDIT-04`) | `Completed` |
| **Phase 03** | Removal of unused `ChatComposer.tsx` & orphaned `WorkspacePage` asset dirs; root `lint`/`build` includes `admin/` (`AUDIT-05`, `AUDIT-07`) | `Completed` |
| **Phase 04** | Full `docs/`, `notes/` manifests, `project/changelog/` sync & `Baseline 36` freeze (`AUDIT-06`, `AUDIT-08`) | `Completed` |

---

## 3. Intentionally Non-Persisted / Demo-Only Controls (`AUDIT-06`)

- `TopNav.tsx` (`Video`, `Friends`, `Marketplace`, `Gaming` tabs): Local React tab highlight only (intentional Messenger UI mock).
- `windowsLight/Page.tsx` (`allow` / `deny` dialog buttons): Local `actionFeedback` banner only (intentional read-only public target page).
