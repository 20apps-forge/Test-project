# 006 — Exact Code Patch Specification (`POST-AUDIT-018-HARDENING-UPDATE`)

**Locked Baseline:** [`Baseline 21`](../BASELINE/21_PRE_AUDIT_018_HARDENING_BASELINE_FREEZE.md)  
**Rule:** Every file path, line range, and BEFORE/AFTER code block below is verified directly against live Baseline 21 source files.

---

## PHASE 01 PATCHES (`AUDIT-01` core, `AUDIT-02`, `AUDIT-04`)

### Patch 1.1 — `src/core/pageManifest.ts` (`AUDIT-01` core)
- **Target Lines:** L233–328
- **Purpose:** Enforce `additionalProperties: false` on root, `meta`, and `assets`; validate optional `meta.{providerName,category,responseEta}`; recursively reject `__proto__`, `constructor`, `prototype` keys inside `raw.config`.
- **Exact Additions & Replacement:**
```ts
const VALID_FOLDER_NAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;

const ALLOWED_MANIFEST_ROOT_KEYS = new Set([
  'schemaVersion',
  'pageId',
  'group',
  'folderName',
  'routeIds',
  'meta',
  'assets',
  'config',
]);

const ALLOWED_MANIFEST_META_KEYS = new Set([
  'title',
  'label',
  'description',
  'providerName',
  'category',
  'responseEta',
]);

const OPTIONAL_MANIFEST_META_STRINGS = [
  'providerName',
  'category',
  'responseEta',
] as const;

const ALLOWED_MANIFEST_ASSETS_KEYS = new Set(['photos', 'videos', 'audio']);

function findUnknownKey(
  obj: Record<string, unknown>,
  allowed: ReadonlySet<string>
): string | null {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) return key;
  }
  return null;
}

function hasForbiddenKeyDeep(value: unknown, depth = 0): boolean {
  if (depth > 32 || value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenKeyDeep(item, depth + 1));
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(k)) return true;
    if (hasForbiddenKeyDeep(v, depth + 1)) return true;
  }
  return false;
}
```
Inside `validatePageManifest(raw)`:
1. Right after `isPlainJsonObject(raw)`:
   ```ts
   const unknownRootKey = findUnknownKey(raw, ALLOWED_MANIFEST_ROOT_KEYS);
   if (unknownRootKey) {
     return { ok: false, error: `Unknown manifest property "${unknownRootKey}".` };
   }
   ```
2. Right after `isPlainJsonObject(raw.meta)`:
   ```ts
   const unknownMetaKey = findUnknownKey(raw.meta, ALLOWED_MANIFEST_META_KEYS);
   if (unknownMetaKey) {
     return { ok: false, error: `Unknown manifest meta property "${unknownMetaKey}".` };
   }
   ```
   And after checking `title`, `label`, `description`:
   ```ts
   for (const optKey of OPTIONAL_MANIFEST_META_STRINGS) {
     const optVal = raw.meta[optKey];
     if (optVal !== undefined && (typeof optVal !== 'string' || !optVal.trim())) {
       return {
         ok: false,
         error: `Manifest meta.${optKey} must be a non-empty string when provided.`,
       };
     }
   }
   ```
3. Right after `isPlainJsonObject(raw.assets)`:
   ```ts
   const unknownAssetsKey = findUnknownKey(raw.assets, ALLOWED_MANIFEST_ASSETS_KEYS);
   if (unknownAssetsKey) {
     return { ok: false, error: `Unknown manifest assets property "${unknownAssetsKey}".` };
   }
   ```
4. Right after `isPlainJsonObject(raw.config)`:
   ```ts
   if (hasForbiddenKeyDeep(raw.config)) {
     return {
       ok: false,
       error: 'Manifest config contains forbidden prototype key.',
     };
   }
   ```

---

### Patch 1.2 — `src/trgCore/trgRouting.ts` (`AUDIT-02`)
- **Target Lines:** L140–181
- **BEFORE:** `export const TRG_PAGE_LIST` is declared at L140 *before* the `INSTALLED_TRG_MANIFESTS` loop at L167–181.
- **AFTER:** Move the `INSTALLED_TRG_MANIFESTS` merge loop immediately after `TRG_PAGE_REGISTRY` closes (L138) and *before* `export const TRG_PAGE_LIST: TrgPageConfig[] = Object.values(TRG_PAGE_REGISTRY);` so `TRG_PAGE_LIST` always includes all dynamically installed target manifests. Also add a clean pure helper `mergeInstalledTargetManifests(registry, manifests)` exported for direct unit testing in `src/trgCore/trgRouting.test.ts`!

---

### Patch 1.3 — `src/core/apiEngine.ts`, `src/core/db/sqlStateStore.ts`, `functions/api/kvStateStore.ts` (`AUDIT-04` Part A)
- **`src/core/db/sqlStateStore.ts` (L373–377):**
  - Remove the blanket `catch { return null; }` around the database queries inside `load()` so real SQL driver/connection errors propagate to `apiEngine.ts` (malformed JSON inside individual columns is already handled safely by `safeJsonParseObject()`).
