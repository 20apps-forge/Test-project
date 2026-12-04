# Baseline 32 — Pre-`ADMIN-V2-REACT-CLOUDFLARE-UPDATE` Verified Baseline Freeze

> **Status:** **ACTIVE AUTHORITATIVE PRE-UPDATE BASELINE (Supersedes Baseline 31)**
> **Freeze Timestamp:** `2026-12-04T18:02:00+06:00`
> **Commit Anchor (Both Mirrors):** `92f31972777a22334aa7bc3665b4cf583a482cbe` (`Gitea ha4k/Test-project` & `GitHub 20apps-forge/Test-project`)
> **Predecessor:** [`31_GITEA_GITHUB_SYNC_AND_LOCKFILE_HYGIENE_BASELINE_FREEZE.md`](./31_GITEA_GITHUB_SYNC_AND_LOCKFILE_HYGIENE_BASELINE_FREEZE.md)
> **Forensic Audit Report:** [`notes/023-ADMIN-V2-REACT-CLOUDFLARE-FORENSIC-AUDIT-REPORT.md`](../023-ADMIN-V2-REACT-CLOUDFLARE-FORENSIC-AUDIT-REPORT.md)
> **Update Track:** [`notes/ADMIN-V2-REACT-CLOUDFLARE-UPDATE/README.md`](../ADMIN-V2-REACT-CLOUDFLARE-UPDATE/README.md) (`0 / 4` Phases — Planning Complete, Implementation Pending)

---

## 1. Frozen Snapshot Summary (`92f3197`)
- **Public App (`src/`):** 100% Read-Only & config-driven (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`). `WorkspacePage` removed; zero public mutations or admin CTA links.
- **Backend (`src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts`):**
  - Public routes: `GET /api/health`, `GET /api/config` (`ETag`/`304`), `GET /api/chats`, `GET /api/chats/:id/messages`. Public write paths return `403 ADMIN_ONLY`.
  - Admin routes (`/api/admin/*`): `GET /api/admin/health`, `GET /api/admin/schema`, `PATCH /api/admin/config`, `GET /api/admin/config/history`, `POST /api/admin/config/rollback`, `POST /api/admin/config/reset`, `/api/admin/chats/*`, `/api/admin/tasks*`, protected by constant-time `API_AUTH_TOKEN` when configured.
- **Current `admin/` Control Center V2 (Pre-Refactor State):**
  - `admin/index.html` (`207` lines, `7,228 B`)
  - `admin/styles.css` (`805` lines, `13,203 B`)
  - `admin/app.js` (`1,223` lines, `41,665 B`) — monolithic vanilla JS, zero React/Vite/Tailwind build pipeline, no `admin/package.json`, no `admin/wrangler.toml`, no `admin/CLOUDFLARE-DEPLOY.md`.
- **Root Stack Versions (`package.json`):** `react@^19.0.1`, `react-dom@^19.0.1`, `vite@^8.3.0`, `@vitejs/plugin-react@^6.1.1`, `tailwindcss@^4.3.3`, `@tailwindcss/vite@^4.3.3`, `lucide-react@^0.546.0`, `typescript@^7.0.2`.
