# 006 — Exact Code Patch Specification (`BEFORE -> AFTER`)

- **Locked Baseline:** `Baseline 37`
- **Source Audit:** [`notes/025-FULL-PROJECT-DEEP-FORENSIC-AUDIT-REPORT.md`](../025-FULL-PROJECT-DEEP-FORENSIC-AUDIT-REPORT.md)
- **Strict Rule:** Every patch below maps 1:1 to a verified `AUDIT25-*` finding inside its locked phase. Do not apply any patch until its phase is explicitly approved.

---

## PHASE 01 PATCHES (`AUDIT25-01`, `AUDIT25-02`, `AUDIT25-07`)

### 1.1 `src/components/entryPages/index.ts:1-3` (`AUDIT25-01`)
**BEFORE:**
```ts
export * as ChatsPageComponents from './ChatsPage';
export * as InstagramEntryPageComponents from './InstagramEntryPage';
export * as WorkspacePageComponents from './WorkspacePage';
```
**AFTER:**
```ts
export * as ChatsPageComponents from './ChatsPage';
export * as InstagramEntryPageComponents from './InstagramEntryPage';
```

### 1.2 Delete Orphaned Legacy Admin Files (`AUDIT25-07`, `AUDIT25-02`)
- **DELETE** `admin/app.js` (`41,665` bytes)
- **DELETE** `admin/styles.css` (`13,203` bytes)

### 1.3 `server.test.ts:1172-1175` (`AUDIT25-01`, `AUDIT25-02`)
**BEFORE:**
```ts
test('Phase 01 (ADMIN-01, ADMIN-02, ADMIN-05): /api/admin/schema, config reset, chat patch, message delete & admin read auth', async () => {
  await withApiServer(
    async (baseUrl) => {
```
**AFTER:**
```ts
test('Phase 01 (ADMIN-01, ADMIN-02, ADMIN-05): /api/admin/schema, config reset, chat patch, message delete & admin read auth', async () => {
  await withServer(
    async (baseUrl) => {
```

### 1.4 `src/App.Config.test.ts:13-25, 186-200` (`AUDIT25-01`, `AUDIT25-02`)
- Remove deleted `WORKSPACE_ENTRY_PAGE_ID` import from `./entryPages` and remove assertions referencing `ENTRY_PAGE_IDS.workspace` / `pages['workspace-control']`; assert all `4` installed built-in pages (`facebook-messenger`, `instagram-direct`, `support-center`, `windows-light-page`).

### 1.5 `src/components/pageConfig.test.ts:19-39, 58-76` (`AUDIT25-01`, `AUDIT25-02`)
- Remove deleted `./entryPages/WorkspacePage/page.config` import, `WorkspacePage/page.config.tsx` entry from `PAGE_CONFIG_FILES`, and `WORKSPACE_PAGE_CONFIG` assertions; validate all `4` active `page.config.tsx` files.

### 1.6 `src/core/db/sqlStateStore.test.ts` & `functions/api/cloudflareApi.test.ts` (`AUDIT25-01`, `AUDIT25-02`)
- Remove `assert.equal(groupMap[ENTRY_PAGE_IDS.workspace], 'entry')` (`sqlStateStore.test.ts:141`).
- Migrate persistence-write test calls (`PATCH /api/config`, `POST /api/chats/:id/messages`, `/api/workspace/tasks*`) in `sqlStateStore.test.ts` and `cloudflareApi.test.ts` to `/api/admin/config`, `/api/admin/chats/:id/messages`, and `/api/admin/tasks*` (matching the read-only public contract), while preserving dedicated `403 ADMIN_ONLY` assertions on disabled public write routes.

### 1.7 `scripts/manageApp.test.ts:272, 635-675` (`AUDIT25-02`)
- Update `checked >= 5` -> `checked >= 4` (line `272`) to match the `4` real manifests on disk.
- Update subtest #9 to verify `PROTECTED_CORE_PAGE_IDS` behavior accurately in Phase 01 (and expand in Phase 04 when last-page protection is added to `manage/app.js`).

---

## PHASE 02 PATCHES (`AUDIT25-03`, `AUDIT25-04`, `AUDIT25-08`, `AUDIT25-09`, `AUDIT25-16` CORS, `AUDIT25-17`)

### 2.1 Production Fail-Closed Admin Auth Guard (`AUDIT25-03`)
- **Files:** `src/core/apiEngine.ts:1473-1503`, `server.ts:78-96`, `functions/api/[[path]].ts`, `.env.example`
- **Patch Spec:**
  - Add `requireAdminAuth?: boolean` to `CreateApiEngineOptions` (default `false` so local dev & tests remain ergonomic).
  - In `server.ts`, set `requireAdminAuth: options.requireAdminAuth ?? (env.NODE_ENV === 'production' && env.ALLOW_UNAUTHENTICATED_ADMIN !== 'true')`.
  - In `functions/api/[[path]].ts`, allow `ALLOW_UNAUTHENTICATED_ADMIN` / `REQUIRE_ADMIN_AUTH` env control.
  - In `apiEngine.ts`:
