# 006 — Exact Code Patch Specification (`BEFORE -> AFTER` Proof Reference)

- **Track:** `CLOUDFLARE-BUILD-READINESS-UPDATE`
- **Locked Baseline:** `Baseline 53` (`notes/BASELINE/53_PRE_CLOUDFLARE_FULL_AUDIT_BASELINE_FREEZE.md`)
- **Audit Source:** `notes/033-CLOUDFLARE-PAGES-FUNCTIONS-FULL-FORENSIC-AUDIT-REPORT.md`
- **Policy:** Every patch below is matched 1:1 to exact live source lines at `Baseline 53`. Zero changes outside the locked file list. **DO NOT apply until the corresponding Phase is approved by the user.**

---

## PHASE 01 — Build Provisioning & Cloudflare Management API Fixes (`CF-AUDIT-01`, `CF-AUDIT-02`, `CF-AUDIT-08`)

### Patch 1.1 — `CF-AUDIT-01`: Fix R2 Bucket Create Endpoint (`PUT` -> `POST /r2/buckets`)
- **Target File:** `scripts/cf-auto-provision.ts`
- **Exact Lines:** `680-687`

**BEFORE (`Baseline 53`):**
```ts
    const createR2Res = await fetchWithTimeout(
      `${getApiBase()}/r2/buckets/${encodeURIComponent(r2BucketName)}`,
      {
        method: 'PUT',
        headers: buildAuthHeaders(true),
        body: JSON.stringify({ name: r2BucketName }),
      }
    );
```

**AFTER (`Phase 01`):**
```ts
    const createR2Res = await fetchWithTimeout(
      `${getApiBase()}/r2/buckets`,
      {
        method: 'POST',
        headers: buildAuthHeaders(true),
        body: JSON.stringify({ name: r2BucketName }),
      }
    );
```

---

### Patch 1.2 — `CF-AUDIT-02` & `CF-AUDIT-08`: Get-Modify-Patch Merge for Pages `deployment_configs` + Diagnostic Warning Logs
- **Target File:** `scripts/cf-auto-provision.ts`
- **Exact Lines:** `750-792`

**BEFORE (`Baseline 53`):**
```ts
  // 4. Cloudflare Pages project binding + env_vars sync (non-fatal if Pages project not yet created)
  let pagesProjectPatched = false;
  try {
    const getPagesRes = await fetchWithTimeout(
      `${getApiBase()}/pages/projects/${encodeURIComponent(pagesProjectName)}`,
      {
        method: 'GET',
        headers: buildAuthHeaders(false),
      }
    );
    if (getPagesRes.ok) {
      const patchPagesRes = await fetchWithTimeout(
        `${getApiBase()}/pages/projects/${encodeURIComponent(pagesProjectName)}`,
        {
          method: 'PATCH',
          headers: buildAuthHeaders(true),
          body: JSON.stringify({
            deployment_configs: {
              production: {
                d1_databases: { DB: { id: d1DatabaseId } },
                r2_buckets: { APP_R2: { name: r2BucketName } },
                env_vars: pagesEnvVarsPayload,
              },
              preview: {
                d1_databases: { DB: { id: d1DatabaseId } },
                r2_buckets: { APP_R2: { name: r2BucketName } },
                env_vars: pagesEnvVarsPayload,
              },
            },
          }),
        }
      );
      const patchPagesJson = await parseCloudflareJson(patchPagesRes);
      if (patchPagesRes.ok && patchPagesJson?.success !== false) {
        pagesProjectPatched = true;
        log(
          `[cf-provision] Synced D1 (DB), R2 (APP_R2), and environment secrets/vars on Pages project "${pagesProjectName}"`
        );
      }
    }
  } catch {
    // Non-fatal: wrangler.toml bindings remain authoritative for build/deploy.
  }
```

