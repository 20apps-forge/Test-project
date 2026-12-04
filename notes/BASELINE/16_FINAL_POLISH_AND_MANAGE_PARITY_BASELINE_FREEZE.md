# Baseline 16 — Final Polish & `/manage/` Schema Parity Baseline Freeze

> **Status:** **ACTIVE AUTHORITATIVE CONTINUATION BASELINE**
> **Repository:** [`ha4k/Test-project`](https://dev.vib.tools/ha4k/Test-project/src/branch/main) (`main` branch)
> **Verified HEAD Commit:** [`f7655115e9f691d3eb8a206b3eb024883f8ae585`](https://dev.vib.tools/ha4k/Test-project/commit/f7655115e9f691d3eb8a206b3eb024883f8ae585)
> **Supersedes:** `15_MANAGE_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md`
> **Matched Forensic Audit:** [`notes/014-MANAGE-SCHEMA-PARITY-FORENSIC-AUDIT-REPORT.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/notes/014-MANAGE-SCHEMA-PARITY-FORENSIC-AUDIT-REPORT.md)
> **Active Update Track:** [`notes/MANAGE-SCHEMA-PARITY-UPDATE/`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/notes/MANAGE-SCHEMA-PARITY-UPDATE) (`Phase 01`, currently `0/1` completed)

---

## Frozen Baseline State Snapshot
1. **`FINAL-PRODUCTION-POLISH-UPDATE` (`2/2` Phases Completed):**
   - `P-01` (UI `setApiAuthToken` + `sessionStorage` + `WorkspacePage` Bearer token UI), `P-04` (Node `postgresql`/`neon` `forceSyncOnRead: true` default), `P-02` (`manage/app.js` validator & codegen parity), `P-03` (`package.json` `sync:pages`/`typecheck` aliases + `manage/` CLI docs sync).
2. **Matched Open Scope-Locked Findings (`MS-01`–`MS-03`):**
   - **`MS-01` (Medium):** Enforce `m.config.pageId === m.pageId` in `manage/app.js` (`validateManifestObject`).
   - **`MS-02` (Medium):** Add `Array.isArray(baseVal)` support in `src/core/pageManifest.ts` (`resolveConfigFromShape` & `validateConfigPatchAgainstShape`).
   - **`MS-03` (Low-Medium):** Fix `"workspace-control"` in `manage/schema/entry-page.props.schema.md` and freeze DB `page_configs` contract in `manage/schema/db-page-configs.schema.md`.