- **`functions/api/kvStateStore.ts` (L39–57):**
  - Separate `const raw = await kv.get(key);` (let KV I/O failures throw) from `JSON.parse(raw)` (catch `SyntaxError` and return `null`).
- **`src/core/apiEngine.ts` (L361–368):**
  - Because `persistence.load()` now throws on transient I/O outages, `hasHydratedFromPersistence = true;` at L366 is skipped on error, and `syncFromPersistence()` catches and logs/continues gracefully while keeping `hasHydratedFromPersistence === false` so the next request retries hydration automatically!

---

### Patch 1.4 — `functions/api/[[path]].ts` (`AUDIT-04` Part B)
- **Target Lines:** L41–43, L109–122, L156–169
- **BEFORE:**
  ```ts
  const d1EnginesByBinding = new WeakMap<object, ApiEngine>();
  const neonEnginesByUrl = new Map<string, ApiEngine>();
  const kvEnginesByBinding = new WeakMap<object, ApiEngine>();
  ```
- **AFTER:**
  - Extract shared helper `buildSecurityCacheKey(resolvedOptions)` once.
  - Change `d1EnginesByBinding` and `kvEnginesByBinding` to `new WeakMap<object, Map<string, ApiEngine>>()`.
  - Look up/create per-binding `Map<string, ApiEngine>` keyed by `secKey` (bounded to 8 entries, matching `neonEnginesByUrl` and `memoryEnginesBySecurityKey`).

---

### Patch 1.5 — `src/App.Config.ts` (`AUDIT-04` Part C)
- **Target Lines:** L529–546
- **BEFORE:**
  - L533: `` error: `routing.activeEntryPageId must be one of: ${PROVIDER_ENTRY_PAGE_IDS.join(', ')}.`, ``
  - L542: `` error: `routing.activeTrgPageId must be one of: ${Object.values(TRG_ROUTE_IDS).join(', ')}.`, ``
- **AFTER:**
  - L533: `` error: `routing.activeEntryPageId must be one of: ${Array.from(VALID_PROVIDER_ENTRY_IDS).join(', ')}.`, ``
  - L542: `` error: `routing.activeTrgPageId must be one of: ${Array.from(VALID_TRG_ROUTE_IDS).join(', ')}.`, ``

---

## PHASE 02 PATCHES (`AUDIT-01` `/manage/`, `AUDIT-03`)

### Patch 2.1 — `manage/app.js` (`AUDIT-01` manage + `AUDIT-03`)
1. **Strict Schema Parity Validator (`validateManifestObject`, L104–138):**
   - Add `ALLOWED_ROOT_KEYS`, `ALLOWED_META_KEYS`, `ALLOWED_ASSETS_KEYS`, `OPTIONAL_META_STRINGS`, `VALID_SLUG_RE = /^[a-zA-Z0-9][a-zA-Z0-9-]*$/`, `VALID_FOLDER_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/`, and recursive `hasForbiddenKeyDeep(value)`.
   - Reject unknown keys on root, `meta`, and `assets` (`additionalProperties: false`).
   - Test untrimmed `m.pageId`, `m.folderName` (`VALID_FOLDER_RE`), and `m.routeIds` items (`VALID_SLUG_RE`).
   - Reject intra-manifest duplicate `routeIds` (`uniqueItems: true`).
   - Validate optional `meta.{providerName,category,responseEta}` as non-empty strings when present.
   - Reject prototype-pollution keys (`__proto__`, `constructor`, `prototype`) recursively inside `m.config`.
2. **Boolean Codegen Return Contract (`regenerateCodegenFiles`, L171–226):**
   - Return `false` at L180, L186, L193 on collision/abort; return `true` at L226 on success.
   - Add `window.handleManualRegenerate = function () { const ok = regenerateCodegenFiles(); renderAll(); if (ok) showToast('success', 'Registries regenerated'); };`.
   - Check `if (!regenerateCodegenFiles()) { renderAll(); return; }` in `commitPageDetail()` (L486), `doDeletePage()` (L515), and `exportCleanZip()` (L647).
   - In `installPageEntries()` (L629–639): if `!regenerateCodegenFiles()`, roll back newly inserted files from `session.files` and pop `session.added`, re-run `parseManifestsFromSessionFiles()`, `renderAll()`, and abort without showing a green success toast.
3. **Safe ZIP Path Sanitization (`handleProjectFileList`, `handleProjectZip`, `installPageEntries`, L521–574):**
   - Add helper:
     ```js
     function normalizeSafeRelativePath(rawPath) {
       if (typeof rawPath !== 'string' || rawPath.includes('\0')) return null;
       const normalized = rawPath.replace(/\\/g, '/').replace(/^\/+/, '');
       if (!normalized) return null;
       const segments = normalized.split('/');
       if (segments.some((seg) => seg === '' || seg === '.' || seg === '..')) return null;
       return normalized;
     }
     ```
   - Normalize and skip/reject unsafe paths (logging a warning/error when traversal paths are dropped).
