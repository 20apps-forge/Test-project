# 006 — Exact Code Patch Specification (`ADMIN-CONTROL-PANEL-UPDATE`)

> **Note:** Specifications below are pre-implementation blueprints locked to `Baseline 27` (`95a7148e1c3d10f2d04de3f6284d80c66d6f0539`).

---

## 1. `src/core/apiEngine.ts` (`Phase 01`)

### Patch 1A — Enforce Auth on `/api/admin/*` Reads (`lines 1124–1126`)
**BEFORE:**
```ts
      const isMutatingRequest = method !== 'GET' && method !== 'HEAD';
      if (expectedAuthToken && (isMutatingRequest || options.requireAuthForReads)) {
```
**AFTER:**
```ts
      const isMutatingRequest = method !== 'GET' && method !== 'HEAD';
      const isAdminRoute = pathname.startsWith('/api/admin/');
      if (expectedAuthToken && (isMutatingRequest || options.requireAuthForReads || isAdminRoute)) {
```

### Patch 1B — Add `GET /api/admin/schema` & `POST /api/admin/config/reset` (`after line 567`)
- Import `DEFAULT_PAGES_CONFIG`, `INSTALLED_ENTRY_PAGE_IDS`, `INSTALLED_TRG_PAGE_IDS`, `INSTALLED_TRG_ROUTE_IDS`, `PAGE_MANIFESTS` from `'../generated/pages.manifest.gen'`.
- `GET /api/admin/schema` returns:
  ```ts
  return respondJson({
    manifests: PAGE_MANIFESTS,
    entryPageIds: INSTALLED_ENTRY_PAGE_IDS,
    trgPageIds: INSTALLED_TRG_PAGE_IDS,
    trgRouteIds: INSTALLED_TRG_ROUTE_IDS,
    defaultGlobalConfig: GLOBAL_APP_CONFIG,
    defaultPagesConfig: DEFAULT_PAGES_CONFIG,
  });
  ```
- `POST /api/admin/config/reset` resets `appConfig = resolveGlobalAppConfig({}, GLOBAL_APP_CONFIG)` inside `withMutationLock`, calls `persistState()` (rolling back on error), and returns `{ config: appConfig }`.

### Patch 1C — Add `PATCH /api/admin/chats/:id` & `DELETE /api/admin/chats/:id/messages/:messageId`
- `PATCH /api/admin/chats/:id`: validates `name` (`1..120` chars), `isUnread` (`boolean`), `isMuted` (`boolean`), `hasBlueDot` (`boolean`), persists via `persistState()` with rollback.
- `DELETE /api/admin/chats/:id/messages/:messageId`: removes matching message from `messagesByChatId`, updates `chat.lastMsg` preview, persists via `persistState()` with rollback.

---

## 2. `vite.config.ts` (`Phase 02`)
- Mirror `serve-dev-manage-tool` for `/admin` (serving `admin/` directory in `apply: 'serve'` with `path.resolve` traversal guard, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`).
- In `copy-unbundled-src-assets` `closeBundle`, remove `dist/admin` if present so `admin/` never leaks into main app `dist/`.

---

## 3. Standalone `admin/` Module (`Phase 02` & `Phase 03`)
- `admin/index.html`: App shell (`48px` top bar, `232px` left sidebar, main workspace canvas, token auth modal/gate, Light/Dark theme attribute).
- `admin/styles.css`: Vercel/SaaS Light-first CSS variables (`--bg`, `--surface`, `--border: 1px`, `--accent`, `--mono`), Dark Mode overrides (`[data-theme="dark"]`), responsive drawer below `960px`.
- `admin/app.js`: Pure ES module / vanilla JS (zero build step, zero `src/` imports) with:
  - `connectAndHydrate()` (`GET /api/health` + `GET /api/admin/schema` + `GET /api/config`)
  - `renderGlobalConfigForm()` & `renderDynamicPageConfigForm(pageId)` (auto-generates Toggle / Number / Select / Text / Nested Object / Array controls from `schema` + `config`)
  - `renderLiveDataTables()` (Supabase-style grid for `Chats`, `Messages`, `Tasks`)
  - `renderJsonInspector()` (live diff, validation, export/import)
