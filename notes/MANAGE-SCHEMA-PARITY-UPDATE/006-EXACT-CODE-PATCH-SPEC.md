# `006` — Exact Code Patch Specification (`Baseline 16`)

---

## Phase 01 Patches (`MS-01`, `MS-02`, `MS-03`)

### Patch `P1-01` (`MS-01`): Enforce `m.config.pageId === m.pageId` in `manage/app.js`
- **File:** `manage/app.js` (L135–136)
- **Before:**
```js
  if (!m.config || typeof m.config !== 'object' || Array.isArray(m.config)) return 'config object required.';
  return null;
```
- **After:**
```js
  if (!m.config || typeof m.config !== 'object' || Array.isArray(m.config)) return 'config object required.';
  if (m.config.pageId !== m.pageId) return 'config.pageId must match top-level pageId.';
  return null;
```

### Patch `P1-02` (`MS-02`): Support Arrays in `src/core/pageManifest.ts`
- **File:** `src/core/pageManifest.ts` (L79–82, L156–167)
- **Spec:** In `resolveConfigFromShape()`, if `Array.isArray(baseVal)`, return `Array.isArray(rawVal) ? [...rawVal] : [...baseVal]`. In `validateConfigPatchAgainstShape()`, if `Array.isArray(baseVal)`, reject non-arrays (`!Array.isArray(rawVal)`) and set `patch[key] = [...rawVal]`.

### Patch `P1-03` (`MS-03`): Fix `"workspace-control"` & Freeze `page_configs` DB Schema
- **Files:** `manage/schema/entry-page.props.schema.md` (L40), `manage/schema/db-page-configs.schema.md` (new), `manage/schema/MANIFEST.md`, `manage/schema/README.md`, `manage/agent-index.json`
- **Spec:** Replace `pageId: "workspace"` with `pageId: "workspace-control"` in `entry-page.props.schema.md`, and add `db-page-configs.schema.md` documenting `page_configs` (`page_id`, `page_group`, `schema_version`, `config_json`, `updated_at`) and `ENTRY_PAGE_IDS` parity.
