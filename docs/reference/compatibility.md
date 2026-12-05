# Compatibility & Limitations

---

## 1. Runtime & Toolchain Support Matrix

| Layer | Requirement / Target | Verified Environment |
| :--- | :--- | :--- |
| Node.js | `>=22.12.0` (`engines.node`, `.nvmrc`: `22`) | Tested on Node `v22.23.5` (including built-in `node:sqlite`, `pg`, and `@neondatabase/serverless` persistence adapters). Older Node 18/20 releases are unsupported. |
| Bun | Optional lockfile manager (`bun.lock`) | Tested on Bun `1.4.4` (`--frozen-lockfile --dry-run` + `bun audit`). |
| Cloudflare Pages | `compatibility_date = "2026-11-29"` (`wrangler.toml`, `admin/wrangler.toml`, `manage/wrangler.toml`) | `npm run cf:build:all` compiles the `~407 kB` Worker bundle (`DB` D1 via `migrations/0001_initial.sql`, Neon `DATABASE_URL`, `APP_STATE_KV` with `409 KV_REVISION_CONFLICT`, or `memory`) with `0` `node:` imports and `0` React leaks, plus standalone `admin/dist/` and `manage/`. |
| Browser Engines | Modern ES2022 evergreen browsers (Chromium, Firefox, Safari) | Uses ES2022, `AbortController`, CSS `::-webkit-scrollbar` + Firefox `@supports (-moz-appearance: none)` fallback, and system `"Segoe UI"` font stack fallback. |
| OS Platforms | Linux, macOS, Windows | Verified on Linux (`x86_64`). `Segoe UI` falls back to `system-ui, -apple-system, "Helvetica Neue", sans-serif` on non-Windows OSes. |

---

## 2. Documented Limitations & Current Gaps

1. **Zero-Config Defaults to In-Memory Until Bound:** Without `.env` (`DB_DRIVER` / `SQLITE_PATH` / `DATABASE_URL`) in Node or Cloudflare bindings (`DB` D1, `DATABASE_URL`, or `APP_STATE_KV`), `createApiEngine()` defaults safely to volatile `memory` storage.
2. **Single-Tenant Shared-Secret API Auth (`API_AUTH_TOKEN`):** All `/api/admin/*` endpoints enforce Bearer / `X-Api-Key` token validation (`401 UNAUTHORIZED`) when `API_AUTH_TOKEN` is set, fail closed with `503 ADMIN_AUTH_NOT_CONFIGURED` on Node production (`NODE_ENV=production`) and Cloudflare Pages Workers by default (even in memory mode unless `ALLOW_UNAUTHENTICATED_ADMIN=true` is explicitly set), enforce pre-auth per-IP `429 RATE_LIMITED` throttling, and block legacy public mutation routes with `403 ADMIN_ONLY`. Multi-tenant per-user RBAC ACLs are not included.
3. **Conditional Bi-Directional URL History Synchronization (`allowUrlOverride`):** `?view=&entry=&trg=&chat=` parameters hydrate state on boot and stay synchronized via `window.history.replaceState` + `popstate` when active routes differ from hydrated server defaults (default loads preserve clean `/` URLs so server-side Admin changes apply on reload).
4. **Remote Upstream Dependency for `mode: 'auto'`:** Live profile hydration depends on outbound HTTPS access to `https://randomuser.me/api/`. Restricted environments automatically degrade to `builtin-fallback` within `appConfig.profiles.apiTimeoutMs` (`3000ms` default).
5. **Unverified Remote `cf:deploy`:** Local `cf:build:all`, `cf:d1:init` (`migrations/0001_initial.sql`), Worker unit tests, and local `wrangler pages dev` are verified, while live `wrangler pages deploy` against a remote Cloudflare account requires user Cloudflare credentials.
