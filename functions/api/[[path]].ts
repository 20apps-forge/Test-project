import {
  CreateApiEngineOptions,
  createApiEngine,
} from '../../src/core/apiEngine';

export interface CloudflarePagesEnv {
  [key: string]: unknown;
}

export function createPagesApiHandler(
  options: CreateApiEngineOptions = {}
): PagesFunction<CloudflarePagesEnv> {
  const engine = createApiEngine({
    runtimeLabel: 'cloudflare-pages-functions',
    ...options,
  });

  return async (context) => {
    return engine.handleRequest(context.request as unknown as Request);
  };
}

/**
 * Single catch-all Cloudflare Pages Function for every `/api/*` endpoint.
 * Scoped strictly via `public/_routes.json` so static assets bypass Workers.
 */
export const onRequest: PagesFunction<CloudflarePagesEnv> =
  createPagesApiHandler();
