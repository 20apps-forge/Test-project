# `001` — Forensic Audit Report & Exact Phase Scope Lock (`MANAGE-FULL-PARITY-UPDATE`)

> **Authoritative Baseline:** [`notes/BASELINE/19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md`](../BASELINE/19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md)  
> **Matched Forensic Audit:** [`notes/017-MANAGE-FULL-PROJECT-PARITY-FORENSIC-AUDIT-REPORT.md`](../017-MANAGE-FULL-PROJECT-PARITY-FORENSIC-AUDIT-REPORT.md)  
> **Total Verified Findings Locked for Implementation:** **`5` (`MP-01` – `MP-05`)** across **`2` Scope-Locked Phases**

---

## 1. Baseline 19 vs Forensic Report Verification Summary

Every finding in `notes/017-MANAGE-FULL-PROJECT-PARITY-FORENSIC-AUDIT-REPORT.md` has been matched 1:1 against **Baseline 19**:
- **Zero UI / Visual Redesign:** All existing Entry pages (`ChatsPage`, `InstagramEntryPage`, `WorkspacePage`), Target pages (`SupportPage`, `windowsLight`), REST API endpoints, and SQL tables remain 100% intact.
- **100% Schema, Codegen, Runtime & Docs Parity:** The 5 findings (`MP-01`–`MP-05`) eliminate every remaining gap between `/manage/`'s frozen schemas/runtime/docs and the live `src/` + `db/` codebase.

---

## 2. Exact Source-Verified Findings (`MP-01` – `MP-05`) With Code Block Proofs

### `MP-01` (High — Phase 01) — `validatePageManifest()` in `src/core/pageManifest.ts` Missing Frozen Schema Rules From `manage/schema/page.manifest.schema.json`
- **File & Lines:** `src/core/pageManifest.ts` (Lines 236–302) vs `manage/schema/page.manifest.schema.json` (Lines 22–43, 81–91) & `manage/app.js` (Lines 104–138)
- **Current Code Proof (`src/core/pageManifest.ts` L246–265, L294–301):**
  ```ts
  if (typeof raw.pageId !== 'string' || !raw.pageId.trim()) {
    return { ok: false, error: 'pageId must be a non-empty string.' };
  }
  if (raw.group !== 'entry' && raw.group !== 'trg') {
    return { ok: false, error: 'group must be "entry" or "trg".' };
  }
  if (typeof raw.folderName !== 'string' || !raw.folderName.trim()) {
    return { ok: false, error: 'folderName must be a non-empty string.' };
  }
  if (!Array.isArray(raw.routeIds)) {
    return { ok: false, error: 'routeIds must be an array of strings.' };
  }
  for (const item of raw.routeIds) {
    if (typeof item !== 'string' || !item.trim()) {
      return {
        ok: false,
        error: 'routeIds must contain only non-empty strings.',
      };
    }
  }
  ...
  if (!isPlainJsonObject(raw.config)) {
    return { ok: false, error: 'config must be a plain JSON object.' };
  }
  ```
- **Required Fix (`Phase 01`):**
  - Enforce `PAGE_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9-]*$/` on `raw.pageId` and every item in `raw.routeIds`.
  - Enforce `FOLDER_NAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/` on `raw.folderName`.
  - Enforce `raw.routeIds.length > 0` (`minItems: 1`) and reject duplicate `routeIds` within the same manifest (`uniqueItems: true`).
  - Enforce `raw.config.pageId === raw.pageId` (`Rule 5` in `manage/AGENTS.md` and `manage/schema/page.manifest.schema.json` L83–90).

---

### `MP-02` (High — Phase 02) — `manage/app.js` Missing Required `Page.tsx` Package Validation From `manage/schema/zip-package.schema.json`
- **File & Lines:** `manage/app.js` (Lines 140–162, 553–597) vs `manage/schema/zip-package.schema.json` (Line 14) & `scripts/sync-pages.ts` (Lines 38–42)
- **Current Code Proof (`manage/app.js` L562–566):**
  ```js
  const rawManifest = normalized.get('page.manifest.json');
  if (!rawManifest) {
    addLog('error', 'Import rejected: page.manifest.json not found at root of page package.');
    return;
  }
  ```
- **Required Fix (`Phase 02`):**
  - In `installPageEntries(rawMap)` (`manage/app.js` L562+), verify `if (!normalized.has('Page.tsx'))` and reject with `'Import rejected: Page.tsx not found at root of page package.'`.
  - In `parseManifestsFromSessionFiles()` (`manage/app.js` L140–162), verify `session.files.has(\`src/pages/\${match[1]}/\${match[2]}/Page.tsx\`)` before registering a manifest from a project archive.

---

### `MP-03` (Medium — Phase 02) — `manage/app.js` Missing Duplicate `(group, folderName)` Collision Check
- **File & Lines:** `manage/app.js` (Lines 166–184, 575–590) vs `manage/AGENTS.md` (Lines 21–22)
- **Current Code Proof (`manage/app.js` L575–589):**
  ```js
  for (const existing of session.manifests) {
    if (existing.pageId === manifest.pageId) {
      addLog('error', `Import rejected: Duplicate pageId "${manifest.pageId}" already exists.`);
      return;
    }
    for (const r of manifest.routeIds) {
      if (existing.routeIds.includes(r)) {
        addLog('error', `Import rejected: Duplicate routeId "${r}" already exists in "${existing.pageId}".`);
        return;
      }
    }
  }
  ```
