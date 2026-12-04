# `005` — Actual Implementation Status (`MANAGE-DOCS-PARITY-UPDATE`)

> **Baseline:** [`notes/BASELINE/17_MANAGE_DOCS_AUDIT_BASELINE_FREEZE.md`](../BASELINE/17_MANAGE_DOCS_AUDIT_BASELINE_FREEZE.md)

---

## 1. Actually Working Features (Verified Live on `main`)
- **Manifest & Codegen Pipeline:** `src/pages/{entry,trg}/*/page.manifest.json` -> `scripts/sync-pages.ts` -> `src/generated/pages.{manifest,ui}.gen.ts`.
- **Database (`db0`) Persistence:** `app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state` across `node:sqlite`, PostgreSQL (`pg.Pool`), Cloudflare D1, and KV fallback.
- **Standalone `/manage/` UI (`manage/app.js`):** ZIP import/export, manifest validation (`config.pageId === pageId`, `group` + `folderName` path parity), and array-safe flat config editor.

## 2. Demo-Only UI Features (`DEMO-01`–`DEMO-05`, Intentionally Labeled `(Demo)`)
- **`DEMO-01`:** Call buttons (`ChatArea.tsx`, `InstagramEntryPage/Page.tsx`).
- **`DEMO-02`:** Composer media placeholders (`ChatComposer.tsx`, `InstagramEntryPage/Page.tsx`).
- **`DEMO-03`:** `TopNav` center tabs (`TopNav.tsx`).
- **`DEMO-04`:** `WindowsLightPage` mockup (`src/pages/trg/windowsLight/Page.tsx`).
- **`DEMO-05`:** `SupportPage` static help cards (`trgRouting.ts`, `SupportPage/Page.tsx`).

## 3. Pending Fixes (`Phase 01` — `0 / 4` Applied)
- `MD-01`: `manage/schema/trg-page.props.schema.md` (`onLogAction` -> `onDecision`).
- `MD-02`: `manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md` (`DEFAULT_GLOBAL_APP_CONFIG` / `ProviderEntryPageId` -> `PROVIDER_ENTRY_PAGE_IDS`, `PAGES_CONFIG`, `GLOBAL_APP_CONFIG.pages`).
- `MD-03`: `manage/docs/03-CREATE-TRG-PAGE-GUIDE.md` (`TrgPageId` -> `TRG_PAGE_IDS` / `TRG_ROUTE_IDS` in `src/App.Config.ts` & `TrgPageId` in `src/trgCore/trgRouting.ts`).
- `MD-04`: `scripts/sync-pages.ts` (`folderName !== folderName` parity check).
