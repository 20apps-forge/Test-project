# `026` — Post-Hardening-025 Full-Project Forensic Audit Report (100% Live Source-Code Verified)

- **Audit Date:** `2026-12-04`
- **Audit Mode:** **Strict Report-Only Forensic Audit** (zero source code modified; zero implementation plan generated in this turn)
- **Verification Basis:** Direct live inspection of source code across `src/`, `server.ts`, `functions/api/`, `admin/`, `manage/`, `scripts/`, `public/`, `vite.config.ts`, `wrangler.toml`, `.env.example`, `package.json`, `docs/`, `README.md`, and `AGENTS.md`, plus live execution of `npm run lint`, `npm test`, and `npm audit`. Zero findings were copied or guessed from prior markdown files.

---

## 1. Live Verification Snapshot (Executed Against Current Codebase)

| Check Command | Exit Code | Exact Verified Live Result |
| :--- | :---: | :--- |
| `npm run lint` (`lint:app` + `lint:functions` + `lint:admin`) | `0` | `0` TypeScript errors across root `src/`, `functions/`, and `admin/` |
| `npm test` (`pages:sync` + full test suite) | `0` | **`107 / 107` tests PASS** (`0` fail, `0` skipped, `duration_ms: 5990.15`) |
| `npm audit --omit=dev` (root) | `0` | **`found 0 vulnerabilities`** |
| `npm --prefix admin audit --omit=dev` | **`1`** | **FAILED (`ENOLOCK`)** — `admin/package-lock.json` is missing (`AUDIT26-06`) |

---

## 2. Verified Real & Fully Working Production Features (Proven From Source)

| Domain | Verified Real Capability | Source-Code Proof |
| :--- | :--- | :--- |
| **Dual Runtime API Engine** | Single zero-Node Web Standard HTTP router (`createApiEngine`) shared by Express (`server.ts`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`), supporting `OPTIONS`, `HEAD`, `GET`, `POST`, `PATCH`, `DELETE`, `100 KB` body cap, constant-time Bearer/`X-Api-Key` token comparison, sliding-window rate limiting + auth-failure throttling, and `withMutationLock` serialization. | `src/core/apiEngine.ts:1-1657`, `server.ts:89-119`, `functions/api/[[path]].ts:148-270` |
| **Multi-DB Normalized SQL Persistence (`db0`)** | 7 normalized SQL tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`) across Node (`node:sqlite`, pooled `pg`, stateless HTTP `@neondatabase/serverless`, `memory`) and Edge (`Cloudflare D1` with batch reconciliation, stateless HTTP `Neon`, `APP_STATE_KV`, `memory`). | `src/core/db/schema.ts:1-85`, `src/core/db/sqlStateStore.ts:1-844`, `src/core/db/nodeDbAdapter.ts:1-502`, `functions/api/edgeDbAdapter.ts:1-267`, `functions/api/kvStateStore.ts:1-64` |
| **Strict Public Read-Only Enforcement** | Public app calls only `GET /api/config`, `GET /api/chats`, and `GET /api/chats/:id/messages` with `ETag`/`304` revalidation. All legacy public write endpoints (`/api/config` `PATCH`, `/api/chats/profiles`, `/api/chats/:id/messages` `POST`, `/api/chats/:id/{read,mute}`, `/api/workspace/tasks*`) return `403 ADMIN_ONLY`. | `src/core/apiClient.ts:1-94`, `src/core/apiEngine.ts:690-1270` |
| **Standalone React 19 Admin Control Center V2** | Zero-`src/`-coupling React 19 + Vite 8 + Tailwind CSS v4 sub-app (`admin/`) with in-memory token `AuthGate`, `OverviewSection`, `ConfigSection`, `LiveDataSection` (Chats, Messages, USA Girls Profiles, Admin Tasks CRUD), 10-snapshot `HistorySection` rollback with `ConfirmBar`, `JsonInspectorSection` export/apply, `LivePreviewPane`, and light/dark theme persistence. | `admin/src/App.tsx:1-605`, `admin/src/api.ts:1-338`, `admin/src/components/*.tsx` |
| **JSON-Manifest Page Package Codegen** | `scripts/sync-pages.ts` scans `src/pages/{entry,trg}/*/page.manifest.json` + `Page.tsx`, validates schemas via `validatePageManifest()`, checks global `pageId`/`routeIds` uniqueness, and emits `src/generated/pages.{manifest,ui}.gen.ts`. | `scripts/sync-pages.ts:1-195`, `src/core/pageManifest.ts:397-523` |
| **Public SPA Entry/Target Routing & URL Sync** | `App.tsx` hydrates config/chats from `/api/*`, syncs `?view=&entry=&trg=&chat=` via `replaceState` + `popstate`, runs timed `ChatsEntryPopup` / `InstagramEntryPopup`, global `EntryPopup`, and one-shot `autoTrgRouting`. | `src/App.tsx:62-395, 436-570`, `src/runner/entryRouting.tsx:1-138`, `src/trgCore/TrgPageRenderer.tsx:1-68` |
| **Hybrid USA Girls Profile Engine** | `100 × 100` (`10,000`) deterministic Mulberry32 name combinations paired with 12 local portraits (`girl-01.jpg`–`girl-12.jpg`), optional `randomuser.me` enrichment with timeout (`POST /api/admin/chats/profiles`), and 3-stage `<Avatar>` fallback (`primary -> local fallback -> initials`). | `src/data/profileGenerator.ts:27-327`, `src/core/apiEngine.ts:985-1095` |
| **Offline Browser `/manage/` Page Manager** | Zero-CDN dev/standalone browser session editor (`manage/`) with pure-JS ZIP reader/writer (CRC-32 + decompression bomb limits + path-traversal checks), manifest validation, codegen regeneration, and clean `.zip` export excluding `manage/`. | `manage/app.js:1-939`, `manage/zip.js:1-257` |

