# `004` — Error Handling Registry (`Baseline 16`)

---

## 1. Existing Error Handling (Verified)
- `src/core/pageManifest.ts`: `validateConfigPatchAgainstShape()` & `validatePageManifest()` return structured `{ ok: false, error }`.
- `manage/app.js`: `validateManifestObject()`, `applyFlatEdit()`, `regenerateCodegenFiles()` surface validation errors via `showToast('error', ...)` and `addLog('error', ...)`.

## 2. Error Handling Additions in Phase 01
1. **`MS-01` (`manage/app.js`):** Explicit error `'config.pageId must match top-level pageId.'` when `m.config.pageId !== m.pageId`.
2. **`MS-02` (`src/core/pageManifest.ts`):** Explicit validation error `` `${fieldPath} must be an array.` `` when patching an array-typed config field with a non-array value.
