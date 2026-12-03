import type {
  ApiEngineStateSnapshot,
  ApiStatePersistence,
} from '../../src/core/apiEngine';

export const CLOUDFLARE_KV_STATE_KEY = 'messenger-clone:api-state:v1' as const;

export interface KvNamespaceLike {
  get: (key: string, type?: 'text' | 'json') => Promise<unknown>;
  put: (key: string, value: string) => Promise<void>;
}

export function isKvNamespaceLike(value: unknown): value is KvNamespaceLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as KvNamespaceLike).get === 'function' &&
    typeof (value as KvNamespaceLike).put === 'function'
  );
}

/**
 * Optional Cloudflare Workers KV state adapter so mutations (`/api/config`,
 * messages, tasks, profiles) persist across edge isolates when `APP_STATE_KV`
 * is bound in `wrangler.toml` / Cloudflare Pages dashboard.
 */
export function createKvStateStore(
  kv: KvNamespaceLike,
  key: string = CLOUDFLARE_KV_STATE_KEY
): ApiStatePersistence {
  return {
    async ping(): Promise<boolean> {
      try {
        await kv.get(key, 'text');
        return true;
      } catch {
        return false;
      }
    },

    async load(): Promise<Partial<ApiEngineStateSnapshot> | null> {
      try {
        const raw = await kv.get(key, 'json');
        if (typeof raw === 'string') {
          const parsed: unknown = JSON.parse(raw);
          return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
            ? (parsed as Partial<ApiEngineStateSnapshot>)
            : null;
        }
        if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
          return raw as Partial<ApiEngineStateSnapshot>;
        }
        return null;
      } catch {
        return null;
      }
    },

    async save(snapshot: ApiEngineStateSnapshot): Promise<void> {
      await kv.put(key, JSON.stringify(snapshot));
    },
  };
}
