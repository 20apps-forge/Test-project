# `002` — Step-by-Step Phase Roadmap (`MANAGE-FULL-PARITY-UPDATE`)

> **Authoritative Baseline:** [`notes/BASELINE/19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md`](../BASELINE/19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md)  
> **Forensic Audit & Scope Lock:** [`001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md`](./001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md)  
> **Total Phases:** **`2` Scope-Locked Phases** (`Phase 01` → `Phase 02`)

---

## Roadmap Overview

| Phase | Phase Title | Findings Resolved | Target Layer | Current Status |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 01** | Core Manifest Schema Validator, Dynamic DB `page_group` & Renderer Prop Parity | `MP-01`, `MP-04` (code), `MP-05` (code) | `src/core/pageManifest.ts`, `src/core/db/sqlStateStore.ts`, `src/runner/entryRouting.tsx`, `src/trgCore/TrgPageRenderer.tsx` + unit tests | `PENDING` |
| **Phase 02** | `/manage/` Package Installer Guards (`Page.tsx` & `folderName` Collision) & Docs/Schema Sync | `MP-02`, `MP-03`, `MP-04` (doc), `MP-05` (docs) | `manage/app.js`, `manage/schema/db-page-configs.schema.md`, `manage/docs/{01,04,06}*.md` | `PENDING` |

---

## Phase 01 — Core Manifest Schema Validator, Dynamic DB `page_group` & Renderer Prop Parity

### 1. Exact Scope Lock
- **Findings Resolved:** `MP-01`, `MP-04` (code side), `MP-05` (code side).
- **Files Allowed to Modify:**
  1. `src/core/pageManifest.ts`
  2. `src/core/db/sqlStateStore.ts`
  3. `src/runner/entryRouting.tsx`
  4. `src/trgCore/TrgPageRenderer.tsx`
  5. `src/components/pageConfig.test.ts`
  6. `src/core/db/sqlStateStore.test.ts`
  7. Governance logs (`notes/MANAGE-FULL-PARITY-UPDATE/003..005`, `notes/003..005`, `project/changelog/phase-and-update-logs.md`)
- **Files Strictly Unchanged:** All `/manage/*` files, `src/pages/*`, `src/components/entryPages/*`, `src/components/trgpages/*`, `server.ts`, `functions/*`.

### 2. Step-by-Step Implementation Tasks
1. **`MP-01` (`src/core/pageManifest.ts`):**
   - Add `PAGE_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9-]*$/` and `FOLDER_NAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/`.
   - In `validatePageManifest(raw)`:
     - Reject `raw.pageId` if it does not match `PAGE_ID_PATTERN`.
     - Reject `raw.folderName` if it does not match `FOLDER_NAME_PATTERN`.
     - Reject `raw.routeIds` if `raw.routeIds.length === 0`.
     - Reject `raw.routeIds[i]` if it does not match `PAGE_ID_PATTERN` or if duplicate `routeIds` exist inside `raw.routeIds`.
     - Reject `raw.config` if `raw.config.pageId !== raw.pageId`.
2. **`MP-04` (`src/core/db/sqlStateStore.ts`):**
   - Import `INSTALLED_ENTRY_PAGE_IDS` and `PAGE_MANIFESTS` from `../../generated/pages.manifest.gen`.
   - Seed `VALID_ENTRY_PAGE_ID_SET` with `[...Object.values(ENTRY_PAGE_IDS), ...INSTALLED_ENTRY_PAGE_IDS]` and update `resolvePageGroup(pageId)` to check `VALID_ENTRY_PAGE_ID_SET.has(pageId) || PAGE_MANIFESTS[pageId]?.group === 'entry'`.
3. **`MP-05` (`src/runner/entryRouting.tsx` & `src/trgCore/TrgPageRenderer.tsx`):**
   - Update `EntryPageRendererProps.pagesConfig` in `src/runner/entryRouting.tsx` from narrow `Pick<AppPagesConfig, ...>` to `Partial<AppPagesConfig>`.
   - Update `TrgPageRendererProps.pagesConfig` in `src/trgCore/TrgPageRenderer.tsx` from narrow `Pick<AppPagesConfig, ...>` to `Partial<AppPagesConfig>`.
4. **Unit Tests (`src/components/pageConfig.test.ts` & `src/core/db/sqlStateStore.test.ts`):**
   - Add tests verifying `validatePageManifest()` rejects empty `routeIds`, duplicate `routeIds`, invalid `pageId`/`folderName` regex patterns, and mismatched `config.pageId`.
   - Add test verifying `sqlStateStore` resolves `page_group` accurately via `INSTALLED_ENTRY_PAGE_IDS` / `PAGE_MANIFESTS`.

### 3. Phase 01 Verification Gate
```bash
npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build
```

---

## Phase 02 — `/manage/` Package Installer Guards (`Page.tsx` & `folderName` Collision) & Docs/Schema Sync

### 1. Exact Scope Lock
- **Findings Resolved:** `MP-02`, `MP-03`, `MP-04` (schema doc side), `MP-05` (manage docs side).
- **Files Allowed to Modify:**
  1. `manage/app.js`
  2. `manage/schema/db-page-configs.schema.md`
  3. `manage/docs/01-PAGES-ARCHITECTURE.md`
  4. `manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md`
  5. `manage/docs/06-TROUBLESHOOTING-AND-FAQ.md`
  6. Governance logs (`notes/MANAGE-FULL-PARITY-UPDATE/003..005`, `notes/003..005`, `project/changelog/phase-and-update-logs.md`, `docs/`)
- **Files Strictly Unchanged:** All `src/*`, `scripts/*`, `server.ts`, `functions/*`.

### 2. Step-by-Step Implementation Tasks
1. **`MP-02` (`manage/app.js`):**
   - In `installPageEntries(rawMap)` (L562+), verify `if (!normalized.has('Page.tsx'))` and log `'Import rejected: Page.tsx not found at root of page package.'` before parsing `page.manifest.json`.
   - In `parseManifestsFromSessionFiles()` (L140–162), verify `if (!session.files.has(\`src/pages/\${match[1]}/\${match[2]}/Page.tsx\`))` and log `'Missing Page.tsx in src/pages/<group>/<folderName>/'` so incomplete page folders are caught immediately.
2. **`MP-03` (`manage/app.js`):**
   - In `installPageEntries(rawMap)` (L575+), check `if (existing.group === manifest.group && existing.folderName === manifest.folderName)` and reject with `'Import rejected: Duplicate folder "src/pages/${manifest.group}/${manifest.folderName}" already exists (used by "${existing.pageId}").'`.
   - In `regenerateCodegenFiles()` (L166–184), track `seenFolders = new Set()` (`${m.group}/${m.folderName}`) and abort codegen if a duplicate `(group, folderName)` is detected.
3. **`MP-04` & `MP-05` (`manage/schema/db-page-configs.schema.md` & `manage/docs/{01,04,06}*.md`):**
   - Update `manage/schema/db-page-configs.schema.md` (L16–19) to document that `resolvePageGroup(pageId)` checks `ENTRY_PAGE_IDS`, `INSTALLED_ENTRY_PAGE_IDS`, and `PAGE_MANIFESTS[pageId]?.group`.
   - Standardize `npm run sync:pages` references in `manage/docs/01-PAGES-ARCHITECTURE.md`, `manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md`, and `manage/docs/06-TROUBLESHOOTING-AND-FAQ.md` to `npm run pages:sync` (noting `npm run sync:pages` as an alias).

### 3. Phase 02 Verification Gate
```bash
npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build
```
