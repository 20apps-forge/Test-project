# `006` — Exact `BEFORE -> AFTER` Code Patch Specification (`CLOUDFLARE-PAGES-FUNCTIONS-DEPLOY-UPDATE`)

- **Locked Baseline:** [`Baseline 44`](../BASELINE/44_PRE_CLOUDFLARE_DEPLOY_BASELINE_FREEZE.md) (`2026-12-04`)
- **Rule:** Every patch below uses exact file paths, verbatim `BEFORE` lines inspected directly from `Baseline 44`, and exact `AFTER` replacements. Zero features broken or removed.

---

## PHASE 01 — Public App Cache/CSP Headers, KV `409` Conflict Mapping & D1 SQL Migration

### Patch 1.1 (`CF-01`) — `/public/_headers`
Add `Cache-Control: no-store` on `/` and `/index.html`, add `/src/assets/*`, and preserve safe default `X-Frame-Options: SAMEORIGIN` (replaced cleanly at build time by `vite.config.ts` when `ADMIN_FRAME_ANCESTORS` is set).

- **BEFORE (`/public/_headers:1-24`):**
```text
# Security headers for Cloudflare Pages static deployment:
# Default locks framing to same-origin (X-Frame-Options: SAMEORIGIN).
# When hosting standalone Admin V2 on a separate origin with Live Preview iframe:
#   1. Remove X-Frame-Options: SAMEORIGIN below
#   2. Add: Content-Security-Policy: frame-ancestors 'self' https://<your-admin-pages-domain>
#   3. Configure CORS_ALLOWED_ORIGIN on Pages Functions for API calls.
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

/api/*
  Cache-Control: no-store
```
- **AFTER (`/public/_headers`):**
```text
# Security headers for Cloudflare Pages static deployment:
# Default locks framing to same-origin (X-Frame-Options: SAMEORIGIN).
# When building for cross-origin Admin V2 / Manage Live Preview iframe:
#   Option A (Recommended): set ADMIN_FRAME_ANCESTORS="https://<admin-domain>" in Cloudflare Pages build env
#     (vite build automatically replaces X-Frame-Options: SAMEORIGIN in dist/_headers with CSP frame-ancestors).
#   Option B: manually swap X-Frame-Options below for Content-Security-Policy: frame-ancestors 'self' https://<admin-domain>
#   Also configure CORS_ALLOWED_ORIGIN on Pages Functions for cross-origin API calls.
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/
  Cache-Control: no-store

/index.html
  Cache-Control: no-store

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/src/assets/*
  Cache-Control: public, max-age=86400

/src/globalAsset/*
  Cache-Control: public, max-age=86400

/src/pages/*
  Cache-Control: public, max-age=86400

/api/*
  Cache-Control: no-store
```

---

### Patch 1.2 (`CF-01`) — `/vite.config.ts:159-225`
Add small helper `resolveFrameAncestorOrigins(raw)` + transform `dist/_headers` in `closeBundle` ONLY when `process.env.ADMIN_FRAME_ANCESTORS` has valid `http:`/`https:` origins (mirrors `server.ts:24-42, 132-140` 1:1).

- **BEFORE (`/vite.config.ts:215-225`):**
```ts
          // Never publish dev-only manage/ or standalone admin/ into main app dist/
          const distManageDir = path.resolve(distDir, 'manage');
          if (fs.existsSync(distManageDir)) {
            fs.rmSync(distManageDir, { recursive: true, force: true });
          }
          const distAdminDir = path.resolve(distDir, 'admin');
          if (fs.existsSync(distAdminDir)) {
            fs.rmSync(distAdminDir, { recursive: true, force: true });
          }
        },
      },
```
- **AFTER (`/vite.config.ts` — inside `closeBundle` right after cleaning `distAdminDir`):**
```ts
          const frameOrigins = parseBuildFrameAncestors(
            process.env.ADMIN_FRAME_ANCESTORS
          );
          const distHeadersPath = path.resolve(distDir, '_headers');
          if (frameOrigins.length > 0 && fs.existsSync(distHeadersPath)) {
            const rawHeaders = fs.readFileSync(distHeadersPath, 'utf8');
            const updatedHeaders = rawHeaders.replace(
              /^(\s*)X-Frame-Options:\s*SAMEORIGIN\s*$/m,
              `$1Content-Security-Policy: frame-ancestors 'self' ${frameOrigins.join(' ')}`
            );
            fs.writeFileSync(distHeadersPath, updatedHeaders, 'utf8');
          }
```
*(With `parseBuildFrameAncestors(raw)` strictly validating `http:` / `https:` URLs using `new URL(entry).origin`, keeping `dist/_headers` identical to `public/_headers` whenever `ADMIN_FRAME_ANCESTORS` is unset.)*

