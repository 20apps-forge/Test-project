# 004 — Cloudflare Error Handling Registry (EN + BN)

- **Track:** `CLOUDFLARE-BUILD-READINESS-UPDATE`
- **Locked Baseline:** `Baseline 53`

---

## 1. Existing Verified Error Guards Already in Place (Do Not Regress)
1. **Admin Auth Fail-Closed Guard (`functions/api/[[path]].ts:126-130`):** Returns `503 ADMIN_AUTH_NOT_CONFIGURED` on `/api/admin/*` when `API_AUTH_TOKEN` is unset (unless `ALLOW_UNAUTHENTICATED_ADMIN=true` or `REQUIRE_ADMIN_AUTH=false`).
2. **Public Read-Only Mutation Guard (`src/core/apiEngine.ts`):** Rejects public writes (`POST`/`PATCH`/`DELETE` on non-admin routes) with `403 PUBLIC_MUTATION_DISABLED`.
3. **Neon HTTP Timeout & Init Failure Guard (`functions/api/edgeDbAdapter.ts:141-169`, `functions/api/[[path]].ts:246-268`):** Bounds Neon queries/transactions to `10s` and returns `503 STORAGE_INIT_FAILED` with valid CORS headers if Neon URL init fails.
4. **R2 & KV Optimistic Concurrency Guard (`functions/api/r2StateStore.ts:32-40`, `kvStateStore.ts:22-30`):** Blocks stale concurrent isolate overwrites with `KV_REVISION_CONFLICT` (`409`).
5. **Dual D1+R2 Non-Fatal Mirror Guard (`functions/api/r2StateStore.ts:184-200`):** Primary D1 commit succeeds even if secondary R2 backup write throws; cold empty D1 transparently recovers from R2 backup.
6. **Auto-Provision Non-Fatal Build Guard (`scripts/cf-auto-provision.ts:850-862`):** Build continues cleanly on missing credentials or API failure unless `CF_AUTO_PROVISION_STRICT=true`; includes token/account sanitization, swapped-credential recovery, and `GET /client/v4/accounts` recovery on `10000: Authentication error`.

---

## 2. New Error Guards & Fixes Across Phases `01`–`03`

| Guard ID | Target Phase | Status | Exact Problem Prevented (EN + BN) |
| :--- | :--- | :--- | :--- |
| `ERR-CF-01` | `Phase 01` | **IMPLEMENTED & VERIFIED** | Prevents `405 Method Not Allowed` on 1st-build R2 bucket creation by using `POST /r2/buckets` with `409` / `10004` idempotent conflict recovery (`CF-AUDIT-01`). / প্রথম বিল্ডে R2 বাকেট তৈরিতে `405` এরর আটকাবে। |
| `ERR-CF-02` | `Phase 01` | **IMPLEMENTED & VERIFIED** | Prevents accidental deletion of user Dashboard `env_vars` (`DATABASE_URL`, `NODE_VERSION`, etc.) and existing bindings (`LEGACY_DB`, `ASSETS_R2`, `APP_STATE_KV`) during `PATCH /pages/projects/{name}` by merging against live `GET` response (`CF-AUDIT-02`). / ড্যাশবোর্ডে আগে সেট করা ভ্যারিয়েবল ও বাইন্ডিং মুছে যাওয়া আটকাবে। |
| `ERR-CF-03` | `Phase 01` | **IMPLEMENTED & VERIFIED** | Surfaces explicit non-fatal single-prefix `[cf-provision] Warning:` logs when Pages `GET`/`PATCH` returns `403`, `404`, or network error (`CF-AUDIT-08`). / Pages প্রজেক্ট বাইন্ডিং ফেইল হলে স্পষ্ট ওয়ার্নিং দেখাবে। |
| `ERR-CF-04` | `Phase 02` | **IMPLEMENTED & VERIFIED** | Eliminates `D1_EXIT=1` failure on `npm run cf:d1:init` when root `wrangler.toml` is absent (`scripts/cf-d1-init.ts`, `execFileSync` + explicit `--persist-to .wrangler/state` + `finally` cleanup + DB-name validation) (`CF-AUDIT-03`). / লোকাল D1 ইনিট এরর দূর করা হয়েছে। |
| `ERR-CF-05` | `Phase 02` | **IMPLEMENTED & VERIFIED** | Prevents `401` auth failure, CORS mismatch, Neon URL rejection, rate-limit `NaN`, and dropped CSP `frame-ancestors` caused by `.env`-imported surrounding quotes (`sanitizeEnvString` + `parseBuildFrameAncestors`) (`CF-AUDIT-06`). / `.env` কোটেশনজনিত অথ/CORS/CSP এরর আটকানো হয়েছে। |
| `ERR-CF-06` | `Phase 03` | **IMPLEMENTED & VERIFIED** | Prevents Cloudflare Pages BETA Wrangler mode from wiping Dashboard `VITE_API_BASE_URL` on `admin/` (tracked `admin/wrangler.template.toml` & `manage/wrangler.template.toml`, gitignored `wrangler.toml`) and prevents generated `wrangler.toml` leaking into `/manage/` clean ZIP exports (`CF-AUDIT-04`, `CF-AUDIT-07`). / Admin-এ ড্যাশবোর্ড ভ্যারিয়েবল ওয়াইপ হওয়া এবং ZIP-এ `wrangler.toml` লিক হওয়া আটকানো হয়েছে। |
