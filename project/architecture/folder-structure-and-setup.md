# Folder Structure, Environment & Build Setup

## 1. Complete Workspace File Map (Verified)

- `/` (Root)
  - `README.md` — GitHub & SEO-friendly project overview, quick start, feature matrix, and documentation links.
  - `LICENSE` — Open-source MIT License.
  - `server.ts` — Single-origin Node.js HTTP + Express adapter delegating `/api/*` to shared `createApiEngine` + `resolveNodePersistence()` + `vite.middlewares` in dev or `dist/` static files in production on port `3000`.
  - `server.test.ts` — HTTP & SQL integration tests (`11` tests) for `/api/health` (`GET` & `HEAD`, `storageMode`), `OPTIONS`, `/api/config` (`pages` persistence & `400` validation), `/api/chats`, `/api/chats/:id/messages`, `/api/chats/:id/read`, `/api/chats/:id/mute`, `/api/workspace/tasks`, `resolveNodePersistence()`, cold-restart SQLite persistence, and JSON validation/404 handling.
  - `wrangler.toml` — Cloudflare Pages config (`pages_build_output_dir = "dist"`, `compatibility_date = "2026-11-29"`, commented optional `[[d1_databases]]` `DB` + `migrations/0001_initial.sql` init command & `[[kv_namespaces]]` `APP_STATE_KV` binding guides).
  - `migrations/0001_initial.sql` — Checked-in Cloudflare D1 SQLite initial schema (`7` tables matching `src/core/db/schema.ts` 1:1).
  - `.nvmrc` & `.node-version` — Pinned Node.js `22.12.0` runtime alignment for CI/local tooling.
  - `package.json`, `package-lock.json`, & `bun.lock` — Scripts (`dev`, `start`, `build`, `preview`, `clean`, `lint`, `lint:app`, `lint:functions`, `test`, `cf:build`, `cf:dev`, `cf:deploy`), `engines.node: >=22.12.0`, `db0`/`pg`/`@neondatabase/serverless`, and dual npm/Bun CI lockfiles.
  - `vite.config.ts` — Vite 8 React + `@tailwindcss/vite` config + deployable `src/assets` copy hook + `dist/assets/aistudio` cleanup + build-time `ADMIN_FRAME_ANCESTORS` CSP transform (`parseBuildFrameAncestors`, `applyFrameAncestorsToHeaders`) + vendor chunk splitting.
  - `tsconfig.json` — TypeScript `ES2022` bundler config excluding `functions/` and `.wrangler/` (`noEmit: true`).
  - `index.html` — Root HTML document (`Messenger Clone`, OpenGraph & Twitter meta tags) loading `/src/main.tsx`.
  - `metadata.json` — Applet metadata (`name: "Messenger Clone"`).
  - `.env.example` — Documents optional local `PORT=3000` and Node DB settings (`DB_DRIVER`, `SQLITE_PATH`, `DATABASE_URL`, `PG_SSL`) with no secrets committed.
  - `AGENTS.md` — Mandatory rules for `notes/`, `project/`, `docs/`, `README.md`, and `MANIFEST.md`.
  - `docs/` — Universal Developer Documentation Suite (`getting-started/`, `guides/`, `api/`, `architecture/`, `reference/`, `development/`, `help/`, `coverage-and-qa-report.md`).
  - `project/` — Permanent engineering architecture, module inventory, and changelog reference.
  - `notes/` — Development-time baseline freezes, audits, roadmaps (`CLOUDFLARE-PAGES-FUNCTIONS-DEPLOY-UPDATE/`, `PRODUCTION-HARDENING-029-UPDATE/`, etc.), and phase logs.
- `functions/` (Cloudflare Pages Functions)
  - `tsconfig.json` — Isolated TypeScript config with `@cloudflare/workers-types` and `jsx: "react-jsx"` (`noEmit: true`).
  - `api/[[path]].ts` — Catch-all Cloudflare Pages `/api/*` adapter (`onRequest`, `createPagesApiHandler`) resolving `DB -> DATABASE_URL -> APP_STATE_KV -> memory`.
  - `api/edgeDbAdapter.ts` — Zero-Node `db0` Edge adapter (`createD1Persistence`, `createNeonPersistence`, `isD1DatabaseLike`, `isValidPostgresConnectionUrl`).
  - `api/kvStateStore.ts` — Safe KV persistence adapter (`createKvStateStore`, `isKvNamespaceLike`, `KvRevisionConflictError`) with `_kvRev` optimistic concurrency guards and shape validation.
  - `api/cloudflareApi.test.ts` — Pages Function API test suite (`18` tests) covering `OPTIONS`, `HEAD /api/health`, `storageMode`, cross-isolate D1 SQL & `APP_STATE_KV` state persistence (`pages`), `409 KV_REVISION_CONFLICT`, `migrations/0001_initial.sql` D1 schema parity, `public/_headers` + `ADMIN_FRAME_ANCESTORS` CSP transform, Neon/KV precedence, and corrupt/throwing DB/KV degradation.
- `public/`
  - `_routes.json` — Cloudflare Pages routing (`include: ["/api/*"]`, `exclude: []`).
  - `_headers` — Security headers (`X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`) and `Cache-Control` rules (`no-store` on `/`, `/index.html`, `/api/*`; `immutable` on `/assets/*`; `max-age=86400` on `/src/{assets,globalAsset,pages}/*`).
  - `assets/aistudio/msg_9769a4b7.html` — Preserved original HTML import reference (excluded from production `dist/`).
