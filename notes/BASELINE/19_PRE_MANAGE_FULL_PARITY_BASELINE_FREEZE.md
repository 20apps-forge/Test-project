# Baseline 19 — Pre-`MANAGE-FULL-PARITY-UPDATE` Forensic Baseline Freeze

> **Status:** **ACTIVE AUTHORITATIVE PRE-UPDATE BASELINE**  
> **Freeze Timestamp:** `2026-12-03T17:38:00-08:00`  
> **Matched Forensic Audit Report:** [`notes/017-MANAGE-FULL-PROJECT-PARITY-FORENSIC-AUDIT-REPORT.md`](../017-MANAGE-FULL-PROJECT-PARITY-FORENSIC-AUDIT-REPORT.md)  
> **Matched Update Track:** [`notes/MANAGE-FULL-PARITY-UPDATE/`](../MANAGE-FULL-PARITY-UPDATE/README.md) (`Phase 01` – `Phase 02`, `0 / 2` Completed)

---

## 1. Purpose of Baseline 19
Baseline 19 freezes the exact state of the repository immediately after the deep forensic audit of `/manage/` (`notes/017-MANAGE-FULL-PROJECT-PARITY-FORENSIC-AUDIT-REPORT.md`) and immediately before starting **`MANAGE-FULL-PARITY-UPDATE` (`Phase 01` & `Phase 02`)**.

Every finding (`MP-01`–`MP-05`), line number, and code block in `notes/MANAGE-FULL-PARITY-UPDATE/001..006` is 100% locked against this baseline so there is zero confusion during step-by-step phase execution.

---

## 2. Verified Working Architecture at Baseline 19

