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
  [key: string]: unknown;
}

export interface CreatePagesApiHandlerOptions extends CreateApiEngineOptions {
  createNeonPersistenceOverride?: (databaseUrl: string) => ApiStatePersistence;
}

export function createPagesApiHandler(
  options: CreatePagesApiHandlerOptions = {}
): PagesFunction<CloudflarePagesEnv> {
  const { createNeonPersistenceOverride, ...engineOptions } = options;
  const memoryEngine = createApiEngine({
    runtimeLabel: 'cloudflare-pages-functions',
    storageLabel: engineOptions.persistence ? 'custom' : 'memory',
    ...engineOptions,
  });
  const d1EnginesByBinding = new WeakMap<object, ApiEngine>();
  const neonEnginesByUrl = new Map<string, ApiEngine>();
  const kvEnginesByBinding = new WeakMap<object, ApiEngine>();

  return async (context) => {
    if (engineOptions.persistence) {
      return memoryEngine.handleRequest(context.request);
    }

    const d1Binding = context.env?.DB;
    if (isD1DatabaseLike(d1Binding)) {
      let d1Engine = d1EnginesByBinding.get(d1Binding);
      if (!d1Engine) {
        d1Engine = createApiEngine({
          runtimeLabel: 'cloudflare-pages-functions',
          storageLabel: 'cloudflare-d1',
          ...engineOptions,
          persistence: createD1Persistence(d1Binding),
        });
        d1EnginesByBinding.set(d1Binding, d1Engine);
      }
      return d1Engine.handleRequest(context.request);
    }

    const rawDatabaseUrl = context.env?.DATABASE_URL;
    if (isValidPostgresConnectionUrl(rawDatabaseUrl)) {
      const normalizedUrl = rawDatabaseUrl.trim();
      let neonEngine = neonEnginesByUrl.get(normalizedUrl);
      if (!neonEngine) {
        try {
          const neonFactory =
            createNeonPersistenceOverride ?? createNeonPersistence;
          neonEngine = createApiEngine({
            runtimeLabel: 'cloudflare-pages-functions',
            storageLabel: 'postgresql',
            ...engineOptions,
            persistence: neonFactory(normalizedUrl),
          });
          if (neonEnginesByUrl.size >= 8) {
            const oldestKey = neonEnginesByUrl.keys().next().value;
            if (typeof oldestKey === 'string') {
              neonEnginesByUrl.delete(oldestKey);
            }
          }
          neonEnginesByUrl.set(normalizedUrl, neonEngine);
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
          ...engineOptions,
          persistence: createKvStateStore(kvBinding),
        });
        kvEnginesByBinding.set(kvBinding, kvEngine);
      }
      return kvEngine.handleRequest(context.request);
    }

    return memoryEngine.handleRequest(context.request);
  };
}

/**
 * Single catch-all Cloudflare Pages Function for every `/api/*` endpoint.
 * Scoped strictly via `public/_routes.json` so static assets bypass Workers.
 */
export const onRequest: PagesFunction<CloudflarePagesEnv> =
  createPagesApiHandler();
