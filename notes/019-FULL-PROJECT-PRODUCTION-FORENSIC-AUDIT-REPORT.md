# 019 — Full-Project Production Forensic Audit Report (Post-Baseline 22)

- **Audit Date:** 2026-12-03
- **Baseline Reference:** Baseline 22 (`notes/BASELINE/22_POST_AUDIT_018_HARDENING_VERIFIED_BASELINE_FREEZE.md`)
- **Audit Mode:** **100% Live Source-Code Forensic Inspection ONLY** (zero guesswork, zero reliance on prior markdown summaries, zero source code edits, zero implementation plan/roadmap yet).
- **Scope:** Entire repository — frontend UI/pages/routing/state, real vs. demo-only features, Markdown/FeatureList vs. live code parity, backend API engine, Node Express server, multi-DB `db0` SQL layer (`SQLite` / `PostgreSQL` / `Neon` / `Cloudflare D1` / `KV`), Cloudflare Pages Functions & deployment configs, and `/manage/` dev-only Page Manager.

---

## 1. Executive Forensic Verdict

| Audit Dimension | Count / Status | Summary |
| :--- | :--- | :--- |
| **Verified Real End-to-End Features** | **16 core flows** | Messaging, unread/read, mute, in-chat/global search, filters, full Workspace Task CRUD, multi-provider entry routing, dynamic target routing, timed & manual popups, USA Girls hybrid profile engine, `PATCH /api/config`, multi-DB `db0` SQL + KV persistence, dual Express + Cloudflare Workers runtimes, self-contained `src/pages/*` manifests (`pages:sync`), and dev-only `/manage/` studio. |
| **Demo-Only / Simulated Controls** | **6 controls** (`DEMO-01`–`DEMO-06`) | `DEMO-01`–`DEMO-05` are documented in `README.md` and tooltipped in UI; **`DEMO-06`** (`ChatInfoPanel` -> `Customize chat` static accent label) is undocumented in `README.md`. |
| **Confirmed Production Bugs & Gaps** | **14 findings** (`PROD-01`–`PROD-14`) | **3 High** (`PROD-01`–`PROD-03`), **7 Medium** (`PROD-04`–`PROD-10`), **4 Low** (`PROD-11`–`PROD-14`). |
| **Markdown / Docs vs. Live Code Mismatches** | **12 concrete items** (bundled under `PROD-11` + `DEMO-06`) | Verified across `docs/api/http-and-edge-api.md`, `docs/reference/configuration.md`, and `README.md`. |
| **Production Readiness Verdict** | **NOT 100% Release-Ready Yet** | Core architecture, typing, and test coverage (`73` app tests + `7` `/manage/` tests) are strong, **but 3 High-severity data/persistence bugs (`PROD-01`, `PROD-02`, `PROD-03`) and security/UX gaps (`PROD-04`–`PROD-10`) must be fixed before production launch.** |

---

## 2. Verified Real Features Matrix (Live Source-Verified)

Every item below was traced directly from UI component -> `App.tsx` -> `apiClient.ts` -> `apiEngine.ts` -> `server.ts` / `functions/api/[[path]].ts` -> `sqlStateStore.ts` / `kvStateStore.ts`:

