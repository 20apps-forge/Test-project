# `006` — Exact Code Patch Specification (`MANAGE-FULL-PARITY-UPDATE`)

> **Authoritative Baseline:** [`notes/BASELINE/19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md`](../BASELINE/19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md)  
> **Forensic Audit & Scope Lock:** [`001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md`](./001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md)  
> **Phase Roadmap:** [`002-PHASE-ROADMAP.md`](./002-PHASE-ROADMAP.md)

---

## Phase 01 — Exact Code Patches (`MP-01`, `MP-04` code, `MP-05` code)

### Patch 1.1: `src/core/pageManifest.ts` (`MP-01` — Lines 235–302)
- **Before (`src/core/pageManifest.ts` L236–302):**
```ts
export function validatePageManifest(
  raw: unknown
): { ok: true; manifest: PageManifestJson } | { ok: false; error: string } {
  if (!isPlainJsonObject(raw)) {
    return { ok: false, error: 'Manifest must be a plain JSON object.' };
  }
  if (raw.schemaVersion !== 1) {
    return { ok: false, error: 'schemaVersion must be 1.' };
  }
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

  return {
    ok: true,
    manifest: raw as unknown as PageManifestJson,
  };
}
```
- **After (`src/core/pageManifest.ts`):**
```ts
export const PAGE_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9-]*$/;
export const FOLDER_NAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;

export function validatePageManifest(
  raw: unknown
): { ok: true; manifest: PageManifestJson } | { ok: false; error: string } {
  if (!isPlainJsonObject(raw)) {
    return { ok: false, error: 'Manifest must be a plain JSON object.' };
  }
  if (raw.schemaVersion !== 1) {
    return { ok: false, error: 'schemaVersion must be 1.' };
  }
  if (typeof raw.pageId !== 'string' || !PAGE_ID_PATTERN.test(raw.pageId)) {
    return {
      ok: false,
      error: 'pageId must be a non-empty string matching ^[a-zA-Z0-9][a-zA-Z0-9-]*$.',
    };
  }
  if (raw.group !== 'entry' && raw.group !== 'trg') {
    return { ok: false, error: 'group must be "entry" or "trg".' };
  }
  if (
    typeof raw.folderName !== 'string' ||
    !FOLDER_NAME_PATTERN.test(raw.folderName)
  ) {
    return {
      ok: false,
      error:
        'folderName must be a non-empty string matching ^[a-zA-Z0-9][a-zA-Z0-9_-]*$.',
    };
  }
  if (!Array.isArray(raw.routeIds) || raw.routeIds.length === 0) {
    return { ok: false, error: 'routeIds must be a non-empty array of strings.' };
  }
  const seenRouteIds = new Set<string>();
  for (const item of raw.routeIds) {
    if (typeof item !== 'string' || !PAGE_ID_PATTERN.test(item)) {
      return {
        ok: false,
        error:
          'routeIds must contain only valid route IDs matching ^[a-zA-Z0-9][a-zA-Z0-9-]*$.',
      };
    }
    if (seenRouteIds.has(item)) {
      return {
        ok: false,
        error: `Duplicate routeId "${item}" inside manifest.`,
      };
    }
    seenRouteIds.add(item);
  }
  ...
  if (!isPlainJsonObject(raw.config)) {
    return { ok: false, error: 'config must be a plain JSON object.' };
  }
  if (raw.config.pageId !== raw.pageId) {
    return {
      ok: false,
      error: 'config.pageId must match top-level pageId.',
    };
  }

  return {
    ok: true,
    manifest: raw as unknown as PageManifestJson,
  };
}
```

---

### Patch 1.2: `src/core/db/sqlStateStore.ts` (`MP-04` — Lines 2–29 & Lines 93–95)
- **Before (`src/core/db/sqlStateStore.ts` L28, L93–95):**
```ts
const VALID_ENTRY_PAGE_ID_SET = new Set<string>(Object.values(ENTRY_PAGE_IDS));
...
function resolvePageGroup(pageId: string): 'entry' | 'trg' {
  return VALID_ENTRY_PAGE_ID_SET.has(pageId) ? 'entry' : 'trg';
}
```
- **After (`src/core/db/sqlStateStore.ts`):**
```ts
import {
  INSTALLED_ENTRY_PAGE_IDS,
  PAGE_MANIFESTS,
} from '../../generated/pages.manifest.gen';
...
const VALID_ENTRY_PAGE_ID_SET = new Set<string>([
  ...Object.values(ENTRY_PAGE_IDS),
  ...INSTALLED_ENTRY_PAGE_IDS,
]);
...
function resolvePageGroup(pageId: string): 'entry' | 'trg' {
  if (VALID_ENTRY_PAGE_ID_SET.has(pageId)) {
    return 'entry';
  }
  return PAGE_MANIFESTS[pageId]?.group === 'entry' ? 'entry' : 'trg';
}
```

---

