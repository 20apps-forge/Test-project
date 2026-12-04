# Baseline 34 — Full Forensic Verified Authoritative Baseline Freeze

> **Status:** **ACTIVE AUTHORITATIVE CONTINUATION BASELINE (Supersedes Baseline 33)**
> **Freeze Timestamp:** `2026-12-04T18:20:00+06:00`
> **Verified Commit Anchor (Both Mirrors):** `5fecde714fc7321f360e276e8c066cdc20213360`
> - **Gitea (`vib`):** `https://dev.vib.tools/ha4k/Test-project.git` (`main`)
> - **GitHub (`origin`):** `https://github.com/20apps-forge/Test-project.git` (`main`)
> **Predecessor:** [`33_ADMIN_V2_REACT_CLOUDFLARE_BASELINE_FREEZE.md`](./33_ADMIN_V2_REACT_CLOUDFLARE_BASELINE_FREEZE.md)

---

## 1. Executive Architecture Snapshot (100% Source-Verified at `5fecde7`)

This repository (`messenger-clone`) is a **dual-runtime, dual-surface** full-stack application:
1. **100% Read-Only Public App (`src/`):** Config-driven React 19 + TypeScript + Tailwind CSS v4 frontend with zero public DB mutations, zero workspace controls, and zero admin CTAs.
2. **Standalone Admin Control Center V2 (`admin/`):** Completely decoupled **React 19 + TypeScript + Vite 8 + Tailwind CSS v4** sub-app (`admin/package.json`, `admin/wrangler.toml`), deployable independently to Cloudflare Pages and communicating exclusively via `/api/admin/*`.
3. **Shared Web-Standard Backend (`src/core/apiEngine.ts`):** Runs identically on Node.js Express (`server.ts`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`) with `db0` multi-database persistence.
4. **Dev-Only Page Package Manager (`manage/`):** Static browser-based manifest/ZIP tool served only when `NODE_ENV !== 'production'`.

---

## 2. Verified Directory & Surface Inventory

| Surface / Path | Stack & Purpose | Isolation / Build Rule |
| :--- | :--- | :--- |
| `src/pages/entry/` | `2` Entry Packages: `ChatsPage` (`facebook-messenger`), `InstagramEntryPage` (`instagram-direct`) | `WorkspacePage` removed; synced via `scripts/sync-pages.ts` -> `src/generated/` |
| `src/pages/trg/` | `2` Target Packages (`4` route IDs): `SupportPage` (`support-help`, `support-privacy`, `support-account`), `windowsLight` (`windows-light`) | Read-only config-driven rendering via `src/trgCore/TrgPageRenderer.tsx` |
| `src/core/apiClient.ts` | Read-only `GET` client (`fetchAppConfig`, `fetchChats`, `fetchChatMessages`) | Zero `POST`/`PATCH`/`DELETE` functions in `src/` |
| `src/core/apiEngine.ts` | Shared Web-Standard API router (`Request`/`Response`) | Enforces `403 ADMIN_ONLY` on public writes; constant-time `API_AUTH_TOKEN` + rate limiting on `/api/admin/*` |
| `src/core/db/` | Normalized `6`-table `db0` schema (`schema.ts`, `sqlStateStore.ts`, `nodeDbAdapter.ts`) | Tables: `app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state` |
| `server.ts` | Node.js Express adapter (`port 3000`, `node:sqlite` / `pg` / `neon` / `memory`) | Serves `/manage` only when `NODE_ENV !== 'production'`; `dist/` static + `no-store` SPA fallback |
| `functions/api/` | Cloudflare Pages Functions (`[[path]].ts`, `edgeDbAdapter.ts`, `kvStateStore.ts`) | Priority: `DB` (D1) -> `DATABASE_URL` (Neon) -> `APP_STATE_KV` -> `memory`; `0` `node:`/`react` imports |
| `admin/` | **React 19 + Vite 8 + Tailwind CSS v4** Control Center V2 (`10` components in `admin/src/components/`, `api.ts`, `types.ts`, `App.tsx`, `wrangler.toml`, `public/_headers`, `CLOUDFLARE-DEPLOY.md`) | Zero `src/` imports; zero `VITE_*` secret bundling; excluded from main `dist/`; dev `/admin` serves `admin/dist/` |
| `manage/` | Zero-build static Page Manager (`index.html`, `app.js`, `styles.css`, `zip.js`, `docs/`, `schema/`, `CLOUDFLARE-DEPLOY.md`) | Excluded from `dist/` and `.wrangler/functions-dist/` |
| `scripts/` | `sync-pages.ts`, `adminApp.test.ts`, `manageApp.test.ts` | `predev`, `prebuild`, `precf:build`, `pretest` auto-run `pages:sync` |

---

## 3. Authoritative API & Security Contract (`src/core/apiEngine.ts`)

### Public Read-Only Routes
- `OPTIONS /api/*` -> `204 No Content`
- `HEAD /api/health` & `GET /api/health` -> Minimal public liveness (`{ ok, service, timestamp }`)
- `GET /api/config` -> `GlobalAppConfig` with FNV-1a `ETag` + `Cache-Control: public, max-age=60, stale-while-revalidate=300` (`304` on `If-None-Match`)
- `GET /api/chats` -> `{ chats, threadsByChatId, profileConfig }`
- `GET /api/chats/:id/messages` -> `{ chatId, items }`

### Blocked Public Write Routes (`403 ADMIN_ONLY`)
- `PATCH /api/config`, `POST /api/chats/profiles`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/{read,mute}`, `/api/workspace/tasks*`.

### Admin-Only Routes (`/api/admin/*`)
- `GET/HEAD /api/admin/health` (full storage telemetry)
- `GET /api/admin/schema` (installed manifests, entry/target IDs, defaults)
- `PATCH /api/admin/config` (saves config + pushes to 10-entry rollback history)
- `GET /api/admin/config/history` & `POST /api/admin/config/rollback`
- `POST /api/admin/config/reset`
- `POST /api/admin/chats/profiles`
- `PATCH /api/admin/chats/:id`, `PATCH /api/admin/chats/:id/{read,mute}`, `POST /api/admin/chats/:id/messages`, `DELETE /api/admin/chats/:id/messages/:messageId`
- `GET/POST/PATCH/DELETE /api/admin/tasks` & `/api/admin/tasks/:id`
- **Auth Guard:** When `API_AUTH_TOKEN` is set in server/Cloudflare env, `/api/admin/*` requires `Authorization: Bearer <token>` or `X-API-Key` (`401 UNAUTHORIZED`; brute-force `429 RATE_LIMITED`).

---

## 4. Known Non-Blocking Observations (No Guesswork)
1. **Empty Legacy Asset Placeholder:** `src/globalAsset/entryPages/WorkspacePage/{audio,photos,videos}/.gitkeep` still exists on disk even though `WorkspacePage` was removed; Vite's `isDeployableStaticAsset` filter already excludes `.gitkeep` from `dist/`.
2. **Changelog File History:** During `ADMIN-V2-REACT-CLOUDFLARE-UPDATE`, `project/changelog/phase-and-update-logs.md` was trimmed to recent entries (`Baseline 30+`); full historical phase logs remain preserved in `notes/003-PHASE-COMPLETION-LOG.md` and `notes/BASELINE/00_*`–`33_*`.
3. **Standalone `admin/` Build & CORS:** Before visiting `http://localhost:3000/admin` in root dev mode, run `cd admin && npm install && npm run build` (or run `cd admin && npm run dev` on port `3001`). In production, set `CORS_ALLOWED_ORIGIN` on the main app to the deployed `admin/` origin.

---

## 5. Continuation Playbook (For Developers & AI Agents)
1. **Lockfiles:** Use `npm` (`package-lock.json` is canonical; `bun.lock`, `bun.lockb`, `yarn.lock`, `pnpm-lock.yaml` are gitignored).
2. **Before Any Code Edit:** Follow `AGENTS.md` — record a Scope-Locked plan in `notes/<UPDATE-NAME>/` anchored to `Baseline 34` before editing source files.
3. **Verification Gate:**
   - Root app: `npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build`
   - Standalone `admin/`: `cd admin && npm install && npm run typecheck && npm run build`
