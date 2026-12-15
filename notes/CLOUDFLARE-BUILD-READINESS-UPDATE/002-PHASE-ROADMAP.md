# 002 — Compact 3-Phase Implementation Roadmap (EN + BN)

- **Track:** `CLOUDFLARE-BUILD-READINESS-UPDATE`
- **Locked Baseline:** `Baseline 53`
- **Total Phases:** `3` compact, independently testable, zero-breakage phases

---

## Phase 01 — Build Provisioning & Cloudflare Management API Fixes (`CF-AUDIT-01`, `CF-AUDIT-02`, `CF-AUDIT-08`)

### Scope & Changes (EN)
1. **`CF-AUDIT-01` (`scripts/cf-auto-provision.ts:680-687`):** Change R2 bucket creation request from `PUT ${getApiBase()}/r2/buckets/${name}` to official Cloudflare REST API v4 **`POST ${getApiBase()}/r2/buckets`** with JSON body `{ name: r2BucketName }` (preserving `409` / error `10004` already-exists idempotency).
2. **`CF-AUDIT-02` (`scripts/cf-auto-provision.ts:750-789`):** Parse the JSON payload returned by `GET /pages/projects/${pagesProjectName}` and perform a **Get-Modify-Patch** merge on `deployment_configs.production` and `deployment_configs.preview`:
   - Preserve all existing `d1_databases` and `r2_buckets` entries while setting `DB` and `APP_R2`.
   - Preserve all existing `env_vars` entries from Cloudflare Dashboard (such as `DATABASE_URL`, `PG_SSL`, `CLOUDFLARE_EMAIL`, `REQUIRE_ADMIN_AUTH`, `NODE_VERSION`, etc.) and merge/update our managed non-secret (`plain_text`) and non-empty secret (`secret_text`) entries without wiping unrelated user variables or existing redacted secrets.
3. **`CF-AUDIT-08` (`scripts/cf-auto-provision.ts:750-792`):** Emit clear non-fatal diagnostic warnings whenever `GET /pages/projects/{name}` returns non-OK (e.g., `404` project name mismatch or `403` missing `Cloudflare Pages: Edit` permission), `PATCH` returns non-OK, or a network error occurs.
4. **Tests (`functions/api/cloudflareApi.test.ts`):** Update R2 create mock to assert `POST /r2/buckets`, add regression test proving existing Dashboard `env_vars` (`DATABASE_URL`, `NODE_VERSION`) and bindings survive `PATCH`, and test non-fatal warning logging when Pages `GET`/`PATCH` returns `403`/`404`.

### বাংলা সারাংশ (Phase 01)
- R2 বাকেট ক্রিয়েট করার ভুল `PUT` রিকোয়েস্ট ঠিক করে অফিসিয়াল Cloudflare API **`POST /r2/buckets`** করা হবে।
- Cloudflare Pages প্রজেক্টে `PATCH` করার আগে `GET` থেকে আগে থাকা সব `env_vars` ও বাইন্ডিং পড়ে নিয়ে নিরাপদভাবে মার্জ করা হবে, যেন ইউজারের কোনো ভ্যারিয়েবল মুছে না যায়।
- Pages প্রজেক্ট `GET`/`PATCH` ফেইল করলে স্পষ্ট ওয়ার্নিং লগ দেখানো হবে এবং সব ইউনিট টেস্ট আপডেট করা হবে।

### Verification Gate (Phase 01)
`npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build`

---

## Phase 02 — Edge Functions Runtime & Local D1/CLI Hardening (`CF-AUDIT-03`, `CF-AUDIT-05`, `CF-AUDIT-06`)

### Scope & Changes (EN)
1. **`CF-AUDIT-05` (`functions/api/[[path]].ts:60, 187-207`):** Replace single-key `d1R2EnginesByBinding` `WeakMap` with a nested `WeakMap<object, WeakMap<object, Map<string, ApiEngine>>>` keyed by `(d1Binding, r2Binding)` so R2 binding updates never reuse a stale R2 instance.
2. **`CF-AUDIT-06` (`functions/api/[[path]].ts:94-157` & `vite.config.ts:10-29`):** Add a compact `stripMatchingQuotes()` sanitizer so `.env`-imported values wrapped in `"..."` or `'...'` (`API_AUTH_TOKEN`, `CORS_ALLOWED_ORIGIN`, `DATABASE_URL`, boolean flags, `ADMIN_FRAME_ANCESTORS`) parse accurately without breaking authentication, CORS, or CSP frame-ancestors.
3. **`CF-AUDIT-03` (`scripts/cf-d1-init.ts` + `package.json:31-32, 40`):**
   - Create compact `scripts/cf-d1-init.ts` that runs `wrangler d1 execute <dbName> --local --file=./migrations/0001_initial.sql` using root `wrangler.toml` if present, or an ephemeral local config with active `[[d1_databases]]` (`DB` / `messenger-db`) if root `wrangler.toml` does not exist, cleaning up any temp file automatically.
   - Update `package.json` `cf:d1:init` to invoke `tsx scripts/cf-d1-init.ts` and ensure `cf:deploy` works even without a pre-generated `wrangler.toml` (`--project-name messenger-clone` fallback via script or wrapper).