---

## 3. Demo-Only / Read-Only / Mockup Surfaces (NOT Real Dynamic Workflows)

All **6** surfaces below are verified directly from live source code as static, demo-only, or client-local-only behaviors:

### `DEMO26-01` — `TopNav` Center Navigation Tabs (`Video`, `Friends`, `Marketplace`, `Gaming`)
- **File & Lines:** `src/components/entryPages/ChatsPage/layout/TopNav.tsx:8-18, 74-105` & `src/App.tsx:449`
- **Proof:** Clicking `Video`, `Friends`, `Marketplace`, or `Gaming` only dispatches `SET_TOP_TAB` to move the blue underline indicator; no separate view or feed exists.
```tsx
// src/components/entryPages/ChatsPage/layout/TopNav.tsx:81-84
onClick={() => onSelectTopTab?.(tab.id)}
aria-label={tab.label}
title={tab.id === 'home' ? 'Home' : `${tab.label} (Demo tab)`}
```

### `DEMO26-02` — Public `ChatsPage` & `InstagramEntryPage` Have Zero Real Messaging / Read-Receipt / Mute Writes
- **File & Lines:** `src/components/entryPages/ChatsPage/sections/ChatArea.tsx:87-268`, `src/pages/entry/InstagramEntryPage/Page.tsx:229-338`, `src/App.tsx:414-430`
- **Proof:** Neither entry page renders a message composer or mute control. Clicking a conversation (`handleSelectChat`) clears unread state in local browser memory only and calls `GET /api/chats/:id/messages`; reloading restores DB unread state unless an admin mutates it via `/api/admin/chats/:id/read`.
```tsx
// src/App.tsx:414-418
const handleSelectChat = async (chatId: number) => {
  const seq = bumpChatThreadSeq(chatId);
  dispatch({ type: 'SELECT_CHAT', chatId });
  const messagesRes = await fetchChatMessages(chatId);
```

### `DEMO26-03` — `ChatInfoPanel` `"Customize chat"` Accordion & `"Profile"` Button
- **File & Lines:** `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx:67-72, 162-173`
- **Proof:** `"Customize chat"` displays static text (`config.themeAccentText`) with zero theme/color controls, and the `"Profile"` action button only toggles the `'Chat info'` accordion.
```tsx
// src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx:67-72
case 'Customize chat':
  return (
    <div className="text-xs text-gray-600 bg-fb-bg rounded-lg p-3 flex items-center justify-between">
      <span>{config.themeAccentText}</span>
    </div>
  );
```

### `DEMO26-04` — Public `SupportPage` Is Static Topic Display Only
- **File & Lines:** `src/pages/trg/SupportPage/Page.tsx:40-134`
- **Proof:** Renders hardcoded `BUILTIN_TRG_ROUTE_METADATA` topic cards and tab pills (`support-help`, `support-privacy`, `support-account`, `windows-light`). No ticket form, no search, and no backend submission exist.