### Patch 1.3: `src/runner/entryRouting.tsx` & `src/trgCore/TrgPageRenderer.tsx` (`MP-05` — Lines 88–91 & Lines 15–18)
- **Before (`src/runner/entryRouting.tsx` L88–91):**
```ts
  pagesConfig?: Pick<
    AppPagesConfig,
    typeof CHATS_ENTRY_PAGE_ID | typeof INSTAGRAM_ENTRY_PAGE_ID
  >;
```
- **After (`src/runner/entryRouting.tsx`):**
```ts
  pagesConfig?: Partial<AppPagesConfig>;
```
- **Before (`src/trgCore/TrgPageRenderer.tsx` L15–18):**
```ts
  pagesConfig?: Pick<
    AppPagesConfig,
    typeof SUPPORT_TRG_PAGE_ID | typeof WINDOWS_LIGHT_TRG_PAGE_ID
  >;
```
- **After (`src/trgCore/TrgPageRenderer.tsx`):**
```ts
  pagesConfig?: Partial<AppPagesConfig>;
```

---

## Phase 02 — Exact Code Patches (`MP-02`, `MP-03`, `MP-04` doc, `MP-05` docs)

### Patch 2.1: `manage/app.js` (`MP-02` & `MP-03` — Lines 140–185 & Lines 562–592)
- **Before (`manage/app.js` L140–185):**
```js
  function parseManifestsFromSessionFiles() {
    const manifests = [];
    const manifestRegex = /^src\/pages\/(entry|trg)\/([^/]+)\/page\.manifest\.json$/;
    for (const [relPath, bytes] of session.files.entries()) {
      const match = relPath.match(manifestRegex);
      if (!match) continue;
      let parsed;
      try {
        parsed = JSON.parse(decodeText(bytes));
      } catch (e) {
        addLog('error', `Invalid JSON in ${relPath}: ${e.message}`);
        continue;
      }
      const err = validateManifestObject(parsed);
      if (err) {
        addLog('error', `Schema check failed in ${relPath}: ${err}`);
        continue;
      }
      if (parsed.group !== match[1] || parsed.folderName !== match[2]) {
        addLog('error', `Path parity mismatch in ${relPath}: expected group="${match[1]}", folderName="${match[2]}"`);
        continue;
      }
      manifests.push(parsed);
    }
    manifests.sort((a, b) => a.folderName.localeCompare(b.folderName));
    return manifests;
  }

  function regenerateCodegenFiles() {
    const allManifests = parseManifestsFromSessionFiles();
    const seenPageIds = new Set();
    const seenRouteIds = new Set();
    for (const m of allManifests) {
      if (seenPageIds.has(m.pageId)) {
        addLog('error', `Duplicate pageId "${m.pageId}" detected. Codegen aborted.`);
        return false;
      }
      seenPageIds.add(m.pageId);
      for (const r of m.routeIds) {
        if (seenRouteIds.has(r)) {
          addLog('error', `Duplicate routeId "${r}" detected. Codegen aborted.`);
          return false;
        }
        seenRouteIds.add(r);
      }
    }
```
- **After (`manage/app.js` L140–195):**
```js
  function parseManifestsFromSessionFiles() {
    const manifests = [];
    const manifestRegex = /^src\/pages\/(entry|trg)\/([^/]+)\/page\.manifest\.json$/;
    for (const [relPath, bytes] of session.files.entries()) {
      const match = relPath.match(manifestRegex);
      if (!match) continue;
      const expectedPageTsx = `src/pages/${match[1]}/${match[2]}/Page.tsx`;
      if (!session.files.has(expectedPageTsx)) {
        addLog('error', `Missing Page.tsx in src/pages/${match[1]}/${match[2]}/ (required alongside page.manifest.json).`);
        continue;
      }
      let parsed;
      try {
        parsed = JSON.parse(decodeText(bytes));
      } catch (e) {
        addLog('error', `Invalid JSON in ${relPath}: ${e.message}`);
        continue;
      }
      const err = validateManifestObject(parsed);
      if (err) {
        addLog('error', `Schema check failed in ${relPath}: ${err}`);
        continue;
      }
      if (parsed.group !== match[1] || parsed.folderName !== match[2]) {
        addLog('error', `Path parity mismatch in ${relPath}: expected group="${match[1]}", folderName="${match[2]}"`);
        continue;
      }
      manifests.push(parsed);
    }
    manifests.sort((a, b) => a.folderName.localeCompare(b.folderName));
    return manifests;
  }

  function regenerateCodegenFiles() {
    const allManifests = parseManifestsFromSessionFiles();
    const seenPageIds = new Set();
    const seenRouteIds = new Set();
    const seenFolders = new Set();
    for (const m of allManifests) {
      const folderKey = `${m.group}/${m.folderName}`;
      if (seenFolders.has(folderKey)) {
        addLog('error', `Duplicate page folder "src/pages/${folderKey}" detected. Codegen aborted.`);
        return false;
      }
      seenFolders.add(folderKey);
      if (seenPageIds.has(m.pageId)) {
        addLog('error', `Duplicate pageId "${m.pageId}" detected. Codegen aborted.`);
        return false;
      }
      seenPageIds.add(m.pageId);
      for (const r of m.routeIds) {
        if (seenRouteIds.has(r)) {
          addLog('error', `Duplicate routeId "${r}" detected. Codegen aborted.`);
          return false;
        }
        seenRouteIds.add(r);
      }
    }
```

