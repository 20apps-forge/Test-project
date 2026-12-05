# 004 — Error Handling & Fallback Specification (`ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE`)

**Baseline Reference:** `Baseline 49` (`notes/BASELINE/49_PRE_ADMIN_SIDEBAR_EXACT_PAGE_NAME_BASELINE_FREEZE.md`)  
**Phase 01 Verification Status:** Verified in `admin/src/components/Sidebar.tsx` and `admin/src/App.tsx`

---

## 1. Existing Error Handling in Admin Sidebar & Schema Loading

1. **Null / Unloaded Schema Guard (`admin/src/components/Sidebar.tsx` lines 32–34):**
   - When `schema` is `null` (before `/api/admin/schema` resolves or if the backend is offline), `entryIds`, `trgIds`, and `manifests` safely default to `[]` and `{}` without throwing a runtime `TypeError`.
2. **Empty State Rendering (`admin/src/components/Sidebar.tsx` lines 167–171):**
   - Renders `"No pages loaded"` when `totalPages === 0` and `"No matching pages"` when `pageItems.length === 0`.

---

## 2. Deterministic Page Name Fallback Chain (`PageN-02` & `PageN-03` — Implemented & Verified in Phase 01)

To guarantee that the Admin Sidebar (`admin/src/components/Sidebar.tsx`) and Page Editor Header (`admin/src/App.tsx`) never render `undefined` or an empty label even if a custom or future page manifest omits `folderName`:

1. **Sidebar Item Title (`admin/src/components/Sidebar.tsx` lines 40–47):**
   ```ts
   const manifest = manifests[pageId];
   const meta = manifest?.meta;
   return {
     pageId,
     group,
     title: manifest?.folderName || meta?.title || pageId,
     metaTitle: meta?.title || '',
     description: meta?.description || '',
   };
   ```
   - **Priority 1:** `manifest?.folderName` (exact page folder name: `ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`).
   - **Priority 2:** `meta?.title` (fallback if `folderName` is absent).
   - **Priority 3:** `pageId` (guaranteed non-empty string key).
2. **Page Header Title (`admin/src/App.tsx` lines 378–381):**
   ```ts
   } else if (activePageId) {
     const manifest = schema?.manifests?.[activePageId];
     sectionTitle = manifest?.folderName || manifest?.meta?.title || activePageId;
   }
   ```
   - Uses the exact same 3-level fallback chain (`manifest?.folderName || manifest?.meta?.title || activePageId`).
3. **Clean Tooltip Formatting When `description` Is Empty (`admin/src/components/Sidebar.tsx` lines 179–183):**
   ```ts
   title={
     item.description
       ? `${item.title} (${item.pageId}) — ${item.description}`
       : `${item.title} (${item.pageId})`
   }
   ```
   - Prevents a trailing `" — "` in the native browser tooltip if a page manifest has an empty `meta.description`.