| # | Feature | Frontend Proof | Backend / Persistence Proof | Real Status |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Send Text Message & Like (`👍`)** | `src/components/entryPages/ChatsPage/sections/ChatComposer.tsx` L33–38, `src/pages/entry/InstagramEntryPage/Page.tsx` L136–140, `src/App.tsx` L445–462 | `POST /api/chats/:id/messages` (`src/core/apiEngine.ts` L640–699), persisted to `chat_messages` + `chats` (`sqlStateStore.ts`) | **REAL (Working)** |
| 2 | **Select Conversation & Mark Read** | `src/App.tsx` L427–443 | `PATCH /api/chats/:id/read` + `GET /api/chats/:id/messages` (`apiEngine.ts` L620–638, L701–717) | **REAL** *(minor missing rollback/error banner — see `PROD-07`)* |
| 3 | **Mute / Unmute Conversation** | `ChatInfoPanel.tsx` L195–217, `InstagramEntryPage/Page.tsx` L297–315, `src/App.tsx` L464–474 | `PATCH /api/chats/:id/mute` (`apiEngine.ts` L719–734), optimistic rollback on error | **REAL (Working)** |
| 4 | **Global Search, Filter Chips & In-Chat Search** | `ChatSidebar.tsx` L70–87, `ChatArea.tsx` L90–99, L180–198, `src/data/mockChats.ts` | Client-side reactive filtering over hydrated API state | **REAL (Working)** |
| 5 | **Workspace Tasks Full CRUD (`GET`/`POST`/`PATCH`/`DELETE`)** | `src/pages/entry/WorkspacePage/Page.tsx` L269–279, L867–1025, `src/App.tsx` L476–547 | `apiEngine.ts` L737–913 + `workspace_tasks` table (`sqlStateStore.ts`) | **REAL** *(partial validation corruption `PROD-02`, empty-table resurrection `PROD-03`, silent UI error `PROD-07`)* |
| 6 | **Support Ticket Submission** | `src/pages/trg/SupportPage/Page.tsx` L69–99 | Calls `POST /api/workspace/tasks` with `title`, `linkedChatId`, `details` | **REAL (Working)** |
| 7 | **WindowsLight (`DemoDesk`) Decision Telemetry** | `src/pages/trg/windowsLight/Page.tsx` L87–94, `src/App.tsx` L772–777 | Calls `POST /api/workspace/tasks` logging confirmed/declined decision | **REAL** *(does not await/handle error — see `PROD-07`)* |
| 8 | **Hybrid USA Girls Profile Generator (`default`/`auto`/`builtin`)** | `WorkspacePage/Page.tsx` L693–809, `src/App.tsx` L549–626, `src/data/profileGenerator.ts` | `POST /api/chats/profiles` (`apiEngine.ts` L512–618), upstream `randomuser.me` fetch + `builtin-fallback` + `profile_state` SQL table | **REAL** *(client masks `401`/`429` as offline — see `PROD-07`)* |
| 9 | **Runtime `GlobalAppConfig` Persistence (`GET`/`PATCH /api/config`)** | `WorkspacePage/Page.tsx` L206–262, `src/App.tsx` L628–665, `src/App.Config.ts` | `GET`/`PATCH /api/config` (`apiEngine.ts` L458–503) + `app_config` & `page_configs` SQL tables | **REAL** *(routing reload bug `PROD-01`, nested unknown keys `PROD-08`)* |
| 10 | **Multi-Provider Entry Routing & Dynamic Target Routing** | `src/runner/entryRouting.tsx`, `src/trgCore/trgRouting.ts`, `src/trgCore/TrgPageRenderer.tsx` | Backed by `src/generated/pages.{manifest,ui}.gen.ts` from `scripts/sync-pages.ts` | **REAL (Working)** |
| 11 | **Timed Entry Popups & Global `EntryPopup` Modal** | `ChatsPage/Page.tsx` L100–144, `InstagramEntryPage/Page.tsx` L83–125, `src/runner/entryPopup.tsx` | Controlled by `appConfig.popup` + `appConfig.routing.triggerTargetMap` | **REAL (Working)** |
| 12 | **Live Runtime Health Telemetry (`/api/health`)** | `WorkspacePage/Page.tsx` L204, L395–406, `src/core/apiClient.ts` | `HEAD`/`GET /api/health` (`apiEngine.ts` L938–974) with live `persistence.ping()` -> `200`/`503` | **REAL (Working)** |
| 13 | **Optional Bearer / `X-API-Key` Auth & Rate Limiting** | `WorkspacePage/Page.tsx` L561–635, `src/App.tsx` L186–194, `apiClient.ts` | `apiEngine.ts` L245–265, L976–996 + `server.ts` + `functions/api/[[path]].ts` | **REAL** *(spoofable IP bypass `PROD-04`, timing/shadowing `PROD-05`)* |
| 14 | **Dual Runtime & Multi-DB (`db0`) Persistence** | — | `server.ts` + `nodeDbAdapter.ts` (`sqlite`/`pg`/`neon`/`memory`) & `functions/api/[[path]].ts` + `edgeDbAdapter.ts` (`D1`/`Neon`) + `kvStateStore.ts` | **REAL** *(concurrency/empty-task issues `PROD-03`, `PROD-06`)* |
| 15 | **Self-Contained Page Packages (`npm run pages:sync`)** | `src/pages/{entry,trg}/*/{page.manifest.json,Page.tsx,assets/}` | `scripts/sync-pages.ts` L1–192 + `src/core/pageManifest.ts` | **REAL (Working)** |
| 16 | **Dev-Only `/manage/` Page Manager** | `manage/index.html`, `manage/app.js`, `manage/zip.js`, `vite.config.ts` L52–98, `server.ts` | Excluded from `dist/` (`vite.config.ts` L157–160) and exported `.zip` archives | **REAL** *(ZIP parser hardening gap — see `PROD-10`)* |

---

## 3. Demo-Only / Simulated Controls Inventory (`DEMO-01`–`DEMO-06`)

All 6 non-production/simulated controls verified directly in live source code:

### `DEMO-01` — Voice & Video Call Buttons (Simulated Text Message Only, No WebRTC)
- **Files:** `src/components/entryPages/ChatsPage/sections/ChatArea.tsx` (L140–159), `src/pages/entry/InstagramEntryPage/Page.tsx` (L316–333)
- **Proof (`ChatArea.tsx` L140–159):**
```tsx
          <IconButton
            size="md"
            variant="ghost"
            aria-label="Start a voice call"
            title="Voice call (Demo — logs a simulated call message)"
            onClick={() => onSendMessage('📞 Started a voice call')}
            className="text-call-accent hover:bg-[#f2f2f2]"
          >
```
```tsx
          <IconButton
            size="md"
            variant="ghost"
            aria-label="Start a video call"
            title="Video call (Demo — logs a simulated video call message)"
            onClick={() => onSendMessage('📹 Started a video call')}
            className="text-call-accent hover:bg-[#f2f2f2]"
          >
```
- **Documented in `README.md`?** Yes (L28).

