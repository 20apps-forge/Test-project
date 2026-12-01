# Troubleshooting & Error Reference

---

## 1. Complete Error Code Reference

### Server & Edge Engine (`src/core/apiEngine.ts`, `server.ts`)
| HTTP Status | `code` | Cause & Fix |
| :--- | :--- | :--- |
| `400` | `INVALID_JSON` | Request body is not valid JSON. Verify `Content-Type: application/json` and JSON formatting. |
| `400` | `INVALID_APP_CONFIG` | `PATCH /api/config` failed `validateAppConfigPatch()`. Check section names (`site`, `routing`, `popup`, `profiles`), valid route IDs, prototype keys, and numeric bounds (`0..120000`, `500..15000`). |
| `400` | `INVALID_PROFILE_MODE` | `POST /api/chats/profiles` requires `mode` in `'default' | 'auto' | 'builtin'`. |
| `400` | `INVALID_PROFILE_SCOPE` | `POST /api/chats/profiles` requires `scope` in `'direct' | 'all'`. |
| `400` | `INVALID_CHAT_ID` | `:id` must be a positive safe integer matching `/^\d+$/`. |
| `400` | `INVALID_MESSAGE` | `text` must be `1..2000` characters after trimming. |
| `400` | `INVALID_TASK_TITLE` | `title` must be `1..200` characters after trimming. |
| `400` | `INVALID_LINKED_CHAT_ID` | Optional `linkedChatId` must be a positive safe integer. |
| `400` | `INVALID_TASK_ID` | Task `:id` must be a positive safe integer. |
| `404` | `CHAT_NOT_FOUND` / `TASK_NOT_FOUND` / `NOT_FOUND` | Unknown resource ID or unregistered `/api/*` endpoint. |
| `413` | `PAYLOAD_TOO_LARGE` | Body exceeds the `100 KB` (`102,400 B`) limit. |
| `500` | `INTERNAL_ERROR` | Unexpected runtime exception caught by `apiEngine` or Express error middleware. |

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