### `DEMO26-05` — `WindowsLightPage` (`DemoDesk Light Mockup`) Ships Lorem Ipsum Defaults & Local-Only Feedback
- **File & Lines:** `src/pages/trg/windowsLight/page.manifest.json:21-46`, `src/pages/trg/windowsLight/Page.tsx:47-53`, `src/components/trgpages/windowsLight/backgroundResolver.ts:1-2`
- **Proof:** Default manifest strings contain literal `"Lorem ipsum dolor sit amet..."` placeholder copy, `Confirm`/`Decline` buttons only set a local React string (`"... (demo)."`), and background resolution falls back to a hardcoded external Cloudinary URL (`https://res.cloudinary.com/qunqg4us/image/upload/f_auto/q_auto/f24.png`) when no local `bg.*` exists.
```json
// src/pages/trg/windowsLight/page.manifest.json:35-36
"denyFeedback": "Lorem ipsum: selection declined (demo).",
"allowFeedback": "Lorem ipsum: selection confirmed (demo)."
```

### `DEMO26-06` — Public `randomizeOnReload` Runs Client-Local Only (Never Calls `randomuser.me` or DB)
- **File & Lines:** `src/App.tsx:106-144, 232-269`
- **Proof:** Even when `profiles.defaultMode === 'auto'` and `profiles.randomizeOnReload === true`, public boot only invokes local `generateUsaGirlIdentities()` (`sourceUsed: 'builtin-local'`) in browser memory without calling `randomuser.me` or persisting to storage.
```tsx
// src/App.tsx:249-268
if (shouldRandomizeOnBoot) {
  const seed = createRandomSeed();
  const identities = generateUsaGirlIdentities(hydratedChats.length, seed);
  ...
  sourceUsed: 'builtin-local',
```

---

## 4. Markdown / Docs / Live UI Copy vs Source-Code Mismatches (`DOC26-01` – `DOC26-08`)

All **8** mismatches below were verified directly by comparing live docs/UI strings against live source code:

| ID | File & Lines | Documented / Displayed Claim | Actual Live Source Behavior |
| :--- | :--- | :--- | :--- |
| **`DOC26-01`** | `src/trgCore/trgRouting.ts:47, 59, 76, 88, 111, 117`; `src/pages/trg/SupportPage/page.manifest.json:10` | Live public `SupportPage` cards tell users to: *"post from the composer"*, *"toggle Mute in Chat info panel"*, *"submit a conversation follow-up ticket below"*, *"schedule a follow-up task in Workspace"*, and claim opening unread threads syncs read receipts to the API. | All of those public features were removed (`SupportPage` is read-only; `WorkspacePage` is deleted; public write APIs return `403 ADMIN_ONLY`). |
| **`DOC26-02`** | `docs/api/types.md:15, 35, 64, 291, 311, 315-316` | Lists deleted `ENTRY_PAGE_IDS.workspace: 'workspace-control'`, `AppConfigView = 'chats' \| 'workspace' \| 'support'`, `PopupConfig.showWorkspaceShortcut`, `EntryPopupFeatureConfig.showWorkspaceShortcut`, and wrong `SupportTrgPopupDefinition` keys (`badge, description, primaryLabel, secondaryLabel`). | `src/App.Config.ts:83, 108-114` has `'chats' \| 'support'` and zero `workspace`/`showWorkspaceShortcut`; `src/components/trgpages/SupportPage/trgPopup.tsx:10-16` uses `{ id, title, message, confirmLabel, cancelLabel }`. |
| **`DOC26-03`** | `docs/guides/configuration.md:13, 20, 41, 45-55`; `docs/guides/README.md:9`; `docs/guides/index.md:9` | Documents `?view=workspace`, `POPUP_CONFIG.showWorkspaceShortcut`, deleted `WORKSPACE_PAGE_CONFIG`, and instructs `curl -X PATCH http://127.0.0.1:3000/api/config`. | `PATCH /api/config` returns `403 ADMIN_ONLY` (`src/core/apiEngine.ts:747-753`); admin updates use `PATCH /api/admin/config`. |
| **`DOC26-04`** | `docs/architecture/overview.md:18, 50`; `docs/guides/advanced-usage.md:12` | Architecture diagram & TopNav isolation rules still list `WorkspacePage` as an active entry page. | Only `ChatsPage` and `InstagramEntryPage` exist under `src/pages/entry/`. |
| **`DOC26-05`** | `docs/architecture/internal-systems.md:9-13, 25` | Claims `workspaceReducer` has `28` transitions, claims `App.tsx` fires `PATCH /api/chats/:id/read`, lists `'workspace'` view, and references `profileNotice` banner in `WorkspacePage`. | `workspaceReducer` has `21` actions; `App.tsx` never fires `PATCH /api/chats/:id/read`; `WorkspacePage` does not exist. |
| **`DOC26-06`** | `docs/architecture/execution-flow.md:23, 29, 39, 44` | Sequence diagram depicts public boot calling `GET /api/workspace/tasks` and `POST /api/chats/profiles`, and lists `WorkspacePage` as an `EntryPopup` trigger. | Both endpoints return `403 ADMIN_ONLY`; public boot calls only `GET /api/chats` and `GET /api/config` (`src/App.tsx:169-172`). |
| **`DOC26-07`** | `docs/help/troubleshooting.md:11-21` | Attributes `INVALID_APP_CONFIG`, `INVALID_PROFILE_MODE`, `INVALID_PROFILE_SCOPE` to public `PATCH /api/config` / `POST /api/chats/profiles`, and omits `401 UNAUTHORIZED`, `403 ADMIN_ONLY`, `429 RATE_LIMITED`, `503 ADMIN_AUTH_NOT_CONFIGURED`, `503 STORAGE_WRITE_FAILED`, `404 MESSAGE_NOT_FOUND` / `SNAPSHOT_NOT_FOUND`. | Those mutations live exclusively on `/api/admin/*`, and all listed error codes are active in `src/core/apiEngine.ts`. |
| **`DOC26-08`** | `manage/docs/01-PAGES-ARCHITECTURE.md:12`; `manage/docs/05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md:10` | Still show `src/pages/entry/WorkspacePage/` in directory tree and group decision tree. | `src/pages/entry/WorkspacePage/` was deleted. |

