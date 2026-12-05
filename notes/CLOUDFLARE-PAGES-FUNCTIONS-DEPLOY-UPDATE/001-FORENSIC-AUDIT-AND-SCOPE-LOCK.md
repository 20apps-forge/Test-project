# `001` — Forensic Audit Proofs & Strict Scope Lock (`CLOUDFLARE-PAGES-FUNCTIONS-DEPLOY-UPDATE`)

- **Locked Baseline:** [`Baseline 44`](../BASELINE/44_PRE_CLOUDFLARE_DEPLOY_BASELINE_FREEZE.md)
- **Report Link:** [`030-CLOUDFLARE-PAGES-FUNCTIONS-BUILD-FORENSIC-AUDIT-REPORT.md`](../030-CLOUDFLARE-PAGES-FUNCTIONS-BUILD-FORENSIC-AUDIT-REPORT.md)
- **Audit Scope:** Public App (`dist/`, `public/`, `src/`), Cloudflare Functions (`functions/api/`), Admin V2 (`admin/`), Page Manager (`manage/`), Root Scripts (`package.json`, `wrangler.toml`), and Deployment Docs (`docs/`).

---

## 1. Exact Source Proofs for Every Target Item (`CF-01` – `CF-07`)

### `CF-01` (`public/_headers`, `vite.config.ts`)
- **Verified Code Proof (`public/_headers:7-24`):**
```text
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/src/globalAsset/*
  Cache-Control: public, max-age=86400

/src/pages/*
  Cache-Control: public, max-age=86400
```
- **Verified Build Behavior (`vite.config.ts:170-180`):** Copies both `src/assets` and `src/globalAsset` into `dist/src/`.
- **Exact Fix:** Add `/`, `/index.html` `Cache-Control: no-store` and `/src/assets/*` `Cache-Control: public, max-age=86400` to `public/_headers`. In `vite.config.ts` (`closeBundle`), if `process.env.ADMIN_FRAME_ANCESTORS` contains valid `http:`/`https:` origin(s), transform `dist/_headers` to replace `X-Frame-Options: SAMEORIGIN` with `Content-Security-Policy: frame-ancestors 'self' <origins>` (default build with empty `ADMIN_FRAME_ANCESTORS` preserves `X-Frame-Options: SAMEORIGIN`).

### `CF-02` (`src/core/apiEngine.ts`, `functions/api/kvStateStore.ts`)
- **Verified Code Proof (`functions/api/kvStateStore.ts:22-30` vs `src/core/apiEngine.ts:757-765`):**
```ts
// kvStateStore.ts:22-30
export class KvRevisionConflictError extends Error {
  readonly code = 'KV_REVISION_CONFLICT';
```
```ts
// apiEngine.ts:757-765
    } catch {
      hasHydratedFromPersistence = false;
      return respondErrorWithCors(
        corsHeaders,
        503,
        'Failed to persist state to active storage backend',
        'STORAGE_WRITE_FAILED'
      );
    }
```
- **Exact Fix:** Catch `err` in `apiEngine.ts:persistState()` and if `typeof err === 'object' && err !== null && 'code' in err && err.code === 'KV_REVISION_CONFLICT'`, return `409` with `code: 'KV_REVISION_CONFLICT'`.

### `CF-03` (`manage/app.js`, `manage/index.html`)
- **Verified Code Proof (`manage/app.js:2-11, 36-39` vs `.gitignore:7-10`):**
```js
const EXCLUDED_EXPORT_PREFIXES = [
  'manage/', 'node_modules/', 'dist/',
  'admin/node_modules/', 'admin/dist/',
  '.wrangler/', '.git/', 'data/',
];
function shouldExcludePath(relPath) {
  const norm = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  return EXCLUDED_EXPORT_PREFIXES.some((prefix) => norm.startsWith(prefix));
}
```
- **Exact Fix:** Update `shouldExcludePath()` in `manage/app.js` to also exclude `.dev.vars`, `.env` / `.env.*` (while keeping `.env.example` allowed), `coverage/`, `build/`, `.DS_Store`, `*.log`; update `manage/index.html:162` modal description accordingly.