### `DEMO-02` — Composer Media, Sticker, GIF, Voice Clip & Emoji Buttons (Text Placeholders Only, No Binary Upload)
- **Files:** `src/components/entryPages/ChatsPage/sections/ChatComposer.tsx` (L46–135), `src/pages/entry/InstagramEntryPage/Page.tsx` (L127–134, L410–418)
- **Proof (`ChatComposer.tsx` L46–53, L63–69, L80–86, L97–102, L120–125):**
```tsx
          aria-label="Send a voice clip"
          title="Voice clip (Demo — inserts a text placeholder)"
          onClick={() => appendDraftToken('[🎤 Voice clip]')}
```
```tsx
          aria-label="Attach a photo or video"
          title="Photo or video (Demo — inserts a text placeholder)"
          onClick={() => appendDraftToken('[📷 Photo]')}
```
```tsx
          aria-label="Choose a sticker"
          title="Sticker (Demo — inserts a text placeholder)"
          onClick={() => appendDraftToken('[✨ Sticker]')}
```
```tsx
          aria-label="Choose a GIF"
          title="GIF (Demo — inserts a text placeholder)"
          onClick={() => appendDraftToken('[🎬 GIF]')}
```
```tsx
          aria-label="Choose an emoji"
          title="Emoji (Demo — inserts a quick emoji)"
          onClick={() => appendDraftToken('😊')}
```
- **Documented in `README.md`?** Yes (L29).

### `DEMO-03` — `TopNav` Center Navigation Tabs (`Video`, `Friends`, `Marketplace`, `Gaming`)
- **File:** `src/components/entryPages/ChatsPage/layout/TopNav.tsx` (L8–18, L76–106)
- **Proof (`TopNav.tsx` L80–86):**
```tsx
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTopTab?.(tab.id)}
                aria-label={tab.label}
                title={tab.id === 'home' ? 'Home' : `${tab.label} (Demo tab)`}
                aria-current={isTabActive ? 'page' : undefined}
```
- **Actual Behavior:** Only changes `state.activeTopTab` highlight bar; never switches views or renders Feed/Video/Friends/Marketplace/Gaming content.
- **Documented in `README.md`?** Yes (L30).

### `DEMO-04` — `WindowsLightPage` (`DemoDesk`) Static Lorem-Ipsum Target Mockup
- **Files:** `src/pages/trg/windowsLight/Page.tsx`, `src/components/trgpages/windowsLight/page.config.tsx` (L64–103), `src/pages/trg/windowsLight/page.manifest.json` (L19–54)
- **Proof (`src/components/trgpages/windowsLight/page.config.tsx` L66–86):**
```ts
  topBannerPopup: {
    title: 'DemoDesk — Lorem Ipsum Notice Banner',
    paragraph1:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    paragraph2:
      'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
    closeAriaLabel: 'Close top banner',
  },
  mainDialogPopup: {
    headerTitle: 'DemoDesk Preference Center',
    headline: 'Lorem Ipsum Review Completed',
    subHeadline: 'Demo Preferences Updated',
    bodyText:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam.',
    footerBrand: 'DemoDesk',
    denyLabel: 'Decline',
    confirmLabel: 'Confirm',
    denyFeedback: 'Lorem ipsum: selection declined (demo).',
    allowFeedback: 'Lorem ipsum: selection confirmed (demo).',
```
- **Documented in `README.md`?** Yes (L31). Note: `Confirm`/`Decline` buttons DO call real `POST /api/workspace/tasks`, while all text is placeholder mockup copy.

### `DEMO-05` — `SupportPage` Help Topic Cards (Static Read-Only Cards)
- **Files:** `src/trgCore/trgRouting.ts` (L42–120), `src/pages/trg/SupportPage/Page.tsx` (L174–189)
- **Proof (`SupportPage/Page.tsx` L174–189):**
```tsx
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {targetRouteMeta.topics.map((topic) => (
              <div
                key={topic.id}
                className="p-3 rounded-lg bg-fb-bg flex flex-col gap-1.5"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <FileText className="w-4 h-4 text-blue-600 flex-shrink-0" />
                  <span>{topic.heading}</span>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  {topic.summary}
                </p>
              </div>
            ))}
          </div>
```
- **Documented in `README.md`?** Yes (L32). Note: The support ticket form directly beneath it is 100% real and persisted.

### `DEMO-06` *(Undocumented in `README.md`)* — `ChatInfoPanel` -> `Customize chat` Accordion (No Theme Customizer)
- **File:** `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx` (L52–66)
- **Proof (`ChatInfoPanel.tsx` L52–66):**
```tsx
      case 'Customize chat':
        return (
          <div className="text-xs text-gray-600 bg-fb-bg rounded-lg p-3 flex items-center justify-between">
            <span>{config.themeAccentText}</span>
            {onOpenWorkspace && (
              <button
                type="button"
                onClick={onOpenWorkspace}
                className="text-blue-600 font-semibold hover:underline cursor-pointer"
              >
                Workspace Tasks
              </button>
            )}
          </div>
        );
```
- **Actual Behavior:** Displays static string `"Theme accent: Classic Blue"` plus a shortcut to Workspace; there is no real chat theme/emoji/nickname customization. Not currently listed in `README.md` under `DEMO-01`–`DEMO-05`.

---

## 4. Confirmed Production Bugs, Security & Architecture Findings (`PROD-01`–`PROD-14`)

---

### `PROD-01` [HIGH] — Persisted `routing` & `defaultChatId` Config from Backend Is Silently Overwritten on Every Clean `/` Reload