---

## 5. Production Bugs, Security Gaps & Missing Safeguards (`AUDIT26-01` – `AUDIT26-16`)

### Summary by Severity
- **Critical:** `1` (`AUDIT26-01`)
- **High:** `3` (`AUDIT26-02` – `AUDIT26-04`)
- **Medium:** `9` (`AUDIT26-05` – `AUDIT26-13`)
- **Low:** `3` (`AUDIT26-14` – `AUDIT26-16`)
- **Total Verified Bugs & Safeguard Gaps:** **`16`**

---

### `AUDIT26-01` [CRITICAL — Security / Edge Production Fail-Open]
- **Title:** Cloudflare Pages Production Fails OPEN on `/api/admin/*` Because `NODE_ENV` Is Not Auto-Set on Cloudflare Workers
- **Exact File & Lines:** `functions/api/[[path]].ts:106-130`
- **Source-Code Proof:**
```ts
// functions/api/[[path]].ts:106-130
const isProductionEnv =
  typeof env?.NODE_ENV === 'string' &&
  env.NODE_ENV.trim().toLowerCase() === 'production';
...
requireAdminAuth:
  engineOptions.requireAdminAuth ??
  parsedRequireAdminAuth ??
  (parsedAllowUnauthAdmin === false
    ? true
    : isProductionEnv && parsedAllowUnauthAdmin !== true
      ? true
      : undefined),
```
- **Impact:** Unlike Node.js (`"start": "NODE_ENV=production tsx server.ts"` in `package.json:14`), Cloudflare Pages Functions does **not** automatically populate `env.NODE_ENV = "production"`. When deployed to Cloudflare Pages with D1 (`DB`), Neon (`DATABASE_URL`), or KV (`APP_STATE_KV`) without manually setting `NODE_ENV=production` or `REQUIRE_ADMIN_AUTH=true`, `requireAdminAuth` resolves to `undefined`. If `API_AUTH_TOKEN` is missing or unset, every `/api/admin/*` endpoint (config writes, chat/message/task CRUD, rollback, health telemetry) is publicly accessible without authentication instead of failing closed (`503 ADMIN_AUTH_NOT_CONFIGURED`).

---

