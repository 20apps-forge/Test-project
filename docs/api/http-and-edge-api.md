# HTTP & Cloudflare Edge API Reference

All 15 API route handlers are implemented once inside `src/core/apiEngine.ts` using Web Standard `Request`/`Response` primitives and exposed identically through:
- **Local / Node.js Adapter:** `server.ts` (`app.use('/api', express.raw({ type: '*/*', limit: '100kb' }))`)
- **Cloudflare Pages Functions Adapter:** `functions/api/[[path]].ts` (`export const onRequest`)

---

## Common Behavior & Limits

- **Payload Cap:** `100 KB` (`102,400` bytes). Exceeding this returns HTTP `413` `{ error: 'Request payload exceeds 100kb limit', code: 'PAYLOAD_TOO_LARGE' }`.
- **JSON Parsing & Media Type:** Malformed JSON bodies return HTTP `400` `{ error: 'Invalid JSON payload', code: 'INVALID_JSON' }`; non-JSON bodies on JSON endpoints return HTTP `415` `{ error: '...', code: 'UNSUPPORTED_MEDIA_TYPE' }`.
- **Auth & Rate Limiting:** When `API_AUTH_TOKEN` is set, mutating routes (and all non-health routes when `REQUIRE_AUTH_FOR_READS=true`) require constant-time verified `Authorization: Bearer <token>` or `X-API-Key` (`401 UNAUTHORIZED`). Mutating routes enforce per-IP sliding-window rate limits (`429 RATE_LIMITED`; Express derives IP from `req.ip` with opt-in `TRUST_PROXY`, while Cloudflare Edge reads `CF-Connecting-IP`).
- **Response Headers:** Every API JSON response sets `Content-Type: application/json; charset=utf-8` and `Cache-Control: no-store`.
- **Error Envelope (`ApiErrorBody`):** `{ "error": "<human-readable message>", "code": "<MACHINE_CODE>" }`.
- **Persistence:** Zero-config `memory` fallback by default, or normalized `db0` SQL persistence via `node:sqlite` / `pg` / `neon` on Node.js (`DB_DRIVER`, `SQLITE_PATH`, `DATABASE_URL`) and `DB` (`Cloudflare D1`), `DATABASE_URL` (`Neon`), or `APP_STATE_KV` on Cloudflare Pages Functions.

---

## Endpoint Catalog