- **Required Fix (`Phase 02`):**
  - Check `if (existing.group === manifest.group && existing.folderName === manifest.folderName)` in `installPageEntries()` and check duplicate `${m.group}/${m.folderName}` in `regenerateCodegenFiles()` so a page package with a new `pageId` cannot silently overwrite an existing folder under `src/pages/<group>/<folderName>/`.

---

### `MP-04` (Medium — Phase 01 & Phase 02) — `resolvePageGroup()` in `src/core/db/sqlStateStore.ts` Hardcodes `ENTRY_PAGE_IDS` Instead of Checking Installed Manifests
- **File & Lines:** `src/core/db/sqlStateStore.ts` (Lines 28, 93–95) & `manage/schema/db-page-configs.schema.md` (Lines 15–19)
- **Current Code Proof (`src/core/db/sqlStateStore.ts` L28, L93–95):**
  ```ts
  const VALID_ENTRY_PAGE_ID_SET = new Set<string>(Object.values(ENTRY_PAGE_IDS));
  ...
  function resolvePageGroup(pageId: string): 'entry' | 'trg' {
    return VALID_ENTRY_PAGE_ID_SET.has(pageId) ? 'entry' : 'trg';
  }
  ```
- **Required Fix (`Phase 01` & `Phase 02`):**
  - In `src/core/db/sqlStateStore.ts`, import `INSTALLED_ENTRY_PAGE_IDS` and `PAGE_MANIFESTS` from `../../generated/pages.manifest.gen` and include `...INSTALLED_ENTRY_PAGE_IDS` in `VALID_ENTRY_PAGE_ID_SET` (plus check `PAGE_MANIFESTS[pageId]?.group === 'entry'`) so any newly installed `entry` page package persists with `page_group = 'entry'` in `page_configs`.
  - In `Phase 02`, update `manage/schema/db-page-configs.schema.md` (L16–19) to reflect that `resolvePageGroup()` checks both `ENTRY_PAGE_IDS` and `INSTALLED_ENTRY_PAGE_IDS` / `PAGE_MANIFESTS`.

---

### `MP-05` (Low — Phase 01 & Phase 02) — Narrow `Pick<AppPagesConfig, ...>` Prop Types in `entryRouting.tsx` / `TrgPageRenderer.tsx` & `sync:pages` vs `pages:sync` Script Alias Mix in `manage/docs/*`
- **File & Lines:**
  - `src/runner/entryRouting.tsx` (Lines 88–91)
  - `src/trgCore/TrgPageRenderer.tsx` (Lines 15–18)
  - `manage/docs/01-PAGES-ARCHITECTURE.md` (Lines 16, 30), `manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md` (Line 22), `manage/docs/06-TROUBLESHOOTING-AND-FAQ.md` (Line 13)
- **Current Code Proof (`src/runner/entryRouting.tsx` L88–91 & `src/trgCore/TrgPageRenderer.tsx` L15–18):**
  ```ts
  // src/runner/entryRouting.tsx (L88-91)
  pagesConfig?: Pick<
    AppPagesConfig,
    typeof CHATS_ENTRY_PAGE_ID | typeof INSTAGRAM_ENTRY_PAGE_ID
  >;
  ```
  ```ts
  // src/trgCore/TrgPageRenderer.tsx (L15-18)
  pagesConfig?: Pick<
    AppPagesConfig,
    typeof SUPPORT_TRG_PAGE_ID | typeof WINDOWS_LIGHT_TRG_PAGE_ID
  >;
  ```
- **Required Fix (`Phase 01` & `Phase 02`):**
  - In `Phase 01`, widen `pagesConfig?: Partial<AppPagesConfig>` in `EntryPageRendererProps` (`src/runner/entryRouting.tsx`) and `TrgPageRendererProps` (`src/trgCore/TrgPageRenderer.tsx`).
  - In `Phase 02`, standardize `npm run sync:pages` references in `manage/docs/01-PAGES-ARCHITECTURE.md`, `manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md`, and `manage/docs/06-TROUBLESHOOTING-AND-FAQ.md` to `npm run pages:sync` (noting `sync:pages` is a supported alias).

---

## 3. Strict Phase Scope Locks

| Phase | Findings Covered | Exact Allowed Target Files (Scope Lock) | Strictly Forbidden Files |
| :--- | :--- | :--- | :--- |
| **Phase 01** | `MP-01`, `MP-04` (code), `MP-05` (code) | `src/core/pageManifest.ts`, `src/core/db/sqlStateStore.ts`, `src/runner/entryRouting.tsx`, `src/trgCore/TrgPageRenderer.tsx`, `src/components/pageConfig.test.ts`, `src/core/db/sqlStateStore.test.ts` (+ governance log sync in `notes/`, `project/`, `docs/`) | All `/manage/*` files, `src/pages/*`, `src/components/entryPages/*`, `src/components/trgpages/*`, `server.ts`, `functions/*` |
| **Phase 02** | `MP-02`, `MP-03`, `MP-04` (schema doc), `MP-05` (manage docs) | `manage/app.js`, `manage/schema/db-page-configs.schema.md`, `manage/docs/01-PAGES-ARCHITECTURE.md`, `manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md`, `manage/docs/06-TROUBLESHOOTING-AND-FAQ.md` (+ governance log sync in `notes/`, `project/`, `docs/`) | All `src/*` files, `scripts/*`, `server.ts`, `functions/*` |
