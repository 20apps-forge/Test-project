# `005` — Actual Implementation Status (`Baseline 16`)

---

## 1. Actually Working Features (Verified Live)
- Full-stack Express + Cloudflare Pages Functions, `db0` multi-DB, UI Bearer auth token wiring, `MERGE_CHAT_THREAD`, dynamic `TopNav` ARIA, clickable links, standalone Cloudflare-ready `/manage/`, and `package.json` script aliases.

## 2. Demo-Only Features (`DEMO-01`–`DEMO-05`)
- `DEMO-01`–`DEMO-05` remain intentionally simulated/static and labeled `(Demo)`.

## 3. Pending `/manage/` Schema Parity Fixes (`MS-01`–`MS-03`)
- **Phase 01 (Completed):** `MS-01` (`config.pageId === pageId` in `manage/app.js`), `MS-02` (array config support in `src/core/pageManifest.ts`), `MS-03` (`"workspace-control"` fix + `db-page-configs.schema.md`).