**AFTER (`Phase 01`):**
```ts
  // Helper: merges existing Cloudflare Pages deployment_configs (d1_databases, r2_buckets, env_vars)
  // with managed bindings/vars so unlisted user Dashboard variables (e.g. DATABASE_URL, NODE_VERSION)
  // and existing redacted secrets are never wiped during PATCH.
  function mergePagesDeploymentConfig(
    existingConfig: Record<string, unknown> | undefined
  ) {
    const existingD1 =
      existingConfig &&
      typeof existingConfig.d1_databases === 'object' &&
      existingConfig.d1_databases !== null
        ? (existingConfig.d1_databases as Record<string, unknown>)
        : {};
    const existingR2 =
      existingConfig &&
      typeof existingConfig.r2_buckets === 'object' &&
      existingConfig.r2_buckets !== null
        ? (existingConfig.r2_buckets as Record<string, unknown>)
        : {};
    const existingEnvVars =
      existingConfig &&
      typeof existingConfig.env_vars === 'object' &&
      existingConfig.env_vars !== null
        ? (existingConfig.env_vars as Record<string, unknown>)
        : {};

    const mergedEnvVars: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(existingEnvVars)) {
      if (
        entry &&
        typeof entry === 'object' &&
        !Array.isArray(entry) &&
        typeof (entry as { type?: unknown }).type === 'string'
      ) {
        // Preserve existing plain_text vars; only carry forward secret_text entries that have a value or skip redacted stubs unless overwritten below
        const entryObj = entry as { type: string; value?: unknown };
        if (entryObj.type === 'plain_text' && typeof entryObj.value === 'string') {
          mergedEnvVars[key] = { type: 'plain_text', value: entryObj.value };
        }
      }
    }
    for (const [key, payload] of Object.entries(pagesEnvVarsPayload)) {
      mergedEnvVars[key] = payload;
    }

    return {
      d1_databases: {
        ...existingD1,
        DB: { id: d1DatabaseId },
      },
      r2_buckets: {
        ...existingR2,
        APP_R2: { name: r2BucketName },
      },
      env_vars: mergedEnvVars,
    };
  }

  // 4. Cloudflare Pages project binding + env_vars sync (Get-Modify-Patch; non-fatal with explicit warning logs)
  let pagesProjectPatched = false;
  try {
    const getPagesRes = await fetchWithTimeout(
      `${getApiBase()}/pages/projects/${encodeURIComponent(pagesProjectName)}`,
      {
        method: 'GET',
        headers: buildAuthHeaders(false),
      }
    );
    const getPagesJson = await parseCloudflareJson<{
      deployment_configs?: {
        production?: Record<string, unknown>;
        preview?: Record<string, unknown>;
      };
    }>(getPagesRes);

    if (getPagesRes.ok && getPagesJson?.success !== false) {
      const existingConfigs = getPagesJson?.result?.deployment_configs;
      const patchPagesRes = await fetchWithTimeout(
        `${getApiBase()}/pages/projects/${encodeURIComponent(pagesProjectName)}`,
        {
          method: 'PATCH',
          headers: buildAuthHeaders(true),
          body: JSON.stringify({
            deployment_configs: {
              production: mergePagesDeploymentConfig(existingConfigs?.production),
              preview: mergePagesDeploymentConfig(existingConfigs?.preview),
            },
          }),
        }
      );
      const patchPagesJson = await parseCloudflareJson(patchPagesRes);
      if (patchPagesRes.ok && patchPagesJson?.success !== false) {
        pagesProjectPatched = true;
        log(
          `[cf-provision] Synced D1 (DB), R2 (APP_R2), and merged environment secrets/vars on Pages project "${pagesProjectName}"`
        );
      } else {
        log(
          `[cf-provision] Warning: Failed to PATCH Pages project "${pagesProjectName}" (${formatCloudflareError('Pages project sync', patchPagesRes.status, patchPagesJson).message})`
        );
      }
    } else {
      log(
        `[cf-provision] Warning: Could not look up Pages project "${pagesProjectName}" (HTTP ${getPagesRes.status}). Verify CF_PAGES_PROJECT_NAME and token permission "Cloudflare Pages: Edit" so DB/APP_R2 bindings attach automatically.`
      );
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    log(
      `[cf-provision] Warning: Pages project binding sync skipped for "${pagesProjectName}" (${msg}).`
    );
  }
```

### Patch 1.3 — Update Unit Test Mock & Add Regression Coverage
- **Target File:** `functions/api/cloudflareApi.test.ts`
- **Exact Lines:** `1859-1898`
- **Changes:**
  - Change mock route check from `url.includes('/r2/buckets/') && method === 'PUT'` to `url.endsWith('/r2/buckets') && method === 'POST'` parsing `{ name }` from JSON body.
  - Return pre-existing `deployment_configs.production.env_vars` (`DATABASE_URL`, `NODE_VERSION`) and `d1_databases` / `r2_buckets` in `GET /pages/projects/:project`, then assert the `PATCH` payload preserves `DATABASE_URL` and `NODE_VERSION` alongside `DB` + `APP_R2` + managed vars.
  - Add warning-log assertions when Pages `GET` returns `403`/`404`.

