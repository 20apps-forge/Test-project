# 002 — Phase Roadmap (`ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE`)

**Baseline Reference:** `Baseline 49` (`notes/BASELINE/49_PRE_ADMIN_SIDEBAR_EXACT_PAGE_NAME_BASELINE_FREEZE.md`)  
**Total Phases:** `2` (`Phase 01` – `Phase 02`)

---

## Phase 01 — Admin Control Center V2 Exact Page Name Resolution (`PageN-01`, `PageN-02`, `PageN-03`)

### 1. Goal & Scope Lock
Update the Admin Control Center V2 (`admin/src/`) so that the `PAGES` section in the left Sidebar (`admin/src/components/Sidebar.tsx`) and the sticky Page Editor Header (`admin/src/App.tsx`) display the exact page folder name (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`) from `manifest.folderName`, while preserving search filtering by `folderName`, `pageId`, `meta.title`, `description`, and `group`.

- **Scope-Locked Files:**
  1. `admin/src/types.ts` (Add `folderName?: string;` to `PageManifestSummary`)
  2. `admin/src/components/Sidebar.tsx` (Resolve `title: manifest?.folderName || meta?.title || pageId`, preserve `metaTitle: meta?.title || ''` in `filteredPages` search and native tooltip)
  3. `admin/src/App.tsx` (Resolve `sectionTitle = manifest?.folderName || manifest?.meta?.title || activePageId` when a page is selected)
  4. `admin/dist/*` (Rebuild standalone Admin V2 bundle via `npm run build:admin`)
- **Strictly Out of Scope:**
  - `src/**`, `src/pages/**/page.manifest.json`, `functions/**`, `manage/**`, `server.ts`.

### 2. Step-by-Step Implementation Plan
1. **Step 1.1 (`admin/src/types.ts`):** Add `folderName?: string;` to `PageManifestSummary` (lines 15–19).
2. **Step 1.2 (`admin/src/components/Sidebar.tsx`):**
   - In `allPages` (`useMemo`, lines 37–51), read `const manifest = manifests[pageId];` and return:
     - `title: manifest?.folderName || meta?.title || pageId`
     - `metaTitle: meta?.title || ''`
     - `description: meta?.description || ''`
   - In `filteredPages` (`useMemo`, lines 53–59), include `p.metaTitle.toLowerCase().includes(q)` so users can still search by `folderName` (`ChatsPage`), `pageId` (`chats-page`), or descriptive `meta.title` (`Messenger Web UI`).
   - On the sidebar button `title` tooltip (line 176), format the hover tooltip cleanly even when `description` is empty (`page.description ? `${page.title} (${page.pageId}) — ${page.description}` : `${page.title} (${page.pageId})``).
3. **Step 1.3 (`admin/src/App.tsx`):**
   - In `sectionTitle` resolution (lines 378–381), update `manifest?.meta?.title || activePageId` to `manifest?.folderName || manifest?.meta?.title || activePageId`.
4. **Step 1.4 (`npm run build:admin`):**
   - Rebuild `admin/dist/` so `/admin/` immediately serves the updated sidebar and page header.

### 3. Phase 01 Verification Gate
- `npm run lint` (`tsc -p admin/tsconfig.json --noEmit` + root & functions TS checks)
- `npm run build:admin`
- `npm test`

---

## Phase 02 — Regression Test Suite, Documentation Synchronization & Baseline 50 Freeze (`PageN-04`)

### 1. Goal & Scope Lock
Lock in automated regression tests in `scripts/adminApp.test.ts` verifying exact page name resolution (`manifest?.folderName`) in `admin/src/types.ts`, `admin/src/components/Sidebar.tsx`, and `admin/src/App.tsx`, synchronize `project/`, `docs/`, and `notes/`, and freeze **Baseline 50**.

- **Scope-Locked Files:**
  1. `scripts/adminApp.test.ts`
  2. `project/admin/README.md` & `project/changelog/phase-and-update-logs.md`
  3. `docs/architecture/admin-control-center.md`
  4. `notes/ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE/{003,004,005}*.md`, `notes/003-PHASE-COMPLETION-LOG.md`, `notes/004-ERROR-HANDLING.md`, `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`, and `notes/BASELINE/50_POST_ADMIN_SIDEBAR_EXACT_PAGE_NAME_BASELINE_FREEZE.md`.
- **Strictly Out of Scope:**
  - Any runtime application code in `src/`, `admin/src/`, `functions/`, or `manage/`.

### 2. Step-by-Step Implementation Plan
1. **Step 2.1 (`scripts/adminApp.test.ts`):** Add test case `'ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE (PageN-01..04): Sidebar and App header resolve exact page folderName (ChatsPage, InstagramEntryPage, SupportPage, windowsLight)'`.
2. **Step 2.2 (`project/` & `docs/`):** Sync `project/admin/README.md`, `project/changelog/phase-and-update-logs.md`, and `docs/architecture/admin-control-center.md`.
3. **Step 2.3 (`notes/BASELINE/50_*`):** Freeze `Baseline 50` and mark `2 / 2` phases complete.

### 3. Phase 02 Verification Gate
- `npm run pages:sync`
- `npm test` (`128 / 128` tests PASS)
- `npm run lint`
- `npm run build`
- `npm run cf:build`
