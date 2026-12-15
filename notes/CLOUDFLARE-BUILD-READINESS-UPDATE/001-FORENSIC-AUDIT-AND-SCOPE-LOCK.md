# 001 — Forensic Audit Match & Strict Scope Lock (EN + BN)

- **Track:** `CLOUDFLARE-BUILD-READINESS-UPDATE`
- **Locked Baseline:** `Baseline 53` (`notes/BASELINE/53_PRE_CLOUDFLARE_FULL_AUDIT_BASELINE_FREEZE.md`)
- **Audit Source:** `notes/033-CLOUDFLARE-PAGES-FUNCTIONS-FULL-FORENSIC-AUDIT-REPORT.md`

---

## 1. 1:1 Audit Finding -> Exact File & Scope Lock Matrix

| Finding ID | Severity | Exact Verified Location | Exact Root Cause (Proven) | Planned Fix Target | Phase |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `CF-AUDIT-01` | Critical | `scripts/cf-auto-provision.ts:680-687` | Uses `PUT /r2/buckets/{name}` instead of Cloudflare REST API v4 `POST /r2/buckets` | Switch to `POST ${getApiBase()}/r2/buckets` with `{ name: r2BucketName }` | `Phase 01` |
| `CF-AUDIT-02` | Critical | `scripts/cf-auto-provision.ts:753-781` | `PATCH /pages/projects/{name}` ignores `GET` response & overwrites `env_vars` / bindings map | Parse `GET` `deployment_configs.{production,preview}` and deep-merge `d1_databases`, `r2_buckets`, and `env_vars` (Get-Modify-Patch) | `Phase 01` |
| `CF-AUDIT-08` | Low/Ops | `scripts/cf-auto-provision.ts:750-792` | Silently ignores `GET/PATCH /pages/projects/{name}` errors (`404`/`403`/network) | Emit clear non-fatal diagnostic warning logs explaining exact HTTP status/code & Pages project name | `Phase 01` |
| `CF-AUDIT-03` | High | `package.json:31-32, 40` & `wrangler.template.toml:15-18` | `npm run cf:d1:init` fails live (`D1_EXIT=1`) because `wrangler.template.toml` comments out D1; `cf:deploy`/`cf:dev` lack fallback when `wrangler.toml` absent | Add `scripts/cf-d1-init.ts` helper + update `package.json` `cf:d1:init`, `cf:dev`, `cf:deploy` scripts | `Phase 02` |
| `CF-AUDIT-05` | Medium | `functions/api/[[path]].ts:60, 187-207` | `d1R2EnginesByBinding` WeakMap keys only on `d1Binding`, risking stale `r2Binding` reuse | Use nested `WeakMap<object, WeakMap<object, Map<string, ApiEngine>>>` keyed by `(d1Binding, r2Binding)` | `Phase 02` |
| `CF-AUDIT-06` | Medium | `functions/api/[[path]].ts:94-157` & `vite.config.ts:10-29` | Dashboard `.env`-imported outer quotes (`"..."` / `'...'`) break `API_AUTH_TOKEN`, `CORS_ALLOWED_ORIGIN`, `DATABASE_URL`, `ADMIN_FRAME_ANCESTORS` | Add compact outer-quote sanitizer helper to both files | `Phase 02` |
| `CF-AUDIT-04` | High | `admin/wrangler.toml:1-3`, `manage/wrangler.toml:1-3`, `{admin,manage}/package.json` | Committed `wrangler.toml` triggers Cloudflare Pages BETA config mode that wipes Dashboard env vars (`VITE_API_BASE_URL`) | Move to `admin/wrangler.template.toml` & `manage/wrangler.template.toml`, gitignore generated `wrangler.toml`, add `--project-name` to CLI deploy scripts | `Phase 03` |
| `CF-AUDIT-07` | Medium | `manage/app.js:36-55` | `shouldExcludePath()` does not exclude generated `wrangler.toml` from clean ZIP export | Exclude exact `wrangler.toml` (keep `wrangler.template.toml` preserved) | `Phase 03` |

---

## 2. Strict Scope Lock Boundary (In-Scope vs. Strictly Forbidden)

### Allowed to Create / Modify (ONLY These Paths)
- **Phase 01:** `scripts/cf-auto-provision.ts`, `functions/api/cloudflareApi.test.ts`
- **Phase 02:** `functions/api/[[path]].ts`, `vite.config.ts`, `scripts/cf-d1-init.ts` (new), `package.json`, `functions/api/cloudflareApi.test.ts`
- **Phase 03:** `admin/wrangler.template.toml` (new), `manage/wrangler.template.toml` (new), remove `admin/wrangler.toml` & `manage/wrangler.toml`, `.gitignore`, `admin/package.json`, `manage/package.json`, `manage/app.js`, `scripts/adminApp.test.ts`, `scripts/manageApp.test.ts`, `admin/CLOUDFLARE-DEPLOY.md`, `manage/CLOUDFLARE-DEPLOY.md`, `README.md`, `docs/`, `project/`, `notes/`

### Strictly Forbidden (ZERO Edits Allowed — 100% Untouched App Features)
- `src/pages/**` (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`) — **UNTOUCHED**
- `src/components/**`, `src/entryPages/**`, `src/trgpages/**`, `src/globalAsset/**` — **UNTOUCHED**
- `src/App.tsx`, `src/App.Config.ts`, `src/runner/**`, `src/trgCore/**`, `src/core/apiEngine.ts`, `src/core/apiClient.ts`, `src/core/workspaceStore.ts`, `src/core/db/**`, `src/data/**` — **UNTOUCHED**
- `server.ts`, `migrations/0001_initial.sql`, `public/_routes.json`, `public/_headers`, `functions/api/{edgeDbAdapter.ts,r2StateStore.ts,kvStateStore.ts}` — **UNTOUCHED**
- `admin/src/**`, `admin/index.html`, `admin/vite.config.ts`, `admin/public/_headers` — **UNTOUCHED**
- `manage/index.html`, `manage/styles.css`, `manage/zip.js`, `manage/_headers` — **UNTOUCHED**

### বাংলায় স্কোপ লক সারাংশ
- **শুধুমাত্র উপরের তালিকাভুক্ত Cloudflare বিল্ড/প্রভিশনিং/এজ হ্যান্ডলার ও CLI ফাইলগুলোতে হাত দেওয়া হবে।**
- অ্যাপের কোনো পাবলিক পেজ (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`), কোনো React UI, `src/core/apiEngine.ts`, `server.ts`, `migrations/0001_initial.sql`, অথবা `admin/src/**`-এর একটি লাইনও পরিবর্তন করা হবে না। ফলে অ্যাপের কোনো ফিচার ভাঙার সম্ভাবনা **০%**।
