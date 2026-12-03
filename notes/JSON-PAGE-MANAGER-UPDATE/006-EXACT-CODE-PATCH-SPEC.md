# 006 — Exact Code Patch Specification (`Phase 01` – `Phase 06`)

This specification defines exact file paths, TypeScript contracts, and code patterns for each phase so implementation has zero guesswork.

---

## Phase 01 — `src/core/pageManifest.ts` Contract
```ts
export type PageGroup = 'entry' | 'trg';

export interface PageManifestMeta {
  title: string;
  label: string;
  description: string;
  providerName?: string; // Entry pages
  category?: string;     // Target pages
  responseEta?: string;  // Target pages
}

export interface PageManifestJson<TConfig = Record<string, unknown>> {
  schemaVersion: 1;
  pageId: string;
  group: PageGroup;
  folderName: string;
  routeIds: string[];
  meta: PageManifestMeta;
  assets: {
    photos: Record<string, string>;
    videos: Record<string, string>;
    audio: Record<string, string>;
  };
  config: TConfig;
}
```
- `resolveConfigFromShape<T>(defaultConfig: T, override: unknown): T` recursively walks `defaultConfig` keys, preserving types (`string` non-empty trimmed, finite `number`, `boolean`, plain object recursion) and falling back to `defaultConfig` on invalid values.
- `validateConfigPatchAgainstShape<T>(defaultConfig: T, rawPatch: unknown, pathPrefix: string)` rejects `__proto__`/`constructor`/`prototype`, unknown keys, and mismatched types with `{ ok: false, error }`.

---

## Phase 02 — Self-Contained Page Package & Codegen Output

### Target Folder Layout per Page
```text
src/pages/
  entry/
    ChatsPage/
      page.manifest.json
      Page.tsx
      entryPopup.tsx
      layout/
      sections/
      ui/
      assets/{photos,videos,audio}/
    InstagramEntryPage/ ...
    WorkspacePage/ ...
  trg/
    SupportPage/
      page.manifest.json
      Page.tsx
      trgPopup.tsx
      sections/
      assets/{photos,videos,audio}/
    windowsLight/ ...
```

### Generated Files (`scripts/sync-pages.ts`)
1. `src/generated/pages.manifest.gen.ts` (Pure JSON, zero React/Node imports):
   - Exports `PAGE_MANIFESTS` (keyed by `pageId`), `INSTALLED_ENTRY_MANIFESTS`, `INSTALLED_TRG_MANIFESTS`, `DEFAULT_PAGES_CONFIG`, `ENTRY_PAGE_IDS`, `TRG_PAGE_IDS`, `TRG_ROUTE_IDS`.
2. `src/generated/pages.ui.gen.ts` (Frontend React components):
   - Exports `ENTRY_PAGE_COMPONENTS: Record<string, ComponentType<any>>` and `TRG_PAGE_COMPONENTS: Record<string, ComponentType<any>>`.

### `vite.config.ts` Asset Copy Rule
- Extend `copy-unbundled-src-assets` to also copy `src/pages/{entry,trg}/*/assets/**` into `dist/src/pages/...` (filtering out `.ts`, `.tsx`, `.json`, `.gitkeep`, `.md`).

---

## Phase 03 — Active-Page Removal Fallback (`src/App.Config.ts` & `src/core/db/sqlStateStore.ts`)
```ts
// Inside resolveGlobalAppConfig():
const installedEntryIds = Object.keys(ENTRY_PAGE_REGISTRY);
if (!installedEntryIds.includes(safeBase.routing.activeEntryPageId)) {
  safeBase.routing.activeEntryPageId = installedEntryIds[0] ?? '';
}

const installedTrgRoutes = Object.keys(TRG_PAGE_REGISTRY);
if (!installedTrgRoutes.includes(safeBase.routing.activeTrgPageId)) {
  safeBase.routing.activeTrgPageId = installedTrgRoutes[0] ?? '';
}
```
- In `sqlStateStore.ts` `save()`: delete stale `page_configs` rows (`DELETE FROM page_configs WHERE page_id NOT IN (...)`) so uninstalled pages do not linger in SQLite/Postgres/D1.

---

## Phase 04 — Dev-Only `/manage/` Route (`server.ts` & `vite.config.ts`)
```ts
// Only mounted when env.NODE_ENV !== 'production'
if (env.NODE_ENV !== 'production') {
  const manageDir = path.resolve(ROOT_DIR, 'manage');
  if (fs.existsSync(manageDir)) {
    app.use('/manage', (_req, res, next) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    }, express.static(manageDir, { index: 'index.html' }));
  }
}
```
- In `vite.config.ts`, add a `configureServer(server)` plugin serving `<root>/manage/` at `/manage` in `vite` dev mode only (`apply: 'serve'`).

---

## Phase 05 — `/manage/` Tool Export Exclusion Filter
```js
const EXPORT_EXCLUDE_PREFIXES = [
  'manage/',
  'node_modules/',
  'dist/',
  '.wrangler/',
  '.git/',
  'data/',
];
```
- Every `.zip` exported from `/manage/` strictly filters out all `EXPORT_EXCLUDE_PREFIXES` and regenerates `src/generated/pages.manifest.gen.ts` + `src/generated/pages.ui.gen.ts` before packing.
