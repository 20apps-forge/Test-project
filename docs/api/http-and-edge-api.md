# HTTP & Cloudflare Edge API Reference

All public, `/api/admin/*`, and disabled-guard API route handlers are implemented once inside `src/core/apiEngine.ts` using Web Standard `Request`/`Response` primitives and exposed identically through:
- **Local / Node.js Adapter:** `server.ts` (`app.use('/api', express.raw({ type: '*/*', limit: '100kb' }))`)
- **Cloudflare Pages Functions Adapter:** `functions/api/[[path]].ts` (`export const onRequest`)

---

## Common Behavior & Limits

- **Payload Cap:** `100 KB` (`102,400` bytes). Exceeding this returns HTTP `413` `{ error: 'Request payload exceeds 100kb limit', code: 'PAYLOAD_TOO_LARGE' }`.
- **JSON Parsing & Media Type:** Malformed JSON bodies return HTTP `400` `{ error: 'Invalid JSON payload', code: 'INVALID_JSON' }`; non-JSON bodies on JSON endpoints return HTTP `415` `{ error: '...', code: 'UNSUPPORTED_MEDIA_TYPE' }`.
- **Auth & Rate Limiting:** When `API_AUTH_TOKEN` is set, all `/api/admin/*` routes (and public read routes when `REQUIRE_AUTH_FOR_READS=true`, excluding `/api/health`) require constant-time verified `Authorization: Bearer <token>` or `X-API-Key` (`401 UNAUTHORIZED`). In production (`NODE_ENV=production` or `REQUIRE_ADMIN_AUTH=true`), `/api/admin/*` fails closed with `503 ADMIN_AUTH_NOT_CONFIGURED` if `API_AUTH_TOKEN` is unset (unless `ALLOW_UNAUTHENTICATED_ADMIN=true` is explicitly opted in). Mutating routes enforce per-IP sliding-window rate limits (`429 RATE_LIMITED`; Express derives IP from `req.ip` with opt-in `TRUST_PROXY`, while Cloudflare Edge reads `CF-Connecting-IP`).
- **CORS & Response Headers:** Every API JSON response sets `Content-Type: application/json; charset=utf-8` and defaults to `Cache-Control: no-store`, **except** `GET /api/config` on public deployments which sets `Cache-Control: public, max-age=0, must-revalidate` + `ETag` (`304 Not Modified`) and `Vary: Origin` (when `REQUIRE_AUTH_FOR_READS=true`, `GET /api/config` forces `Cache-Control: private, no-store` and `Vary: Origin, Authorization, X-Api-Key`), and `GET /api/admin/config` which always sets `Cache-Control: private, no-store` + `ETag` (`304 Not Modified`) and `Vary: Origin, Authorization, X-Api-Key`. `CORS_ALLOWED_ORIGIN` accepts a single origin, `*`, or a comma-separated allowlist with dynamic `Origin` matching and `Vary: Origin`, and allows `If-Match` for optimistic config concurrency.
- **Error Envelope (`ApiErrorBody`):** `{ "error": "<human-readable message>", "code": "<MACHINE_CODE>" }`.
- **Persistence:** Zero-config `memory` fallback by default, or normalized `db0` SQL persistence (`7` tables: `app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`) via `node:sqlite` / `pg` / `neon` on Node.js (`DB_DRIVER`, `SQLITE_PATH`, `DATABASE_URL`) and `DB + APP_R2` (`cloudflare-d1+r2`), `DB` (`Cloudflare D1`), `DATABASE_URL` (`Neon`), `APP_R2` (`cloudflare-r2`), or `APP_STATE_KV` on Cloudflare Pages Functions.

---

## Endpoint Catalog

### Public Read-Only Endpoints

