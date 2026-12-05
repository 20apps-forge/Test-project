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
- **Standalone React + Vite + Tailwind CSS v4 Admin Control Center V2 (`admin/`, zero `src/` coupling, Cloudflare Pages Ready):** Decoupled **React 19 + TypeScript + Vite 8 + Tailwind CSS v4** sub-app (`admin/package.json`, `admin/wrangler.toml`, [`admin/CLOUDFLARE-DEPLOY.md`](./admin/CLOUDFLARE-DEPLOY.md)) excluded from main `dist/` and served at `/admin/` in root Vite dev mode (from `admin/dist/`, with exact `/admin` redirecting `302 -> /admin/`; production Express disables `/admin/` by default unless `ENABLE_ADMIN_STATIC=true` is explicitly opted in). Authenticates via `API_AUTH_TOKEN` (memory-only, never bundled in `VITE_*`), auto-discovers all installed pages from `GET /api/admin/schema`, manages `Global App Config`, per-page configs, `Chats`, `Messages`, `Admin Tasks`, and raw JSON snapshots live via `/api/admin/*`, and includes **Live Split Preview** (`Desktop 1440px` / `Mobile 390px` with auto-reload), **Sidebar Search**, inline **ConfirmBar**, and **1-Click Config Rollback History** (last 10 snapshots).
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

## Quick Start

### Prerequisites
- Node.js `>=22.12.0` (`.nvmrc` / `.node-version` pinned to `22`)
- npm (`package-lock.json` is canonical)

### Local Development (Express + Vite)
```bash
npm install
npm run dev
```
The Express + Vite server listens on `http://localhost:3000`. To also run or build the standalone React Admin Control Center V2:
```bash
cd admin && npm install && npm run build   # Vite dev server serves admin/dist/ at http://localhost:3000/admin/ (redirects /admin -> /admin/; production Express mounts /admin/ only if ENABLE_ADMIN_STATIC=true)
# or: cd admin && npm run dev              # standalone Vite dev server on http://localhost:3001
```
Configure optional Node persistence in `.env` (see `.env.example`: `DB_DRIVER=sqlite|postgresql|neon|memory`, `SQLITE_PATH=./data/messenger.sqlite`, `DATABASE_URL=...`). Verify health at:
```bash
curl http://localhost:3000/api/health
```

### Cloudflare Pages Build & Local Edge Preview
```bash
npm run cf:build
npm run cf:dev
```
Production static assets emit cleanly to `dist/` and zero-Node Workers compile via Wrangler from `functions/api/[[path]].ts`. On Cloudflare Pages, persistence resolves in order `DB + APP_R2` (`cloudflare-d1+r2`) -> `DB` (Cloudflare D1) -> `DATABASE_URL` (Neon Postgres) -> `APP_R2` (Cloudflare R2) -> `APP_STATE_KV` -> `memory` (commented binding guides in `wrangler.toml`, or auto-provisioned during build via `scripts/cf-auto-provision.ts` when `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are set). For deploying `admin/` to its own Cloudflare Pages project, see [`admin/CLOUDFLARE-DEPLOY.md`](./admin/CLOUDFLARE-DEPLOY.md).

### Lint & Automated Tests
```bash
npm run lint
npm test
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
