# Forensic Audit & Exact Scope Lock — `CLOUDFLARE-D1-HEALTH-FIX`

**Date:** `2026-12-15`  
**Trigger:** Live Cloudflare Pages production deployment (`public-bsd` with `DB` = `messenger-db` D1 binding + `APP_R2` = `messenger-storage` R2 binding) returned HTTP `503` on `/api/health` (`{"ok": false, "service": "messenger-clone-api"}`) and `[HTTP_503] Request failed` on Admin Control Center V2 login (`GET /api/admin/health`).

---

## Verified Root Causes

1. **`D1-HEALTH-01` — `pragma_table_info('workspace_tasks')` blocked by Cloudflare D1 (`src/core/db/sqlStateStore.ts:170-180`):**
   - `ensureWorkspaceTasksDetailsColumn()` executed `SELECT name FROM pragma_table_info('workspace_tasks')` on SQLite/D1.
   - Cloudflare D1 rejects table-valued `pragma_table_info(...)` at the SQLite authorizer layer (`SQLITE_AUTH: not authorized`), whereas local `node:sqlite` unit-test mocks permitted it.
   - Every `ensureSchema()` call failed and reset `schemaReadyPromise = null`, causing `ping()` to catch the error and return `false` (`HTTP 503` on `/api/health` and `/api/admin/health`).
2. **`D1-HEALTH-02` — Sequential multi-line DDL execution in `ensureSchema()` (`src/core/db/sqlStateStore.ts:182-196`):**
   - Executing 7 multi-line `SCHEMA_STATEMENTS` sequentially inside `ping()` added 9 serial D1 round-trips against the `3000ms` health timeout in `apiEngine.ts`.
   - When `db.connector === 'cloudflare-d1'`, combining flattened semicolon-separated `SCHEMA_STATEMENTS` into a single `db.exec(...)` call cuts schema setup to 1 D1 round-trip without altering `d1.batch()` write call counts.
3. **`D1-HEALTH-03` — Raw multi-line SQL passed to `d1.exec()` (`functions/api/edgeDbAdapter.ts:98`):**
   - `createD1InstanceConnector.exec(sql)` passed unnormalized multi-line SQL directly to `d1.exec(sql)`, where Cloudflare D1's `exec()` parser can fail on embedded newlines (`D1_EXEC_ERROR: incomplete input`).
4. **`D1-HEALTH-04` — Opaque `/api/admin/health` `503` payload (`src/core/apiEngine.ts:1831-1841`):**
   - When `storageHealthy === false`, `/api/admin/health` omitted `code` and `error`, causing `admin/src/api.ts` to surface generic `[HTTP_503] Request failed` instead of `[STORAGE_UNHEALTHY] Active storage backend (...) failed health check`.

---

## Exact Scope Lock (Allowed Files Only)

- **Runtime Source (3 files only):**
  - `src/core/db/sqlStateStore.ts` (`D1-HEALTH-01`, `D1-HEALTH-02`)
  - `functions/api/edgeDbAdapter.ts` (`D1-HEALTH-03`)
  - `src/core/apiEngine.ts` (`D1-HEALTH-04`)
- **Regression Tests (2 files only):**
  - `src/core/db/sqlStateStore.test.ts`
  - `functions/api/cloudflareApi.test.ts`
- **Governance & Changelog Docs:**
  - `notes/CLOUDFLARE-D1-HEALTH-FIX/*`, `notes/MANIFEST.md`, `notes/003-PHASE-COMPLETION-LOG.md`, `notes/004-ERROR-HANDLING.md`, `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`, `project/changelog/phase-and-update-logs.md`.
- **Zero changes** to `src/pages/**`, `src/components/**`, `admin/**`, `manage/**`, `server.ts`, or `wrangler.template.toml`.
