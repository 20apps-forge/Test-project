# `006` — Exact Verbatim `BEFORE -> AFTER` Code Patch Specification (`Baseline 61`)

> Every `BEFORE` snippet below is copied verbatim from inspected source files with exact file path and line numbers. No runtime code has been edited yet.

---

## Phase 01 — `/manage/` Core Runtime, Delete State & Editor Race

### `MNG-01`: Fix `/api/health` Runtime Status Contract (`manage/app.js:913-923` + `scripts/manageApp.test.ts:878-904`)

- **File:** `manage/app.js` (`913-923`)
- **BEFORE:**
```js
    if (config && config.pages && session.manifests.length === 0) {
      const serviceLabel = health.service || 'local-api';
      const storageLabel = health.storageMode || 'memory';
      const installedCount = Object.keys(config.pages).length;
      addLog(
        'info',
        `Connected to local dev runtime (${serviceLabel}, storage=${storageLabel}, pages=${installedCount})`
      );
      document.getElementById('liveRuntimeMeta').textContent =
        `${serviceLabel} · ${storageLabel} · ${installedCount} pages`;
    }
```
- **AFTER:**
```js
    if (config && config.pages && session.manifests.length === 0) {
      const serviceLabel = health.service || 'local-api';
      const storageLabel =
        typeof health.storageMode === 'string' && health.storageMode.trim()
          ? health.storageMode.trim()
          : health.ok
            ? 'api-online'
            : 'api-degraded';
      const installedCount = Object.keys(config.pages).length;
      addLog(
        'info',
        `Connected to local dev runtime (${serviceLabel}, status=${storageLabel}, pages=${installedCount})`
      );
      document.getElementById('liveRuntimeMeta').textContent =
        `${serviceLabel} · ${storageLabel} · ${installedCount} pages`;
    }
```
*(In `scripts/manageApp.test.ts:878-904`, assert real `/api/health` payload `{ ok: true, service: 'messenger-clone-api', timestamp: '...' }` yields `'messenger-clone-api · api-online · 2 pages'` instead of faking `storageMode`.)*

### `MNG-02`: Clean `modifiedFiles` & `removed` Tracking in `doDeletePage()` (`manage/app.js:686-699`)

- **File:** `manage/app.js` (`686-699`)
- **BEFORE:**
```js
  const prefix = `src/pages/${m.group}/${m.folderName}/`;
  for (const key of Array.from(session.files.keys())) {
    if (key.startsWith(prefix)) session.files.delete(key);
  }
  session.added = session.added.filter((a) => a.pageId !== m.pageId);
  session.removed.push(m);
  parseManifestsFromSessionFiles();
  const ok = regenerateCodegenFiles();
```
- **AFTER:**
```js
  const prefix = `src/pages/${m.group}/${m.folderName}/`;
  for (const key of Array.from(session.files.keys())) {
    if (key.startsWith(prefix)) session.files.delete(key);
  }
  for (const modKey of Array.from(session.modifiedFiles)) {
    if (modKey.startsWith(prefix)) session.modifiedFiles.delete(modKey);
  }
  const compatBarrel =
    m.group === 'entry'
      ? `src/entryPages/${m.folderName}.tsx`
      : `src/trgpages/${m.folderName}.tsx`;
  if (session.files.has(compatBarrel)) {
    session.files.delete(compatBarrel);
    session.modifiedFiles.delete(compatBarrel);
    addLog('info', `Removed compatibility barrel ${compatBarrel} alongside ${m.pageId}.`);
  }
  const wasAddedInSession = session.added.some((a) => a.pageId === m.pageId);
  session.added = session.added.filter((a) => a.pageId !== m.pageId);
  if (!wasAddedInSession) {
    session.removed.push(m);
  }
  parseManifestsFromSessionFiles();
  const ok = regenerateCodegenFiles();
```

### `MNG-03`: Fix `null` Flat Config Type & Blur DOM Rebuild Race (`manage/app.js:448-458, 534-563, 606-618` + `manage/styles.css:87`)

