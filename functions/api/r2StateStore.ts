import type {
  ApiEngineStateSnapshot,
  ApiStatePersistence,
} from '../../src/core/apiEngine';

export const CLOUDFLARE_R2_STATE_KEY =
  'messenger-clone:api-state:v1.json' as const;

export interface R2ObjectBodyLike {
  text: () => Promise<string>;
  json?: <T = unknown>() => Promise<T>;
}

export interface R2BucketLike {
  get: (key: string) => Promise<R2ObjectBodyLike | null>;
  put: (
    key: string,
    value: string,
    options?: { httpMetadata?: { contentType?: string } }
  ) => Promise<unknown>;
}

export function isR2BucketLike(value: unknown): value is R2BucketLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as R2BucketLike).get === 'function' &&
    typeof (value as R2BucketLike).put === 'function'
  );
}

export class R2RevisionConflictError extends Error {
  readonly code = 'KV_REVISION_CONFLICT';
  constructor(expectedRev: number, currentRev: number) {
    super(
      `R2 state revision conflict (expected ${expectedRev}, found ${currentRev})`
    );
    this.name = 'R2RevisionConflictError';
  }
}

interface R2StoredEnvelope extends Partial<ApiEngineStateSnapshot> {
  _r2Rev?: number;
  _r2UpdatedAt?: string;
}

function parseR2Envelope(raw: unknown): R2StoredEnvelope | null {
  if (typeof raw === 'string') {
    try {
      const parsed: unknown = JSON.parse(raw);
      return typeof parsed === 'object' &&
        parsed !== null &&
        !Array.isArray(parsed)
        ? (parsed as R2StoredEnvelope)
        : null;
    } catch {
      return null;
    }
  }
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
    return raw as R2StoredEnvelope;
  }
  return null;
}

async function readR2ObjectEnvelope(
  r2: R2BucketLike,
  key: string
): Promise<R2StoredEnvelope | null> {
  const obj = await r2.get(key);
  if (!obj) {
    return null;
  }
  if (typeof obj.text === 'function') {
    const rawText = await obj.text();
    return parseR2Envelope(rawText);
  }
  if (typeof obj.json === 'function') {
    const rawJson = await obj.json();
    return parseR2Envelope(rawJson);
  }
  return null;
}

function readRev(envelope: R2StoredEnvelope | null): number {
  const rev = envelope?._r2Rev;
  return typeof rev === 'number' && Number.isInteger(rev) && rev >= 0 ? rev : 0;
}

/**
 * Edge-native Cloudflare R2 state adapter (`APP_R2`) with monotonic `_r2Rev`
 * revision tracking so concurrent edge isolates detect stale overwrites.
 */
export function createR2StateStore(
  r2: R2BucketLike,
  key: string = CLOUDFLARE_R2_STATE_KEY
): ApiStatePersistence {
  let expectedRev = 0;

  return {
    async ping(): Promise<boolean> {
      try {
        await r2.get(key);
        return true;
      } catch {
        return false;
      }
    },

    async load(): Promise<Partial<ApiEngineStateSnapshot> | null> {
      const envelope = await readR2ObjectEnvelope(r2, key);
      if (!envelope) {
        expectedRev = 0;
        return null;
      }
      expectedRev = readRev(envelope);
      const {
        _r2Rev: _ignoredRev,
        _r2UpdatedAt: _ignoredUpdated,
        ...cleanSnapshot
      } = envelope;
      return cleanSnapshot;
    },

    async save(snapshot: ApiEngineStateSnapshot): Promise<void> {
      const currentEnvelope = await readR2ObjectEnvelope(r2, key);
      const remoteRev = readRev(currentEnvelope);
      if (remoteRev > expectedRev) {
        throw new R2RevisionConflictError(expectedRev, remoteRev);
      }
      const nextRev = Math.max(expectedRev, remoteRev) + 1;
      const nextEnvelope: R2StoredEnvelope = {
        ...snapshot,
        _r2Rev: nextRev,
        _r2UpdatedAt: new Date().toISOString(),
      };
      await r2.put(key, JSON.stringify(nextEnvelope), {
        httpMetadata: { contentType: 'application/json; charset=utf-8' },
      });
      expectedRev = nextRev;
    },
  };
}

/**
 * Dual D1 + R2 persistence adapter (`storageLabel: 'cloudflare-d1+r2'`).
 * - D1 remains the primary relational SQL authority (`ping`, `load`, `save`).
 * - Every `save()` mirrors a JSON backup snapshot into R2 (`APP_R2`) inside a
 *   non-fatal `try / catch` block.
 * - If D1 is cold/empty (`d1Store.load() === null`) and R2 holds a prior backup
 *   snapshot, `load()` transparently restores the snapshot from R2.
 */
export function createD1WithR2BackupPersistence(
  d1Store: ApiStatePersistence,
  r2: R2BucketLike,
  key: string = CLOUDFLARE_R2_STATE_KEY
): ApiStatePersistence {
  return {
    async ping(): Promise<boolean> {
      return d1Store.ping ? d1Store.ping() : true;
    },

    async load(): Promise<Partial<ApiEngineStateSnapshot> | null> {
      const d1Snapshot = await d1Store.load();
      if (d1Snapshot !== null) {
        return d1Snapshot;
      }
      try {
        const envelope = await readR2ObjectEnvelope(r2, key);
        if (!envelope) {
          return null;
        }
        const {
          _r2Rev: _ignoredRev,
          _r2UpdatedAt: _ignoredUpdated,
          ...cleanSnapshot
        } = envelope;
        return cleanSnapshot;
      } catch {
        return null;
      }
    },

    async save(snapshot: ApiEngineStateSnapshot): Promise<void> {
      await d1Store.save(snapshot);
      try {
        const currentEnvelope = await readR2ObjectEnvelope(r2, key);
        const nextRev = readRev(currentEnvelope) + 1;
        const backupEnvelope: R2StoredEnvelope = {
          ...snapshot,
          _r2Rev: nextRev,
          _r2UpdatedAt: new Date().toISOString(),
        };
        await r2.put(key, JSON.stringify(backupEnvelope), {
          httpMetadata: { contentType: 'application/json; charset=utf-8' },
        });
      } catch {
        // Non-fatal: primary D1 SQL commit already succeeded.
      }
    },
  };
}
