import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const AUTO_PROVISION_BEGIN_MARKER =
  '# BEGIN AUTO-PROVISIONED BINDINGS' as const;
export const AUTO_PROVISION_END_MARKER =
  '# END AUTO-PROVISIONED BINDINGS' as const;

export const NON_SECRET_WRANGLER_VAR_KEYS = [
  'CLOUDFLARE_ACCOUNT_ID',
  'CF_PAGES_PROJECT_NAME',
  'CF_D1_DATABASE_NAME',
  'CF_R2_BUCKET_NAME',
  'CORS_ALLOWED_ORIGIN',
  'ADMIN_FRAME_ANCESTORS',
  'REQUIRE_AUTH_FOR_READS',
  'ALLOW_UNAUTHENTICATED_ADMIN',
  'FORCE_SYNC_ON_READ',
  'RATE_LIMIT_MAX_MUTATING_PER_MIN',
] as const;

export const SECRET_PAGES_VAR_KEYS = [
  'CLOUDFLARE_API_TOKEN',
  'API_AUTH_TOKEN',
] as const;

export interface WranglerProvisionedBindings {
  d1DatabaseName: string;
  d1DatabaseId: string;
  r2BucketName: string;
  pagesProjectName?: string;
  vars?: Record<string, string | undefined>;
}

export interface CloudflareAutoProvisionOptions {
  env?: Record<string, string | undefined>;
  fetchFn?: typeof fetch;
  wranglerTomlPath?: string;
  wranglerTemplatePath?: string;
  migrationSqlPath?: string;
  logger?: (message: string) => void;
}

export interface CloudflareAutoProvisionResult {
  status: 'skipped' | 'provisioned';
  reason?: 'missing-credentials';
  d1DatabaseName?: string;
  d1DatabaseId?: string;
  d1Created?: boolean;
  d1Migrated?: boolean;
  r2BucketName?: string;
  r2Created?: boolean;
  pagesProjectName?: string;
  pagesProjectPatched?: boolean;
  wranglerTomlUpdated?: boolean;
}

interface CloudflareApiEnvelope<T = unknown> {
  success?: boolean;
  result?: T;
  errors?: Array<{ code?: number; message?: string }>;
}

interface CloudflareD1Record {
  uuid?: string;
  id?: string;
  name?: string;
}

