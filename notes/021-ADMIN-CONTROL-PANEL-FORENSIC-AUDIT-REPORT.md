# 021 — Standalone Admin Control Panel Forensic Audit Report

> **Active Baseline:** [`notes/BASELINE/27_PRE_ADMIN_CONTROL_PANEL_BASELINE_FREEZE.md`](./BASELINE/27_PRE_ADMIN_CONTROL_PANEL_BASELINE_FREEZE.md) (`95a7148e1c3d10f2d04de3f6284d80c66d6f0539`)
> **Audit Scope:** Read-only forensic inspection of `src/core/apiEngine.ts`, `src/generated/pages.manifest.gen.ts`, `src/core/db/sqlStateStore.ts`, `vite.config.ts`, `server.ts`, `functions/api/[[path]].ts`, and `manage/` to define exact requirements for a **zero-coupling, schema-driven standalone Admin Control Panel (`admin/`)**.

---

## 1. Executive Summary
The current codebase already persists `app_config`, `page_configs`, `chats`, `messages`, and `workspace_tasks` via `src/core/apiEngine.ts` + `src/core/db/sqlStateStore.ts`, and auto-generates page manifests in `src/generated/pages.manifest.gen.ts` via `scripts/sync-pages.ts`. However, **6 concrete gaps (`ADMIN-01`–`ADMIN-06`)** prevent a standalone, zero-coupling Admin Control Panel from managing the entire system live from the database without editing admin code when pages are added or removed.

---

## 2. Verified Findings & Exact Code Block Proofs

### `ADMIN-01` (High) — `/api/config` Does Not Expose Installed Page Manifests or Route Metadata
- **File:** `src/core/apiEngine.ts` (lines `543–546`)
- **Proof:**
```ts
    if (pathname === '/api/config') {
      if (method === 'GET') {
        return respondJson({ config: appConfig });
      }
```
- **Gap:** A standalone `admin/` app with zero imports from `src/` cannot discover which entry/target pages are currently installed (`PAGE_MANIFESTS`, `INSTALLED_ENTRY_MANIFESTS`, `INSTALLED_TRG_MANIFESTS`, `INSTALLED_TRG_ROUTE_IDS`), nor can it render dynamic page config forms or route dropdowns automatically when pages are added or removed via `npm run pages:sync`.
- **Fix:** Add `GET /api/admin/schema` (protected by `API_AUTH_TOKEN` when configured) returning `{ manifests: PAGE_MANIFESTS, entryPageIds: INSTALLED_ENTRY_PAGE_IDS, trgPageIds: INSTALLED_TRG_PAGE_IDS, trgRouteIds: INSTALLED_TRG_ROUTE_IDS, defaultPagesConfig: DEFAULT_PAGES_CONFIG, defaultGlobalConfig: GLOBAL_APP_CONFIG }`.

### `ADMIN-02` (High) — Missing Admin Config Reset & Live Chat/Message Management Endpoints
- **File:** `src/core/apiEngine.ts` (lines `569–575`, `781–817`)
- **Proof:**
```ts
    if (method === 'GET' && pathname === '/api/chats') {
      return respondJson({
        chats,
        threadsByChatId: buildThreadsRecord(),
        profileConfig,
      });
    }
```
- **Gap:** While `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, and `PATCH /api/chats/:id/mute` exist, there is no endpoint to reset `appConfig` back to `GLOBAL_APP_CONFIG` defaults (`POST /api/admin/config/reset`), update chat metadata/unread state (`PATCH /api/admin/chats/:id`), or delete a specific thread message (`DELETE /api/admin/chats/:id/messages/:messageId`) for A-to-Z live DB control.
- **Fix:** Add `POST /api/admin/config/reset`, `PATCH /api/admin/chats/:id`, and `DELETE /api/admin/chats/:id/messages/:messageId` inside `src/core/apiEngine.ts` with full validation, `withMutationLock`, and `persistState()` rollback on failure.

### `ADMIN-03` (High) — No Standalone `admin/` Control Panel UI Exists
- **File:** `vite.config.ts` (lines `53–97`, `156–160`)
- **Proof:**
```ts
          server.middlewares.use('/manage', (req, res, next) => {
            ...
          });
```
- **Gap:** Only the dev-only `manage/` Page Manager (`manage/app.js`) exists for editing local page files. There is no standalone `admin/` SPA (`admin/index.html`, `admin/styles.css`, `admin/app.js`) implementing the approved **Vercel/SaaS Light-first shell (+ Dark Mode toggle) + Supabase-style live data grid + dynamic schema-driven config forms**.

### `ADMIN-04` (Medium) — `vite.config.ts` Must Serve `/admin` in Dev and Exclude `dist/admin` from Main App Production Bundle
- **File:** `vite.config.ts` (lines `156–160`)
- **Proof:**
```ts
          // Never publish dev-only manage/ tooling into production dist/
          const distManageDir = path.resolve(distDir, 'manage');
          if (fs.existsSync(distManageDir)) {
            fs.rmSync(distManageDir, { recursive: true, force: true });
          }
```
- **Gap:** `vite.config.ts` must mirror `/manage` isolation for `/admin` (serving `/admin` in Vite dev server with path-traversal protection + `no-store` + `nosniff`, and stripping `dist/admin` if ever copied into main `dist/`) so `admin/` remains 100% decoupled and independently deployable.

### `ADMIN-05` (Medium) — Admin Panel Token Auth & `GET /api/admin/*` Read Protection
- **File:** `src/core/apiEngine.ts` (lines `1125–1135`)
- **Proof:**
```ts
      const isMutatingRequest = method !== 'GET' && method !== 'HEAD';
      if (expectedAuthToken && (isMutatingRequest || options.requireAuthForReads)) {
```
- **Gap:** `/api/admin/*` endpoints expose full `PAGE_MANIFESTS` and admin mutation capabilities. When `expectedAuthToken` is set, **all** `/api/admin/*` routes (including `GET /api/admin/schema`) must always require valid `API_AUTH_TOKEN` even if `REQUIRE_AUTH_FOR_READS` is `false` for public app reads.

### `ADMIN-06` (Low) — Documentation, Tests & Governance Parity
- **Files:** `server.test.ts`, `functions/api/cloudflareApi.test.ts`, `scripts/adminApp.test.ts` (new), `docs/`, `project/`, `notes/`
- **Gap:** Automated tests and developer/governance documentation must cover `/api/admin/*`, `admin/` isolation, and schema-driven config rendering.
