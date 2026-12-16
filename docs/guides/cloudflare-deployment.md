# Unified Multi-Project Cloudflare Pages & Functions Deployment Guide

This repository contains **3 decoupled, production-ready Cloudflare Pages surfaces**:
1. **Public App + Edge Functions API (`messenger-clone`)** — Root (`/` + `/api/*`), built into `dist/` with Cloudflare Pages Functions in `functions/api/[[path]].ts`.
2. **Standalone Admin Control Center V2 (`messenger-clone-admin`)** — Located in `admin/`, built into `admin/dist/` (`admin/wrangler.template.toml`, with `admin/wrangler.toml` gitignored so Dashboard `VITE_API_BASE_URL` is never wiped).
3. **Standalone Page Manager (`page-manager`)** — Located in `manage/`, 100% static browser ZIP/manifest editor (`manage/wrangler.template.toml`, with `manage/wrangler.toml` gitignored).

---

## 1. Root CLI Commands (Build, Preview & Deploy All 3 Surfaces)

| Command | Surface | Action |
| :--- | :--- | :--- |
| `npm run cf:build:all` | All 3 (`root` + `admin` + `manage`) | Runs `pages:sync` + `cf:provision`, builds Public `dist/` + `.wrangler/functions-dist/`, builds `admin/dist/`, and verifies `manage/`. |
| `npm run cf:provision` | Build-Time Auto-Provisioner (`scripts/cf-auto-provision.ts`) | When `CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` are set, creates (1st build via `POST /r2/buckets` & `POST /d1/database`) or reuses (subsequent rebuilds) D1 (`messenger-db`) & R2 (`messenger-clone-r2`), initializes `migrations/0001_initial.sql`, merges existing Pages Dashboard bindings/vars via `GET -> PATCH`, and binds `DB` + `APP_R2` in generated `wrangler.toml`. |
| `npm run cf:build` | Public + Functions (`messenger-clone`) | Runs `pages:sync` + `cf:provision`, builds `dist/`, and compiles `.wrangler/functions-dist/index.js` (`0` runtime `node:` imports). |
| `npm run cf:dev` | Public + Functions (`messenger-clone`) | Runs `wrangler pages dev dist` locally. |
| `npm run cf:deploy` | Public + Functions (`messenger-clone`) | Builds `dist/` and deploys via `wrangler pages deploy dist --project-name messenger-clone`. |
| `npm run cf:d1:init` | Cloudflare D1 (`messenger-db`) | Runs `scripts/cf-d1-init.ts` to apply `migrations/0001_initial.sql` (`7` tables) to local D1 (`.wrangler/state/v3/d1`) even when root `wrangler.toml` is absent. |
| `npm run cf:build:admin` | Standalone Admin V2 (`admin/`) | Builds `admin/dist/` (`base: './'`, chunk-split `<405 kB`). |
| `npm run cf:dev:admin` | Standalone Admin V2 (`admin/`) | Builds and previews `admin/dist/` on port `3001` via `npx wrangler pages dev`. |
| `npm run cf:deploy:admin` | Standalone Admin V2 (`admin/`) | Builds and deploys `admin/dist/` via `npx wrangler pages deploy dist --project-name messenger-clone-admin`. |
| `npm run cf:build:manage` | Standalone Page Manager (`manage/`) | Verifies static output in `manage/`. |
| `npm run cf:dev:manage` | Standalone Page Manager (`manage/`) | Previews `manage/` on port `3002` via `npx wrangler pages dev .`. |
| `npm run cf:deploy:manage` | Standalone Page Manager (`manage/`) | Deploys `manage/` via `npx wrangler pages deploy . --project-name page-manager`. |

---

## 2. Project 1: Public App + Edge Functions (`messenger-clone`)

### Cloudflare Pages Build Configuration
- **Root directory:** `/` *(repository root)*
- **Build command:** `npm run build` *(automatically runs `prebuild` -> `npm run pages:sync && npm run cf:provision`)*
- **Build output directory:** `dist`
- **Functions directory:** `functions/` *(auto-detected by Cloudflare Pages; `public/_routes.json` scopes Worker invocations strictly to `/api/*`)*

