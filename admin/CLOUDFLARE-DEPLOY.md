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
npx wrangler pages deploy dist --project-name test-project-admin
```

---

## Cross-Origin API & Auth Setup
1. On the **main public app** (Node.js `.env` or Cloudflare Pages environment variables):
   - Set `API_AUTH_TOKEN` as a secret (`npx wrangler pages secret put API_AUTH_TOKEN`).
   - Set `CORS_ALLOWED_ORIGIN` to your deployed Admin Pages origin (e.g., `https://test-project-admin.pages.dev`) so browser requests from `admin/` to `/api/admin/*` succeed.
2. Never put `API_AUTH_TOKEN` in `VITE_*` variables inside `admin/`. Enter it directly in the Admin V2 login gate (stored in memory only).

## Local Development
- Run standalone dev server on port `3001`:
  ```bash
  cd admin && npm install && npm run dev
  ```
- Or build `admin/dist/` (`cd admin && npm run build`) so the root Express/Vite dev server serves it at `http://localhost:3000/admin`.
