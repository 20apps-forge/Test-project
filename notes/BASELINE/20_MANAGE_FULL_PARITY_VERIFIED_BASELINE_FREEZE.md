# Baseline 20 — Post-`MANAGE-FULL-PARITY-UPDATE` Verified Baseline Freeze

> **Status:** **ACTIVE AUTHORITATIVE CONTINUATION BASELINE**  
> **Freeze Timestamp:** `2026-12-03T17:53:00-08:00`  
> **Supersedes:** [`19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md`](./19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md)  
> **Verified Against:** Live Source Code, Codegen, Unit/Integration Tests, TypeScript Lint, Production Vite Build, Cloudflare Pages Worker Build, and `/manage/` Isolation Checks  
> **Completed Update Track:** [`notes/MANAGE-FULL-PARITY-UPDATE/`](../MANAGE-FULL-PARITY-UPDATE/README.md) (`Phase 01` – `Phase 02`, **`2 / 2` Completed**, **`5 / 5` Findings Resolved**)

---

## 1. Purpose of Baseline 20
Baseline 20 freezes the exact, live-verified state of the entire repository immediately after completing **`MANAGE-FULL-PARITY-UPDATE` (`Phase 01` & `Phase 02`)**.

All `5 / 5` parity findings (`MP-01`–`MP-05`) originally reported in [`notes/017-MANAGE-FULL-PROJECT-PARITY-FORENSIC-AUDIT-REPORT.md`](../017-MANAGE-FULL-PROJECT-PARITY-FORENSIC-AUDIT-REPORT.md) are resolved and verified against live source files, automated tests, and production builds. Any future feature, bugfix, or page-package update should treat **Baseline 20** as the single clean starting point.

---

## 2. Live Verification Gate Proof (Executed `2026-12-03T17:52–17:53`)

