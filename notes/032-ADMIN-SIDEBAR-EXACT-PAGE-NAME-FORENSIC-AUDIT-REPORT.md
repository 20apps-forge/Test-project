# 032 — Admin Sidebar & Page Header Exact Page Name Forensic Audit Report

**Audit Timestamp:** `2026-12-05T02:08:00-08:00`  
**Matched Baseline Freeze:** `notes/BASELINE/49_PRE_ADMIN_SIDEBAR_EXACT_PAGE_NAME_BASELINE_FREEZE.md` (`Baseline 49`)  
**Track Directory:** `notes/ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE/`

---

## 1. Executive Summary

A forensic source-code audit of the Admin Control Center V2 (`admin/src/`) and the page manifest registry (`src/pages/{entry,trg}/*/page.manifest.json`, `src/generated/pages.manifest.gen.ts`, and `src/core/apiEngine.ts`) was conducted to resolve the user-reported issue:
> *"admin panel er sidebar er moddhe, pages name gulo se show kortece, segulo pages name kothay theke load hocce? karon sidebar er moddhe, pages name gulo missmatch & confusing, Ekhane ki sokol pages name gulo, exact pages er name a ja ace, setai thaka uchit na?"*

### Root Cause Verified in Source Code
- The backend endpoint `GET /api/admin/schema` (`src/core/apiEngine.ts:273`) returns `PAGE_MANIFESTS` (`src/generated/pages.manifest.gen.ts`), which **already includes** the exact page directory name in `manifest.folderName` (`"ChatsPage"`, `"InstagramEntryPage"`, `"SupportPage"`, `"windowsLight"`).
- However, in the Admin Control Center V2 (`admin/src/`):
  1. `admin/src/types.ts` (`PageManifestSummary`, lines 15–19) omits `folderName?: string`.
  2. `admin/src/components/Sidebar.tsx` (lines 40–46) ignores `manifest.folderName` and sets `title: meta?.title || pageId`, causing the sidebar to display descriptive marketing titles (`"Messenger Web UI"`, `"Instagram Direct Mockup"`, `"Messenger Help & Support ..."`, `"DemoDesk Light Mockup"`) instead of the exact page names (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`).
  3. `admin/src/App.tsx` (lines 378–381) sets `sectionTitle = manifest?.meta?.title || activePageId`, causing the page editor header bar to also display `"DemoDesk Light Mockup"` next to the `[windows-light-page]` badge instead of the exact page name **`windowsLight`**.

---

## 2. Exact Forensic Findings (`PageN-01` – `PageN-04`)

### `PageN-01` — `admin/src/types.ts` Omits `folderName` on `PageManifestSummary`
- **File:** `admin/src/types.ts` (Lines 15–19)
- **Current Code Proof:**
  ```ts
  export interface PageManifestSummary {
    pageId: string;
    group?: string;
    meta?: PageManifestMeta;
  }
  ```
- **Mismatch:** Even though `GET /api/admin/schema` returns `folderName` for every page in `schema.manifests`, TypeScript inside `admin/src/` does not type `folderName?: string` on `PageManifestSummary`.

### `PageN-02` — `admin/src/components/Sidebar.tsx` Renders `meta?.title` Instead of Exact Page Name (`folderName`)
- **File:** `admin/src/components/Sidebar.tsx` (Lines 37–59 & 171–189)
- **Current Code Proof:**
  ```tsx
  const allPages = useMemo(() => {
    const entryIds = schema?.entryPageIds || [];
    const trgIds = schema?.trgPageIds || [];
    const manifests = schema?.manifests || {};

    const mapPage = (pageId: string, group: 'entry' | 'trg') => {
      const meta = manifests[pageId]?.meta;
      return {
        pageId,
        group,
        title: meta?.title || pageId,
        description: meta?.description || '',
      };
    };

    return [
      ...entryIds.map((id) => mapPage(id, 'entry')),
      ...trgIds.map((id) => mapPage(id, 'trg')),
    ];
  }, [schema]);
  ```
- **Mismatch:** Because `title` is resolved from `meta?.title || pageId`, the sidebar displays:
  - `Messenger Web UI` instead of **`ChatsPage`**
  - `Instagram Direct Mockup` instead of **`InstagramEntryPage`**
  - `Messenger Help & Support ...` instead of **`SupportPage`**
  - `DemoDesk Light Mockup` instead of **`windowsLight`**
- **Required Fix:** Resolve `title: manifest?.folderName || meta?.title || pageId` (and also preserve `metaTitle: meta?.title || ''` in the search filter and native `title` tooltip so searching by `ChatsPage`, `chats-page`, or `Messenger Web UI` all work seamlessly).

### `PageN-03` — `admin/src/App.tsx` Page Editor Header Bar Displays `meta?.title` Instead of Exact Page Name (`folderName`)
- **File:** `admin/src/App.tsx` (Lines 378–381)
- **Current Code Proof:**
  ```tsx
  } else if (activePageId) {
    const manifest = schema?.manifests?.[activePageId];
    sectionTitle = manifest?.meta?.title || activePageId;
  }
  ```
- **Mismatch:** When the user clicks a page in the sidebar (e.g., `windowsLight`), the main top section header above the form cards renders `DemoDesk Light Mockup [windows-light-page]` instead of **`windowsLight`** `[windows-light-page]`.
- **Required Fix:** Update `sectionTitle` in `admin/src/App.tsx` to `manifest?.folderName || manifest?.meta?.title || activePageId`.

### `PageN-04` — Regression Test & Documentation Synchronization (`scripts/adminApp.test.ts`, `project/`, `docs/`)
- **File:** `scripts/adminApp.test.ts`
- **Requirement:** Add dedicated unit/regression test assertions verifying that `admin/src/types.ts`, `admin/src/components/Sidebar.tsx`, and `admin/src/App.tsx` prioritize `folderName` for exact page names while preserving public `page.manifest.json` `meta.title` compatibility (`127+` tests passing).

---

## 3. Phase-by-Phase Scope Lock Summary

- **Phase 01 (Admin Control Center V2 Exact Page Name Resolution & Bundle Rebuild):**
  - **Locked Files:** `admin/src/types.ts`, `admin/src/components/Sidebar.tsx`, `admin/src/App.tsx`, and `admin/dist/` (via `npm run build:admin`).
  - **Zero Out-of-Scope Changes:** Public `src/` pages, `src/pages/{entry,trg}/*/page.manifest.json`, `functions/`, and `manage/` remain 100% untouched so public page titles/popups (`EntryPopup`, `trgRouting`) are unaffected.
- **Phase 02 (Regression Test Suite, Documentation Sync & Baseline 50 Freeze):**
  - **Locked Files:** `scripts/adminApp.test.ts`, `project/`, `docs/`, and `notes/`.