```ts
const isAdminRoute = pathname.startsWith('/api/admin/');
if (isAdminRoute && options.requireAdminAuth && !expectedAuthToken) {
  return respondError(
    503,
    'Admin API is disabled until API_AUTH_TOKEN is configured',
    'ADMIN_AUTH_NOT_CONFIGURED'
  );
}
```

### 2.2 Safe `GET /api/config` Cache Headers (`AUDIT25-04`)
- **File:** `src/core/apiEngine.ts:636-657`
- **BEFORE:**
```ts
'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
```
- **AFTER:**
```ts
const configCacheControl =
  expectedAuthToken && options.requireAuthForReads
    ? 'private, no-store'
    : 'public, max-age=0, must-revalidate';
const varyHeader =
  expectedAuthToken && options.requireAuthForReads
    ? 'Origin, Authorization, X-Api-Key'
    : 'Origin';
// Apply configCacheControl + Vary on both 304 and 200 responses
```

### 2.3 Call-Aware Message Delete (`AUDIT25-08`)
- **File:** `src/core/apiEngine.ts:855-859`
- **BEFORE:**
```ts
const latestText = [...nextItems]
  .reverse()
  .find((m) => m.kind === 'text' && typeof m.text === 'string' && m.text.trim().length > 0);
chat.lastMsg = latestText?.text ?? 'No messages';
```
- **AFTER:**
```ts
const latestItem = nextItems.length > 0 ? nextItems[nextItems.length - 1] : undefined;
if (latestItem?.kind === 'text' && typeof latestItem.text === 'string' && latestItem.text.trim()) {
  chat.lastMsg = latestItem.text;
  chat.isMissedCall = false;
} else if (latestItem?.kind === 'call') {
  chat.lastMsg = `You missed a call from ${chat.name}.`;
  chat.isMissedCall = true;
} else {
  chat.lastMsg = 'No messages';
  chat.isMissedCall = false;
}
```

### 2.4 Strict `PATCH /api/admin/chats/:id` & Rollback Validation (`AUDIT25-09`)
- **File:** `src/core/apiEngine.ts:695-702, 768-813`
- Add `ALLOWED_CHAT_PATCH_KEYS = new Set(['name', 'isUnread', 'isMuted', 'hasBlueDot'])` and reject any unknown key in `body` with `400 INVALID_CHAT_PATCH`.
- In `POST /api/admin/config/rollback`, check `if ('__nonObjectPayload' in bodyRes.value)` and return `400 INVALID_ROLLBACK_ID`.

### 2.5 Multi-Origin CORS Allowlist (`AUDIT25-16`)
- **Files:** `src/core/apiEngine.ts:127-136`, `server.ts:94-96, 156-166`, `functions/api/[[path]].ts`
- Parse comma-separated origins in `CORS_ALLOWED_ORIGIN` (`https://admin.example.com,http://localhost:3001`), match incoming `request.headers.get('origin')`, emit matched origin in `Access-Control-Allow-Origin` plus `Vary: Origin`.

### 2.6 Empty `config_history` Snapshot Array (`AUDIT25-17`)
- **File:** `src/core/db/sqlStateStore.ts:260-280`
- When any persisted table has data and `historyRows.length === 0`, set `snapshot.configHistory = []` explicitly so isolates clear stale in-memory history.

---

## PHASE 03 PATCHES (`AUDIT25-05`, `AUDIT25-06`, `AUDIT25-10..15`, `AUDIT25-16` Vite, `AUDIT25-18`)

### 3.1 Redirect `/admin` -> `/admin/` (`AUDIT25-05`)
- **File:** `vite.config.ts:98-109`
- When `(req.originalUrl ?? '').split('?')[0] === '/admin'`, respond `302` with `Location: /admin/${query}` so `./assets/*` always resolves under `/admin/assets/*`.

### 3.2 Root-Safe `admin/vite.config.ts` (`AUDIT25-16`)
- **File:** `admin/vite.config.ts:1-16`
- Pin `root: ADMIN_DIR` (`path.dirname(fileURLToPath(import.meta.url))`) and `build.outDir: path.resolve(ADMIN_DIR, 'dist')`.

### 3.3 Cross-Origin `LivePreviewPane` & URL Scheme Safety (`AUDIT25-06`)
- **Files:** `admin/src/api.ts`, `admin/src/components/LivePreviewPane.tsx:20-22, 67-88`, `server.ts:98-107`, `public/_headers`
- Add `isValidHttpUrl(raw)` helper in `admin/src/api.ts`; ensure `LivePreviewPane` only passes `http:`/`https:` URLs to `<iframe src>` and `<a href>` (falling back safely to `window.location.origin`).
- In `server.ts`: when `ADMIN_FRAME_ANCESTORS` (or explicit non-`*` `CORS_ALLOWED_ORIGIN`) is configured, emit `Content-Security-Policy: frame-ancestors 'self' <origins>` instead of blocking cross-origin Admin preview with `X-Frame-Options: SAMEORIGIN`. Keep `X-Frame-Options: SAMEORIGIN` by default when no Admin frame ancestor is configured.

