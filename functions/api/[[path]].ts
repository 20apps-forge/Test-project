import {
  ApiEngine,
  ApiStatePersistence,
  CreateApiEngineOptions,
  createApiEngine,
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
  FORCE_SYNC_ON_READ?: string;
  CORS_ALLOWED_ORIGIN?: string;
  RATE_LIMIT_MAX_MUTATING_PER_MIN?: string;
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
    ...engineOptions,
  });
  const memoryEnginesBySecurityKey = new Map<string, ApiEngine>();
  const d1EnginesByBinding = new WeakMap<object, ApiEngine>();
  const neonEnginesByUrl = new Map<string, ApiEngine>();
  const kvEnginesByBinding = new WeakMap<object, ApiEngine>();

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
    const parsedForceSyncOnRead = parseOptionalBool(env?.FORCE_SYNC_ON_READ);
    const hasPersistentBinding = Boolean(
      env?.DB || env?.DATABASE_URL || env?.APP_STATE_KV
    );
    return {
      ...engineOptions,
      apiAuthToken:
        engineOptions.apiAuthToken ??
        (typeof env?.API_AUTH_TOKEN === 'string'
          ? env.API_AUTH_TOKEN.trim()
          : undefined),
      requireAuthForReads:
        engineOptions.requireAuthForReads ?? parsedRequireAuthForReads,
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
    const hasCustomEnvSecurity = Boolean(
      resolvedOptions.apiAuthToken ||
        resolvedOptions.requireAuthForReads !== undefined ||
        resolvedOptions.forceSyncOnRead !== undefined ||
        resolvedOptions.corsOrigin ||
        resolvedOptions.rateLimitMaxMutatingPerMinute
    );

    if (engineOptions.persistence) {
      return defaultMemoryEngine.handleRequest(context.request);
    }

    const d1Binding = context.env?.DB;
    if (isD1DatabaseLike(d1Binding)) {
      let d1Engine = d1EnginesByBinding.get(d1Binding);
      if (!d1Engine) {
        d1Engine = createApiEngine({
          runtimeLabel: 'cloudflare-pages-functions',
          storageLabel: 'cloudflare-d1',
          ...resolvedOptions,
          persistence: createD1Persistence(d1Binding),
        });
        d1EnginesByBinding.set(d1Binding, d1Engine);
      }
      return d1Engine.handleRequest(context.request);
    }

    const rawDatabaseUrl = context.env?.DATABASE_URL;
    if (isValidPostgresConnectionUrl(rawDatabaseUrl)) {
      const normalizedUrl = rawDatabaseUrl.trim();
      const cacheKey = `${normalizedUrl}|${resolvedOptions.apiAuthToken ?? ''}|${resolvedOptions.requireAuthForReads ?? ''}|${resolvedOptions.forceSyncOnRead ?? ''}|${resolvedOptions.corsOrigin ?? ''}|${resolvedOptions.rateLimitMaxMutatingPerMinute ?? ''}`;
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
          neonEngine = undefined;
        }
      }
      if (neonEngine) {
        return neonEngine.handleRequest(context.request);
      }
    }

    const kvBinding = context.env?.APP_STATE_KV;
    if (isKvNamespaceLike(kvBinding)) {
      let kvEngine = kvEnginesByBinding.get(kvBinding);
      if (!kvEngine) {
        kvEngine = createApiEngine({
          runtimeLabel: 'cloudflare-pages-functions',
          storageLabel: 'cloudflare-kv',
          ...resolvedOptions,
          persistence: createKvStateStore(kvBinding),
        });
        kvEnginesByBinding.set(kvBinding, kvEngine);
      }
      return kvEngine.handleRequest(context.request);
    }

    if (hasCustomEnvSecurity) {
      const secKey = `${resolvedOptions.apiAuthToken ?? ''}|${resolvedOptions.requireAuthForReads ?? ''}|${resolvedOptions.forceSyncOnRead ?? ''}|${resolvedOptions.corsOrigin ?? ''}|${resolvedOptions.rateLimitMaxMutatingPerMinute ?? ''}`;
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
