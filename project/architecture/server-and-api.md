# Shared API Engine (`/src/core/apiEngine.ts`), Express (`/server.ts`), Cloudflare Pages (`/functions/api/*`) & Client API (`/src/core/apiClient.ts`)

## 1. Shared Zero-Node API Engine (`/src/core/apiEngine.ts`)
Both Node.js Express (`/server.ts`) and Cloudflare Pages Functions (`/functions/api/[[path]].ts`) delegate all `/api/*` requests to `createApiEngine(options?: CreateApiEngineOptions)`.

- **Narrow Structural Input (`ApiIncomingRequest`)**: Accepts `{ method, url, headers: { get }, text }`, removing fragile `as unknown as Request` casts across DOM `Request`, Cloudflare `Request`, and Express adapters.
- **Pluggable Persistence (`ApiStatePersistence` & `storageLabel?: ApiStorageMode`)**: Supports `'memory' | 'cloudflare-kv' | 'sqlite' | 'postgresql' | 'cloudflare-d1' | 'custom'`. When `persistence` is supplied:
  - **Shared Pure SQL Repository (`/src/core/db/schema.ts`, `/src/core/db/sqlStateStore.ts`)**: `createSqlStateStore(db, { dialect })` uses parameterized `db.sql\`...\`` queries across `6` ANSI-compatible tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`), serialized write queues, and zero `node:` imports so both Node.js and Cloudflare runtimes share identical persistence logic.
  - `syncFromPersistence()` hydrates `appConfig` (via `resolveGlobalAppConfig()`), `chats`, `profileConfig`, `tasks`, and `messagesByChatId` at the start of business routes, failing gracefully (`try/catch`) back to in-memory state if storage reads fail or hold corrupt payloads.
  - `persistState()` saves snapshots after every mutating route (`PATCH /api/config`, `POST /api/chats/profiles`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, `PATCH /api/chats/:id/mute`, `POST /api/workspace/tasks`, `PATCH /api/workspace/tasks/:id`).
- **Node.js Adapter (`/server.ts` & `/src/core/db/nodeDbAdapter.ts`)**: `resolveNodePersistence()` inspects `DB_DRIVER`, `DATABASE_URL`, `SQLITE_PATH`, and `PG_SSL` (`.env.example`) to auto-select `postgresql` (`pg`), `neon` (`@neondatabase/serverless`), zero-compile `sqlite` (`node:sqlite` creating parent directories automatically), or `memory` fallback. `createApiApp(options)` preserves explicit `options.persistence` overrides, exposes `app.locals.disposePersistence` (invoked automatically by `startServer` on `httpServer.close`), mounts Express raw body parsing, proxies `/api/*` into `createApiEngine`, and enforces `100kb` payload / invalid JSON (`400 INVALID_JSON`) handling.
- **Cloudflare Pages Adapter (`/functions/api/[[path]].ts`, `/functions/api/edgeDbAdapter.ts` & `/functions/api/kvStateStore.ts`)**: `createPagesApiHandler(options)` resolves edge persistence strictly in order without `node:` imports:
  1. `context.env?.DB` (`isD1DatabaseLike`) -> `createD1Persistence(dbBinding)` (`storageLabel: 'cloudflare-d1'`, `WeakMap` cached)
  2. `context.env?.DATABASE_URL` (`isValidPostgresConnectionUrl`) -> `createNeonPersistence(url)` (`@neondatabase/serverless` via `db0/connectors/neon`, `storageLabel: 'postgresql'`, `Map` cached)
  3. `context.env?.APP_STATE_KV` (`isKvNamespaceLike`) -> `createKvStateStore(kv, CLOUDFLARE_KV_STATE_KEY)` (`storageLabel: 'cloudflare-kv'`, `WeakMap` cached)
  4. Unbound or invalid config -> stateless `memoryEngine` (`storageLabel: 'memory'`). Optional `[[d1_databases]]` / `[[kv_namespaces]]` templates live commented in `wrangler.toml`.

---

## 2. API Endpoints Reference

| Method & Path | Purpose | Validation / Error Codes | Called By (`apiClient.ts`) |
| :--- | :--- | :--- | :--- |
| `OPTIONS /api/*` | Preflight / capability response (`Allow`, `Access-Control-Allow-Methods`, `Access-Control-Allow-Headers`) | Always `204` (`no-store`) | Browser preflight / Edge probes |
| `HEAD /api/health` | Lightweight edge/uptime probe | Always `200` empty body (`no-store`) | Load balancers / uptime checks |
| `GET /api/health` | Health probe (`{ ok: true, service, runtime, storageMode, timestamp }`) | Always `200` | Manual / runtime checks |
| `GET /api/config` | Returns `{ config }` resolved from `GLOBAL_APP_CONFIG` + live updates | Always `200` | `fetchAppConfig()` |
| `PATCH /api/config` | Validates & updates runtime `GlobalAppConfig` (`site`, `routing`, `popup`, `profiles`, `pages`) | `400 INVALID_APP_CONFIG` / `400 INVALID_JSON` | `updateAppConfig(patch)` |
| `GET /api/chats` | Returns `{ chats, threadsByChatId, profileConfig }` | Always `200` | `fetchChats()` on `App.tsx` mount |
| `POST /api/chats/profiles` | Applies Hybrid USA Girls profiles (`mode: 'default' \| 'auto' \| 'builtin'`, `scope: 'direct' \| 'all'`, optional `seed`). `'auto'` calls `randomuser.me` (`3000ms` timeout) and degrades cleanly to `builtin-fallback` (`200 OK`) | `400 INVALID_PROFILE_MODE`, `400 INVALID_PROFILE_SCOPE` | `applyChatProfiles(input)` |
| `GET /api/chats/:id/messages` | Returns `{ chatId, items }` for one conversation | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` | `fetchChatMessages(chatId)` |
| `POST /api/chats/:id/messages` | Appends outgoing (`sender: 'me'`) text item & updates `chat.lastMsg` / `time: 'Just now'` / unread flags | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND`, `400 INVALID_MESSAGE` (1–2000 chars) | `sendChatMessage(chatId, text)` |
| `PATCH /api/chats/:id/read` | Clears `isUnread = false` & `hasBlueDot = false` | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` | `markChatRead(chatId)` |
| `PATCH /api/chats/:id/mute` | Toggles `chat.isMuted` boolean | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` | `toggleChatMute(chatId)` |
| `GET /api/workspace/tasks` | Returns `{ tasks }` | Always `200` | `fetchWorkspaceTasks()` on `App.tsx` mount |
| `POST /api/workspace/tasks` | Prepends new task (`status: 'pending'`) with optional `linkedChatId` | `400 INVALID_TASK_TITLE` (1–200 chars), `400 INVALID_LINKED_CHAT_ID` | `createWorkspaceTask(title, linkedChatId)` |
| `PATCH /api/workspace/tasks/:id` | Cycles task status (`pending -> in_progress -> done -> pending`) | `400 INVALID_TASK_ID`, `404 TASK_NOT_FOUND` | `cycleWorkspaceTask(taskId)` |
| `ALL /api/*` | JSON 404 fallback | `404 NOT_FOUND` | Any unknown `/api` request |
| Malformed Body / Uncaught Errors | Safe payload size & JSON guard (`100kb` max) | `400 INVALID_JSON`, `413 PAYLOAD_TOO_LARGE`, `500 INTERNAL_ERROR` | `readJsonBody` / Express chain |

---

## 3. Client Wrapper (`src/core/apiClient.ts`)
- `requestJson<T>(url, options)` enforces an **`8000ms` `AbortController` timeout**, parses JSON safely, and returns a discriminated union `ApiResult<T>`:
  - `{ ok: true, data: T }`
  - `{ ok: false, error: string, code: string }` (`TIMEOUT`, `NETWORK_ERROR`, `HTTP_ERROR`, `EMPTY_RESPONSE`, or server `code`).
- Exported helpers: `fetchApiHealth()` (returns `ApiHealthInfo`: `{ ok, service, runtime, storageMode?, timestamp }`), `clampRuntimeDelayMs(value)`, `formatRuntimeDisplay(health)`, `fetchAppConfig()`, `updateAppConfig(patch)`, `fetchChats()`, `applyChatProfiles(input)`, `fetchChatMessages`, `sendChatMessage`, `markChatRead`, `toggleChatMute`, `fetchWorkspaceTasks`, `createWorkspaceTask`, `cycleWorkspaceTask`.
- Prevents uncaught fetch rejections in `App.tsx`; health & config notices surface cleanly inside `WorkspacePage` while chat errors use inline `errorBanner`.
