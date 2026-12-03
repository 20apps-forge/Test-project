# Shared API Engine (`/src/core/apiEngine.ts`), Express (`/server.ts`), Cloudflare Pages (`/functions/api/*`) & Client API (`/src/core/apiClient.ts`)

## 1. Shared Zero-Node API Engine (`/src/core/apiEngine.ts`)
Both Node.js Express (`/server.ts`) and Cloudflare Pages Functions (`/functions/api/[[path]].ts`) delegate all `/api/*` requests to `createApiEngine(options?: CreateApiEngineOptions)`.

- **Narrow Structural Input (`ApiIncomingRequest`)**: Accepts `{ method, url, headers: { get }, text }`, removing fragile `as unknown as Request` casts across DOM `Request`, Cloudflare `Request`, and Express adapters.
- **Pluggable Persistence (`ApiStatePersistence` & `storageLabel?: ApiStorageMode`)**: Supports `'memory' | 'cloudflare-kv' | 'custom'`. When `persistence` is supplied:
  - `syncFromPersistence()` hydrates `appConfig` (via `resolveGlobalAppConfig()`), `chats`, `profileConfig`, `tasks`, and `messagesByChatId` at the start of business routes, failing gracefully (`try/catch`) back to in-memory state if KV reads fail or hold corrupt payloads.
  - `persistState()` saves snapshots after every mutating route (`PATCH /api/config`, `POST /api/chats/profiles`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, `PATCH /api/chats/:id/mute`, `POST /api/workspace/tasks`, `PATCH /api/workspace/tasks/:id`).
- **Node.js Adapter (`/server.ts`)**: `createApiApp(options)` mounts Express JSON/raw body parsing, proxies `/api/*` into `createApiEngine`, and enforces `100kb` JSON / invalid JSON (`400 INVALID_JSON`) error handling. `startServer(port = Number(process.env.PORT) || 3000)` attaches Vite dev middleware or serves `dist/` static assets in production, guarded by `isMainModule`.
- **Cloudflare Pages Adapter (`/functions/api/[[path]].ts` & `/functions/api/kvStateStore.ts`)**: `createPagesApiHandler(options)` inspects `context.env?.APP_STATE_KV`. When an `APP_STATE_KV` namespace binding is present (`isKvNamespaceLike`), it caches a per-binding `ApiEngine` backed by `createKvStateStore(kv, CLOUDFLARE_KV_STATE_KEY)` (`storageLabel: 'cloudflare-kv'`); when unbound, it serves stateless `memoryEngine` (`storageLabel: 'memory'`).

---

## 2. API Endpoints Reference

| Method & Path | Purpose | Validation / Error Codes | Called By (`apiClient.ts`) |
| :--- | :--- | :--- | :--- |
| `OPTIONS /api/*` | Preflight / capability response (`Allow`, `Access-Control-Allow-Methods`, `Access-Control-Allow-Headers`) | Always `204` (`no-store`) | Browser preflight / Edge probes |
| `HEAD /api/health` | Lightweight edge/uptime probe | Always `200` empty body (`no-store`) | Load balancers / uptime checks |
| `GET /api/health` | Health probe (`{ ok: true, service, runtime, storageMode, timestamp }`) | Always `200` | Manual / runtime checks |
| `GET /api/config` | Returns `{ config }` resolved from `GLOBAL_APP_CONFIG` + live updates | Always `200` | `fetchAppConfig()` |
| `PATCH /api/config` | Validates & updates runtime `GlobalAppConfig` (`routing`, `entry`, `trg`, `workspace`, `metadata`) | `400 INVALID_CONFIG_PATCH` / `400 INVALID_JSON` | `patchAppConfig(patch)` |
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
