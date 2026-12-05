# `002-PHASE-ROADMAP.md`
## Step-by-Step 2-Phase Implementation Roadmap (`CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE`)

- **Locked Baseline:** [`notes/BASELINE/46_PRE_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md`](../BASELINE/46_PRE_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md)
- **Total Phases:** `2` (`Phase 01` → `Phase 02`)

---

## Phase 01 — Edge R2 Adapter (`r2StateStore.ts`), `[[path]].ts` D1+R2 Integration & Idempotent Build Auto-Provisioner (`scripts/cf-auto-provision.ts`)

### What Will Be Implemented (`CF-AUTO-01` – `CF-AUTO-04`)
1. **Create `/functions/api/r2StateStore.ts` (`CF-AUTO-03`):**
   - Pure Web-Standard Cloudflare R2 state adapter (`0` `node:` imports) implementing `R2BucketLike`, `isR2BucketLike()`, `createR2StateStore()` (storing `messenger-clone:api-state:v1.json` with monotonic `_r2Rev` optimistic concurrency guard), and `createD1WithR2BackupPersistence(d1Store, r2Bucket)` (using D1 as primary relational store while mirroring JSON backups to R2 on every save and falling back to R2 snapshot on cold empty D1 boot).
2. **Update `/functions/api/[[path]].ts` (`CF-AUTO-04`):**
   - Add `APP_R2?: R2BucketLike` to `CloudflarePagesEnv`.
   - Include `env?.APP_R2` in `hasPersistentBinding`.
   - When both `context.env.DB` and `context.env.APP_R2` are bound, use `createD1WithR2BackupPersistence(createD1Persistence(d1Binding), r2Binding)` with `storageLabel: 'cloudflare-d1+r2'`.
   - When `context.env.APP_R2` is bound without `DB` / `DATABASE_URL`, use `createR2StateStore(r2Binding)` with `storageLabel: 'cloudflare-r2'`.
3. **Create `/scripts/cf-auto-provision.ts` (`CF-AUTO-02`):**
   - Inspects `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
   - If either variable is unset, prints `[cf-provision] Skipped (CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID not set)` and exits `0` immediately.
   - Calls Cloudflare REST API v4 (`https://api.cloudflare.com/client/v4/accounts/${accountId}/...`):
     - **D1 (`CF_D1_DATABASE_NAME` default `"messenger-db"`):** Lists existing D1 databases first; if `"messenger-db"` already exists, reuses its `uuid` (`created: false`); if not found (first build), creates it via `POST /d1/database` (`created: true`) and executes `migrations/0001_initial.sql` via `POST /d1/database/{uuid}/query`.
     - **R2 (`CF_R2_BUCKET_NAME` default `"messenger-clone-r2"`):** Checks `GET /r2/buckets/{bucketName}`; if `200 OK`, reuses the existing bucket (`created: false`); if `404`, creates it via `PUT /r2/buckets/{bucketName}` (`created: true`).
     - **Binding Sync:** Updates `/wrangler.toml` between `# BEGIN AUTO-PROVISIONED BINDINGS` and `# END AUTO-PROVISIONED BINDINGS` with the exact `database_id` and `bucket_name`, and if the Cloudflare Pages project (`CF_PAGES_PROJECT_NAME` default `"messenger-clone"`) exists on the account, patches `deployment_configs.production` & `preview` with `d1_databases.DB` and `r2_buckets.APP_R2`.
4. **Update `/wrangler.toml`, `/package.json`, and `/.env.example` (`CF-AUTO-01`, `CF-AUTO-02`):**
   - Add auto-provisioned markers in `/wrangler.toml`.
   - Add `"cf:provision": "tsx scripts/cf-auto-provision.ts"` in `/package.json` and update `"prebuild"` / `"precf:build"` to `"npm run pages:sync && npm run cf:provision"`.
   - Document `CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` in `/.env.example`.

### Phase 01 Verification Gate
- `npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build`

---

## Phase 02 — Automated First-Build Create vs. Second-Build Reuse Tests, Deployment Docs Sync & `Baseline 47` Freeze

### What Will Be Implemented (`CF-AUTO-05`)
1. **Expand `/functions/api/cloudflareApi.test.ts`:**
   - Test `r2StateStore.ts` standalone (`storageMode: 'cloudflare-r2'`, `_r2Rev` conflict -> HTTP `409`) and `DB + APP_R2` combined mode (`storageMode: 'cloudflare-d1+r2'`, D1 write automatically mirrored into R2 bucket + cold empty D1 recovery from R2 snapshot).
   - Test `runCloudflareAutoProvision()` from `scripts/cf-auto-provision.ts` against an injected mock Cloudflare API v4 fetch handler:
     - **No credentials:** returns `status: 'skipped'`, leaves `wrangler.toml` untouched.
     - **1st Build (empty account):** creates D1 (`POST /d1/database`), runs `migrations/0001_initial.sql` (`POST /d1/database/{uuid}/query`), creates R2 (`PUT /r2/buckets/messenger-clone-r2`), patches Pages project bindings, and writes `[[d1_databases]]` + `[[r2_buckets]]` into `wrangler.toml`.
     - **2nd Build / Rebuild (resources already exist):** detects existing D1 `uuid` and existing R2 bucket, makes **`0` `POST /d1/database` creation calls and `0` `PUT /r2/buckets` creation calls**, preserves existing credentials/UUIDs unchanged, and exits cleanly.
