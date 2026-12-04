# 002 — Step-by-Step Phase Roadmap (`ADMIN-V2-REACT-CLOUDFLARE-UPDATE`)

> **Total Phases:** `4` (`Phase 01` – `Phase 04`)
> **Invariant:** Public `src/` pages, backend `src/core/apiEngine.ts`, `server.ts`, `functions/`, and `manage/` remain **100% untouched** across all phases (except `vite.config.ts` dev `/admin` middleware in Phase 03).

---

## Phase 01 — Standalone `admin/` React 19 + Vite 8 + Tailwind CSS v4 Scaffold & Typed API Client
- **Resolves:** `ADM-V2-01` (foundation), `ADM-V2-02` (build config).
- **Exact Scope Lock:** `admin/package.json`, `admin/tsconfig.json`, `admin/vite.config.ts`, `admin/index.html`, `admin/src/{index.css,types.ts,api.ts,main.tsx}`.
- **Key Deliverables:**
  - `admin/package.json` pinned to root versions (`react@^19.0.1`, `react-dom@^19.0.1`, `vite@^8.3.0`, `@vitejs/plugin-react@^6.1.1`, `tailwindcss@^4.3.3`, `@tailwindcss/vite@^4.3.3`, `lucide-react@^0.546.0`, `typescript@^7.0.2`).
  - `admin/src/types.ts` & `admin/src/api.ts` covering all `/api/admin/*` + `/api/config` + `/api/chats` typed requests (`Authorization: Bearer <token>`, `cache: 'no-store'`).
- **Verification Gate:** `cd admin && npm install && npm run typecheck && npm run build`.

## Phase 02 — Compact Modular React UI Components & Feature Parity
- **Resolves:** `ADM-V2-01` (complete), `ADM-V2-04`.
- **Exact Scope Lock:** `admin/src/App.tsx`, `admin/src/components/{AuthGate,TopBar,Sidebar,OverviewSection,ConfigSection,LiveDataSection,HistorySection,JsonInspectorSection,LivePreviewPane,ConfirmBar}.tsx`, and removal of legacy `admin/styles.css` & `admin/app.js`.
- **Key Deliverables:**
  - 1:1 feature parity with V2: Light/Dark theme (`localStorage`), Sidebar Page Search, Dynamic `Global App Config` + per-page `pages.<id>` form controls, Live Data (`Chats`, `Messages`, `Admin Tasks`), 1-Click Config Rollback History (last 10 snapshots), JSON Inspector & Export, Live Split Preview (`Desktop 1440px` / `Mobile 390px`).
  - Persist `apiBaseUrl` in `localStorage` (never `authToken`, never `VITE_API_AUTH_TOKEN`), and replace blocking `window.confirm()` with inline `ConfirmBar`.
- **Verification Gate:** `cd admin && npm run typecheck && npm run build` (`0` TS errors, clean `admin/dist/`).

## Phase 03 — Cloudflare Build-Ready Config, Dev Middleware Parity & Automated Tests
- **Resolves:** `ADM-V2-02` (complete), `ADM-V2-03`.
- **Exact Scope Lock:** `admin/wrangler.toml`, `admin/public/_headers`, `admin/CLOUDFLARE-DEPLOY.md`, `vite.config.ts` (`/admin` dev middleware), and `scripts/adminApp.test.ts`.
- **Key Deliverables:**
  - `admin/wrangler.toml` (`pages_build_output_dir = "dist"`), `admin/public/_headers` (`no-store` HTML, immutable `/assets/*`, security headers), and `admin/CLOUDFLARE-DEPLOY.md` (Dashboard + CLI deploy + `CORS_ALLOWED_ORIGIN` guide).
  - `vite.config.ts` serving `admin/dist/` at `/admin` in dev mode (with clear fallback hint if `admin/dist/` is not yet built), while keeping `dist/admin` excluded from main app `dist/`.
  - Updated `scripts/adminApp.test.ts` verifying React/Vite/Tailwind structure, zero `src/` coupling, `/api/admin/*` endpoints, and Cloudflare config.
- **Verification Gate:** `npm run lint`, `npm test`, `npm run build`, `npm run cf:build`.

## Phase 04 — Documentation Parity Sync & Baseline 33 Freeze
- **Resolves:** `ADM-V2-05`.
- **Exact Scope Lock (Docs-Only):** `README.md`, `AGENTS.md`, `docs/**`, `project/**`, `notes/**`, and `notes/BASELINE/33_ADMIN_V2_REACT_CLOUDFLARE_BASELINE_FREEZE.md`.
- **Verification Gate:** `0` broken relative Markdown links + full `npm test && npm run lint && npm run cf:build` sign-off.