- **Files:** `src/App.tsx` (L112–162, L218–253, L331–357)
- **Root Cause (Race Condition Between URL Sync `useEffect` and Async `hydrateFromApi()`):**
  1. `createBootWorkspaceState()` (L112–162) initializes React state from compile-time `GLOBAL_APP_CONFIG` (`view=chats`, `entry=facebook-messenger`, `trg=windows-light`, `chat=4`).
  2. Immediately after the first render — **before** `fetchAppConfig()` resolves — the URL sync `useEffect` (L331–357) calls `window.history.replaceState` and writes `?view=chats&entry=facebook-messenger&trg=windows-light&chat=4` into `window.location.search`!
  3. When `hydrateFromApi()` finishes `fetchAppConfig()`, L220 reads `readUrlRoutingOverrides(hydratedConfig.routing.allowUrlOverride)`. Because L349 **just populated all 4 query parameters**, `urlOverrides.entry`, `urlOverrides.trg`, and `urlOverrides.view` are all truthy!
  4. Therefore `!urlOverrides.entry` (L224), `!urlOverrides.trg` (L234), and `!urlOverrides.view` (L244) ALL evaluate to `false` — **completely blocking persisted DB routing config from ever applying on clean `/` page reloads** whenever `allowUrlOverride` is `true` (default).
  5. Additionally, `hydratedConfig.site.defaultChatId` is completely absent from L218–253 hydration.
- **Exact Code Proof (`src/App.tsx` L218–253 & L331–351):**
```tsx
      if (configRes.ok) {
        setAppConfig(hydratedConfig);
        const urlOverrides = readUrlRoutingOverrides(
          hydratedConfig.routing.allowUrlOverride
        );
        if (
          !urlOverrides.entry &&
          hydratedConfig.routing.activeEntryPageId !==
            GLOBAL_APP_CONFIG.routing.activeEntryPageId
        ) {
          dispatch({
            type: 'SET_ENTRY_PAGE',
            entryPageId: hydratedConfig.routing.activeEntryPageId,
          });
        }
        if (
          !urlOverrides.trg &&
          hydratedConfig.routing.activeTrgPageId !==
            GLOBAL_APP_CONFIG.routing.activeTrgPageId
        ) {
          dispatch({
            type: 'SET_TRG_PAGE',
            trgPageId: hydratedConfig.routing.activeTrgPageId,
          });
        }
        if (
          !urlOverrides.view &&
          hydratedConfig.routing.defaultView !==
            GLOBAL_APP_CONFIG.routing.defaultView
        ) {
          dispatch({
            type: 'SET_VIEW',
            view: hydratedConfig.routing.defaultView,
          });
        }
      }
```
```tsx
  useEffect(() => {
    if (
      !appConfig.routing.allowUrlOverride ||
      typeof window === 'undefined' ||
      typeof window.history?.replaceState !== 'function'
    ) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    params.set('view', state.activeView);
    params.set('entry', state.activeEntryPageId);
    params.set('trg', state.activeTrgPageId);
    params.set('chat', String(state.activeChatId));

    const nextSearch = `?${params.toString()}`;
    if (window.location.search !== nextSearch) {
      const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    }
  }, [
```
- **Production Impact:** Administrators who save `activeEntryPageId: 'instagram-direct'`, `activeTrgPageId: 'support-help'`, or `defaultView: 'workspace'` in Workspace -> Runtime Config see `"Runtime config saved to active backend"`, yet every user opening `/` still lands on hardcoded `GLOBAL_APP_CONFIG` defaults.

---

### `PROD-02` [HIGH] — Partial In-Memory Data Corruption on `PATCH /api/workspace/tasks/:id` Validation Failure

- **File:** `src/core/apiEngine.ts` (L833–912)
- **Root Cause:** `task.title`, `task.status`, `task.priority`, and `task.details` are mutated **in-place sequentially** before validating subsequent fields. If any later field fails validation and returns `400`, `prevSnapshot` is **never restored** (rollback only exists inside `if (persistErr)` at L905–910). Additionally, unknown keys in the patch body (e.g., `{ "foo": "bar" }`) are not rejected and trigger a full DB write returning `200 OK`.
- **Exact Code Proof (`src/core/apiEngine.ts` L833–864, L904–912):**
```ts
      const prevSnapshot: WorkspaceTask = { ...task };
      const hadDetails = Object.prototype.hasOwnProperty.call(task, 'details');

      if (Object.keys(body).length === 0) {
        task.status = NEXT_STATUS[task.status];
      } else {
        if (body.title !== undefined) {
          const nextTitle =
            typeof body.title === 'string' ? body.title.trim() : '';
          if (!nextTitle || nextTitle.length > 200) {
            return respondError(
              400,
              'Task title must be between 1 and 200 characters',
              'INVALID_TASK_TITLE'
            );
          }
          task.title = nextTitle;
        }
        if (body.status !== undefined) {
          if (
            typeof body.status !== 'string' ||
            !VALID_TASK_STATUSES.has(body.status as WorkspaceTaskStatus)
          ) {
            return respondError(
              400,
              'Invalid task status',
              'INVALID_TASK_STATUS'
            );
          }
          task.status = body.status as WorkspaceTaskStatus;
        }
```
```ts
      const persistErr = await persistState();
      if (persistErr) {
        Object.assign(task, prevSnapshot);
        if (!hadDetails) {
          delete task.details;
        }
        return persistErr;
      }
      return respondJson({ task });
```
- **Reproduction:** Send `PATCH /api/workspace/tasks/1` with `{ "title": "Corrupted Title", "status": "invalid" }`. API returns HTTP `400 INVALID_TASK_STATUS`, yet `GET /api/workspace/tasks` now returns `"title": "Corrupted Title"` in memory — and the next valid mutation permanently writes `"Corrupted Title"` into SQL/KV!

---

### `PROD-03` [HIGH] — Deleting All Workspace Tasks Causes Default `INITIAL_WORKSPACE_TASKS` to Resurrect on Reload / Restart / Edge Cold Start

