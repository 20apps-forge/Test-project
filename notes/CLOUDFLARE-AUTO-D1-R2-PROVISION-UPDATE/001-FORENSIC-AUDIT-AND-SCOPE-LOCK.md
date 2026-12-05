# `001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md`
## Root Public Project — Idempotent Build-Time Cloudflare D1 & R2 Auto-Provisioning Forensic Audit & Strict Scope Lock

- **Locked Baseline:** [`notes/BASELINE/46_PRE_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md`](../BASELINE/46_PRE_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md) (`126 / 126` tests PASS, `0` TS errors)
- **Matched Report:** [`notes/031-CLOUDFLARE-AUTO-D1-R2-BUILD-PROVISIONING-FORENSIC-AUDIT-REPORT.md`](../031-CLOUDFLARE-AUTO-D1-R2-BUILD-PROVISIONING-FORENSIC-AUDIT-REPORT.md)

---

## 1. Forensic Findings Matrix (`CF-AUTO-01` – `CF-AUTO-05`)

| ID | Target File(s) & Exact Lines | Verified Gap at `Baseline 46` | Required Fix & Target Phase |
| :--- | :--- | :--- | :--- |
| **`CF-AUTO-01`** | `/wrangler.toml` (`Lines 10–16`) | `[[d1_databases]]` is commented out with placeholder `<your-d1-database-id>` and no `[[r2_buckets]]` block exists. | Add managed `BEGIN/END AUTO-PROVISIONED BINDINGS` markers in `/wrangler.toml` so `scripts/cf-auto-provision.ts` can idempotently inject/update `[[d1_databases]]` (`binding = "DB"`) and `[[r2_buckets]]` (`binding = "APP_R2"`) (**`Phase 01`**). |
| **`CF-AUTO-02`** | `/scripts/cf-auto-provision.ts` (NEW) & `/package.json` (`Lines 15–31`) | `npm run build` and `npm run cf:build` do not auto-provision D1 or R2 when `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are set. | Create idempotent `scripts/cf-auto-provision.ts` (skips cleanly with exit `0` when credentials are unset; queries existing D1 & R2 first, creates only on first build, applies `migrations/0001_initial.sql`, reuses existing UUID/bucket on all subsequent rebuilds, updates `/wrangler.toml` & Cloudflare Pages `deployment_configs`) and wire `"cf:provision": "tsx scripts/cf-auto-provision.ts"` into `prebuild` and `precf:build` (**`Phase 01`**). |
| **`CF-AUTO-03`** | `/functions/api/r2StateStore.ts` (NEW) | No Cloudflare R2 edge persistence or D1+R2 snapshot backup adapter exists in `functions/api/`. | Create zero-`node:` `functions/api/r2StateStore.ts` exporting `R2BucketLike`, `isR2BucketLike()`, `createR2StateStore()` (with `_r2Rev` optimistic revision tracking), and `createD1WithR2BackupPersistence()` (primary D1 SQL with non-blocking R2 snapshot backup & cold-boot fallback) (**`Phase 01`**). |
| **`CF-AUTO-04`** | `/functions/api/[[path]].ts` (`Lines 17–30, 110–115, 177–260`) | `CloudflarePagesEnv` lacks `APP_R2?: R2BucketLike` and `createPagesApiHandler` does not route or mirror to `APP_R2`. | Add `APP_R2?: R2BucketLike` to `CloudflarePagesEnv`, include `env?.APP_R2` in `hasPersistentBinding`, wrap `createD1Persistence(d1Binding)` with `createD1WithR2BackupPersistence(..., r2Binding)` when both `DB` and `APP_R2` are bound (`storageLabel: 'cloudflare-d1+r2'`), and route standalone `APP_R2` via `createR2StateStore(r2Binding)` (`storageLabel: 'cloudflare-r2'`) (**`Phase 01`**). |
| **`CF-AUTO-05`** | `/.env.example`, `/functions/api/cloudflareApi.test.ts`, `/docs/guides/cloudflare-deployment.md` | Build-time auto-provisioning env vars are undocumented and untested against first-build create vs. second-build reuse. | Document optional `CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` in `/.env.example` & `/docs/guides/cloudflare-deployment.md`, add unit tests in `/functions/api/cloudflareApi.test.ts` verifying idempotent 1st-build create vs 2nd-build reuse + `r2StateStore` / `DB+APP_R2`, and freeze `Baseline 47` (**`Phase 02`**). |
| **`CF-AUTO-06`** | `/wrangler.template.toml` (NEW), `/wrangler.toml` (REMOVED from Git), `/.gitignore`, `/package.json`, `/scripts/cf-auto-provision.ts`, `/functions/api/cloudflareApi.test.ts` | When `/wrangler.toml` exists in Git before `npm run build` starts, Cloudflare Pages enables `Wrangler configuration file (BETA)` mode at pre-build time (`10:58:42Z`), overriding plain-text variables entered in the Cloudflare Pages setup wizard (`Build environment variables: (none found)`) and wiping Dashboard plain-text variables post-build (`10:58:54Z`). | Replace committed `/wrangler.toml` with `/wrangler.template.toml` (gitignoring `/wrangler.toml`), auto-detect Pages project name from `CF_PAGES_PROJECT_NAME` or `CF_PAGES_URL` (`resolvePagesProjectName`), persist `CLOUDFLARE_API_TOKEN` & `API_AUTH_TOKEN` as `secret_text` + non-secret vars as `plain_text` via `PATCH /pages/projects/{project}`, and generate `/wrangler.toml` dynamically with `[[d1_databases]]`, `[[r2_buckets]]`, and `[vars]` only during provisioning (**`Phase 03`**). |
| **`CF-AUTO-07`** | `/scripts/cf-auto-provision.ts`, `/functions/api/cloudflareApi.test.ts` | When `.env` is imported or pasted into Cloudflare Pages, `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` may contain surrounding quotes (`"..."` / `'...'`), a `Bearer ` prefix, a Dashboard URL, swapped values, or a mismatched Account ID / Zone ID, causing Cloudflare REST API v4 to return `10000: Authentication error` on `D1 list lookup`. | Add `sanitizeCloudflareToken()` (stripping quotes, `Bearer `, `Authorization:`, inline comments) and `sanitizeCloudflareAccountId()` (extracting 32-char hex ID from URLs/quotes), auto-detect swapped token/account env vars, omit `Content-Type: application/json` on bodyless `GET` requests, and auto-discover/recover the token's authorized Account ID via `GET /client/v4/accounts` whenever `CLOUDFLARE_ACCOUNT_ID` is omitted or returns `10000: Authentication error`, plus diagnostic `/user/tokens/verify` reporting (**`Phase 04`**). |

---

## 2. Strict Per-Phase Scope Lock

### Phase 01 Scope Lock (`CF-AUTO-01`, `CF-AUTO-02`, `CF-AUTO-03`, `CF-AUTO-04`)
- **Allowed Files to Create/Modify:**
  1. `/functions/api/r2StateStore.ts` (NEW)
  2. `/functions/api/[[path]].ts`
  3. `/scripts/cf-auto-provision.ts` (NEW)
  4. `/wrangler.toml`
  5. `/package.json`
  6. `/.env.example`
  7. `notes/CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE/{003,004,005}-*.md` & `project/changelog/phase-and-update-logs.md`
- **Strictly Forbidden (Out-of-Scope in Phase 01):**
  - Zero edits to `src/**` (`src/App.tsx`, `src/pages/**`, `src/components/**`, `src/core/**`), `admin/**`, `manage/**`, `server.ts`, or `metadata.json`.

### Phase 02 Scope Lock (`CF-AUTO-05` — Automated Tests, Docs Sync & `Baseline 47` Freeze)
- **Allowed Files to Create/Modify:**
  1. `/functions/api/cloudflareApi.test.ts`
  2. `/docs/guides/cloudflare-deployment.md`
  3. `/project/architecture/server-and-api.md` & `/project/modules/data-and-testing.md` & `/project/changelog/phase-and-update-logs.md`
  4. `/notes/BASELINE/47_POST_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md` (NEW) & `/notes/BASELINE/MANIFEST.md`
  5. `/notes/MANIFEST.md` & `/notes/CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE/{README,003,004,005}-*.md`
- **Strictly Forbidden (Out-of-Scope in Phase 02):**
  - Zero edits to `src/**`, `admin/**`, `manage/**`, `server.ts`, or `metadata.json`.

### Phase 03 Scope Lock (`CF-AUTO-06` — Setup-Wizard ENV Preservation, `wrangler.template.toml` Dynamic Generation & `Baseline 51` Freeze)
- **Allowed Files to Create/Modify/Delete:**
  1. `/wrangler.template.toml` (NEW) & `/wrangler.toml` (REMOVED from Git tracking; generated dynamically only when provisioning)
  2. `/.gitignore` & `/package.json`
  3. `/scripts/cf-auto-provision.ts`
  4. `/functions/api/cloudflareApi.test.ts`
  5. `/CLOUDFLARE-DEPLOY.md`, `/README.md`, `/docs/guides/cloudflare-deployment.md`, `/.aistudio/artifacts/brain/79ed9dad-1b4f-4023-8461-f8ad77628623/CLOUDFLARE-BUILD-AND-DEPLOY-GUIDE.md`
  6. `/project/architecture/folder-structure-and-setup.md`, `/project/changelog/phase-and-update-logs.md`, `/notes/**` (`Baseline 51`)
- **Strictly Forbidden (Out-of-Scope in Phase 03):**
  - Zero edits to `src/**`, `admin/**`, `manage/**`, `server.ts`, or `metadata.json`.

### Phase 04 Scope Lock (`CF-AUTO-07` — Token/Account Sanitization, Auto-Account Discovery on `10000: Authentication error` & `Baseline 52` Freeze)
- **Allowed Files to Create/Modify:**
  1. `/scripts/cf-auto-provision.ts`
  2. `/functions/api/cloudflareApi.test.ts`
  3. `/project/changelog/phase-and-update-logs.md` & `/notes/**` (`Baseline 52`)
- **Strictly Forbidden (Out-of-Scope in Phase 04):**
  - Zero edits to `src/**`, `admin/**`, `manage/**`, `server.ts`, or `metadata.json`.