- **Before (`manage/app.js` L562–586):**
```js
    const rawManifest = normalized.get('page.manifest.json');
    if (!rawManifest) {
      addLog('error', 'Import rejected: page.manifest.json not found at root of page package.');
      return;
    }
    let manifest;
    try {
      manifest = JSON.parse(decodeText(rawManifest));
    } catch (e) {
      addLog('error', `Import rejected: Invalid JSON in page.manifest.json (${e.message}).`);
      return;
    }
    const err = validateManifestObject(manifest);
    if (err) {
      addLog('error', `Import rejected: ${err}`);
      return;
    }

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
- **After (`manage/app.js` L562+):**
```js
    const rawManifest = normalized.get('page.manifest.json');
    if (!rawManifest) {
      addLog('error', 'Import rejected: page.manifest.json not found at root of page package.');
      return;
    }
    if (!normalized.has('Page.tsx')) {
      addLog('error', 'Import rejected: Page.tsx not found at root of page package.');
      return;
    }
    let manifest;
    try {
      manifest = JSON.parse(decodeText(rawManifest));
    } catch (e) {
      addLog('error', `Import rejected: Invalid JSON in page.manifest.json (${e.message}).`);
      return;
    }
    const err = validateManifestObject(manifest);
    if (err) {
      addLog('error', `Import rejected: ${err}`);
      return;
    }

    for (const existing of session.manifests) {
      if (existing.pageId === manifest.pageId) {
        addLog('error', `Import rejected: Duplicate pageId "${manifest.pageId}" already exists.`);
        return;
      }
      if (existing.group === manifest.group && existing.folderName === manifest.folderName) {
        addLog(
          'error',
          `Import rejected: Duplicate folder "src/pages/${manifest.group}/${manifest.folderName}" already exists (used by "${existing.pageId}").`
        );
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

---

### Patch 2.2: `manage/schema/db-page-configs.schema.md` (`MP-04` Doc Sync — Lines 14–19)
- **Before (`manage/schema/db-page-configs.schema.md` L14–19):**
```markdown
## Runtime Persistence Contract (`src/core/db/sqlStateStore.ts`)
- `page_id` MUST match `manifest.pageId` (and `manifest.config.pageId`) and exist as a key inside `GLOBAL_APP_CONFIG.pages` (`src/App.Config.ts`).
- `page_group` (`'entry' | 'trg'`) is derived via `resolvePageGroup(pageId)` in `src/core/db/sqlStateStore.ts` (L28, L93–95) using `VALID_ENTRY_PAGE_ID_SET = new Set(Object.values(ENTRY_PAGE_IDS))`.
- Any newly added `group: "entry"` page MUST be registered in `ENTRY_PAGE_IDS` (`src/App.Config.ts`) so `resolvePageGroup(pageId)` stores `page_group = 'entry'`.
- `config_json` stores the serialized JSON object of `snapshot.appConfig.pages[pageId]` validated against `DEFAULT_PAGES_CONFIG[pageId]` via `resolveConfigFromShape` and `validateConfigPatchAgainstShape` (`src/core/pageManifest.ts`).
```
- **After (`manage/schema/db-page-configs.schema.md` L14–19):**
```markdown
## Runtime Persistence Contract (`src/core/db/sqlStateStore.ts`)
- `page_id` MUST match `manifest.pageId` (and `manifest.config.pageId`) and exist as a key inside `GLOBAL_APP_CONFIG.pages` (`src/App.Config.ts`).
- `page_group` (`'entry' | 'trg'`) is derived via `resolvePageGroup(pageId)` in `src/core/db/sqlStateStore.ts` using `VALID_ENTRY_PAGE_ID_SET = new Set([...Object.values(ENTRY_PAGE_IDS), ...INSTALLED_ENTRY_PAGE_IDS])` and `PAGE_MANIFESTS[pageId]?.group === 'entry'`.
- Consequently, any newly installed `group: "entry"` page synced via `npm run pages:sync` automatically persists with `page_group = 'entry'` even before optional manual TypeScript constant additions in `ENTRY_PAGE_IDS` (`src/App.Config.ts`).
- `config_json` stores the serialized JSON object of `snapshot.appConfig.pages[pageId]` validated against `DEFAULT_PAGES_CONFIG[pageId]` via `resolveConfigFromShape` and `validateConfigPatchAgainstShape` (`src/core/pageManifest.ts`).
```

---

### Patch 2.3: `manage/docs/{01,04,06}*.md` (`MP-05` CLI Script Standardization)
- Update `npm run sync:pages` references in:
  - `manage/docs/01-PAGES-ARCHITECTURE.md` (Lines 16, 30)
  - `manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md` (Line 22)
  - `manage/docs/06-TROUBLESHOOTING-AND-FAQ.md` (Line 13)
  to `npm run pages:sync` (matching `manage/AGENTS.md`, `manage/agent-index.json`, and `manage/docs/{02,03,05}`).
