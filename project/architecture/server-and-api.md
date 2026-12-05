# Shared API Engine (`/src/core/apiEngine.ts`), Express (`/server.ts`), Cloudflare Pages (`/functions/api/*`), Client API (`/src/core/apiClient.ts`) & Standalone Admin (`/admin/`)

## 1. Shared Zero-Node API Engine (`/src/core/apiEngine.ts`)
Both Node.js Express (`/server.ts`) and Cloudflare Pages Functions (`/functions/api/[[path]].ts`) delegate all `/api/*` requests to `createApiEngine(options?: CreateApiEngineOptions)`.

- **Structural Input (`ApiIncomingRequest`)**: Accepts `{ method, url, headers: { get }, text, body? }`, cleanly bridging DOM `Request`, Cloudflare `Request`, and Express adapters without `as unknown as Request` casts.
- **Pluggable Persistence (`ApiStatePersistence` & `storageLabel?: ApiStorageMode`)**: Supports `'memory' | 'cloudflare-kv' | 'cloudflare-r2' | 'sqlite' | 'postgresql' | 'cloudflare-d1' | 'cloudflare-d1+r2' | 'custom'`. When `persistence` is supplied:
  - **Shared Pure SQL Repository (`/src/core/db/schema.ts`, `/src/core/db/sqlStateStore.ts`)**: `createSqlStateStore(db, { dialect })` uses parameterized `db.sql\`...\`` queries across `7` ANSI-compatible tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`), transactional `BEGIN IMMEDIATE` (SQLite) / `BEGIN` (PostgreSQL) ... `COMMIT` with `ROLLBACK` on error, or single atomic `d1.batch(statements)` on Cloudflare D1 using `INSERT ... ON CONFLICT DO UPDATE` + differential `NOT IN` pruning (`<= 90` binds per table), dialect-safe `ensureWorkspaceTasksDetailsColumn()`, `schema_version <= APP_CONFIG_SCHEMA_VERSION` validation, `ping()` connectivity probing, serialized write queues, and zero `node:` imports.
  - `syncFromPersistence(force = false)` hydrates `appConfig` (via `resolveGlobalAppConfig()`), `chats`, `profileConfig`, `tasks`, `messagesByChatId`, and `configHistory` (up to `10` rollback entries) once for read-only `GET` requests (`hasHydratedFromPersistence = true`) and force-syncs (`force = true`) before mutating routes, applying configured profile defaults on startup/save and failing closed on mutating storage reads (`503 STORAGE_WRITE_FAILED`).
  - `persistState()` saves snapshots after every Admin mutating route. If `persistence.save()` throws `KV_REVISION_CONFLICT` (`KvRevisionConflictError` or `R2RevisionConflictError`), `persistState()` returns HTTP `409 Conflict` (`KV_REVISION_CONFLICT`); for other storage errors it returns HTTP `503` (`STORAGE_WRITE_FAILED`) and rolls back the in-memory mutation.
  - `withMutationLock()` serializes concurrent mutating requests (`POST`, `PATCH`, `DELETE`) so overlapping calls execute sequentially without lost updates.
  - **Security, Streaming Body Cap, CORS, Auth & Rate Limiting**:
    - `readJsonBody()` inspects `request.body.getReader()` chunks sequentially and cancels/aborts immediately once bytes exceed `100 KB` (`413 PAYLOAD_TOO_LARGE`) before buffering oversized bodies in RAM, plus `415 UNSUPPORTED_MEDIA_TYPE` and `400 INVALID_JSON` / `400 INVALID_PAYLOAD` validation.
    - `resolveEffectiveCorsOrigin()` strips wildcard `*` when `API_AUTH_TOKEN` is configured; `resolveCorsHeaders()` supports comma-separated `CORS_ALLOWED_ORIGIN` allowlists with dynamic `Vary: Origin`.
    - Constant-time `Authorization: Bearer <token>` / `X-Api-Key: <token>` verification (`401 UNAUTHORIZED`), pre-auth brute-force + mutating per-IP sliding-window rate limits (`429 RATE_LIMITED`), legacy public write lock (`403 ADMIN_ONLY`), and fail-closed `/api/admin/*` (`503 ADMIN_AUTH_NOT_CONFIGURED`) when `requireAdminAuth` is active without `API_AUTH_TOKEN`.
    - `respondCachedJson()` emits `ETag` + `If-None-Match` (`304 Not Modified`) + `Cache-Control` / `Vary` across `GET /api/config`, `GET /api/chats`, `GET /api/chats/:id/messages`, and `GET /api/admin/chats/:id/messages`.
    - `checkStorageHealthyNonBlocking()` runs `persistence.ping()` outside `withMutationLock()` with a `3000ms` timeout so `/api/{,admin/}health` never stalls behind active writes.
- **Node.js Adapter (`/server.ts` & `/src/core/db/nodeDbAdapter.ts`)**: `resolveNodePersistence()` inspects `DB_DRIVER`, `DATABASE_URL`, `SQLITE_PATH`, and `PG_SSL` to select pooled `postgresql` (`createPgPoolConnector` with pinned `txClient` reads inside active transactions & `pool.end()` drain), stateless HTTP `neon` (`createNodeNeonHttpConnector` with `10s` `AbortController` timeout & `sqlFn.transaction()`), `node:sqlite`, or `memory`. `createApiApp()` configures `trust proxy`, disables `x-powered-by`, adds `nosniff`, `Permissions-Policy`, `SAMEORIGIN` or `ADMIN_FRAME_ANCESTORS` CSP, exposes `app.locals.disposePersistence`, and exports `mountProductionStaticAssets()` (optional `ENABLE_ADMIN_STATIC=true` to serve `admin/dist/` at `/admin/` in production).
- **Cloudflare Pages Adapter (`/functions/api/[[path]].ts`, `/functions/api/edgeDbAdapter.ts`, `/functions/api/r2StateStore.ts`, `/functions/api/kvStateStore.ts` & Build-Time Provisioner `/scripts/cf-auto-provision.ts`)**:
  - Defaults `requireAdminAuth = true` on Cloudflare Pages Workers (failing closed with `503 ADMIN_AUTH_NOT_CONFIGURED` unless `API_AUTH_TOKEN`, `ALLOW_UNAUTHENTICATED_ADMIN=true`, or `REQUIRE_ADMIN_AUTH=false` is set).
  - Resolves persistence strictly in order (`context.env?.DB + context.env?.APP_R2` `cloudflare-d1+r2` dual D1 SQL primary + R2 JSON backup mirror/recovery -> `context.env?.DB` `cloudflare-d1` -> `context.env?.DATABASE_URL` Neon HTTP with `10s` `AbortController` timeout -> `context.env?.APP_R2` `cloudflare-r2` with `_r2Rev` `R2RevisionConflictError` -> `context.env?.APP_STATE_KV` `cloudflare-kv` with `_kvRev` `KvRevisionConflictError` -> `memory`). Fails closed (`503 STORAGE_INIT_FAILED`) if Neon initialization throws.
  - At build time (`npm run cf:provision` hooked into `prebuild` and `precf:build`), when `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are set, `scripts/cf-auto-provision.ts` idempotently creates (1st build) or reuses (subsequent rebuilds) the D1 database (`messenger-db`) and R2 bucket (`messenger-clone-r2`), initializes `migrations/0001_initial.sql`, patches Pages project bindings if present, and writes active `[[d1_databases]]` (`DB`) and `[[r2_buckets]]` (`APP_R2`) bindings into `wrangler.toml`.

---

## 2. API Endpoints Reference

| Method & Path | Purpose | Security / Caching / Validation |
| :--- | :--- | :--- |
| `OPTIONS /api/*` | CORS preflight (`204 no-store`) | `resolveCorsHeaders()` + `Vary: Origin` |
| `HEAD \| GET /api/health` | Public liveness probe (`{ ok, service, storageMode, storageHealthy, timestamp }`) | Non-blocking `3s` ping; omits internal runtime labels (`200` / `503`) |
| `GET /api/config` | Read resolved `GlobalAppConfig` | `ETag`/`304`, `public, max-age=0, must-revalidate` (or `private, no-store` w/ read auth) |
| `GET /api/chats` | Read chats, timelines & `profileConfig` | `ETag`/`304`, `Cache-Control` + `Vary` |
| `GET /api/chats/:id/messages` | Read one chat timeline | `ETag`/`304`, `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` |
| Legacy public writes (`PATCH /api/config`, `POST /api/chats/profiles`, `/api/chats/:id/*`, `/api/workspace/tasks*`) | Permanently disabled on public client | Always `403 ADMIN_ONLY` |
| `HEAD \| GET /api/admin/health` | Admin health probe (`runtimeLabel`, `storageMode`, `configHistoryCount`) | Admin Auth (`401`/`503`) + non-blocking `3s` ping |
| `GET \| PATCH /api/admin/config` | Inspect / update runtime `GlobalAppConfig` (`triggerTargetMap` exact replace, `pages`, `profiles`) | Admin Auth + pushes snapshot to 10-slot `config_history` |
| `GET /api/admin/config/history` & `POST /api/admin/config/rollback` | List or restore saved config snapshots | Admin Auth, `400 INVALID_JSON` / `INVALID_ROLLBACK_ID`, `404 HISTORY_ENTRY_NOT_FOUND` |
| `POST /api/admin/chats/profiles` | Apply Hybrid USA Girls profiles (`default`, `auto` w/ `randomuser.me` fallback, `builtin`) | Admin Auth, strict object payload guard (`400 INVALID_PAYLOAD`) |
| `GET /api/admin/chats/:id/messages` | Read admin timeline for a chat | Admin Auth + `ETag`/`304` |
| `PATCH /api/admin/chats/:id` | Update `name`, `isUnread`, `hasBlueDot`, `isMuted` | Admin Auth + `ALLOWED_CHAT_PATCH_KEYS` guard |
| `POST /api/admin/chats/:id/messages` & `DELETE .../messages/:messageId` | Append or remove thread messages (recomputing trailing `lastMsg` & `time`) | Admin Auth + call-aware `chat.time` / `lastMsg` recalculation |
| `GET \| POST /api/admin/tasks`, `PATCH \| DELETE /api/admin/tasks/:id` | Full Admin follow-up tasks CRUD | Admin Auth + status/priority/details validation |
| `ALL /api/*` | Unknown path fallback | `404 NOT_FOUND` |

---

## 3. Read-Only Public Client SDK (`/src/core/apiClient.ts`) & Standalone Admin V2 (`/admin/`)
- **Read-Only Public Client (`src/core/apiClient.ts`)**: Exposes strictly `6` read-only/utility helpers (`setApiClientTimeoutMs`, `getApiClientTimeoutMs`, `clampRuntimeDelayMs`, `fetchAppConfig`, `fetchChats`, `fetchChatMessages`) using `AbortController` timeouts (`8000ms` default, synced from `appConfig.profiles.apiTimeoutMs`) and zero client-side write methods or `API_AUTH_TOKEN` storage.
- **Standalone Admin Control Center V2 (`/admin/`)**: Separate React 19 + Vite 8 + Tailwind CSS v4 sub-application (`admin/package.json` with `npx wrangler` `cf:dev`/`cf:deploy`, `admin/.env.example` non-secret `VITE_API_BASE_URL` pre-fill, cross-origin `CORS_ALLOWED_ORIGIN` error hint in `admin/src/api.ts`, wrapped in `admin/src/components/ErrorBoundary.tsx`, chunk-split into `vendor-react`/`vendor-icons` `<405 kB`) deployed either independently to Cloudflare Pages (`messenger-clone-admin`) or served locally at `/admin/` via Vite dev (`npm run dev`) / opt-in Express prod (`ENABLE_ADMIN_STATIC=true`).