function assertSafeTomlScalar(label: string, value: string): string {
  const trimmed = value.trim();
  if (!trimmed || /["\\\r\n]/.test(trimmed)) {
    throw new Error(
      `[cf-provision] Invalid ${label}: value must be non-empty and must not contain quotes or newlines.`
    );
  }
  return trimmed;
}

/**
 * Resolves the active Cloudflare Pages project name:
 * 1. Explicit `CF_PAGES_PROJECT_NAME` env var when set.
 * 2. Auto-detected from `CF_PAGES_URL` injected automatically by Cloudflare Pages builds
 *    (e.g. `https://501e2800.public-bsd.pages.dev` -> `public-bsd`).
 * 3. Fallback default `'messenger-clone'`.
 */
export function resolvePagesProjectName(
  env: Record<string, string | undefined>
): string {
  const explicit = (env.CF_PAGES_PROJECT_NAME ?? '').trim();
  if (explicit) {
    return assertSafeTomlScalar('CF_PAGES_PROJECT_NAME', explicit);
  }

  const rawPagesUrl = (env.CF_PAGES_URL ?? '').trim();
  if (rawPagesUrl) {
    try {
      const parsed = new URL(
        rawPagesUrl.includes('://') ? rawPagesUrl : `https://${rawPagesUrl}`
      );
      const host = parsed.hostname.toLowerCase();
      if (host.endsWith('.pages.dev')) {
        const prefix = host.slice(0, -'.pages.dev'.length);
        const parts = prefix.split('.').filter(Boolean);
        const candidate = parts[parts.length - 1];
        if (candidate && /^[a-z0-9-]+$/i.test(candidate)) {
          return assertSafeTomlScalar('CF_PAGES_URL project', candidate);
        }
      }
    } catch {
      // Ignore malformed CF_PAGES_URL and fall back to default
    }
  }

  return 'messenger-clone';
}

/**
 * Deterministically updates `wrangler.toml` (generated from `wrangler.template.toml`)
 * between `# BEGIN AUTO-PROVISIONED BINDINGS` and `# END AUTO-PROVISIONED BINDINGS`
 * with active `[[d1_databases]]` (`DB`), `[[r2_buckets]]` (`APP_R2`), and `[vars]`.
 */
export function injectWranglerBindings(
  rawToml: string,
  bindings: WranglerProvisionedBindings
): string {
  const safeDbName = assertSafeTomlScalar(
    'd1DatabaseName',
    bindings.d1DatabaseName
  );
  const safeDbId = assertSafeTomlScalar('d1DatabaseId', bindings.d1DatabaseId);
  const safeR2Name = assertSafeTomlScalar(
    'r2BucketName',
    bindings.r2BucketName
  );

  let normalizedToml = rawToml;
  if (bindings.pagesProjectName) {
    const safeProjectName = assertSafeTomlScalar(
      'pagesProjectName',
      bindings.pagesProjectName
    );
    normalizedToml = normalizedToml.replace(
      /^name\s*=\s*"[^"\r\n]*"/m,
      `name = "${safeProjectName}"`
    );
  }

  const varLines: string[] = [];
  if (bindings.vars) {
    for (const [rawKey, rawVal] of Object.entries(bindings.vars)) {
      if (typeof rawVal !== 'string') continue;
      const trimmedVal = rawVal.trim();
      if (!trimmedVal) continue;
      if (!/^[A-Z0-9_]+$/i.test(rawKey)) continue;
      const safeVal = assertSafeTomlScalar(rawKey, trimmedVal);
      varLines.push(`${rawKey} = "${safeVal}"`);
    }
  }

  const blockLines = [
    AUTO_PROVISION_BEGIN_MARKER,
    '[[d1_databases]]',
    'binding = "DB"',
    `database_name = "${safeDbName}"`,
    `database_id = "${safeDbId}"`,
    '',
    '[[r2_buckets]]',
    'binding = "APP_R2"',
    `bucket_name = "${safeR2Name}"`,
  ];

  if (varLines.length > 0) {
    blockLines.push('', '[vars]', ...varLines);
  }

  blockLines.push(AUTO_PROVISION_END_MARKER);
  const replacementBlock = blockLines.join('\n');

  const beginIdx = normalizedToml.indexOf(AUTO_PROVISION_BEGIN_MARKER);
  const endIdx = normalizedToml.indexOf(AUTO_PROVISION_END_MARKER);

  if (beginIdx !== -1 && endIdx !== -1 && endIdx > beginIdx) {
    const before = normalizedToml.slice(0, beginIdx);
    const after = normalizedToml.slice(
      endIdx + AUTO_PROVISION_END_MARKER.length
    );
    return `${before}${replacementBlock}${after}`;
  }

  const trimmed = normalizedToml.replace(/\s+$/, '');
  return `${trimmed}\n\n${replacementBlock}\n`;
}

function formatCloudflareError(
  context: string,
  status: number,
  envelope: CloudflareApiEnvelope | null
): Error {
  const detail =
    envelope?.errors
      ?.map((e) => `${e.code ?? 'ERR'}: ${e.message ?? 'Unknown error'}`)
      .join('; ') || `HTTP ${status}`;
  return new Error(`[cf-provision] ${context} failed (${detail})`);
}

async function parseCloudflareJson<T>(
  response: Response
): Promise<CloudflareApiEnvelope<T> | null> {
  try {
    return (await response.json()) as CloudflareApiEnvelope<T>;
  } catch {
    return null;
  }
}

/**
 * Idempotent build-time Cloudflare D1 + R2 auto-provisioner:
 * - Because `/wrangler.toml` is gitignored and only `/wrangler.template.toml` is committed,
 *   Cloudflare Pages Pre-build never wipes plain-text variables entered during project setup.
 * - Skips cleanly (exit 0) without generating `/wrangler.toml` when `CLOUDFLARE_API_TOKEN`
 *   or `CLOUDFLARE_ACCOUNT_ID` is absent.
 * - On 1st build: creates D1 database (`messenger-db`), runs `migrations/0001_initial.sql`,
 *   creates R2 bucket (`messenger-clone-r2`), patches Pages project bindings + upgrades
 *   `CLOUDFLARE_API_TOKEN` / `API_AUTH_TOKEN` to encrypted `secret_text` secrets, and
 *   generates `/wrangler.toml` from `/wrangler.template.toml` with `[[d1_databases]]`,
 *   `[[r2_buckets]]`, and `[vars]`.
 * - On 2nd+ rebuilds: detects existing D1 database and R2 bucket via Cloudflare REST API v4
 *   and reuses them without creating duplicate resources.
 */
