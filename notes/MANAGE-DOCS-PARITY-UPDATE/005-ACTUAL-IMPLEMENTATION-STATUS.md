# `005` — Actual Implementation Status (`MANAGE-DOCS-PARITY-UPDATE`)

> **Baseline:** [`notes/BASELINE/17_MANAGE_DOCS_AUDIT_BASELINE_FREEZE.md`](../BASELINE/17_MANAGE_DOCS_AUDIT_BASELINE_FREEZE.md)

---

## 1. Actually Working Features (Verified Live on `main`)
- **Manifest & Codegen Pipeline:** `src/pages/{entry,trg}/*/page.manifest.json` -> `scripts/sync-pages.ts` (with `group` + `folderName` parity enforcement) -> `src/generated/pages.{manifest,ui}.gen.ts`.
- **Database (`db0`) Persistence:** `app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state` across `node:sqlite`, PostgreSQL (`pg.Pool`), Cloudflare D1, and KV fallback.
- **Standalone `/manage/` UI (`manage/app.js`):** ZIP import/export, manifest validation (`config.pageId === pageId`, `group` + `folderName` path parity), and array-safe flat config editor.
- **`/manage/` Docs & Schemas (`MD-01`–`MD-04` Resolved in Phase 01):** `100%` aligned with `src/App.Config.ts`, `src/trgCore/TrgPageRenderer.tsx`, `src/trgCore/trgRouting.ts`, and `scripts/sync-pages.ts`.

## 2. Demo-Only UI Features (`DEMO-01`–`DEMO-05`, Intentionally Labeled `(Demo)`)
- **`DEMO-01`:** Call buttons (`ChatArea.tsx`, `InstagramEntryPage/Page.tsx`).
- **`DEMO-02`:** Composer media placeholders (`ChatComposer.tsx`, `InstagramEntryPage/Page.tsx`).
- **`DEMO-03`:** `TopNav` center tabs (`TopNav.tsx`).
- **`DEMO-04`:** `WindowsLightPage` mockup (`src/pages/trg/windowsLight/Page.tsx`).
- **`DEMO-05`:** `SupportPage` static help cards (`trgRouting.ts`, `SupportPage/Page.tsx`).

## 3. Pending Fixes
- **None (`0` remaining in `MANAGE-DOCS-PARITY-UPDATE`).**
