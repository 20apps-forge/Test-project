# Messaging Workspace & Support Desk UI

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
![React 19](https://img.shields.io/badge/React-19-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6)
![Express 4](https://img.shields.io/badge/Express-4.21-000000)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare_Pages-Ready-F38020)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC)

An open-source, modular **React 19 + TypeScript + Tailwind CSS v4 + Express / Cloudflare Pages Functions** full-stack web application for multi-channel team messaging, configurable entry/target routing, customer support workflows, and follow-up task management. Runs identically on a local/VPS/cPanel Node.js Express server (`port 3000`, supporting built-in zero-compile `node:sqlite`, PostgreSQL, Neon, or memory fallback) and Cloudflare Pages & Functions (`Cloudflare D1`, `Cloudflare R2`, `Neon PostgreSQL`, optional `APP_STATE_KV`, or zero-config `memory` fallback).

---

## Key Features

- **Self-Contained Page Packages & JSON Manifests (`src/pages/{entry,trg}/`, `scripts/sync-pages.ts`, `src/generated/`):** Each page lives in a self-contained folder with `page.manifest.json` + `Page.tsx` + `assets/`. Running `npm run pages:sync` (auto-hooked on `dev`, `build`, `cf:build`, and `test`) generates Web-Standard `pages.manifest.gen.ts` and React `pages.ui.gen.ts`, with automatic active-page removal fallback and `page_configs` SQL reconciliation.
- **Standalone React + Vite + Tailwind CSS v4 Admin Control Center V2 (`admin/`, zero `src/` coupling, Cloudflare Pages Ready):** Decoupled **React 19 + TypeScript + Vite 8 + Tailwind CSS v4** sub-app (`admin/package.json`, `admin/wrangler.template.toml`, [`admin/CLOUDFLARE-DEPLOY.md`](./admin/CLOUDFLARE-DEPLOY.md)) excluded from main `dist/` and served at `/admin/` in root Vite dev mode (from `admin/dist/`, with exact `/admin` redirecting `302 -> /admin/`; production Express disables `/admin/` by default unless `ENABLE_ADMIN_STATIC=true` is explicitly opted in). Authenticates via `API_AUTH_TOKEN` (memory-only, never bundled in `VITE_*`), auto-discovers all installed pages from `GET /api/admin/schema`, manages `Global App Config`, per-page configs, `Chats`, `Messages`, `Admin Tasks`, and raw JSON snapshots live via `/api/admin/*`, and includes **Live Split Preview** (`Desktop 1440px` / `Mobile 390px` with auto-reload), **Sidebar Search**, inline **ConfirmBar**, and **1-Click Config Rollback History** (last 10 snapshots).
- **Pure Read-Only Static-Like Public App (`src/`):** Public `entryPages` (`ChatsPage`, `InstagramEntryPage`) and `trgPages` (`SupportPage`, `windowsLight`) render strictly from database configuration (`GET /api/config`, `GET /api/chats`, `GET /api/chats/:id/messages`) with `ETag`/`304` revalidation (`Cache-Control: public, max-age=0, must-revalidate`, or `private, no-store` when `REQUIRE_AUTH_FOR_READS=true`) and zero public workspace controls, zero user dynamic inputs, and zero public DB mutations (`403 ADMIN_ONLY` on public write attempts).
- **Dev-Only & Standalone `/manage/` Page Manager (`manage/`, excluded from app production & exports):** Browser-based session editor served locally when `NODE_ENV !== 'production'` at `/manage/` (and optionally deployable as an isolated standalone Cloudflare Pages project via `manage/CLOUDFLARE-DEPLOY.md`) for importing projects, editing JSON manifests, installing/removing pages, previewing `/`, and exporting clean `.zip` archives without `manage/`.
- **Switchable Inbox Layouts (`src/entryPages/` & `src/runner/`):** Switch between a 3-column desktop Messenger layout (`ChatsPage`) and a compact 2-column Direct inbox view (`InstagramEntryPage`), backed by shared state and API routes.
- **Central Config & Per-Page Self-Configs (`src/App.Config.ts`, `page.config.tsx`):** Single JSON-serializable config schema (`GLOBAL_APP_CONFIG`) linking all installed pure-JSON per-page `page.config.tsx` files (`pages`) alongside live `?view=&entry=&trg=&chat=` URL history sync (`replaceState` + `popstate`) and timed `autoTrgRouting`, managed exclusively from the standalone `admin/` Control Center via `PATCH /api/admin/config`.
- **Target Views & Modals (`src/trgpages/` & `src/trgCore/`):** Dynamic `TrgPageRenderer` routing across read-only `SupportPage` (`support-help`, `support-privacy`, `support-account`) and `WindowsLightPage` (`windows-light`, featuring `globalAsset` background override, 2 compact `trgPopups`, and 2 static-like notice models).
- **Hybrid USA Girls Mockup Profiles (`src/data/profileGenerator.ts`):** Deterministic `10,000`-name pool + `12` local portraits with optional `randomuser.me` API enrichment and automatic `builtin-fallback`.
- **Dual Backend Runtimes & Multi-DB (`src/core/apiEngine.ts`, `src/core/db/`, `server.ts`, `functions/api/`):** Shared zero-Node Web Standard API engine + normalized `db0` SQL persistence (`7` tables: `app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`) powering Express (`SQLite`, pooled `PostgreSQL`, stateless HTTP `Neon`, or `memory` via `.env`) and Cloudflare Pages Functions (`D1`, `D1 + R2` dual primary/backup mode, standalone `APP_R2`, stateless HTTP `Neon PostgreSQL`, `APP_STATE_KV`, or `memory`, with build-time idempotent Cloudflare D1/R2 auto-provisioning via `scripts/cf-auto-provision.ts`).
- **Resilient & Tested:** Includes React `ErrorBoundary`, 3-stage avatar fallback, `AbortController` API timeouts, optional constant-time `API_AUTH_TOKEN` (including `requireAuthForReads` for private deployments) & trusted-IP rate-limiter pruning, `forceSyncOnRead` for stateless Edge multi-isolate freshness, D1 `page_configs` batch reconciliation, strict `tsc` linting (`app` + `functions/`), and automated unit, SQL, HTTP, Edge Worker, `/manage/`, and `admin/` tests (`npm test`).

### Read-Only Public Surface

Public `entryPages` and `trgPages` are intentionally **100% read-only and config-driven**:
- `TopNav` center tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) toggle local visual tab state only.
- `ChatsPage` and `InstagramEntryPage` display config/DB-backed conversations and threads without message composers, mute toggles, or write endpoints.
- `SupportPage` displays read-only help topics and category tabs without public ticket forms.
- `WindowsLightPage` (`DemoDesk`) displays static-like mockup notices with local-only visual feedback and zero database mutations.

---

## Installation, Local Setup & Cloudflare Pages Deployment Guide

> **Complete Step-by-Step Cloudflare Guide:** See **[`CLOUDFLARE-DEPLOY.md`](./CLOUDFLARE-DEPLOY.md)** and **[`docs/guides/cloudflare-deployment.md`](./docs/guides/cloudflare-deployment.md)** for the full downloadable A–Z Cloudflare Pages & Auto-D1/R2 setup manual.

### 1. Prerequisites
- **Node.js `>=22.12.0`** (`.nvmrc` / `.node-version` pinned to `22`)
- **npm** (`package-lock.json` and `admin/package-lock.json` are canonical)

### 2. Step-by-Step Local Installation & Setup
```bash
# Step 1: Install root dependencies (Public App + Express/Edge API + Page Manager)
npm install

# Step 2: Install and build standalone Admin Control Center V2 (admin/)
cd admin && npm install && npm run build && cd ..

# Step 3 (Optional): Copy .env.example to .env for local Node/SQLite/Postgres/Auth configuration
cp .env.example .env

# Step 4: Sync page manifests and start the local full-stack Express + Vite server (http://localhost:3000)
npm run dev
```
- **Public App:** `http://localhost:3000/`
- **Admin Control Center V2 (Dev Mode):** `http://localhost:3000/admin/` (served from `admin/dist/` in dev mode; or run standalone on port `3001` via `cd admin && npm run dev`)
- **Page Manager (Dev-Only):** `http://localhost:3000/manage/`
- **Health Check:** `curl http://localhost:3000/api/health`

### 3. Cloudflare Pages — Building All 3 Projects Separately

You can deploy the **Public Website + API Functions**, **Admin Control Center V2 (`admin/`)**, and **Page Manager (`manage/`)** as **3 completely separate Cloudflare Pages projects** from this same repository:

| Project Surface | Cloudflare Root Directory | Build Command | Build Output Directory | Guide Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1. Public Website + `/api/*` Functions** (`messenger-clone`) | `/` *(repo root)* | `npm run build` | `dist` | [`CLOUDFLARE-DEPLOY.md`](./CLOUDFLARE-DEPLOY.md) |
| **2. Admin Control Center V2** (`messenger-clone-admin`) | `admin` | `npm run build` | `dist` | [`admin/CLOUDFLARE-DEPLOY.md`](./admin/CLOUDFLARE-DEPLOY.md) |
| **3. Page Package Manager** (`page-manager`) | `manage` | `npm run build` *(or empty)* | `.` | [`manage/CLOUDFLARE-DEPLOY.md`](./manage/CLOUDFLARE-DEPLOY.md) |

#### A. Project 1 (`messenger-clone` — Public Website + Functions + Auto D1 & R2)
- **Root directory:** `/` | **Build command:** `npm run build` | **Build output directory:** `dist`
- **Environment Variables (Set during initial Cloudflare Pages project creation or in Settings → Variables and secrets):**
  - `CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` — Enables zero-touch **build-time auto-provisioning** (`scripts/cf-auto-provision.ts` + `wrangler.template.toml`). Because `/wrangler.toml` is gitignored and generated dynamically from `/wrangler.template.toml` only during provisioning, Cloudflare Pages Pre-build never wipes environment variables entered in the initial setup wizard. On the **1st build**, it auto-detects your Pages project name from `CF_PAGES_URL`, creates the D1 database (`messenger-db`), initializes all `7` SQL tables from `migrations/0001_initial.sql`, creates the R2 bucket (`messenger-clone-r2`), persists `CLOUDFLARE_API_TOKEN` & `API_AUTH_TOKEN` as encrypted `secret_text` secrets, and binds `DB` + `APP_R2`. On **all subsequent rebuilds**, it detects and reuses the existing D1 database and R2 bucket without creating duplicates.
  - `API_AUTH_TOKEN` — Required secret token protecting `/api/admin/*`.
  - `CORS_ALLOWED_ORIGIN` — Your deployed Admin URL (e.g. `https://messenger-clone-admin.pages.dev`).
  - `ADMIN_FRAME_ANCESTORS` — Optional build-time variable (e.g. `https://messenger-clone-admin.pages.dev`) so the Admin **Live Split Preview** `<iframe>` can embed the public site across origins.
- **Edge Persistence Precedence:** `DB + APP_R2` (`cloudflare-d1+r2`) -> `DB` (Cloudflare D1) -> `DATABASE_URL` (Neon Postgres) -> `APP_R2` (Cloudflare R2) -> `APP_STATE_KV` -> `memory`.

#### B. Project 2 (`messenger-clone-admin` — Standalone Admin Control Center V2)
- **Root directory:** `admin` | **Build command:** `npm run build` | **Build output directory:** `dist`
- **Optional Environment Variable:** `VITE_API_BASE_URL=https://messenger-clone.pages.dev` (pre-fills the Public API URL on the Admin login screen; never put `API_AUTH_TOKEN` in `VITE_*`).

#### C. Project 3 (`page-manager` — Standalone Page Manager)
- **Root directory:** `manage` | **Build command:** `npm run build` *(or leave empty)* | **Build output directory:** `.`
- Runs 100% in-browser offline ZIP/folder import, manifest editing, and clean `.zip` export with zero environment variables required.

### 4. Complete CLI Build, Preview, Test & Deploy Commands
```bash
# Sync page manifests, run strict TypeScript lint (app + functions + admin), and run all 128 tests
npm run pages:sync
npm run lint
npm test

# Build each Cloudflare Pages surface separately or all 3 together
npm run cf:build          # 1) Public Website (dist/) + Edge Functions (.wrangler/functions-dist/)
npm run cf:build:admin    # 2) Standalone Admin Control Center V2 (admin/dist/)
npm run cf:build:manage   # 3) Standalone Page Manager (manage/)
npm run cf:build:all      # Build & verify all 3 Cloudflare Pages surfaces at once

# Local Cloudflare Wrangler Pages preview
npm run cf:d1:init        # Initialize local D1 SQLite database (7 tables from migrations/0001_initial.sql)
npm run cf:dev            # Preview Public Website + Functions locally
npm run cf:dev:admin      # Preview Admin Control Center V2 locally on port 3001
npm run cf:dev:manage     # Preview Page Manager locally on port 3002

# Direct Wrangler CLI deployment to Cloudflare Pages
npm run cf:deploy         # Deploy Public Website + Functions
npm run cf:deploy:admin   # Deploy Standalone Admin Control Center V2
npm run cf:deploy:manage  # Deploy Standalone Page Manager
```

---

## Architecture Overview

| Directory / File | Responsibility |
| :--- | :--- |
| `admin/` | Standalone **React 19 + Vite 8 + Tailwind CSS v4** Admin Control Center V2 (`wrangler.toml`, `CLOUDFLARE-DEPLOY.md`, zero `src/` coupling) |
| `src/core/apiEngine.ts` | Shared Web Standard API router (`createApiEngine`), JSON validation, `OPTIONS`/`HEAD` handling, and optional `ApiStatePersistence` hooks |
| `src/core/db/` | Normalized multi-DB `schema.ts` (7 tables incl. `config_history`), edge-safe `sqlStateStore.ts` (`db0`), Node-only `nodeDbAdapter.ts` (`node:sqlite`, `pg`, `neon`), and `sqlStateStore.test.ts` |
| `server.ts` | Node.js Express adapter delegating `/api/*` to `createApiEngine` + `resolveNodePersistence()` + Vite dev / `dist/` static serving on port `3000` |
| `functions/api/` | Cloudflare Pages Functions handler (`[[path]].ts`), edge multi-DB adapter (`edgeDbAdapter.ts` for D1/Neon), R2 store (`r2StateStore.ts`), KV store (`kvStateStore.ts`), and Worker tests (`cloudflareApi.test.ts`) |
| `scripts/cf-auto-provision.ts` | Build-time idempotent Cloudflare D1 (`messenger-db` + `migrations/0001_initial.sql`) & R2 (`messenger-storage`) auto-provisioner (`npm run cf:provision`) |
| `src/App.Config.ts` | Single source of truth for site metadata, entry/target routing (`autoTrgRouting`), popup flags, profile defaults, and per-page `pages` cascade |
| `src/core/` | Centralized `workspaceReducer` store, `apiClient.ts` (`fetchAppConfig`, `fetchChats`, `fetchChatMessages`), keyboard `Escape` handler, and initial task config |
| `src/components/shared/` | Shared cross-page resilience and layout wrappers (`ErrorBoundary.tsx`, `MainLayout.tsx`) |
| `src/components/entryPages/` | Page-isolated UI/layout/sections, `entryPopup.tsx`, and pure-JSON `page.config.tsx` for `ChatsPage/` and `InstagramEntryPage/` |
| `src/components/trgpages/` | Page-isolated UI/layout/sections, `trgPopup.tsx`, notice models, and pure-JSON `page.config.tsx` for `SupportPage/` and `windowsLight/` |
| `src/pages/entry/` & `src/pages/trg/` | Self-contained entry & target page packages (`page.manifest.json`, `Page.tsx`, `assets/`) synced by `scripts/sync-pages.ts` |
| `src/entryPages/` & `src/trgpages/` | Compatibility re-export barrels forwarding to `src/pages/entry/` and `src/pages/trg/` |
| `manage/` | Dev-only Page Package Manager UI (`index.html`, `app.js`, `zip.js`) for manifest editing and ZIP import/export |
| `src/runner/` | Active view registry (`entryRouting.tsx`) and confirmation dialog (`entryPopup.tsx`) |
| `src/trgCore/` | Dynamic target page controller (`trgRouting.ts`, `TrgPageRenderer.tsx`) |
| `src/globalAsset/` | Centralized page media folders (`entryPages/*`, `trgpages/*` with `photos/`, `videos/`, `audio/`) and typed asset registry (`index.ts`) |
| `src/data/` | Seeded sample conversations, per-thread timelines, selectors, and pure USA Girls profile generator |

---

## API Endpoints

### Public Read-Only Endpoints
- `OPTIONS /api/*` — Preflight & capability headers (`204 No Content`)
- `HEAD /api/health` / `GET /api/health` — Minimal public liveness probe (`{ ok, service, timestamp }`)
- `GET /api/config` — Read runtime `GlobalAppConfig` with `ETag` (`304 Not Modified` on `If-None-Match`), `Cache-Control: public, max-age=0, must-revalidate` (or `private, no-store` + `Vary: Origin, Authorization, X-Api-Key` when `REQUIRE_AUTH_FOR_READS=true`)
- `GET /api/chats` — Read-only conversation list, per-chat timelines, and active `profileConfig`
- `GET /api/chats/:id/messages` — Read-only messages/events for a single conversation

### Admin-Only Endpoints (`/api/admin/*`)
All mutating routes and privileged telemetry live exclusively under `/api/admin/*` (public write attempts to `/api/config`, `/api/chats/*`, or `/api/workspace/tasks*` return `403 ADMIN_ONLY`; in `NODE_ENV=production`, `/api/admin/*` fails closed with `503 ADMIN_AUTH_NOT_CONFIGURED` unless `API_AUTH_TOKEN` is configured or `ALLOW_UNAUTHENTICATED_ADMIN=true` is explicitly set):
- `GET /api/admin/health` — Full storage & runtime telemetry (`{ ok, service, runtime, storageMode, storageHealthy, timestamp }`)
- `GET /api/admin/schema` — Installed page manifests, route IDs, and factory defaults for `admin/`
- `PATCH /api/admin/config` — Validate and persist `GlobalAppConfig` patches (automatically records rollback snapshot)
- `GET /api/admin/config/history` / `POST /api/admin/config/rollback` — List last 10 config snapshots or restore one in 1 click
- `POST /api/admin/config/reset` — Reset `GlobalAppConfig` & page configs to factory defaults
- `POST /api/admin/chats/profiles` — Apply `default`, `auto`, or `builtin` USA Girls chat profiles
- `PATCH /api/admin/chats/:id`, `PATCH /api/admin/chats/:id/{read,mute}`, `POST /api/admin/chats/:id/messages`, `DELETE /api/admin/chats/:id/messages/:messageId` — Admin chat and message mutations
- `GET / POST / PATCH / DELETE /api/admin/tasks` & `/api/admin/tasks/:id` — Admin task CRUD

---

## Documentation

- **[Developer Documentation Suite (`docs/`)](./docs/README.md)** — Architecture, TypeScript SDK & HTTP API reference, guides, configuration schema, testing, and deployment.
- **[Engineering Reference (`project/`)](./project/README.md)** — Internal module inventory, API contract, state routing, and changelog.
- **[Development Notes (`notes/`)](./notes/README.md)** — Baseline snapshots, forensic audit history, and phase completion logs.

---

## License

Released under the open-source **[MIT License](./LICENSE)**.
