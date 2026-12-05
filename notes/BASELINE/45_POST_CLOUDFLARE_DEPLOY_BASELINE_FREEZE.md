# `Baseline 45` — Post-`CLOUDFLARE-PAGES-FUNCTIONS-DEPLOY-UPDATE` Verified Production Baseline Freeze

- **Frozen At:** `2026-12-04T22:45:30-08:00`
- **Track Completed:** [`notes/CLOUDFLARE-PAGES-FUNCTIONS-DEPLOY-UPDATE/`](../CLOUDFLARE-PAGES-FUNCTIONS-DEPLOY-UPDATE/README.md) (**`3 / 3` Phases Completed & Verified**)
- **Supersedes:** [`Baseline 44`](./44_PRE_CLOUDFLARE_DEPLOY_BASELINE_FREEZE.md)

---

## 1. Live Verification Results (`Baseline 45`)

| Check / Command | Verified Result |
| :--- | :--- |
| `npm run pages:sync` | **PASS** (`[pages:sync] Generated registries for 2 entry + 2 trg pages.`) |
| `npm test` | **PASS** (**`125 / 125` tests PASS** across `16` test suites, `0` failures) |
| `npm run lint` (`lint:app` + `lint:functions` + `lint:admin`) | **PASS** (`0` TypeScript errors across `src/`, `functions/`, and `admin/`) |
| `npm run cf:build:all` (`cf:build` + `cf:build:admin` + `cf:build:manage`) | **PASS** (`dist/` built in `739ms`, `.wrangler/functions-dist/index.js` compiled with `0` `node:` imports, `admin/dist/` built in `693ms`, and `manage/` static output verified) |
| `node --check manage/app.js manage/zip.js` | **PASS** (exit code `0`) |
| Headless Playwright Chromium (`/`, `/admin/`, `/manage/`) | **PASS** (`1440x900`, all 3 surfaces render cleanly with `0` console errors and `0` console warnings) |

---

## 2. All `7` Cloudflare Pages & Functions Deliverables (`CF-01` – `CF-07`) Completed

| ID | Phase | Verified Implementation Summary |
| :--- | :---: | :--- |
| `CF-01` | `Phase 01` | `public/_headers` includes `Cache-Control: no-store` on `/` and `/index.html`, `/src/assets/*` cache rule, and safe default `X-Frame-Options: SAMEORIGIN`; `vite.config.ts` exports `parseBuildFrameAncestors()` + `applyFrameAncestorsToHeaders()` so optional build-time `ADMIN_FRAME_ANCESTORS` replaces `X-Frame-Options: SAMEORIGIN` in `dist/_headers` with `Content-Security-Policy: frame-ancestors 'self' <origins>`. |
| `CF-02` | `Phase 01` | `src/core/apiEngine.ts:persistState()` maps `err.code === 'KV_REVISION_CONFLICT'` (`KvRevisionConflictError`) to HTTP `409 Conflict` (`KV_REVISION_CONFLICT`) instead of generic `503 STORAGE_WRITE_FAILED`. |
| `CF-03` | `Phase 02` | `manage/app.js:shouldExcludePath()` excludes `.dev.vars`, `.env`, `.env.*` (preserving `.env.example` & `admin/.env.example`), `coverage/`, `build/`, `.DS_Store`, and `*.log` during Clean `.zip` export. |
| `CF-04` | `Phase 01` & `03` | Added `migrations/0001_initial.sql` (matching all `7` `SCHEMA_STATEMENTS` in `src/core/db/schema.ts` 1:1), updated `wrangler.toml`, and added root `cf:build:admin`, `cf:dev:admin`, `cf:deploy:admin`, `cf:build:manage`, `cf:dev:manage`, `cf:deploy:manage`, `cf:build:all`, `cf:d1:init`, and `admin/dist` in `clean`. |
| `CF-05` | `Phase 02` | `admin/package.json` uses `npx wrangler` + adds `cf:dev` & `clean`; `admin/index.html` includes inline SVG favicon; created non-secret `admin/.env.example` (`VITE_API_BASE_URL=`); `admin/src/api.ts` supports `VITE_API_BASE_URL` pre-fill and cross-origin `CORS_ALLOWED_ORIGIN` error guidance. |
| `CF-06` | `Phase 02` | `manage/app.js:loadLiveDevRuntimeStatus()` sets `#liveRuntimeMeta` to `'standalone · cloudflare-pages'` when hosted outside `/manage`; `manage/wrangler.toml` `compatibility_date` aligned to `"2026-11-29"`; `manage/_headers` upgraded (`Permissions-Policy`, `no-store`, asset cache rules); `manage/package.json` adds `cf:dev`; `manage/index.html` adds description & inline SVG favicon. |
| `CF-07` | `Phase 03` | Created unified 3-project deployment guide `docs/guides/cloudflare-deployment.md` and synchronized `.env.example`, `docs/`, `admin/CLOUDFLARE-DEPLOY.md`, `manage/CLOUDFLARE-DEPLOY.md`, `project/`, and `notes/`. |