### `AUDIT26-02` [HIGH — Persistence / Data Resurrection Bug]
- **Title:** Deleting All Messages Across All Chats Silently Resurrects Seeded `THREAD_ITEMS_BY_CHAT_ID` on Reload / Warm Sync
- **Exact File & Lines:** `src/core/db/sqlStateStore.ts:311-336` & `src/core/apiEngine.ts:562-579`
- **Source-Code Proof:**
```ts
// src/core/db/sqlStateStore.ts:311-339
if (messageRows.length > 0) {
  const byChat: Record<number, ThreadItem[]> = {};
  ...
  if (Object.keys(byChat).length > 0) {
    snapshot.messagesByChatId = byChat;
  }
}

const hasSavedSnapshot = profileRows.length > 0 || chatRows.length > 0;
if (taskRows.length > 0 || hasSavedSnapshot) {
```
```ts
// src/core/apiEngine.ts:562-567
if (
  snapshot.messagesByChatId &&
  typeof snapshot.messagesByChatId === 'object' &&
  !Array.isArray(snapshot.messagesByChatId)
) {
  messagesByChatId.clear();
```
- **Impact:** `tasks` (`line 339`) and `configHistory` (`line 276`) explicitly emit empty collections when a saved snapshot exists so deletes persist across reloads. `messagesByChatId` (`line 311`) omits `|| hasSavedSnapshot`: once all rows in `chat_messages` are deleted via `DELETE /api/admin/chats/:id/messages/:messageId`, `snapshot.messagesByChatId` becomes `undefined`, so `apiEngine.ts:562` skips `messagesByChatId.clear()` and all default seeded messages silently resurrect on restart or multi-isolate sync.

---

### `AUDIT26-03` [HIGH — Edge Persistence Silent Fail-Open]
- **Title:** `functions/api/[[path]].ts` Silently Falls Back to KV/Memory When `DATABASE_URL` Initialization Throws
- **Exact File & Lines:** `functions/api/[[path]].ts:193-223`
- **Source-Code Proof:**
```ts
// functions/api/[[path]].ts:194-222
if (isValidPostgresConnectionUrl(rawDatabaseUrl)) {
  const normalizedUrl = rawDatabaseUrl.trim();
  const cacheKey = `${normalizedUrl}|${secKey}`;
  let neonEngine = neonEnginesByUrl.get(cacheKey);
  if (!neonEngine) {
    try {
      const neonFactory =
        createNeonPersistenceOverride ?? createNeonPersistence;
      neonEngine = createApiEngine({ ... });
      ...
    } catch {
      neonEngine = undefined;
    }
  }
  if (neonEngine) {
    return neonEngine.handleRequest(context.request);
  }
}
```
- **Impact:** If `DATABASE_URL` is configured for Neon PostgreSQL but `createNeonPersistence()` throws (e.g., malformed URL edge case or driver init error), the exception is swallowed and execution silently falls through to `APP_STATE_KV` or volatile `defaultMemoryEngine`, returning `200 OK` with ephemeral in-memory state instead of failing closed (`503`) and silently discarding admin writes.

---

### `AUDIT26-04` [HIGH — Security / CORS Configuration]
- **Title:** Explicit `CORS_ALLOWED_ORIGIN=*` Is Permitted Alongside `API_AUTH_TOKEN` and Suggested in `.env.example` & `wrangler.toml`
- **Exact File & Lines:** `src/core/apiEngine.ts:141-147, 366`, `.env.example:19`, `wrangler.toml:20`
- **Source-Code Proof:**
```ts
// src/core/apiEngine.ts:141-147 & 366
if (entries.includes('*')) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Api-Key',
  };
}
...
const corsOrigin = explicitCorsOrigin || (expectedAuthToken ? '' : '*');
```
```toml
# wrangler.toml:20
# CORS_ALLOWED_ORIGIN = "*"
```
- **Impact:** Both `.env.example` and `wrangler.toml` present `CORS_ALLOWED_ORIGIN=*` as the commented template value. If an operator uncomments it while `API_AUTH_TOKEN` or `REQUIRE_AUTH_FOR_READS=true` is enabled, wildcard CORS is emitted on `/api/admin/*` and protected read endpoints instead of requiring explicit trusted origin allowlisting.

---

### `AUDIT26-05` [MEDIUM — Dead / No-Op Global Config Field]
- **Title:** `site.appName` Is Persisted & Editable in Admin V2 But Never Rendered or Applied to `document.title` Anywhere in `src/`
- **Exact File & Lines:** `src/App.Config.ts:92, 162`, `src/core/config.ts:18`, `src/App.tsx:1-572`
- **Source-Code Proof:**
```ts
// src/App.Config.ts:161-164
export const SITE_CONFIG: SiteConfig = {
  appName: 'Messenger Clone',
  defaultChatId: 4,
};
```
- **Impact:** Live `grep -rn 'appName' src/` proves `appConfig.site.appName` is never consumed by `src/App.tsx`, any entry/target page, or any `document.title` effect. Changing `site.appName` in Admin V2 saves to the database but produces zero visible change anywhere on the public site.