### 3.4 Admin V2 Form, State, Busy-Lock & Scoped Save Fixes (`AUDIT25-13`, `AUDIT25-14`, `AUDIT25-15`)
- **`admin/src/components/ConfigSection.tsx:94-108`:** Use local `numDraft` string state (synced via `useEffect`) for number inputs so clearing does not coerce `"" -> 0`; commit on valid finite input.
- **`admin/src/App.tsx:149-164, 344-354, 442-503`:**
  - Block `'__proto__'`, `'constructor'`, `'prototype'` keys in `handleUpdatePath`.
  - Send scoped section patch (only `pages[activePageId]` on page views, or only top-level global sections on `global` view) instead of overwriting untouched sections.
  - Return `Promise<boolean>` from `onSendMessage` and `onCreateTask` (`true` on success, `false` on error).
- **`admin/src/components/LiveDataSection.tsx:61-123`:**
  - Sync `profileMode`/`profileScope` with `profileConfig` via `useEffect`.
  - Clear `chatNames` when `chats` updates from `Apply Profiles`/`Refresh`; clear `taskDrafts` entry after task save.
  - Add `msgBusy` & `taskBusy` locks and only clear inputs when `await onSendMessage(...)` / `await onCreateTask(...)` returns `true`.
- **`admin/src/components/OverviewSection.tsx:18`:** Render `!health ? 'Offline / Unknown' : health.storageHealthy ? 'Healthy (200)' : 'Degraded (503)'`.
- **`admin/src/components/JsonInspectorSection.tsx:17-21`:** Format `draftConfig ? JSON.stringify(draftConfig, null, 2) : '{}'`.

### 3.5 Public Runtime & Dead-Config Cleanup (`AUDIT25-10`, `AUDIT25-11`, `AUDIT25-12`, `AUDIT25-18`)
- **`src/App.tsx:165-248`:** After hydrating `hydratedConfig` & `chatsRes`, if `isInitialBoot && hydratedConfig.profiles.randomizeOnReload && hydratedConfig.profiles.defaultMode !== 'default'` and server profile is still baseline (`sourceUsed === 'baseline-default'`), apply deterministic random local USA Girls identities cleanly.
- **`src/core/workspaceStore.ts` (`SELECT_CHAT`):** Clear local `isUnread: false` / `hasBlueDot: false` on the selected chat in local UI state (pure client-side read-only view feedback, zero server write).
- **`src/App.tsx:175-180`:** If `configRes.status === 401`, display a clear message (`'Public read access requires API authorization token.'`).
- **Dead Config Cleanup (`AUDIT25-12`, `AUDIT25-18`):**
  - Remove dead fields (`showWorkspaceShortcut`, `ChatsPage.composer`, `ChatsPage.infoPanel.{muteLabel,mutedLabel}`, `Instagram.thread.{composerPlaceholder,sendLabel}`, `SupportPage.{trgPopups,form,header.workspaceTasksLabel}`, `WindowsLight.{floatingCardNotice.actionLabel,bottomBarNotice.workspaceLabel}`) from `App.Config.ts`, `entryPopup.tsx`, all `4` `page.config.tsx` files, and all `4` `page.manifest.json` files, then run `npm run pages:sync`.
  - Update `ChatsPage` `entryPopup.message` to remove `"or log a follow-up task"`.
  - Update matching tests (`App.Config.test.ts`, `pageConfig.test.ts`, `workspaceStore.test.ts`, `adminApp.test.ts`).

---

## PHASE 04 PATCHES (`AUDIT25-19`, `AUDIT25-20`)

### 4.1 `/manage/` Last-Page Protection (`AUDIT25-19`)
- **Files:** `manage/app.js:105, 585-620`, `scripts/manageApp.test.ts`
- Guard `confirmDeletePage` & `doDeletePage` so deleting a page is refused (with error toast) whenever it is the **last remaining `entry` page** or **last remaining `trg` page** in the session (or listed in `PROTECTED_CORE_PAGE_IDS`), and verify both guards in `scripts/manageApp.test.ts`.

### 4.2 100% Source-to-Docs Sync (`AUDIT25-20`)
- Update exact verified sections in:
  1. `README.md` (`7` SQL tables, `/admin/` URL, multi-origin CORS & production auth notes)
  2. `admin/CLOUDFLARE-DEPLOY.md` (`/admin/` URL, `CORS_ALLOWED_ORIGIN` multi-origin, `ADMIN_FRAME_ANCESTORS`)
  3. `docs/api/functions.md` (exact `apiClient.ts` read-only exports, exact `22` `workspaceReducer` actions, exact `/api/health` & `AppConfigView`)
  4. `docs/api/http-and-edge-api.md` (exact `Cache-Control` rules, `503 ADMIN_AUTH_NOT_CONFIGURED`, strict chat patch & rollback errors)
  5. `docs/architecture/codebase-structure.md` (remove `WorkspacePage.tsx`, update `admin/` React V2 description)
  6. `docs/reference/configuration.md` (remove `'workspace'` view, `'workspace-control'`, dead config keys; document new env vars)
  7. `docs/coverage-and-qa-report.md` (sync live verified exports, lint/test pass counts)
  8. `project/changelog/phase-and-update-logs.md` & touched `MANIFEST.md` files.
