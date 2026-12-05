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

export interface CloudflarePagesEnv {
  DB?: D1Database;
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

export function createPagesApiHandler(
  options: CreatePagesApiHandlerOptions = {}
): PagesFunction<CloudflarePagesEnv> {
  const { createNeonPersistenceOverride, ...engineOptions } = options;
  const defaultMemoryEngine = createApiEngine({
    runtimeLabel: 'cloudflare-pages-functions',
    storageLabel: engineOptions.persistence ? 'custom' : 'memory',
    trustProxyHeaders: true,
    ...engineOptions,
  });
  const memoryEnginesBySecurityKey = new Map<string, ApiEngine>();
  const customPersistenceEnginesByBinding = new WeakMap<
    object,
    Map<string, ApiEngine>
  >();
  const d1EnginesByBinding = new WeakMap<object, Map<string, ApiEngine>>();
  const neonEnginesByUrl = new Map<string, ApiEngine>();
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

  function parseOptionalBool(raw: unknown): boolean | undefined {
    if (typeof raw !== 'string') return undefined;
    const normalized = raw.trim().toLowerCase();
    if (!normalized) return undefined;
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
    const rawLimit = Number(env?.RATE_LIMIT_MAX_MUTATING_PER_MIN ?? '');
    const parsedRequireAuthForReads = parseOptionalBool(
      env?.REQUIRE_AUTH_FOR_READS
    );
    const parsedRequireAdminAuth = parseOptionalBool(env?.REQUIRE_ADMIN_AUTH);
    const parsedAllowUnauthAdmin = parseOptionalBool(
      env?.ALLOW_UNAUTHENTICATED_ADMIN
    );
    const isProductionEnv =
      typeof env?.NODE_ENV === 'string' &&
      env.NODE_ENV.trim().toLowerCase() === 'production';
    const parsedForceSyncOnRead = parseOptionalBool(env?.FORCE_SYNC_ON_READ);
    const hasPersistentBinding = Boolean(
      env?.DB ||
        (typeof env?.DATABASE_URL === 'string' &&
          env.DATABASE_URL.trim().length > 0) ||
        env?.APP_STATE_KV
    );
    const shouldFailClosedAdmin = isProductionEnv || hasPersistentBinding;
    return {
      ...engineOptions,
      trustProxyHeaders: engineOptions.trustProxyHeaders ?? true,
      apiAuthToken:
        engineOptions.apiAuthToken ??
        (typeof env?.API_AUTH_TOKEN === 'string'
          ? env.API_AUTH_TOKEN.trim()
          : undefined),
      requireAuthForReads:
        engineOptions.requireAuthForReads ?? parsedRequireAuthForReads,
      requireAdminAuth:
        engineOptions.requireAdminAuth ??
        parsedRequireAdminAuth ??
        (parsedAllowUnauthAdmin === false
          ? true
          : shouldFailClosedAdmin && parsedAllowUnauthAdmin !== true
            ? true
            : undefined),
      forceSyncOnRead:
        engineOptions.forceSyncOnRead ??
        parsedForceSyncOnRead ??
        (hasPersistentBinding ? true : undefined),
      corsOrigin:
        engineOptions.corsOrigin ??
        (typeof env?.CORS_ALLOWED_ORIGIN === 'string'
          ? env.CORS_ALLOWED_ORIGIN.trim()
          : undefined),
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
        resolvedOptions.requireAdminAuth !== undefined ||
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
    if (isD1DatabaseLike(d1Binding)) {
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

    const rawDatabaseUrl = context.env?.DATABASE_URL;
    if (isValidPostgresConnectionUrl(rawDatabaseUrl)) {
      const normalizedUrl = rawDatabaseUrl.trim();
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
