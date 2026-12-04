# 005 — Actual Implementation Status (`ADMIN-V2-REACT-CLOUDFLARE-UPDATE`)

## 1. Currently Working Features (Baseline 32 — `92f3197`)
- Standalone vanilla `admin/` Control Center V2 (`admin/{index.html,styles.css,app.js}`): Auth Gate, DB Health pill, Global & Per-Page Config editor, Live Data (`Chats`, `Messages`, `Admin Tasks`), 10-snapshot Config Rollback History, JSON Inspector & Export, Sidebar Search, Light/Dark theme, and Live Split Preview (`1440px`/`390px`).
- Backend `/api/admin/*` routes and `403 ADMIN_ONLY` public write isolation (`src/core/apiEngine.ts`).
- 100% Read-Only Public App (`src/`) with zero `WorkspacePage` or admin CTAs.

## 2. Features Planned (`Phase 01` – `Phase 04`)
- [ ] `Phase 01`: Standalone `admin/` React 19 + Vite 8 + Tailwind CSS v4 + TypeScript scaffold & typed `api.ts` client.
- [ ] `Phase 02`: Modular React UI components (`AuthGate`, `TopBar`, `Sidebar`, `OverviewSection`, `ConfigSection`, `LiveDataSection`, `HistorySection`, `JsonInspectorSection`, `LivePreviewPane`, `ConfirmBar`), `apiBaseUrl` persistence, and legacy `admin/{styles.css,app.js}` removal.
- [ ] `Phase 03`: Cloudflare Pages `admin/wrangler.toml`, `admin/public/_headers`, `admin/CLOUDFLARE-DEPLOY.md`, `vite.config.ts` `/admin` middleware update, and `scripts/adminApp.test.ts` parity.
- [ ] `Phase 04`: Full docs parity sync & Baseline 33 freeze.