---

### Patch 1.3 (`CF-02`) — `/src/core/apiEngine.ts:742-766`
Map `KV_REVISION_CONFLICT` cleanly to HTTP `409 Conflict` instead of generic `503 STORAGE_WRITE_FAILED`.

- **BEFORE (`/src/core/apiEngine.ts:742-766`):**
```ts
  async function persistState(
    corsHeaders: Record<string, string> = {}
  ): Promise<Response | null> {
    if (!persistence) return null;
    try {
      await persistence.save({
        appConfig,
        configHistory,
        chats,
        profileConfig,
        tasks,
        messagesByChatId: buildThreadsRecord(),
      });
      hasHydratedFromPersistence = true;
      return null;
    } catch {
      hasHydratedFromPersistence = false;
      return respondErrorWithCors(
        corsHeaders,
        503,
        'Failed to persist state to active storage backend',
        'STORAGE_WRITE_FAILED'
      );
    }
  }
```
- **AFTER (`/src/core/apiEngine.ts:742-766`):**
```ts
  async function persistState(
    corsHeaders: Record<string, string> = {}
  ): Promise<Response | null> {
    if (!persistence) return null;
    try {
      await persistence.save({
        appConfig,
        configHistory,
        chats,
        profileConfig,
        tasks,
        messagesByChatId: buildThreadsRecord(),
      });
      hasHydratedFromPersistence = true;
      return null;
    } catch (err) {
      hasHydratedFromPersistence = false;
      const errCode =
        typeof err === 'object' && err !== null && 'code' in err
          ? (err as { code?: unknown }).code
          : undefined;
      if (errCode === 'KV_REVISION_CONFLICT') {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'State revision conflict detected; reload latest state and retry';
        return respondErrorWithCors(
          corsHeaders,
          409,
          message,
          'KV_REVISION_CONFLICT'
        );
      }
      return respondErrorWithCors(
        corsHeaders,
        503,
        'Failed to persist state to active storage backend',
        'STORAGE_WRITE_FAILED'
      );
    }
  }
```

---

### Patch 1.4 (`CF-04a`) — `/migrations/0001_initial.sql` (NEW) & `/wrangler.toml:10-15`
Create checked-in D1 SQLite schema matching `src/core/db/schema.ts:22-84` 1:1.

