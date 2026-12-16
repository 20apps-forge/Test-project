# Deploying `admin/` Control Center V2 to Cloudflare Pages

`admin/` is a standalone **React 19 + Vite 8 + Tailwind CSS v4** sub-application with zero source-code coupling to `src/`.

---

## Option A: Cloudflare Pages Dashboard (Recommended)
1. Create a new Cloudflare Pages project connected to this repository.
2. Configure build settings:
   - **Root directory:** `admin`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Deploy. *(Only `admin/wrangler.template.toml` is tracked and `admin/wrangler.toml` is gitignored so Cloudflare Pages Pre-build never enters Wrangler BETA mode or wipes Dashboard `VITE_API_BASE_URL`.)*

## Option B: CLI Deploy (`wrangler`)
From the repository root:
```bash
npm run cf:build:admin
npm run cf:deploy:admin
# Or preview locally on port 3001:
npm run cf:dev:admin
```
Or directly inside `admin/`:
```bash
cd admin
npm install
npm run cf:deploy
```

---

## Cross-Origin API & Auth Setup
1. On the **main public app** (Node.js `.env` or Cloudflare Pages environment variables):
   - Set `API_AUTH_TOKEN` as a secret (`npx wrangler pages secret put API_AUTH_TOKEN`). On Cloudflare Pages Workers (`/functions/api/[[path]].ts`), `/api/admin/*` fails closed by default with `503 ADMIN_AUTH_NOT_CONFIGURED` until `API_AUTH_TOKEN` is configured (even without `NODE_ENV=production`), unless `ALLOW_UNAUTHENTICATED_ADMIN=true` or `REQUIRE_ADMIN_AUTH=false` is explicitly set. Node.js Express enforces the same fail-closed guard when `NODE_ENV=production`.
   - Set `CORS_ALLOWED_ORIGIN` to your deployed Admin Pages origin(s) — comma-separated allowlists are supported (e.g., `https://messenger-clone-admin.pages.dev,http://localhost:3001`) — so browser requests from `admin/` to `/api/admin/*` succeed with dynamic `Vary: Origin`.
   - To enable cross-origin **Live Public Preview** (`LivePreviewPane`) iframe embedding on either Node.js Express OR Cloudflare Pages, set `ADMIN_FRAME_ANCESTORS` to space/comma-separated `http:`/`https:` Admin origins (e.g., `ADMIN_FRAME_ANCESTORS="https://messenger-clone-admin.pages.dev"`). During `vite build`, `vite.config.ts` automatically replaces `X-Frame-Options: SAMEORIGIN` in `dist/_headers` with `Content-Security-Policy: frame-ancestors 'self' <origins>`.
2. On the **`admin/` Cloudflare Pages project** (optional non-secret build variable, documented in `admin/.env.example`):
   - Set `VITE_API_BASE_URL=https://messenger-clone.pages.dev` to pre-fill the Public API URL field on the login gate when `sessionStorage` and `localStorage` have no saved URL.
   - Never put `API_AUTH_TOKEN` in `VITE_*` variables inside `admin/`. Enter it directly in the Admin V2 login gate (stored only in active-tab browser `sessionStorage` under `'admin-v2-session'`, never persisted to `localStorage` or bundled in `VITE_*`).

## Local Development & Optional Production `/admin/` Mount
- Run standalone dev server on port `3001`:
  ```bash
  cd admin && npm install && npm run dev
  ```
- Or build `admin/dist/` (`cd admin && npm run build`) so the root **Vite dev server** (`npm run dev`, `NODE_ENV !== 'production'`) serves it at `http://localhost:3000/admin/` (exact `/admin` automatically redirects `302` to `/admin/`). Production Express (`NODE_ENV=production`) disables `/admin/` by default unless `ENABLE_ADMIN_STATIC=true` is set alongside a built `admin/dist/` (or deploy `admin/` independently to Cloudflare Pages).
