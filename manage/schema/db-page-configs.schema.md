# Frozen Contract — Database `page_configs` Table & App.Config Parity

> **Source of Truth:** [`src/core/db/schema.ts`](../../src/core/db/schema.ts) (L29–35) & [`src/core/db/sqlStateStore.ts`](../../src/core/db/sqlStateStore.ts) (L28, L93–95)

## 1. SQL Table Definition (`page_configs`)
```sql
CREATE TABLE IF NOT EXISTS page_configs (
  page_id TEXT PRIMARY KEY,
  page_group TEXT NOT NULL,
  schema_version INTEGER NOT NULL DEFAULT 1,
  config_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
)
```

## 2. Parity Rules with `/manage/` & `src/App.Config.ts`
1. **`page_id`:** Matches `page.manifest.json` -> `pageId` (`^[a-zA-Z0-9][a-zA-Z0-9-]*$`).
2. **`page_group` (`'entry' | 'trg'`):** `sqlStateStore.ts` derives `page_group` via `ENTRY_PAGE_IDS` (`src/App.Config.ts`). Any new `entry` page registered in `src/App.Config.ts` MUST be added to `ENTRY_PAGE_IDS` so DB persistence records `page_group = 'entry'`.
3. **`config_json`:** Stores JSON-serialized `manifest.config` validated against default shape by `resolveConfigFromShape()` and `validateConfigPatchAgainstShape()` (`src/core/pageManifest.ts`), supporting nested objects, strings, finite numbers, booleans, and JSON arrays.
