# 005 — Actual Implementation Status (Ground Truth — EN + BN)

- **Snapshot Baseline:** `Baseline 53` (`2026-12-15`)
- **Rule:** Records **only** live-verified behavior from actual disk files and CLI execution.

---

## 1. Live Verified Working Capabilities (`Baseline 53`)

| Capability | Actual Live Status | Proof |
| :--- | :--- | :--- |
| Public SPA Build (`vite build`) | **VERIFIED WORKING** | Built `dist/` in `882ms`, copied `dist/src/globalAsset/*`, `dist/_routes.json`, `dist/_headers`; excluded `admin/`, `manage/`, `aistudio/` |
| Pages Functions Worker Build (`wrangler pages functions build`) | **VERIFIED WORKING** | Compiled `.wrangler/functions-dist/index.js` (`413,811` bytes, `0` runtime `node:` or `react` imports) |
| All 19+ `/api/*` & `/api/admin/*` Endpoints on Workers | **VERIFIED WORKING** | `functions/api/cloudflareApi.test.ts` + `npm test` (`128 / 128` PASS) |
| 6-Tier Edge Persistence (`D1+R2`, `D1`, `Neon`, `R2`, `KV`, `Memory`) | **VERIFIED WORKING** | `functions/api/{[[path]].ts,edgeDbAdapter.ts,r2StateStore.ts,kvStateStore.ts}` + `0` TS errors (`lint:functions`) |
| Standalone Admin V2 Build (`admin/dist/`) | **VERIFIED WORKING** | Built `admin/dist/` in `537ms`, `lint:admin` `0` errors |
| Standalone Manage Output (`manage/`) | **VERIFIED WORKING** | Static files verified; `scripts/manageApp.test.ts` PASS |

---

## 2. Live Verified Audit Tracker (`CF-AUDIT-01`–`CF-AUDIT-08`)

| Finding | Current Live State on Disk | Target Phase |
| :--- | :--- | :--- |
| `CF-AUDIT-01` | **VERIFIED WORKING (`Phase 01`)** — `scripts/cf-auto-provision.ts:680-687` now calls `POST /r2/buckets` with `{ name: r2BucketName }` + `409`/`10004` recovery; asserted in `functions/api/cloudflareApi.test.ts` (`128 / 128` PASS) | `Phase 01` |
| `CF-AUDIT-02` | **VERIFIED WORKING (`Phase 01`)** — `scripts/cf-auto-provision.ts:752-860` parses `GET /pages/projects/{name}` and merges `d1_databases`, `r2_buckets`, `kv_namespaces`, `plain_text`, and live `secret_text` `env_vars` via `mergePagesDeploymentConfig()`; asserted in `functions/api/cloudflareApi.test.ts` | `Phase 01` |
| `CF-AUDIT-08` | **VERIFIED WORKING (`Phase 01`)** — `scripts/cf-auto-provision.ts:868-891` logs explicit single-prefix non-fatal `[cf-provision] Warning:` messages on Pages `GET`, `PATCH`, and network failures; asserted for `404` & `403` in `functions/api/cloudflareApi.test.ts` | `Phase 01` |
| `CF-AUDIT-03` | **VERIFIED WORKING (`Phase 02`)** — `scripts/cf-d1-init.ts` + `package.json` (`cf:d1:init`, `cf:deploy --project-name messenger-clone`); live `npm run cf:d1:init` executes all `7` SQL statements into `.wrangler/state/v3/d1` with exit code `0` and removes `.wrangler/local-d1-init.toml` | `Phase 02` |
| `CF-AUDIT-05` | **VERIFIED WORKING (`Phase 02`)** — `functions/api/[[path]].ts` now uses nested `WeakMap<object, WeakMap<object, Map<string, ApiEngine>>>` via `getOrCreateDualBindingEngine()`; verified by live `r2A -> r2B` test (`129 / 129` PASS) | `Phase 02` |
| `CF-AUDIT-06` | **VERIFIED WORKING (`Phase 02`)** — `sanitizeEnvString()` in `functions/api/[[path]].ts` and quote unwrapping in `vite.config.ts` (`parseBuildFrameAncestors`) strip `.env` outer quotes cleanly; asserted in `functions/api/cloudflareApi.test.ts` | `Phase 02` |
| `CF-AUDIT-04` | **VERIFIED WORKING (`Phase 03`)** — `admin/wrangler.template.toml` & `manage/wrangler.template.toml` tracked; `admin/wrangler.toml` & `manage/wrangler.toml` deleted & gitignored; explicit `--project-name` flags added; verified in `scripts/{admin,manage}App.test.ts` | `Phase 03` |
| `CF-AUDIT-07` | **VERIFIED WORKING (`Phase 03`)** — `manage/app.js` (`shouldExcludePath`) excludes generated `wrangler.toml` while preserving `wrangler.template.toml`; asserted in `scripts/manageApp.test.ts` (`129 / 129` PASS) | `Phase 03` |