---

### `AUDIT26-06` [MEDIUM — Lockfile & Supply-Chain Hygiene]
- **Title:** Missing `admin/package-lock.json` Breaks `npm audit` and Reproducible Admin CI Builds
- **Exact File & Lines:** `admin/package.json` (no `admin/package-lock.json` present)
- **Live Command Proof:**
```text
$ npm --prefix admin audit --omit=dev
npm error code ENOLOCK
npm error audit This command requires an existing lockfile.
```
- **Impact:** Standalone Cloudflare Pages builds for `admin/` (`admin/wrangler.toml`) cannot use `npm ci` for deterministic installs, and security audits (`npm audit`) fail inside `admin/`.

---

### `AUDIT26-07` [MEDIUM — Cross-Origin Admin V2 Live Preview Blocked]
- **Title:** `public/_headers` Enforces `X-Frame-Options: SAMEORIGIN`, Blocking Standalone Cross-Origin Admin V2 Live Split Preview by Default
- **Exact File & Lines:** `public/_headers:1-8`, `admin/src/components/LivePreviewPane.tsx:20-21, 84-88`, `server.ts:138-140`
- **Source-Code Proof:**
```text
# public/_headers:3-5
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
```
```tsx
// admin/src/components/LivePreviewPane.tsx:20-21, 84-88
const base = resolveSafeHttpBaseUrl(apiBaseUrl);
const previewUrl = `${base}/?_preview_ts=${previewNonce}`;
...
<iframe src={previewUrl} title="Public App Live Preview" ... />
```
- **Impact:** When Admin V2 runs on its own origin (`http://localhost:3001` via `admin` Vite dev server, or standalone Cloudflare Pages `test-project-admin.pages.dev`), embedding the main public app inside `LivePreviewPane` is blocked by the browser's `X-Frame-Options: SAMEORIGIN` enforcement, leaving a broken browser error frame with no in-UI diagnostic hint.

---

### `AUDIT26-08` [MEDIUM — Admin V2 Page Config UX & Silent Stale Save Bug]
- **Title:** All Per-Page Config Sections Render as Raw JSON `<textarea>` Blobs, and Invalid JSON Does Not Block `Save Changes`
- **Exact File & Lines:** `admin/src/components/ConfigSection.tsx:140-164, 178-189` & `admin/src/App.tsx:372-387, 424-433`
- **Source-Code Proof:**
```tsx
// admin/src/App.tsx:424-429
{activeSection.startsWith('page:') && (
  <ConfigSection
    targetObj={draftConfig?.pages?.[activeSection.slice(5)] || {}}
    basePath={['pages', activeSection.slice(5)]}
```
```tsx
// admin/src/components/ConfigSection.tsx:178-189
Object.entries(targetObj || {}).forEach(([key, val]) => {
  if (
    val &&
    typeof val === 'object' &&
    !Array.isArray(val) &&
    basePath.length < 2
  ) {
    nestedSections.push([key, val as Record<string, unknown>]);
  } else {
    topScalars.push([key, val]);
  }
});
```
- **Impact:** Because `basePath` has length `2` for every page section (`['pages', pageId]`), `basePath.length < 2` is always `false`. Every nested object (`entryPopup`, `topNav`, `sidebar`, `chatArea`, `infoPanel`, `topBannerPopup`, `mainDialogPopup`, etc.) falls into `topScalars` and renders as a raw JSON `<textarea>` instead of typed form fields. Furthermore, `jsonErr` is local to `SettingControl`, so clicking **Save Changes** after entering malformed JSON silently submits the stale pre-edit `draftConfig`.

---

### `AUDIT26-09` [MEDIUM — Admin V2 State Safety & Destructive Action Gaps]
- **Title:** Admin V2 Silently Wipes `configHistory` on Transient Fetch Error, Discards Unsaved Edits on Refresh, and Deletes Messages/Tasks Without Confirmation or Busy Lock
- **Exact File & Lines:** `admin/src/api.ts:160-174`, `admin/src/App.tsx:148-160, 201-202, 230-231`, `admin/src/components/LiveDataSection.tsx:78-80, 388-395, 552-558`
- **Source-Code Proof:**
```ts
// admin/src/api.ts:160-174
export async function fetchConfigHistory(...): Promise<ConfigHistoryEntry[]> {
  try {
    ...
  } catch {
    return [];
  }
}
```
```tsx
// admin/src/components/LiveDataSection.tsx:388-395 (same pattern at 552-558)
<button
  type="button"
  onClick={() => void onDeleteMessage(selectedChatId, m.id)}
  ...
>
  Delete
</button>
```
- **Impact:** (1) A transient error after Save/Reset wipes the UI's `configHistory` array to `[]`. (2) Clicking **Refresh** in `TopBar` discards unsaved `draftConfig` edits (`dirty === true`) with no confirmation. (3) Message and task `Delete` buttons execute immediately without `ConfirmBar` and have no disabled/busy lock (rapid clicks fire duplicate `DELETE` requests causing `404` errors), and `taskDrafts` is never cleared when tasks are deleted or refreshed.

