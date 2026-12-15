import {
  ApiEngine,
  ApiStatePersistence,
  CreateApiEngineOptions,
  createApiEngine,
  resolveCorsHeaders,
  resolveEffectiveCorsOrigin,
} from '../../src/core/apiEngine';
import {
  createD1Persistence,
  createNeonPersistence,
  isD1DatabaseLike,
  isValidPostgresConnectionUrl,
} from './edgeDbAdapter';
import { createKvStateStore, isKvNamespaceLike } from './kvStateStore';
import {
  createD1WithR2BackupPersistence,
  createR2StateStore,
  isR2BucketLike,
  R2BucketLike,
} from './r2StateStore';

export interface CloudflarePagesEnv {
  DB?: D1Database;
  APP_R2?: R2BucketLike;
  DATABASE_URL?: string;
  APP_STATE_KV?: KVNamespace;
  API_AUTH_TOKEN?: string;
  REQUIRE_AUTH_FOR_READS?: string;
  REQUIRE_ADMIN_AUTH?: string;
  ALLOW_UNAUTHENTICATED_ADMIN?: string;
  FORCE_SYNC_ON_READ?: string;
  CORS_ALLOWED_ORIGIN?: string;
  RATE_LIMIT_MAX_MUTATING_PER_MIN?: string;
  NODE_ENV?: string;
  [key: string]: unknown;
}

export interface CreatePagesApiHandlerOptions extends CreateApiEngineOptions {
  createNeonPersistenceOverride?: (databaseUrl: string) => ApiStatePersistence;
}