- **Files:** `src/core/db/sqlStateStore.ts` (L315–345, L532–536, L762–770), `src/core/apiEngine.ts` (L383–385)
- **Root Cause:** When all tasks are deleted via `DELETE /api/workspace/tasks/:id`, `sqlStateStore.save()` executes `DELETE FROM workspace_tasks`, leaving `0` rows in `workspace_tasks`. On the next `load()` (Node restart, Cloudflare Worker cold isolate, or `FORCE_SYNC_ON_READ=true`), `if (taskRows.length > 0)` at `sqlStateStore.ts` L315 is skipped, leaving `snapshot.tasks` as `undefined`! Because `apiEngine.ts` L383 checks `if (Array.isArray(snapshot.tasks))`, it does not replace the default seeded `tasks` array — causing all 3 `INITIAL_WORKSPACE_TASKS` to reappear.
- **Exact Code Proof (`src/core/db/sqlStateStore.ts` L315–345):**
```ts
      if (taskRows.length > 0) {
        const hydratedTasks: WorkspaceTask[] = [];
        for (const row of taskRows) {
          const id = toSafePositiveInt(row.id);
          if (!id || typeof row.title !== 'string') continue;
          // ...
          hydratedTasks.push({
            id,
            title: row.title,
            details,
            linkedChatId,
            status: VALID_TASK_STATUSES.has(rawStatus as WorkspaceTaskStatus)
              ? (rawStatus as WorkspaceTaskStatus)
              : 'pending',
            priority: VALID_TASK_PRIORITIES.has(
              rawPriority as WorkspaceTask['priority']
            )
              ? (rawPriority as WorkspaceTask['priority'])
              : 'normal',
          });
        }
        snapshot.tasks = hydratedTasks;
      }
```
- **Production Impact:** Users in production using SQLite, PostgreSQL, Neon, or Cloudflare D1 **cannot permanently empty their workspace task list** — deleted default tasks silently resurrect on restart or on `FORCE_SYNC_ON_READ=true` reads.

---

### `PROD-04` [MEDIUM] — Client-Spoofable IP Headers Completely Bypass Express Rate Limiter (`429 RATE_LIMITED`)

- **Files:** `src/core/apiEngine.ts` (L245–254), `server.ts` (L104–106)
- **Root Cause:** `extractClientIpKey()` trusts `cf-connecting-ip` unconditionally (even on non-Cloudflare Node/Express servers) and falls back to the **leftmost** entry of `x-forwarded-for`. Meanwhile, `server.ts` L104–106 preserves any client-sent `cf-connecting-ip` or `x-forwarded-for` header verbatim and only injects `req.ip` if `x-forwarded-for` is missing.
- **Exact Code Proof (`src/core/apiEngine.ts` L245–254 & `server.ts` L104–106):**
```ts
function extractClientIpKey(request: ApiIncomingRequest): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  return 'local';
}
```
```ts
      if (!headers.has('x-forwarded-for') && req.ip) {
        headers.set('x-forwarded-for', req.ip);
      }
```
- **Production Impact:** On Node/VPS/cPanel deployments, any caller rotating `CF-Connecting-IP: <random>` or `X-Forwarded-For: <random>` completely bypasses `RATE_LIMIT_MAX_MUTATING_PER_MIN` and can flood `rateLimitWindowByIp`.

---

### `PROD-05` [MEDIUM] — Auth Token Timing Side-Channel & Programmatic Option Shadowing

- **Files:** `src/core/apiEngine.ts` (L977–988), `server.ts` (L52–78), `functions/api/[[path]].ts` (L135–137)
- **Exact Code Proof:**
  1. **Non-constant-time comparison (`src/core/apiEngine.ts` L977–980):**
```ts
      if (expectedAuthToken && (isMutatingRequest || options.requireAuthForReads)) {
        const provided = extractProvidedAuthToken(request);
        if (!provided || provided !== expectedAuthToken) {
```
  2. **Option spread overwrites env-derived defaults (`server.ts` L52–78):**
```ts
  const engine = createApiEngine({
    runtimeLabel: 'express-node',
    apiAuthToken: options.apiAuthToken ?? env.API_AUTH_TOKEN?.trim(),
    // ...
    ...(resolvedDb
      ? {
          storageLabel: resolvedDb.storageLabel,
          persistence: resolvedDb.persistence,
        }
      : {}),
    ...options,
  });
```
     Passing `{ apiAuthToken: undefined }` in `options` overrides `env.API_AUTH_TOKEN` back to `undefined`, disabling authentication!
  3. **Custom `options.persistence` skips `context.env` security vars in Edge handler (`functions/api/[[path]].ts` L135–137):**
     When `options.persistence` is supplied to `createPagesApiHandler()`, `resolveEngine()` returns `defaultMemoryEngine` without reading `context.env.API_AUTH_TOKEN`, `CORS_ALLOWED_ORIGIN`, or `RATE_LIMIT_MAX_MUTATING_PER_MIN`.

---

### `PROD-06` [MEDIUM] — Shared Singleton Transaction Flags on Neon/`pg` Connectors & String-Interpolated `NOT IN (...)` SQL

- **Files:**
  - `functions/api/edgeDbAdapter.ts` (L155–156, L212–232)
  - `src/core/db/nodeDbAdapter.ts` (L153, L184, L226, L275–276, L317–335)
  - `src/core/db/sqlStateStore.ts` (L414–417, L463–465, L496–507, L534–536, L601–608, L661–665, L708–727, L764–770)