### Zero-Touch Build-Time D1 & R2 Auto-Provisioning (`CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`)
Because `/wrangler.toml` is gitignored and only `/wrangler.template.toml` is tracked in Git, Cloudflare Pages Pre-build never activates `Wrangler configuration file (BETA)` mode prior to `npm run build`. Any environment variables you enter in the initial Cloudflare Pages setup wizard (or in **Settings → Variables and secrets**) are passed directly into the build environment without being wiped:
```text
CLOUDFLARE_API_TOKEN=<token-with-D1:Edit-R2:Edit-Pages:Edit>
CLOUDFLARE_ACCOUNT_ID=<your-cloudflare-account-id>
```
When these two variables are present, `npm run build` / `npm run cf:build` automatically runs `scripts/cf-auto-provision.ts`:
1. **First Build:** Auto-detects the Pages project name from `CF_PAGES_PROJECT_NAME` or `CF_PAGES_URL` (`resolvePagesProjectName`, e.g. `https://<hash>.<project>.pages.dev` -> `<project>`), creates the D1 database (`CF_D1_DATABASE_NAME`, default `messenger-db`), initializes all `7` SQL tables from `migrations/0001_initial.sql`, creates the R2 bucket (`CF_R2_BUCKET_NAME`, default `messenger-clone-r2`), patches the Cloudflare Pages project via `PATCH /pages/projects/{project}` with `DB` + `APP_R2` bindings while upgrading `CLOUDFLARE_API_TOKEN` & `API_AUTH_TOKEN` to encrypted `secret_text` secrets, and dynamically generates `/wrangler.toml` from `/wrangler.template.toml` with `[[d1_databases]]`, `[[r2_buckets]]`, and non-secret `[vars]`.
2. **Every Subsequent Rebuild / Redeploy:** Queries Cloudflare REST API v4 first (`GET /d1/database?name=messenger-db` and `GET /r2/buckets/messenger-clone-r2`), detects the already-created D1 UUID and R2 bucket, and **reuses them idempotently** without creating duplicate databases or buckets.
3. **Without Credentials:** When `CLOUDFLARE_API_TOKEN` or `CLOUDFLARE_ACCOUNT_ID` is not set, `npm run cf:provision` logs `[cf-provision] Skipped` and exits `0` without creating `/wrangler.toml`.

### Edge Persistence Precedence (`DB + APP_R2 -> DB -> DATABASE_URL -> APP_R2 -> APP_STATE_KV -> memory`)
`functions/api/[[path]].ts` selects the highest-priority persistence binding configured on the Pages project:
1. **Cloudflare D1 + R2 Dual Mode (`DB` + `APP_R2` bindings — `storageMode: 'cloudflare-d1+r2'`):**
   Used automatically when both `DB` and `APP_R2` are bound (e.g. via build-time auto-provisioning). D1 acts as the primary relational SQL authority (`d1.batch()`), while every save mirrors a JSON backup snapshot into R2 (`messenger-clone:api-state:v1.json`) and transparently recovers from R2 if D1 is ever cold/empty.
2. **Cloudflare D1 Standalone (`DB` binding — `storageMode: 'cloudflare-d1'`):**
   ```bash
   npx wrangler d1 create messenger-db
   npx wrangler d1 execute messenger-db --remote --file=./migrations/0001_initial.sql
   ```
   Bind `DB` to `messenger-db` in `wrangler.toml` or Cloudflare Pages Dashboard → **Settings → Bindings**.
3. **Neon Serverless Postgres (`DATABASE_URL` secret/variable — `storageMode: 'postgresql'`):**
   Uses stateless HTTP queries (`@neondatabase/serverless`) with a `10000ms` timeout and automatic `SCHEMA_STATEMENTS` initialization.
