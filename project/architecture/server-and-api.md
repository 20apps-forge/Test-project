# Node.js Express Server (`/server.ts`) & Client API (`/src/core/apiClient.ts`)

## 1. Why `server.ts` Exists & How It Is Structured
Instead of running frontend and backend separately, `server.ts` exports two functions:
- `createApiApp(options?: CreateApiAppOptions)` — Builds and returns the Express `app` with deterministic in-memory state seeded from `CHAT_LIST`, `THREAD_ITEMS_BY_CHAT_ID` (`src/data/mockChats.ts`), `INITIAL_WORKSPACE_TASKS` (`src/core/config.ts`), and `profileConfig` (`mode: 'default'`, `scope: 'direct'`, `sourceUsed: 'default'`). Accepts optional `fetchRandomUsers` and `randomUserTimeoutMs` (`3000ms` default) overrides for deterministic integration testing on ephemeral ports (`app.listen(0)`).
- `startServer(port = Number(process.env.PORT) || 3000)` — Attaches `vite.middlewares` when `NODE_ENV !== 'production'`, or `express.static(distDir)` + `GET * -> dist/index.html` when `NODE_ENV === 'production'`, then binds `0.0.0.0:3000`.

### Execution Guard (`isMainModule`)
`server.ts` checks `path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)` before auto-calling `startServer()`, preventing test imports from binding port `3000`.

---

## 2. Express API Endpoints Reference

| Method & Path | Purpose | Validation / Error Codes | Called By (`apiClient.ts`) |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | Health probe (`{ ok: true, service, timestamp }`) | Always `200` | Manual / health check |
| `GET /api/chats` | Returns `{ chats, threadsByChatId, profileConfig }` | Always `200` | `fetchChats()` on `App.tsx` mount |
| `POST /api/chats/profiles` | Applies Hybrid USA Girls profiles (`mode: 'default' \| 'auto' \| 'builtin'`, `scope: 'direct' \| 'all'`, optional `seed`). In `'auto'` mode calls `randomuser.me` (`3000ms` timeout) and degrades cleanly to `builtin-fallback` (`200 OK`) on any upstream failure | `400 INVALID_PROFILE_MODE`, `400 INVALID_PROFILE_SCOPE` | `applyChatProfiles(input)` |
| `GET /api/chats/:id/messages` | Returns `{ chatId, items }` for one conversation | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` | `fetchChatMessages(chatId)` |
| `POST /api/chats/:id/messages` | Appends outgoing (`sender: 'me'`) text item & updates `chat.lastMsg` / `time: 'Just now'` / unread flags | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND`, `400 INVALID_MESSAGE` (1–2000 chars) | `sendChatMessage(chatId, text)` |
| `PATCH /api/chats/:id/read` | Clears `isUnread = false` & `hasBlueDot = false` | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` | `markChatRead(chatId)` |
| `PATCH /api/chats/:id/mute` | Toggles `chat.isMuted` boolean | `400 INVALID_CHAT_ID`, `404 CHAT_NOT_FOUND` | `toggleChatMute(chatId)` |
| `GET /api/workspace/tasks` | Returns `{ tasks }` | Always `200` | `fetchWorkspaceTasks()` on `App.tsx` mount |
| `POST /api/workspace/tasks` | Prepends new task (`status: 'pending'`) with optional `linkedChatId` | `400 INVALID_TASK_TITLE` (1–200 chars), `400 INVALID_LINKED_CHAT_ID` | `createWorkspaceTask(title, linkedChatId)` |
| `PATCH /api/workspace/tasks/:id` | Cycles task status (`pending -> in_progress -> done -> pending`) | `400 INVALID_TASK_ID`, `404 TASK_NOT_FOUND` | `cycleWorkspaceTask(taskId)` |
| `ALL /api/*` | JSON 404 fallback | `404 NOT_FOUND` | Any unknown `/api` request |
| Global Error Middleware | Catches malformed JSON body or server throws | `400 INVALID_JSON`, `500 INTERNAL_ERROR` | Express middleware chain |

---

## 3. Client Wrapper (`src/core/apiClient.ts`)
- `requestJson<T>(url, options)` enforces an **`8000ms` `AbortController` timeout**, parses JSON safely, and returns a discriminated union `ApiResult<T>`:
  - `{ ok: true, data: T }`
  - `{ ok: false, error: string, code: string }` (`TIMEOUT`, `NETWORK_ERROR`, `HTTP_ERROR`, `EMPTY_RESPONSE`, or server `code`).
- Exported helpers: `fetchChats()` (returns `{ chats, threadsByChatId, profileConfig? }`), `applyChatProfiles(input)` (`POST /api/chats/profiles`), `fetchChatMessages`, `sendChatMessage`, `markChatRead`, `toggleChatMute`, `fetchWorkspaceTasks`, `createWorkspaceTask`, `cycleWorkspaceTask`.
- Prevents uncaught fetch rejections in `App.tsx`; failures surface via inline non-blocking `errorBanner` or local reducer fallback.
