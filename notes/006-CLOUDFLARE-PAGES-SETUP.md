# 006 — Cloudflare Pages & Functions Setup (Scope Lock & Forensic Audit Plan)

**Created:** 2026-12-01T11:56:00-08:00  
**Reference Baseline:** `notes/BASELINE/04_FULL_FORENSIC_BASELINE_FREEZE.md`  
**Status:** Completed & Forensically Audited (2026-12-01T12:03:00-08:00)

---

## 1. Scope Lock (Exact Requested Changes)
Prepare the repository for clean, zero-error production builds and deployments on **Cloudflare Pages & Cloudflare Pages Functions**, keeping the existing AI Studio / Express local server (`server.ts` on port `3000`) 100% intact.

### Completed Artifacts
1. **Shared Web-Standard API Engine (`/src/core/apiEngine.ts`)** — Zero-Node-dependency Web Standard (`Request`/`Response`) engine handling all `/api/*` routes, shared by both `/server.ts` and `/functions/api/[[path]].ts`.
2. **Compact Cloudflare Pages & Functions Setup**
   - `/functions/api/[[path]].ts` — Single catch-all Cloudflare Pages Function (`onRequest` + testable `createPagesApiHandler`).
   - `/functions/tsconfig.json` — Dedicated Workers TypeScript config (`@cloudflare/workers-types`).
   - `/functions/api/cloudflareApi.test.ts` — Unit tests covering all `/api/*` endpoints, fallback, invalid JSON (`400`), oversized payload (`413`), invalid ID (`400`), and `404`.
   - `/wrangler.toml` — `name = "messenger-clone"`, `compatibility_date = "2026-11-29"`, `pages_build_output_dir = "dist"`.
   - `/public/_routes.json` — Scopes Pages Functions strictly to `["/api/*"]`.
   - `/public/_headers` — Security & caching headers (`nosniff`, `Referrer-Policy`, immutable `/assets/*`, `no-store` `/api/*`; iframe-safe).
   - `/.nvmrc` & `/.node-version` — Pinned to Node `22`.
   - `/.env.example` & `/.gitignore` — Clean env template + `.wrangler/` and `.dev.vars` ignores.
3. **Build, Package & Lockfile Hygiene (`/package.json`, `/bun.lock`, `/vite.config.ts`, `/tsconfig.json`)**
   - Added `engines.node: ">=22.12.0"`, `@cloudflare/workers-types`, `wrangler`, `"overrides": { "ws": ">=8.23.0" }`, and Cloudflare scripts (`cf:build`, `cf:dev`, `cf:deploy`, `lint:app`, `lint:functions`, quoted-glob `test`).
   - Moved `tailwindcss` into `dependencies`; removed unused/conflicting `@google/genai`, `motion`, `autoprefixer`, `esbuild`; resynced `bun.lock`.
   - Replaced Vite `__dirname` with `fileURLToPath`, filtered `.ts`/`.tsx`/`.gitkeep` out of `dist/src/globalAsset/`, excluded `dist/assets/aistudio/` (leaving `public/assets/aistudio/` untouched), and split vendor chunks under `500 kB`.

### Post-Setup Forensic Audit Results
- **TypeScript Lint (`npm run lint`):** `0` errors across both root (`tsc --noEmit`) and Workers (`tsc -p functions/tsconfig.json --noEmit`).
- **Automated Tests (`npm test`):** `41 / 41` passing across `11` test files (`src/**/*.test.ts`, `server.test.ts`, `functions/**/*.test.ts`).
- **Frozen Lockfile & Audit:** `bun install --frozen-lockfile --dry-run` passed (`6ms`); `bun audit` reported `0` vulnerabilities across `291` packages.
- **Cloudflare Build (`npm run cf:build`):**
  - `vite build`: `0` errors, `0` warnings (`479ms`, `22` files in `dist/`, `0` leaked `.ts`/`.gitkeep`/`aistudio` files, largest JS chunk `404.37 kB`).
  - `wrangler pages functions build`: `✨ Compiled Worker successfully` (`61,623 B`, `0` `node:` imports).
- **Live Probes:** Compiled Worker (`CF_WORKER`) passed `/api/health` (`200`) and `/api/unknown` (`404`); `NODE_ENV=production` Express server passed `8 / 8` routes.

### Cloudflare Pages Dashboard Build Settings
- **Framework preset:** Vite (or None)
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Node.js version:** `22` (auto-detected via `.nvmrc` / `.node-version`)
- **Functions directory:** `functions/` (auto-detected by Cloudflare Pages)