- **Root Cause:**
  1. `apiEngine.ts` serializes mutating requests with `withMutationLock`, **but read requests (`GET /api/*`, `GET /api/health`) bypass `withMutationLock`** (L945, L1001). Because `createPgPoolConnector` stores `txClient` and `createNeonHttpConnector` stores `inTransaction`/`pendingTxQueries` on the shared singleton connector, a concurrent read (`GET /api/chats` with `FORCE_SYNC_ON_READ=true` or `GET /api/health` -> `ensureSchema()`) running during an active `BEGIN..COMMIT` write can route into `txClient` or append to `pendingTxQueries`!
  2. `sqlStateStore.ts` constructs `NOT IN (...)` clauses via string interpolation (`ids.join(', ')`, `escapedPageIds.join(', ')`) instead of bound `?` placeholders.
- **Production Impact:** Under concurrent production traffic against PostgreSQL/Neon, interleaved reads + writes can cause transaction state corruption or unexpected `SELECT`/`CREATE TABLE` queries queued inside an unrelated write transaction.

---

### `PROD-07` [MEDIUM] — Silent Frontend Error Swallowing, Missing Error Banner in `WorkspacePage`/`TrgPageRenderer`, Unawaited Task Actions, and Unrefreshed Auth Token Apply

- **Files:**
  - `src/App.tsx` (L197–264, L427–443, L583–625, L719–782)
  - `src/pages/entry/WorkspacePage/Page.tsx` (L269–279, L580–608, L1006–1014)
  - `src/pages/trg/windowsLight/Page.tsx` (L87–94)
- **Exact Code Proofs:**
  1. **Silent initial hydration failure (`src/App.tsx` L198–210):** If `fetchChats()`, `fetchWorkspaceTasks()`, or `fetchAppConfig()` returns `401`/`503`/network error on boot, zero error banner or user feedback is set.
  2. **`errorBanner` never passed to `WorkspacePage` or `TrgPageRenderer` (`src/App.tsx` L718–782):** `errorBanner` is ONLY passed to `EntryPageRenderer` (L796). When task create/edit/delete/cycle fails in `WorkspacePage`, `App.tsx` dispatches `SET_ERROR_BANNER`, which is completely invisible on screen!
  3. **Unawaited task create/edit (`WorkspacePage/Page.tsx` L275–279 & L1006–1014):**
```tsx
    setErrorMsg('');
    void onAddTask(newTitle, linkedChatId ? Number(linkedChatId) : undefined);
    setNewTitle('');
    setLinkedChatId('');
```
```tsx
                          void onUpdateTask(task.id, {
                            title: trimmed,
                            details: editingDetails.trim() || null,
                          });
                          setEditingTaskId(null);
```
     Inputs are cleared and the editor closes immediately even if the API rejects the request (`401`/`429`/`503`/validation error).
  4. **`Apply Token` does not re-hydrate (`WorkspacePage/Page.tsx` L580–608):** Applying `API_AUTH_TOKEN` in Workspace updates `sessionStorage` + `apiClient` in memory, but never re-fetches `/api/health`, `/api/config`, `/api/chats`, or `/api/workspace/tasks` — leaving the UI showing offline/stale data until a full manual browser refresh.
  5. **Optimistic read without rollback (`src/App.tsx` L427–443) & auth error mislabeling (`src/App.tsx` L583–625):** `handleSelectChat` does not rollback `isUnread: false` or show an error when `markChatRead`/`fetchChatMessages` fails; `handleApplyProfiles` labels every error (`401`, `429`, `400`) as `"Server unavailable — applied built-in local profiles."`.
  6. **Unawaited `WindowsLightPage` decision (`src/pages/trg/windowsLight/Page.tsx` L87–94 & `src/App.tsx` L772–777):** Shows confirmation feedback even if `POST /api/workspace/tasks` fails.

---

### `PROD-08` [MEDIUM] — `validateAppConfigPatch()` Silently Drops Unknown Nested Keys Inside `site`, `routing`, `popup`, and `profiles`

- **File:** `src/App.Config.ts` (L494–698)
- **Root Cause:** `validateAppConfigPatch()` strictly rejects unknown top-level keys (`ALLOWED_TOP_LEVEL_KEYS`) and unknown keys inside `pages[pageId]` (`validatePageSectionPatch`), **but never checks for unknown keys inside `input.site`, `input.routing`, `input.popup`, or `input.profiles`**!
- **Exact Code Proof (`src/App.Config.ts` L599–652):**
```ts
  if (input.popup !== undefined) {
    if (!isPlainObject(input.popup)) {
      return { ok: false, error: 'popup must be an object.' };
    }
    const popupPatch: Partial<PopupConfig> = {};
    if (input.popup.enabled !== undefined) { ... }
    // ... no check for unknown keys in Object.keys(input.popup)!
    patch.popup = popupPatch;
  }
```
- **Production Impact:** Sending `PATCH /api/config` with a mistyped field (e.g., `{ "routing": { "autoRoutingDelayMs": 1000 } }`) silently drops the field, performs a DB write, and returns `200 OK` without updating anything.

---

### `PROD-09` [MEDIUM] — `server.ts` Graceful Shutdown Can Hang on Keep-Alive Sockets & SPA Catch-All Serves `200 text/html` for Missing `/assets/*`

