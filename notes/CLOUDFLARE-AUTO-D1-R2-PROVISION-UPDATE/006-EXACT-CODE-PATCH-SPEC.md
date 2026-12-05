# `006-EXACT-CODE-PATCH-SPEC.md`
## Exact `BEFORE -> AFTER` Code Patch Specification (`CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE`)

- **Locked Baseline:** [`notes/BASELINE/46_PRE_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md`](../BASELINE/46_PRE_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md)

---

## 1. Phase 01 Exact Patches (`CF-AUTO-01` – `CF-AUTO-04`)

### Patch 1A — `/functions/api/r2StateStore.ts` (NEW FILE — `CF-AUTO-03`)
- Creates edge-native R2 persistence (`createR2StateStore`) and D1+R2 dual mirror (`createD1WithR2BackupPersistence`) with `0` `node:` imports:
```ts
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
```
- `createR2StateStore(r2, key)` tracks `_r2Rev` revision numbers and throws `R2RevisionConflictError` (`readonly code = 'KV_REVISION_CONFLICT'`) if a concurrent isolate wrote a newer revision (`remoteRev > expectedRev`).
- `createD1WithR2BackupPersistence(d1Store, r2, key)` delegates `ping()`, `load()`, and `save()` to `d1Store`, while:
  - On `load()`: if `d1Store.load()` returns `null` (fresh or reset D1) and `r2` has a saved snapshot, returns the R2 snapshot so state is recovered seamlessly.
  - On `save(snapshot)`: saves to `d1Store` first, then writes the JSON snapshot to `r2.put(key, ...)` inside a non-fatal `try / catch`.

### Patch 1B — `/functions/api/[[path]].ts` (`CF-AUTO-04`)
- **BEFORE (`Lines 15–30`):**
```ts
import { createKvStateStore, isKvNamespaceLike } from './kvStateStore';

export interface CloudflarePagesEnv {
  DB?: D1Database;
  DATABASE_URL?: string;
  APP_STATE_KV?: KVNamespace;
  API_AUTH_TOKEN?: string;
```
- **AFTER:**
```ts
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
```
- Updates `hasPersistentBinding` (`Line 110`) to include `env?.APP_R2`.
- Updates D1 engine creation (`Lines 177–192`): when both `isD1DatabaseLike(d1Binding)` and `isR2BucketLike(r2Binding)` are true, sets `storageLabel: 'cloudflare-d1+r2'` and `persistence: createD1WithR2BackupPersistence(createD1Persistence(d1Binding), r2Binding)`.
- Adds standalone `isR2BucketLike(r2Binding)` branch after `DATABASE_URL` (`storageLabel: 'cloudflare-r2'`, `persistence: createR2StateStore(r2Binding)`).

### Patch 1C — `/scripts/cf-auto-provision.ts` (NEW FILE — `CF-AUTO-02`)
- Exports `runCloudflareAutoProvision(options)` and `injectWranglerBindings(rawToml, bindings)` so it can be executed both as a CLI script (`npm run cf:provision`) and deterministically unit-tested in `functions/api/cloudflareApi.test.ts` with a mock `fetchFn`:
  1. Reads `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from `env`. If either is missing, returns `{ status: 'skipped', reason: 'missing-credentials' }`.
  2. **D1 Check-or-Create (`CF_D1_DATABASE_NAME` default `'messenger-db'`):**
     - `GET /client/v4/accounts/${accountId}/d1/database?name=${dbName}`
     - If found in `result[]`: `d1Created = false`, `databaseId = existing.uuid`.
     - If not found: `POST /client/v4/accounts/${accountId}/d1/database` (`{ name: dbName }`) -> `d1Created = true`, `databaseId = created.uuid`.
     - Runs `migrations/0001_initial.sql` via `POST /client/v4/accounts/${accountId}/d1/database/${databaseId}/query` when `d1Created === true` (or when `CF_D1_FORCE_MIGRATE === 'true'`).
  3. **R2 Check-or-Create (`CF_R2_BUCKET_NAME` default `'messenger-clone-r2'`):**
     - `GET /client/v4/accounts/${accountId}/r2/buckets/${bucketName}`
     - If HTTP `200`: `r2Created = false`.
     - If HTTP `404`: `PUT /client/v4/accounts/${accountId}/r2/buckets/${bucketName}` -> `r2Created = true`.
  4. **Wrangler & Pages Binding Sync:**
     - Updates `/wrangler.toml` between `# BEGIN AUTO-PROVISIONED BINDINGS` and `# END AUTO-PROVISIONED BINDINGS` with active `[[d1_databases]]` (`binding = "DB"`, `database_name`, `database_id`) and `[[r2_buckets]]` (`binding = "APP_R2"`, `bucket_name`).
     - Optionally checks `GET /client/v4/accounts/${accountId}/pages/projects/${projectName}` (`CF_PAGES_PROJECT_NAME` default `'messenger-clone'`) and if present (`200`), sends `PATCH /client/v4/accounts/${accountId}/pages/projects/${projectName}` attaching `d1_databases: { DB: { id: databaseId } }` and `r2_buckets: { APP_R2: { name: bucketName } }` to `production` and `preview` `deployment_configs`.

### Patch 1D — `/wrangler.toml`, `/package.json`, `/.env.example` (`CF-AUTO-01`, `CF-AUTO-02`)
- `/wrangler.toml`: Adds `# BEGIN AUTO-PROVISIONED BINDINGS` ... `# END AUTO-PROVISIONED BINDINGS` markers.
- `/package.json`: Adds `"cf:provision": "tsx scripts/cf-auto-provision.ts"`, updates `"prebuild": "npm run pages:sync && npm run cf:provision"`, and updates `"precf:build": "npm run pages:sync && npm run cf:provision"`.
- `/.env.example`: Documents `CLOUDFLARE_API_TOKEN=`, `CLOUDFLARE_ACCOUNT_ID=`, `CF_D1_DATABASE_NAME=messenger-db`, `CF_R2_BUCKET_NAME=messenger-clone-r2`, and `CF_PAGES_PROJECT_NAME=messenger-clone`.

---

## 2. Phase 02 Exact Patches (`CF-AUTO-05`)
- `/functions/api/cloudflareApi.test.ts`: Adds `CLOUDFLARE-AUTO-D1-R2-PROVISION` suite testing:
  1. Missing credentials -> `status: 'skipped'`.
  2. First build -> creates D1, initializes `0001_initial.sql`, creates R2 bucket, patches Pages project, writes active bindings to `wrangler.toml`.
  3. Second build (rebuild) -> detects existing D1 & R2, performs `0` creation requests, preserves existing `database_id` and `bucket_name`.
  4. Runtime `DB + APP_R2` (`storageMode: 'cloudflare-d1+r2'`) and standalone `APP_R2` (`storageMode: 'cloudflare-r2'`).
- `/docs/guides/cloudflare-deployment.md`, `/project/`, and `/notes/BASELINE/47_POST_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md`.
