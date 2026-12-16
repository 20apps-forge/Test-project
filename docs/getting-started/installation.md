# Installation & Package Scripts

The repository is configured with `"type": "module"`, `"private": true`, and tracks exact dependency resolution in `/package-lock.json` (plus `/admin/package-lock.json` for the standalone Admin Control Center V2).

## 1. Install Dependencies

### Using npm (matches `/package-lock.json`)
```bash
npm install
cd admin && npm install
```

> **Note on `package.json` overrides:** `"overrides": { "ws": ">=8.23.0" }` resolves a transitive advisory inside `wrangler > miniflare > ws`. Keep this override intact if regenerating lockfiles.

## 2. Optional `.env` Setup (Node.js Local Server & Build Provisioning)

```bash
cp .env.example .env
```

1. Ensure `.env.example` stays free of secrets and configure optional Node persistence (`DB_DRIVER`, `SQLITE_PATH`, `DATABASE_URL`, `PG_SSL`), security (`API_AUTH_TOKEN`, `CORS_ALLOWED_ORIGIN`, `ADMIN_FRAME_ANCESTORS`), or `PORT=3000` in your local `.env`. Cloudflare Pages uses dashboard/Wrangler bindings (`DB` D1, `APP_R2` R2, `DATABASE_URL` Neon, or `APP_STATE_KV`) or build-time auto-provisioning (`CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`) and works with zero config by default.

## 3. Verified `package.json` Scripts

| Script | Exact Command | Purpose |
| :--- | :--- | :--- |
| `npm run pages:sync` | `tsx scripts/sync-pages.ts` | Scans `src/pages/{entry,trg}/*/` and regenerates `src/generated/pages.*.gen.ts` (alias: `npm run sync:pages`). |
| `npm run cf:provision` | `tsx scripts/cf-auto-provision.ts` | Idempotently provisions/reuses Cloudflare D1 (`messenger-db` + `migrations/0001_initial.sql`) & R2 (`messenger-clone-r2`) during builds when `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are set. |
| `npm run dev` | `tsx server.ts` | Starts Express + Vite middleware dev server on `http://0.0.0.0:3000` (runs `predev` `pages:sync`). |
| `npm start` | `NODE_ENV=production tsx server.ts` | Serves prebuilt `dist/` assets + `/api/*` via Express on port `3000`. |
| `npm run build` | `vite build` | Builds client bundle (`dist/`), runs `prebuild` (`pages:sync && cf:provision`), copies filtered assets from `src/globalAsset/`, strips `dist/assets/aistudio/`. |
| `npm run build:admin` | `npm --prefix admin run build` | Builds standalone Admin Control Center V2 into `admin/dist/`. |
| `npm run build:all` | `npm run build && npm run build:admin` | Builds both Public App (`dist/`) and Admin Control Center V2 (`admin/dist/`). |
| `npm run preview` | `vite preview` | Previews static `dist/` locally (without `/api/*` backend routes). |
| `npm run lint:app` | `tsc --noEmit` | Type-checks `src/` and `server.ts` (excludes `functions/` and `.wrangler/`). |
| `npm run lint:functions` | `tsc -p functions/tsconfig.json --noEmit` | Type-checks `functions/` against `@cloudflare/workers-types`. |
| `npm run lint:admin` | `npm --prefix admin run typecheck` | Type-checks standalone `admin/` against `admin/tsconfig.json`. |
| `npm run lint` | `npm run lint:app && npm run lint:functions && npm run lint:admin` | Runs all 3 TypeScript type checks (after `prelint` `pages:sync`). |
| `npm test` | `tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts' 'scripts/manageApp.test.ts' 'scripts/adminApp.test.ts'` | Runs all **148** unit, SQL, HTTP, Worker, Manage, and Admin V2 tests across **16** test files (after `pretest` `pages:sync` + auto-build of `admin/dist` when missing). |
| `npm run cf:build` | `vite build && wrangler pages functions build --outdir=.wrangler/functions-dist` | Verifies full Cloudflare Pages static + Functions Worker compilation (after `precf:build` `pages:sync && cf:provision`). |
| `npm run cf:build:admin` | `npm --prefix admin run cf:build` | Builds standalone `admin/dist/` for Cloudflare Pages. |
| `npm run cf:build:manage` | `npm --prefix manage run build` | Verifies standalone `manage/` static bundle for Cloudflare Pages. |
| `npm run cf:build:all` | `npm run cf:build && npm run cf:build:admin && npm run cf:build:manage` | Builds all 3 Cloudflare Pages targets (`dist/` + `.wrangler/functions-dist/`, `admin/dist/`, `manage/`). |
| `npm run cf:d1:init` | `wrangler d1 execute messenger-db --local --file=./migrations/0001_initial.sql` | Initializes local Cloudflare D1 SQLite database with the 7-table schema (`cf:d1:init:remote` for `--remote`). |
| `npm run cf:dev` | `wrangler pages dev dist` | Runs local Cloudflare Pages + Functions emulator against `dist/` (`cf:dev:admin` / `cf:dev:manage` for Admin/Manage). |
| `npm run cf:deploy` | `npm run build && wrangler pages deploy dist` | Builds `dist/` and deploys Pages + `functions/` to Cloudflare (`cf:deploy:admin` / `cf:deploy:manage` for Admin/Manage). |
| `npm run clean` | `rm -rf dist admin/dist .wrangler server.js` | Removes generated build artifacts. |

## 4. Security & Lockfile Audit

Verified clean with:
```bash
npm ci --dry-run
npm audit --omit=dev
```
Verified `0` production vulnerabilities across the installed dependency graph (`/package-lock.json` and `/admin/package-lock.json`).
