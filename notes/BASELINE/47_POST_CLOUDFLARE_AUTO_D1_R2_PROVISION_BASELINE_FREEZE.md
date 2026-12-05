# `47_POST_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md`
## Verified Post-`CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE` Production Baseline Freeze (`Baseline 47`)

- **Frozen Timestamp:** `2026-12-05T00:13:00-08:00`
- **Previous Baseline:** [`46_PRE_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md`](./46_PRE_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md)
- **Completed Track:** [`notes/CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE/`](../CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE/README.md) (`Phase 01`–`Phase 02` — `2 / 2` Completed)
- **Resolved Findings:** `CF-AUTO-01` through `CF-AUTO-05` (`5 / 5` Resolved & Automated-Test Verified)

---

## 1. Verified Build, Test & Type-Check Gate Results at `Baseline 47`

| Verification Command | Verified Result |
| :--- | :--- |
| `npm run pages:sync` | `[pages:sync] Generated registries for 2 entry + 2 trg pages.` |
| `npm run cf:provision` | `[cf-provision] Skipped (CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID not set)` (exit `0`) |
| `npm test` | **`127 / 127` tests PASS (`0` failures)** across `16` test files |
| `npm run lint` | **`0` TypeScript errors** (`lint:app`, `lint:functions`, `lint:admin`) |
| `npm run build` | **`✓ built in 751ms`** (`dist/` with zero warnings) |
| `npm run cf:build` | **`✨ Compiled Worker successfully`** (`.wrangler/functions-dist/index.js` with `0` `node:` imports) |

---

## 2. Locked Production Capabilities at `Baseline 47`
1. **Idempotent Build-Time Cloudflare D1 & R2 Auto-Provisioning (`CF-AUTO-01`, `CF-AUTO-02`):**
   - `/scripts/cf-auto-provision.ts` (`npm run cf:provision` hooked into `prebuild` and `precf:build` in `/package.json`) checks `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
   - **1st Build:** Creates D1 database (`CF_D1_DATABASE_NAME`, default `messenger-db`), initializes `migrations/0001_initial.sql` (`7` idempotent SQL tables), creates R2 bucket (`CF_R2_BUCKET_NAME`, default `messenger-clone-r2`), patches Cloudflare Pages project bindings (`CF_PAGES_PROJECT_NAME`, default `messenger-clone`), and writes active `[[d1_databases]]` (`DB`) and `[[r2_buckets]]` (`APP_R2`) bindings between `# BEGIN AUTO-PROVISIONED BINDINGS` and `# END AUTO-PROVISIONED BINDINGS` in `/wrangler.toml`.
   - **2nd+ Rebuilds / Redeploys:** Queries Cloudflare REST API v4 first (`GET /d1/database?name=messenger-db` and `GET /r2/buckets/messenger-clone-r2`), detects existing D1 `uuid` and R2 bucket, and **reuses them idempotently** with zero duplicate resource creation calls.
2. **Edge R2 State Store & D1+R2 Automatic Backup Mirror (`CF-AUTO-03`, `CF-AUTO-04`):**
   - `/functions/api/r2StateStore.ts` (`createR2StateStore`, `createD1WithR2BackupPersistence`, `isR2BucketLike`, `R2RevisionConflictError` with `0` `node:` imports).
   - `/functions/api/[[path]].ts` supports `DB + APP_R2` dual mode (`storageMode: 'cloudflare-d1+r2'`, D1 primary SQL + R2 JSON backup mirror + cold empty-D1 recovery from R2) and standalone `APP_R2` (`storageMode: 'cloudflare-r2'` with HTTP `409 KV_REVISION_CONFLICT` optimistic concurrency protection).
3. **Automated Regression Suite (`CF-AUTO-05`):**
   - `/functions/api/cloudflareApi.test.ts` (`CLOUDFLARE-AUTO-D1-R2-PROVISION Phases 01-02 (CF-AUTO-01..05)`) verifies missing-credentials clean skip, 1st-build create + SQL migration + `wrangler.toml` injection, 2nd-build reuse with `0` creation calls, `cloudflare-d1+r2` dual backup + cold empty-D1 recovery, and standalone `cloudflare-r2` `409` revision conflict handling.
