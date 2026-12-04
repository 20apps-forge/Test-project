# `005` — Actual Implementation Status (`MANAGE-FULL-PARITY-UPDATE`)

> **Authoritative Baseline:** [`notes/BASELINE/19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md`](../BASELINE/19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md)  
> **Completed Phases:** **`2 / 2` Phases** (`Phase 01` & `Phase 02` Completed; `0` Pending)

---

## 1. Currently Working Real Features (Verified After Phase 02 — 100% Complete)

| Feature Area | Source Files | Actual Working Status |
| :--- | :--- | :--- |
| **Multi-Provider Entry Surfaces (`3` packages)** | `src/pages/entry/{ChatsPage,InstagramEntryPage,WorkspacePage}/{Page.tsx,page.manifest.json}`, `src/runner/entryRouting.tsx` | **100% Working:** Facebook Messenger (`facebook-messenger`), Instagram Direct (`instagram-direct`), and Task & Workspace Control (`workspace-control`) with URL query sync, timed entry popups, search, filters, mute toggles, real-time message send/like persistence, and dynamic `Partial<AppPagesConfig>` prop typing (`MP-05` Phase 01). |
| **Target Support & Mockup Surfaces (`2` packages, `4` routes)** | `src/pages/trg/{SupportPage,windowsLight}/{Page.tsx,page.manifest.json}`, `src/trgCore/{trgRouting.ts,TrgPageRenderer.tsx}` | **100% Working:** `support-help`, `support-privacy`, `support-account` (`SupportPage` with persistent ticket logging to Workspace Tasks) and `windows-light` (`WindowsLightPage` with configurable background, 2 trgPopups, 2 notices, Confirm/Decline task logging, and dynamic `Partial<AppPagesConfig>` prop typing `MP-05` Phase 01). |
| **Option-01 (`db0`) Multi-Database Persistence** | `src/core/db/{schema,sqlStateStore,nodeDbAdapter}.ts`, `functions/api/{[[path]],edgeDbAdapter,kvStateStore}.ts` | **100% Working:** `app_config`, `page_configs` (with dynamic `INSTALLED_ENTRY_PAGE_IDS` / `PAGE_MANIFESTS` `page_group` resolution `MP-04` Phase 01 & synced `manage/schema/db-page-configs.schema.md` Phase 02), `chats`, `chat_messages`, `workspace_tasks`, and `profile_state` persisted across Node SQLite (`node:sqlite`), PostgreSQL (`pg.Pool`), Neon Serverless, Cloudflare D1, and Cloudflare KV fallback. |
| **Manifest & Config Validator (`pageManifest.ts`)** | `src/core/pageManifest.ts`, `scripts/sync-pages.ts` | **100% Working (`MP-01` Phase 01 Completed):** Enforces `VALID_PAGE_ID_RE`, `VALID_FOLDER_NAME_RE`, `routeIds.length > 0`, intra-manifest unique `routeIds`, and `config.pageId === pageId` in 100% parity with `manage/schema/page.manifest.schema.json`. |
| **Hybrid USA Girls Profile Engine** | `src/data/profileGenerator.ts`, `src/core/apiEngine.ts`, `src/pages/entry/WorkspacePage/Page.tsx` | **100% Working:** `auto` (`randomuser.me` + offline fallback), `builtin` (12 local avatar assets), and `default` modes across `direct` or `all` chat scopes. |
| **Standalone `/manage/` Page Package Manager & Docs** | `manage/index.html`, `manage/app.js`, `manage/zip.js`, `manage/schema/*`, `manage/docs/*`, `manage/wrangler.toml`, `manage/_headers` | **100% Working (`MP-02`, `MP-03`, `MP-04`, `MP-05` Phase 02 Completed):** Browser-only ZIP/folder loader with required `Page.tsx` check, duplicate `(group, folderName)` collision guard, safe JSON parse error handling, flat config editor (primitives + arrays), asset gallery, in-memory `pages.{manifest,ui}.gen.ts` codegen, clean ZIP exporter (`manage/` excluded), and 100% synced docs/schemas. |

---

## 2. Explicitly Labeled Demo-Only UI Controls (`DEMO-01`–`DEMO-05`)
1. **`DEMO-01`:** Audio & Video call buttons (`ChatArea.tsx` L143–159, `InstagramEntryPage/Page.tsx` L316–333) — labeled `(Demo — logs a simulated call message)`.
2. **`DEMO-02`:** Composer attachment buttons (`ChatComposer.tsx` L58–103, `InstagramEntryPage/Page.tsx` L410–418) — labeled `(Demo — inserts a text placeholder)`.
3. **`DEMO-03`:** `TopNav` center navigation tabs (`TopNav.tsx`) — visual Messenger header chrome.
4. **`DEMO-04`:** `WindowsLightPage` mockup (`src/pages/trg/windowsLight/Page.tsx`) — DemoDesk Light mockup target page with real decision logging (`onDecision`).
5. **`DEMO-05`:** `SupportPage` static help topic cards (`src/trgCore/trgRouting.ts` L42–137, `SupportPage/Page.tsx` L174–189) — static topic cards paired with the real persistent Support Ticket form.

---

## 3. Completed Parity Fixes (`5 / 5` Completed, `0` Pending)

| Item | Target Phase | Current Status | Completed Implementation Summary |
| :--- | :--- | :--- | :--- |
| **`MP-01` — `validatePageManifest()` Full Schema Parity** | **Phase 01** | **`COMPLETED`** | Enforced `VALID_PAGE_ID_RE`, `VALID_FOLDER_NAME_RE`, `routeIds.length > 0`, unique `routeIds`, and `config.pageId === pageId` in `src/core/pageManifest.ts`. |
| **`MP-04` — Dynamic `resolvePageGroup()` & DB Schema Doc** | **Phase 01 & 02** | **`COMPLETED`** | Included `INSTALLED_ENTRY_PAGE_IDS` & `PAGE_MANIFESTS[pageId]?.group === 'entry'` in `src/core/db/sqlStateStore.ts` and synced `manage/schema/db-page-configs.schema.md`. |
| **`MP-05` — Renderer `pagesConfig` Prop Types & CLI Docs Sync** | **Phase 01 & 02** | **`COMPLETED`** | Widened `pagesConfig` to `Partial<AppPagesConfig>` in `entryRouting.tsx` & `TrgPageRenderer.tsx`; standardized `npm run pages:sync` across `manage/docs/{01,04,06}*.md`. |
| **`MP-02` — `/manage/` Required `Page.tsx` Check** | **Phase 02** | **`COMPLETED`** | Enforced `Page.tsx` presence in `installPageEntries()` and `parseManifestsFromSessionFiles()` in `manage/app.js` (+ safe JSON parse handling). |
| **`MP-03` — `/manage/` Duplicate `(group, folderName)` Guard** | **Phase 02** | **`COMPLETED`** | Added duplicate `(group, folderName)` collision rejection in `installPageEntries()` and `regenerateCodegenFiles()` in `manage/app.js`. |