| Method & Path | Request Body | Success Status & Shape | Error Codes |
| :--- | :--- | :--- | :--- |
| `OPTIONS /api/*` | — | `204 No Content` (`Allow`, `Access-Control-Allow-*`) | — |
| `HEAD /api/health` | — | `200 OK` (or `503` if storage ping fails; empty body, `Cache-Control: no-store`) | `503`, `500 INTERNAL_ERROR` |
| `GET /api/health` | — | `200` (or `503`) `{ ok, service: 'messenger-clone-api', timestamp }` (minimal public liveness) | `503`, `500 INTERNAL_ERROR` |
| `GET /api/config` | — | `200` `{ config: GlobalAppConfig }` with `ETag` (`304` on `If-None-Match`), `Cache-Control: public, max-age=0, must-revalidate` + `Vary: Origin` (or `private, no-store` + `Vary: Origin, Authorization, X-Api-Key` when `REQUIRE_AUTH_FOR_READS=true`) | `401 UNAUTHORIZED` (when `REQUIRE_AUTH_FOR_READS=true`), `500 INTERNAL_ERROR` |
| `GET /api/chats` | — | `200` `{ chats: ChatItem[], threadsByChatId: Record<number, ThreadItem[]>, profileConfig: ProfileConfig }` | `401 UNAUTHORIZED`, `500 INTERNAL_ERROR` |
| `GET /api/chats/:id/messages` | — | `200` `{ chatId: number, items: ThreadItem[] }` | `400 INVALID_CHAT_ID`, `401 UNAUTHORIZED`, `404 CHAT_NOT_FOUND` |

### Disabled Public Write / Task Paths
- `PATCH /api/config`, `POST /api/chats/profiles`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, `PATCH /api/chats/:id/mute`, and `/api/workspace/tasks*` return `403 ADMIN_ONLY`.

### Admin-Only Endpoints (`/api/admin/*`)

