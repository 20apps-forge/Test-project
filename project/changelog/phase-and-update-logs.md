# Phase & Update History Log

Chronological log of all verified phases and architectural updates.

---

## 0. `PRODUCTION-HARDENING-024-UPDATE` — Phase 04: Docs Parity Sync & `Baseline 36` Freeze (`2026-12-04`)
- **Scope Lock Verified (`docs/**`, `notes/{MANIFEST,BASELINE/MANIFEST,BASELINE/36_*,PRODUCTION-HARDENING-024-UPDATE/*}.md`, `project/changelog/phase-and-update-logs.md` — Zero Runtime Code Changes):**
  - Synced `docs/api/http-and-edge-api.md` & `docs/coverage-and-qa-report.md` (`7`-table SQL `config_history`, `admin/` Control Center V2, `lint:admin`/`build:admin`, and `AUDIT-06` intentional read-only demo controls).
  - Updated manifests and froze `notes/BASELINE/36_POST_PRODUCTION_HARDENING_024_BASELINE_FREEZE.md` (`4/4` phases completed).

## 0. `PRODUCTION-HARDENING-024-UPDATE` — Phase 03: Dead Code Hygiene & Root Build/Test Sync (`2026-12-04`)
- **Scope Lock Verified (`src/components/entryPages/ChatsPage/sections/{ChatComposer.tsx,index.ts}`, `src/globalAsset/entryPages/WorkspacePage/**`, `package.json` — Zero Active Public UI or `admin/src/**` Changes):**
  - Deleted unused `ChatComposer.tsx` and removed its export from `sections/index.ts`; deleted orphaned `WorkspacePage/{audio,photos,videos}/.gitkeep` directories (`AUDIT-05`).
  - Added `lint:admin` (`npm --prefix admin run typecheck`) and `build:admin` (`npm --prefix admin run build`) to `package.json`, wiring `lint:admin` into `npm run lint` (`AUDIT-07`).

## 0. `PRODUCTION-HARDENING-024-UPDATE` — Phase 02: Admin Control Center V2 UI Parity & `jsonDraft` Sync (`2026-12-04`)
- **Scope Lock Verified (`admin/src/{types.ts,api.ts,App.tsx}`, `admin/src/components/{LiveDataSection.tsx,ConfigSection.tsx}`, `scripts/adminApp.test.ts` — Zero `src/**`, `server.ts`, or `functions/**` Changes):**
  - Added `ProfileConfig` type (`admin/src/types.ts`) and `applyAdminChatProfiles` (`POST /api/admin/chats/profiles`) + `hasBlueDot`, `details`, `linkedChatId`, `title`, `priority` support (`admin/src/api.ts`).
  - Added **USA Girls Profile Generator** bar, `hasBlueDot` chat toggle, and full Task editing/creation controls (`admin/src/components/LiveDataSection.tsx`, `admin/src/App.tsx`).
  - Synced `jsonDraft` + `jsonErr` with `value` via `useEffect` (`admin/src/components/ConfigSection.tsx`) and added assertions in `scripts/adminApp.test.ts`.

## 0. `PRODUCTION-HARDENING-024-UPDATE` — Phase 01: SQL `config_history` Persistence (`2026-12-04`)
- **Scope Lock Verified (`src/core/db/{schema.ts,sqlStateStore.ts,sqlStateStore.test.ts}` — Zero `src/pages/**`, `src/components/**`, `admin/**`, or `kvStateStore.ts` Changes):**
  - Added `config_history` (`id`, `saved_at`, `config_json`, `sort_order`) as the 7th table in `SCHEMA_STATEMENTS` (`src/core/db/schema.ts`).
  - Added `config_history` hydration (with safe per-row JSON parsing and 10-entry cap) in `load()` and persistence in `executeSnapshotStatements()` + `writeSnapshotWithD1Batch()` (`src/core/db/sqlStateStore.ts`).
  - Updated `SCHEMA_STATEMENTS.length` check (`7`) and added `AUDIT-01` roundtrip + corrupt-row resilience test (`src/core/db/sqlStateStore.test.ts`).

## 0. `ADMIN-V2-REACT-CLOUDFLARE-UPDATE` — Phase 01: Standalone `admin/` React + Vite + Tailwind CSS v4 Scaffold & Typed API Client (`2026-12-04`)
- **Scope Lock Verified (`admin/package.json`, `admin/tsconfig.json`, `admin/vite.config.ts`, `admin/index.html`, `admin/src/{index.css,types.ts,api.ts,main.tsx}` — Zero `src/**`, `server.ts`, `functions/**`, `manage/**`, or root `package.json` Changes):**
  - Added standalone `admin/package.json` (`react@^19.0.1`, `vite@^8.3.0`, `@tailwindcss/vite@^4.3.3`, `lucide-react@^0.546.0`, `typescript@^7.0.2`), `admin/tsconfig.json` (`strict: true`), and `admin/vite.config.ts` (`base: './'`, `outDir: 'dist'`).
  - Added `admin/src/types.ts` and `admin/src/api.ts` with typed `/api/admin/*`, `/api/config`, and `/api/chats` wrappers, `10000ms` `AbortController` timeouts, `AdminApiError`, `localStorage` `apiBaseUrl` persistence, and zero `VITE_*` token exposure.
  - Updated `admin/index.html`, `admin/src/index.css` (Tailwind v4 + `[data-theme="dark"]` variant), and `admin/src/main.tsx` (`9da48e3`).

## 0. Baseline 30 — Post-`PUBLIC-READONLY-ADMIN-V2-UPDATE` Full Completion & Freeze (`2026-12-04`)
- **Track Completed (`4 / 4` Phases):**
  - **Phase 01 (`Backend Strict Read-Only Public API & Admin-Only Isolation`):** Slimmed public `GET /api/health`, added full `GET /api/admin/health`, added `ETag` + `Cache-Control: public, max-age=60, stale-while-revalidate=300` + `304` on `GET /api/config`, isolated all writes/tasks under `/api/admin/*` (`403 ADMIN_ONLY` on public writes), and added 10-entry config history + `POST /api/admin/config/rollback`.
  - **Phase 02 (`Pure Read-Only Static-Like Public App`):** Deleted `WorkspacePage` (`11` files), cleared `PROTECTED_CORE_PAGE_IDS` in `manage/app.js`, converted `apiClient.ts` & `workspaceStore.ts` to read-only, and stripped all composers, ticket forms, mute/read mutations, and workspace controls from `src/`.
  - **Phase 03 (`Advanced admin/ Control Center V2`):** Switched all `admin/app.js` mutations and telemetry to `/api/admin/*`, added **Live Split Preview** (`1440px` Desktop / `390px` Mobile with auto-reload), **Sidebar Search**, **1-Click Config Rollback History**, and updated `scripts/adminApp.test.ts`.
  - **Phase 04 (`Docs Parity Sync & Baseline 30 Freeze`):** Synced `README.md`, `AGENTS.md`, `docs/api/http-and-edge-api.md`, `project/changelog/phase-and-update-logs.md`, `notes/BASELINE/MANIFEST.md`, `notes/PUBLIC-READONLY-ADMIN-V2-UPDATE/{003,005}*.md`, and froze `notes/BASELINE/30_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md`.