---

### `AUDIT26-10` [MEDIUM — Backend Concurrency / Lock Asymmetry]
- **Title:** `GET /api/admin/health` Invokes `persistence.ping()` Outside `withMutationLock`
- **Exact File & Lines:** `src/core/apiEngine.ts:654-665` vs `1555`
- **Source-Code Proof:**
```ts
// src/core/apiEngine.ts:658-665 (inside executeBusinessRoute — unlocked for warm GET)
let storageHealthy = true;
if (persistence?.ping) {
  try {
    storageHealthy = await persistence.ping();
  } catch {
    storageHealthy = false;
  }
}
```
```ts
// src/core/apiEngine.ts:1555 (public GET /api/health — properly locked)
storageHealthy = await withMutationLock(() => persistence.ping!());
```
- **Impact:** On connectors sharing transaction state during concurrent writes (`pg.Pool` `txClient` or `neon-http` transaction guard), an unlocked `GET /api/admin/health` ping can race with an active SQL transaction.

---

### `AUDIT26-11` [MEDIUM — Backend Data Integrity Bug]
- **Title:** `DELETE /api/admin/chats/:id/messages/:messageId` Never Updates `chat.time`
- **Exact File & Lines:** `src/core/apiEngine.ts:943-958` vs `1208`
- **Source-Code Proof:**
```ts
// src/core/apiEngine.ts:943-958
const latestItem =
  nextItems.length > 0 ? nextItems[nextItems.length - 1] : undefined;
if (
  latestItem?.kind === 'text' &&
  typeof latestItem.text === 'string' &&
  latestItem.text.trim().length > 0
) {
  chat.lastMsg = latestItem.text;
  chat.isMissedCall = false;
} else if (latestItem?.kind === 'call') {
  chat.lastMsg = `You missed a call from ${chat.name}.`;
  chat.isMissedCall = true;
} else {
  chat.lastMsg = 'No messages';
  chat.isMissedCall = false;
}
// chat.time is never updated!
```
- **Impact:** Posting a message sets `chat.time = 'Just now'` (`line 1208`), but deleting that message leaves `chat.time` permanently stuck at `'Just now'` even when reverting to an older item (`latestItem.time`) or empty thread (`''`).

---

### `AUDIT26-12` [MEDIUM — Backend API Input Validation Inconsistency]
- **Title:** Three Admin `POST` Endpoints Lack Explicit Non-Object Payload & Unknown-Property Rejection
- **Exact File & Lines:** `src/core/apiEngine.ts:985-1015` (`POST /api/admin/chats/profiles`), `1165-1177` (`POST /api/admin/chats/:id/messages`), `1276-1332` (`POST /api/admin/tasks`)
- **Source-Code Proof:**
```ts
// src/core/apiEngine.ts:1165-1170
const bodyRes = await readJsonBody(request, corsHeaders);
if (!bodyRes.ok) return bodyRes.response;
const rawText =
  typeof bodyRes.value.text === 'string'
    ? bodyRes.value.text.trim()
    : '';
// Neither checks bodyRes.value.__nonObjectPayload nor rejects unknown keys
```
- **Impact:** Unlike `PATCH /api/admin/chats/:id`, `PATCH /api/admin/tasks/:id`, and `POST /api/admin/config/rollback`, these three `POST` routes silently accept arbitrary extra unknown properties and report field-specific errors instead of `INVALID_JSON` on primitive/array JSON bodies.

---

### `AUDIT26-13` [MEDIUM — `/manage/` ZIP Export Hygiene Bug]
- **Title:** `/manage/` `EXCLUDED_EXPORT_PREFIXES` Omits `admin/node_modules/` and `admin/dist/`
- **Exact File & Lines:** `manage/app.js:2-9`
- **Source-Code Proof:**
```js
// manage/app.js:2-9
const EXCLUDED_EXPORT_PREFIXES = [
  'manage/',
  'node_modules/',
  'dist/',
  '.wrangler/',
  '.git/',
  'data/',
];
```
- **Impact:** `shouldExcludePath()` uses `norm.startsWith(prefix)`. When importing the full monorepo folder into `/manage/`, `admin/node_modules/` and `admin/dist/` are NOT excluded, bloating browser memory and leaking thousands of dependency/build files into exported `.zip` archives.

