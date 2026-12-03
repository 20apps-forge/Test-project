# Build & Release Process

Supported release paths for **`messenger-clone`**.

---

## 1. Pre-Release Quality Gate

Run and verify every step locally before shipping:

```bash
bun install --frozen-lockfile --dry-run
bun audit
npm run lint
npm test
npm run cf:build
```

Expected verified outputs:
- `npm run lint`: `0` TypeScript errors across root app and `functions/tsconfig.json`.
- `npm test`: `58 / 58` passing across `13` test files.
- `npm run cf:build`: clean `dist/` (`vite build` + `copy-unbundled-src-assets` pruning `.ts`/`.gitkeep`/`assets/aistudio`) and compiled Worker bundle in `.wrangler/functions-dist`.

---

## 2. Target Deployment Models

### A. Cloudflare Pages & Functions
1. Build command for Cloudflare Pages dashboard: `npm run build` (Cloudflare Pages automatically compiles `functions/api/[[path]].ts` alongside `dist/`).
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
Serves `dist/` statically with Express `/api/*` endpoints and wildcard SPA fallback on `0.0.0.0:${PORT:-3000}`.
