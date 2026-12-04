# 025 — Full-Project Deep Source-Code Forensic Audit Report

> **Audit Mode:** STRICT REPORT ONLY — **Zero source code modified, zero implementation plan created.**  
> **Verification Standard:** 100% live source-code inspection + live command execution (`2026-12-04`). Zero assumptions, zero copied markdown claims. Every single finding, demo-only surface, and documentation mismatch below includes exact file paths, exact line numbers, and verbatim code-block proof.

---

## 1. Executive Live Verification Snapshot (`2026-12-04`)

All commands below were executed directly against the live repository state on disk:

| Verification Check | Exact Command Executed | Result | Verified Proof / Exact Output |
| :--- | :--- | :--- | :--- |
| Manifest Codegen | `npm run pages:sync` | **PASS** | `[pages:sync] Generated registries for 2 entry + 2 trg pages.` |
| Root App TypeScript Lint | `npm run lint:app` (`tsc --noEmit`) | **FAIL** | **9 TypeScript errors** across `5` files (`server.test.ts`, `src/App.Config.test.ts`, `src/components/entryPages/index.ts`, `src/components/pageConfig.test.ts`, `src/core/db/sqlStateStore.test.ts`) |
| Functions TypeScript Lint | `npm run lint:functions` | **PASS** | `tsc -p functions/tsconfig.json --noEmit` (`EXIT=0`) |
| Admin V2 TypeScript Lint | `npm run lint:admin` | **PASS** | `npm --prefix admin run typecheck` (`EXIT=0`) |
| Combined Lint Gate | `npm run lint` | **FAIL** | Aborts on `lint:app` (9 TS errors) before `lint:functions` / `lint:admin` run |
| Full Automated Test Suite | `npm test` | **FAIL** | **`93` total tests — `79` pass, `14` fail** across `7` test files |
| Root Production Build | `npm run build` (`vite build`) | **PASS** | `1720` modules (`652ms`), `dist/` clean (`dist/manage` & `dist/admin` absent) |
| Admin V2 Production Build | `npm run build:admin` | **PASS** | `1671` modules (`453ms`) -> `admin/dist/` |
| Cloudflare Pages & Worker Build | `npm run cf:build` | **PASS** | Compiled Worker cleanly; `0` `node:` / `react` runtime imports in `.wrangler/functions-dist` |
| `/manage/` JS Syntax Check | `node --check manage/app.js && node --check manage/zip.js` | **PASS** | `EXIT=0` |
| Production Dependency Audit | `npm audit --omit=dev` | **PASS** | `found 0 vulnerabilities` |
| Live Dev Server `/admin` Check | `curl -sI http://localhost:3000/assets/index-COPdVYlu.js` | **FAIL** | Returns `200 OK` with `Content-Type: text/html` instead of JS (relative `./assets/` breaks `/admin` without trailing slash) |

### Findings Totals Summary

| Category | Count |
| :--- | :---: |
| **Critical Bugs / Broken Gates** (`AUDIT25-01`–`AUDIT25-02`) | **2** |
| **High Security / Runtime / Cross-Origin / Hygiene Bugs** (`AUDIT25-03`–`AUDIT25-07`) | **5** |
| **Medium Logic / Validation / Admin V2 / Dead-Config / Doc-Drift Bugs** (`AUDIT25-08`–`AUDIT25-16`, `AUDIT25-20`) | **10** |
| **Low Persistence / Copy / Tooling Issues** (`AUDIT25-17`–`AUDIT25-19`) | **3** |
| **Total Verified Production Findings** | **20** |
| Verified Demo-Only / Read-Only Public Surfaces | **6** |
| Verified Markdown / FeatureList vs Source-Code Mismatches (detailed inside Section 4 & `AUDIT25-20`) | **8** |

---

## 2. Verified Matrix of Real Working Features (Live Source Confirmed)