- `src/`
  - `main.tsx` — Mounts `<ErrorBoundary><App /></ErrorBoundary>` into `#root`.
  - `App.tsx` — Root orchestrator connecting `workspaceReducer`, API hydration via `apiClient.ts`, `Escape` keyboard handler, timed auto target routing, `EntryPageRenderer`, `WorkspacePage`, `SupportPage`, `WindowsLightPage`, and `EntryPopup`.
  - `App.Config.ts` & `App.Config.test.ts` — Central configuration (`GLOBAL_APP_CONFIG`, `pages`, `routing.autoTrgRouting`, `routing.autoTrgRoutingDelayMs`, `validateAppConfigPatch`, `resolveGlobalAppConfig`).
  - `index.css` — `@import "tailwindcss";`, `@theme` tokens (`--color-fb-bg: #f0f2f5`, `--color-fb-active: #ebf5ff`, `--color-call-accent: #8b5cf6`), and custom scrollbar styles.
  - `components/shared/` — Cross-page resilience wrappers (`ErrorBoundary.tsx`, `index.ts`).
  - `components/entryPages/` — Page-isolated UI/layout/sections (`ChatsPage/{layout,sections,ui,entryPopup.tsx,page.config.tsx}`, `InstagramEntryPage/{layout,sections,ui,entryPopup.tsx,page.config.tsx}`, `WorkspacePage/{layout,sections,ui,entryPopup.tsx,page.config.tsx}`, `index.ts`).
  - `components/trgpages/` — Page-isolated target components (`SupportPage/{layout,sections,ui,trgPopup.tsx,trgPopup.test.ts,page.config.tsx}`, `windowsLight/{backgroundResolver.ts,trgPopup.tsx,sections/,page.config.tsx,windowsLight.test.ts}`, `index.ts`) + `components/pageConfig.test.ts`.
  - `core/` — Client/shared engine & SQL persistence (`apiEngine.ts`, `db/{schema,sqlStateStore,nodeDbAdapter,sqlStateStore.test}.ts`, `apiClient.ts`, `config.ts`, `keyboard.ts`, `workspaceStore.ts`, `workspaceStore.test.ts`).
  - `data/` — Conversation & timeline datasets, selectors, and pure USA girls profile generator (`mockChats.ts`, `mockChats.test.ts`, `profileGenerator.ts`, `profileGenerator.test.ts`).
  - `entryPages/` — Provider entry surfaces + Workspace Control (`ChatsPage.tsx`, `InstagramEntryPage.tsx`, `WorkspacePage.tsx`, `index.ts`).
  - `trgpages/` — Target UI views (`SupportPage.tsx`, `windowsLight.tsx`, `index.ts`).
  - `globalAsset/` — Centralized page media directories (`entryPages/...`, `trgpages/{SupportPage,windowsLight}/{photos,videos,audio}`, plus `ChatsPage/photos/avatars/girl-{01..12}.jpg`) + typed registry (`index.ts`, `globalAsset.test.ts`).
  - `trgCore/` — Target page routing controller (`trgRouting.ts`, `TrgPageRenderer.tsx`, `trgRouting.test.ts`).
  - `runner/` — Entry provider routing + entry popup controller (`entryRouting.tsx`, `entryPopup.tsx`, `entryRouting.test.ts`, `index.ts`).

---

## 2. How Setup & Runtime Work

| Command | Underlying Action | Where Configured | Purpose |
| :--- | :--- | :--- | :--- |
| `npm run dev` | `tsx server.ts` | `/package.json` line 10 | Starts Express API + Vite dev middleware on `http://0.0.0.0:3000`. |
| `npm run build` | `vite build` | `/package.json` line 12 | Bundles frontend React app into `dist/`. |
| `npm start` | `NODE_ENV=production tsx server.ts` | `/package.json` line 11 | Serves `/api/*` + compiled static `dist/index.html` on port `3000`. |
| `npm run lint` | `tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit` + `npm --prefix admin run typecheck` | `/package.json` lines 20–24 | Runs strict TypeScript typechecking across app, Cloudflare `functions/`, and `admin/`. |
| `npm test` | `tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts' 'scripts/manageApp.test.ts' 'scripts/adminApp.test.ts'` | `/package.json` line 27 | Executes all `16` `.test.ts` unit, SQL, HTTP, Admin V2, Manage, and Cloudflare Worker test suites (`125` tests). |
| `npm run cf:build` | `vite build && wrangler pages functions build --outdir=.wrangler/functions-dist` | `/package.json` line 29 | Produces production `dist/` assets + zero-Node Cloudflare Worker bundle. |
| `npm run cf:build:all` | `npm run cf:build && npm run cf:build:admin && npm run cf:build:manage` | `/package.json` line 38 | Builds all 3 Cloudflare Pages surfaces (`dist/` + `.wrangler/functions-dist/`, `admin/dist/`, and `manage/`). |
| `npm run cf:d1:init` | `wrangler d1 execute messenger-db --local --file=./migrations/0001_initial.sql` | `/package.json` line 39 | Initializes local Cloudflare D1 SQLite database with the 7-table schema. |
| `npm run cf:dev` | `wrangler pages dev dist` | `/package.json` line 30 | Runs local Cloudflare Pages + Functions preview against `dist/` (use `cf:dev:admin` / `cf:dev:manage` for Admin/Manage). |
