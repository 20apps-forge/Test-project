import {
  ApiEngine,
  CreateApiEngineOptions,
  createApiEngine,
} from '../../src/core/apiEngine';
import { createKvStateStore, isKvNamespaceLike } from './kvStateStore';

export interface CloudflarePagesEnv {
  APP_STATE_KV?: KVNamespace;
  [key: string]: unknown;
}

export function createPagesApiHandler(
  options: CreateApiEngineOptions = {}
): PagesFunction<CloudflarePagesEnv> {
  const memoryEngine = createApiEngine({
    runtimeLabel: 'cloudflare-pages-functions',
    storageLabel: options.persistence ? 'custom' : 'memory',
    ...options,
  });
  const kvEnginesByBinding = new WeakMap<object, ApiEngine>();

  return async (context) => {
    const kvBinding = !options.persistence ? context.env?.APP_STATE_KV : undefined;
    if (isKvNamespaceLike(kvBinding)) {
      let kvEngine = kvEnginesByBinding.get(kvBinding);
      if (!kvEngine) {
        kvEngine = createApiEngine({
          runtimeLabel: 'cloudflare-pages-functions',
          storageLabel: 'cloudflare-kv',
          ...options,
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
