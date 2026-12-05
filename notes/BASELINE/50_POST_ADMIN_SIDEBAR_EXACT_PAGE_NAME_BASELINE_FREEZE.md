# Baseline 50 — Post-`ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE` Verified Production Baseline Freeze

**Freeze Timestamp:** `2026-12-05T02:28:00-08:00`  
**Supersedes:** `49_PRE_ADMIN_SIDEBAR_EXACT_PAGE_NAME_BASELINE_FREEZE.md`  
**Completed Track:** `notes/ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE/` (`2 / 2` Phases Completed, `PageN-01`–`PageN-04` Resolved)  
**Status:** Active Authoritative Production Baseline Freeze

---

## 1. Executive Baseline State

All `2 / 2` phases of `ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE` (`PageN-01` through `PageN-04`) are complete and verified:
1. **`PageN-01` (`admin/src/types.ts`):** `PageManifestSummary` declares `folderName?: string;` matching the `GET /api/admin/schema` payload (`src/core/apiEngine.ts:273`).
2. **`PageN-02` (`admin/src/components/Sidebar.tsx`):** `pageItems` resolves `title: manifest?.folderName || meta?.title || pageId` so the Admin Sidebar `PAGES` list displays the exact page folder names (**`ChatsPage`**, **`InstagramEntryPage`**, **`SupportPage`**, **`windowsLight`**) instead of descriptive marketing titles (`Messenger Web UI`, `Instagram Direct Mockup`, `Messenger Help & Support ...`, `DemoDesk Light Mockup`), while preserving search filtering by `pageId`, `title` (`folderName`), `metaTitle` (`meta.title`), `description`, and `group`.
3. **`PageN-03` (`admin/src/App.tsx`):** `sectionTitle` resolves `manifest?.folderName || manifest?.meta?.title || activePageId` when a page is selected so the sticky page editor header bar displays the exact page name next to `<Badge>{activePageId}</Badge>`.
4. **`PageN-04` (`scripts/adminApp.test.ts`, `docs/`, `project/`):** Added regression test `'ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE Phases 01-02 (PageN-01..04): Sidebar and App header resolve exact page folderName (ChatsPage, InstagramEntryPage, SupportPage, windowsLight)'` in `scripts/adminApp.test.ts` and synchronized all `docs/` and `project/` references (`128 / 128` tests across `16` suites).

---

## 2. Verification Gates (`100% PASS`)

- `npm run pages:sync` — `4` pages synced (`2` entry: `ChatsPage`, `InstagramEntryPage`; `2` trg: `SupportPage`, `windowsLight`) + `14` built-in `src/globalAsset/` files (`0` drift).
- `npm test` — **`128 / 128` tests PASS** across `16` test suites (`0` failures).
- `npm run lint` — `tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit` + `npm --prefix admin run typecheck` PASS (`0` errors).
- `npm run build` & `npm run build:admin` — Public SPA (`dist/`) and Admin Control Center V2 (`admin/dist/`) compile cleanly.
- `npm run cf:build` — Cloudflare Pages Functions Worker bundle (`.wrangler/functions-dist/index.js`) compiles cleanly.
