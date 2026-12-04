# 004 — Error Handling Registry (`ADMIN-CONTROL-PANEL-UPDATE`)

## 1. Existing Backend Error Handling (Verified Live in `src/core/apiEngine.ts`)
- `401 UNAUTHORIZED`: Missing or invalid `API_AUTH_TOKEN` (`timingSafeStringEqual`).
- `429 RATE_LIMITED`: Pre-auth brute-force limiter & per-IP mutating sliding-window limiter.
- `400 INVALID_APP_CONFIG` / `INVALID_CHAT_ID` / `INVALID_TASK_*`: Strict payload & ID validation.
- `413` / `415 UNSUPPORTED_MEDIA_TYPE`: 100 KB body cap and strict `application/json` enforcement.
- `503 STORAGE_WRITE_FAILED`: Fail-closed persistence sync & atomic in-memory rollback on DB/KV errors.

## 2. New Error Guards to Implement (`Phase 01`–`Phase 03`)
| Layer | Error Condition | Expected Handling |
| :--- | :--- | :--- |
| **API (`apiEngine.ts`)** | Unauthenticated `GET /api/admin/*` when `API_AUTH_TOKEN` is set | Always return `401 UNAUTHORIZED` even if `REQUIRE_AUTH_FOR_READS=false`. |
| **API (`apiEngine.ts`)** | `PATCH /api/admin/chats/:id` or `DELETE .../messages/:messageId` with missing ID | Return `404 CHAT_NOT_FOUND` / `404 MESSAGE_NOT_FOUND` (`400` for malformed IDs). |
| **Admin UI (`admin/app.js`)** | Network / CORS / `401` / `429` / `503` response | Show inline dismissible alert banner with exact server `code` + `error` message; on `401`, prompt token re-entry without losing unsaved form state. |
| **Admin UI (`admin/app.js`)** | Invalid JSON in Raw JSON Inspector | Block `Save` with inline line/parse error message before sending `PATCH /api/config`. |
| **Admin UI (`admin/app.js`)** | Unsaved config edits when switching tabs/pages | Prompt confirmation or highlight dirty badge so edits are not silently discarded. |