- **File:** `manage/app.js` (`448-458`)
- **BEFORE:**
```js
    } else if (v && typeof v === 'object') {
      flattenConfig(v, keyPath, rows);
    } else {
      rows.push({
        key: keyPath,
        value: v,
        type: typeof v,
        locked: k === 'pageId' || k === 'id',
      });
    }
```
- **AFTER:**
```js
    } else if (v === null) {
      rows.push({
        key: keyPath,
        value: null,
        type: 'null',
        locked: true,
      });
    } else if (typeof v === 'object') {
      flattenConfig(v, keyPath, rows);
    } else {
      rows.push({
        key: keyPath,
        value: v,
        type: typeof v,
        locked: k === 'pageId' || k === 'id',
      });
    }
```
- **File:** `manage/app.js` (`534-563`) — defer `renderDetailModalBody(m)` out of synchronous `blur` teardown (via `setTimeout(..., 0)` + `editingRowIdx` guard or `requestAnimationFrame`) so a click on another row's `Edit` button resolves `click` before DOM replacement, or re-open clicked row seamlessly.
- **File:** `manage/styles.css` (`87`) — add `.badge-null{background:rgba(139,148,158,.15);color:var(--text-1);border:1px solid var(--border)}`.

---

## Phase 02 — `/manage/` Import/Export Hardening, Codegen Sync & A11y

### `MNG-04`, `MNG-05`, `MNG-06`, `MNG-07`: `manage/app.js`

1. **`EXCLUDED_EXPORT_PREFIXES` & `shouldExcludePath` (`manage/app.js:2-11, 36-56`):** Add `'manage/'`, `'node_modules/'`, `'dist/'`, `'admin/node_modules/'`, `'admin/dist/'`, `'admin/.wrangler/'`, `'manage/.wrangler/'`, `'.wrangler/'`, `'.git/'`, `'data/'`, `'.aistudio/'`, `'public/assets/aistudio/'`, plus segment match `/(^|\/)(node_modules|\.wrangler|\.aistudio)\//.test(norm)` and `baseName.endsWith('.sqlite') || baseName.endsWith('.db') || baseName.endsWith('.db-wal') || baseName.endsWith('.db-shm')`.
2. **`regenerateCodegenFiles()` (`manage/app.js:298, 313`):** Align banner (`// 100% Web Standard Pure JSON (zero node: imports, zero React/JSX/DOM).`) and put `export const PAGE_MANIFESTS` BEFORE `INSTALLED_ENTRY_MANIFESTS` to match `scripts/sync-pages.ts:111-176`.
3. **`renderConfigFilesTable()` (`manage/app.js:415-436`):** Add `'src/globalAsset/index.ts'`, `'migrations/0001_initial.sql'`, `'wrangler.template.toml'` and render `not loaded` badge when `session.files.size === 0` or `!session.files.has(item.file)`.
4. **`installPageEntries()` (`manage/app.js:780-846`):** Skip entries matching `shouldExcludePath(rel)`, validate `Page.tsx` contains `export default` and zero `from ['"]node:`, and delete stale pre-existing `targetPrefix` files (if any) before inserting.

### `MNG-08`: ZIP32 Bounds Check (`manage/zip.js:196-253`)
- Before building `eocd`, assert `fileEntries.length <= 0xffff` and `offset < 0xffffffff && centralSize < 0xffffffff`; throw `new Error(...)` otherwise.

### `MNG-09`: Accessible `<button>` Sidebar Nav (`manage/index.html:31-37` + `manage/styles.css`)
- Convert `<div class="nav-item" ...>` to `<button type="button" class="nav-item" ...>` with `width:100%;background:transparent;border:0;border-left:2px solid transparent;text-align:left;font:inherit`.

---

## Phase 03 — `/manage/` Docs & Schema Parity (`MDOC-01`–`MDOC-04`)

1. **`manage/schema/trg-page.props.schema.md:13-25`:** Replace `secondaryTargetLabel`, `onSelectSecondaryTarget`, `onDecision` (`L49`) with exact `TrgPageRenderer.tsx:78-86` props: `activeTrgPageId`, `activeChat`, `entryProviderLabel`, `popupConfig?: PopupConfig`, `pageConfig?: Record<string, unknown>`, `onSelectTrgPage`, `onBackToEntry`.
2. **`manage/schema/entry-page.props.schema.md:13-40`:** Split Section 2 into `EntryPageRendererProps` (`src/runner/entryRouting.tsx:136-158`) vs `EntryPageComponentProps` (`173-198`, receives resolved `pageConfig` instead of `activeEntryPageId` & `pagesConfig`).
3. **`manage/MANIFEST.md:13`:** Change `wrangler.toml` -> `wrangler.template.toml`.
4. **`manage/schema/{page.manifest,zip-package}.schema.json:3`:** Replace `https://dev.vib.tools/ha4k/Test-project/...` `$id` with clean schema identifier `https://messenger-clone.local/manage/schema/...` (or relative URN).