4. **Corrupt ZIP / File Read Error Handling & Input Reset (L683–701):**
   - Wrap all 4 file-input `change` listeners in `try { ... } catch (err) { showToast('error', ...); addLog('error', ...); } finally { e.target.value = ''; }`.
5. **Safe Preview URL Validation (`loadPreviewFrame`, L703–713):**
   ```js
   window.loadPreviewFrame = function () {
     const input = document.getElementById('previewUrlInput');
     const frame = document.getElementById('previewFrame');
     if (!frame || !input) return;
     const raw = input.value.trim();
     if (!raw) {
       showToast('info', 'Enter an app URL (e.g. https://your-app.pages.dev/) to preview.');
       return;
     }
     if (raw.startsWith('/') && !raw.startsWith('//')) {
       frame.src = raw;
       return;
     }
     try {
       const parsed = new URL(raw);
       if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
         showToast('error', 'Preview URL must use http://, https://, or a relative "/" path.');
         addLog('error', `Blocked unsafe preview URL protocol: ${parsed.protocol}`);
         return;
       }
       frame.src = parsed.toString();
     } catch {
       showToast('error', 'Invalid preview URL. Use http://, https://, or "/".');
       addLog('error', `Rejected invalid preview URL: ${raw}`);
     }
   };
   ```

### Patch 2.2 — `manage/index.html` (`AUDIT-03`)
- **Target Line:** L102
- **BEFORE:**
  ```html
  <button class="btn btn-accent" onclick="regenerateCodegenFiles(); renderAll(); showToast('success','Registries regenerated')">⟳ Regenerate Registries</button>
  ```
- **AFTER:**
  ```html
  <button class="btn btn-accent" onclick="handleManualRegenerate()">⟳ Regenerate Registries</button>
  ```

---

## PHASE 03 PATCHES (`AUDIT-05`, `AUDIT-06`)

### Patch 3.1 — `manage/schema/entry-page.props.schema.md` (`AUDIT-05`)
- **L28:** `pagesConfig?: Record<string, unknown>;` → `pagesConfig?: Partial<AppPagesConfig>;`
- **L43:** `onOpenEntryPopup?: (sourceTrigger?: string) => void;` → `onOpenEntryPopup: (sourceTrigger?: string) => void;`

### Patch 3.2 — `manage/schema/trg-page.props.schema.md` (`AUDIT-05`)
- **L28:** `TrgPageRenderer.tsx L55` → `TrgPageRenderer.tsx L49`

### Patch 3.3 — `manage/schema/db-page-configs.schema.md` (`AUDIT-05`)
- **L3:** Update `sqlStateStore.ts (L22–36, L95–100)` → exact verified post-Phase-01 line numbers (`L22–35, L100–105`).

### Patch 3.4 — `manage/schema/MANIFEST.md` (`AUDIT-05`)
- **L11:** `` `page_configs` table & `ENTRY_PAGE_IDS` group parity `` → `` `page_configs` table & dynamic `ENTRY_PAGE_IDS` / `INSTALLED_ENTRY_PAGE_IDS` / `PAGE_MANIFESTS` group parity ``

### Patch 3.5 — `manage/docs/{02,03,05}-*.md` (`AUDIT-06`)
- **`02-CREATE-ENTRY-PAGE-GUIDE.md` (L69–72):** Clarify that `EntryPageRenderer` already resolves newly synced `entry` pages dynamically via `ENTRY_PAGE_COMPONENTS` (`src/generated/pages.ui.gen.ts`) after `npm run pages:sync`; editing `src/App.Config.ts` is optional and only needed to make the new page the default provider or add static TypeScript IDs.
- **`03-CREATE-TRG-PAGE-GUIDE.md` (L79–82):** Clarify that `TrgPageRenderer` (`TRG_PAGE_COMPONENTS`) and `trgRouting.ts` (`TRG_PAGE_REGISTRY` + `TRG_PAGE_LIST` via `INSTALLED_TRG_MANIFESTS`) dynamically resolve newly synced `trg` pages automatically after `npm run pages:sync`; manual `src/App.Config.ts` edits are only needed for default routing or custom `triggerTargetMap` mappings.
- **`05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md` (L22–24):** Align Step 4 with automatic codegen discovery via `npm run pages:sync`, noting optional `src/App.Config.ts` updates only when changing defaults or trigger mappings.

### Patch 3.6 — `README.md` (`AUDIT-05`)
- **L17:** Mention optional standalone Cloudflare Pages deployment (`manage/CLOUDFLARE-DEPLOY.md`) alongside dev-only local `/manage/` serving and strict production/export exclusion.
- **L23:** Update automated test count & suite count to match exact live verified numbers after Phases 01–02.
- **L80:** `manifest.json` → `page.manifest.json`.
- **L93:** `{ ok, service, runtime, storageMode, timestamp }` → `{ ok, service, runtime, storageMode, storageHealthy, timestamp }`.