export function sanitizeEnvString(raw: unknown): string | undefined {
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

export function createPagesApiHandler(
  options: CreatePagesApiHandlerOptions = {}
): PagesFunction<CloudflarePagesEnv> {
  const { createNeonPersistenceOverride, ...engineOptions } = options;
  const defaultMemoryEngine = createApiEngine({
    runtimeLabel: 'cloudflare-pages-functions',
    storageLabel: engineOptions.persistence ? 'custom' : 'memory',
    trustProxyHeaders: true,
    ...engineOptions,
    requireAdminAuth: engineOptions.requireAdminAuth ?? true,
  });
  const memoryEnginesBySecurityKey = new Map<string, ApiEngine>();
  const customPersistenceEnginesByBinding = new WeakMap<
    object,
    Map<string, ApiEngine>
  >();
  const d1EnginesByBinding = new WeakMap<object, Map<string, ApiEngine>>();
  const d1R2EnginesByBinding = new WeakMap<
    object,
    WeakMap<object, Map<string, ApiEngine>>
  >();
  const neonEnginesByUrl = new Map<string, ApiEngine>();
  const r2EnginesByBinding = new WeakMap<object, Map<string, ApiEngine>>();
  const kvEnginesByBinding = new WeakMap<object, Map<string, ApiEngine>>();

  function buildSecurityCacheKey(opts: CreateApiEngineOptions): string {
    return `${opts.apiAuthToken ?? ''}|${opts.requireAuthForReads ?? ''}|${opts.requireAdminAuth ?? ''}|${opts.forceSyncOnRead ?? ''}|${opts.corsOrigin ?? ''}|${opts.rateLimitMaxMutatingPerMinute ?? ''}|${opts.trustProxyHeaders ?? ''}`;
  }

  function getOrCreateBindingEngine(
    bindingCache: WeakMap<object, Map<string, ApiEngine>>,
    binding: object,
    secKey: string,
    createEngine: () => ApiEngine
  ): ApiEngine {
    let bySecurity = bindingCache.get(binding);
    if (!bySecurity) {
      bySecurity = new Map<string, ApiEngine>();
      bindingCache.set(binding, bySecurity);
    }
    let engine = bySecurity.get(secKey);
    if (!engine) {
      engine = createEngine();
      if (bySecurity.size >= 8) {
        const oldestKey = bySecurity.keys().next().value;
        if (typeof oldestKey === 'string') {
          bySecurity.delete(oldestKey);
        }
      }
      bySecurity.set(secKey, engine);
    }
    return engine;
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
    return getOrCreateBindingEngine(
      bySecondary,
      secondaryBinding,
      secKey,
      createEngine
    );
  }

  function parseOptionalBool(raw: unknown): boolean | undefined {
    const cleaned = sanitizeEnvString(raw);
    if (!cleaned) return undefined;
    const normalized = cleaned.toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
      return true;
    }
    if (normalized === 'false' || normalized === '0' || normalized === 'no') {
      return false;
    }
    return undefined;
  }

  function resolveEnvEngineOptions(
    env: CloudflarePagesEnv | undefined
  ): CreateApiEngineOptions {
    const sanitizedLimit = sanitizeEnvString(
      env?.RATE_LIMIT_MAX_MUTATING_PER_MIN
    );
    const rawLimit = sanitizedLimit ? Number(sanitizedLimit) : Number.NaN;
    const parsedRequireAuthForReads = parseOptionalBool(
      env?.REQUIRE_AUTH_FOR_READS
    );
    const parsedRequireAdminAuth = parseOptionalBool(env?.REQUIRE_ADMIN_AUTH);
    const parsedAllowUnauthAdmin = parseOptionalBool(
      env?.ALLOW_UNAUTHENTICATED_ADMIN
    );
    const parsedForceSyncOnRead = parseOptionalBool(env?.FORCE_SYNC_ON_READ);
    const sanitizedDatabaseUrl = sanitizeEnvString(env?.DATABASE_URL);
    const hasPersistentBinding = Boolean(
      env?.DB ||
        env?.APP_R2 ||
        Boolean(sanitizedDatabaseUrl) ||
        env?.APP_STATE_KV
    );
    const resolvedRequireAdminAuth =
      engineOptions.requireAdminAuth ??
      (parsedAllowUnauthAdmin === false
        ? true
        : parsedRequireAdminAuth ?? parsedAllowUnauthAdmin !== true);
    return {
      ...engineOptions,
      trustProxyHeaders: engineOptions.trustProxyHeaders ?? true,
      apiAuthToken:
        engineOptions.apiAuthToken ?? sanitizeEnvString(env?.API_AUTH_TOKEN),
      requireAuthForReads:
        engineOptions.requireAuthForReads ?? parsedRequireAuthForReads,
      requireAdminAuth: resolvedRequireAdminAuth,
      forceSyncOnRead:
        engineOptions.forceSyncOnRead ??
        parsedForceSyncOnRead ??
        (hasPersistentBinding ? true : undefined),
      corsOrigin:
        engineOptions.corsOrigin ??
        sanitizeEnvString(env?.CORS_ALLOWED_ORIGIN),
      rateLimitMaxMutatingPerMinute:
        engineOptions.rateLimitMaxMutatingPerMinute ??
        (Number.isFinite(rawLimit) && rawLimit > 0
          ? Math.trunc(rawLimit)
          : undefined),
    };
  }

  return async (context) => {
    const resolvedOptions = resolveEnvEngineOptions(context.env);
    const secKey = buildSecurityCacheKey(resolvedOptions);
    const hasCustomEnvSecurity = Boolean(
      resolvedOptions.apiAuthToken ||
        resolvedOptions.requireAuthForReads !== undefined ||
        resolvedOptions.requireAdminAuth === false ||
        resolvedOptions.forceSyncOnRead !== undefined ||
        resolvedOptions.corsOrigin ||
        resolvedOptions.rateLimitMaxMutatingPerMinute
    );

    if (engineOptions.persistence) {
      const customEngine = getOrCreateBindingEngine(
        customPersistenceEnginesByBinding,
        engineOptions.persistence,
        secKey,
        () =>
          createApiEngine({
            runtimeLabel: 'cloudflare-pages-functions',
            storageLabel: 'custom',
            ...resolvedOptions,
            persistence: engineOptions.persistence,
          })
      );
      return customEngine.handleRequest(context.request);
    }

    const d1Binding = context.env?.DB;
    const r2Binding = context.env?.APP_R2;
    if (isD1DatabaseLike(d1Binding)) {
      if (isR2BucketLike(r2Binding)) {
        const d1R2Engine = getOrCreateDualBindingEngine(
          d1Binding,
          r2Binding,
          secKey,
          () =>
            createApiEngine({
              runtimeLabel: 'cloudflare-pages-functions',
              storageLabel: 'cloudflare-d1+r2',
              ...resolvedOptions,
              persistence: createD1WithR2BackupPersistence(
                createD1Persistence(d1Binding),
                r2Binding
              ),
            })
        );
        return d1R2Engine.handleRequest(context.request);
      }
      const d1Engine = getOrCreateBindingEngine(
        d1EnginesByBinding,
        d1Binding,
        secKey,
        () =>
          createApiEngine({
            runtimeLabel: 'cloudflare-pages-functions',
            storageLabel: 'cloudflare-d1',
            ...resolvedOptions,
            persistence: createD1Persistence(d1Binding),
          })
      );
      return d1Engine.handleRequest(context.request);
    }

    const rawDatabaseUrl = sanitizeEnvString(context.env?.DATABASE_URL);
    if (isValidPostgresConnectionUrl(rawDatabaseUrl)) {
      const normalizedUrl = rawDatabaseUrl;
      const cacheKey = `${normalizedUrl}|${secKey}`;
      let neonEngine = neonEnginesByUrl.get(cacheKey);
      if (!neonEngine) {
        try {
          // createNeonPersistence uses stateless HTTP fetch (neon()) with zero cross-request WebSockets
          const neonFactory =
            createNeonPersistenceOverride ?? createNeonPersistence;
          neonEngine = createApiEngine({
            runtimeLabel: 'cloudflare-pages-functions',
            storageLabel: 'postgresql',
            ...resolvedOptions,
            persistence: neonFactory(normalizedUrl),
          });
          if (neonEnginesByUrl.size >= 8) {
            const oldestKey = neonEnginesByUrl.keys().next().value;
            if (typeof oldestKey === 'string') {
              neonEnginesByUrl.delete(oldestKey);
            }
          }
          neonEnginesByUrl.set(cacheKey, neonEngine);
        } catch {
          const safeCorsHeaders = resolveCorsHeaders(
            resolveEffectiveCorsOrigin(
              resolvedOptions.corsOrigin,
              resolvedOptions.apiAuthToken
            ),
            context.request.headers.get('origin')
          );
          return new Response(
            JSON.stringify({
              error: 'Failed to initialize PostgreSQL/Neon persistence backend',
              code: 'STORAGE_INIT_FAILED',
            }),
            {
              status: 503,
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'no-store',
                ...safeCorsHeaders,
              },
            }
          );
        }
      }
      return neonEngine.handleRequest(context.request);
    }

    if (isR2BucketLike(r2Binding)) {
      const r2Engine = getOrCreateBindingEngine(
        r2EnginesByBinding,
        r2Binding,
        secKey,
        () =>
          createApiEngine({
            runtimeLabel: 'cloudflare-pages-functions',
            storageLabel: 'cloudflare-r2',
            ...resolvedOptions,
            persistence: createR2StateStore(r2Binding),
          })
      );
      return r2Engine.handleRequest(context.request);
    }

    const kvBinding = context.env?.APP_STATE_KV;
    if (isKvNamespaceLike(kvBinding)) {
      const kvEngine = getOrCreateBindingEngine(
        kvEnginesByBinding,
        kvBinding,
        secKey,
        () =>
          createApiEngine({
            runtimeLabel: 'cloudflare-pages-functions',
            storageLabel: 'cloudflare-kv',
            ...resolvedOptions,
            persistence: createKvStateStore(kvBinding),
          })
      );
      return kvEngine.handleRequest(context.request);
    }

    if (hasCustomEnvSecurity) {
      let secEngine = memoryEnginesBySecurityKey.get(secKey);
      if (!secEngine) {
        secEngine = createApiEngine({
          runtimeLabel: 'cloudflare-pages-functions',
          storageLabel: 'memory',
          ...resolvedOptions,
        });
        if (memoryEnginesBySecurityKey.size >= 8) {
          const oldestKey = memoryEnginesBySecurityKey.keys().next().value;
          if (typeof oldestKey === 'string') {
            memoryEnginesBySecurityKey.delete(oldestKey);
          }
        }
        memoryEnginesBySecurityKey.set(secKey, secEngine);
      }
      return secEngine.handleRequest(context.request);
    }

    return defaultMemoryEngine.handleRequest(context.request);
  };
}

/**
 * Single catch-all Cloudflare Pages Function for every `/api/*` endpoint.
 * Scoped strictly via `public/_routes.json` so static assets bypass Workers.
 */
export const onRequest: PagesFunction<CloudflarePagesEnv> =
  createPagesApiHandler();