| Method & Path | Request Body | Success Status & Shape | Error Codes |
| :--- | :--- | :--- | :--- |
| `HEAD \| GET /api/admin/health` | — | `200` (or `503`) `{ ok: storageHealthy, service, runtime, storageMode, storageHealthy, timestamp }` (`503` includes `code: 'STORAGE_UNHEALTHY'`, `error`) | `401 UNAUTHORIZED`, `503 STORAGE_UNHEALTHY`, `500 INTERNAL_ERROR` |
| `GET /api/admin/schema` | — | `200` `{ manifests, entryPageIds, trgPageIds, trgRouteIds, defaultGlobalConfig, defaultPagesConfig }` | `401 UNAUTHORIZED`, `500 INTERNAL_ERROR` |
| `GET /api/admin/config` | — | `200` `{ config: GlobalAppConfig, chats: ChatItem[], threadsByChatId: Record<number, ThreadItem[]>, profileConfig: ProfileConfig, configRevision: string }` with `ETag` (`304` on `If-None-Match`), `Cache-Control: private, no-store`, `Vary: Origin, Authorization, X-Api-Key` | `401 UNAUTHORIZED`, `503 ADMIN_AUTH_NOT_CONFIGURED`, `500 INTERNAL_ERROR` |
| `PATCH /api/admin/config` | `PartialGlobalAppConfig` JSON (optional `If-Match: <configRevision>` header) | `200` `{ config: GlobalAppConfig, chats: ChatItem[], profileConfig: ProfileConfig, configRevision: string, unchanged?: true }` (pushes previous config to 10-entry rollback history only when values change; no-op writes return `unchanged: true`) | `400 INVALID_APP_CONFIG`, `400 INVALID_JSON`, `401 UNAUTHORIZED`, `409 CONFIG_REVISION_CONFLICT`, `413`, `415`, `429`, `503` |
| `GET /api/admin/config/history` | — | `200` `{ history: ConfigHistoryEntry[] }` (up to 10 snapshots persisted across SQL & KV) | `401 UNAUTHORIZED`, `500 INTERNAL_ERROR` |
| `POST /api/admin/config/rollback` | `{ id: string }` (strict plain JSON object; optional `If-Match: <configRevision>` header) | `200` `{ config: GlobalAppConfig, chats: ChatItem[], profileConfig: ProfileConfig, restoredFromId: string, history: ConfigHistoryEntry[], configRevision: string }` (syncs `chats`/`profileConfig` atomically) | `400 INVALID_ROLLBACK_ID`, `404 HISTORY_ENTRY_NOT_FOUND`, `401 UNAUTHORIZED`, `409 CONFIG_REVISION_CONFLICT`, `429`, `503` |
| `POST /api/admin/config/reset` | — (optional `If-Match: <configRevision>` header) | `200` `{ config: GlobalAppConfig, chats: ChatItem[], profileConfig: ProfileConfig, configRevision: string }` (syncs `chats`/`profileConfig` atomically) | `401 UNAUTHORIZED`, `409 CONFIG_REVISION_CONFLICT`, `429 RATE_LIMITED`, `503 STORAGE_WRITE_FAILED` |
| `POST /api/admin/chats/profiles` | `{ mode: 'default'\|'auto'\|'builtin', scope?: 'direct'\|'all', seed?: number }` | `200` `{ chats: ChatItem[], profileConfig: ProfileConfig }` | `400 INVALID_PAYLOAD`, `400 INVALID_PROFILE_MODE`, `400 INVALID_PROFILE_SCOPE`, `400 INVALID_SEED`, `401`, `413`, `415`, `429`, `503` |
| `PATCH /api/admin/chats/:id` | Strict allowlist `{ name?: string, isUnread?: boolean, isMuted?: boolean, hasBlueDot?: boolean }` (rejects unknown keys; syncs missed-call `lastMsg` on rename) | `200` `{ chat: ChatItem }` | `400 INVALID_CHAT_ID`, `400 INVALID_CHAT_PATCH`, `401`, `404`, `415`, `429`, `503` |
| `POST /api/admin/chats/:id/messages` | `{ text: string }` (`1..2000` trimmed chars) | `201` `{ item: ThreadItem, chat: ChatItem }` | `400 INVALID_CHAT_ID`, `400 INVALID_MESSAGE`, `401`, `404`, `415`, `429`, `503` |
| `PATCH /api/admin/chats/:id/read` | — | `200` `{ chat: ChatItem }` | `400 INVALID_CHAT_ID`, `401`, `404`, `429`, `503` |
| `PATCH /api/admin/chats/:id/mute` | — | `200` `{ chat: ChatItem }` | `400 INVALID_CHAT_ID`, `401`, `404`, `429`, `503` |
| `DELETE /api/admin/chats/:id/messages/:messageId` | — | `200` `{ deletedId: number, chat: ChatItem, items: ThreadItem[] }` | `400`, `401`, `404`, `429`, `503` |
| `GET /api/admin/tasks` | — | `200` `{ tasks: WorkspaceTask[] }` | `401 UNAUTHORIZED`, `500 INTERNAL_ERROR` |
| `POST /api/admin/tasks` | `{ title: string, linkedChatId?: number, details?: string }` | `201` `{ task: WorkspaceTask }` | `400`, `401`, `415`, `429`, `503` |
| `PATCH /api/admin/tasks/:id` | Optional `{ title?, status?, priority?, details? }` | `200` `{ task: WorkspaceTask }` | `400`, `401`, `404`, `415`, `429`, `503` |
| `DELETE /api/admin/tasks/:id` | — | `200` `{ deletedId: number, tasks: WorkspaceTask[] }` | `400`, `401`, `404`, `429`, `503` |

Unhandled routes matching `/api/*` return `404` `{ error: 'API route not found', code: 'NOT_FOUND' }`.

---

## Profile Endpoint (`POST /api/admin/chats/profiles`) Notes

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
Static SPA HTML, `/assets/*`, `/src/globalAsset/*`, and `/src/pages/*` are served directly from Cloudflare Pages CDN with `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN` (switchable to `Content-Security-Policy: frame-ancestors 'self' <admin-origin>` for cross-origin Admin V2 live preview — see commented block in `public/_headers`), `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and asset-specific `Cache-Control` rules defined in `public/_headers`.
