# `manage/schema/` — Frozen Page Schemas & Contracts

> **Status:** **FROZEN (`schemaVersion: 1`)**
> **Authoritative Validator:** [`src/core/pageManifest.ts`](../../src/core/pageManifest.ts) & [`scripts/sync-pages.ts`](../../scripts/sync-pages.ts)

Do **not** alter these schemas unless `src/core/pageManifest.ts` and `scripts/sync-pages.ts` are explicitly updated in a Scope-Locked schema migration.

## Schema Files
- [`MANIFEST.md`](./MANIFEST.md) — AI & developer inventory of all frozen schema files.
- [`page.manifest.schema.json`](./page.manifest.schema.json) — Strict JSON Schema (Draft 2020-12) for `page.manifest.json`.
- [`zip-package.schema.json`](./zip-package.schema.json) — Strict JSON Schema for `/manage/` ZIP import/export packages.
- [`entry-page.props.schema.md`](./entry-page.props.schema.md) — Frozen TypeScript props & config contract for `group: "entry"` pages.
- [`trg-page.props.schema.md`](./trg-page.props.schema.md) — Frozen TypeScript props & config contract for `group: "trg"` pages.
- [`db-page-configs.schema.md`](./db-page-configs.schema.md) — Frozen SQL `page_configs` table & `ENTRY_PAGE_IDS` group parity contract.
