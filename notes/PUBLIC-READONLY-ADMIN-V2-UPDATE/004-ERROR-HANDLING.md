# 004 — Error Handling Registry (`PUBLIC-READONLY-ADMIN-V2-UPDATE`)

## 1. Public Read-Only App Error Guards
- **API Offline / Network Error on Boot:** Public app falls back gracefully to `GLOBAL_APP_CONFIG` + `CHAT_LIST` without showing any admin/debug banner or server details.
- **Public Write Attempt (`POST`/`PATCH`/`DELETE` outside `/api/admin/*`):** Backend rejects with `403 ADMIN_ONLY` or `404 NOT_FOUND`.

## 2. Admin V2 Error Guards
- **`304 Not Modified` on `GET /api/config`:** Public clients respect `ETag` cleanly; `admin/` always sends `Cache-Control: no-cache` on admin reads.
- **Rollback Empty / Missing Snapshot ID:** `POST /api/admin/config/rollback` returns `404 SNAPSHOT_NOT_FOUND` cleanly.
- **Iframe Preview Cross-Origin Guard:** If `admin/` is hosted on a different origin than `apiBaseUrl`, preview gracefully falls back to "Open Live App in New Tab" button if framing is restricted.