| Method & Path | Request Body | Success Status & Shape | Error Codes |
| :--- | :--- | :--- | :--- |
| `OPTIONS /api/*` | — | `204 No Content` (`Allow`, `Access-Control-Allow-*`) | — |
| `HEAD /api/health` | — | `200 OK` (or `503` if storage ping fails; empty body, `Cache-Control: no-store`) | `503`, `500 INTERNAL_ERROR` |
| `GET /api/health` | — | `200` (or `503`) `{ ok: storageHealthy, service: 'messenger-clone-api', runtime, storageMode, storageHealthy, timestamp }` | `503`, `500 INTERNAL_ERROR` |
| `GET /api/config` | — | `200` `{ config: GlobalAppConfig }` | `401 UNAUTHORIZED` (when `REQUIRE_AUTH_FOR_READS=true`), `500 INTERNAL_ERROR` |
| `PATCH /api/config` | `PartialGlobalAppConfig` JSON | `200` `{ config: GlobalAppConfig }` | `400 INVALID_APP_CONFIG`, `400 INVALID_JSON`, `401 UNAUTHORIZED`, `413 PAYLOAD_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`, `429 RATE_LIMITED`, `503 STORAGE_WRITE_FAILED` |
| `GET /api/chats` | — | `200` `{ chats: ChatItem[], threadsByChatId: Record<number, ThreadItem[]>, profileConfig: ProfileConfig }` | `401 UNAUTHORIZED`, `500 INTERNAL_ERROR` |
| `POST /api/chats/profiles` | `{ mode: 'default'\|'auto'\|'builtin', scope?: 'direct'\|'all', seed?: number }` | `200` `{ chats: ChatItem[], profileConfig: ProfileConfig }` | `400 INVALID_PROFILE_MODE`, `400 INVALID_PROFILE_SCOPE`, `400 INVALID_JSON`, `401 UNAUTHORIZED`, `413 PAYLOAD_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`, `429 RATE_LIMITED`, `503 STORAGE_WRITE_FAILED` |
| `GET /api/chats/:id/messages` | — | `200` `{ chatId: number, items: ThreadItem[] }` | `400 INVALID_CHAT_ID`, `401 UNAUTHORIZED`, `404 CHAT_NOT_FOUND` |
| `POST /api/chats/:id/messages` | `{ text: string }` (`1..2000` trimmed chars) | `201` `{ item: ThreadItem, chat: ChatItem }` | `400 INVALID_CHAT_ID`, `400 INVALID_MESSAGE`, `401 UNAUTHORIZED`, `404 CHAT_NOT_FOUND`, `415 UNSUPPORTED_MEDIA_TYPE`, `429 RATE_LIMITED`, `503 STORAGE_WRITE_FAILED` |
| `PATCH /api/chats/:id/read` | — | `200` `{ chat: ChatItem }` | `400 INVALID_CHAT_ID`, `401 UNAUTHORIZED`, `404 CHAT_NOT_FOUND`, `429 RATE_LIMITED`, `503 STORAGE_WRITE_FAILED` |
| `PATCH /api/chats/:id/mute` | — | `200` `{ chat: ChatItem }` | `400 INVALID_CHAT_ID`, `401 UNAUTHORIZED`, `404 CHAT_NOT_FOUND`, `429 RATE_LIMITED`, `503 STORAGE_WRITE_FAILED` |
| `GET /api/workspace/tasks` | — | `200` `{ tasks: WorkspaceTask[] }` | `401 UNAUTHORIZED`, `500 INTERNAL_ERROR` |
| `POST /api/workspace/tasks` | `{ title: string, linkedChatId?: number, details?: string }` (`title` `1..200` chars, `details` `<=2000` chars) | `201` `{ task: WorkspaceTask }` | `400 INVALID_TASK_TITLE`, `400 INVALID_TASK_DETAILS`, `400 INVALID_LINKED_CHAT_ID`, `401 UNAUTHORIZED`, `415 UNSUPPORTED_MEDIA_TYPE`, `429 RATE_LIMITED`, `503 STORAGE_WRITE_FAILED` |
| `PATCH /api/workspace/tasks/:id` | Optional `{ title?: string, status?: WorkspaceTaskStatus, priority?: 'normal'\|'high', details?: string \| null }` (empty body cycles status; atomic validation rejects unknown keys) | `200` `{ task: WorkspaceTask }` | `400 INVALID_TASK_ID`, `400 INVALID_TASK_PATCH`, `400 INVALID_TASK_TITLE`, `400 INVALID_TASK_STATUS`, `400 INVALID_TASK_PRIORITY`, `400 INVALID_TASK_DETAILS`, `401 UNAUTHORIZED`, `404 TASK_NOT_FOUND`, `415 UNSUPPORTED_MEDIA_TYPE`, `429 RATE_LIMITED`, `503 STORAGE_WRITE_FAILED` |
| `DELETE /api/workspace/tasks/:id` | — | `200` `{ deletedId: number, tasks: WorkspaceTask[] }` | `400 INVALID_TASK_ID`, `401 UNAUTHORIZED`, `404 TASK_NOT_FOUND`, `429 RATE_LIMITED`, `503 STORAGE_WRITE_FAILED` |
| `GET /api/admin/schema` | — | `200` `{ manifests, entryPageIds, trgPageIds, trgRouteIds, defaultGlobalConfig, defaultPagesConfig }` | `401 UNAUTHORIZED` (always enforced when `API_AUTH_TOKEN` is set), `500 INTERNAL_ERROR` |
| `POST /api/admin/config/reset` | — | `200` `{ config: GlobalAppConfig }` | `401 UNAUTHORIZED`, `429 RATE_LIMITED`, `503 STORAGE_WRITE_FAILED` |
| `PATCH /api/admin/chats/:id` | `{ name?: string, isUnread?: boolean, isMuted?: boolean, hasBlueDot?: boolean }` | `200` `{ chat: ChatItem }` | `400 INVALID_CHAT_ID`, `400 INVALID_CHAT_PATCH`, `401 UNAUTHORIZED`, `404 CHAT_NOT_FOUND`, `415 UNSUPPORTED_MEDIA_TYPE`, `429 RATE_LIMITED`, `503 STORAGE_WRITE_FAILED` |
| `DELETE /api/admin/chats/:id/messages/:messageId` | — | `200` `{ deletedId: number, chat: ChatItem, items: ThreadItem[] }` | `400 INVALID_CHAT_ID`, `400 INVALID_MESSAGE_ID`, `401 UNAUTHORIZED`, `404 CHAT_NOT_FOUND`, `404 MESSAGE_NOT_FOUND`, `429 RATE_LIMITED`, `503 STORAGE_WRITE_FAILED` |

Unhandled routes matching `/api/*` return `404` `{ error: 'API route not found', code: 'NOT_FOUND' }`.

---

## Profile Endpoint (`POST /api/chats/profiles`) Notes

1. `mode: 'default'` restores baseline `CHAT_LIST` names and avatars (`sourceUsed: 'baseline-default'`) while keeping user-sent non-missed-call message previews.
2. `mode: 'builtin'` generates deterministic local USA Girls names and local `/src/globalAsset/.../avatars/girl-*.jpg` portraits (`sourceUsed: 'builtin-local'`).
3. `mode: 'auto'` attempts an upstream fetch to `https://randomuser.me/api/?results=${neededCount}&gender=female&nat=us&inc=name,picture` bounded by `appConfig.profiles.apiTimeoutMs` (`3000ms` default), pads partial counts with `mergeIdentitiesWithBuiltinFallback()`, and transparently returns HTTP `200` with `sourceUsed: 'builtin-fallback'` if upstream fails or times out.

---

## Cloudflare Edge Function Routing (`public/_routes.json` & `public/_headers`)

`public/_routes.json` restricts Worker execution strictly to `/api/*`:
```json
{
  "version": 1,
  "include": ["/api/*"],
  "exclude": []
}
```
Static SPA HTML, `/assets/*`, `/src/globalAsset/*`, and `/src/pages/*` are served directly from Cloudflare Pages CDN with `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and asset-specific `Cache-Control` rules defined in `public/_headers`.
