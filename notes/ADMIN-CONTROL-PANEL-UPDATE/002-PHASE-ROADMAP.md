# 002 — Phased A–Z Implementation Roadmap

> **Track:** `ADMIN-CONTROL-PANEL-UPDATE` (`4` Phases)
> **Rule:** Complete and verify each phase (`npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build`) before starting the next phase.

---

### Phase 01 — Backend Admin Schema, Config Reset & Live Data Endpoints
- **Goal:** Give any decoupled HTTP client full schema discovery and A-to-Z database mutation capabilities without touching frontend UI.
- **Tasks:**
  1. In `src/core/apiEngine.ts`, enforce `API_AUTH_TOKEN` on all `/api/admin/*` requests (including `GET`) whenever `expectedAuthToken` is set (`ADMIN-05`).
  2. Add `GET /api/admin/schema` returning `PAGE_MANIFESTS`, `INSTALLED_ENTRY_PAGE_IDS`, `INSTALLED_TRG_PAGE_IDS`, `INSTALLED_TRG_ROUTE_IDS`, `DEFAULT_PAGES_CONFIG`, and `GLOBAL_APP_CONFIG` (`ADMIN-01`).
  3. Add `POST /api/admin/config/reset`, `PATCH /api/admin/chats/:id`, and `DELETE /api/admin/chats/:id/messages/:messageId` with strict validation, `withMutationLock`, and `persistState()` rollback (`ADMIN-02`).
  4. Add unit/integration tests in `server.test.ts` and `functions/api/cloudflareApi.test.ts`.

### Phase 02 — Standalone `admin/` Control Panel Shell, Auth & Dynamic Config Editor
- **Goal:** Create the isolated `admin/` web app with Vercel/SaaS Light-first UI, token login, DB health view, and auto-synced Global + Per-Page config forms.
- **Tasks:**
  1. Create `admin/index.html`, `admin/styles.css`, and `admin/app.js` with zero imports from `src/`.
  2. Implement Connection & Token Login screen (API Base URL + `API_AUTH_TOKEN`, verified via `GET /api/health` + `GET /api/admin/schema`).
  3. Implement `Overview & DB Health` view (storage mode, health status, installed entry/target page counts, active route summary).
  4. Implement `Global App Config` (`site`, `routing`, `popup`, `profiles`) and `Pages (Auto-Synced)` dynamic form generator driven solely by `/api/admin/schema` + `/api/config` (`PATCH /api/config` + `POST /api/admin/config/reset`).
  5. Update `vite.config.ts` to serve `/admin` in dev and exclude `dist/admin` from production `dist/` (`ADMIN-04`).

### Phase 03 — Supabase-Style Live Data Grid, JSON Inspector, Theme Toggle & Tests
- **Goal:** Complete A-to-Z live DB control (`Chats`, `Messages`, `Tasks`), live JSON diff/editor, Light/Dark theme toggle, and automated verification.
- **Tasks:**
  1. Add `Live Data` section with Supabase-style compact table for `Chats` (inline unread/mute/name edits via `PATCH /api/admin/chats/:id`), `Messages` (inspect + post + delete via `DELETE /api/admin/chats/:id/messages/:messageId`), and `Workspace Tasks` (full CRUD via `/api/workspace/tasks`).
  2. Add collapsible `Live JSON Inspector` + JSON Export/Import for `app_config` and `page_configs`.
  3. Add one-click Light/Dark theme toggle persisted in `localStorage`.
  4. Add `scripts/adminApp.test.ts` verifying dynamic schema form generation, sanitization, and zero `src/` coupling, plus `node --check admin/app.js`.

### Phase 04 — Docs Parity Sync, Full Verification Gate & Baseline Freeze
- **Goal:** Align all developer/engineering docs and freeze the verified post-update baseline.
- **Tasks:**
  1. Update `README.md`, `docs/api/http-and-edge-api.md`, `docs/architecture/codebase-structure.md`, and `project/` architecture/changelog docs.
  2. Run full verification gate (`node --check admin/app.js`, `npm run pages:sync`, `npm test`, `npm run lint`, `npm run build`, `npm run cf:build`, `npm audit --omit=dev`).
  3. Freeze `notes/BASELINE/28_ADMIN_CONTROL_PANEL_VERIFIED_BASELINE_FREEZE.md`.
