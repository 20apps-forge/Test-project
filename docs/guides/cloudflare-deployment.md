# Unified Multi-Project Cloudflare Pages & Functions Deployment Guide

This repository contains **3 decoupled, production-ready Cloudflare Pages surfaces**:
1. **Public App + Edge Functions API (`messenger-clone`)** — Root (`/` + `/api/*`), built into `dist/` with Cloudflare Pages Functions in `functions/api/[[path]].ts`.
2. **Standalone Admin Control Center V2 (`messenger-clone-admin`)** — Located in `admin/`, built into `admin/dist/` (`admin/wrangler.toml`).
3. **Standalone Page Manager (`page-manager`)** — Located in `manage/`, 100% static browser ZIP/manifest editor (`manage/wrangler.toml`).

---

## 1. Root CLI Commands (Build, Preview & Deploy All 3 Surfaces)

| Command | Surface | Action |
| :--- | :--- | :--- |
| `npm run cf:build:all` | All 3 (`root` + `admin` + `manage`) | Runs `pages:sync`, builds Public `dist/` + `.wrangler/functions-dist/`, builds `admin/dist/`, and verifies `manage/`. |
| `npm run cf:build` | Public + Functions (`messenger-clone`) | Builds `dist/` and compiles `.wrangler/functions-dist/index.js` (`0` `node:` imports). |
| `npm run cf:dev` | Public + Functions (`messenger-clone`) | Runs `wrangler pages dev dist` locally. |
| `npm run cf:deploy` | Public + Functions (`messenger-clone`) | Builds `dist/` and deploys via `wrangler pages deploy dist`. |
| `npm run cf:d1:init` | Cloudflare D1 (`messenger-db`) | Applies `migrations/0001_initial.sql` (`7` tables) to local D1 via `wrangler d1 execute`. |
| `npm run cf:build:admin` | Standalone Admin V2 (`admin/`) | Builds `admin/dist/` (`base: './'`, chunk-split `<405 kB`). |
| `npm run cf:dev:admin` | Standalone Admin V2 (`admin/`) | Builds and previews `admin/dist/` on port `3001` via `npx wrangler pages dev`. |
| `npm run cf:deploy:admin` | Standalone Admin V2 (`admin/`) | Builds and deploys `admin/dist/` via `npx wrangler pages deploy dist`. |
| `npm run cf:build:manage` | Standalone Page Manager (`manage/`) | Verifies static output in `manage/`. |
| `npm run cf:dev:manage` | Standalone Page Manager (`manage/`) | Previews `manage/` on port `3002` via `npx wrangler pages dev .`. |
| `npm run cf:deploy:manage` | Standalone Page Manager (`manage/`) | Deploys `manage/` via `npx wrangler pages deploy .`. |

---

## 2. Project 1: Public App + Edge Functions (`messenger-clone`)

### Cloudflare Pages Build Configuration
- **Root directory:** `/` *(repository root)*
- **Build command:** `npm run build` *(automatically runs `prebuild` -> `npm run pages:sync`)*
- **Build output directory:** `dist`
- **Functions directory:** `functions/` *(auto-detected by Cloudflare Pages; `public/_routes.json` scopes Worker invocations strictly to `/api/*`)*

### Edge Persistence Precedence (`DB -> DATABASE_URL -> APP_STATE_KV -> memory`)
`functions/api/[[path]].ts` selects the highest-priority persistence binding configured on the Pages project:
1. **Cloudflare D1 (`DB` binding — Recommended SQL):**
   ```bash
   npx wrangler d1 create messenger-db
   npx wrangler d1 execute messenger-db --remote --file=./migrations/0001_initial.sql
   ```
   Bind `DB` to `messenger-db` in `wrangler.toml` or Cloudflare Pages Dashboard → **Settings → Bindings**.
2. **Neon Serverless Postgres (`DATABASE_URL` secret/variable):**
   Uses stateless HTTP queries (`@neondatabase/serverless`) with a `10000ms` timeout and automatic `SCHEMA_STATEMENTS` initialization.
3. **Cloudflare Workers KV (`APP_STATE_KV` binding):**
   Uses monotonic `_kvRev` optimistic concurrency (`functions/api/kvStateStore.ts`), returning HTTP `409 Conflict` (`KV_REVISION_CONFLICT`) if concurrent isolate writes collide.
4. **In-Memory Fallback (`memory`):**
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
  - **Never** place `API_AUTH_TOKEN` in any `VITE_*` variable; tokens are entered in the Admin UI gate and held in memory only.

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