4. **Cloudflare R2 Standalone (`APP_R2` binding — `storageMode: 'cloudflare-r2'`):**
   Uses monotonic `_r2Rev` optimistic concurrency (`functions/api/r2StateStore.ts`), returning HTTP `409 Conflict` (`KV_REVISION_CONFLICT`) if concurrent isolate writes collide.
5. **Cloudflare Workers KV (`APP_STATE_KV` binding — `storageMode: 'cloudflare-kv'`):**
   Uses monotonic `_kvRev` optimistic concurrency (`functions/api/kvStateStore.ts`), returning HTTP `409 Conflict` (`KV_REVISION_CONFLICT`) if concurrent isolate writes collide.
6. **In-Memory Fallback (`memory`):**
   Used automatically when no bindings are configured.

### Security, CORS & Cross-Origin Live Preview Headers
- **`API_AUTH_TOKEN` (Required Secret for `/api/admin/*`):**
  ```bash
  npx wrangler pages secret put API_AUTH_TOKEN --project-name messenger-clone
  ```
  Cloudflare Pages Functions fail closed on `/api/admin/*` (`503 ADMIN_AUTH_NOT_CONFIGURED`) until `API_AUTH_TOKEN` is set.
- **`CORS_ALLOWED_ORIGIN` (Environment Variable):**
  Set to your deployed Admin V2 origin (comma-separated list supported, e.g. `https://messenger-clone-admin.pages.dev`). Wildcard `*` is automatically stripped whenever `API_AUTH_TOKEN` is active.
- **`ADMIN_FRAME_ANCESTORS` (Optional Build-Time Environment Variable):**
  By default, `public/_headers` emits `X-Frame-Options: SAMEORIGIN`. If you want your standalone Admin V2 (`https://messenger-clone-admin.pages.dev`) or Page Manager (`https://page-manager.pages.dev`) to embed the Public App inside its **Live Preview** `<iframe>`, set:
  ```text
  ADMIN_FRAME_ANCESTORS=https://messenger-clone-admin.pages.dev,https://page-manager.pages.dev
  ```
  in the Cloudflare Pages build environment. During `vite build`, `vite.config.ts` (`applyFrameAncestorsToHeaders`) automatically replaces `X-Frame-Options: SAMEORIGIN` in `dist/_headers` with:
  ```text
  Content-Security-Policy: frame-ancestors 'self' https://messenger-clone-admin.pages.dev https://page-manager.pages.dev
  ```

---

## 3. Project 2: Standalone Admin Control Center V2 (`messenger-clone-admin`)

### Cloudflare Pages Build Configuration
- **Root directory:** `admin`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Optional non-secret build env (`admin/.env.example`):**
  - `VITE_API_BASE_URL=https://messenger-clone.pages.dev` — pre-fills the Public API URL input on the Admin V2 login gate when `localStorage` is empty.
  - **Never** place `API_AUTH_TOKEN` in any `VITE_*` variable; tokens are entered in the Admin UI gate, persisted only in active-tab `window.sessionStorage` (`admin-v2-session`) so browser reloads stay authenticated, and cleared automatically on `Disconnect` or HTTP `401`/`403`.

---

## 4. Project 3: Standalone Page Manager (`page-manager`)

### Cloudflare Pages Build Configuration
- **Root directory:** `manage`
- **Framework preset:** `None`
- **Build command:** *(leave empty or `npm run build`)*
- **Build output directory:** `.`
- **Features on Cloudflare Pages:**
  - Automatically detects standalone root hosting (`window.location.pathname === '/'`), sets the header badge to `standalone · cloudflare-pages` without probing `/api/health`, and avoids recursive `<iframe>` self-embedding.
  - Runs 100% in-browser offline ZIP/folder import, manifest schema validation, codegen preview, and Clean `.zip` export (automatically excluding `manage/`, `node_modules/`, `dist/`, `admin/node_modules/`, `admin/dist/`, `.wrangler/`, `.git/`, `.dev.vars`, and `.env*` secrets while preserving `.env.example`).