### `CF-04` (`migrations/0001_initial.sql`, `package.json`, `wrangler.toml`)
- **Verified Code Proof (`ls -la migrations` -> missing; `package.json:19, 28-31`):**
  - `src/core/db/schema.ts:22-84` defines 7 tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`), with no SQL file in `migrations/`.
  - `package.json` lacks `cf:*:admin`, `cf:*:manage`, `cf:build:all`, `cf:d1:init`, and `admin/dist` in `clean`.
- **Exact Fix:** Create `migrations/0001_initial.sql` matching `schema.ts:22-84` 1:1; add D1 command comment in `wrangler.toml`; add root `cf:*` scripts cleanly without altering existing script names.

### `CF-05` (`admin/package.json`, `admin/index.html`, `admin/.env.example`, `admin/src/api.ts`)
- **Verified Code Proof (`admin/package.json:11`, `admin/index.html:1-8`, `admin/src/api.ts:47-57, 119-120`):**
  - `admin/package.json:11` calls bare `wrangler pages deploy dist` (no `wrangler` dep in `admin/`).
  - `admin/index.html` lacks `<link rel="icon">`.
  - `admin/src/api.ts:47-57` defaults strictly to `window.location.origin` instead of optional non-secret `import.meta.env.VITE_API_BASE_URL` fallback, and lacks cross-origin CORS hint in `[NETWORK_ERROR]`.
- **Exact Fix:** Use `npx wrangler` in `admin/package.json` + add `cf:dev` & `clean`; add inline SVG icon in `admin/index.html`; create non-secret `admin/.env.example` (`VITE_API_BASE_URL=`); enhance `admin/src/api.ts` `loadSavedApiBaseUrl()` + cross-origin `[NETWORK_ERROR]` message.

### `CF-06` (`manage/wrangler.toml`, `manage/_headers`, `manage/package.json`, `manage/index.html`, `manage/app.js`)
- **Verified Code Proof:**
  - `manage/wrangler.toml:2` sets `compatibility_date = "2026-12-04"` vs `"2026-11-29"` in root & `admin/wrangler.toml`.
  - `manage/_headers` misses `/`, `no-store`, `Permissions-Policy`, and asset cache headers.
  - `manage/app.js:873-896` probes `/api/health` on standalone Cloudflare Pages root instead of labeling `standalone · cloudflare-pages`.
  - `manage/index.html` lacks `<meta name="description">` and `<link rel="icon">`.

### `CF-07` (`docs/`, `admin/CLOUDFLARE-DEPLOY.md`, `manage/CLOUDFLARE-DEPLOY.md`, `.env.example`, `project/`)
- **Exact Fix:** Add comprehensive `docs/guides/cloudflare-deployment.md` covering all 3 Cloudflare Pages projects + D1/KV/Neon + `API_AUTH_TOKEN` + `CORS_ALLOWED_ORIGIN` + `ADMIN_FRAME_ANCESTORS` + `VITE_API_BASE_URL`, and sync existing deployment/compat docs & `project/` reference files cleanly.

---

## 2. Strict Per-Phase Scope Lock Matrix

| Phase | Allowed Files (ONLY These May Be Edited/Added) | Forbidden / Strictly Untouched |
| :--- | :--- | :--- |
| **Phase 01** | `public/_headers`, `vite.config.ts`, `src/core/apiEngine.ts`, `migrations/0001_initial.sql` (NEW), `wrangler.toml`, `functions/api/cloudflareApi.test.ts`, `src/core/apiEngine.test.ts` (if needed), `notes/CLOUDFLARE-PAGES-FUNCTIONS-DEPLOY-UPDATE/*` | `src/App.tsx`, `src/pages/**`, `src/components/**`, `admin/**`, `manage/**`, `server.ts`, `metadata.json` |
| **Phase 02** | `admin/package.json`, `admin/index.html`, `admin/.env.example` (NEW), `admin/src/api.ts`, `manage/package.json`, `manage/wrangler.toml`, `manage/_headers`, `manage/index.html`, `manage/app.js`, `scripts/adminApp.test.ts`, `scripts/manageApp.test.ts`, `notes/CLOUDFLARE-PAGES-FUNCTIONS-DEPLOY-UPDATE/*` | `src/**`, `functions/**`, `server.ts`, root `package.json`, `admin/src/components/**` (UI unchanged) |
| **Phase 03** | `package.json`, `.env.example`, `docs/guides/cloudflare-deployment.md` (NEW), `docs/getting-started/quickstart.md`, `docs/reference/compatibility.md`, `docs/guides/{MANIFEST,README}.md`, `admin/CLOUDFLARE-DEPLOY.md`, `manage/CLOUDFLARE-DEPLOY.md`, matching `project/` docs, `notes/BASELINE/45_*.md` (NEW), `notes/{MANIFEST,CLOUDFLARE-PAGES-FUNCTIONS-DEPLOY-UPDATE/*}` | All app UI components (`src/pages/**`, `admin/src/components/**`), `metadata.json` |

---

## বাংলা / Banglish সারাংশ
উপরের টেবিল অনুযায়ী প্রতিটি Phase strictly Scope-Locked থাকবে। `Phase 01`-এ শুধু Public/Functions/D1/KV ও `_headers`, `Phase 02`-তে শুধু `admin/` ও `manage/` স্ট্যান্ডঅ্যালোন প্যাকিং ও সিকিউরিটি ফিক্স, এবং `Phase 03`-তে শুধু রুট স্ক্রিপ্ট ও ডকুমেন্টেশন আপডেট করা হবে — কোনো বিদ্যমান UI, ফিচার বা বিজনেস লজিক হাত দেওয়া হবে না।
