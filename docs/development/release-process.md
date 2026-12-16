# Build & Release Process

Supported release paths for **`messenger-clone`**.

---

## 1. Pre-Release Quality Gate

Run and verify every step locally before shipping:

```bash
npm run pages:sync
npm audit --omit=dev
npm run lint
npm test
npm run cf:build
```

Expected verified outputs:
- `npm run pages:sync`: regenerates `src/generated/pages.{manifest,ui}.gen.ts` (`2 entry + 2 trg` built-in pages).
- `npm audit --omit=dev`: `0` production dependency vulnerabilities.
- `npm run lint`: `0` TypeScript errors across root app (`lint:app`), `functions/tsconfig.json` (`lint:functions`), and `admin/` (`lint:admin`).
- `npm test`: `148 / 148` passing across `16` test files (including `scripts/manageApp.test.ts` and `scripts/adminApp.test.ts`).
- `npm run cf:build`: clean `dist/` (`vite build` + `copy-unbundled-src-assets` pruning `.ts`/`.gitkeep`/`assets/aistudio`, zero `manage/` output) and compiled Worker bundle in `.wrangler/functions-dist`.

---

## 2. Target Deployment Models

### A. Cloudflare Pages & Functions
1. Build command for Cloudflare Pages dashboard: `npm run build` (runs `prebuild` `npm run pages:sync && npm run cf:provision` automatically; when `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are set, `cf:provision` idempotently provisions/reuses D1 `messenger-db` + `migrations/0001_initial.sql` and R2 `messenger-clone-r2`, and Cloudflare Pages compiles `functions/api/[[path]].ts` alongside `dist/`).
2. Build output directory: `dist` (configured in `wrangler.toml`: `pages_build_output_dir = "dist"`).
3. Node.js build image version: `22` (`.nvmrc` / `.node-version`).
4. CLI deployment (requires authenticated Cloudflare Wrangler session):
   ```bash
   npm run cf:deploy
   ```
   *(Note: Live remote `wrangler pages deploy` requires account credentials and is not run automatically inside local sandboxes.)*

### B. Node.js Server (`server.ts`)
```bash
npm run build
npm start
```
`tsx` is declared in runtime `dependencies` so `npm ci --omit=dev && npm start` runs cleanly in production. Serves `dist/` statically (`/assets/*` immutable, `dist/index.html` `no-store`) with Express `/api/*` endpoints and wildcard SPA fallback on `0.0.0.0:${PORT:-3000}`.