---

## Phase 04 — Public Pages Popup & Orphaned Config Alignment (`PUB-01`–`PUB-03`)

1. **`PUB-01` (`InstagramEntryPage`):**
   - `src/components/entryPages/InstagramEntryPage/page.config.tsx:9-17, 49-58, 117`: add `closeAriaLabel: string` (`'Close notice'`).
   - `src/pages/entry/InstagramEntryPage/page.manifest.json:20-28`: add `"closeAriaLabel": "Close notice"`.
   - `src/components/entryPages/InstagramEntryPage/entryPopup.tsx`: import `X` from `lucide-react`, add `showCloseIcon?: boolean` (`default = true`), render top-right `X` close button matching `ChatsEntryPopup`, add `relative` on card container.
   - `src/pages/entry/InstagramEntryPage/Page.tsx:437-446`: pass `showCloseIcon={dismissPolicy.showCloseIcon}` to `<InstagramEntryPopup />`.
2. **`PUB-02` & `PUB-03` (`SupportPage` + `windowsLight`):**
   - Remove unused `backToEntryLabel` from `SupportPage/page.config.tsx` & `SupportPage/page.manifest.json`.
   - Remove unused `backLabel` from `windowsLight/page.config.tsx` & `windowsLight/page.manifest.json`.
   - Update `src/components/pageConfig.test.ts` lines `90, 162-176` accordingly and run `npm run pages:sync`.

---

## Phase 05 — Test DX, Cold-Start Profile & Cloudflare Infra/Docs (`INFRA-01`–`INFRA-05`)

1. **`INFRA-01` (`package.json:27`):** Update `"pretest"` or `scripts/adminApp.test.ts` so `npm test` builds `admin/` automatically if `admin/dist/assets` is missing (`node -e "const fs=require('fs'),cp=require('child_process');if(!fs.existsSync('admin/dist/assets'))cp.execSync('npm run build:admin',{stdio:'inherit'})"` or `npm run build:admin` in `pretest`).
2. **`INFRA-02` (`scripts/cf-auto-provision.ts:752-858`):** Detect target environment from `env.CF_PAGES_BRANCH` (if non-empty and not `'main'`/`'master'` -> patch `preview` only, otherwise patch `production` only; when patching local CLI without branch, never drop existing `secret_text` keys or avoid overwriting inactive env's secrets), plus unit test in `functions/api/cloudflareApi.test.ts`.
3. **`INFRA-03` (`src/core/apiEngine.ts:575-577`):**
```ts
// BEFORE:
  let hasAppliedInitialConfiguredProfiles =
    options.initialAppConfig?.profiles?.defaultMode === undefined ||
    appConfig.profiles.randomizeOnReload;

// AFTER:
  let hasAppliedInitialConfiguredProfiles =
    appConfig.profiles.defaultMode === 'default' ||
    appConfig.profiles.randomizeOnReload;
```
*(Wait: verify in Phase 05 that `syncFromPersistence()` runs BEFORE lines `819-834`, so if DB/R2 already has `snapshot.profileConfig`, `!hasPersistedProfileConfig` is `false` and saved DB state is NEVER overwritten; ONLY when no persisted state exists AND configured `defaultMode !== 'default'` & `!randomizeOnReload`, it applies on cold start!)*
4. **`INFRA-04` (`admin/CLOUDFLARE-DEPLOY.md:39`):** Update `"(stored in memory only)"` -> `"(stored only in browser sessionStorage for the active tab, never in VITE_* bundles)"`.
5. **`INFRA-05` (`CLOUDFLARE-DEPLOY.md:61`, `.env.example`, `admin/index.html:10`):** Align `CF_R2_BUCKET_NAME=messenger-clone-r2`, document `CF_AUTO_PROVISION_STRICT=false` if desired, and simplify `admin/index.html:10` `<body class="antialiased">` so `[data-theme]` CSS tokens apply cleanly without pre-mount `zinc` flash, then rebuild `admin/dist/`.
