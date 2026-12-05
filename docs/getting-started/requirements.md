# System Requirements

All constraints below are verified directly from `package.json`, `.nvmrc`, `.node-version`, `wrangler.toml`, and `node_modules/` metadata.

## Runtime & Build Engines

| Tool / Engine | Required Constraint | Verified Sandbox Version | Source Reference |
| :--- | :--- | :--- | :--- |
| **Node.js** | `>=22.12.0` (`^20.19.0 \|\| >=22.12.0` for Vite 8) | `v22.23.5` | `package.json` (`engines.node`), `.nvmrc`, `.node-version` |
| **npm** (lockfile owner) | Included with Node 22+ (`package-lock.json`) | `10.9.9` | `/package-lock.json`, `/admin/package-lock.json` |
| **TypeScript** | `^7.0.2` | `7.0.2` | `package.json` (`devDependencies`) |
| **Vite** | `^8.3.0` | `8.4.0` | `package.json` (`dependencies`) |
| **Wrangler** | `^4.170.0` (for Cloudflare builds/deploy) | `4.170.0` | `package.json` (`devDependencies`) |

## Operating System & Environment Support

- **Local Development / Node Server (`server.ts`):** Any Linux, macOS, or Windows environment running Node.js `>=22.12.0` (tested on Linux x64).
- **Cloudflare Pages & Functions:** Uses `compatibility_date = "2026-11-29"` in `/wrangler.toml` and Node.js `22` pinned in `/.nvmrc` and `/.node-version` for Cloudflare Pages Git builds.
- **Node-Free Edge API Core:** `src/core/apiEngine.ts` uses only Web Standard APIs (`Request`, `Response`, `Headers`, `URL`, `fetch`, `AbortController`, `TextEncoder`) and compiles into `.wrangler/functions-dist/index.js` with **zero `node:` imports**.
- **Target Web Browsers:** Modern ES2022 browsers supporting ES modules and Tailwind CSS v4 (verified in headless Chromium via Playwright at `1440x900`, `1024x768`, `768x900`, and `390x844`).

## Environment Variables

Defined in `/.env.example` (no secrets required):

| Variable | Default | Required By | Purpose |
| :--- | :--- | :--- | :--- |
| `PORT` | `3000` | `server.ts` (`startServer`) | TCP port bound by the Express server (`0.0.0.0:${PORT}`). Not used on Cloudflare Pages. |
| `NODE_ENV` | `"development"` (unset) | `server.ts` (`startServer`) | When `"production"`, serves prebuilt static files from `dist/` instead of `vite.middlewares` and fails closed on `/api/admin/*` without `API_AUTH_TOKEN`. |
| `DISABLE_HMR` | unset | `vite.config.ts` | When `"true"`, disables Vite HMR and file watching (`watch: null`). |
| `DB_DRIVER`, `SQLITE_PATH`, `DATABASE_URL`, `PG_SSL` | `auto` / unset | `src/core/db/nodeDbAdapter.ts`, `functions/api/[[path]].ts` | Node SQLite/PostgreSQL/Neon and Cloudflare Edge Neon connection settings. |
| `API_AUTH_TOKEN`, `REQUIRE_ADMIN_AUTH`, `ALLOW_UNAUTHENTICATED_ADMIN`, `REQUIRE_AUTH_FOR_READS`, `FORCE_SYNC_ON_READ`, `CORS_ALLOWED_ORIGIN`, `ADMIN_FRAME_ANCESTORS`, `RATE_LIMIT_MAX_MUTATING_PER_MIN` | unset / safe defaults | `server.ts`, `functions/api/[[path]].ts`, `vite.config.ts` | Admin authentication, fail-closed guards, multi-isolate read sync, CORS allowlist, cross-origin live preview CSP, and rate limiting (see [`reference/configuration.md`](../reference/configuration.md)). |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CF_AUTO_PROVISION`, `CF_D1_DATABASE_NAME`, `CF_R2_BUCKET_NAME`, `CF_PAGES_PROJECT_NAME`, `CF_AUTO_PROVISION_REQUIRE_R2` | unset / `messenger-db` / `messenger-storage` / `messenger-clone` | `scripts/cf-auto-provision.ts` | Build-time idempotent Cloudflare D1 + R2 auto-provisioning during `npm run build` / `npm run cf:build` (see [`guides/cloudflare-deployment.md`](../guides/cloudflare-deployment.md)). |