| Subsystem | Authoritative Files | Verified Baseline 19 Status |
| :--- | :--- | :--- |
| **Installed Page Packages (`5` packages)** | `src/pages/entry/{ChatsPage,InstagramEntryPage,WorkspacePage}/{page.manifest.json,Page.tsx}`, `src/pages/trg/{SupportPage,windowsLight}/{page.manifest.json,Page.tsx}` | All 5 page packages (`facebook-messenger`, `instagram-direct`, `workspace-control`, `support-center`, `windows-light-page`) have valid `schemaVersion: 1`, `group`, `folderName`, `routeIds`, `meta`, `assets`, and `config.pageId === pageId`. |
| **Page Registry Codegen** | `scripts/sync-pages.ts` (L1–192), `src/generated/pages.manifest.gen.ts` (L1–743), `src/generated/pages.ui.gen.ts` (L1–21) | Scans `src/pages/{entry,trg}/*`, checks `page.manifest.json` + `Page.tsx` existence, validates `group` + `folderName` directory match, and generates pure-JSON manifest registries + React component maps. |
| **Manifest & Config Validator** | `src/core/pageManifest.ts` (L1–303) | `resolveConfigFromShape()` and `validateConfigPatchAgainstShape()` support primitive leaves, nested plain objects, and JSON arrays. (`validatePageManifest()` at L236–302 is queued for `MP-01` schema parity hardening in `Phase 01`). |
| **Global Config & Routing** | `src/App.Config.ts` (L1–950), `src/runner/entryRouting.tsx` (L1–156), `src/trgCore/trgRouting.ts` (L1–199), `src/trgCore/TrgPageRenderer.tsx` (L1–63) | Typed `ENTRY_PAGE_IDS`, `PROVIDER_ENTRY_PAGE_IDS`, `TRG_PAGE_IDS`, `TRG_ROUTE_IDS`, `PAGES_CONFIG`, `GLOBAL_APP_CONFIG`, URL overrides, and timed auto-routing. (`pagesConfig` prop types in `entryRouting.tsx` L88–91 and `TrgPageRenderer.tsx` L15–18 are queued for `MP-05` widening in `Phase 01`). |
| **Multi-DB (`db0`) Persistence** | `src/core/db/schema.ts` (L1–79), `src/core/db/sqlStateStore.ts` (L1–831), `src/core/db/nodeDbAdapter.ts`, `functions/api/{[[path]],edgeDbAdapter,kvStateStore}.ts` | `6` SQL tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`) working across `node:sqlite`, PostgreSQL (`pg.Pool`), Neon Serverless, Cloudflare D1, and KV fallback. (`resolvePageGroup()` in `sqlStateStore.ts` L28, L93–95 is queued for `MP-04` dynamic manifest parity in `Phase 01`). |
| **`/manage/` Standalone Browser Tool & Docs** | `manage/index.html`, `manage/app.js` (L1–694), `manage/zip.js` (L1–154), `manage/AGENTS.md`, `manage/agent-index.json`, `manage/schema/*`, `manage/docs/*` | Browser-only ZIP/folder parser, manifest inspector, flat config editor, asset previewer, codegen regenerator, and clean project ZIP exporter. (`installPageEntries()` / `parseManifestsFromSessionFiles()` in `manage/app.js` and `manage/docs/{01,04,06}` are queued for `MP-02`, `MP-03`, `MP-05` in `Phase 02`). |

---

## 3. Exact Findings Locked Against Baseline 19 (`MP-01` – `MP-05`)

| ID | Severity | Target Phase | Summary of Baseline 19 Discrepancy |
| :--- | :--- | :--- | :--- |
| **`MP-01`** | **High** | **Phase 01** | `validatePageManifest()` in `src/core/pageManifest.ts` (L236–302) does not enforce `ID_RE` (`^[a-zA-Z0-9][a-zA-Z0-9-]*$`), `FOLDER_RE` (`^[a-zA-Z0-9][a-zA-Z0-9_-]*$`), `routeIds.length > 0` (`minItems: 1`), intra-manifest unique `routeIds` (`uniqueItems: true`), or `config.pageId === pageId` required by `manage/schema/page.manifest.schema.json` and `manage/app.js`. |
| **`MP-02`** | **High** | **Phase 02** | `installPageEntries()` (L553–597) and `parseManifestsFromSessionFiles()` (L140–162) in `manage/app.js` only check `page.manifest.json` and do not check `Page.tsx` existence required by `manage/schema/zip-package.schema.json` (`"requiredFiles": ["page.manifest.json", "Page.tsx"]`) and `scripts/sync-pages.ts` (L38–42). |
| **`MP-03`** | **Medium** | **Phase 02** | `installPageEntries()` (L575–590) and `regenerateCodegenFiles()` (L166–184) in `manage/app.js` check duplicate `pageId` and `routeIds`, but do not check duplicate `(group, folderName)` collisions, allowing silent folder overwrite in `session.files`. |
| **`MP-04`** | **Medium** | **Phase 01 & 02** | `resolvePageGroup()` in `src/core/db/sqlStateStore.ts` (L28, L93–95) checks only static `ENTRY_PAGE_IDS` instead of `INSTALLED_ENTRY_PAGE_IDS` / `PAGE_MANIFESTS`, causing newly installed `entry` pages to be stored in `page_configs` with `page_group = 'trg'`. |
| **`MP-05`** | **Low** | **Phase 01 & 02** | `EntryPageRendererProps.pagesConfig` (`src/runner/entryRouting.tsx` L88–91) and `TrgPageRendererProps.pagesConfig` (`src/trgCore/TrgPageRenderer.tsx` L15–18) use narrow `Pick<AppPagesConfig, ...>` types instead of `Partial<AppPagesConfig>`, and `manage/docs/{01,04,06}` use `npm run sync:pages` instead of `npm run pages:sync`. |

---

## 4. Explicitly Labeled Demo-Only Controls (`DEMO-01`–`DEMO-05`)
1. **`DEMO-01`:** Audio & Video call buttons (`ChatArea.tsx` L143–159, `InstagramEntryPage/Page.tsx` L316–333) — labeled `(Demo — logs a simulated call message)`.
2. **`DEMO-02`:** Composer media/sticker/GIF buttons (`ChatComposer.tsx` L58–103, `InstagramEntryPage/Page.tsx` L410–418) — labeled `(Demo — inserts a text placeholder)`.
3. **`DEMO-03`:** `TopNav` center navigation tabs (`TopNav.tsx`) — visual Messenger desktop header tabs.
4. **`DEMO-04`:** `WindowsLightPage` mockup (`src/pages/trg/windowsLight/Page.tsx`) — DemoDesk Light target mockup with real decision logging (`onDecision`) to Workspace Tasks.
5. **`DEMO-05`:** `SupportPage` static help topic cards (`src/trgCore/trgRouting.ts` L42–137, `src/pages/trg/SupportPage/Page.tsx` L174–189) — informational cards paired with the real persistent Support Ticket form.
