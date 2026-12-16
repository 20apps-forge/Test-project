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
  accountId?: string;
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

interface CloudflareAccountRecord {
  id?: string;
  name?: string;
}

interface CloudflareTokenVerifyRecord {
  id?: string;
  status?: string;
}

function stripOuterQuotesAndComments(raw: string): string {
  let cleaned = raw.trim();
  // Strip inline ` # comment` when imported from raw .env lines
  cleaned = cleaned.replace(/\s+#.*$/, '').trim();
  while (
    cleaned.length >= 2 &&
    ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith("'") && cleaned.endsWith("'")) ||
      (cleaned.startsWith('`') && cleaned.endsWith('`')))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

/**
 * Sanitizes `CLOUDFLARE_API_TOKEN` values imported via `.env` or pasted from curl snippets:
 * - Strips outer quotes (`"..."`, `'...'`, `` `...` ``) and inline `#` comments.
 * - Strips accidental `Authorization:` and `Bearer ` prefixes.
 * - Trims all leading/trailing whitespace and CR/LF characters.
 */
export function sanitizeCloudflareToken(raw: string | undefined): string {
  if (!raw) return '';
  let cleaned = stripOuterQuotesAndComments(raw);
  cleaned = cleaned.replace(/^authorization\s*:\s*/i, '').trim();
  while (/^bearer\s+/i.test(cleaned)) {
    cleaned = cleaned.replace(/^bearer\s+/i, '').trim();
  }
  cleaned = stripOuterQuotesAndComments(cleaned);
  return cleaned.replace(/[\r\n\t ]+/g, '');
}

/**
 * Sanitizes `CLOUDFLARE_ACCOUNT_ID` values:
 * - Strips outer quotes, inline `#` comments, and whitespace.
 * - Extracts the 32-character hexadecimal Account ID (`/[0-9a-f]{32}/i`) if a full
 *   Cloudflare Dashboard URL (e.g. `https://dash.cloudflare.com/<accountId>/...`) was pasted.
 */
export function sanitizeCloudflareAccountId(raw: string | undefined): string {
  if (!raw) return '';
  const cleaned = stripOuterQuotesAndComments(raw);
  if (/^[0-9a-f]{32}$/i.test(cleaned)) {
    return cleaned.toLowerCase();
  }
  // If a URL or noisy string containing a 32-char hex ID was pasted, extract the 32-char hex ID
  if (
    cleaned.includes('/') ||
    cleaned.includes(':') ||
    cleaned.includes(' ')
  ) {
    const match = cleaned.match(/([0-9a-f]{32})/i);
    if (match?.[1]) {
      return match[1].toLowerCase();
    }
  }
  return cleaned.replace(/[\r\n\t ]+/g, '');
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
  const explicit = stripOuterQuotesAndComments(
    env.CF_PAGES_PROJECT_NAME ?? ''
  );
  if (explicit) {
    return assertSafeTomlScalar('CF_PAGES_PROJECT_NAME', explicit);
  }

  const rawPagesUrl = stripOuterQuotesAndComments(env.CF_PAGES_URL ?? '');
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

export type PagesTargetEnvironment = 'production' | 'preview';

/**
 * Resolves which Cloudflare Pages deployment_configs environment(s) to PATCH
 * based on `CF_PAGES_BRANCH` and the project's `production_branch` (default `'main'`).
 * Scoping PATCHes to the active build environment prevents preview builds from
 * overwriting/wiping production `secret_text` secrets and vice versa.
 */
export function resolvePagesTargetEnvironments(
  env: Record<string, string | undefined>,
  productionBranch?: string
): PagesTargetEnvironment[] {
  const activeBranch = stripOuterQuotesAndComments(env.CF_PAGES_BRANCH ?? '');
  if (!activeBranch) {
    return ['production'];
  }
  const normalizedProdBranch = stripOuterQuotesAndComments(
    productionBranch ?? ''
  );
  if (normalizedProdBranch) {
    return activeBranch === normalizedProdBranch
      ? ['production']
      : ['preview'];
  }
  return activeBranch === 'main' || activeBranch === 'master'
    ? ['production']
    : ['preview'];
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

function isCloudflareAuthError(
  status: number,
  envelope: CloudflareApiEnvelope | null
): boolean {
  if (status === 401 || status === 403) return true;
  return Boolean(
    envelope?.errors?.some(
      (e) =>
        e.code === 10000 ||
        e.code === 9109 ||
        /authentication error|unauthorized|invalid api token|forbidden/i.test(
          e.message ?? ''
        )
    )
  );
}

function formatCloudflareError(
  context: string,
  status: number,
  envelope: CloudflareApiEnvelope | null,
  extraHint?: string
): Error {
  const detail =
    envelope?.errors
      ?.map((e) => `${e.code ?? 'ERR'}: ${e.message ?? 'Unknown error'}`)
      .join('; ') || `HTTP ${status}`;
  const suffix = extraHint ? ` [${extraHint}]` : '';
  return new Error(`[cf-provision] ${context} failed (${detail})${suffix}`);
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

export async function runCloudflareAutoProvision(
  options: CloudflareAutoProvisionOptions = {}
): Promise<CloudflareAutoProvisionResult> {
  const env = options.env ?? process.env;
  const fetchFn = options.fetchFn ?? globalThis.fetch;
  const log = options.logger ?? ((msg: string) => console.log(msg));

  let apiToken = sanitizeCloudflareToken(
    env.CLOUDFLARE_API_TOKEN ?? env.CF_API_TOKEN
  );
  const rawAccountInput = env.CLOUDFLARE_ACCOUNT_ID ?? env.CF_ACCOUNT_ID;
  let accountId = sanitizeCloudflareAccountId(rawAccountInput);
  const unextractedAccountTokenCandidate =
    sanitizeCloudflareToken(rawAccountInput);

  // Detect if CLOUDFLARE_API_TOKEN (32-char hex) and CLOUDFLARE_ACCOUNT_ID (40-char base64url token) were swapped
  if (
    /^[0-9a-f]{32}$/i.test(apiToken) &&
    unextractedAccountTokenCandidate.length >= 35 &&
    !/^[0-9a-f]{32}$/i.test(unextractedAccountTokenCandidate)
  ) {
    const swappedAccount = apiToken.toLowerCase();
    apiToken = unextractedAccountTokenCandidate;
    accountId = swappedAccount;
    log(
      '[cf-provision] Notice: CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID appeared swapped; auto-corrected credentials.'
    );
  }

  if (!apiToken || !accountId) {
    log(
      '[cf-provision] Skipped (CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID not set)'
    );
    return {
      status: 'skipped',
      reason: 'missing-credentials',
    };
  }

  const apiEmail = stripOuterQuotesAndComments(
    env.CLOUDFLARE_EMAIL ?? env.CF_API_EMAIL ?? ''
  );
  let useGlobalApiKeyHeaders =
    Boolean(apiEmail) && /^[0-9a-f]{37}$/i.test(apiToken);

  const d1DatabaseName = assertSafeTomlScalar(
    'CF_D1_DATABASE_NAME',
    stripOuterQuotesAndComments(env.CF_D1_DATABASE_NAME ?? '') || 'messenger-db'
  );
  const r2BucketName = assertSafeTomlScalar(
    'CF_R2_BUCKET_NAME',
    stripOuterQuotesAndComments(env.CF_R2_BUCKET_NAME ?? '') ||
      'messenger-clone-r2'
  );
  const pagesProjectName = resolvePagesProjectName(env);
  const forceMigrate =
    stripOuterQuotesAndComments(env.CF_D1_FORCE_MIGRATE ?? '').toLowerCase() ===
    'true';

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

  const getApiBase = () =>
    `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}`;

  function buildAuthHeaders(withJsonBody: boolean): Record<string, string> {
    const headers: Record<string, string> = useGlobalApiKeyHeaders
      ? {
          'X-Auth-Email': apiEmail,
          'X-Auth-Key': apiToken,
        }
      : {
          Authorization: `Bearer ${apiToken}`,
        };
    if (withJsonBody) {
      headers['Content-Type'] = 'application/json';
    }
    return headers;
  }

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

  async function queryD1List(): Promise<{
    res: Response;
    json: CloudflareApiEnvelope<CloudflareD1Record[]> | null;
  }> {
    const res = await fetchWithTimeout(
      `${getApiBase()}/d1/database?name=${encodeURIComponent(d1DatabaseName)}`,
      {
        method: 'GET',
        headers: buildAuthHeaders(false),
      }
    );
    const json = await parseCloudflareJson<CloudflareD1Record[]>(res);
    return { res, json };
  }

  async function tryAutoRecoverAuthOrAccountId(): Promise<boolean> {
    // 1. If CLOUDFLARE_EMAIL is provided and Bearer failed, try X-Auth-Key + X-Auth-Email
    if (apiEmail && !useGlobalApiKeyHeaders) {
      useGlobalApiKeyHeaders = true;
      const retry = await queryD1List();
      if (retry.res.ok && retry.json?.success !== false) {
        log(
          '[cf-provision] Authenticated using CLOUDFLARE_EMAIL + Global API Key headers.'
        );
        return true;
      }
      useGlobalApiKeyHeaders = false;
    }

    // 2. Query GET /client/v4/accounts to discover the exact Account ID authorized for this token
    try {
      const accountsRes = await fetchWithTimeout(
        'https://api.cloudflare.com/client/v4/accounts',
        {
          method: 'GET',
          headers: buildAuthHeaders(false),
        }
      );
      const accountsJson =
        await parseCloudflareJson<CloudflareAccountRecord[]>(accountsRes);
      if (
        accountsRes.ok &&
        accountsJson?.success !== false &&
        Array.isArray(accountsJson?.result) &&
        accountsJson.result.length > 0
      ) {
        const validAccounts = accountsJson.result.filter(
          (a) => typeof a?.id === 'string' && a.id.trim().length > 0
        );
        const matchedAccount =
          validAccounts.find(
            (a) => a.id!.trim().toLowerCase() === accountId.toLowerCase()
          ) ?? validAccounts[0];
        const discoveredId = matchedAccount?.id?.trim();
        if (
          discoveredId &&
          discoveredId.toLowerCase() !== accountId.toLowerCase()
        ) {
          log(
            `[cf-provision] Configured CLOUDFLARE_ACCOUNT_ID ("${accountId}") did not match token scope; auto-switched to authorized Account ID "${discoveredId}"`
          );
          accountId = discoveredId;
          return true;
        }
      }
    } catch {
      // Ignore discovery error and proceed to diagnostic probe
    }

    return false;
  }

  async function buildAuthDiagnosticHint(): Promise<string> {
    const maskedToken =
      apiToken.length >= 8
        ? `${apiToken.slice(0, 4)}...${apiToken.slice(-4)} (len=${apiToken.length})`
        : `(len=${apiToken.length})`;

    if (/^[0-9a-f]{37}$/i.test(apiToken) && !apiEmail) {
      return `Token ${maskedToken} looks like a 37-char hex Global API Key instead of a Custom API Token. Either create a Custom API Token (My Profile -> API Tokens -> Create Custom Token with Account D1:Edit, Workers R2 Storage:Edit, Cloudflare Pages:Edit) or also set CLOUDFLARE_EMAIL`;
    }

    try {
      const verifyUserRes = await fetchWithTimeout(
        'https://api.cloudflare.com/client/v4/user/tokens/verify',
        {
          method: 'GET',
          headers: buildAuthHeaders(false),
        }
      );
      const verifyUserJson =
        await parseCloudflareJson<CloudflareTokenVerifyRecord>(verifyUserRes);
      if (verifyUserRes.ok && verifyUserJson?.result?.status === 'active') {
        return `Token ${maskedToken} is valid & active, but lacks Account -> D1 -> Edit permission on Account ID "${accountId}" (or is restricted to a different account/IP in API Token settings)`;
      }
    } catch {
      // Ignore diagnostic probe errors
    }

    try {
      const verifyAcctRes = await fetchWithTimeout(
        `${getApiBase()}/tokens/verify`,
        {
          method: 'GET',
          headers: buildAuthHeaders(false),
        }
      );
      const verifyAcctJson =
        await parseCloudflareJson<CloudflareTokenVerifyRecord>(verifyAcctRes);
      if (verifyAcctRes.ok && verifyAcctJson?.result?.status === 'active') {
        return `Account token ${maskedToken} is valid & active on Account ID "${accountId}", but lacks Account -> D1 -> Edit permission`;
      }
    } catch {
      // Ignore diagnostic probe errors
    }

    return `Token ${maskedToken} was rejected by Cloudflare for Account ID "${accountId}". Verify CLOUDFLARE_API_TOKEN is a valid Custom API Token with Account D1:Edit, Workers R2 Storage:Edit, and Cloudflare Pages:Edit permissions`;
  }

  async function findExistingD1ByName(): Promise<
    CloudflareD1Record | undefined
  > {
    let { res: listD1Res, json: listD1Json } = await queryD1List();

    if (
      (!listD1Res.ok || listD1Json?.success === false) &&
      isCloudflareAuthError(listD1Res.status, listD1Json)
    ) {
      const recovered = await tryAutoRecoverAuthOrAccountId();
      if (recovered) {
        const retry = await queryD1List();
        listD1Res = retry.res;
        listD1Json = retry.json;
      }
    }

    if (!listD1Res.ok || listD1Json?.success === false) {
      const hint = isCloudflareAuthError(listD1Res.status, listD1Json)
        ? await buildAuthDiagnosticHint()
        : undefined;
      throw formatCloudflareError(
        `D1 list lookup for "${d1DatabaseName}"`,
        listD1Res.status,
        listD1Json,
        hint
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
    const createD1Res = await fetchWithTimeout(`${getApiBase()}/d1/database`, {
      method: 'POST',
      headers: buildAuthHeaders(true),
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
        `${getApiBase()}/d1/database/${encodeURIComponent(d1DatabaseId)}/query`,
        {
          method: 'POST',
          headers: buildAuthHeaders(true),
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
    `${getApiBase()}/r2/buckets/${encodeURIComponent(r2BucketName)}`,
    {
      method: 'GET',
      headers: buildAuthHeaders(false),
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
      `${getApiBase()}/r2/buckets`,
      {
        method: 'POST',
        headers: buildAuthHeaders(true),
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
    const rawVal = stripOuterQuotesAndComments(env[key] ?? '');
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
    const secretVal =
      secretKey === 'CLOUDFLARE_API_TOKEN'
        ? apiToken
        : stripOuterQuotesAndComments(env[secretKey] ?? '');
    if (secretVal) {
      pagesEnvVarsPayload[secretKey] = {
        type: 'secret_text',
        value: secretVal,
      };
    }
  }

  // Merge existing Cloudflare Pages deployment_configs (d1_databases, r2_buckets, kv_namespaces,
  // env_vars) via Get-Modify-Patch so unlisted user Dashboard variables/secrets/bindings are never wiped.
  // If any existing `secret_text` key is masked (`value: ''`) and absent from `env` (for example,
  // when invoking `cf:provision` locally without production secrets), skip `env_vars` in the PATCH
  // payload for that environment so bindings (`DB`, `APP_R2`) attach without deleting Dashboard secrets.
  function mergePagesDeploymentConfig(
    existingConfig: Record<string, unknown> | undefined
  ): { config: Record<string, unknown>; skippedMaskedSecrets: string[] } {
    const existingD1 =
      existingConfig &&
      typeof existingConfig.d1_databases === 'object' &&
      existingConfig.d1_databases !== null &&
      !Array.isArray(existingConfig.d1_databases)
        ? (existingConfig.d1_databases as Record<string, unknown>)
        : {};
    const existingR2 =
      existingConfig &&
      typeof existingConfig.r2_buckets === 'object' &&
      existingConfig.r2_buckets !== null &&
      !Array.isArray(existingConfig.r2_buckets)
        ? (existingConfig.r2_buckets as Record<string, unknown>)
        : {};
    const existingKv =
      existingConfig &&
      typeof existingConfig.kv_namespaces === 'object' &&
      existingConfig.kv_namespaces !== null &&
      !Array.isArray(existingConfig.kv_namespaces)
        ? (existingConfig.kv_namespaces as Record<string, unknown>)
        : undefined;
    const existingEnvVars =
      existingConfig &&
      typeof existingConfig.env_vars === 'object' &&
      existingConfig.env_vars !== null &&
      !Array.isArray(existingConfig.env_vars)
        ? (existingConfig.env_vars as Record<string, unknown>)
        : {};

    const mergedEnvVars: Record<
      string,
      { type: 'plain_text' | 'secret_text'; value: string }
    > = {};
    const skippedMaskedSecrets: string[] = [];

    for (const [key, rawEntry] of Object.entries(existingEnvVars)) {
      if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) {
        continue;
      }
      const entry = rawEntry as { type?: unknown; value?: unknown };
      if (entry.type === 'plain_text' && typeof entry.value === 'string') {
        mergedEnvVars[key] = { type: 'plain_text', value: entry.value };
      } else if (entry.type === 'secret_text') {
        const liveSecretValue = stripOuterQuotesAndComments(env[key] ?? '');
        if (liveSecretValue) {
          mergedEnvVars[key] = { type: 'secret_text', value: liveSecretValue };
        } else if (!Object.prototype.hasOwnProperty.call(pagesEnvVarsPayload, key)) {
          skippedMaskedSecrets.push(key);
        }
      }
    }

    for (const [key, payload] of Object.entries(pagesEnvVarsPayload)) {
      mergedEnvVars[key] = payload;
    }

    const mergedConfig: Record<string, unknown> = {
      d1_databases: {
        ...existingD1,
        DB: { id: d1DatabaseId },
      },
      r2_buckets: {
        ...existingR2,
        APP_R2: { name: r2BucketName },
      },
    };

    if (skippedMaskedSecrets.length === 0) {
      mergedConfig.env_vars = mergedEnvVars;
    }

    if (existingKv && Object.keys(existingKv).length > 0) {
      mergedConfig.kv_namespaces = { ...existingKv };
    }

    return { config: mergedConfig, skippedMaskedSecrets };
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
      production_branch?: string;
      deployment_configs?: {
        production?: Record<string, unknown>;
        preview?: Record<string, unknown>;
      };
    }>(getPagesRes);

    if (getPagesRes.ok && getPagesJson?.success !== false) {
      const existingConfigs = getPagesJson?.result?.deployment_configs;
      const targetEnvs = resolvePagesTargetEnvironments(
        env,
        getPagesJson?.result?.production_branch
      );
      const deploymentConfigsPayload: Record<string, Record<string, unknown>> = {};
      for (const targetEnv of targetEnvs) {
        const merged = mergePagesDeploymentConfig(existingConfigs?.[targetEnv]);
        if (merged.skippedMaskedSecrets.length > 0) {
          log(
            `[cf-provision] Notice: Preserved existing Dashboard env_vars on "${targetEnv}" because masked secret_text key(s) [${merged.skippedMaskedSecrets.join(', ')}] were absent from current build env.`
          );
        }
        deploymentConfigsPayload[targetEnv] = merged.config;
      }

      const patchPagesRes = await fetchWithTimeout(
        `${getApiBase()}/pages/projects/${encodeURIComponent(pagesProjectName)}`,
        {
          method: 'PATCH',
          headers: buildAuthHeaders(true),
          body: JSON.stringify({
            deployment_configs: deploymentConfigsPayload,
          }),
        }
      );
      const patchPagesJson = await parseCloudflareJson(patchPagesRes);
      if (patchPagesRes.ok && patchPagesJson?.success !== false) {
        pagesProjectPatched = true;
        log(
          `[cf-provision] Synced D1 (DB), R2 (APP_R2), and merged secrets/vars for [${targetEnvs.join(', ')}] on Pages project "${pagesProjectName}"`
        );
      } else {
        const patchErr = formatCloudflareError(
          `Pages project sync for "${pagesProjectName}"`,
          patchPagesRes.status,
          patchPagesJson
        ).message.replace(/^\[cf-provision\]\s*/, '');
        log(
          `[cf-provision] Warning: ${patchErr}. Verify token has "Cloudflare Pages: Edit" permission so DB/APP_R2 bindings attach automatically.`
        );
      }
    } else {
      const lookupErr = formatCloudflareError(
        `Pages project lookup for "${pagesProjectName}"`,
        getPagesRes.status,
        getPagesJson
      ).message.replace(/^\[cf-provision\]\s*/, '');
      log(
        `[cf-provision] Warning: ${lookupErr}. Verify CF_PAGES_PROJECT_NAME and token permission "Cloudflare Pages: Edit" so DB/APP_R2 bindings attach automatically.`
      );
    }
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : String(err);
    log(
      `[cf-provision] Warning: Pages project binding sync skipped for "${pagesProjectName}" (${detail}).`
    );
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
    accountId,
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