- **NEW FILE (`/migrations/0001_initial.sql`):**
  Contains the exact 7 `CREATE TABLE IF NOT EXISTS` statements (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`) from `src/core/db/schema.ts:22-84`, plus safe `/wrangler.toml:10-15` comment noting `npx wrangler d1 execute messenger-db --file=./migrations/0001_initial.sql`.

- **Phase 01 Tests (`/functions/api/cloudflareApi.test.ts`):**
  1. Test concurrent KV isolate write conflict through `createPagesApiHandler()` returns HTTP `409` with `code: 'KV_REVISION_CONFLICT'` (not `503`).
  2. Test `migrations/0001_initial.sql` creates all 7 tables identical to `SCHEMA_STATEMENTS` in `src/core/db/schema.ts`.
  3. Test `public/_headers` includes `/` & `/index.html` `no-store`, `/src/assets/*` cache header, and `public/` contains no `404.html` that would override Cloudflare Pages SPA fallback.

---

## PHASE 02 — Standalone Admin V2 & Page Manager Cloudflare Pages Hardening

### Patch 2.1 (`CF-05`) — `/admin/package.json:6-12`
- **BEFORE (`/admin/package.json:6-12`):**
```json
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit",
    "cf:deploy": "npm run build && wrangler pages deploy dist"
  },
```
- **AFTER (`/admin/package.json:6-12`):**
```json
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit",
    "clean": "rm -rf dist",
    "cf:dev": "npm run build && npx wrangler pages dev dist --port 3001",
    "cf:deploy": "npm run build && npx wrangler pages deploy dist"
  },
```

### Patch 2.2 (`CF-05`) — `/admin/index.html:1-14` & `/admin/.env.example` (NEW)
- **BEFORE (`/admin/index.html:3-8`):**
```html
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="Standalone Admin Control Center V2 for managing Messenger Clone configuration, live chats, messages, and snapshots." />
    <title>Admin Control Center V2 — Messenger Clone</title>
  </head>
```
- **AFTER (`/admin/index.html:3-9`):** Add compact inline `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,..." />` to prevent Cloudflare `/favicon.ico` 404/fallback hits.
- **NEW FILE (`/admin/.env.example`):**
```dotenv
# Optional non-secret default Public App / API origin pre-filled in Admin AuthGate (Cloudflare Pages dashboard build env)
# NEVER put API_AUTH_TOKEN in VITE_* variables!
# VITE_API_BASE_URL=https://messenger-clone.pages.dev
```

### Patch 2.3 (`CF-05`) — `/admin/src/api.ts:47-57, 112-123`
- **BEFORE (`/admin/src/api.ts:47-57`):**
```ts
export function loadSavedApiBaseUrl(): string {
  try {
    const saved = window.localStorage.getItem(API_BASE_STORAGE_KEY);
    if (saved && isValidHttpBaseUrl(saved)) {
      return normalizeBaseUrl(saved);
    }
  } catch {
    // ignore storage errors
  }
  return window.location.origin;
}
```
- **AFTER (`/admin/src/api.ts`):**
```ts
export function loadSavedApiBaseUrl(): string {
  try {
    const saved = window.localStorage.getItem(API_BASE_STORAGE_KEY);
    if (saved && isValidHttpBaseUrl(saved)) {
      return normalizeBaseUrl(saved);
    }
  } catch {
    // ignore storage errors
  }
  const envBaseUrl =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_API_BASE_URL === 'string'
      ? import.meta.env.VITE_API_BASE_URL
      : '';
  if (envBaseUrl && isValidHttpBaseUrl(envBaseUrl)) {
    return normalizeBaseUrl(envBaseUrl);
  }
  return window.location.origin;
}
```
- **And at `/admin/src/api.ts:119-121`:** When `new URL(normalizeBaseUrl(apiBaseUrl)).origin !== window.location.origin`, append clear Cloudflare diagnostic context to `[NETWORK_ERROR]`:
  ``[NETWORK_ERROR] ${msg} (Verify Public API URL and CORS_ALLOWED_ORIGIN="${window.location.origin}")``

---

### Patch 2.4 (`CF-03` + `CF-06`) — `/manage/wrangler.toml`, `/manage/_headers`, `/manage/package.json`, `/manage/index.html`, `/manage/app.js`
1. **`/manage/wrangler.toml:2`:** Align `compatibility_date = "2026-11-29"` with root & `admin/wrangler.toml`.
2. **`/manage/_headers:1-8` -> Complete Policy:**
   Add `Permissions-Policy: camera=(), microphone=(), geolocation=()` on `/*`, `Cache-Control: no-store` on `/` and `/index.html`, and `Cache-Control: public, max-age=86400` on `/styles.css`, `/app.js`, `/zip.js`, `/docs/*`, `/schema/*`.
3. **`/manage/package.json:6-9`:** Add `"cf:dev": "npx wrangler pages dev . --port 3002"`.
4. **`/manage/index.html:1-8, 162`:** Add `<meta name="description" ... />`, inline SVG `<link rel="icon">`, and update export modal description to list `.dev.vars` and `.env*` secret exclusions.
5. **`/manage/app.js:36-39` (`shouldExcludePath`) & `873-896` (`loadLiveDevRuntimeStatus`):**
- **BEFORE (`/manage/app.js:36-39`):**
```js
function shouldExcludePath(relPath) {
  const norm = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  return EXCLUDED_EXPORT_PREFIXES.some((prefix) => norm.startsWith(prefix));
}
```
- **AFTER (`/manage/app.js`):**
```js
function shouldExcludePath(relPath) {
  const norm = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (EXCLUDED_EXPORT_PREFIXES.some((prefix) => norm.startsWith(prefix))) {
    return true;
  }
  const baseName = norm.split('/').pop() || '';
  if (
    norm.startsWith('coverage/') ||
    norm.startsWith('build/') ||
    baseName === '.DS_Store' ||
    baseName === '.dev.vars' ||
    baseName.endsWith('.log')
  ) {
    return true;
  }
  if (baseName.startsWith('.env') && baseName !== '.env.example') {
    return true;
  }
  return false;
}
```
- **BEFORE (`/manage/app.js:873-896`):** Always calls `fetch('/api/health')` & `fetch('/api/config')`.
- **AFTER (`/manage/app.js`):** Check `const isMountedUnderManage = typeof window !== 'undefined' && window.location?.pathname?.startsWith('/manage');` — if `false`, immediately set `#liveRuntimeMeta` to `'standalone · cloudflare-pages'`, log `'Standalone Cloudflare Pages mode active (offline ZIP/manifest editor ready).'`, and return without wasteful `/api/health` 404 probes!
- **Phase 02 Tests:** Update `scripts/adminApp.test.ts` & `scripts/manageApp.test.ts` covering `VITE_API_BASE_URL` pre-fill, cross-origin CORS hint, `admin/package.json` `npx wrangler`, `manage/app.js` `.dev.vars`/`.env` exclusion + `.env.example` preservation + standalone status indicator, and `manage/_headers` + `manage/wrangler.toml` parity.

---

## PHASE 03 — Root Multi-Project Cloudflare Scripts, Unified Deployment Docs & `Baseline 45` Freeze

### Patch 3.1 (`CF-04b`) — `/package.json:16-32`
- **BEFORE (`/package.json:16-32`):**
```json
    "build": "vite build",
    "build:all": "npm run build && npm run build:admin",
    "preview": "vite preview",
    "clean": "rm -rf dist .wrangler server.js",
    ...
    "precf:build": "npm run pages:sync",
    "cf:build": "vite build && wrangler pages functions build --outdir=.wrangler/functions-dist",
    "cf:dev": "wrangler pages dev dist",
    "cf:deploy": "npm run build && wrangler pages deploy dist"
```
- **AFTER (`/package.json:16-33`):**
  - `"clean": "rm -rf dist admin/dist .wrangler server.js"`
  - Keep existing `"cf:build"`, `"cf:dev"`, `"cf:deploy"` intact; add:
    - `"cf:build:admin": "npm --prefix admin run build"`
    - `"cf:dev:admin": "npm --prefix admin run cf:dev"`
    - `"cf:deploy:admin": "npm --prefix admin run cf:deploy"`
    - `"cf:build:manage": "npm --prefix manage run build"`
    - `"cf:dev:manage": "npm --prefix manage run cf:dev"`
    - `"cf:deploy:manage": "npm --prefix manage run deploy"`
    - `"cf:build:all": "npm run cf:build && npm run cf:build:admin && npm run cf:build:manage"`
    - `"cf:d1:init": "wrangler d1 execute messenger-db --local --file=./migrations/0001_initial.sql"`

### Patch 3.2 (`CF-07`) — Documentation Sync
- Create `/docs/guides/cloudflare-deployment.md` documenting all 3 Cloudflare Pages deployments (`messenger-clone`, `messenger-clone-admin`, `page-manager`), `DB` (D1 `0001_initial.sql`) vs `DATABASE_URL` (Neon) vs `APP_STATE_KV` (KV), `API_AUTH_TOKEN`, `CORS_ALLOWED_ORIGIN`, `ADMIN_FRAME_ANCESTORS` (build-time CSP transform), and `VITE_API_BASE_URL`.
- Update `/.env.example`, `/docs/guides/{MANIFEST,README}.md`, `/docs/getting-started/quickstart.md`, `/docs/reference/compatibility.md`, `/admin/CLOUDFLARE-DEPLOY.md`, `/manage/CLOUDFLARE-DEPLOY.md`, and matching `project/` engineering docs + final `Baseline 45` freeze.

---

## বাংলা / Banglish সারাংশ
এই ফাইলে `Baseline 44`-এর সোর্স কোড থেকে লাইন-বাই-লাইন হুবহু `BEFORE -> AFTER` কোড প্যাচ স্পেক দেওয়া হয়েছে (`Phase 01`, `Phase 02`, `Phase 03`)। কোন ফাইলের ঠিক কোন লাইনে কী পরিবর্তন হবে এবং কোন টেস্ট দিয়ে যাচাই করা হবে তা সম্পূর্ণ নির্দিষ্ট করা আছে।
