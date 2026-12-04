# `001` — Forensic Audit & Exact Scope Lock (`Baseline 16`)

> **Matched Baseline:** [`notes/BASELINE/16_FINAL_POLISH_AND_MANAGE_PARITY_BASELINE_FREEZE.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/notes/BASELINE/16_FINAL_POLISH_AND_MANAGE_PARITY_BASELINE_FREEZE.md)
> **Source Audit:** [`notes/014-MANAGE-SCHEMA-PARITY-FORENSIC-AUDIT-REPORT.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/notes/014-MANAGE-SCHEMA-PARITY-FORENSIC-AUDIT-REPORT.md)

---

## 1. Verified `/manage/` Schema, Config & DB Findings (`MS-01`–`MS-03`)

| ID | Severity | File(s) & Lines | Summary | Assigned Phase |
| :--- | :--- | :--- | :--- | :--- |
| **`MS-01`** | Medium | `manage/app.js` (L135), `manage/schema/page.manifest.schema.json` (L81–91) | `validateManifestObject()` checks `m.config` is an object but never enforces `m.config.pageId === m.pageId` | **Phase 01** |
| **`MS-02`** | Medium | `src/core/pageManifest.ts` (L79–106, L156–200), `manage/app.js` (L261–276) | `/manage/` supports editing `Array` fields in `manifest.config`, but `pageManifest.ts` omits `Array.isArray(baseVal)` | **Phase 01** |
| **`MS-03`** | Low-Medium | `manage/schema/entry-page.props.schema.md` (L40), `src/core/db/schema.ts` (L29–35), `src/core/db/sqlStateStore.ts` (L28, L93–95) | `entry-page.props.schema.md` says `pageId: "workspace"` instead of `"workspace-control"`, and DB `page_configs` contract is missing from `manage/schema/` | **Phase 01** |

---

## 2. Phase 01 Scope Lock (`/manage/` Schema, Config & DB Parity Sync)
- **Allowed Files:**
  - `manage/app.js`
  - `src/core/pageManifest.ts`
  - `manage/schema/entry-page.props.schema.md`
  - `manage/schema/db-page-configs.schema.md` (new)
  - `manage/schema/MANIFEST.md`
  - `manage/schema/README.md`
  - `manage/agent-index.json`
- **Strictly Forbidden Outside Scope:** No changes to React UI pages, `server.ts`, `functions/api/[[path]].ts`, `src/core/db/schema.ts`, `sqlStateStore.ts`, or `DEMO-01`–`DEMO-05`.