2. **Update `/docs/guides/cloudflare-deployment.md`, `/project/`, and Freeze `Baseline 47`:**
   - Document the 1-step `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` auto-provisioning workflow in `/docs/guides/cloudflare-deployment.md`.
   - Sync `/project/architecture/server-and-api.md`, `/project/modules/data-and-testing.md`, `/project/changelog/phase-and-update-logs.md`, and freeze `/notes/BASELINE/47_POST_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md`.

### Phase 02 Verification Gate
- `npm run pages:sync && npm test && npm run lint && npm run cf:build:all` + Playwright live browser check.

---

## Phase 03 — Setup-Wizard ENV Preservation & `wrangler.template.toml` Dynamic Generation (`CF-AUTO-06`)

### What Will Be Implemented (`CF-AUTO-06`)
1. **Replace Tracked `/wrangler.toml` with `/wrangler.template.toml`:**
   - Remove `/wrangler.toml` from Git and add `wrangler.toml` to `/.gitignore` and `package.json` `"clean"` script so Cloudflare Pages Pre-build (`10:58:42Z`) does not activate `Wrangler configuration file (BETA)` mode before `npm run build` runs, ensuring 100% of setup-wizard environment variables reach `process.env`.
2. **Enhance `/scripts/cf-auto-provision.ts`:**
   - Auto-detect Cloudflare Pages project name via `resolvePagesProjectName(env)` (`CF_PAGES_PROJECT_NAME` -> `<project>` from `CF_PAGES_URL` `https://<hash>.<project>.pages.dev` -> `'messenger-clone'`).
   - Persist `CLOUDFLARE_API_TOKEN` and `API_AUTH_TOKEN` as encrypted `{ type: 'secret_text', value }` secrets + non-secret variables as `{ type: 'plain_text', value }` alongside `d1_databases` and `r2_buckets` in `PATCH /pages/projects/{pagesProjectName}`.
   - Generate `/wrangler.toml` from `/wrangler.template.toml` during provisioning with `name = "<pagesProjectName>"`, `[[d1_databases]]`, `[[r2_buckets]]`, and `[vars]` (`CLOUDFLARE_ACCOUNT_ID`, etc.) so Cloudflare Pages Post-build (`10:58:54Z`) binds D1 & R2 immediately without wiping Dashboard variables.
3. **Update Unit Tests & Docs (`Baseline 51`):**
   - Update `/functions/api/cloudflareApi.test.ts` to verify `resolvePagesProjectName`, dynamic generation from `wrangler.template.toml`, `[vars]` injection, and `env_vars` (`secret_text` / `plain_text`) patching.

### Phase 03 Verification Gate
- `npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build`

---

## Phase 04 — Token/Account Sanitization, Swapped-Credential Detection & Auto-Account Discovery on `10000: Authentication error` (`CF-AUTO-07`)

### What Will Be Implemented (`CF-AUTO-07`)
1. **Credential Sanitization & Swapped-Variable Recovery (`scripts/cf-auto-provision.ts`):**
   - `sanitizeCloudflareToken(raw)`: strips surrounding quotes (`"..."`, `'...'`, `` `...` ``), inline `#` comments, `Authorization:` prefix, and `Bearer ` prefix.
   - `sanitizeCloudflareAccountId(raw)`: strips quotes/comments and extracts the 32-character hex Account ID (`/[0-9a-f]{32}/i`) even if a full Cloudflare Dashboard URL was pasted.
   - Detects if `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` were accidentally swapped (32-char lowercase hex vs 40-char base64url token) and swaps them automatically.
   - Supports optional `CLOUDFLARE_EMAIL` + Global API Key (`X-Auth-Email` + `X-Auth-Key`) fallback when a 37-char hex Global API Key is provided or when Bearer auth fails and `CLOUDFLARE_EMAIL` is present.
2. **Automatic Account ID Discovery & `10000: Authentication error` Recovery (`scripts/cf-auto-provision.ts`):**
   - If `CLOUDFLARE_ACCOUNT_ID` is omitted or if `GET /accounts/${accountId}/d1/database` returns `10000: Authentication error` (which Cloudflare returns when `accountId` is a Zone ID, User ID, or typo that doesn't match the token's authorized account), automatically queries `GET https://api.cloudflare.com/client/v4/accounts` with the token, selects the authorized account ID, and retries provisioning seamlessly.
   - If authentication still fails, queries `/client/v4/user/tokens/verify` to log a clear, masked diagnostic (`tokenLen=..., prefix=...`) explaining the exact reason.

### Phase 04 Verification Gate
- `npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build`