4. **Tests (`functions/api/cloudflareApi.test.ts`):** Add tests for `(d1Binding, r2Binding)` cache isolation, quoted env var sanitization (`"secret-token"`, `"https://admin.pages.dev"`), and live CLI verification that `npm run cf:d1:init` exits `0`.

### বাংলা সারাংশ (Phase 02)
- `functions/api/[[path]].ts`-এ `(d1Binding, r2Binding)` নেস্টেড `WeakMap` দিয়ে স্টেল R2 ক্যাশ বাগ ফিক্স করা হবে।
- Cloudflare Dashboard-এর `.env` ইমপোর্ট থেকে আসা `"..."` কোটেশন `functions/api/[[path]].ts` ও `vite.config.ts`-এ নিরাপদভাবে পরিষ্কার করা হবে।
- নতুন `scripts/cf-d1-init.ts` দিয়ে `npm run cf:d1:init` ১০০% কার্যকর করা হবে (এক্সিট কোড `0`)।

### Verification Gate (Phase 02)
`npm run pages:sync && npm run cf:d1:init && npm test && npm run lint && npm run build && npm run cf:build`

---

## Phase 03 — Admin/Manage Wrangler Template Isolation, ZIP Hygiene & Docs Sync (`CF-AUDIT-04`, `CF-AUDIT-07`)

### Scope & Changes (EN)
1. **`CF-AUDIT-04` (`admin/` & `manage/`):**
   - Move `admin/wrangler.toml` -> `admin/wrangler.template.toml` and `manage/wrangler.toml` -> `manage/wrangler.template.toml`.
   - Add `/admin/wrangler.toml` and `/manage/wrangler.toml` to `.gitignore` and root `package.json` `"clean"`.
   - Update `admin/package.json` `cf:deploy` to `npm run build && npx wrangler pages deploy dist --project-name messenger-clone-admin` and `manage/package.json` `deploy` to `npx wrangler pages deploy . --project-name page-manager` so CLI deploys work out-of-the-box while Cloudflare Pages Dashboard builds NEVER trigger the BETA Wrangler env-wipe trap.
2. **`CF-AUDIT-07` (`manage/app.js:36-55`):** Update `shouldExcludePath()` to exclude generated `wrangler.toml` (`baseName === 'wrangler.toml'`) while preserving `wrangler.template.toml` in clean ZIP exports.
3. **Tests & Documentation Sync:**
   - Update `scripts/adminApp.test.ts` and `scripts/manageApp.test.ts` to assert `wrangler.template.toml` exists, committed `wrangler.toml` is absent, and `shouldExcludePath('wrangler.toml') === true` while `shouldExcludePath('wrangler.template.toml') === false`.
   - Synchronize `admin/CLOUDFLARE-DEPLOY.md`, `manage/CLOUDFLARE-DEPLOY.md`, `README.md`, `project/`, `docs/`, and `notes/CLOUDFLARE-BUILD-READINESS-UPDATE/` (`003`–`005`) + freeze post-completion baseline.

### বাংলা সারাংশ (Phase 03)
- `admin/wrangler.toml` ও `manage/wrangler.toml`-কে `wrangler.template.toml` করে `.gitignore`-এ যুক্ত করা হবে, যাতে Admin ড্যাশবোর্ডে সেট করা `VITE_API_BASE_URL` কখনোই ওয়াইপ না হয়।
- `manage/app.js`-এ ক্লিন ZIP এক্সপোর্ট থেকে জেনারেটেড `wrangler.toml` বাদ দেওয়া হবে (`wrangler.template.toml` থাকবে)।
- সব টেস্ট ও ডিপ্লয়মেন্ট ডকুমেন্টেশন সিঙ্ক করে ফুল ভেরিফিকেশন গেট পাস করানো হবে।

### Verification Gate (Phase 03 — Final Full Gate)
`npm run pages:sync && npm run cf:d1:init && npm test && npm run lint && npm run build && npm run cf:build:all`
