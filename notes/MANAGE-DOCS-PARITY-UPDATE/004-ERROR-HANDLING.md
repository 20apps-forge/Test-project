# `004` — Error Handling Registry (`MANAGE-DOCS-PARITY-UPDATE`)

---

## 1. Existing Error Handling Verified in `/manage/` & `scripts/sync-pages.ts`
- **`manage/app.js` (`validateManifestObject` L104–138, `parseManifestsFromSessionFiles` L140–164, `regenerateCodegenFiles` L166–184):**
  - Rejects non-object manifests, `schemaVersion !== 1`, invalid `pageId` / `routeIds`, invalid `group`, empty `folderName`, missing `meta.*`, non-map `assets.*`, `config.pageId !== pageId`, path `group`/`folderName` mismatches, and duplicate `pageId`/`routeIds`.
- **`scripts/sync-pages.ts` (L33–98):**
  - Throws `[pages:sync] Missing page.manifest.json`, `[pages:sync] Missing Page.tsx`, `[pages:sync] Invalid JSON`, `[pages:sync] Invalid manifest`, `[pages:sync] Group mismatch`, **`[pages:sync] Folder mismatch`** *(added in Phase 01)*, `[pages:sync] Duplicate pageId`, and `[pages:sync] Duplicate routeId`.
- **`src/core/pageManifest.ts` (`validateConfigPatchAgainstShape` L128–190+):**
  - Rejects unknown keys, prototype-pollution keys (`__proto__`, `constructor`, `prototype`), schema-locked keys (`pageId`, `id`), and type mismatches (including non-array patches for array fields).
