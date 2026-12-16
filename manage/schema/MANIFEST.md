# `manage/schema/` — Schema Manifest (Frozen `schemaVersion: 1`)

| File | Format | Scope | Authoritative Code Counterpart |
| :--- | :--- | :--- | :--- |
| `README.md` | Markdown | Freeze policy & schema index | `src/core/pageManifest.ts` |
| `MANIFEST.md` | Markdown | Machine/AI-readable inventory of `manage/schema/` | — |
| `page.manifest.schema.json` | JSON Schema 2020-12 | Strict `page.manifest.json` contract | `validatePageManifest()` in `src/core/pageManifest.ts` |
| `zip-package.schema.json` | JSON Schema 2020-12 | `/manage/` ZIP import/export structure | `manage/app.js`, `manage/zip.js` |
| `entry-page.props.schema.md` | TypeScript Spec | `EntryPageComponentProps` / `EntryPageRendererProps` & `group: "entry"` contract | `src/runner/entryRouting.tsx` |
| `trg-page.props.schema.md` | TypeScript Spec | `TrgPageCommonProps` & `group: "trg"` contract | `src/trgCore/TrgPageRenderer.tsx`, `src/trgCore/trgRouting.ts` |
| `db-page-configs.schema.md` | SQL / DB Contract | `page_configs` table & dynamic `ENTRY_PAGE_IDS` / `INSTALLED_ENTRY_PAGE_IDS` / `PAGE_MANIFESTS` group parity | `src/core/db/schema.ts`, `src/core/db/sqlStateStore.ts` |