- **File:** `server.ts` (L183–195, L216–222)
- **Exact Code Proof (`server.ts` L190–194 & L216–222):**
```ts
      app.use(express.static(distDir, { index: false, maxAge: '1h' }));
      app.get('*', (_req, res) => {
        res.setHeader('Cache-Control', 'no-store');
        res.sendFile(path.join(distDir, 'index.html'));
      });
```
```ts
  const handleShutdownSignal = () => {
    httpServer.close(() => {
      void disposeOnce();
    });
  };
  process.once('SIGINT', handleShutdownSignal);
  process.once('SIGTERM', handleShutdownSignal);
```
- **Production Impact:**
  1. Under HTTP keep-alive (standard behind Nginx/Cloudflare/browsers), `httpServer.close()` waits indefinitely without calling `httpServer.closeIdleConnections?.()`, without a forced shutdown timer, and without closing `vite` in dev — risking `SIGKILL` before SQLite/PostgreSQL connections cleanly close.
  2. Any stale browser requesting an old `/assets/index-<oldhash>.js` chunk receives `index.html` with HTTP `200 OK` instead of `404`, causing confusing MIME-type runtime errors.

---

### `PROD-10` [MEDIUM] — Cloudflare `public/_headers` Missing Security/Asset Headers & `manage/zip.js` Missing Bounds, Bomb & CRC-32 Guards

- **Files:** `public/_headers` (L1–13), `manage/zip.js` (L31–91)
- **Exact Code Proofs:**
  1. **`public/_headers` (L1–13):**
```text
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/src/globalAsset/*
  Cache-Control: public, max-age=86400

/api/*
  Cache-Control: no-store
```
     Missing `X-Frame-Options: SAMEORIGIN` and `Permissions-Policy` (inconsistent with `server.ts` L80–85 & `manage/_headers` L1–5), and missing cache rules for `/src/pages/*` static assets copied into `dist/src/pages/.../assets/` by `vite.config.ts` L125–148.
  2. **`manage/zip.js` (L31–41, L57–88):**
```js
  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Browser does not support DecompressionStream("deflate-raw").');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const buf = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(buf);
  }
```
```js
      const lfhNameLen = view.getUint16(localOffset + 26, true);
      const lfhExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lfhNameLen + lfhExtraLen;
      const rawSlice = bytes.slice(dataStart, dataStart + compSize);
```
     No bounds checks on `cdOffset`, `localOffset`, or `dataStart + compSize`; no decompressed byte-size cap (ZIP-bomb OOM risk in browser); no CRC-32 integrity check on extracted files even though `crc32()` is already defined at L15.

---

### `PROD-11` [LOW] — Verified Documentation vs. Live Code Parity Mismatches (`docs/` & `README.md`)

