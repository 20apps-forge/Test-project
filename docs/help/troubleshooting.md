# Troubleshooting & Error Reference

---

## 1. Complete Error Code Reference

### Server & Edge Engine (`src/core/apiEngine.ts`, `server.ts`)
| HTTP Status | `code` | Cause & Fix |
| :--- | :--- | :--- |
| `400` | `INVALID_JSON` | Request body is not valid JSON or not a JSON object. Verify `Content-Type: application/json` and JSON formatting. |
| `400` | `INVALID_PAYLOAD` | Request body contains unknown/unsupported fields or invalid field types on `/api/admin/*` routes. |
| `400` | `INVALID_APP_CONFIG` | `PATCH /api/admin/config` failed `validateAppConfigPatch()`. Check section names (`site`, `routing`, `popup`, `profiles`, `pages`), valid route IDs, prototype keys, and numeric bounds (`0..120000`, `500..60000`). |
| `400` | `INVALID_PROFILE_MODE` | `POST /api/admin/chats/profiles` requires `mode` in `'default' \| 'auto' \| 'builtin'`. |
| `400` | `INVALID_PROFILE_SCOPE` | `POST /api/admin/chats/profiles` requires `scope` in `'direct' \| 'all'`. |
| `400` | `INVALID_CHAT_ID` | `:id` must be a positive safe integer matching `/^\d+$/`. |
| `400` | `INVALID_MESSAGE` | `text` must be `1..2000` characters after trimming. |
| `400` | `INVALID_TASK_TITLE` / `INVALID_TASK_DETAILS` | `title` must be `1..200` characters after trimming; optional `details` must be a string up to `1000` characters (or `null` to clear). |
| `400` | `INVALID_LINKED_CHAT_ID` | Optional `linkedChatId` must be a positive safe integer. |
| `400` | `INVALID_TASK_ID` | Task `:id` must be a positive safe integer. |
| `401` | `UNAUTHORIZED` | Missing or invalid `Authorization: Bearer <API_AUTH_TOKEN>` (or `X-Api-Key`) header on protected `/api/admin/*` (or read-protected `/api/*`) routes. |
| `403` | `ADMIN_ONLY` | Attempted a write or task operation on a legacy public `/api/*` endpoint. Use the corresponding `/api/admin/*` endpoint instead. |
| `404` | `CHAT_NOT_FOUND` / `MESSAGE_NOT_FOUND` / `TASK_NOT_FOUND` / `HISTORY_ENTRY_NOT_FOUND` / `NOT_FOUND` | Unknown resource ID, rollback history entry ID, or unregistered `/api/*` endpoint. |
| `409` | `KV_REVISION_CONFLICT` | Concurrent write conflict detected by `_kvRev` (`APP_STATE_KV`) or `_r2Rev` (`APP_R2`) optimistic concurrency control. Re-fetch latest state and retry. |
| `413` | `PAYLOAD_TOO_LARGE` | Body exceeds the `100 KB` (`102,400 B`) limit. |
| `429` | `RATE_LIMITED` | Too many mutating requests or repeated auth failures from the same IP. Respect the `Retry-After` response header. |
| `500` | `INTERNAL_ERROR` | Unexpected runtime exception caught by `apiEngine` or Express error middleware. |
| `503` | `ADMIN_AUTH_NOT_CONFIGURED` | Production Node (`NODE_ENV=production`) or Cloudflare Pages deployment (`REQUIRE_ADMIN_AUTH=true` by default on Edge Workers) has no `API_AUTH_TOKEN` configured. Set `API_AUTH_TOKEN` (or `ALLOW_UNAUTHENTICATED_ADMIN=true` only for isolated testing). |
| `503` | `STORAGE_INIT_FAILED` / `STORAGE_WRITE_FAILED` / `STORAGE_UNAVAILABLE` | Persistent database initialization, pre-write sync, persistence write, or health ping failed (fail-closed; no silent fallback to volatile memory). |

### Client SDK (`src/core/apiClient.ts`)
| `code` | Meaning | Resolution |
| :--- | :--- | :--- |
| `TIMEOUT` | Request exceeded `DEFAULT_TIMEOUT_MS` (`8000ms`). | Check server/Worker responsiveness and retry. |
| `NETWORK_ERROR` | `fetch` failed (offline or server down). | Confirm Express (`npm run dev`) or Wrangler (`npm run cf:dev`) is running. |
| `EMPTY_RESPONSE` | Server responded `2xx` with empty/non-JSON body. | Verify `/api/*` routing isn't hitting an HTML SPA fallback. |
| `HTTP_ERROR` | Non-`2xx` response without structured `ApiErrorBody.code`. | Inspect HTTP status and proxy configuration. |

---

## 2. Common Build & Runtime Issues

- **Vite Engine Failure on Startup:** Verify `node -v` is `>=22.12.0` (`.nvmrc` specifies `22`).
- **`wrangler pages functions build` Fails with `node:` Error:** Ensure `src/core/apiEngine.ts` and its imports (`src/App.Config.ts`, `src/core/config.ts`, `src/data/*`, `src/globalAsset/index.ts`) contain zero Node.js built-in modules.
- **UI Changes Don't Auto-Refresh in Dev:** `DISABLE_HMR=true` intentionally disables HMR and `vite.config.ts` watching. Restart the dev server (`npm run dev`) to serve updated modules.
- **`ChatsEntryPopup` Does Not Close on Backdrop Click:** Intended behavior (`src/components/entryPages/ChatsPage/entryPopup.tsx`); use `Accept`, `Ignore`, `×`, or `Escape`.
