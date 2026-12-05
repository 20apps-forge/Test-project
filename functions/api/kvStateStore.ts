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

export class KvRevisionConflictError extends Error {
  readonly code = 'KV_REVISION_CONFLICT';
  constructor(expectedRev: number, currentRev: number) {
    super(
      `KV state revision conflict (expected ${expectedRev}, found ${currentRev})`
    );
    this.name = 'KvRevisionConflictError';
  }
}

interface KvStoredEnvelope extends Partial<ApiEngineStateSnapshot> {
  _kvRev?: number;
  _kvUpdatedAt?: string;
}

function parseKvEnvelope(raw: unknown): KvStoredEnvelope | null {
  if (typeof raw === 'string') {
    try {
      const parsed: unknown = JSON.parse(raw);
      return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
        ? (parsed as KvStoredEnvelope)
        : null;
    } catch {
      return null;
    }
  }
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
    return raw as KvStoredEnvelope;
  }
  return null;
}

function readRev(envelope: KvStoredEnvelope | null): number {
  const rev = envelope?._kvRev;
  return typeof rev === 'number' && Number.isInteger(rev) && rev >= 0 ? rev : 0;
}

/**
 * Optional Cloudflare Workers KV state adapter so mutations (`/api/config`,
 * messages, tasks, profiles) persist across edge isolates when `APP_STATE_KV`
 * is bound in `wrangler.toml` / Cloudflare Pages dashboard.
 * Attaches monotonic `_kvRev` revision metadata and blocks stale concurrent overwrites.
 */
export function createKvStateStore(
  kv: KvNamespaceLike,
  key: string = CLOUDFLARE_KV_STATE_KEY
): ApiStatePersistence {
  let expectedRev = 0;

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
      const raw = await kv.get(key, 'json');
      const envelope = parseKvEnvelope(raw);
      if (!envelope) {
        expectedRev = 0;
        return null;
      }
      expectedRev = readRev(envelope);
      const { _kvRev: _ignoredRev, _kvUpdatedAt: _ignoredUpdated, ...cleanSnapshot } =
        envelope;
      return cleanSnapshot;
    },

    async save(snapshot: ApiEngineStateSnapshot): Promise<void> {
      const currentEnvelope = parseKvEnvelope(await kv.get(key, 'json'));
      const remoteRev = readRev(currentEnvelope);
      if (remoteRev > expectedRev) {
        throw new KvRevisionConflictError(expectedRev, remoteRev);
      }
      const nextRev = Math.max(expectedRev, remoteRev) + 1;
      const nextEnvelope: KvStoredEnvelope = {
        ...snapshot,
        _kvRev: nextRev,
        _kvUpdatedAt: new Date().toISOString(),
      };
      await kv.put(key, JSON.stringify(nextEnvelope));
      expectedRev = nextRev;
    },
  };
}