export async function runCloudflareAutoProvision(
  options: CloudflareAutoProvisionOptions = {}
): Promise<CloudflareAutoProvisionResult> {
  const env = options.env ?? process.env;
  const fetchFn = options.fetchFn ?? globalThis.fetch;
  const log = options.logger ?? ((msg: string) => console.log(msg));

  const apiToken = (env.CLOUDFLARE_API_TOKEN ?? '').trim();
  const accountId = (env.CLOUDFLARE_ACCOUNT_ID ?? '').trim();

  if (!apiToken || !accountId) {
    log(
      '[cf-provision] Skipped (CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID not set)'
    );
    return {
      status: 'skipped',
      reason: 'missing-credentials',
    };
  }

  const d1DatabaseName = assertSafeTomlScalar(
    'CF_D1_DATABASE_NAME',
    env.CF_D1_DATABASE_NAME ?? 'messenger-db'
  );
  const r2BucketName = assertSafeTomlScalar(
    'CF_R2_BUCKET_NAME',
    env.CF_R2_BUCKET_NAME ?? 'messenger-clone-r2'
  );
  const pagesProjectName = resolvePagesProjectName(env);
  const forceMigrate =
    (env.CF_D1_FORCE_MIGRATE ?? '').trim().toLowerCase() === 'true';

  const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '..'
  );
  const wranglerTomlPath =
    options.wranglerTomlPath ?? path.join(repoRoot, 'wrangler.toml');
  const wranglerTemplatePath =
    options.wranglerTemplatePath ??
    path.join(repoRoot, 'wrangler.template.toml');
  const migrationSqlPath =
    options.migrationSqlPath ??
    path.join(repoRoot, 'migrations', '0001_initial.sql');

  const apiBase = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}`;
  const authHeaders: Record<string, string> = {
    Authorization: `Bearer ${apiToken}`,
    'Content-Type': 'application/json',
  };

  async function fetchWithTimeout(
    url: string,
    init: RequestInit
  ): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      return await fetchFn(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async function findExistingD1ByName(): Promise<
    CloudflareD1Record | undefined
  > {
    const listD1Res = await fetchWithTimeout(
      `${apiBase}/d1/database?name=${encodeURIComponent(d1DatabaseName)}`,
      {
        method: 'GET',
        headers: authHeaders,
      }
    );
    const listD1Json =
      await parseCloudflareJson<CloudflareD1Record[]>(listD1Res);
    if (!listD1Res.ok || listD1Json?.success === false) {
      throw formatCloudflareError(
        `D1 list lookup for "${d1DatabaseName}"`,
        listD1Res.status,
        listD1Json
      );
    }
    return Array.isArray(listD1Json?.result)
      ? listD1Json.result.find(
          (item) =>
            item &&
            item.name === d1DatabaseName &&
            typeof (item.uuid ?? item.id) === 'string' &&
            (item.uuid ?? item.id)!.trim().length > 0
        )
      : undefined;
  }

  // 1. Check if D1 database already exists
  const existingD1 = await findExistingD1ByName();

  let d1DatabaseId = '';
  let d1Created = false;

  if (existingD1) {
    d1DatabaseId = (existingD1.uuid ?? existingD1.id ?? '').trim();
    d1Created = false;
    log(
      `[cf-provision] Reusing existing D1 database "${d1DatabaseName}" (${d1DatabaseId})`
    );
  } else {
    const createD1Res = await fetchWithTimeout(`${apiBase}/d1/database`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name: d1DatabaseName }),
    });
    const createD1Json =
      await parseCloudflareJson<CloudflareD1Record>(createD1Res);
    const d1AlreadyExistsConflict =
      createD1Res.status === 409 ||
      createD1Json?.errors?.some((e) =>
        /already exists/i.test(e.message ?? '')
      );
    if (d1AlreadyExistsConflict) {
      const recoveredD1 = await findExistingD1ByName();
      const recoveredId = (recoveredD1?.uuid ?? recoveredD1?.id ?? '').trim();
      if (!recoveredId) {
        throw formatCloudflareError(
          `D1 database creation conflict recovery for "${d1DatabaseName}"`,
          createD1Res.status,
          createD1Json
        );
      }
      d1DatabaseId = recoveredId;
      d1Created = false;
      log(
        `[cf-provision] Reusing existing D1 database "${d1DatabaseName}" (${d1DatabaseId})`
      );
    } else if (!createD1Res.ok || createD1Json?.success === false) {
      throw formatCloudflareError(
        `D1 database creation for "${d1DatabaseName}"`,
        createD1Res.status,
        createD1Json
      );
    } else {
      const createdId = (
        createD1Json?.result?.uuid ??
        createD1Json?.result?.id ??
        ''
      ).trim();
      if (!createdId) {
        throw new Error(
          `[cf-provision] Cloudflare D1 create response for "${d1DatabaseName}" did not include a database UUID.`
        );
      }
      d1DatabaseId = createdId;
      d1Created = true;
      log(
        `[cf-provision] Created new D1 database "${d1DatabaseName}" (${d1DatabaseId})`
      );
    }
  }

  // 2. Apply idempotent initial SQL migration when newly created (or forced)
  let d1Migrated = false;
  if ((d1Created || forceMigrate) && fs.existsSync(migrationSqlPath)) {
    const migrationSql = fs.readFileSync(migrationSqlPath, 'utf8').trim();
    if (migrationSql.length > 0) {
      const queryRes = await fetchWithTimeout(
        `${apiBase}/d1/database/${encodeURIComponent(d1DatabaseId)}/query`,
        {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({ sql: migrationSql }),
        }
      );
      const queryJson = await parseCloudflareJson(queryRes);
      if (!queryRes.ok || queryJson?.success === false) {
        throw formatCloudflareError(
          `D1 schema initialization for "${d1DatabaseName}"`,
          queryRes.status,
          queryJson
        );
      }
      d1Migrated = true;
      log(
        `[cf-provision] Initialized D1 schema on "${d1DatabaseName}" from migrations/0001_initial.sql`
      );
    }
  }

  // 3. Check if R2 bucket already exists
  const getR2Res = await fetchWithTimeout(
    `${apiBase}/r2/buckets/${encodeURIComponent(r2BucketName)}`,
    {
      method: 'GET',
      headers: authHeaders,
    }
  );
  const getR2Json = await parseCloudflareJson(getR2Res);
  let r2Created = false;

  if (getR2Res.ok && getR2Json?.success !== false) {
    r2Created = false;
    log(`[cf-provision] Reusing existing R2 bucket "${r2BucketName}"`);
  } else if (
    getR2Res.status === 404 ||
    getR2Json?.errors?.some((e) => e.code === 10006)
  ) {
    const createR2Res = await fetchWithTimeout(
      `${apiBase}/r2/buckets/${encodeURIComponent(r2BucketName)}`,
      {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ name: r2BucketName }),
      }
    );
    const createR2Json = await parseCloudflareJson(createR2Res);
    const alreadyExistsConflict =
      createR2Res.status === 409 ||
      createR2Json?.errors?.some((e) => e.code === 10004);
    if (alreadyExistsConflict) {
      r2Created = false;
      log(`[cf-provision] Reusing existing R2 bucket "${r2BucketName}"`);
    } else if (!createR2Res.ok || createR2Json?.success === false) {
      throw formatCloudflareError(
        `R2 bucket creation for "${r2BucketName}"`,
        createR2Res.status,
        createR2Json
      );
    } else {
      r2Created = true;
      log(`[cf-provision] Created new R2 bucket "${r2BucketName}"`);
    }
  } else {
    throw formatCloudflareError(
      `R2 bucket lookup for "${r2BucketName}"`,
      getR2Res.status,
      getR2Json
    );
  }

  // Build non-secret [vars] and Pages API env_vars payload so setup-wizard variables
  // are preserved across builds and secrets are upgraded to encrypted `secret_text`.
  const resolvedNonSecretVars: Record<string, string> = {};
  for (const key of NON_SECRET_WRANGLER_VAR_KEYS) {
    const rawVal = (env[key] ?? '').trim();
    if (rawVal && !/["\\\r\n]/.test(rawVal)) {
      resolvedNonSecretVars[key] = rawVal;
    }
  }
  resolvedNonSecretVars.CLOUDFLARE_ACCOUNT_ID = accountId;
  resolvedNonSecretVars.CF_PAGES_PROJECT_NAME = pagesProjectName;
  resolvedNonSecretVars.CF_D1_DATABASE_NAME = d1DatabaseName;
  resolvedNonSecretVars.CF_R2_BUCKET_NAME = r2BucketName;

  const pagesEnvVarsPayload: Record<
    string,
    { type: 'plain_text' | 'secret_text'; value: string }
  > = {};
  for (const [key, value] of Object.entries(resolvedNonSecretVars)) {
    pagesEnvVarsPayload[key] = {
      type: 'plain_text',
      value,
    };
  }
  for (const secretKey of SECRET_PAGES_VAR_KEYS) {
    const secretVal = (env[secretKey] ?? '').trim();
    if (secretVal) {
      pagesEnvVarsPayload[secretKey] = {
        type: 'secret_text',
        value: secretVal,
      };
    }
  }

  // 4. Cloudflare Pages project binding + env_vars sync (non-fatal if Pages project not yet created)
  let pagesProjectPatched = false;
  try {
    const getPagesRes = await fetchWithTimeout(
      `${apiBase}/pages/projects/${encodeURIComponent(pagesProjectName)}`,
      {
        method: 'GET',
        headers: authHeaders,
      }
    );
    if (getPagesRes.ok) {
      const patchPagesRes = await fetchWithTimeout(
        `${apiBase}/pages/projects/${encodeURIComponent(pagesProjectName)}`,
        {
          method: 'PATCH',
          headers: authHeaders,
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

  // 5. Generate or update wrangler.toml from existing wrangler.toml or wrangler.template.toml
  let wranglerTomlUpdated = false;
  const sourceTomlPath = fs.existsSync(wranglerTomlPath)
    ? wranglerTomlPath
    : fs.existsSync(wranglerTemplatePath)
      ? wranglerTemplatePath
      : null;

  if (sourceTomlPath) {
    const currentToml = fs.existsSync(wranglerTomlPath)
      ? fs.readFileSync(wranglerTomlPath, 'utf8')
      : '';
    const templateToml = fs.readFileSync(sourceTomlPath, 'utf8');
    const nextToml = injectWranglerBindings(templateToml, {
      d1DatabaseName,
      d1DatabaseId,
      r2BucketName,
      pagesProjectName,
      vars: resolvedNonSecretVars,
    });
    if (nextToml !== currentToml) {
      fs.writeFileSync(wranglerTomlPath, nextToml, 'utf8');
      wranglerTomlUpdated = true;
      log(
        `[cf-provision] Generated wrangler.toml for project "${pagesProjectName}" with DB="${d1DatabaseName}" (${d1DatabaseId}) and APP_R2="${r2BucketName}"`
      );
    } else {
      log(
        `[cf-provision] wrangler.toml already up-to-date for DB="${d1DatabaseName}" and APP_R2="${r2BucketName}"`
      );
    }
  }

  return {
    status: 'provisioned',
    d1DatabaseName,
    d1DatabaseId,
    d1Created,
    d1Migrated,
    r2BucketName,
    r2Created,
    pagesProjectName,
    pagesProjectPatched,
    wranglerTomlUpdated,
  };
}

const isMainModule =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  path.resolve(process.argv[1]) ===
    path.resolve(fileURLToPath(import.meta.url));

if (isMainModule) {
  runCloudflareAutoProvision().catch((err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    const isStrict =
      (process.env.CF_AUTO_PROVISION_STRICT ?? '').trim().toLowerCase() ===
      'true';
    if (isStrict) {
      console.error(message);
      process.exit(1);
    }
    console.warn(
      `${message} (continuing build; set CF_AUTO_PROVISION_STRICT=true to fail build on API errors)`
    );
  });
}