| Verification Check | Exact Command | Verified Live Result |
| :--- | :--- | :--- |
| **Page Registry Codegen** | `npm run pages:sync` | **PASS** — `[pages:sync] Generated registries for 3 entry + 2 trg pages.` |
| **Automated Test Suite** | `npm test` | **PASS** — **`70 / 70` tests passing** (`0` fail, `0` skipped) across **`14` test files** (`3610.94ms`) |
| **TypeScript Lint (App + Functions)** | `npm run lint` (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit`) | **PASS** — **`0` TypeScript errors** |
| **Production Vite Client Build** | `npm run build` | **PASS** — `1729` modules transformed in `523ms`; **`22` clean files** in `dist/` |
| **Cloudflare Pages + Worker Build** | `npm run cf:build` | **PASS** — `vite build` (`525ms`) + `wrangler pages functions build` (`Compiled Worker successfully`) |
| **Cloudflare Worker Runtime Purity** | `grep -rnE "from ['\"]node:\|require\(['\"]node:\|from ['\"]react" .wrangler/functions-dist` | **PASS** — **`0` `node:` imports** and **`0` React leaks** in `.wrangler/functions-dist` |
| **Standalone `/manage/` JS Syntax** | `node --check manage/app.js && node --check manage/zip.js` | **PASS** — Exit code `0` (valid syntax) |
| **Strict `/manage/` Runtime Isolation** | `grep -rnE "manage/" src server.ts functions` + `ls -d dist/manage .wrangler/functions-dist/manage` | **PASS** — **`0` runtime imports** from `manage/` (only a JSDoc comment at `src/core/pageManifest.ts:236`) and **`manage/` excluded** from `dist/` & `.wrangler/functions-dist/` |

---

## 3. Verified Subsystem Architecture at Baseline 20

| Subsystem | Authoritative Files & Verified Line Counts | Verified Baseline 20 Status |
| :--- | :--- | :--- |
| **Installed Page Packages (`5` packages)** | `src/pages/entry/{ChatsPage,InstagramEntryPage,WorkspacePage}/{page.manifest.json,Page.tsx}`, `src/pages/trg/{SupportPage,windowsLight}/{page.manifest.json,Page.tsx}` | `3` entry packages (`facebook-messenger`, `instagram-direct`, `workspace-control`) + `2` target packages (`support-center`, `windows-light-page`). Every package has valid `page.manifest.json`, `Page.tsx`, and `config.pageId === pageId`. |
| **Page Registry Codegen** | `scripts/sync-pages.ts` (`191` lines), `src/generated/pages.manifest.gen.ts` (`742` lines), `src/generated/pages.ui.gen.ts` (`20` lines) | Scans `src/pages/{entry,trg}/*`, requires both `page.manifest.json` & `Page.tsx`, validates `group` + `folderName`, and generates pure-JSON manifests and UI maps. |
| **Manifest & Config Validator** | `src/core/pageManifest.ts` (`328` lines) | `validatePageManifest()` (L238–327) enforces `VALID_PAGE_ID_RE` (L38, untrimmed), `VALID_FOLDER_NAME_RE` (L233), `routeIds.length > 0`, unique `routeIds` (`seenRouteIds`, L274–282), and `raw.config.pageId === raw.pageId` (L317–320) — 100% parity with `manage/schema/page.manifest.schema.json`. |
| **Global Config & Renderers** | `src/App.Config.ts` (`949` lines), `src/runner/entryRouting.tsx` (`151` lines), `src/trgCore/TrgPageRenderer.tsx` (`56` lines) | `EntryPageRendererProps.pagesConfig` (`entryRouting.tsx:87`) and `TrgPageRendererProps.pagesConfig` (`TrgPageRenderer.tsx:12`) use `Partial<AppPagesConfig>`, supporting dynamically installed pages without static `Pick` narrowing. |
| **Multi-DB (`db0`) Persistence** | `src/core/db/schema.ts`, `src/core/db/sqlStateStore.ts` (`840` lines), `src/core/db/nodeDbAdapter.ts`, `functions/api/{[[path]],edgeDbAdapter,kvStateStore}.ts` | `sqlStateStore.ts` imports `INSTALLED_ENTRY_PAGE_IDS` & `PAGE_MANIFESTS` (L23–34) and resolves `page_configs.page_group` dynamically via `resolvePageGroup(pageId)` (L100–109, called at L402 & L585) across SQLite, PostgreSQL, Neon, D1, and KV fallback. |
| **`/manage/` Browser Page Manager & Docs** | `manage/app.js` (`736` lines), `manage/zip.js` (`153` lines), `manage/index.html`, `manage/schema/*`, `manage/docs/*`, `manage/AGENTS.md`, `manage/agent-index.json` | Enforces `Page.tsx` presence in `parseManifestsFromSessionFiles()` (L145–147) and `installPageEntries()` (L581–583), safe `JSON.parse()` `try/catch` (L592–593), duplicate `(group, folderName)` rejection (`seenFolders`, L174–182 & install check), synced `db-page-configs.schema.md`, and canonical `npm run pages:sync` across `manage/docs/{01,04,06}*.md`. |

---

## 4. Resolution Ledger (`MP-01` – `MP-05`: `5 / 5` Closed)

| ID | Severity | Resolved In | Exact Live Verification Reference |
| :--- | :--- | :--- | :--- |
| **`MP-01`** | **High** | **Phase 01** | `src/core/pageManifest.ts` (L38, L233, L245, L256, L267, L274–282, L317–320) + `src/core/pageManifest.test.ts` |
| **`MP-02`** | **High** | **Phase 02** | `manage/app.js` (`parseManifestsFromSessionFiles` L145–147, `installPageEntries` L581–583) |
| **`MP-03`** | **Medium** | **Phase 02** | `manage/app.js` (`regenerateCodegenFiles` `seenFolders` L174–182, `installPageEntries` folder collision & `JSON.parse` `try/catch` L592–593) |
| **`MP-04`** | **Medium** | **Phase 01 & 02** | `src/core/db/sqlStateStore.ts` (L23, L32–34, L100–109) + `src/core/db/sqlStateStore.test.ts` + `manage/schema/db-page-configs.schema.md` |
| **`MP-05`** | **Low** | **Phase 01 & 02** | `src/runner/entryRouting.tsx` (L87, L132) + `src/trgCore/TrgPageRenderer.tsx` (L12, L48) + `manage/docs/{01,04,06}*.md` |

---

## 5. Active Test Inventory (`14` Files, `70 / 70` Passing)
1. `functions/api/cloudflareApi.test.ts`
2. `server.test.ts`
3. `src/App.Config.test.ts`
4. `src/components/pageConfig.test.ts`
5. `src/components/trgpages/SupportPage/trgPopup.test.ts`
6. `src/components/trgpages/windowsLight/windowsLight.test.ts`
7. `src/core/db/sqlStateStore.test.ts`
8. `src/core/pageManifest.test.ts`
9. `src/core/workspaceStore.test.ts`
10. `src/data/mockChats.test.ts`
11. `src/data/profileGenerator.test.ts`
12. `src/globalAsset/globalAsset.test.ts`
13. `src/runner/entryRouting.test.ts`
14. `src/trgCore/trgRouting.test.ts`

*(Total tracked source/runtime/tooling files across `src/`, `functions/`, `manage/`, `scripts/`: **`169` files**.)*

---

## 6. Explicitly Labeled Demo-Only Controls (`DEMO-01` – `DEMO-05`, Unchanged)
1. **`DEMO-01`:** Audio & Video call buttons (`ChatArea.tsx`, `InstagramEntryPage/Page.tsx`) — labeled `(Demo — logs a simulated call message)`.
2. **`DEMO-02`:** Composer media/sticker/GIF buttons (`ChatComposer.tsx`, `InstagramEntryPage/Page.tsx`) — labeled `(Demo — inserts a text placeholder)`.
3. **`DEMO-03`:** `TopNav` center navigation tabs (`TopNav.tsx`) — visual Messenger desktop header tabs.
4. **`DEMO-04`:** `WindowsLightPage` mockup (`src/pages/trg/windowsLight/Page.tsx`) — DemoDesk Light target mockup with real decision logging (`onDecision`) to Workspace Tasks.
5. **`DEMO-05`:** `SupportPage` static help topic cards (`src/trgCore/trgRouting.ts`, `src/pages/trg/SupportPage/Page.tsx`) — informational cards paired with the real persistent Support Ticket form.

---

## 7. Next-Update Readiness Contract
- **Open Critical / High / Medium / Low Parity Bugs:** **`0`**
- **Pending Phases Across All Recorded Tracks:** **`0`**
- **Continuation Rule:** Before modifying source code for any future feature or fix, create a new Scope Lock referencing **Baseline 20 (`notes/BASELINE/20_MANAGE_FULL_PARITY_VERIFIED_BASELINE_FREEZE.md`)** and preserve the verification gate (`npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build`).