| File & Line | Documented Claim | Live Source Truth |
| :--- | :--- | :--- |
| `docs/api/http-and-edge-api.md` L3 | `"All 11 API routes are implemented once inside src/core/apiEngine.ts"` | Table at L23–37 & `apiEngine.ts` implement **15 route handlers** (`OPTIONS`, `HEAD /api/health`, `GET /api/health`, `GET/PATCH /api/config`, `GET /api/chats`, `POST /api/chats/profiles`, `GET/POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, `PATCH /api/chats/:id/mute`, `GET/POST /api/workspace/tasks`, `PATCH/DELETE /api/workspace/tasks/:id`). |
| `docs/api/http-and-edge-api.md` L37 | `DELETE /api/workspace/tasks/:id` returns `200 { deletedId: number }` | `src/core/apiEngine.ts` L814 actually returns `200 { deletedId: number, tasks: WorkspaceTask[] }`. |
| `docs/api/http-and-edge-api.md` L36 | `PATCH /api/workspace/tasks/:id` documents `details?: string` | `src/core/apiEngine.ts` L878 also supports `details: null` to clear details, and mutating routes also return `401`/`415`/`429`. |
| `docs/reference/configuration.md` L42 | `profiles.apiTimeoutMs`: `Finite number in 500..15000` | `src/App.Config.ts` L688 & `WorkspacePage/Page.tsx` L235 actually allow **`500..60000`**. |
| `docs/reference/configuration.md` L59–64 | Section 2 only lists 3 env vars (`PORT`, `NODE_ENV`, `DISABLE_HMR`) | Missing **9 live env vars** from `.env.example` / `wrangler.toml` / `server.ts` / `functions/api/[[path]].ts`: `DB_DRIVER`, `SQLITE_PATH`, `DATABASE_URL`, `PG_SSL`, `API_AUTH_TOKEN`, `REQUIRE_AUTH_FOR_READS`, `FORCE_SYNC_ON_READ`, `CORS_ALLOWED_ORIGIN`, `RATE_LIMIT_MAX_MUTATING_PER_MIN`. |
| `docs/reference/configuration.md` L22 | `allowUrlOverride` controls `?entry=...&trg=...&view=...` at boot | `src/App.tsx` L92, L331–382 also reads `&chat=` and performs live `replaceState` + `popstate` sync. |
| `docs/reference/configuration.md` L30 | `autoShowOnEntry` enables timed `ChatsEntryPopup` on `ChatsPage` mount | `src/pages/entry/InstagramEntryPage/Page.tsx` L83–110 also triggers `InstagramEntryPopup` on `autoShowOnEntry`. |
| `docs/reference/configuration.md` L44–53 | Documents only 5 static `page.config.tsx` files | `src/App.Config.ts` L44–46, L700–706 also supports dynamic installed pages from `PAGE_MANIFESTS` (`DEFAULT_PAGES_CONFIG`). |
| `README.md` L39 | `(.nvmrc / .node-version pinned to 22.12.0)` | `.nvmrc` L1 actually contains `22`. |
| `README.md` L25–33 | Lists `DEMO-01`–`DEMO-05` | Omits `DEMO-06` (`ChatInfoPanel` -> `Customize chat` static accent label). |

---

### `PROD-12` [LOW] — Placeholder `"Lorem ipsum"` Copy Active on Default First-Time Entry Popup (`ChatsPage`) & `WindowsLightPage`

- **Files:**
  - `src/components/entryPages/ChatsPage/page.config.tsx` (L75–76) & `src/pages/entry/ChatsPage/page.manifest.json` (L36)
  - `src/components/trgpages/windowsLight/page.config.tsx` (L67–96) & `src/pages/trg/windowsLight/page.manifest.json` (L22–47)
- **Exact Code Proof (`src/components/entryPages/ChatsPage/page.config.tsx` L73–80):**
```ts
  entryPopup: {
    brandTitle: 'facebook.',
    message:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam.',
    acceptLabel: 'Accept',
    ignoreLabel: 'Ignore',
    closeAriaLabel: 'Close popup',
  },
```
- **Production Impact:** Because `popup.autoShowOnEntry` defaults to `true` (`2500ms`), every first-time visitor on the default `ChatsPage` entry sees raw Latin `"Lorem ipsum dolor sit amet..."` popup text after 2.5 seconds unless overridden via `PATCH /api/config`.

---

### `PROD-13` [LOW] — Package Metadata & Test Script Completeness (`package.json`)

- **File:** `package.json` (L24, L33)
- **Exact Code Proof (`package.json` L24, L33):**
```json
    "test": "tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts'",
```
```json
    "@types/pg": "^8.23.1",
```
- **Findings:**
  1. `@types/pg` is in runtime `dependencies` (L33) instead of `devDependencies`.
  2. `npm test` (L24) skips `scripts/manageApp.test.ts` (`7` `/manage/` sandbox tests must be run manually).

---

### `PROD-14` [LOW] — Unnecessary `Content-Type: application/json` on Bodyless `GET`/`DELETE` & Plain-Text Link Matching Edge Case

- **Files:** `src/core/apiClient.ts` (L58–66), `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx` (L38–40, L73–86)
- **Exact Code Proofs:**
  1. `apiClient.ts` sets `'Content-Type': 'application/json'` on all requests including bodyless `GET`/`DELETE`, triggering unnecessary CORS preflights if deployed cross-origin.
  2. `ChatInfoPanel.tsx` L39 matches any message containing `'http'`, then L76 runs `new URL(item.text.trim())` on the entire message — so `"See https://example.com for details"` fails `new URL()` and renders as non-clickable text instead of extracting the URL.

---

## 5. Summary Count & Recommended High-Level Phase Split (Discussion Only — No Plan Yet)

| Severity | Finding IDs | Count |
| :--- | :--- | :---: |
| **High** | `PROD-01`, `PROD-02`, `PROD-03` | **3** |
| **Medium** | `PROD-04`, `PROD-05`, `PROD-06`, `PROD-07`, `PROD-08`, `PROD-09`, `PROD-10` | **7** |
| **Low** | `PROD-11`, `PROD-12`, `PROD-13`, `PROD-14` | **4** |
| **Total Confirmed Findings** | `PROD-01` – `PROD-14` | **14** |
| **Demo-Only Controls** | `DEMO-01` – `DEMO-06` (`1` undocumented) | **6** |

### Recommended Phase Grouping (4 Clean Scope-Locked Phases — Awaiting Approval Before Writing Plan)
1. **Phase 01 — Backend Data Integrity & Multi-DB Correctness (`PROD-02`, `PROD-03`, `PROD-06`, `PROD-08`):** Atomic task validation/rollback, empty `workspace_tasks` hydration flag/fix, strict nested `App.Config` unknown-key validation, parameterized SQL `NOT IN` & transaction-isolation guard.
2. **Phase 02 — Security, Rate-Limiting & Server/Edge Hardening (`PROD-04`, `PROD-05`, `PROD-09`, `PROD-10`):** Trusted-proxy IP extraction, constant-time auth token check, env-preserving server options & Edge `context.env` merge, graceful keep-alive shutdown + `/assets/*` 404 handling, `public/_headers` parity, and `manage/zip.js` bounds/size/CRC-32 guards.
3. **Phase 03 — Frontend Hydration, Error Visibility & UX Reliability (`PROD-01`, `PROD-07`, `PROD-14`):** Fix initial URL-vs-API config hydration race + `defaultChatId`, wire `errorBanner` to `WorkspacePage` & `TrgPageRenderer`, await task/decision actions, auto-rehydrate on `Apply Token`, rollback failed `markChatRead`, avoid bodyless `Content-Type`, and extract URLs cleanly in `ChatInfoPanel`.
4. **Phase 04 — Copy, Package Hygiene & Docs Parity (`PROD-11`, `PROD-12`, `PROD-13`, `DEMO-06`):** Optional production default copy replacement for `ChatsPage` timed popup (keeping `WindowsLightPage` mockup or updating per user preference), move `@types/pg` to `devDependencies`, include `scripts/manageApp.test.ts` in `npm test`, and sync `docs/` + `README.md` (`DEMO-06` & all 12 doc parity fixes).