---

## PHASE 02 — Edge Functions Runtime & Local D1/CLI Hardening (`CF-AUDIT-03`, `CF-AUDIT-05`, `CF-AUDIT-06`)

### Patch 2.1 — `CF-AUDIT-05` & `CF-AUDIT-06`: Nested `(d1Binding, r2Binding)` WeakMap + Outer-Quote Sanitizer
- **Target File:** `functions/api/[[path]].ts`
- **Exact Lines:** `59-64`, `94-157`, `187-208`

**BEFORE (`Baseline 53`):**
```ts
  const d1EnginesByBinding = new WeakMap<object, Map<string, ApiEngine>>();
  const d1R2EnginesByBinding = new WeakMap<object, Map<string, ApiEngine>>();
```
```ts
  function parseOptionalBool(raw: unknown): boolean | undefined {
    if (typeof raw !== 'string') return undefined;
    const normalized = raw.trim().toLowerCase();
    ...
  }
  // apiAuthToken: env.API_AUTH_TOKEN.trim()
  // corsOrigin: env.CORS_ALLOWED_ORIGIN.trim()
```
```ts
    if (isD1DatabaseLike(d1Binding)) {
      if (isR2BucketLike(r2Binding)) {
        const d1R2Engine = getOrCreateBindingEngine(
          d1R2EnginesByBinding,
          d1Binding,
          secKey,
          () => ...
        );
```

**AFTER (`Phase 02`):**
```ts
  const d1EnginesByBinding = new WeakMap<object, Map<string, ApiEngine>>();
  const d1R2EnginesByBinding = new WeakMap<
    object,
    WeakMap<object, Map<string, ApiEngine>>
  >();

  function sanitizeEnvString(raw: unknown): string | undefined {
    if (typeof raw !== 'string') return undefined;
    let cleaned = raw.trim();
    while (
      cleaned.length >= 2 &&
      ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
        (cleaned.startsWith("'") && cleaned.endsWith("'")))
    ) {
      cleaned = cleaned.slice(1, -1).trim();
    }
    return cleaned || undefined;
  }

  function getOrCreateDualBindingEngine(
    primaryBinding: object,
    secondaryBinding: object,
    secKey: string,
    createEngine: () => ApiEngine
  ): ApiEngine {
    let bySecondary = d1R2EnginesByBinding.get(primaryBinding);
    if (!bySecondary) {
      bySecondary = new WeakMap<object, Map<string, ApiEngine>>();
      d1R2EnginesByBinding.set(primaryBinding, bySecondary);
    }
    return getOrCreateBindingEngine(bySecondary, secondaryBinding, secKey, createEngine);
  }
```
*(Apply `sanitizeEnvString(...)` to `API_AUTH_TOKEN`, `CORS_ALLOWED_ORIGIN`, `DATABASE_URL`, `RATE_LIMIT_MAX_MUTATING_PER_MIN`, and inside `parseOptionalBool`.)*

---

### Patch 2.2 — `CF-AUDIT-06`: Outer-Quote Sanitizer for `ADMIN_FRAME_ANCESTORS`
- **Target File:** `vite.config.ts`
- **Exact Lines:** `44-52`

**BEFORE (`Baseline 53`):**
```ts
export function parseBuildFrameAncestors(raw: string | undefined): string[] {
  if (!raw || !raw.trim()) return [];
  const validOrigins: string[] = [];
  for (const entry of raw.split(/[\s,]+/)) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
```

**AFTER (`Phase 02`):**
```ts
export function parseBuildFrameAncestors(raw: string | undefined): string[] {
  if (!raw || !raw.trim()) return [];
  let unwrapped = raw.trim();
  while (
    unwrapped.length >= 2 &&
    ((unwrapped.startsWith('"') && unwrapped.endsWith('"')) ||
      (unwrapped.startsWith("'") && unwrapped.endsWith("'")))
  ) {
    unwrapped = unwrapped.slice(1, -1).trim();
  }
  const validOrigins: string[] = [];
  for (const entry of unwrapped.split(/[\s,]+/)) {
    const trimmed = entry.trim().replace(/^["']+|["']+$/g, '');
    if (!trimmed) continue;
```

---

