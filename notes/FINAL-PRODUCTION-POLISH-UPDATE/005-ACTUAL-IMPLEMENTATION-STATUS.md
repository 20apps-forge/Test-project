# `005` — Actual Implementation Status (`Baseline 15`)

---

## 1. Actually Working Features (Verified Live)
- Dual runtime Express (`server.ts`) + Cloudflare Pages Functions (`functions/api/[[path]].ts`) with `db0` multi-DB (`SQLite`, `PostgreSQL`, `Neon`, `D1`, `KV`, `memory`).
- All `F-01`–`F-09` fixes from `Baseline 14` (env flags wiring, `INSTAGRAM_ENTRY_PAGE_ID` import, `60000` ms timeout sync, `MERGE_CHAT_THREAD`, DB pool read isolation, array-safe `/manage/` editor, dynamic `TopNav` ARIA, clickable validated links, `README.md` parity).
- Standalone Cloudflare Pages deployable `manage/` with frozen `manage/schema/` and A–Z `manage/docs/` (`Baseline 15`).

---

## 2. Demo-Only Features (`DEMO-01`–`DEMO-05`)
- `DEMO-01`: Call buttons (simulated logs, labeled `(Demo)`).
- `DEMO-02`: Composer media/sticker/GIF/emoji (text placeholders, labeled `(Demo)`).
- `DEMO-03`: `TopNav` center tabs (visual state only, labeled `(Demo)`).
- `DEMO-04`: `WindowsLightPage` Lorem-Ipsum mockup + real decision logging.
- `DEMO-05`: `SupportPage` static help cards + live `/api/workspace/tasks` form.

---

## 3. Pending Production Fixes (`P-01`–`P-04`)
- **Phase 01 (Completed):** `P-01` (UI `setApiAuthToken` + `sessionStorage` wiring in `App.tsx` & `WorkspacePage/Page.tsx`), `P-04` (Node external DB `forceSyncOnRead` default in `server.ts`).
- **Phase 02 (Completed):** `P-02` (`/manage/app.js` validator & codegen parity), `P-03` (`package.json` aliases & `manage/` script alignment).
