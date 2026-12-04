# Messaging Workspace & Support Desk UI

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
![React 19](https://img.shields.io/badge/React-19-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6)
![Express 4](https://img.shields.io/badge/Express-4.21-000000)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare_Pages-Ready-F38020)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC)

An open-source, modular **React 19 + TypeScript + Tailwind CSS v4 + Express / Cloudflare Pages Functions** full-stack web application for multi-channel team messaging, configurable entry/target routing, customer support workflows, and follow-up task management. Runs identically on a local/VPS/cPanel Node.js Express server (`port 3000`, supporting built-in zero-compile `node:sqlite`, PostgreSQL, Neon, or memory fallback) and Cloudflare Pages & Functions (`Cloudflare D1`, `Neon PostgreSQL`, optional `APP_STATE_KV`, or zero-config `memory` fallback).

---

## Key Features

- **Self-Contained Page Packages & JSON Manifests (`src/pages/{entry,trg}/`, `scripts/sync-pages.ts`, `src/generated/`):** Each page lives in a self-contained folder with `page.manifest.json` + `Page.tsx` + `assets/`. Running `npm run pages:sync` (auto-hooked on `dev`, `build`, `cf:build`, and `test`) generates Web-Standard `pages.manifest.gen.ts` and React `pages.ui.gen.ts`, with automatic active-page removal fallback and `page_configs` SQL reconciliation.
- **Standalone Admin Control Panel (`admin/`, zero `src/` coupling):** Decoupled Vercel/SaaS-style Light/Dark Control Panel served at `/admin` in Vite dev mode (and excluded from main `dist/`) that authenticates via `API_AUTH_TOKEN`, auto-discovers all installed pages from `GET /api/admin/schema`, and manages `Global App Config`, per-page configs, `Chats`, `Messages`, `Workspace Tasks`, and raw JSON snapshots live from the database.
- **Dev-Only & Standalone `/manage/` Page Manager (`manage/`, excluded from app production & exports):** Browser-based session editor served locally when `NODE_ENV !== 'production'` at `/manage/` (and optionally deployable as an isolated standalone Cloudflare Pages project via `manage/CLOUDFLARE-DEPLOY.md`) for importing projects, editing JSON manifests, installing/removing pages, previewing `/`, and exporting clean `.zip` archives without `manage/`.
- **Switchable Inbox Layouts (`src/entryPages/` & `src/runner/`):** Switch between a 3-column desktop Messenger layout (`ChatsPage`) and a compact 2-column Direct inbox view (`InstagramEntryPage`), backed by shared state and API routes.
- **Central Config & Per-Page Self-Configs (`src/App.Config.ts`, `page.config.tsx`, `WorkspacePage.tsx`):** Single JSON-serializable config schema (`GLOBAL_APP_CONFIG`) linking all 5 pure-JSON per-page `page.config.tsx` files (`pages`) alongside live `?view=&entry=&trg=&chat=` URL history sync (`replaceState` + `popstate`), timed `autoTrgRouting`, live `/api/health` runtime telemetry (`Express Node.js` vs `Cloudflare Pages Functions` + `storageMode`: `sqlite`, `postgresql`, `cloudflare-d1`, `cloudflare-kv`, or `memory`), and inline `PATCH /api/config` persistence — without any modal Settings dialogs.
- **Target Views & Modals (`src/trgpages/` & `src/trgCore/`):** Dynamic `TrgPageRenderer` routing across `SupportPage` (`support-help`, `support-privacy`, `support-account`) and `WindowsLightPage` (`windows-light`, featuring `globalAsset` background override, 2 compact `trgPopups`, 2 notice models, and workspace decision telemetry).
- **Hybrid USA Girls Mockup Profiles (`src/data/profileGenerator.ts`):** Deterministic `10,000`-name pool + `12` local portraits with optional `randomuser.me` API enrichment and automatic `builtin-fallback`.
- **Dual Backend Runtimes & Multi-DB (`src/core/apiEngine.ts`, `src/core/db/`, `server.ts`, `functions/api/`):** Shared zero-Node Web Standard API engine + normalized `db0` SQL persistence (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`) powering Express (`SQLite`, pooled `PostgreSQL`, stateless HTTP `Neon`, or `memory` via `.env`) and Cloudflare Pages Functions (`D1`, stateless HTTP `Neon PostgreSQL`, `APP_STATE_KV`, or `memory`).
- **Resilient & Tested:** Includes React `ErrorBoundary`, 3-stage avatar fallback, `AbortController` API timeouts, optional constant-time `API_AUTH_TOKEN` (including `requireAuthForReads` for private deployments) & trusted-IP rate-limiter pruning, `forceSyncOnRead` for stateless Edge multi-isolate freshness, D1 `page_configs` batch reconciliation, strict `tsc` linting (`app` + `functions/`), and **90 automated unit, SQL, HTTP, Edge Worker, and `/manage/` sandbox tests across 16 test files** (`npm test`).

### Demo / Simulated Controls (`DEMO-01`–`DEMO-06`)

The following UI controls are intentionally simulated for demo/UX preview purposes and are labeled with `(Demo)` tooltips or static indicators in the interface:
- **Voice / Video Call Buttons** (`ChatArea.tsx`, `InstagramEntryPage`): Log a simulated call message in the thread instead of opening WebRTC audio/video.
- **Composer Media / Sticker / GIF / Emoji Buttons** (`ChatComposer.tsx`, `InstagramEntryPage`): Insert text placeholders (`[🎤 Voice clip]`, `[📷 Photo]`, `[✨ Sticker]`, `[🎬 GIF]`, `😊`) rather than uploading binary media.
- **`TopNav` Center Tabs** (`Video`, `Friends`, `Marketplace`, `Gaming`): Toggle active visual tab state only.
- **`WindowsLightPage` (`DemoDesk`)**: Static Lorem-Ipsum target page mockup for routing/popup testing.
- **`SupportPage` Help Topics**: Static overview cards paired with a live ticket submission form backed by `/api/workspace/tasks`.
- **`ChatInfoPanel` -> `Customize chat` Accordion (`DEMO-06`)**: Static accent label (`Theme accent: Classic Blue`) paired with a shortcut to `Workspace Control` rather than a live theme customizer.

---

## Quick Start

### Prerequisites
- Node.js `>=22.12.0` (`.nvmrc` / `.node-version` pinned to `22`)
- npm or Bun (`package-lock.json` and `bun.lock` are both synced)

### Local Development (Express + Vite)
```bash
npm install
npm run dev
```
The Express + Vite server listens on `http://localhost:3000`. Configure optional Node persistence in `.env` (see `.env.example`: `DB_DRIVER=sqlite|postgresql|neon|memory`, `SQLITE_PATH=./data/messenger.sqlite`, `DATABASE_URL=...`). Verify health and active storage mode at:
```bash
curl http://localhost:3000/api/health
```

### Cloudflare Pages Build & Local Edge Preview
```bash
npm run cf:build
npm run cf:dev
```
Production static assets emit cleanly to `dist/` and zero-Node Workers compile via Wrangler from `functions/api/[[path]].ts`. On Cloudflare Pages, persistence resolves in order `DB` (Cloudflare D1) -> `DATABASE_URL` (Neon Postgres) -> `APP_STATE_KV` -> `memory` (commented binding guides in `wrangler.toml`).

### Lint & Automated Tests
```bash
npm run lint
npm test
```

---

## Architecture Overview

| Directory / File | Responsibility |
| :--- | :--- |
| `src/core/apiEngine.ts` | Shared Web Standard API router (`createApiEngine`), JSON validation, `OPTIONS`/`HEAD` handling, and optional `ApiStatePersistence` hooks |
| `src/core/db/` | Normalized multi-DB `schema.ts` (6 tables), edge-safe `sqlStateStore.ts` (`db0`), Node-only `nodeDbAdapter.ts` (`node:sqlite`, `pg`, `neon`), and `sqlStateStore.test.ts` |
| `server.ts` | Node.js Express adapter delegating `/api/*` to `createApiEngine` + `resolveNodePersistence()` + Vite dev / `dist/` static serving on port `3000` |
| `functions/api/` | Cloudflare Pages Functions handler (`[[path]].ts`), edge multi-DB adapter (`edgeDbAdapter.ts` for D1/Neon), KV store (`kvStateStore.ts`), and Worker tests (`cloudflareApi.test.ts`) |
| `src/App.Config.ts` | Single source of truth for site metadata, entry/target routing (`autoTrgRouting`), popup flags, profile defaults, and per-page `pages` cascade |
| `src/core/` | Centralized `workspaceReducer` store, `apiClient.ts` (`fetchApiHealth`, `updateAppConfig`, chat/task APIs), keyboard `Escape` handler, and initial task config |
| `src/components/shared/` | Shared cross-page resilience wrappers (`ErrorBoundary`) |
| `src/components/entryPages/` | Page-isolated UI/layout/sections, `entryPopup.tsx`, and pure-JSON `page.config.tsx` for `ChatsPage/`, `InstagramEntryPage/`, and `WorkspacePage/` |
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

- `OPTIONS /api/*` — Preflight & capability headers (`204 No Content`)
- `HEAD /api/health` / `GET /api/health` — Runtime telemetry (`{ ok, service, runtime, storageMode, storageHealthy, timestamp }`)
- `GET /api/config` / `PATCH /api/config` — Read or validate/persist runtime `GlobalAppConfig`
- `GET /api/chats` — Conversation list, per-chat timelines, and active `profileConfig`
- `POST /api/chats/profiles` — Apply `default`, `auto`, or `builtin` USA Girls chat profiles
- `GET /api/chats/:id/messages` — Messages/events for a single conversation
- `POST /api/chats/:id/messages` — Send a new message (`1–2000` characters)
- `PATCH /api/chats/:id/read` — Mark a conversation as read
- `PATCH /api/chats/:id/mute` — Toggle mute status on a conversation
- `GET /api/workspace/tasks` — List workspace follow-up tasks
- `POST /api/workspace/tasks` — Create a workspace task or support ticket (`{ title, linkedChatId?, details? }`)
- `PATCH /api/workspace/tasks/:id` — Update task `{ title?, status?, priority?, details? }` or cycle task status (`pending` -> `in_progress` -> `done`)
- `DELETE /api/workspace/tasks/:id` — Delete a workspace task by ID

---

## Documentation

- **[Developer Documentation Suite (`docs/`)](./docs/README.md)** — Architecture, TypeScript SDK & HTTP API reference, guides, configuration schema, testing, and deployment.
- **[Engineering Reference (`project/`)](./project/README.md)** — Internal module inventory, API contract, state routing, and changelog.
- **[Development Notes (`notes/`)](./notes/README.md)** — Baseline snapshots, forensic audit history, and phase completion logs.

---

## License

Released under the open-source **[MIT License](./LICENSE)**.