---

### `AUDIT26-14` [LOW — Cold-Start Postgres DDL Log Noise]
- **Title:** `sqlStateStore.ensureSchema()` Executes Unconditional `ALTER TABLE workspace_tasks ADD COLUMN details TEXT`
- **Exact File & Lines:** `src/core/db/sqlStateStore.ts:149-154`
- **Source-Code Proof:**
```ts
// src/core/db/sqlStateStore.ts:149-154
try {
  await db.exec('ALTER TABLE workspace_tasks ADD COLUMN details TEXT');
} catch {
  // Column already exists (either from fresh CREATE TABLE or earlier migration)
}
```
- **Impact:** On every PostgreSQL/Neon cold start or serverless Worker isolate boot, this emits a real database error (`42701: column "details" already exists`) into PostgreSQL/Neon server logs instead of using `ADD COLUMN IF NOT EXISTS` (Postgres) or checking `PRAGMA table_info(workspace_tasks)` (SQLite).

---

### `AUDIT26-15` [LOW — Dead / Orphaned Code, Registry Entry & Empty Asset Directories]
- **Title:** Deleted `WorkspacePage` Still Present in `GLOBAL_ASSET_REGISTRY` & Disk, Plus Unused `SupportTrgPopup` & Stale Guards
- **Exact File & Lines:** `src/globalAsset/index.ts:4-7, 58-65`, `src/globalAsset/entryPages/WorkspacePage/{audio,photos,videos}`, `src/components/trgpages/SupportPage/trgPopup.tsx:1-162`, `admin/src/components/ConfigSection.tsx:15`, `manage/app.js:105`
- **Source-Code Proof:**
```ts
// src/globalAsset/index.ts:4-7, 58-65
export type EntryAssetPageName =
  | 'ChatsPage'
  | 'InstagramEntryPage'
  | 'WorkspacePage';
```
```tsx
// admin/src/components/ConfigSection.tsx:14-16
if (pathStr === 'routing.activeEntryPageId') {
  return (schema?.entryPageIds || []).filter((id) => id !== 'workspace-control');
}
```
- **Impact:** Dead references to removed `WorkspacePage`/`workspace-control`, unused `SupportTrgPopup` (`162` lines never mounted anywhere in `src/`), and empty `PROTECTED_CORE_PAGE_IDS = new Set([])` (`manage/app.js:105`) add maintenance clutter and cause false schema/asset expectations.

---

### `AUDIT26-16` [LOW — Dev Middleware MIME Map & Unrestored Dynamic Favicon]
- **Title:** Vite Dev Middleware for `/manage` & `/admin` Maps Only 5 MIME Types; `ChatsPage` Overwrites `<link rel="icon">` Without Cleanup
- **Exact File & Lines:** `vite.config.ts:57-63` & `src/pages/entry/ChatsPage/Page.tsx:76-86`
- **Source-Code Proof:**
```ts
// vite.config.ts:57-63
const mimeTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};
```
```tsx
// src/pages/entry/ChatsPage/Page.tsx:76-86
useEffect(() => {
  const logoUrl = GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.logo;
  ...
  iconLink.type = 'image/webp';
  iconLink.href = logoUrl;
}, []);
```
- **Impact:** Any `.png`, `.jpg`, `.webp`, `.ico`, `.woff2`, or `.map` asset served via dev `/manage` or `/admin` falls back to `application/octet-stream` paired with `X-Content-Type-Options: nosniff`. Meanwhile, `ChatsPage` mutates the document favicon without restoring the previous icon when unmounted.

---

## 6. Audit Sign-Off

- **Source Code Modified:** `0` files (report-only audit strictly honored)
- **Implementation Plan Created:** None yet (awaiting user approval to proceed with Baseline Freeze & Phased Implementation Roadmap)
- **Total Verified Findings Logged:** **`16`** Production Bugs/Safeguard Gaps (`1` Critical, `3` High, `9` Medium, `3` Low) + **`6`** Demo/Read-Only Public Surfaces + **`8`** Markdown/Docs/UI Copy Mismatches = **`30`** total verified items.
