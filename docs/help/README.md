# `docs/help/` — Troubleshooting & Technical FAQ

## 1. Why This Directory Exists
`docs/help/` lists verified API/SDK error codes, diagnostic resolutions for common build or runtime issues, and engineering FAQ answers.

## 2. When to Use This Directory
- Interpreting `ApiErrorBody` error codes (`INVALID_APP_CONFIG`, `PAYLOAD_TOO_LARGE`, `TIMEOUT`, etc.).
- Resolving Node version mismatches, `cf:build` errors, or missing static assets in `dist/`.

## 3. Update Instructions
1. Only list error codes, error strings, and fixes directly observed in `src/core/apiEngine.ts`, `src/core/apiClient.ts`, `server.ts`, or `vite.config.ts`.
2. Keep `MANIFEST.md` synchronized with all files inside `docs/help/`.
