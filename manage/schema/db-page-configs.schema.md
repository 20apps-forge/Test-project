# Frozen Contract — Database `page_configs` Table & App.Config Parity

> **Source of Truth:** [`src/core/db/schema.ts`](../../src/core/db/schema.ts) (L29–35) & [`src/core/db/sqlStateStore.ts`](../../src/core/db/sqlStateStore.ts) (L22–35, L100–105)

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
2. **`page_group` (`'entry' | 'trg'`):** `sqlStateStore.ts` derives `page_group` via `resolvePageGroup(pageId)` using `VALID_ENTRY_PAGE_ID_SET = new Set([...Object.values(ENTRY_PAGE_IDS), ...INSTALLED_ENTRY_PAGE_IDS])` and `PAGE_MANIFESTS[pageId]?.group === 'entry'`. Any newly installed `group: "entry"` page synced via `npm run pages:sync` automatically persists with `page_group = 'entry'`.
3. **`config_json`:** Stores JSON-serialized `manifest.config` validated against default shape by `resolveConfigFromShape()` and `validateConfigPatchAgainstShape()` (`src/core/pageManifest.ts`), supporting nested objects, strings, finite numbers, booleans, and JSON arrays.
