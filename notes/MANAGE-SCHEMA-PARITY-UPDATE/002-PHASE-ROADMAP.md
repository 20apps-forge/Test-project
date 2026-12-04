# `002` — A–Z Implementation Roadmap (`Baseline 16`)

> **Total Phases:** `1` Scope-Locked Phase (`Phase 01`)

---

## Phase 01: `/manage/` Schema, Config & DB Parity Sync (`MS-01`, `MS-02`, `MS-03`)
1. **`MS-01` (`manage/app.js`):** Enforce `m.config.pageId === m.pageId` inside `validateManifestObject()`.
2. **`MS-02` (`src/core/pageManifest.ts`):** Add `Array.isArray(baseVal)` handling to `resolveConfigFromShape()` and `validateConfigPatchAgainstShape()` (preserving JSON arrays safely so `/manage/` and `PATCH /api/config` are 100% aligned).
3. **`MS-03` (`manage/schema/` & `manage/agent-index.json`):** Fix `pageId: "workspace-control"` in `manage/schema/entry-page.props.schema.md`, create `manage/schema/db-page-configs.schema.md` freezing the `page_configs` DB table & `ENTRY_PAGE_IDS` parity contract, and register it in `manage/schema/MANIFEST.md`, `manage/schema/README.md`, and `manage/agent-index.json`.
- **Untouched:** All React UI views, `server.ts`, `[[path]].ts`, `sqlStateStore.ts`, `db/schema.ts`, and `DEMO-01`–`DEMO-05`.
