# Deploying `admin/` Control Center V2 to Cloudflare Pages

`admin/` is a standalone **React 19 + Vite 8 + Tailwind CSS v4** sub-application with zero source-code coupling to `src/`.

---

## Option A: Cloudflare Pages Dashboard (Recommended)
1. Create a new Cloudflare Pages project connected to this repository.
2. Configure build settings:
   - **Root directory:** `admin`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Deploy.

## Option B: CLI Deploy (`wrangler`)
```bash
cd admin
npm install
npm run build
npx wrangler pages deploy dist --project-name messenger-clone-admin
```

---

## Cross-Origin API & Auth Setup
1. On the **main public app** (Node.js `.env` or Cloudflare Pages environment variables):
   - Set `API_AUTH_TOKEN` as a secret (`npx wrangler pages secret put API_AUTH_TOKEN`). On Cloudflare Pages Workers (`/functions/api/[[path]].ts`), `/api/admin/*` fails closed by default with `503 ADMIN_AUTH_NOT_CONFIGURED` until `API_AUTH_TOKEN` is configured (even without `NODE_ENV=production`), unless `ALLOW_UNAUTHENTICATED_ADMIN=true` or `REQUIRE_ADMIN_AUTH=false` is explicitly set. Node.js Express enforces the same fail-closed guard when `NODE_ENV=production`.
   - Set `CORS_ALLOWED_ORIGIN` to your deployed Admin Pages origin(s) — comma-separated allowlists are supported (e.g., `https://messenger-clone-admin.pages.dev,http://localhost:3001`) — so browser requests from `admin/` to `/api/admin/*` succeed with dynamic `Vary: Origin`.
   - To enable cross-origin **Live Public Preview** (`LivePreviewPane`) iframe embedding on Node.js Express, set `ADMIN_FRAME_ANCESTORS` to space/comma-separated `http:`/`https:` Admin origins (replaces `X-Frame-Options: SAMEORIGIN` with `Content-Security-Policy: frame-ancestors 'self' <origins>`). On Cloudflare Pages, update the `/*` frame policy in `public/_headers` to emit `Content-Security-Policy: frame-ancestors 'self' https://messenger-clone-admin.pages.dev` instead of `X-Frame-Options: SAMEORIGIN`.
2. Never put `API_AUTH_TOKEN` in `VITE_*` variables inside `admin/`. Enter it directly in the Admin V2 login gate (stored in memory only).

## Local Development & Optional Production `/admin/` Mount
- Run standalone dev server on port `3001`:
  ```bash
  cd admin && npm install && npm run dev
  ```
- Or build `admin/dist/` (`cd admin && npm run build`) so the root **Vite dev server** (`npm run dev`, `NODE_ENV !== 'production'`) serves it at `http://localhost:3000/admin/` (exact `/admin` automatically redirects `302` to `/admin/`). Production Express (`NODE_ENV=production`) disables `/admin/` by default unless `ENABLE_ADMIN_STATIC=true` is set alongside a built `admin/dist/` (or deploy `admin/` independently to Cloudflare Pages).
