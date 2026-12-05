# `031-CLOUDFLARE-AUTO-D1-R2-BUILD-PROVISIONING-FORENSIC-AUDIT-REPORT.md`
## Root Main Public Project — Idempotent Build-Time Cloudflare D1 & R2 Auto-Provisioning Forensic Audit Report (English + বাংলা)

- **Audit Date:** `2026-12-04T23:41:00-08:00`
- **Locked Baseline:** [`notes/BASELINE/46_PRE_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md`](./BASELINE/46_PRE_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md) (`126 / 126` tests PASS, `0` TS errors)
- **Implementation Track:** [`notes/CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE/`](./CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE/README.md)

---

## 1. Executive Summary (EN + BN)

### English
We performed a 100% live source-code forensic audit of the root public application (`wrangler.toml`, `package.json`, `functions/api/[[path]].ts`, `functions/api/edgeDbAdapter.ts`, `functions/api/kvStateStore.ts`, `migrations/0001_initial.sql`, `.env.example`, and `functions/api/cloudflareApi.test.ts`). Today, deploying the root project with Cloudflare D1 requires manually running `wrangler d1 create`, copying `database_id` into `wrangler.toml`, and manually executing `migrations/0001_initial.sql`, while Cloudflare R2 (`R2Bucket`) has neither build-time provisioning nor a runtime binding/adapter in `functions/api/`. We identified **`5` exact gaps (`CF-AUTO-01` – `CF-AUTO-05`)** and designed a 2-phase, zero-break, idempotent auto-provisioning system triggered automatically during build whenever `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are provided.

### বাংলা (Bangla)
আমরা রুট প্রজেক্টের (`wrangler.toml`, `package.json`, `functions/api/[[path]].ts`, `functions/api/edgeDbAdapter.ts`, `functions/api/kvStateStore.ts`, `migrations/0001_initial.sql`, `.env.example`) সম্পূর্ণ সোর্স কোড ফরেনসিক অডিট করেছি। বর্তমানে Cloudflare D1 সেটআপ করতে ম্যানুয়ালি কমান্ড চালিয়ে `database_id` কপি করে বসাতে হয় এবং Cloudflare R2 (`APP_R2`) এর জন্য কোনো বিল্ড-টাইম অটো-প্রভিশনিং বা রানটাইম বাইন্ডিং নেই। আমরা মোট **৫টি নির্দিষ্ট গ্যাপ (`CF-AUTO-01` – `CF-AUTO-05`)** চিহ্নিত করেছি এবং ২-ফেজের (`Phase 01` – `Phase 02`) একটি সম্পূর্ণ নিরাপদ রোডম্যাপ তৈরি করেছি, যাতে `CLOUDFLARE_API_TOKEN` ও `CLOUDFLARE_ACCOUNT_ID` দেওয়া থাকলে প্রথম বিল্ডেই D1 ও R2 অটো তৈরি ও সেটআপ হয় এবং পরবর্তী সব রিবিল্ডে নতুন কিছু তৈরি না করে আগের ডাটাবেজ ও স্টোরেজ অপরিবর্তিত অবস্থায় reuse করে।

---

## 2. Source-Verified Forensic Findings (`CF-AUTO-01` – `CF-AUTO-05`)

### `CF-AUTO-01` — `/wrangler.toml` Has Commented-Out D1 Placeholder & Zero R2 Bucket Configuration
- **Exact File & Lines:** `/wrangler.toml` (`Lines 10–16`)
- **Current Source Code Proof:**
  ```toml
  # Optional Cloudflare D1 SQL database (create via: npx wrangler d1 create messenger-db)
  # Initialize schema: npx wrangler d1 execute messenger-db --remote --file=./migrations/0001_initial.sql
  # [[d1_databases]]
  # binding = "DB"
  # database_name = "messenger-db"
  # database_id = "<your-d1-database-id>"
  ```
- **Forensic Gap:** There is no `[[r2_buckets]]` section (`binding = "APP_R2"`, `bucket_name = "messenger-clone-r2"`) and no managed block that an automated build script can idempotently populate with the provisioned D1 `database_id` and R2 `bucket_name`.

### `CF-AUTO-02` — `/package.json` Build Lifecycle Lacks Idempotent Cloudflare REST v4 Auto-Provisioner (`scripts/cf-auto-provision.ts`)
- **Exact File & Lines:** `/package.json` (`Lines 15–31, 39`)
- **Current Source Code Proof:**
  ```json
  "prebuild": "npm run pages:sync",
  "build": "vite build",
  "precf:build": "npm run pages:sync",
  "cf:build": "vite build && wrangler pages functions build --outdir=.wrangler/functions-dist",
  ```
- **Forensic Gap:** Running `npm run build` or `npm run cf:build` on Cloudflare Pages does not inspect `process.env.CLOUDFLARE_API_TOKEN` and `process.env.CLOUDFLARE_ACCOUNT_ID`. We need `scripts/cf-auto-provision.ts` wired into `npm run cf:provision` (and invoked by `prebuild` / `precf:build`) that:
  1. Safely exits `0` (`skipped`) when `CLOUDFLARE_API_TOKEN` or `CLOUDFLARE_ACCOUNT_ID` is absent (protecting local dev, CI, and non-Cloudflare builds).
  2. Queries Cloudflare REST API v4 (`GET /accounts/{id}/d1/database?name=messenger-db`): if found, **reuses** the existing `uuid` (`database_id`); if not found (first build), creates it via `POST /accounts/{id}/d1/database` and applies `migrations/0001_initial.sql` (`CREATE TABLE IF NOT EXISTS ...`) via `POST /accounts/{id}/d1/database/{uuid}/query`.
  3. Queries Cloudflare REST API v4 (`GET /accounts/{id}/r2/buckets/{bucket_name}`): if found (`200 OK`), **reuses** the existing R2 bucket; if not found (`404`), creates it via `PUT /accounts/{id}/r2/buckets/{bucket_name}`.
  4. Writes/updates the active `[[d1_databases]]` and `[[r2_buckets]]` bindings in `/wrangler.toml` (and patches the Cloudflare Pages project `deployment_configs` if the Pages project exists in the account).

### `CF-AUTO-03` — `/functions/api/` Has No Edge R2 Adapter (`functions/api/r2StateStore.ts`)
- **Exact File & Lines:** `/functions/api/kvStateStore.ts` (`Lines 1–112`)
- **Forensic Gap:** While `kvStateStore.ts` provides an adapter for Workers KV (`APP_STATE_KV`), there is no `functions/api/r2StateStore.ts` for Cloudflare R2 (`APP_R2`) capable of:
  1. Storing and loading full `ApiEngineStateSnapshot` JSON objects in R2 (`messenger-clone:api-state:v1.json`) with optimistic `_r2Rev` revision metadata.
  2. Wrapping primary SQL/D1 persistence (`createD1WithR2BackupPersistence(d1Persistence, r2Binding)`) so every state save to D1 automatically mirrors a durable JSON backup snapshot into R2 (and if D1 is empty on a fresh cold boot, can optionally hydrate or back up seamlessly without failing requests if R2 is momentarily slow).

### `CF-AUTO-04` — `/functions/api/[[path]].ts` Does Not Bind or Route `context.env.APP_R2`
- **Exact File & Lines:** `/functions/api/[[path]].ts` (`Lines 17–30, 110–115, 177–260`)
- **Current Source Code Proof:**
  ```ts
  export interface CloudflarePagesEnv {
    DB?: D1Database;
    DATABASE_URL?: string;
    APP_STATE_KV?: KVNamespace;
    ...
  }
  ```
- **Forensic Gap:** `CloudflarePagesEnv` does not include `APP_R2?: R2BucketLike`, `hasPersistentBinding` (`Lines 110–115`) does not check `env?.APP_R2`, and `createPagesApiHandler` (`Lines 177–260`) neither mirrors D1 snapshots to `APP_R2` when both `DB` and `APP_R2` are bound nor uses `createR2StateStore(r2Binding)` when `APP_R2` is bound standalone (`DB -> DATABASE_URL -> APP_R2 -> APP_STATE_KV -> memory`).

### `CF-AUTO-05` — `/.env.example`, `/functions/api/cloudflareApi.test.ts` & `/docs/guides/cloudflare-deployment.md` Need Auto-Provisioning Coverage
- **Exact Files:** `/.env.example` (`Lines 1–24`), `/functions/api/cloudflareApi.test.ts`, `/docs/guides/cloudflare-deployment.md`
- **Forensic Gap:** Need documented env vars (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, optional `CF_D1_DATABASE_NAME`, `CF_R2_BUCKET_NAME`, `CF_PAGES_PROJECT_NAME`, `CF_AUTO_PROVISION_STRICT`), automated unit tests proving first-build create vs. second-build reuse (`0` duplicate creations) and `DB + APP_R2` / standalone `APP_R2` edge behavior, and updated deployment documentation.