### Patch 2.3 — `CF-AUDIT-03`: Fix Live Failing `npm run cf:d1:init` + Safe `cf:deploy`
- **New File:** `scripts/cf-d1-init.ts`
  - Checks if root `wrangler.toml` exists and defines `[[d1_databases]]`; if so, executes `wrangler d1 execute <dbName> --local --file=./migrations/0001_initial.sql`.
  - Otherwise creates a temporary `.wrangler/local-d1-init.toml` with active `[[d1_databases]]` (`binding = "DB"`, `database_name = "<dbName>"`, `database_id = "local-dev-db"`), runs `wrangler d1 execute <dbName> --local --config .wrangler/local-d1-init.toml --file=./migrations/0001_initial.sql`, and removes the temporary config in `finally`.
- **Target File:** `package.json`
- **Exact Lines:** `32`, `40`

**BEFORE (`Baseline 53`):**
```json
    "cf:deploy": "npm run build && wrangler pages deploy dist",
    "cf:d1:init": "wrangler d1 execute messenger-db --local --config wrangler.template.toml --file=./migrations/0001_initial.sql"
```

**AFTER (`Phase 02`):**
```json
    "cf:deploy": "npm run build && wrangler pages deploy dist --project-name messenger-clone",
    "cf:d1:init": "tsx scripts/cf-d1-init.ts"
```

---

## PHASE 03 — Admin/Manage Wrangler Template Isolation, ZIP Hygiene & Docs Sync (`CF-AUDIT-04`, `CF-AUDIT-07`)

### Patch 3.1 — `CF-AUDIT-04`: Move `admin/wrangler.toml` & `manage/wrangler.toml` to Tracked Templates
- **Create:** `admin/wrangler.template.toml` (same content as `admin/wrangler.toml`) & `manage/wrangler.template.toml` (same content as `manage/wrangler.toml`).
- **Delete:** `admin/wrangler.toml` & `manage/wrangler.toml`.
- **Update `.gitignore` (lines `11`):**
```gitignore
/wrangler.toml
/admin/wrangler.toml
/manage/wrangler.toml
```
- **Update `package.json` (line `20`):**
```json
"clean": "rm -rf dist admin/dist .wrangler server.js wrangler.toml admin/wrangler.toml manage/wrangler.toml",
```
- **Update `admin/package.json` (line `13`):**
```json
"cf:deploy": "npm run build && npx wrangler pages deploy dist --project-name messenger-clone-admin"
```
- **Update `manage/package.json` (line `9`):**
```json
"deploy": "npx wrangler pages deploy . --project-name page-manager"
```

---

### Patch 3.2 — `CF-AUDIT-07`: Exclude Generated `wrangler.toml` from Clean ZIP Export
- **Target File:** `manage/app.js`
- **Exact Lines:** `42-50`

**BEFORE (`Baseline 53`):**
```js
  if (
    norm.startsWith('coverage/') ||
    norm.startsWith('build/') ||
    baseName === '.DS_Store' ||
    baseName === '.dev.vars' ||
    baseName.endsWith('.log')
  ) {
    return true;
  }
```

**AFTER (`Phase 03`):**
```js
  if (
    norm.startsWith('coverage/') ||
    norm.startsWith('build/') ||
    baseName === '.DS_Store' ||
    baseName === '.dev.vars' ||
    baseName === 'wrangler.toml' ||
    baseName.endsWith('.log')
  ) {
    return true;
  }
```

### Patch 3.3 — Test & Docs Sync (`Phase 03`)
- **`scripts/adminApp.test.ts` (lines `13`, `296`, `359`):** Read `admin/wrangler.template.toml`, assert `admin/wrangler.toml` does NOT exist in clean repo, assert updated `cf:deploy` script with `--project-name messenger-clone-admin`.
- **`scripts/manageApp.test.ts` (lines `910-975`):** Read `manage/wrangler.template.toml`, assert `manage/wrangler.toml` does NOT exist in clean repo, assert `shouldExclude('wrangler.toml') === true`, `shouldExclude('admin/wrangler.toml') === true`, and `shouldExclude('wrangler.template.toml') === false`.
- **Docs Sync:** Update `admin/CLOUDFLARE-DEPLOY.md`, `manage/CLOUDFLARE-DEPLOY.md`, `manage/MANIFEST.md`, `README.md`, `project/`, `docs/`, and `notes/CLOUDFLARE-BUILD-READINESS-UPDATE/` (`003`, `004`, `005`).
