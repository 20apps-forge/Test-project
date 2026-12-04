# `005` — Actual Implementation Status (`Baseline 13`)

---

## 1. Actually Working Features (Verified Live in Source)
- **Dual Runtime Server & Edge API:** `server.ts` (Express) + `functions/api/[[path]].ts` (Cloudflare Pages Functions) via `createApiEngine` (`src/core/apiEngine.ts`).
- **Multi-DB Persistence (`db0` + KV):** `node:sqlite`, `pg.Pool`, `@neondatabase/serverless`, Cloudflare `D1` (`d1.batch`), Cloudflare `KV`, and in-memory fallback.
- **Chat & Thread Operations:** List/filter chats, mark read, toggle mute, fetch/send messages, regenerate/fetch USA Girls profiles (`randomuser.me` + 10,000-name deterministic engine + 12 local avatars).
- **Workspace Tasks & Runtime Config:** Full CRUD `/api/workspace/tasks` and live `GET`/`PATCH /api/config`.
- **Modular Page Packages & Codegen:** `src/pages/{entry,trg}/<Page>/` compiled by `scripts/sync-pages.ts` into `pages.manifest.gen.ts` & `pages.ui.gen.ts`, plus dev-only `/manage/` ZIP/manifest editor.

---

## 2. Demo-Only Features (`DEMO-01`–`DEMO-05`)
- `DEMO-01`: Voice & video call buttons (simulated call log messages, labeled `(Demo)`).
- `DEMO-02`: Composer media/sticker/GIF/emoji buttons (text placeholders, labeled `(Demo)`).
- `DEMO-03`: `TopNav` center tabs (`Video`, `Friends`, `Marketplace`, `Gaming` — visual tab toggle only, labeled `(Demo)`).
- `DEMO-04`: `WindowsLightPage` mockup target view (Lorem-Ipsum content + real workspace decision logging).
- `DEMO-05`: `SupportPage` static help topic cards (paired with real `/api/workspace/tasks` form).

---

## 3. Pending Production Fixes (`F-01`–`F-09`)
- **Phase 01 (Completed):** `F-01` (env flags wiring in `server.ts`, `[[path]].ts`, `.env.example`, `wrangler.toml`), `F-02` (`INSTAGRAM_ENTRY_PAGE_ID` import in `entryRouting.tsx`), `F-03` (`apiTimeoutMs` `60000` ms sync in `App.Config.ts`).
- **Phase 02 (Completed):** `F-04` (`MERGE_CHAT_THREAD` in `workspaceStore.ts` & `App.tsx`), `F-05` (`/manage/app.js` array-safe config & `blur`/`Enter`/`Escape` guard), `F-07` (`nodeDbAdapter.ts` & `edgeDbAdapter.ts` read/tx isolation).
- **Phase 03 (Completed):** `F-06` (`TopNav` dynamic `aria-label`), `F-08` (`ChatInfoPanel` validated clickable links), `F-09` (`README.md` architecture table parity).
