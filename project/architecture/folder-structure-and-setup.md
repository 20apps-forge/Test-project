# Folder Structure, Environment & Build Setup

## 1. Complete Workspace File Map (Verified)

- `/` (Root)
  - `README.md` — GitHub & SEO-friendly project overview, step-by-step installation, local setup, and 3-project Cloudflare Pages deployment guide.
  - `CLOUDFLARE-DEPLOY.md` — Downloadable A–Z step-by-step Cloudflare Pages & Functions build, Auto-D1/R2 provisioning, and 3-project deployment manual.
  - `LICENSE` — Open-source MIT License.
  - `server.ts` — Single-origin Node.js HTTP + Express adapter delegating `/api/*` to shared `createApiEngine` + `resolveNodePersistence()` + `vite.middlewares` in dev or `dist/` static files in production on port `3000`.
  - `server.test.ts` — HTTP & SQL integration tests (`26` tests) for `/api/health` & `/api/admin/health` (`GET` & `HEAD`, `storageMode`), `OPTIONS`, `ETag`/`304`, `/api/admin/*` CRUD + rollback + config history, `403 ADMIN_ONLY` legacy locks, `ReadableStream` >100 KB early abort, pre-auth brute-force `429`, `ENABLE_ADMIN_STATIC=true`, `resolveNodePersistence()`, and cold-restart SQLite persistence.
  - `wrangler.template.toml` — Tracked Cloudflare Pages template (`pages_build_output_dir = "dist"`, `compatibility_date = "2026-11-29"`, commented optional `[[d1_databases]]` `DB` + `migrations/0001_initial.sql` init command, `[[r2_buckets]]` `APP_R2`, `[[kv_namespaces]]` `APP_STATE_KV`, and `CF-AUTO-PROVISION` marker block). `/wrangler.toml` is gitignored and generated dynamically by `scripts/cf-auto-provision.ts` only when `CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` are set so Cloudflare Pages Pre-build never wipes setup-wizard environment variables.
  - `migrations/0001_initial.sql` — Checked-in Cloudflare D1 SQLite initial schema (`7` tables matching `src/core/db/schema.ts` 1:1).
  - `.nvmrc` & `.node-version` — Pinned Node.js `22.12.0` runtime alignment for CI/local tooling.
  - `package.json` & `package-lock.json` — Scripts (`pages:sync`, `cf:provision`, `dev`, `start`, `build`, `build:admin`, `build:all`, `preview`, `clean`, `lint`, `lint:app`, `lint:functions`, `lint:admin`, `test`, `cf:build`, `cf:build:all`, `cf:d1:init`, `cf:dev`, `cf:deploy`), `engines.node: >=22.12.0`, `db0`/`pg`/`@neondatabase/serverless`, and canonical npm lockfile.
  - `vite.config.ts` — Vite 8 React + `@tailwindcss/vite` config + deployable `src/assets` copy hook + `dist/assets/aistudio` cleanup + build-time `ADMIN_FRAME_ANCESTORS` CSP transform (`parseBuildFrameAncestors`, `applyFrameAncestorsToHeaders`) + vendor chunk splitting.
  - `tsconfig.json` — TypeScript `ES2022` bundler config excluding `functions/` and `.wrangler/` (`noEmit: true`).
  - `index.html` — Root HTML document (`Messenger Clone`, OpenGraph & Twitter meta tags) loading `/src/main.tsx`.
  - `metadata.json` — Applet metadata (`name: "Messenger Clone"`).
  - `.env.example` — Documents optional local `PORT=3000`, Node DB settings (`DB_DRIVER`, `SQLITE_PATH`, `DATABASE_URL`, `PG_SSL`), security/CORS/CSP settings (`API_AUTH_TOKEN`, `CORS_ALLOWED_ORIGIN`, `ADMIN_FRAME_ANCESTORS`), and Cloudflare D1/R2 build auto-provisioning settings (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CF_*`) with no secrets committed.
  - `AGENTS.md` — Mandatory rules for `notes/`, `project/`, `docs/`, `README.md`, and `MANIFEST.md`.
  - `docs/` — Universal Developer Documentation Suite (`getting-started/`, `guides/`, `api/`, `architecture/`, `reference/`, `development/`, `help/`, `coverage-and-qa-report.md`).
  - `project/` — Permanent engineering architecture, module inventory, and changelog reference.
  - `notes/` — Development-time baseline freezes, audits, roadmaps (`CLOUDFLARE-PAGES-FUNCTIONS-DEPLOY-UPDATE/`, `PRODUCTION-HARDENING-029-UPDATE/`, etc.), and phase logs.
- `functions/` (Cloudflare Pages Functions)
  - `tsconfig.json` — Isolated TypeScript config with `@cloudflare/workers-types` and `jsx: "react-jsx"` (`noEmit: true`).
  - `api/[[path]].ts` — Catch-all Cloudflare Pages `/api/*` adapter (`onRequest`, `createPagesApiHandler`) resolving `DB + APP_R2 -> DB -> DATABASE_URL -> APP_R2 -> APP_STATE_KV -> memory`.
  - `api/edgeDbAdapter.ts` — Zero-Node `db0` Edge adapter (`createD1Persistence`, `createNeonPersistence`, `isD1DatabaseLike`, `isValidPostgresConnectionUrl`).
  - `api/r2StateStore.ts` — Zero-Node Cloudflare R2 persistence adapter (`createR2StateStore`, `createD1WithR2BackupPersistence`, `isR2BucketLike`, `R2RevisionConflictError`) supporting `cloudflare-r2` standalone and `cloudflare-d1+r2` dual primary-D1 + R2 mirror/failover.
  - `api/kvStateStore.ts` — Safe KV persistence adapter (`createKvStateStore`, `isKvNamespaceLike`, `KvRevisionConflictError`) with `_kvRev` optimistic concurrency guards and shape validation.
  - `api/cloudflareApi.test.ts` — Pages Function API test suite (`21` tests) covering `OPTIONS`, `HEAD /api/health`, `storageMode`, cross-isolate D1 SQL, `cloudflare-d1+r2` dual mode + nested `(d1, r2)` WeakMap switching, `cloudflare-r2` standalone mode (`409 KV_REVISION_CONFLICT`), `APP_STATE_KV` state persistence (`pages`), `409 KV_REVISION_CONFLICT`, `migrations/0001_initial.sql` D1 schema parity, `scripts/cf-auto-provision.ts` idempotent `POST /r2/buckets` + Pages `GET`-Merge-`PATCH` + failure warnings + `wrangler.template.toml` dynamic generation + `CF_PAGES_URL` auto-detection, `scripts/cf-d1-init.ts` local D1 init plan, `.env` quote sanitization (`API_AUTH_TOKEN`, `CORS_ALLOWED_ORIGIN`, `DATABASE_URL`, `ADMIN_FRAME_ANCESTORS`), `public/_headers` CSP transform, Neon/KV precedence, and corrupt/throwing DB/KV degradation.
- `scripts/`
  - `sync-pages.ts` — Page manifest scanner, validator, and codegen CLI (`npm run pages:sync`).
  - `cf-auto-provision.ts` — Build-time idempotent Cloudflare D1 (`messenger-db` + `migrations/0001_initial.sql`) & R2 (`messenger-clone-r2` via `POST /r2/buckets`) auto-provisioner (`npm run cf:provision`, `resolvePagesProjectName`, `injectWranglerBindings`, `runCloudflareAutoProvision`) with Pages `GET`-Merge-`PATCH` preservation and non-fatal warning logs.
  - `cf-d1-init.ts` — Local Cloudflare D1 migration helper (`npm run cf:d1:init`, `resolveLocalD1InitPlan`, `runLocalD1Init`) generating an ephemeral `.wrangler/local-d1-init.toml` with `--persist-to .wrangler/state` when root `wrangler.toml` is absent.
  - `manageApp.test.ts` & `adminApp.test.ts` — Automated test suites for `manage/` (`14` tests) and standalone `admin/` (`10` tests).
- `admin/` — Standalone React 19 + Vite 8 + Tailwind CSS v4 Admin Control Center V2 (`admin/src/**`, `admin/wrangler.template.toml`, `admin/CLOUDFLARE-DEPLOY.md`; `admin/wrangler.toml` gitignored).
- `manage/` — Dev-only & standalone Cloudflare Pages Page Package Manager (`manage/app.js`, `manage/zip.js`, `manage/wrangler.template.toml`, `manage/CLOUDFLARE-DEPLOY.md`; `manage/wrangler.toml` gitignored).
- `public/`
  - `_routes.json` — Cloudflare Pages routing (`include: ["/api/*"]`, `exclude: []`).
  - `_headers` — Security headers (`X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`) and `Cache-Control` rules (`no-store` on `/`, `/index.html`, `/api/*`; `immutable` on `/assets/*`; `max-age=86400` on `/src/{assets,globalAsset,pages}/*`).
  - `assets/aistudio/msg_9769a4b7.html` — Preserved original HTML import reference (excluded from production `dist/`).
- `src/`
  - `main.tsx` — Mounts `<ErrorBoundary><App /></ErrorBoundary>` into `#root`.
  - `App.tsx` — Root orchestrator connecting `workspaceReducer`, API hydration via `apiClient.ts`, `Escape` keyboard handler, timed auto target routing, `EntryPageRenderer`, `SupportPage`, `WindowsLightPage`, and `EntryPopup`.
  - `App.Config.ts` & `App.Config.test.ts` — Central configuration (`GLOBAL_APP_CONFIG`, `pages`, `routing.autoTrgRouting`, `routing.autoTrgRoutingDelayMs`, `validateAppConfigPatch`, `resolveGlobalAppConfig`).
  - `index.css` — `@import "tailwindcss";`, `@theme` tokens (`--color-fb-bg: #f0f2f5`, `--color-fb-active: #ebf5ff`, `--color-call-accent: #8b5cf6`), and custom scrollbar styles.
  - `components/shared/` — Cross-page resilience and layout wrappers (`ErrorBoundary.tsx`, `MainLayout.tsx`, `index.ts`).
  - `components/entryPages/` — Page-isolated UI/layout/sections (`ChatsPage/{layout,sections,ui,entryPopup.tsx,page.config.tsx}`, `InstagramEntryPage/{layout,sections,ui,entryPopup.tsx,page.config.tsx}`, `index.ts`).
  - `components/trgpages/` — Page-isolated target components (`SupportPage/{layout,sections,ui,trgPopup.tsx,trgPopup.test.ts,page.config.tsx}`, `windowsLight/{backgroundResolver.ts,trgPopup.tsx,sections/,page.config.tsx,windowsLight.test.ts}`, `index.ts`) + `components/pageConfig.test.ts`.
  - `core/` — Client/shared engine & SQL persistence (`apiEngine.ts`, `pageManifest.ts`, `pageManifest.test.ts`, `db/{schema,sqlStateStore,nodeDbAdapter,sqlStateStore.test}.ts`, `engine/{README.md,MANIFEST.md,index.ts,_template/}`, `apiClient.ts`, `apiClient.test.ts`, `config.ts`, `keyboard.ts`, `workspaceStore.ts`, `workspaceStore.test.ts`).
  - `data/` — Conversation & timeline datasets, selectors, and pure USA girls profile generator (`mockChats.ts`, `mockChats.test.ts`, `profileGenerator.ts`, `profileGenerator.test.ts`).
  - `pages/{entry,trg}/` & `generated/` — Self-contained page packages (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`) and auto-generated `pages.{manifest,ui}.gen.ts`.
  - `entryPages/` — Compatibility re-export shims for provider entry surfaces (`ChatsPage.tsx`, `InstagramEntryPage.tsx`, `index.ts`).
  - `trgpages/` — Compatibility re-export shims for target UI views (`SupportPage.tsx`, `windowsLight.tsx`, `index.ts`).
  - `globalAsset/` — Centralized page media directories (`entryPages/...`, `trgpages/{SupportPage,windowsLight}/{photos,videos,audio}`, plus `ChatsPage/photos/avatars/girl-{01..12}.jpg`) + typed registry (`index.ts`, `globalAsset.test.ts`).
  - `trgCore/` — Target page routing controller (`trgRouting.ts`, `TrgPageRenderer.tsx`, `trgRouting.test.ts`).
  - `runner/` — Entry provider routing + entry popup controller (`entryRouting.tsx`, `entryPopup.tsx`, `entryRouting.test.ts`, `index.ts`).

---

## 2. How Setup & Runtime Work

| Command | Underlying Action | Where Configured | Purpose |
| :--- | :--- | :--- | :--- |
| `npm run cf:provision` | `tsx scripts/cf-auto-provision.ts` | `/package.json` line 12 | Idempotently provisions/reuses Cloudflare D1 (`messenger-db` + `migrations/0001_initial.sql`) & R2 (`messenger-clone-r2`) and dynamically generates `/wrangler.toml` from `/wrangler.template.toml` during builds when `CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` are set. |
| `npm run dev` | `tsx server.ts` | `/package.json` line 14 | Starts Express API + Vite dev middleware on `http://0.0.0.0:3000`. |
| `npm run build` | `vite build` | `/package.json` line 17 | Bundles frontend React app into `dist/` (runs `prebuild` `pages:sync && cf:provision`). |
| `npm start` | `NODE_ENV=production tsx server.ts` | `/package.json` line 15 | Serves `/api/*` + compiled static `dist/index.html` on port `3000`. |
| `npm run lint` | `tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit` + `npm --prefix admin run typecheck` | `/package.json` lines 21–25 | Runs strict TypeScript typechecking across app, Cloudflare `functions/`, and `admin/`. |
| `npm test` | `tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts' 'scripts/manageApp.test.ts' 'scripts/adminApp.test.ts'` | `/package.json` line 28 | Executes all `16` `.test.ts` unit, SQL, HTTP, Admin V2, Manage, and Cloudflare Worker test suites (`138` tests). |
| `npm run cf:build` | `vite build && wrangler pages functions build --outdir=.wrangler/functions-dist` | `/package.json` line 30 | Produces production `dist/` assets + zero-Node Cloudflare Worker bundle (runs `precf:build` `pages:sync && cf:provision`). |
| `npm run cf:build:all` | `npm run cf:build && npm run cf:build:admin && npm run cf:build:manage` | `/package.json` line 39 | Builds all 3 Cloudflare Pages surfaces (`dist/` + `.wrangler/functions-dist/`, `admin/dist/`, and `manage/`). |
| `npm run cf:d1:init` | `tsx scripts/cf-d1-init.ts` | `/package.json` line 40 | Initializes local Cloudflare D1 SQLite database (`.wrangler/state/v3/d1`) with the 7-table schema from `migrations/0001_initial.sql`, even when root `wrangler.toml` is absent. |
| `npm run cf:dev` | `wrangler pages dev dist` | `/package.json` line 31 | Runs local Cloudflare Pages + Functions preview against `dist/` (use `cf:dev:admin` / `cf:dev:manage` for Admin/Manage). |