| Feature Area | Exact Source Modules | Live Status | Notes |
| :--- | :--- | :--- | :--- |
| Self-Contained JSON Page Packages & Codegen | `scripts/sync-pages.ts`, `src/pages/{entry,trg}/*`, `src/generated/pages.{manifest,ui}.gen.ts` | **REAL & WORKING** | Syncs `2` entry (`facebook-messenger`, `instagram-direct`) + `2` target (`support-center`, `windows-light-page`) pages cleanly. |
| Shared Web Standard API Engine | `src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts` | **REAL & WORKING** (with defects `AUDIT25-03`, `04`, `08`, `09`) | Serves public read-only `/api/*`, `403 ADMIN_ONLY` guards on legacy write routes, and full `/api/admin/*` CRUD + rollback history. |
| Normalized Multi-DB SQL & Edge Persistence | `src/core/db/{schema,sqlStateStore,nodeDbAdapter}.ts`, `functions/api/{edgeDbAdapter,kvStateStore}.ts` | **REAL & WORKING** (with `AUDIT25-17`) | 7 normalized tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`) via `node:sqlite`, `pg`, `neon`, Cloudflare `D1`, or `APP_STATE_KV`. |
| Security Headers, Payload Cap, Pre-Auth Brute-Force Rate Limit | `server.ts`, `public/_headers`, `src/core/apiEngine.ts` | **REAL & WORKING** (with `AUDIT25-03`, `04`, `06`) | `100kb` body cap (`413`), `Content-Type` `415`, constant-time token comparison, per-IP sliding-window `429` rate limiter. |
| Public Read-Only SPA Hydration & URL Sync | `src/App.tsx`, `src/core/{apiClient,workspaceStore}.ts`, `src/runner/*`, `src/trgCore/*` | **REAL & WORKING** (with `AUDIT25-10`, `11`, `12`) | Hydrates `/api/config` + `/api/chats`, renders Messenger/Instagram/Support/WindowsLight, syncs `?view=&entry=&trg=&chat=` via `replaceState`/`popstate`, supports `autoTrgRouting` & `EntryPopup`. |
| Hybrid USA Girls Profile Generator | `src/data/profileGenerator.ts` | **REAL & WORKING** | Deterministic Mulberry32 PRNG (`10,000` combinations + `12` local avatars) + `randomuser.me` fetch with `AbortController` timeout and automatic `builtin-fallback`. |
| Standalone Admin V2 React + Vite + Tailwind App | `admin/src/**`, `admin/wrangler.toml` | **REAL & WORKING** (with `AUDIT25-05`, `06`, `07`, `13`, `14`, `15`, `16`) | Connects to `/api/admin/*`, edits Global & per-page configs, manages Chats/Messages/Profiles/Tasks, 1-click rollback history, JSON export/apply, dark/light theme (`@custom-variant dark`). |
| Dev-Only `/manage/` Page Package Tool | `manage/{index.html,app.js,zip.js}` | **REAL & WORKING** (with `AUDIT25-19`) | Excluded from `dist/` & `.wrangler/`; validates manifests, edits page configs, imports/exports clean `.zip` archives with CRC-32 & bounds checks. |

---

## 3. Verified Demo-Only / Read-Only / Dead UI Surfaces (With Code Proof)

Every feature below is **NOT a live interactive production workflow** on the public frontend (either intentionally read-only/demo or stripped during the public read-only refactor):

### `DEMO25-01` — `TopNav` Center Navigation Tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) Are Local Visual Tabs Only
- **File:** `src/components/entryPages/ChatsPage/layout/TopNav.tsx:13-17, 79-88`
- **Behavior:** Clicking any non-home center tab only moves the blue underline; the page remains on `ChatsPage` (`activeView: 'chats'`) and renders zero Video/Friends/Marketplace/Gaming content.
```tsx
// src/components/entryPages/ChatsPage/layout/TopNav.tsx:13-17
const CENTER_TABS: Array<{ id: TopNavTabId; label: string; isDemo?: boolean }> = [
  { id: 'home', label: 'Home' },
  { id: 'video', label: 'Video', isDemo: true },
  { id: 'friends', label: 'Friends', isDemo: true },
  { id: 'marketplace', label: 'Marketplace', isDemo: true },
  { id: 'gaming', label: 'Gaming', isDemo: true },
];
```

### `DEMO25-02` — Public `ChatsPage` (`facebook-messenger`) Is Strictly Read-Only (No Composer, No Send/Like, No Mute, No Mark-Read)
- **Files:** `src/pages/entry/ChatsPage/Page.tsx`, `src/components/entryPages/ChatsPage/sections/ChatArea.tsx`, `src/App.tsx:377-393`
- **Proof:** `ChatComposer.tsx` was removed; `ChatArea` renders messages & in-chat search only. Clicking an unread chat fetches messages but never sends `PATCH /api/chats/:id/read` or clears local `isUnread`.
```tsx
// src/App.tsx:377-381
const handleSelectChat = async (chatId: number) => {
  const seq = bumpChatThreadSeq(chatId);
  dispatch({ type: 'SELECT_CHAT', chatId });
  const messagesRes = await fetchChatMessages(chatId);
```

### `DEMO25-03` — Public `InstagramEntryPage` (`instagram-direct`) Is Strictly Read-Only (No Composer or Send Control)
- **File:** `src/pages/entry/InstagramEntryPage/Page.tsx`
- **Proof:** Displays inbox list, search filter, and read-only thread messages; zero message input or send controls exist (even though `INSTAGRAM_PAGE_CONFIG.thread.composerPlaceholder` and `sendLabel` still exist in `page.config.tsx:65-66`).

### `DEMO25-04` — `SupportPage` (`support-center`) Has Zero Ticket Submission Form & Zero Mounted `trgPopups`
- **File:** `src/pages/trg/SupportPage/Page.tsx`
- **Proof:** Only renders category tabs (`support-help`, `support-privacy`, `support-account`), static topic cards, and a "Back to Entry" button. Neither the support request form (`SUPPORT_PAGE_CONFIG.form`) nor `SupportTrgPopup` (`SUPPORT_PAGE_CONFIG.trgPopups`) is mounted or reachable.

### `DEMO25-05` — `WindowsLightPage` (`windows-light-page`) Is a Local-Only Lorem Ipsum Mockup
- **Files:** `src/pages/trg/windowsLight/Page.tsx:47-53`, `src/components/trgpages/windowsLight/page.config.tsx:66-98`
- **Proof:** Uses placeholder `"DemoDesk — Lorem Ipsum..."` copy; clicking `Decline`/`Confirm` only sets ephemeral local `actionFeedback` state with zero backend call or persistence.
```ts
// src/components/trgpages/windowsLight/page.config.tsx:83-84
denyFeedback: 'Lorem ipsum: selection declined (demo).',
allowFeedback: 'Lorem ipsum: selection confirmed (demo).',
```

### `DEMO25-06` — `ChatInfoPanel` `"Customize chat"` Accordion Displays Static Text Only
- **File:** `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx:67-72`
- **Proof:** Expanding `"Customize chat"` only displays a static line of text (`themeAccentText`) with zero interactive theme/emoji/nickname customization controls.

---

## 4. Verified Markdown & FeatureList vs Actual Source-Code Mismatches (`8` Confirmed)

All 8 mismatches below were verified directly by comparing live documentation files against live TypeScript/JavaScript source code:

| # | Documentation File & Line(s) | What the Doc Claims | Actual Live Source-Code Reality (With File:Line Proof) |
| :-: | :--- | :--- | :--- |
| **1** | `docs/api/functions.md:59-77` | Lists `14` functions in `src/core/apiClient.ts` (`fetchApiHealth`, `updateAppConfig`, `applyChatProfiles`, `sendChatMessage`, `markChatRead`, `toggleChatMute`, `fetchWorkspaceTasks`, `createWorkspaceTask`, `cycleWorkspaceTask`, `updateWorkspaceTask`, `deleteWorkspaceTask`, `setApiAuthToken`). | **FALSE:** `src/core/apiClient.ts:1-94` was stripped to read-only and ONLY exports `setApiClientTimeoutMs`, `getApiClientTimeoutMs`, `clampRuntimeDelayMs`, `fetchAppConfig`, `fetchChats`, `fetchChatMessages`. All 11 mutating/auth functions were **deleted**. |
| **2** | `docs/api/functions.md:16, 40-41, 54, 87` | Claims `GET /api/health` returns `runtimeLabel`; `isAppConfigView` accepts `'workspace'`; `validateAppConfigPatch` validates `PATCH /api/config`; `workspaceReducer` handles `30` actions (including `SET_MESSAGE_DRAFT`, `APPEND_THREAD_ITEM`, `TOGGLE_MUTE_CHAT`, `SET_TASKS`, `ADD_TASK`, `DELETE_TASK`). | **FALSE:** `src/core/apiEngine.ts:1463-1468` omits `runtime` from `/api/health` (moved to `/api/admin/health`); `src/App.Config.ts:245` removed `'workspace'`; `PATCH /api/config` returns `403 ADMIN_ONLY`; `src/core/workspaceStore.ts:54-78` only defines **22** actions. |
| **3** | `docs/architecture/codebase-structure.md:22, 28` | Lists `src/entryPages/WorkspacePage.tsx` and describes `admin/` as vanilla `index.html, styles.css, app.js`. | **FALSE:** `src/entryPages/WorkspacePage.tsx` does NOT exist (`src/entryPages/index.ts:1-11` only exports `ChatsPage` & `InstagramEntryPage`). `admin/` is now a React 19 + Vite + Tailwind v4 app (`admin/src/**`), while `admin/app.js` & `admin/styles.css` are orphaned dead files causing `adminApp.test.ts` to fail. |
| **4** | `docs/reference/configuration.md:18, 34, 49` | Documents `routing.defaultView: 'chats' \| 'workspace' \| 'support'`, `popup.showWorkspaceShortcut` default `true` ("Shows Workspace button inside global `EntryPopup`"), and `pages['workspace-control']`. | **FALSE:** `src/App.Config.ts:190` defaults `showWorkspaceShortcut: false` and `src/runner/entryPopup.tsx` never renders any workspace button; `src/pages/entry/WorkspacePage` was deleted and `'workspace-control'` no longer exists in `AppPagesConfig`. |
| **5** | `README.md:79` | Describes `src/core/db/` as `"Normalized multi-DB schema.ts (6 tables)"`. | **FALSE:** `src/core/db/schema.ts` creates **7 tables** (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`). |
| **6** | `README.md:50` & `admin/CLOUDFLARE-DEPLOY.md:36` | Claims running `cd admin && npm run build` lets `"the root Express/Vite dev server"` serve Admin V2 at `http://localhost:3000/admin`. | **FALSE / BROKEN:** `vite.config.ts:99` does not redirect `/admin` -> `/admin/`, so `/admin` resolves `./assets/index-*.js` to `/assets/index-*.js` (`Content-Type: text/html` -> blank white screen); and production Express (`server.ts`) does not mount `/admin` at all. |
| **7** | `docs/coverage-and-qa-report.md:27, 33, 50-51` | Claims `setApiAuthToken()` exists in `src/core/apiClient.ts`, `SupportTrgPopup` is part of active isolated UI, and `npm run lint` + `npm test` are validated/passing. | **FALSE:** `setApiAuthToken` was deleted from `src/core/apiClient.ts`; `SupportTrgPopup` is not mounted in `SupportPage/Page.tsx`; live `npm run lint` currently **FAILS** (9 TS errors) and `npm test` **FAILS** (`14 / 93` failures). |
| **8** | `docs/api/http-and-edge-api.md:14` | States `"Every API JSON response sets Content-Type: application/json; charset=utf-8 and Cache-Control: no-store."` | **CONTRADICTORY:** Line 29 and `src/core/apiEngine.ts:653-656` override `GET /api/config` with `Cache-Control: public, max-age=60, stale-while-revalidate=300` (even when `requireAuthForReads` is enabled). |

---

## 5. Exhaustive Forensic Bug & Production Gap Registry (`AUDIT25-01` – `AUDIT25-20`)

---

### CRITICAL FINDINGS (`2`)

#### `AUDIT25-01` [CRITICAL] — Root TypeScript Compilation Broken (`npm run lint:app` Fails with 9 TS Errors Across 5 Files)
- **Impact:** CI/CD and the mandatory verification gate (`npm run lint`) fail completely. Because `package.json` chains `lint:app && lint:functions && lint:admin`, the failure in `lint:app` also short-circuits `lint:functions` and `lint:admin`.
- **Exact Files & Line Numbers:**
  1. `src/components/entryPages/index.ts:3` — `TS2307: Cannot find module './WorkspacePage'`
  2. `server.test.ts:1173-1174` — `TS2552: Cannot find name 'withApiServer'. Did you mean 'withServer'?` + `TS7006`
  3. `src/App.Config.test.ts:16, 23, 190` — `TS2305` (`WORKSPACE_ENTRY_PAGE_ID`), `TS2339` (`ENTRY_PAGE_IDS.workspace`), `TS2571`
  4. `src/components/pageConfig.test.ts:22, 36, 73` — `TS2307` (`./entryPages/WorkspacePage/page.config`), `TS2339`
  5. `src/core/db/sqlStateStore.test.ts:141` — `TS2339` (`ENTRY_PAGE_IDS.workspace`)
- **Verbatim Code Proof:**
```ts
// src/components/entryPages/index.ts:1-3
export * as ChatsPageComponents from './ChatsPage';
export * as InstagramEntryPageComponents from './InstagramEntryPage';
export * as WorkspacePageComponents from './WorkspacePage'; // <-- folder deleted!
```
```ts
// server.test.ts:1172-1174
test('Phase 01 (ADMIN-01, ADMIN-02, ADMIN-05): /api/admin/schema, config reset, chat patch, message delete & admin read auth', async () => {
  await withApiServer( // <-- undefined; helper is named withServer!
    async (baseUrl) => {
```

---

#### `AUDIT25-02` [CRITICAL] — Automated Test Suite Broken (`14 / 93` Tests Failing in `npm test`)
- **Impact:** Automated regression protection is broken across HTTP server, Cloudflare Pages Functions, SQL persistence, App Config, Page Configs, `/manage/`, and `admin/` tests.
- **Exact Failing Tests Verified Live:**
  1. `server.test.ts:1173` — `ReferenceError: withApiServer is not defined` (1 failure)
  2. `scripts/adminApp.test.ts:37` — `assert.ok(!fs.existsSync(path.join(ADMIN_DIR, 'app.js')))` fails because orphaned `admin/app.js` & `admin/styles.css` still exist on disk (1 failure)
  3. `scripts/manageApp.test.ts:272, 658` — Expects `>= 5` manifests (only `4` remain after `WorkspacePage` removal) and expects `workspace-control` to be protected in `manage/app.js` (2 subtests fail)
  4. `functions/api/cloudflareApi.test.ts` (tests #6, #9) — Sends writes to disabled public routes and receives `403 ADMIN_ONLY` instead of `200`/`415` (2 failures)
  5. `src/core/db/sqlStateStore.test.ts` (tests #2, #4, #5, #6, #7, #8) — Hits disabled `/api/config`, `/api/chats/*`, `/api/workspace/tasks*` (`403 ADMIN_ONLY`) and references deleted `ENTRY_PAGE_IDS.workspace` (6 failures)
  6. `src/App.Config.test.ts:16, 23, 190` — Imports deleted `WORKSPACE_ENTRY_PAGE_ID` and reads `pages['workspace-control']` (fails)
  7. `src/components/pageConfig.test.ts:22, 36, 73` — Imports deleted `WorkspacePage/page.config` (fails)
- **Verbatim Code Proof:**
```ts
// scripts/adminApp.test.ts:36-38
// Legacy vanilla files removed
assert.ok(!fs.existsSync(path.join(ADMIN_DIR, 'app.js')));
assert.ok(!fs.existsSync(path.join(ADMIN_DIR, 'styles.css')));
```
```ts
// src/core/db/sqlStateStore.test.ts:141, 161-163
assert.equal(groupMap[ENTRY_PAGE_IDS.workspace], 'entry');
...
const tasksRes = await engine2.handleRequest(
  new Request('http://localhost/api/workspace/tasks') // <-- returns 403 ADMIN_ONLY!
);
```

---

### HIGH SEVERITY FINDINGS (`5`)

#### `AUDIT25-03` [HIGH — Security] — Unauthenticated Open Admin APIs When `API_AUTH_TOKEN` Is Unset
- **File:** `src/core/apiEngine.ts:1473-1503` (also reflected in `admin/src/components/AuthGate.tsx:68`)
- **Impact:** If a deployment omits `API_AUTH_TOKEN`, **every `/api/admin/*` route** (`/api/admin/config`, `/api/admin/config/reset`, `/api/admin/config/rollback`, `/api/admin/chats/*`, `/api/admin/tasks`, `/api/admin/health`, `/api/admin/schema`) is completely open to anonymous internet traffic without any fail-closed production check or startup warning.
- **Verbatim Code Proof:**
```ts
// src/core/apiEngine.ts:1473-1478
const isMutatingRequest = method !== 'GET' && method !== 'HEAD';
const isAdminRoute = pathname.startsWith('/api/admin/');
if (
  expectedAuthToken &&
  (isMutatingRequest || options.requireAuthForReads || isAdminRoute)
) {
```

---

#### `AUDIT25-04` [HIGH — Security & Cache Freshness] — `GET /api/config` Emits `Cache-Control: public, max-age=60` Even When `requireAuthForReads` Is Enabled
- **File:** `src/core/apiEngine.ts:636-656`
- **Impact:**
  1. **Authenticated Response Caching Risk:** When `REQUIRE_AUTH_FOR_READS=true` and `API_AUTH_TOKEN` is configured, `GET /api/config` still emits `Cache-Control: public, max-age=60, stale-while-revalidate=300` — instructing shared CDNs/proxies to cache authenticated payloads publicly!
  2. **Stale Live Preview & Public Config:** Even on public deployments, browsers and CDNs can serve stale config for 60s–360s after Admin V2 saves/resets/rolls back config unless cache is bypassed.
- **Verbatim Code Proof:**
```ts
// src/core/apiEngine.ts:643-656
return new Response(null, {
  status: 304,
  headers: {
    ETag: etag,
    'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
    ...buildCorsHeaders(corsOrigin),
  },
});
...
return respondJson({ config: appConfig }, 200, {
  ETag: etag,
  'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
});
```

---

#### `AUDIT25-05` [HIGH — Runtime] — `/admin` (Without Trailing Slash) Renders a Blank White Screen in Dev Server Due to Relative Asset MIME Mismatch
- **Files:** `vite.config.ts:98-136`, `admin/vite.config.ts` (`base: './'`), `server.ts`
- **Impact:** `vite.config.ts:99` serves `admin/dist/index.html` directly at `/admin` without redirecting `/admin` -> `/admin/`. Because `admin/dist/index.html` loads `<script type="module" crossorigin src="./assets/index-COPdVYlu.js"></script>`, any browser visiting `http://localhost:3000/admin` resolves `./assets/...` to `http://localhost:3000/assets/index-COPdVYlu.js`. Vite's root SPA fallback returns `200 OK` with `Content-Type: text/html` (the root app's `index.html`), causing a strict ES module MIME error and a blank page. Live `curl -sI` confirmed:
  - `http://localhost:3000/assets/index-COPdVYlu.js` -> `Content-Type: text/html`
  - `http://localhost:3000/admin/assets/index-COPdVYlu.js` -> `Content-Type: application/javascript; charset=utf-8`
- **Verbatim Code Proof:**
```ts
// vite.config.ts:98-110
const adminDistDir = path.resolve(ROOT_DIR, 'admin', 'dist');
server.middlewares.use('/admin', (req, res) => {
  ...
  const rawUrl = (req.url ?? '/').split('?')[0];
  const rel = rawUrl === '/' || rawUrl === '' ? 'index.html' : rawUrl.replace(/^\/+/, '');
  // Missing redirect when req.originalUrl === '/admin' (no trailing slash)!
```

---

#### `AUDIT25-06` [HIGH — Cross-Origin / Security] — Standalone Admin V2 `LivePreviewPane` Blocked by `X-Frame-Options: SAMEORIGIN` + Missing Base URL Scheme Validation
- **Files:** `admin/src/components/LivePreviewPane.tsx:20-21, 67-74, 84-88`, `server.ts:100`, `public/_headers:1-3`
- **Impact:**
  1. Both `server.ts:100` and `public/_headers:3` hardcode `X-Frame-Options: SAMEORIGIN`. Whenever Admin V2 runs on its own origin (`http://localhost:3001` in `admin/vite.config.ts` or `https://test-project-admin.pages.dev` on Cloudflare Pages), the browser **blocks** the `LivePreviewPane` `<iframe>` completely.
  2. `LivePreviewPane.tsx:20-21, 68, 85` passes `normalizeBaseUrl(apiBaseUrl)` straight into `<iframe src>` and `<a href>` without validating that the protocol is strictly `http:` or `https:`.
- **Verbatim Code Proof:**
```tsx
// admin/src/components/LivePreviewPane.tsx:20-21, 84-88
const base = normalizeBaseUrl(apiBaseUrl) || window.location.origin;
const previewUrl = `${base}/?_preview_ts=${previewNonce}`;
...
<iframe
  src={previewUrl}
  title="Public App Live Preview"
  className="block h-full min-h-[540px] w-full border-0"
/>
```
```text
# public/_headers:1-3
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
```

---

#### `AUDIT25-07` [HIGH — Codebase Hygiene / Test Failure] — Orphaned Legacy Vanilla Admin Files (`admin/app.js`, `admin/styles.css`) Still On Disk
- **Files:** `admin/app.js` (`41,665` bytes), `admin/styles.css` (`13,203` bytes)
- **Impact:** Unreferenced legacy vanilla admin implementation remains in `admin/` alongside the React V2 app (`admin/src/**`), directly causing `scripts/adminApp.test.ts:37-38` to fail and leaving 55 KB of dead code in the repository.

---

### MEDIUM SEVERITY FINDINGS (`10`)

#### `AUDIT25-08` [MEDIUM — Backend Data Integrity] — `DELETE /api/admin/chats/:id/messages/:messageId` Overwrites Missed-Call Threads' `lastMsg` with `'No messages'`
- **File:** `src/core/apiEngine.ts:855-859`
- **Impact:** When deleting a text message from a thread that still has `call` items (such as Chat #4 Ahmed, which has 6 missed call entries), `latestText` ignores `kind === 'call'` items and overwrites `chat.lastMsg = 'No messages'`, and never updates `chat.isMissedCall`.
- **Verbatim Code Proof:**
```ts
// src/core/apiEngine.ts:855-858
const latestText = [...nextItems]
  .reverse()
  .find((m) => m.kind === 'text' && typeof m.text === 'string' && m.text.trim().length > 0);
chat.lastMsg = latestText?.text ?? 'No messages';
```

---

#### `AUDIT25-09` [MEDIUM — Backend Validation Parity] — `PATCH /api/admin/chats/:id` Silently Ignores Unknown Keys & `POST /api/admin/config/rollback` Omits Non-Object Guard
- **File:** `src/core/apiEngine.ts:695-702, 768-813`
- **Impact:** Unlike `PATCH /api/admin/tasks/:id` (which strictly rejects unknown keys), `PATCH /api/admin/chats/:id` silently drops typos/extra keys (e.g. `{ is_unread: true, name: 'Valid' }` succeeds with `200`). In `POST /api/admin/config/rollback`, a JSON primitive/array body falls through to `bodyRes.value.id` instead of explicitly checking `'__nonObjectPayload' in bodyRes.value`.
- **Verbatim Code Proof:**
```ts
// src/core/apiEngine.ts:695-702
if (method === 'POST' && pathname === '/api/admin/config/rollback') {
  const bodyRes = await readJsonBody(request, corsOrigin);
  if (!bodyRes.ok) return bodyRes.response;
  const rawId =
    typeof bodyRes.value.id === 'string' ? bodyRes.value.id.trim() : '';
```
```ts
// src/core/apiEngine.ts:768-785 (no ALLOWED_CHAT_PATCH_KEYS check)
const body = bodyRes.value;
let nextName: string | undefined;
...
if (body.name !== undefined) {
```

---

#### `AUDIT25-10` [MEDIUM — Public Runtime Logic] — `profiles.randomizeOnReload` Ignores Database-Hydrated Config
- **File:** `src/App.tsx:106-144, 165-248`
- **Impact:** `createBootWorkspaceState()` only checks the compile-time constant `GLOBAL_APP_CONFIG.profiles.randomizeOnReload` (`false`). Enabling `profiles.randomizeOnReload: true` in Admin V2 persists to the database, yet `refreshFromApi()` overwrites `chats` with the server response and **never** honors `hydratedConfig.profiles.randomizeOnReload`.
- **Verbatim Code Proof:**
```tsx
// src/App.tsx:106-110
const { defaultMode, defaultScope, randomizeOnReload } =
  GLOBAL_APP_CONFIG.profiles;

if (!randomizeOnReload || defaultMode === 'default') {
  return { ... };
}
```

---

#### `AUDIT25-11` [MEDIUM — Public Runtime Auth & UX] — Public App Breaks Under `REQUIRE_AUTH_FOR_READS=true` & Clicking Unread Chats Never Clears Local Unread Badge
- **Files:** `src/core/apiClient.ts:32-40`, `src/App.tsx:377-393`
- **Impact:**
  1. `requestReadJson()` sends zero `Authorization` header and the public app has no auth prompt, so turning on `REQUIRE_AUTH_FOR_READS=true` makes `/` fail on boot with `401 UNAUTHORIZED`.
  2. Selecting an unread chat in `ChatsPage` or `InstagramEntryPage` never marks it visually read in local state (`SELECT_CHAT` does not toggle `isUnread`), so unread badges stay permanently bold/unread while reading the thread.
- **Verbatim Code Proof:**
```ts
// src/core/apiClient.ts:37-40
const response = await fetch(url, {
  method: 'GET',
  signal: controller.signal,
});
```

---

#### `AUDIT25-12` [MEDIUM — Dead Config Surface in `App.Config.ts` & Admin V2] — 17 Unused Config Fields Persist & Display in Admin V2 With Zero Effect on Public UI
- **Exact Files & Dead Fields Verified:**
  1. `src/App.Config.ts:116, 190` & `src/runner/entryPopup.tsx:54` — `popup.showWorkspaceShortcut` (no Workspace button exists in `EntryPopup.tsx`).
  2. `src/components/entryPages/ChatsPage/page.config.tsx:97-105` — `composer.{placeholder, sendAriaLabel, likeAriaLabel}` (`ChatComposer.tsx` deleted) and `infoPanel.{muteLabel, mutedLabel}` (mute control deleted).
  3. `src/components/entryPages/InstagramEntryPage/page.config.tsx:65-66` — `thread.{composerPlaceholder, sendLabel}` (composer deleted).
  4. `src/components/trgpages/SupportPage/page.config.tsx:58-93` — `trgPopups` (`support-notice`, `ticket-confirm`), `header.workspaceTasksLabel`, and all 7 fields in `form` (all removed from `SupportPage/Page.tsx`).
  5. `src/components/trgpages/windowsLight/page.config.tsx:90, 96` — `floatingCardNotice.actionLabel` & `bottomBarNotice.workspaceLabel` (both buttons removed from `NoticeModels.tsx:37-110`).
- **Impact:** Operators editing any of these 17 fields in Admin V2 receive `"Configuration saved to database"` and burn rollback snapshots while seeing zero visual change in the public app.

---

#### `AUDIT25-13` [MEDIUM — Admin V2 Form & Prototype Safety] — Empty Numeric Input Coerces to `0` & `handleUpdatePath` Lacks Prototype-Key Guard
- **Files:** `admin/src/components/ConfigSection.tsx:94-108`, `admin/src/App.tsx:149-164`
- **Impact:**
  1. Clearing a numeric input (e.g., typing a new `defaultChatId` or `apiTimeoutMs`) fires `Number("") === 0`, immediately overwriting `draftConfig` with `0` (which fails backend validation `400 INVALID_APP_CONFIG` on Save and fights the user's cursor).
  2. `handleUpdatePath` walks `pathParts` and assigns `cursor[key]` without guarding `'__proto__'`, `'constructor'`, or `'prototype'`.
- **Verbatim Code Proof:**
```tsx
// admin/src/components/ConfigSection.tsx:96-105
<input
  type="number"
  value={String(value)}
  onChange={(e) => {
    const num = Number(e.target.value); // Number("") === 0!
    if (Number.isFinite(num)) {
      onUpdatePath(pathParts, num);
    }
  }}
```
```tsx
// admin/src/App.tsx:153-160
for (let i = 0; i < pathParts.length - 1; i += 1) {
  const key = pathParts[i];
  if (!cursor[key] || typeof cursor[key] !== 'object') {
    cursor[key] = {};
  }
  cursor = cursor[key] as Record<string, unknown>;
}
cursor[pathParts[pathParts.length - 1]] = value;
```

---

#### `AUDIT25-14` [MEDIUM — Admin V2 LiveData UX & Data Loss] — Inputs Cleared on Failed API Calls, No Double-Submit Guards & Stale Local Drafts
- **Files:** `admin/src/components/LiveDataSection.tsx:61-79, 102-122`, `admin/src/App.tsx:442-503`
- **Impact:**
  1. `App.tsx` catches errors inside `onSendMessage` and `onCreateTask` without rethrowing or returning a success boolean, so `handleSendMsg` (line 106) and `handleAddTask` (lines 119–121) **unconditionally erase the user's typed message/task** even when the API call fails (`401`/`429`/`503`).
  2. Neither form has a submitting/busy lock — rapid double-clicks send duplicate `POST` mutations.
  3. `profileMode`/`profileScope` initialize once via `useState` and never sync when `profileConfig` refreshes; `chatNames` and `taskDrafts` keep stale local edits even after `Apply Profiles` or `Refresh` loads new server values.
- **Verbatim Code Proof:**
```tsx
// admin/src/components/LiveDataSection.tsx:102-122
const handleSendMsg = async (e: FormEvent) => {
  e.preventDefault();
  if (!msgText.trim()) return;
  await onSendMessage(selectedChatId, msgText.trim());
  setMsgText(''); // <-- clears even if onSendMessage failed!
};

const handleAddTask = async (e: FormEvent) => {
  e.preventDefault();
  if (!taskTitle.trim()) return;
  ...
  await onCreateTask({ ... });
  setTaskTitle('');       // <-- clears even if onCreateTask failed!
  setTaskDetails('');
  setTaskLinkedChatId('');
};
```

---

#### `AUDIT25-15` [MEDIUM — Admin V2 Telemetry, Full-Config Overwrite & JSON Edge Case]
- **Files:** `admin/src/components/OverviewSection.tsx:18`, `admin/src/App.tsx:347-349`, `admin/src/components/JsonInspectorSection.tsx:17-21`
- **Impact:**
  1. `OverviewSection.tsx:18` renders `'Degraded (503)'` whenever `health` is `null` (offline/unloaded), misreporting status.
  2. `Save Changes` (`App.tsx:348-349`) sends the entire `draftConfig` object instead of only modified sections, risking silent last-write-wins overwrites when editing a single page.
  3. `JsonInspectorSection.tsx:17-21` serializes `null` into literal `"null"` in the editor textarea if `draftConfig` is null.
- **Verbatim Code Proof:**
```tsx
// admin/src/components/OverviewSection.tsx:17-18
['Storage Mode', health?.storageMode || 'unknown'],
['Storage Health', health?.storageHealthy ? 'Healthy (200)' : 'Degraded (503)'],
```

---

#### `AUDIT25-16` [MEDIUM — Build Isolation & Multi-Origin CORS] — `admin/vite.config.ts` Relative `outDir` Overwrites Root `dist/` When Invoked From Root; Single-Origin CORS Only
- **Files:** `admin/vite.config.ts:4-12`, `src/core/apiEngine.ts:127-136, 331-332`
- **Impact:**
  1. `admin/vite.config.ts` uses relative `outDir: 'dist'` without pinning `root` or resolving `path.resolve(__dirname, 'dist')`. Running `vite build --config admin/vite.config.ts` from the repository root silently overwrites root `dist/` with the Admin V2 bundle.
  2. `CORS_ALLOWED_ORIGIN` only compares/emits a single origin string (`Access-Control-Allow-Origin: corsOrigin`) and cannot allowlist multiple origins (e.g., local dev `http://localhost:3001` + production `https://test-project-admin.pages.dev`).

---

#### `AUDIT25-20` [MEDIUM — Documentation & FeatureList Drift] — 8 Verified Mismatches Between Markdown Docs and Live Code
- **Files:** `README.md`, `docs/api/functions.md`, `docs/api/http-and-edge-api.md`, `docs/architecture/codebase-structure.md`, `docs/reference/configuration.md`, `docs/coverage-and-qa-report.md`, `admin/CLOUDFLARE-DEPLOY.md`
- **Impact:** Developers and operators relying on the docs hit deleted functions (`apiClient.ts`), deleted pages (`WorkspacePage`), wrong table counts (`6` vs `7`), contradictory caching rules, and broken `/admin` URL instructions. (Full side-by-side matrix with line proofs in Section 4 above.)

---

### LOW SEVERITY FINDINGS (`3`)

#### `AUDIT25-17` [LOW — SQL/Engine Snapshot Consistency] — Empty `config_history` Omitted in `sqlStateStore.ts`
- **Files:** `src/core/db/sqlStateStore.ts:260-280`, `src/core/apiEngine.ts:490-507`
- **Impact:** When `config_history` table has `0` rows, `sqlStateStore.ts` omits `configHistory` from the snapshot object instead of setting `configHistory: []`. Because `apiEngine.ts` only updates in-memory `configHistory` when `Array.isArray(snapshot.configHistory)`, an isolate with cached history won't clear it if the table is cleared externally.

---

#### `AUDIT25-18` [LOW — Stale Public UI Copy] — `ChatsPage` Entry Popup Still Advertises Deleted Support Ticket Logging
- **Files:** `src/components/entryPages/ChatsPage/page.config.tsx:76`, `src/pages/entry/ChatsPage/page.manifest.json`
- **Verbatim Code Proof:**
```ts
// src/components/entryPages/ChatsPage/page.config.tsx:75-76
message:
  'Welcome to Messenger Workspace. Continue to the Support Center to browse help topics or log a follow-up task, or ignore to keep chatting.',
```
- **Impact:** Tells public users they can `"log a follow-up task"` inside Support Center, even though ticket submission was deleted (`DEMO25-04`).

---

#### `AUDIT25-19` [LOW — `/manage/` Safety Guardrail] — Empty `PROTECTED_CORE_PAGE_IDS` Allows Deleting All Pages in `/manage/`
- **File:** `manage/app.js:105, 585-610`
- **Verbatim Code Proof:**
```js
// manage/app.js:105
const PROTECTED_CORE_PAGE_IDS = new Set([]);
```
- **Impact:** Unlike earlier safeguards, `/manage/` no longer prevents deleting the last remaining entry or target page package (and fails `scripts/manageApp.test.ts` subtest #9).

---

## 6. Audit Sign-Off

- **Source Code Modified:** `None` (strictly read-only forensic audit).
- **Implementation Plan Created:** `None` (awaiting user review and approval to draft a phased update plan).
- **Total Verified Findings:** **`20`** (`2` Critical, `5` High, `10` Medium, `3` Low), plus **`6`** verified demo-only/read-only public surfaces and **`8`** verified documentation mismatches.
