# Installation & Package Scripts

The repository is configured with `"type": "module"`, `"private": true`, and tracks exact dependency resolution in `/bun.lock`.

## 1. Install Dependencies

### Using Bun (matches `/bun.lock`)
```bash
bun install --frozen-lockfile
```

### Using npm
```bash
npm install
```

> **Note on `package.json` overrides:** `"overrides": { "ws": ">=8.23.0" }` resolves a transitive advisory inside `wrangler > miniflare > ws`. Keep this override intact if regenerating lockfiles.

## 2. Optional `.env` Setup (Node.js Local Server Only)

```bash
cp .env.example .env
```

1. Ensure `.env.example` stays free of secrets and configure optional Node persistence (`DB_DRIVER`, `SQLITE_PATH`, `DATABASE_URL`, `PG_SSL`) or `PORT=3000` in your local `.env`. Cloudflare Pages uses dashboard/Wrangler bindings (`DB` D1, `DATABASE_URL` Neon, or `APP_STATE_KV`) and works with zero config by default.

## 3. Verified `package.json` Scripts

| Script | Exact Command | Purpose |
| :--- | :--- | :--- |
| `npm run dev` | `tsx server.ts` | Starts Express + Vite middleware dev server on `http://0.0.0.0:3000`. |
| `npm start` | `NODE_ENV=production tsx server.ts` | Serves prebuilt `dist/` assets + `/api/*` via Express on port `3000`. |
| `npm run build` | `vite build` | Builds client bundle (`dist/`), copies filtered assets from `src/globalAsset/`, strips `dist/assets/aistudio/`. |
| `npm run preview` | `vite preview` | Previews static `dist/` locally (without `/api/*` backend routes). |
| `npm run lint:app` | `tsc --noEmit` | Type-checks `src/` and `server.ts` (excludes `functions/` and `.wrangler/`). |
| `npm run lint:functions` | `tsc -p functions/tsconfig.json --noEmit` | Type-checks `functions/` against `@cloudflare/workers-types`. |
| `npm run lint` | `npm run lint:app && npm run lint:functions` | Runs both browser/Node and Cloudflare Workers type checks. |
| `npm test` | `tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts'` | Runs all **58** unit, SQL, HTTP, and Worker tests across **13** test files. |
| `npm run cf:build` | `vite build && wrangler pages functions build --outdir=.wrangler/functions-dist` | Verifies full Cloudflare Pages static + Functions Worker compilation. |
| `npm run cf:dev` | `wrangler pages dev dist` | Runs local Cloudflare Pages + Functions emulator against `dist/`. |
| `npm run cf:deploy` | `npm run build && wrangler pages deploy dist` | Builds `dist/` and deploys Pages + `functions/` to Cloudflare (requires Cloudflare auth). |
| `npm run clean` | `rm -rf dist .wrangler server.js` | Removes generated build artifacts. |

## 4. Security & Lockfile Audit

Verified clean with:
```bash
bun install --frozen-lockfile --dry-run
npm ci --dry-run
bun audit
```
Verified `0` vulnerabilities across the installed dependency graph (`package-lock.json` and `bun.lock` both synced).
